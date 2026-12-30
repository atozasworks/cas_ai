/**
 * Collects every English text the app can show into src/i18n/strings.json.
 * Only texts in that list are ever sent to the translation service, so names, phone
 * numbers, places and other personal data never leave the app. Runs before start and build.
 */
const fs = require('fs');
const path = require('path');
const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;
const { splitText } = require('../src/i18n/splitText');

const SRC = path.join(__dirname, '..', 'src');
const SERVER = path.join(__dirname, '..', '..', 'server');
const OUT = path.join(SRC, 'i18n', 'strings.json');
const SKIP_ATTRS = /^(className|id|key|type|name|to|href|src|style|role|rel|target|method|autoComplete|inputMode|pattern|d|fill|stroke|viewBox|dataKey|transform|capture|accept|mode|htmlFor|color|points|stopColor|stackId|overflow)$/;
const BRANDS = new Set(['UCASAAPP', 'ATOZAS', 'CAS', 'Google', 'GitHub', 'WhatsApp']);

/** Shown on the screen, but not written as a text in our own code. */
const EXTRA = ['driver', 'fleet manager', 'admin', 'Zoom in', 'Zoom out', 'days', 'points', 'reports', 'Try again later'];

/** Short words that the automatic translation gets wrong, because it cannot see where they are used. */
const KANNADA = {
  Home: 'ಮುಖಪುಟ',
  'Safe Reach': 'ಸುರಕ್ಷಿತ ಪ್ರಯಾಣ',
  Walking: 'ನಡಿಗೆ',
  'Report Danger': 'ಅಪಾಯ ವರದಿ',
  'Test Alerts': 'ಎಚ್ಚರಿಕೆಗಳನ್ನು ಪರೀಕ್ಷಿಸಿ',
  'Run Test': 'ಪರೀಕ್ಷಿಸಿ',
  Track: 'ಟ್ರ್ಯಾಕ್',
  Report: 'ವರದಿ ಮಾಡಿ',
  'All Clear': 'ಅಪಾಯ ಇಲ್ಲ',
  'All clear': 'ಅಪಾಯ ಇಲ್ಲ',
  // "Make" is the vehicle's manufacturer here; on its own it gets translated as the verb.
  'Select Make': 'ತಯಾರಕರನ್ನು ಆಯ್ಕೆಮಾಡಿ',
  'Enter Make': 'ತಯಾರಕರ ಹೆಸರು ನಮೂದಿಸಿ',
};

const strings = new Set(EXTRA);
const kannada = {};

/**
 * The Privacy Policy and the Terms are long. Their texts go into a list of their own, which is
 * translated only when someone opens those pages, so they never hold up the safety texts.
 */
const LAZY_DIR = `${path.sep}components${path.sep}Legal${path.sep}`;
const lazy = new Set();
let found = strings; // where the texts of the file being read go

