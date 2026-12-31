import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'cas_theme';
/** The colour of the phone browser's own bar, per theme. */
const BAR_COLOR = { dark: '#0f172a', light: '#f8fafc' };

const listeners = new Set();

function savedTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function showTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOR[theme]);
}

// One theme for the whole app. Every page gets it, also those without a toggle (login, a
// shared trip, accident help opened directly). public/index.html sets it before the first paint.
let current = savedTheme();
showTheme(current);

function setTheme(theme) {
  if (theme === current) return;
  current = theme;
  showTheme(theme);
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Private mode: the theme still holds until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

// Changed in another tab or window of the app.
window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  const theme = savedTheme();
  if (theme === current) return;
  current = theme;
  showTheme(theme);
  listeners.forEach((listener) => listener());
});

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getTheme = () => current;
const toggleTheme = () => setTheme(current === 'dark' ? 'light' : 'dark');

/** The theme and its switch. Every toggle (header, Settings, landing page, admin) shows the same one. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getTheme);
  return { theme, toggleTheme };
}
