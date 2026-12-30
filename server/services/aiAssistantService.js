/**
 * ============================================================
 * AI CONVERSATIONAL DRIVING ASSISTANT
 * ============================================================
 *
 * Modular integration with OpenAI / Groq / DeepSeek.
 * Provides context-aware driving advice and safety insights.
 * ============================================================
 */

const config = require('../config');
const logger = require('../middleware/logger');

const SYSTEM_PROMPT = `You are CAS-AI, an intelligent driving safety assistant integrated into a real-time collision avoidance system. Your role:
- Provide clear, concise driving safety advice
- Explain risk alerts in plain language
- Suggest defensive driving techniques
- Answer questions about road safety
- Never encourage reckless driving
- Keep responses under 150 words for quick readability
- If given vehicle telemetry context, reference specific data points
- You know only the driving context given to you: never claim to have cameras, radar or other sensors
- Reply in the language of the question. Kannada or Hindi typed in English letters is still that language: reply in it the same way
- Write plain text only: no Markdown, no asterisks, no headings. Use short lines
- Questions about "the app", "the system" or "the project" are about this app: answer them only from the facts below`;

/**
 * What the assistant knows about the app itself. Without it, a question such as "how do I add
 * a vehicle?" is answered with made-up menus. Keep it in step with the screens of the client.
 */
const APP_GUIDE = `FACTS ABOUT THIS APP (UCASAAPP)
What it does: while a vehicle is tracked, the app uses the phone's GPS to warn the driver about nearby vehicles of other app users, accident-prone places, dangers reported by others, school and hospital zones and speed limits. It can detect a possible crash; the crash screen then has one-tap buttons to message the emergency contacts with the location.
The app works with the phone alone. Nothing is connected to the vehicle: no Bluetooth, no device in the vehicle, no camera.
Menu: Home, Analytics, Report Danger, Bike / Walk, Safe Reach, Accident Help. Settings, Download App and Logout open from the profile picture at the top. On a phone the bottom bar has Home, Track, Alerts and Profile. The language and the light or dark theme are chosen at the top.
Add a vehicle: Home > Vehicles > Add (the button with a plus sign). Choose Select Vehicle Type (Car, Truck, Motorcycle, Bus, Bicycle or Ambulance), Select Make and Select Model, type the Plate Number (like KA19AB1234) and the Phone Number, then press Save Vehicle.
Start the warnings: Home > Vehicles, press Track beside the vehicle. Press Stop to end.
Delete a vehicle: Home > Vehicles, press the bin button beside the vehicle.
Home also shows the map, the risk panel, the proximity radar, the escape direction and this assistant.
Analytics: score breakdown, recent trips, alerts and lifetime statistics.
Report Danger: tell others about a pothole, cattle, water or another danger on the road (1. Where? 2. What did you see?), or suggest an accident-prone place, which an admin approves. Never while driving.
Bike / Walk: warnings for people who walk or cycle. Choose how you travel, then start. It warns only about people who use this app.
Safe Reach: open Safe Reach from the menu, tap the destination on the map, type its name (it is needed) and press Start trip. The app then shows a link; the user sends it to the family with Send on WhatsApp or Copy. The app does not send it by itself. The family sees where the user is, and when they arrive, without the app. Press I have arrived or Stop sharing to end.
Sign in: with a 4-digit code (OTP) sent to the email address, with Continue with Google, or with Continue with ATOZAS. The app has no password.
Accident Help: call 112, first aid step by step, your location, the nearest hospital and the rights of a helper.
Settings has six sections: 1 Profile, 2 Emergency Contacts (name and phone, then Add Contact), 3 Alert Preferences (sound and voice), 4 Test Alerts, 5 My Safety Score, 6 Report a danger.
An ambulance can ask drivers to give way only after the admin approves it.
If these facts do not answer a question about the app, say that you are not sure and name the page where the user can look. Never invent menus, settings, fields or steps.`;