function clean(text) {
  if (typeof text !== 'string' || text.includes('\n')) return null;
  const core = splitText(text)[1];
  if (!/[A-Za-z]{2}/.test(core.replace(/\{\d+\}/g, '')) || /[\u0C80-\u0CFF]/.test(core)) return null;
  if (BRANDS.has(core) || /^(https?:|\/|#|\.)|^[a-z]+([-_:][a-zA-Z]+)+$|\d(px|fr)\b|\d 0$|[{]\d[}], \w+=/.test(core)) return null;
  return core;
}
function add(text) {
  const core = clean(text);
  if (core) found.add(core);
}
/** Text written in code, where class names and keys are strings too. */
function addLoose(text) {
  const core = clean(text);
  if (!core || /[=<>]|\w;\S|\w\(|^\w+[-_:]\w+$|\.(js|css|png|jpg|svg)$/.test(core)) return;
  if ((/^[A-Z][a-z]/.test(core) || /^[A-Z{\d].* /.test(core) || /^[A-Z ]{3,}$/.test(core))) found.add(core);
}

const template = (node) => node.quasis.map((q, i) => q.value.cooked + (i < node.expressions.length ? `{${i}}` : '')).join('');
const value = (node) => {
  if (node?.type === 'StringLiteral') return node.value;
  if (node?.type === 'TemplateLiteral') return template(node);
  return null;
};
const jsxText = (raw) => {
  const lines = raw.split(/\r?\n/);
  return lines
    .map((line, i) => {
      let l = line.replace(/\t/g, ' ');
      if (i > 0) l = l.replace(/^ +/, '');
      if (i < lines.length - 1) l = l.replace(/ +$/, '');
      return l;
    })
    .filter(Boolean)
    .join(' ');
};

function containsJsx(node) {
  if (!node || typeof node !== 'object') return false;
  if (Array.isArray(node)) return node.some(containsJsx);
  if (node.type === 'JSXElement' || node.type === 'JSXFragment') return true;
  return Object.keys(node).some((k) => k !== 'loc' && !k.endsWith('Comments') && containsJsx(node[k]));
}

/** Every text an expression can result in: a ? 'x' : 'y', a || 'x', `...`. */
function results(node) {
  if (!node) return;
  if (node.type === 'ConditionalExpression') { results(node.consequent); results(node.alternate); return; }
  if (node.type === 'LogicalExpression') { results(node.left); results(node.right); return; }
  const text = value(node);
  if (text !== null) add(text);
  if (node.type === 'TemplateLiteral') node.expressions.forEach(results);
}

function children(nodes) {
  let run = '';
  let n = 0;
  const flush = () => { add(run); run = ''; n = 0; };
  nodes.forEach((child) => {
    if (child.type === 'JSXText') { run += jsxText(child.value); return; }
    if (child.type !== 'JSXExpressionContainer') { flush(); return; }
    const e = child.expression;
    if (e.type === 'JSXEmptyExpression') return;
    if (e.type === 'StringLiteral') { run += e.value; return; }
    if (containsJsx(e)) { flush(); return; }
    results(e);
    if (e.type === 'TemplateLiteral') {
      run += template(e).replace(/\{\d+\}/g, () => `{${n++}}`);
    } else {
      run += `{${n++}}`;
    }
  });
  flush();
}

function pairKannada(en, kn) {
  if (en?.type === 'ArrayExpression' && kn?.type === 'ArrayExpression') {
    en.elements.forEach((e, i) => pairKannada(e, kn.elements[i]));
    return;
  }
  if (en?.type !== 'StringLiteral' || kn?.type !== 'StringLiteral') return;
  const key = clean(en.value);
  if (!key) return;
  strings.add(key);
  kannada[key] = splitText(kn.value)[1];
}

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return /^(node_modules|tests?|__tests__|scripts|i18n|coverage)$/.test(entry.name) ? [] : files(full);
    return /\.jsx?$/.test(entry.name) && !/\.test\.|service-?worker/i.test(entry.name) ? [full] : [];
  });
}
const parse = (file) => parser.parse(fs.readFileSync(file, 'utf8'), { sourceType: 'unambiguous', plugins: ['jsx'] });

files(SRC).sort().forEach((file) => {
  found = file.includes(LAZY_DIR) ? lazy : strings;
  traverse(parse(file), {
    ImportDeclaration: (p) => p.skip(),
    CallExpression(p) {
      const name = p.node.callee.object?.name;
      if (name === 'console') p.skip();
    },
    JSXElement: (p) => children(p.node.children),
    JSXFragment: (p) => children(p.node.children),
    JSXAttribute(p) {
      const name = String(p.node.name.name);
      if (SKIP_ATTRS.test(name)) { p.skip(); return; }
      if (p.node.value?.type === 'StringLiteral') add(p.node.value.value);
      else if (p.node.value?.type === 'JSXExpressionContainer') results(p.node.value.expression);
    },
    ObjectExpression(p) {
      const props = {};
      p.node.properties.forEach((x) => { if (x.key) props[x.key.name || x.key.value] = x.value; });
      pairKannada(props.en, props.kn);
      pairKannada(props.adviceEn, props.adviceKn);
      ['label', 'title', 'text', 'hint', 'message', 'name'].forEach((k) => results(k === 'name' ? null : props[k]));
    },
    StringLiteral(p) {
      if (p.parent.type === 'JSXAttribute' || (p.parent.type === 'ObjectProperty' && p.key === 'key')) return;
      addLoose(p.node.value);
    },
    TemplateLiteral: (p) => addLoose(template(p.node)),
  });
});

found = strings;

if (fs.existsSync(SERVER)) {
  files(SERVER).sort().forEach((file) => {
    traverse(parse(file), {
      ObjectProperty(p) {
        if (/^(message|reason|msg)$/.test(p.node.key.name || '')) results(p.node.value);
      },
      NewExpression(p) {
        if (/Error$/.test(p.node.callee.name || '')) p.node.arguments.slice(0, 1).forEach(results);
      },
      CallExpression(p) {
        if (['withMessage', 'messages'].includes(p.node.callee.property?.name)) p.node.arguments.forEach(results);
      },
    });
  });
} else if (fs.existsSync(OUT)) {
  // Built without the server folder: keep what was collected when it was there.
  JSON.parse(fs.readFileSync(OUT, 'utf8')).strings.forEach((s) => strings.add(s));
}

Object.entries(KANNADA).forEach(([en, kn]) => { if (strings.has(en)) kannada[en] = kn; });
const sorted = Object.fromEntries(Object.keys(kannada).sort().map((k) => [k, kannada[k]]));
const onDemand = [...lazy].filter((text) => !strings.has(text)).sort();
const json = `${JSON.stringify({ strings: [...strings].sort(), lazy: onDemand, kn: sorted }, null, 1)}\n`;
const before = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') : '';
if (before !== json) fs.writeFileSync(OUT, json);
console.log(`[i18n] ${strings.size} texts, ${onDemand.length} more on the legal pages, ${Object.keys(kannada).length} with checked Kannada`);
