/**
 * ============================================================
 * SOCKET.IO REAL-TIME LAYER
 * ============================================================
 *
 * Handles:
 *   1. GPS location updates from clients
 *   2. Proximity detection pipeline
 *   3. Risk computation broadcast
 *   4. Emergency alert distribution
 *
 * Supports Redis adapter for horizontal scaling across
 * multiple server instances with sticky sessions.
 * ============================================================
 */

const { Server } = require('socket.io');
const { createAdapter } = require('@socket.io/redis-adapter');
const { getRedisClient, getRedisSubscriber } = require('../config/redis');
const locationService = require('../services/locationService');
const aiDecisionService = require('../services/aiDecisionService');
const behaviorService = require('../services/behaviorAnalyticsService');
const blackSpotService = require('../services/blackSpotService');
const hazardService = require('../services/hazardService');
const mapTileService = require('../services/mapTileService');
const { nextOverspeed, pickRoad } = require('../utils/speedLimit');
const { pickZone, shouldAnnounceZone, newZoneState } = require('../utils/zones');
const roadUserService = require('../services/roadUserService');
const { shouldWarnDriver } = require('../utils/roadUser');
const { drivenKm } = require('../utils/safetyScore');
const { haversineDistance } = require('../utils/riskEngine');
const { nextHazardAlert, newHazardState } = require('../utils/hazard');
const { evaluateCrash } = require('../utils/crashDetector');
const RiskEvent = require('../models/RiskEvent');
const Incident = require('../models/Incident');
const config = require('../config');
const logger = require('../middleware/logger');

let io = null;

function initializeSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (config.cors.isOriginAllowed(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingInterval: config.socket.pingInterval,
    pingTimeout: config.socket.pingTimeout,
    transports: ['websocket', 'polling'],
  });

  // Attach Redis adapter if available
  const pubClient = getRedisClient();
  const subClient = getRedisSubscriber();
  if (pubClient && subClient) {
    // Separate pub/sub prefix so test and production on one Redis do not share events.
    // Redis database numbers do not isolate pub/sub.
    const redisAdapterKey = `cas:${process.env.APP_ENV || 'default'}`;
    io.adapter(createAdapter(pubClient, subClient, { key: redisAdapterKey }));
    logger.info(`Socket.IO Redis adapter attached (${redisAdapterKey})`);
  }

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    socket.on('join:vehicle', (data) => {
      const { vehicleId, userId } = data;
      socket.join(`vehicle:${vehicleId}`);
      socket.join(`user:${userId}`);
      socket.vehicleId = vehicleId;
      socket.userId = userId;
      // New tracking session: warnings may be given again
      socket.zoneState = newZoneState();
      socket.alertedBlackSpots = new Set();
      socket.hazardState = newHazardState();
      socket.warnedPeople = new Map();
      socket.overspeed = null;
      socket.roadId = null;
      logger.debug(`Vehicle ${vehicleId} joined tracking room`);
    });

    socket.on('location:update', async (data) => {
      try {
        await handleLocationUpdate(socket, data);
      } catch (err) {
        logger.error('Location update handler error:', err);
        socket.emit('error:server', { message: 'Location processing failed' });
      }
    });

    socket.on('emergency:iam-safe', async (data) => {
      try {
        await handleSafeConfirmation(socket, data);
      } catch (err) {
        logger.error('Safe confirmation handler error:', err);
      }
    });

    socket.on('emergency:report', async (data) => {
      try {
        await handleEmergencyReport(socket, data);
      } catch (err) {
        logger.error('Emergency report handler error:', err);
      }
    });

    // Drill: lets a user see and rehearse the crash screen without a real crash.
    // Nothing is stored and nobody is contacted.
    socket.on('emergency:test', () => {
      socket.emit('emergency:crash-detected', {
        incidentId: null,
        test: true,
        severity: 'severe',
        message: 'This is a test of the crash alert. No incident is recorded.',
        countdownSeconds: config.risk.crash.countdownSeconds,
        timestamp: Date.now(),
      });
    });

    socket.on('disconnect', async () => {
      logger.info(`Socket disconnected: ${socket.id}`);
      saveDistance(socket);
      if (socket.vehicleId) {
        await locationService.removeVehicleFromCache(socket.vehicleId);
      }
    });
  });

  logger.info('Socket.IO initialized');
  return io;
}

