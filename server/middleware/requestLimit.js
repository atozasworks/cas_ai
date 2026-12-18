const jwt = require('jsonwebtoken');
const config = require('../config');

/**
 * Whom the general request limit counts. A signed-in person is counted alone, because many
 * phones share one mobile network address. Without a valid login it is the address.
 */
const requestLimitKey = (req) => {
  const [scheme, token] = String(req.headers.authorization || '').split(' ');
  if (scheme === 'Bearer' && token) {
    try {
      const { id } = jwt.verify(token, config.jwt.secret);
      if (id) return `user:${id}`;
    } catch {
      // Not a valid login: counted by address, so made-up tokens give no extra requests.
    }
  }
  return req.ip;
};

module.exports = { requestLimitKey };
