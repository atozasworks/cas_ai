/**
 * Shows the whole app in the chosen language, at once and without a reload.
 *
 * The app is written in English. A watcher replaces the known texts on the screen, so
 * components need no translation code. Texts are translated with the atozas-traslate package
 * and kept on the phone. Only texts listed in strings.json are sent to it, never personal data.
 *
 * The package is imported by file: its main file contains JSX, which Create React App does
 * not compile inside node_modules.
 */
import { useSyncExternalStore } from 'react';
import translateText from 'atozas-traslate/src/translate.js';
import { getAllLanguages, isLanguageSupported } from 'atozas-traslate/src/languages.js';
import catalog from './strings.json';
import { checkTranslation, createMatcher, makeBatches, translateWith } from './core';

const LANGUAGE_KEY = 'atozas-traslate-language'; // the same key as the package's own provider
const CACHE_KEY = 'cas_translations';
const ATTRIBUTES = ['placeholder', 'title', 'aria-label', 'alt'];
const NO_TRANSLATE = '[translate="no"], script, style';
const EMPTY = '\u200b'; // marks a text node whose words moved into the node before it
const PAUSE_MS = 250;
const RETRY_MS = [5000, 15000, 60000, 300000];

const INDIAN = {
  kn: 'ಕನ್ನಡ', hi: 'हिन्दी', ta: 'தமிழ்', te: 'తెలుగు', ml: 'മലയാളം', mr: 'मराठी', bn: 'বাংলা', gu: 'ગુજરાતી', pa: 'ਪੰਜਾਬੀ', or: 'ଓଡ଼ିଆ', ur: 'اردو',
};
export const INDIAN_LANGUAGES = [
  { code: 'en', name: 'English' },
  ...Object.entries(INDIAN).filter(([code]) => isLanguageSupported(code)).map(([code, name]) => ({ code, name })),
];
export const OTHER_LANGUAGES = getAllLanguages().filter(({ code }) => !INDIAN_LANGUAGES.some((l) => l.code === code));

// catalog.lazy: the long legal pages. Known like the rest, but translated only when they are on
// the screen, never ahead of time (see load).
const everyText = [...catalog.strings, ...(catalog.lazy || [])];
const match = createMatcher(everyText);
const known = new Set(everyText);
const listeners = new Set();
const memory = {}; // language -> Map(English text -> translation)
let matches = new Map();
let language = readLanguage();
let wanted = new Set(); // on the screen now, translated first
let running = null;
let retryTimer = null;
let failures = 0;
let observer = null;

function readLanguage() {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    return saved && saved !== 'auto' && isLanguageSupported(saved) ? saved : 'en';
  } catch {
    return 'en';
  }
}

function translations(lang) {
  if (!memory[lang]) {
    memory[lang] = new Map();
    try {
      const saved = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
      if (saved.language === lang) {
        Object.entries(saved.texts).forEach(([key, text]) => {
          if (known.has(key) && typeof text === 'string') memory[lang].set(key, text);
        });
      }
    } catch {
      // Nothing usable saved: translate again.
    }
    // Safety texts checked by a person win over the automatic translation.
    Object.entries(catalog[lang] || {}).forEach(([key, text]) => memory[lang].set(key, text));
  }
  return memory[lang];
}

function save(lang) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ language: lang, texts: Object.fromEntries(translations(lang)) }));
  } catch {
    // Storage full or blocked: the texts stay for this session.
  }
}

function findMatch(core) {
  if (!matches.has(core)) {
    if (matches.size > 3000) matches = new Map();
    matches.set(core, match(core));
  }
  return matches.get(core);
}

function lookup(key) {
  const text = translations(language).get(key);
  if (text === undefined) wanted.add(key);
  return text;
}

/** The text in the chosen language, for places outside the page such as window.confirm. */
export function tr(text) {
  if (language === 'en' || !text) return text;
  const out = translateWith(findMatch, lookup, text);
  if (wanted.size) load();
  return out;
}

// ───── The page ─────

const textState = new WeakMap(); // text node -> { source, shown }
const attrState = new WeakMap(); // element -> { attribute: { source, shown } }

const sourceOf = (state, current) => (state && state.shown === current ? state.source : current);

/** React splits "Limit {n}" into neighbouring text nodes; they are translated as one sentence. */
function translateRun(nodes) {
  const sources = nodes.map((node) => sourceOf(textState.get(node), node.nodeValue));
  const whole = sources.join('');
  let shown = sources;
  if (language !== 'en' && /[A-Za-z]{2}/.test(whole)) {
    const out = translateWith(findMatch, lookup, whole);
    if (out !== whole) shown = sources.map((_, i) => (i === 0 ? out : EMPTY));
    else if (nodes.length > 1) shown = sources.map((s) => translateWith(findMatch, lookup, s));
  }
  nodes.forEach((node, i) => {
    textState.set(node, { source: sources[i], shown: shown[i] });
    if (node.nodeValue !== shown[i]) node.nodeValue = shown[i];
  });
}