/** The chat shows plain text, so Markdown marks would be seen as stray signs. */
const plainText = (text) => text
  .replace(/^(\s*)\*\s+/gm, '$1- ')
  .replace(/\*+/g, '')
  .replace(/^#+\s*/gm, '')
  .replace(/[ \t]+$/gm, '')
  .trim();

function getProviderConfig() {
  const provider = config.ai.provider;
  const providers = {
    openai: {
      url: 'https://api.openai.com/v1/chat/completions',
      key: config.ai.openai.apiKey,
      model: 'gpt-4o-mini',
    },
    groq: {
      url: 'https://api.groq.com/openai/v1/chat/completions',
      key: config.ai.groq.apiKey,
      // Of Groq's models, this one also answers Kannada typed in English letters well.
      // It thinks before it answers; "low" keeps that short, so the answer is not cut off.
      model: 'openai/gpt-oss-120b',
      extra: { reasoning_effort: 'low' },
    },
    deepseek: {
      url: 'https://api.deepseek.com/v1/chat/completions',
      key: config.ai.deepseek.apiKey,
      model: 'deepseek-chat',
    },
  };
  const chosen = providers[provider] || providers.groq;
  // Providers retire models. AI_MODEL in .env names another one without a change of code.
  // "extra" belongs to the built-in model; another model may refuse it.
  return config.ai.model ? { ...chosen, model: config.ai.model, extra: {} } : chosen;
}

/** Why the AI service refused, with its own explanation, for the log. */
async function refusal(response) {
  const body = await response.json().catch(() => null);
  const detail = body?.error?.message;
  return `AI API returned ${response.status}${detail ? `: ${String(detail).slice(0, 200)}` : ''}`;
}

/**
 * @param {string} userMessage
 * @param {Object|null} drivingContext
 * @param {Array<{role: 'user'|'assistant', text: string}>} history - Earlier messages of this
 *   chat, oldest first, so a follow-up question ("why?") is understood.
 */
async function chat(userMessage, drivingContext = null, history = []) {
  const providerCfg = getProviderConfig();

  if (!providerCfg.key) {
    logger.warn(`AI assistant has no API key for "${config.ai.provider}": a standard answer was given`);
    return {
      response: generateOfflineResponse(userMessage, drivingContext),
      provider: 'offline',
    };
  }

  try {
    const messages = [{ role: 'system', content: `${SYSTEM_PROMPT}\n\n${APP_GUIDE}` }];

    if (drivingContext) {
      messages.push({
        role: 'system',
        content: `Current driving context: Speed=${drivingContext.speed}km/h, ` +
          `Risk Level=${drivingContext.riskLevel || 'low'}, ` +
          `Nearby Vehicles=${drivingContext.nearbyCount || 0}, ` +
          `Road Type=${drivingContext.roadType || 'unknown'}`,
      });
    }

    history.forEach(({ role, text }) => messages.push({ role, content: text }));
    messages.push({ role: 'user', content: userMessage });

    const response = await fetch(providerCfg.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${providerCfg.key}`,
      },
      body: JSON.stringify({
        model: providerCfg.model,
        messages,
        // Room for 150 words in Kannada letters, which take more tokens than English.
        max_tokens: 700,
        // Low, so the steps of the app guide are repeated as they are and not embroidered.
        temperature: 0.3,
        ...providerCfg.extra,
      }),
    });

    if (!response.ok) {
      throw new Error(await refusal(response));
    }

    const data = await response.json();
    const answer = plainText(data.choices?.[0]?.message?.content || '');
    if (!answer) throw new Error('AI API returned an empty answer');
    return {
      response: answer,
      provider: config.ai.provider,
      model: providerCfg.model,
    };
  } catch (err) {
    // The reason is part of the text: the logger drops a second argument.
    logger.error(`AI assistant API call failed (${config.ai.provider}): ${err.message}`);
    return {
      response: generateOfflineResponse(userMessage, drivingContext),
      provider: 'offline',
      error: err.message,
    };
  }
}

function generateOfflineResponse(userMessage, context) {
  const lower = userMessage.toLowerCase();

  if (lower.includes('risk') || lower.includes('danger')) {
    if (context && context.riskLevel === 'high') {
      return 'Your current risk level is high. Reduce speed, increase following distance, and stay alert for nearby vehicles.';
    }
    return 'Monitor your surroundings, maintain safe following distance, and reduce speed in uncertain conditions.';
  }

  if (lower.includes('speed')) {
    if (context && context.speed > 100) {
      return `You are traveling at ${context.speed} km/h. Consider reducing speed, especially in areas with traffic.`;
    }
    return 'Always obey posted speed limits and adjust speed for road and weather conditions.';
  }

  if (lower.includes('brake') || lower.includes('stop')) {
    return 'When braking, apply pressure smoothly and progressively. Hard braking should be reserved for emergencies only.';
  }

  if (lower.includes('weather') || lower.includes('rain') || lower.includes('fog')) {
    return 'In poor weather: reduce speed by 30%, increase following distance to 4+ seconds, turn on headlights, and avoid sudden maneuvers.';
  }

  return 'Drive safely: maintain awareness, follow traffic rules, keep a safe following distance, and avoid distractions.';
}

/**
 * Analyze map and location with Groq AI to produce a short, correct popup recommendation.
 * Supports zone context (school, hospital, junction) for driving-friendly messages.
 * @param {Object} ctx - { ownVehicle, closestVehicle, decision, roadType, trafficDensity, zoneType, zoneLabel }
 * @returns {Promise<string>} One short sentence for the driver.
 */
async function analyzeMapAndLocationForPopup(ctx) {
  const providerCfg = getProviderConfig();
  const {
    ownVehicle = {}, closestVehicle = {}, decision = {},
    roadType = 'unknown', trafficDensity = 'unknown',
    zoneType = null, zoneLabel = null,
  } = ctx;

  const fallback = () => {
    if (zoneLabel) return `${zoneLabel} — Reduce speed and drive carefully.`;
    const dir = decision.escapePath?.safestDirection;
    const dirLabel = dir ? (dir === 'left' ? 'Left' : dir === 'right' ? 'Right' : dir === 'front' ? 'Ahead' : 'Behind') : '';
    if (decision.actionLabel) return `${decision.actionLabel}${dirLabel ? ` — move toward ${dirLabel} side.` : ''}`;
    return dirLabel ? `Move your vehicle to the ${dirLabel} side to stay safe.` : 'Reduce speed and stay alert.';
  };

  if (!providerCfg.key) return fallback();

  const zoneLine = (zoneType && zoneLabel) ? `- Current zone: ${zoneLabel}. Mention this in your message.` : '';
  const userContent = [
    'Map and location context for a real-time collision avoidance popup:',
    `- Your vehicle: speed ${ownVehicle.speed ?? 0} km/h, heading ${ownVehicle.heading ?? 0}°.`,
    `- Nearby vehicle: ${closestVehicle.distance != null ? `${Math.round(closestVehicle.distance)} m` : 'close'}, direction: ${closestVehicle.direction ?? 'nearby'}.`,
    `- Recommended action: ${decision.actionLabel ?? 'maintain_speed'}. Safest direction: ${decision.escapePath?.safestDirection ?? 'unknown'}.`,
    `- Road: ${roadType}, traffic: ${trafficDensity}.`,
    zoneLine,
    'Reply with exactly ONE short sentence (under 100 characters) telling the driver what to do. If there is a zone (school/hospital/junction), start with that (e.g. "School zone — reduce speed."). Be specific. No quotes, no preamble.',
  ].filter(Boolean).join('\n');

  const systemPrompt = 'You are a driving safety assistant. Given real-time map and location data (and optional zone: school, hospital, junction), output only one brief, clear, driving-friendly instruction. No explanation, no bullet points.';

  try {
    const response = await fetch(providerCfg.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${providerCfg.key}`,
      },
      body: JSON.stringify({
        model: providerCfg.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
        max_tokens: 200,
        temperature: 0.3,
        ...providerCfg.extra,
      }),
    });

    if (!response.ok) throw new Error(await refusal(response));

    const data = await response.json();
    const text = plainText(data.choices?.[0]?.message?.content || '');
    if (text.length > 0 && text.length <= 200) return text;
    return fallback();
  } catch (err) {
    logger.warn(`AI popup analysis failed, using fallback: ${err.message}`);
    return fallback();
  }
}

module.exports = { chat, generateOfflineResponse, analyzeMapAndLocationForPopup };
