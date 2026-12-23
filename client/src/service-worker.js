/* eslint-disable no-restricted-globals */
import { clientsClaim } from 'workbox-core';
import { ExpirationPlugin } from 'workbox-expiration';
import { precacheAndRoute, createHandlerBoundToURL } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { StaleWhileRevalidate, NetworkFirst } from 'workbox-strategies';

// A service worker that answered the login addresses with the app page kept everyone logged out.
// The corrected one must replace it at once, not only after every tab of the site is closed.
self.addEventListener('install', () => {
  self.skipWaiting();
});
clientsClaim();

precacheAndRoute(self.__WB_MANIFEST);

// Addresses the server must answer itself. The login buttons open /api/auth/atozas and ATOZAS
// comes back to /auth/atozas/callback: page loads, not API calls. Answering them with index.html
// sends the person to /home still logged out, and the login never reaches the server.
const isServerPath = (pathname) => pathname.startsWith('/api/') || pathname.startsWith('/auth/');
// Login state must never come from a cache (GET /api/auth/atozas/me says who is signed in).
const isLoginPath = (pathname) => pathname.startsWith('/api/auth/') || pathname.startsWith('/auth/');

const fileExtensionRegexp = new RegExp('/[^/?]+\\.[^/]+$');
registerRoute(
  ({ request, url }) => {
    if (request.mode !== 'navigate') {
      return false;
    }
    if (url.pathname.startsWith('/_')) {
      return false;
    }
    if (isServerPath(url.pathname)) {
      return false;
    }
    if (url.pathname.match(fileExtensionRegexp)) {
      return false;
    }
    return true;
  },
  createHandlerBoundToURL(`${process.env.PUBLIC_URL}/index.html`)
);

registerRoute(
  ({ url }) =>
    url.origin === self.location.origin
    && /\.(?:png|svg|jpg|jpeg|gif|webp|ico)$/i.test(url.pathname),
  new StaleWhileRevalidate({
    cacheName: 'cas-static-images',
    plugins: [new ExpirationPlugin({ maxEntries: 64 })],
  })
);

registerRoute(
  ({ request, url }) => url.pathname.startsWith('/api/')
    && !isLoginPath(url.pathname)
    && request.mode !== 'navigate',
  new NetworkFirst({
    cacheName: 'cas-api',
    networkTimeoutSeconds: 10,
    plugins: [new ExpirationPlugin({ maxEntries: 32, maxAgeSeconds: 300 })],
  })
);

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