// ───────────────────────────────────────────
// LOCATION UPDATE PIPELINE
// ───────────────────────────────────────────

/** Written about every 200 m instead of with every position. */
const SAVE_EVERY_KM = 0.2;
/** One mistake lasts longer than one position, but counts once. */
const SAME_EVENT_MS = 10000;

function saveDistance(socket) {
  const { userId, unsavedKm } = socket;
  if (!userId || !unsavedKm) return;
  socket.unsavedKm = 0;
  behaviorService.recordDistance(userId, unsavedKm)
    .catch((err) => logger.error('Distance was not saved', { err: err.message }));
}

function countDistance(socket, { latitude, longitude, speed, accuracy }) {
  const position = { latitude, longitude, speed, accuracy, at: Date.now() };
  const previous = socket.lastPoint;
  socket.lastPoint = position;
  if (!previous) return;
  const meters = haversineDistance(previous.latitude, previous.longitude, latitude, longitude);
  socket.unsavedKm = (socket.unsavedKm || 0) + drivenKm(previous, position, meters);
  if (socket.unsavedKm >= SAVE_EVERY_KM) saveDistance(socket);
}

/** @returns {boolean} false when it is still the same mistake */
async function recordMistake(socket, userId, type) {
  if (!socket.mistakeAt) socket.mistakeAt = {};
  const last = socket.mistakeAt[type] || 0;
  socket.mistakeAt[type] = Date.now();
  if (Date.now() - last < SAME_EVENT_MS) return false;
  await behaviorService.recordEvent(userId, type);
  return true;
}

