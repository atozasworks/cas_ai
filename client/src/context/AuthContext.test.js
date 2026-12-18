import React from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider, useAuth } from './AuthContext';
import { authAPI } from '../services/api';

jest.mock('../services/api', () => ({ authAPI: { getMe: jest.fn() } }));
jest.mock('../services/runtimeConfig', () => ({
  loadRuntimeConfig: () => Promise.resolve(), getRuntimeConfig: () => ({}),
}));

let auth;
let root;
function Probe() { auth = useAuth(); return null; }

const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const until = async (check) => {
  for (let i = 0; i < 100 && !check(); i += 1) await pause(20); // eslint-disable-line no-await-in-loop
  expect(check()).toBe(true);
};
const open = async () => {
  auth = null;
  root = createRoot(document.createElement('div'));
  root.render(<AuthProvider><Probe /></AuthProvider>);
  await until(() => auth?.loading === false);
};

beforeEach(() => {
  localStorage.setItem('cas_token', 't');
  localStorage.setItem('cas_user', JSON.stringify({ name: 'Asha' }));
  authAPI.getMe.mockReset();
});
afterEach(() => { root.unmount(); localStorage.clear(); });

test('no network or a busy server keeps the login, and it is checked again', async () => {
  authAPI.getMe.mockRejectedValueOnce(new Error('Network Error'));
  await open();
  expect(auth.isAuthenticated).toBe(true);
  expect(auth.user.name).toBe('Asha');
  expect(localStorage.getItem('cas_token')).toBe('t');

  authAPI.getMe.mockResolvedValue({ user: { name: 'Asha K' } });
  await pause(50);
  window.dispatchEvent(new Event('online'));
  await until(() => auth.user.name === 'Asha K');

  await pause(50);
  window.dispatchEvent(new Event('online')); // confirmed, so not asked again
  await pause(50);
  expect(authAPI.getMe).toHaveBeenCalledTimes(2);
});

test('a login refused by the server ends', async () => {
  authAPI.getMe.mockImplementation(() => {
    localStorage.removeItem('cas_token'); // what api.js does on a 401
    localStorage.removeItem('cas_user');
    return Promise.reject(new Error('Not authorized'));
  });
  await open();
  expect(auth.isAuthenticated).toBe(false);
});
