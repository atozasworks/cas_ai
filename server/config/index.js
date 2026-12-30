const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const parseCsv = (value) =>
  String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const parseOrigins = parseCsv;
const normalizeOrigin = (origin) => {
  const raw = String(origin || '').trim();
  if (!raw) return '';
  const sanitized = raw.replace(/\/+$/, '');

  try {
    const parsed = new URL(sanitized);
    const protocol = parsed.protocol.toLowerCase();
    const host = parsed.hostname.toLowerCase().replace(/\.+$/, '');
    const isDefaultPort = (protocol === 'http:' && parsed.port === '80')
      || (protocol === 'https:' && parsed.port === '443');
    const port = parsed.port && !isDefaultPort ? `:${parsed.port}` : '';
    return `${protocol}//${host}${port}`;
  } catch (_) {
    return sanitized.toLowerCase().replace(/\.+$/, '');
  }
};
const isIpLikeHost = (host) => /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
const withWwwVariants = (origin) => {
  const normalized = normalizeOrigin(origin);
  if (!normalized) return [];

  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname;
    if (host === 'localhost' || isIpLikeHost(host)) return [normalized];

    const baseHost = host.startsWith('www.') ? host.slice(4) : host;
    const protocol = parsed.protocol;
    const port = parsed.port ? `:${parsed.port}` : '';
    return [
      `${protocol}//${baseHost}${port}`,
      `${protocol}//www.${baseHost}${port}`,
    ];
  } catch (_) {
    return [normalized];
  }
};
const localDevOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:5000',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5000',
  'http://localhost:7760',
  'http://127.0.0.1:7760',
];
const configuredOrigins = parseOrigins(process.env.CORS_ORIGINS || process.env.CLIENT_URL);
const redisDbParsed = parseInt(process.env.REDIS_DB, 10);
const redisDb = Number.isNaN(redisDbParsed) ? 0 : redisDbParsed;
const allowedOrigins = Array.from(
  new Set(
    process.env.NODE_ENV === 'development'
      ? [...configuredOrigins, ...localDevOrigins]
      : configuredOrigins
  )
);
const normalizedAllowedOrigins = Array.from(new Set(
  allowedOrigins.flatMap((origin) => withWwwVariants(origin)).filter(Boolean)
));
const allowedOriginSet = new Set(normalizedAllowedOrigins);
// Dev only: phones/tablets on the same Wi-Fi open the app via the machine's LAN IP
// (e.g. http://192.168.137.1:7760), which can't be listed statically.
const isPrivateLanHost = (host) => {
  if (host === 'localhost') return true;
  if (!isIpLikeHost(host)) return false;
  const [a, b] = host.split('.').map(Number);
  return a === 127 || a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
};
const isOriginAllowed = (origin) => {
  if (!origin) return true;
  if (allowedOriginSet.has(normalizeOrigin(origin))) return true;
  if (process.env.NODE_ENV === 'development') {
    try {
      return isPrivateLanHost(new URL(origin).hostname.toLowerCase());
    } catch (_) {
      return false;
    }
  }
  return false;
};
const publicApiUrl = process.env.PUBLIC_API_URL || process.env.REACT_APP_API_URL || '/api/v1';
const publicGoogleClientId =
  process.env.PUBLIC_GOOGLE_CLIENT_ID
  || process.env.REACT_APP_GOOGLE_CLIENT_ID
  || process.env.GOOGLE_CLIENT_ID
  || '';
const googleClientIdByOrigin = new Map();
for (const entry of parseCsv(process.env.PUBLIC_GOOGLE_CLIENT_ID_BY_ORIGIN)) {
  const eq = entry.indexOf('=');
  if (eq <= 0) continue;
  const origin = normalizeOrigin(entry.slice(0, eq));
  const clientId = entry.slice(eq + 1).trim();
  if (origin && clientId) googleClientIdByOrigin.set(origin, clientId);
}
const googleClientIdForOrigin = (origin) => {
  const normalized = normalizeOrigin(origin);
  if (normalized && googleClientIdByOrigin.has(normalized)) {
    return googleClientIdByOrigin.get(normalized);
  }
  return String(publicGoogleClientId || '').trim();
};
const googleClientIds = Array.from(new Set([
  ...parseCsv(process.env.GOOGLE_CLIENT_IDS || process.env.GOOGLE_CLIENT_ID),
  publicGoogleClientId,
  ...googleClientIdByOrigin.values(),
].map((id) => String(id || '').trim()).filter(Boolean)));