async function handleLocationUpdate(socket, data) {
  const {
    vehicleId, userId, latitude, longitude,
    speed, heading, acceleration, altitude, accuracy,
    previousHeading, roadType, trafficDensity,
  } = data;

  // A phone that lost its connection comes back as a new socket, which must get this vehicle's alerts too.
  if (socket.vehicleId !== vehicleId) {
    socket.join(`vehicle:${vehicleId}`);
    socket.vehicleId = vehicleId;
    socket.userId = userId;
  }
  countDistance(socket, { latitude, longitude, speed, accuracy });

  // 1. Store location
  await locationService.updateLocation({
    vehicleId, userId, latitude, longitude,
    speed, heading, acceleration, altitude, accuracy,
    metadata: { roadType, trafficDensity },
  });

  // 2. Behavior event detection
  if (acceleration !== undefined) {
    if (behaviorService.detectHardBrake(acceleration) && await recordMistake(socket, userId, 'hard_brake')) {
      socket.emit('alert:behavior', { type: 'hard_brake', message: 'Hard braking detected' });
    }
  }

  if (previousHeading !== undefined) {
    if (behaviorService.detectSharpTurn(previousHeading, heading, speed)
      && await recordMistake(socket, userId, 'sharp_turn')) {
      socket.emit('alert:behavior', { type: 'sharp_turn', message: 'Sharp turn detected' });
    }
  }

  // 2b. Crash detection from the phone's motion sensor. Runs on every update and
  //     before the nearby-vehicle lookup, so a crash into a tree, a wall or a
  //     vehicle without the app is detected too.
  const impact = data.impact;
  const crashCooldownOver = !socket.lastCrashAt
    || (Date.now() - socket.lastCrashAt) > config.risk.crash.cooldownMs;
  if (impact && crashCooldownOver) {
    const verdict = evaluateCrash({
      impactG: impact.g,
      speedBeforeKmh: impact.speedBeforeKmh,
      speedNowKmh: speed,
    }, config.risk.crash);

    if (verdict.crash) {
      socket.lastCrashAt = Date.now();
      await handleCrashDetection(socket, {
        vehicleId, userId, latitude, longitude,
        impactG: Number(impact.g),
        speedBeforeKmh: Number(impact.speedBeforeKmh),
        severity: verdict.severity,
      });
    } else {
      logger.debug(`Impact ignored for vehicle ${vehicleId}: ${verdict.reason}`);
    }
  }

  // 2c. Black spot (accident-prone zone) ahead: warn once per spot per tracking session.
  const blackSpot = await blackSpotService.getApproachingBlackSpot(latitude, longitude, speed);
  if (blackSpot) {
    if (!socket.alertedBlackSpots) socket.alertedBlackSpots = new Set();
    if (!socket.alertedBlackSpots.has(blackSpot.id)) {
      socket.alertedBlackSpots.add(blackSpot.id);
      socket.emit('alert:blackspot', { ...blackSpot, timestamp: Date.now() });
    }
  }

  // 2d. Hazard ahead reported by another driver (pothole, cattle, ...)
  const hazards = await hazardService.findForDriver(latitude, longitude, speed, userId);
  if (!socket.hazardState) socket.hazardState = newHazardState();
  const hazard = nextHazardAlert(socket.hazardState, hazards, { latitude, longitude, speed, heading }, Date.now());
  if (hazard) socket.emit('alert:hazard', { ...hazard, timestamp: Date.now() });

  // 2e. Someone on foot or on a bicycle ahead. Nothing tells the driver who it is.
  const person = await roadUserService.findAhead(userId, { latitude, longitude, speed, heading });
  if (!socket.warnedPeople) socket.warnedPeople = new Map();
  if (person && shouldWarnDriver(socket.warnedPeople, person.id, Date.now())) {
    socket.emit('alert:road-user', { kind: person.kind, distance: person.distance, timestamp: Date.now() });
  }

  // 2f. Speed limit of this road
  const { tile, status: mapStatus } = mapTileService.getTile({ latitude, longitude, heading, speed });
  await handleSpeedLimit(socket, { tile, mapStatus, userId, latitude, longitude, speed, heading });

  // 3. School, hospital or junction here
  const zone = tile ? pickZone(tile.zones || [], { latitude, longitude, speed }) : null;
  const zoneType = zone?.zoneType || null;
  const zoneLabel = zone?.zoneLabel || null;
  if (!socket.zoneState) socket.zoneState = newZoneState();
  if (shouldAnnounceZone(socket.zoneState, zone, Date.now())) {
    socket.emit('alert:zone', { ...zone, timestamp: Date.now() });
  }

  // 4. Find nearby vehicles
  const nearby = await locationService.getNearbyVehicles(
    vehicleId, latitude, longitude,
    config.risk.proximityThresholdMeters
  );

  // Filter out ALL vehicles owned by this user (not just the active one)
  const Vehicle = require('../models/Vehicle');
  const User = require('../models/User');
  const userVehicles = await Vehicle.find({ owner: userId }).select('_id').lean();
  const userVehicleIds = new Set(userVehicles.map((v) => v._id.toString()));
  const filteredNearby = nearby.filter((v) => !userVehicleIds.has(v.vehicleId.toString()));

  if (filteredNearby.length === 0) {
    socket.emit('risk:clear', { timestamp: Date.now() });
    return;
  }

  // 5. AI decision pipeline
  const ownVehicle = { latitude, longitude, speed, heading, acceleration: acceleration || 0 };
  const driverScore = await behaviorService.getScore(userId);
  const context = {
    weights: config.risk.weights,
    thresholds: {
      maxProximityMeters: config.risk.proximityThresholdMeters,
      criticalDistanceMeters: config.risk.criticalDistanceMeters,
      criticalTtcSeconds: 3,
      maxSpeedKmh: 200,
      maxAcceleration: 10,
    },
    driverBehaviorScore: driverScore ?? undefined, // the engine has its own default
    trafficDensity: trafficDensity || 'unknown',
    roadType: roadType || 'unknown',
  };

  const decision = await aiDecisionService.makeDecision(ownVehicle, filteredNearby, context);

  // 6. Enrich nearby vehicles with details (plate, type, make, model, owner name)
  const enrichedNearby = await Promise.all(
    filteredNearby.map(async (v) => {
      const base = {
        vehicleId: v.vehicleId,
        latitude: v.latitude,
        longitude: v.longitude,
        distance: v.distance,
        speed: v.speed,
      };
      try {
        const vehicle = await Vehicle.findById(v.vehicleId).lean();
        if (vehicle) {
          base.plateNumber = vehicle.plateNumber;
          base.type = vehicle.type;
          base.make = vehicle.make;
          base.model = vehicle.model;
          if (vehicle.owner) {
            const owner = await User.findById(vehicle.owner).select('name').lean();
            if (owner) base.ownerName = owner.name;
          }
        }
      } catch (_) { /* ignore lookup errors */ }
      return base;
    })
  );

  // Emit risk alert to client (include zone for map/GPS context)
  socket.emit('risk:update', {
    ...decision,
    nearbyVehicles: enrichedNearby,
    zoneType: zoneType || null,
    zoneLabel: zoneLabel || null,
  });

  // Emit popup + sound when closest vehicle is within alert range (default 50m; GPS-friendly)
  const alertMeters = config.risk.proximityAlertMeters ?? 50;
  const closestAssessment = decision.assessments?.[0];
  const closestDistance = closestAssessment?.components?.distance ?? enrichedNearby[0]?.distance;
  const closestDirection = closestAssessment?.components?.direction || null;
  const withinAlertRange = closestDistance != null && closestDistance <= alertMeters && enrichedNearby.length > 0;
  if (withinAlertRange) {
    // Vehicle nearby: no Groq AI message — only vehicle details + direction/action from risk engine
    let closest = enrichedNearby[0];
    if (closestAssessment?.vehicleId) {
      const matched = enrichedNearby.find((v) => String(v.vehicleId) === String(closestAssessment.vehicleId));
      if (matched) closest = matched;
    }

    socket.emit('alert:vehicle-nearby', {
      vehicle: { ...closest, distance: closestDistance, direction: closestDirection },
      direction: closestDirection,
      distance: closestDistance,
      message: `Vehicle within ${Math.round(closestDistance)}m`,
      zoneType: zoneType || null,
      zoneLabel: zoneLabel || null,
      playSound: true,
    });
  }

  // 7. Persist high-risk events
  if (decision.riskLevel === 'high') {
    const highestAssessment = decision.assessments[0];

    await RiskEvent.create({
      vehicleId,
      userId,
      nearbyVehicleId: decision.highestRiskVehicle,
      eventType: decision.finalRisk >= 80 ? 'collision_risk' : 'proximity_warning',
      location: { type: 'Point', coordinates: [longitude, latitude] },
      riskScore: decision.deterministicScore,
      riskLevel: decision.riskLevel,
      mlProbability: decision.mlProbability,
      finalRisk: decision.finalRisk,
      details: {
        distance: highestAssessment?.components?.distance,
        relativeSpeed: highestAssessment?.components?.relativeSpeed,
        ttc: highestAssessment?.components?.ttc,
        bearing: highestAssessment?.components?.bearing,
        direction: highestAssessment?.components?.direction,
        ownSpeed: speed,
        nearbySpeed: nearby[0]?.speed,
        recommendedAction: decision.action,
        escapePath: decision.escapePath?.safestDirection,
        explanation: decision.explanation,
      },
    });

    await behaviorService.recordEvent(userId, 'risk_event');

    // Near-miss detection (TTC < 2 seconds)
    if (highestAssessment?.components?.ttc && highestAssessment.components.ttc < 2
      && await recordMistake(socket, userId, 'near_miss')) {
      socket.emit('alert:near-miss', {
        message: 'Near-miss detected!',
        ttc: highestAssessment.components.ttc,
      });
    }
  }

  // 8. Broadcast position to nearby vehicles' rooms
  for (const nearbyVehicle of nearby) {
    io.to(`vehicle:${nearbyVehicle.vehicleId}`).emit('nearby:update', {
      vehicleId,
      latitude,
      longitude,
      speed,
      heading,
      distance: nearbyVehicle.distance,
    });
  }
}

