const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const config = require('../config');
config.jwt.secret = config.jwt.secret || 'test-secret';
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { requestLimitKey } = require('../middleware/requestLimit');

const ID = '507f1f77bcf86cd799439011';
const token = jwt.sign({ id: ID }, config.jwt.secret);
const request = (t) => ({ headers: t ? { authorization: `Bearer ${t}` } : {}, ip: '10.0.0.1' });

/** Runs protect with a pretend database and gives the status code, or 200. */
async function status(t, select) {
  const original = User.findById;
  User.findById = () => ({ select });
  let err;
  try {
    await protect(request(t), {}, (e) => { err = e; });
  } finally {
    User.findById = original;
  }
  return err ? err.statusCode : 200;
}

test('a working login passes, a wrong, blocked or deleted one is refused', async () => {
  assert.equal(await status(token, async () => ({ _id: ID, isActive: true })), 200);
  assert.equal(await status('wrong', async () => ({ _id: ID })), 401);
  assert.equal(await status(null, async () => ({ _id: ID })), 401);
  assert.equal(await status(token, async () => ({ _id: ID, isActive: false })), 401);
  assert.equal(await status(token, async () => null), 401);
});

test('a database failure does not end the login', async () => {
  assert.equal(await status(token, async () => { throw new Error('timeout'); }), 503);
});

test('signed-in people are counted one by one, everyone else by address', () => {
  assert.equal(requestLimitKey(request(token)), `user:${ID}`);
  assert.equal(requestLimitKey(request()), '10.0.0.1');
  assert.equal(requestLimitKey(request(jwt.sign({ id: ID }, 'other-secret'))), '10.0.0.1');
});
