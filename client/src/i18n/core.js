import { splitText } from './splitText';

/** First digit of each script's own numerals, so "೧೧೨" can be checked and shown as "112". */
const ZEROS = [0x0660, 0x06F0, 0x0966, 0x09E6, 0x0A66, 0x0AE6, 0x0B66, 0x0BE6, 0x0C66, 0x0CE6, 0x0D66, 0x0ED0, 0x1040, 0x17E0];

const asciiDigits = (text) => text.replace(/\p{Nd}/gu, (c) => {
  const zero = ZEROS.find((z) => c.codePointAt(0) >= z && c.codePointAt(0) < z + 10);
  return zero ? String(c.codePointAt(0) - zero) : c;
});
const slots = (text) => (text.match(/\{\d+\}/g) || []).sort().join();
const numbers = (text) => (text.replace(/\{\d+\}/g, ' ').match(/\d+/g) || []).sort().join();

/** A translation that lost a value or changed a number (112!) is refused: English is shown instead. */
export function checkTranslation(source, translated) {
  if (typeof translated !== 'string' || !translated.trim()) return null;
  const text = asciiDigits(translated).replace(/\{\s*(\d+)\s*\}/g, '{$1}').trim();
  return slots(text) === slots(source) && numbers(text) === numbers(source) ? text : null;
}

/** Finds which known text is on the screen, and the values in it. */
export function createMatcher(strings) {
  const exact = new Set(strings.filter((s) => !s.includes('{0}')));
  const patterns = strings
    .filter((s) => s.includes('{0}'))
    .map((key) => ({
      key,
      size: key.replace(/\{\d+\}/g, '').length,
      regex: new RegExp(`^${key.split(/\{\d+\}/).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]*?)')}$`),
    }))
    .sort((a, b) => b.size - a.size);

  return (core) => {
    if (exact.has(core)) return { key: core, values: [] };
    if (!/[A-Za-z]{2}/.test(core) || core.length > 400) return null;
    for (const { key, regex } of patterns) {
      const m = regex.exec(core);
      if (m) return { key, values: m.slice(1) };
    }
    return null;
  };
}

/**
 * @param lookup (key) => translated text, or undefined while it is not available
 * @returns the text to show; unknown and not yet translated text stays as it is
 */
export function translateWith(match, lookup, text) {
  const [lead, core, tail] = splitText(text);
  const found = core && match(core);
  if (!found) return text;
  const translated = lookup(found.key);
  if (translated === undefined) return text;
  const out = translated.replace(/\{(\d+)\}/g, (_, i) => {
    const value = found.values[i];
    return value && value !== core ? translateWith(match, lookup, value) : value || '';
  });
  return lead + out + tail;
}

/** Joins texts into few requests, so the translation service is not flooded. */
export function makeBatches(keys, maxChars = 1500, maxLines = 40) {
  const batches = [];
  let chars = 0;
  keys.forEach((key) => {
    const last = batches[batches.length - 1];
    if (!last || last.length >= maxLines || chars + key.length > maxChars) {
      batches.push([key]);
      chars = key.length;
    } else {
      last.push(key);
      chars += key.length;
    }
  });
  return batches;
}