/** Tell the driver the limit of the current road, and warn when it is exceeded. */
async function handleSpeedLimit(socket, { tile, mapStatus, userId, latitude, longitude, speed, heading }) {
  const road = tile && pickRoad(tile.ways, {
    latitude, longitude, heading, speed, previousId: socket.roadId,
  });
  if (!road) {
    socket.emit('speed:limit', { status: tile ? 'none' : mapStatus });
    return;
  }
  socket.roadId = road.roadId;

  const { limit, estimated, roadName } = road;
  const result = nextOverspeed(socket.overspeed, { speed, limit, estimated, now: Date.now() });
  socket.overspeed = result.state;
  socket.emit('speed:limit', {
    status: 'ok', limit, estimated, roadName, over: result.over, warnedAt: result.state.warnedAt,
  });

  if (result.started) {
    socket.emit('alert:behavior', {
      type: 'overspeed',
      message: `Speed limit ${estimated ? `(estimated) ${limit}` : limit} km/h exceeded`,
    });
    // An estimated limit may be wrong, so it never lowers the driver's score.
    if (!estimated) await behaviorService.recordEvent(userId, 'overspeed');
  }
}

// ───────────────────────────────────────────
// CRASH DETECTION & EMERGENCY
// ───────────────────────────────────────────

async function handleCrashDetection(socket, data) {
  const { vehicleId, userId, latitude, longitude, impactG, speedBeforeKmh, severity } = data;
  const countdownSeconds = config.risk.crash.countdownSeconds;

  const incident = await Incident.create({
    vehicleId,
    userId,
    incidentType: 'crash_detected',
    severity,
    location: { type: 'Point', coordinates: [longitude, latitude] },
    description: `Crash detected: ${impactG.toFixed(1)}g impact at about ${speedBeforeKmh.toFixed(0)} km/h`,
    impactData: {
      decelerationG: impactG,
      estimatedSpeed: speedBeforeKmh,
    },
    autoEscalationTimer: countdownSeconds,
  });

  socket.emit('emergency:crash-detected', {
    incidentId: incident._id,
    severity: incident.severity,
    message: 'Possible crash detected! Are you safe?',
    countdownSeconds,
    timestamp: Date.now(),
  });

  logger.warn(`CRASH DETECTED: Vehicle ${vehicleId}, severity=${incident.severity}, impact=${impactG.toFixed(1)}g`);
}