function translateTexts(parent) {
  if (parent.tagName === 'TEXTAREA') return; // what the user typed
  let run = [];
  const flush = () => { if (run.length) translateRun(run); run = []; };
  parent.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) run.push(node);
    else if (node.nodeType === Node.ELEMENT_NODE) flush();
  });
  flush();
}

function translateAttributes(element) {
  ATTRIBUTES.forEach((name) => {
    const current = element.getAttribute(name);
    if (!current) return;
    const states = attrState.get(element) || {};
    const source = sourceOf(states[name], current);
    const shown = language === 'en' ? source : translateWith(findMatch, lookup, source);
    attrState.set(element, { ...states, [name]: { source, shown } });
    if (shown !== current) element.setAttribute(name, shown);
  });
}

function translateTree(root) {
  if (root.closest(NO_TRANSLATE)) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
    acceptNode: (el) => (el.matches(NO_TRANSLATE) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let el = root; el; el = walker.nextNode()) {
    translateTexts(el);
    translateAttributes(el);
  }
}

function refresh() {
  document.documentElement.lang = language;
  wanted = new Set();
  translateTree(document.body);
  if (wanted.size) load();
}

function onMutations(mutations) {
  if (language === 'en') return;
  const parents = new Set();
  const trees = new Set();
  mutations.forEach((m) => {
    if (m.type === 'attributes') { if (!m.target.closest(NO_TRANSLATE)) translateAttributes(m.target); return; }
    if (m.type === 'characterData') {
      if (m.target.parentElement && textState.get(m.target)?.shown !== m.target.nodeValue) parents.add(m.target.parentElement);
      return;
    }
    parents.add(m.target);
    m.addedNodes.forEach((n) => { if (n.nodeType === Node.ELEMENT_NODE) trees.add(n); });
  });
  trees.forEach((el) => { if (el.isConnected) translateTree(el); });
  parents.forEach((el) => { if (el.isConnected && !el.closest(NO_TRANSLATE)) translateTexts(el); });
  if (wanted.size) load();
}

// ───── Fetching ─────

async function fetchBatch(keys, lang) {
  const text = keys.join('\n');
  const out = await translateText(text, 'en', lang);
  // The package gives the same text back when the request failed.
  if (out === text) return keys.length === 1 && navigator.onLine ? new Map([[keys[0], keys[0]]]) : null;
  const lines = out.split('\n');
  if (lines.length !== keys.length) {
    if (keys.length === 1) return new Map([[keys[0], keys[0]]]);
    const middle = Math.ceil(keys.length / 2);
    const first = await fetchBatch(keys.slice(0, middle), lang);
    const second = first && await fetchBatch(keys.slice(middle), lang);
    return second && new Map([...first, ...second]);
  }
  return new Map(keys.map((key, i) => [key, checkTranslation(key, lines[i]) || key]));
}

/** Translates what is on the screen first, then the rest, so warnings are ready before they are needed. */
async function load() {
  if (running || retryTimer || language === 'en') return;
  const lang = language;
  running = lang;
  try {
    while (language === lang) {
      const done = translations(lang);
      const missing = (keys) => keys.filter((key) => !done.has(key));
      const urgent = missing([...wanted]);
      const [batch] = makeBatches(urgent.length ? urgent : missing(catalog.strings));
      if (!batch) break;
      const result = await fetchBatch(batch, lang);
      if (!result) {
        const wait = RETRY_MS[Math.min(failures, RETRY_MS.length - 1)];
        failures += 1;
        retryTimer = setTimeout(retry, wait);
        break;
      }
      failures = 0;
      result.forEach((text, key) => done.set(key, text));
      if (language === lang) {
        wanted = new Set();
        save(lang);
        translateTree(document.body);
      }
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    }
  } finally {
    running = null;
  }
  // The language was changed while a request was on its way.
  if (language !== lang) load();
}

function retry() {
  clearTimeout(retryTimer);
  retryTimer = null;
  load();
}

// ───── Language ─────

export function setLanguage(next) {
  if (next === language || !isLanguageSupported(next)) return;
  language = next;
  failures = 0;
  try {
    localStorage.setItem(LANGUAGE_KEY, next);
  } catch {
    // Not remembered, but still used now.
  }
  listeners.forEach((listener) => listener());
  clearTimeout(retryTimer);
  retryTimer = null;
  refresh();
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useLanguage = () => useSyncExternalStore(subscribe, () => language);

export function startTranslation() {
  if (observer) return;
  observer = new MutationObserver(onMutations);
  observer.observe(document.body, {
    subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTES,
  });
  window.addEventListener('online', () => { failures = 0; retry(); });
  refresh();
  if (language !== 'en') load();
}
