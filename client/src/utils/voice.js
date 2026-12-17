/**
 * Spoken alerts through the browser's built-in speech engine.
 * Kannada needs a Kannada voice installed on the phone; when the phone
 * has none, the English text is spoken instead.
 */

const LANG_TAGS = { en: 'en-IN', kn: 'kn-IN' };

function getSynth() {
  if (typeof window === 'undefined') return null;
  if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance === 'undefined') return null;
  return window.speechSynthesis;
}

// Chrome loads its voice list asynchronously; asking early makes it ready by the first alert.
const initialSynth = getSynth();
if (initialSynth) initialSynth.getVoices();

/** true / false when known, null when the browser has not listed its voices yet. */
export function hasVoiceFor(language) {
  const synth = getSynth();
  if (!synth) return false;
  const voices = synth.getVoices();
  if (!voices || voices.length === 0) return null;
  return voices.some((v) => String(v.lang || '').toLowerCase().replace('_', '-').startsWith(language));
}

/**
 * Speak one alert.
 * @param {{ en: string, kn?: string }} texts  the same message in each language
 * @param {'en'|'kn'} language                  the user's preferred language
 * @param {{ interrupt?: boolean }} options    false: stay quiet if another alert is being spoken
 * @returns {'kn'|'en'|null} the language actually spoken, or null if speech is unavailable
 */
export function speakAlert(texts, language = 'en', { interrupt = true } = {}) {
  const synth = getSynth();
  if (!synth || !texts?.en) return null;
  if (!interrupt && synth.speaking) return null;

  let spoken = 'en';
  if (language === 'kn' && texts.kn && hasVoiceFor('kn') !== false) spoken = 'kn';

  const utterance = new window.SpeechSynthesisUtterance(texts[spoken]);
  utterance.lang = LANG_TAGS[spoken];
  const voice = synth.getVoices().find((v) => String(v.lang || '').toLowerCase().replace('_', '-').startsWith(spoken));
  if (voice) utterance.voice = voice;
  utterance.rate = 1;
  utterance.volume = 1;

  synth.cancel();
  synth.speak(utterance);
  return spoken;
}
