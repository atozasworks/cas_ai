const rateLimit = require('express-rate-limit');

/**
 * For routes that a phone calls every few seconds. Counted per person instead of per
 * address, because many phones share one mobile network address. Use after `protect`.
 */
const positionLimit = rateLimit({
  windowMs: 60000,
  max: 40,
  keyGenerator: (req) => String(req.user._id),
  message: { success: false, message: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

/** These routes use `positionLimit` and not the general limit per address. */
const isPositionRoute = (path) => path === '/api/v1/road-users/position' || /^\/api\/v1\/vehicles\/[^/]+\/siren$/.test(path);

module.exports = { positionLimit, isPositionRoute };