async function handleSafeConfirmation(socket, data) {
  const { incidentId } = data;
  await Incident.findByIdAndUpdate(incidentId, {
    userConfirmedSafe: true,
    userConfirmedSafeAt: new Date(),
    status: 'resolved',
    resolvedAt: new Date(),
  });
  socket.emit('emergency:resolved', { incidentId, message: 'Glad you are safe!' });
  logger.info(`Incident ${incidentId} resolved — user confirmed safe`);
}

async function handleEmergencyReport(socket, data) {
  const { incidentId, vehicleId, userId, latitude, longitude, incidentType, description } = data;

  // No response to a detected crash: escalate that incident instead of creating a duplicate.
  let incident = null;
  if (incidentId) {
    incident = await Incident.findOneAndUpdate(
      { _id: incidentId, userId, status: 'detected' },
      { status: 'confirmed', notes: description || 'No safe confirmation within countdown' },
      { new: true }
    );
  }

  if (!incident) {
    incident = await Incident.create({
      vehicleId,
      userId,
      incidentType: incidentType || 'medical_emergency',
      severity: 'critical',
      status: 'confirmed',
      location: { type: 'Point', coordinates: [longitude, latitude] },
      description: description || 'Emergency reported by user',
    });
  }

  // The server has no SMS/call gateway yet, so it does not claim that anyone
  // was contacted. The app shows one-tap call and message buttons instead.
  socket.emit('emergency:acknowledged', {
    incidentId: incident._id,
    message: 'Emergency recorded. Call 112 or message your emergency contacts now.',
    notified: false,
  });

  logger.warn(`EMERGENCY REPORT: Vehicle ${vehicleId}, type=${incident.incidentType}, incident=${incident._id}`);
}

function getIO() {
  return io;
}

module.exports = { initializeSocket, getIO };