const config = {
  server: {
    port: parseInt(process.env.PORT, 10) || 5000,
    env: process.env.NODE_ENV || 'development',
    isProduction: process.env.NODE_ENV === 'production',
  },

  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cas_db',
    options: {
      maxPoolSize: 50,
      minPoolSize: 10,
      socketTimeoutMS: 45000,
      serverSelectionTimeoutMS: 5000,
      heartbeatFrequencyMS: 10000,
    },
  },

  redis: {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: redisDb,
    retryDelayMs: 3000,
    maxRetries: 3,
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'dev_secret_change_in_prod',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  /** Admin panel login (/home/admin). No built-in password: unset means the panel is closed. */
  adminAuth: {
    username: String(process.env.ADMIN_USERNAME || '').trim(),
    password: String(process.env.ADMIN_PASSWORD || ''),
  },

  ai: {
    provider: process.env.AI_PROVIDER || 'groq',
    /** Optional: replaces the provider's built-in model. */
    model: String(process.env.AI_MODEL || '').trim(),
    openai: { apiKey: process.env.OPENAI_API_KEY },
    groq: { apiKey: process.env.GROQ_API_KEY },
    deepseek: { apiKey: process.env.DEEPSEEK_API_KEY },
  },

  /** Roads and zones from OpenStreetMap; servers are tried in order (comma-separated). */
  map: {
    overpassUrls: (process.env.OVERPASS_URLS
      || 'https://overpass-api.de/api/interpreter,https://overpass.private.coffee/api/interpreter')
      .split(',').map((url) => url.trim()).filter(Boolean),
  },

  risk: {
    proximityThresholdMeters: parseFloat(process.env.PROXIMITY_THRESHOLD_METERS) || 500,
    criticalDistanceMeters: parseFloat(process.env.CRITICAL_DISTANCE_METERS) || 20,
    /** Distance (m) at which to show popup + sound alert when another vehicle is nearby */
    proximityAlertMeters: parseFloat(process.env.PROXIMITY_ALERT_METERS) || 50,
    gpsUpdateIntervalMs: parseInt(process.env.GPS_UPDATE_INTERVAL_MS, 10) || 3000,
    /** Crash detection from the phone's motion sensor (see utils/crashDetector.js) */
    crash: {
      impactG: parseFloat(process.env.CRASH_IMPACT_G) || 4,
      criticalImpactG: parseFloat(process.env.CRASH_CRITICAL_IMPACT_G) || 8,
      minSpeedBeforeKmh: parseFloat(process.env.CRASH_MIN_SPEED_KMH) || 20,
      countdownSeconds: parseInt(process.env.CRASH_COUNTDOWN_SECONDS, 10) || 30,
      /** Ignore further impacts from the same phone for this long after a crash alert */
      cooldownMs: parseInt(process.env.CRASH_COOLDOWN_MS, 10) || 60000,
    },
    weights: {
      proximity: parseFloat(process.env.WEIGHT_PROXIMITY) || 0.35,
      relativeSpeed: parseFloat(process.env.WEIGHT_RELATIVE_SPEED) || 0.30,
      directionAlignment: parseFloat(process.env.WEIGHT_DIRECTION_ALIGNMENT) || 0.20,
      acceleration: parseFloat(process.env.WEIGHT_ACCELERATION) || 0.15,
    },
  },

  socket: {
    pingInterval: parseInt(process.env.SOCKET_PING_INTERVAL, 10) || 10000,
    pingTimeout: parseInt(process.env.SOCKET_PING_TIMEOUT, 10) || 5000,
  },

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    callbackUrl: process.env.GOOGLE_CALLBACK_URL || '',
    clientIds: googleClientIds,
  },

  atozas: {
    enabled: process.env.ATOZAS_SSO_ENABLED === 'true',
    autoRedirect: process.env.ATOZAS_AUTO_REDIRECT === 'true',
    issuer: String(process.env.ATOZAS_ISSUER || '').trim().replace(/\/+$/, ''),
    clientId: String(process.env.ATOZAS_CLIENT_ID || '').trim() === 'ucasapp'
      ? 'ucasaapp'
      : String(process.env.ATOZAS_CLIENT_ID || '').trim(),
    clientSecret: String(process.env.ATOZAS_CLIENT_SECRET || '').trim(),
    redirectUri: String(process.env.ATOZAS_REDIRECT_URI || '').trim(),
    scope: String(process.env.ATOZAS_SCOPE || 'openid email profile').trim(),
    authorizeUrl: String(process.env.ATOZAS_AUTHORIZE_URL || '').trim(),
    tokenUrl: String(process.env.ATOZAS_TOKEN_URL || '').trim(),
    userinfoUrl: String(process.env.ATOZAS_USERINFO_URL || '').trim(),
    revokeUrl: String(process.env.ATOZAS_REVOKE_URL || '').trim(),
    tokenAuthStyle: String(process.env.ATOZAS_TOKEN_AUTH_STYLE || 'body').trim().toLowerCase(),
    homepageKey: String(process.env.ATOZAS_HOMEPAGE_KEY || '').trim(),
    sessionCookieName: String(process.env.ATOZAS_SESSION_COOKIE_NAME || 'cas_atozas_sid').trim(),
    sessionSecret: String(process.env.ATOZAS_SESSION_SECRET || '').trim(),
    sessionMaxAgeDays: parseInt(process.env.ATOZAS_SESSION_MAX_AGE_DAYS, 10) || 30,
    sessionCollection: String(process.env.ATOZAS_SESSION_COLLECTION || 'atozas_sessions').trim(),
    cookieSecure: process.env.ATOZAS_COOKIE_SECURE === 'true'
      ? true
      : process.env.ATOZAS_COOKIE_SECURE === 'false'
        ? false
        : process.env.NODE_ENV === 'production',
    cookieSameSite: String(process.env.ATOZAS_COOKIE_SAMESITE || 'lax').trim().toLowerCase(),
  },

  publicClient: {
    apiUrl: String(publicApiUrl || '/api/v1').trim(),
    googleClientId: String(publicGoogleClientId || '').trim(),
    googleClientIdForOrigin,
  },

  cors: {
    allowedOrigins: normalizedAllowedOrigins,
    isOriginAllowed,
    normalizeOrigin,
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 60000,
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100,
  },

  logging: {
    level: process.env.LOG_LEVEL || 'debug',
  },
};

module.exports = config;
