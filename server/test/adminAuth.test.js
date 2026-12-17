const { test } = require('node:test');
const assert = require('node:assert');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { login, protectAdmin } = require('../middleware/adminAuth');

const tryLogin = async (body, auth, env = 'development') => {
  config.adminAuth = auth;
  const savedEnv = config.server.env;
  config.server.env = env;
  let result;
  await login({ body }, { json: (data) => { result = data; } }, (err) => { result = err; });
  config.server.env = savedEnv;
  return result;
};
const AUTH = { username: 'boss', password: 'short-pw' };

test('admin login stays closed when no password is configured', async () => {
  const r = await tryLogin({ username: '', password: '' }, { username: '', password: '' });
  assert.equal(r.statusCode, 503);
});

test('admin login refuses a short password in production', async () => {
  const r = await tryLogin(AUTH, AUTH, 'production');
  assert.equal(r.statusCode, 503);
});

test('admin login accepts only the configured pair', async () => {
  assert.equal((await tryLogin({ username: 'boss', password: 'nope' }, AUTH)).statusCode, 401);
  assert.equal((await tryLogin({ username: 'boss', password: { $ne: '' } }, AUTH)).statusCode, 401);
  assert.ok((await tryLogin(AUTH, AUTH)).token);
});

test('an app user token does not open the admin panel', () => {
  const run = (token) => {
    let err;
    protectAdmin({ headers: { authorization: `Bearer ${token}` } }, {}, (e) => { err = e; });
    return err;
  };
  assert.equal(run(jwt.sign({ id: 'abc' }, config.jwt.secret)).statusCode, 401);
  assert.equal(run(jwt.sign({ typ: 'admin', username: 'boss' }, config.jwt.secret)), undefined);
});
