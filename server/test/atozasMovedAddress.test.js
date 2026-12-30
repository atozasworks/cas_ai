const test = require('node:test');
const assert = require('node:assert/strict');

// A server/.env written before ATOZAS moved: every address is on www.ucasaapp.com/atozaswebsite/sso,
// which the app itself now answers with its own page. No request leaves this test.
Object.assign(process.env, {
  ATOZAS_SSO_ENABLED: 'true',
  ATOZAS_ISSUER: 'https://www.ucasaapp.com/atozaswebsite/sso',
  ATOZAS_CLIENT_ID: 'ucasaapp',
  ATOZAS_CLIENT_SECRET: 'test-secret',
  ATOZAS_SESSION_SECRET: 'test-session-secret',
  ATOZAS_REDIRECT_URI: 'https://www.ucasaapp.com/auth/atozas/callback',
  ATOZAS_AUTHORIZE_URL: 'https://www.ucasaapp.com/atozaswebsite/sso/authorize',
  ATOZAS_TOKEN_URL: 'https://www.ucasaapp.com/atozaswebsite/sso/token',
  ATOZAS_USERINFO_URL: 'https://ucasaapp.com/atozaswebsite/sso/userinfo',
  ATOZAS_REVOKE_URL: 'https://www.ucasaapp.com/atozaswebsite/sso/revoke',
  ATOZAS_TOKEN_AUTH_STYLE: 'body',
  LOG_LEVEL: 'error',
});

const realWarn = console.warn;
const warnings = [];
console.warn = (...args) => warnings.push(args.join(' '));
const config = require('../config');
const { buildAuthorizeUrl, exchangeCode, isConfigured } = require('../services/atozasOidc');
console.warn = realWarn;

test('a .env with the old ATOZAS address is read as atozasindia.in/sso', () => {
  assert.equal(config.atozas.issuer, 'https://atozasindia.in/sso');
  assert.equal(config.atozas.authorizeUrl, 'https://atozasindia.in/sso/authorize');
  assert.equal(config.atozas.tokenUrl, 'https://atozasindia.in/sso/token');
  assert.equal(config.atozas.userinfoUrl, 'https://atozasindia.in/sso/userinfo');
  assert.equal(config.atozas.revokeUrl, 'https://atozasindia.in/sso/revoke');
  // The address ATOZAS sends the person back to is this app's own and stays as it is.
  assert.equal(config.atozas.redirectUri, 'https://www.ucasaapp.com/auth/atozas/callback');
  assert.equal(isConfigured(), true);
  assert.equal(warnings.length, 1, 'the server log says once that .env needs correcting');
});

test('the login buttons open the ATOZAS login page, not this app', async () => {
  const url = new URL(await buildAuthorizeUrl({ state: 'a'.repeat(64), challenge: 'c', nonce: 'n' }));
  assert.equal(url.origin + url.pathname, 'https://atozasindia.in/sso/authorize');
  assert.equal(url.searchParams.get('redirect_uri'), 'https://www.ucasaapp.com/auth/atozas/callback');
});

test('the code is exchanged at atozasindia.in with POST', async () => {
  const realFetch = global.fetch;
  const calls = [];
  global.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method });
    return new Response(JSON.stringify({ access_token: 'token-1' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  try {
    const tokens = await exchangeCode({ code: 'code-1', verifier: 'verifier-1' });
    assert.equal(tokens.accessToken, 'token-1');
  } finally {
    global.fetch = realFetch;
  }
  assert.deepEqual(calls, [{ url: 'https://atozasindia.in/sso/token', method: 'POST' }]);
});
