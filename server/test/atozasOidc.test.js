const test = require('node:test');
const assert = require('node:assert/strict');

// The ATOZAS addresses are read when the service is loaded. No request leaves this test.
Object.assign(process.env, {
  ATOZAS_SSO_ENABLED: 'true',
  ATOZAS_ISSUER: 'https://old.example/sso',
  ATOZAS_CLIENT_ID: 'testapp',
  ATOZAS_CLIENT_SECRET: 'test-secret',
  ATOZAS_REDIRECT_URI: 'https://app.example/auth/atozas/callback',
  ATOZAS_AUTHORIZE_URL: 'https://old.example/sso/authorize',
  ATOZAS_TOKEN_URL: 'https://old.example/sso/token',
  ATOZAS_USERINFO_URL: 'https://old.example/sso/userinfo',
  ATOZAS_REVOKE_URL: 'https://old.example/sso/revoke',
  ATOZAS_TOKEN_AUTH_STYLE: 'body',
  LOG_LEVEL: 'error',
});

const { exchangeCode, fetchUserInfo } = require('../services/atozasOidc');

const json = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});
const redirect = (location) => new Response(null, { status: 302, headers: { Location: location } });

const withFetch = async (answer, run) => {
  const realFetch = global.fetch;
  const calls = [];
  global.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    return answer(String(url));
  };
  try {
    await run(calls);
  } finally {
    global.fetch = realFetch;
  }
};

// The old ATOZAS address (www.ucasaapp.com/atozaswebsite/sso) answers 302 to atozasindia.in/sso.
// Node's fetch would turn the POST into a GET with no body: "Method not allowed. Use POST."
test('the token exchange stays a POST with its body when ATOZAS redirects to a new address', async () => {
  await withFetch(
    (url) => (url.startsWith('https://old.example/')
      ? redirect('https://new.example/sso/token.php')
      : json(200, { access_token: 'at', refresh_token: 'rt', id_token: 'it' })),
    async (calls) => {
      const tokens = await exchangeCode({ code: 'the-code', verifier: 'the-verifier' });

      assert.equal(tokens.accessToken, 'at');
      assert.equal(calls.length, 2);
      assert.equal(calls[1].url, 'https://new.example/sso/token.php');
      assert.equal(calls[1].options.method, 'POST');
      const sent = new URLSearchParams(calls[1].options.body);
      assert.equal(sent.get('code'), 'the-code');
      assert.equal(sent.get('code_verifier'), 'the-verifier');
      assert.equal(sent.get('client_secret'), 'test-secret');
    }
  );
});

test('userinfo keeps the access token when ATOZAS redirects to a new address', async () => {
  await withFetch(
    (url) => (url.startsWith('https://old.example/')
      ? redirect('https://new.example/sso/userinfo.php')
      : json(200, { email: 'person@app.example' })),
    async (calls) => {
      const profile = await fetchUserInfo('the-token');

      assert.equal(profile.email, 'person@app.example');
      assert.equal(calls[1].url, 'https://new.example/sso/userinfo.php');
      assert.equal(calls[1].options.headers.Authorization, 'Bearer the-token');
    }
  );
});

test('a redirect from https to http is not followed', async () => {
  await withFetch(
    () => redirect('http://new.example/sso/token.php'),
    async (calls) => {
      await assert.rejects(exchangeCode({ code: 'the-code' }));
      assert.equal(calls.length, 1);
    }
  );
});

test('a redirect that never ends is given up after a few hops', async () => {
  await withFetch(
    () => redirect('https://old.example/sso/token'),
    async (calls) => {
      await assert.rejects(exchangeCode({ code: 'the-code' }));
      assert.equal(calls.length, 4);
    }
  );
});
