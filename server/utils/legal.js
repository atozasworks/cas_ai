/**
 * The Privacy Policy and the Terms & Conditions, as an admin writes them.
 * The text is plain text with a few marks ("## Heading", "- point"); the app turns it into a page.
 * Nothing here is HTML, so nothing an admin types can run as code in a user's browser.
 */
const LEGAL_TYPES = ['privacy', 'terms'];
const LIMITS = { title: 120, intro: 400, content: 60000, note: 200 };

/** Same line ends everywhere, no control characters, no spaces left at the end of a line. */
const cleanText = (value) => String(value ?? '')
  .replace(/\r\n?/g, '\n')
  // eslint-disable-next-line no-control-regex
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
  .split('\n')
  .map((line) => line.replace(/[ \t]+$/, ''))
  .join('\n')
  .trim();

const cleanLine = (value) => cleanText(value).replace(/\s+/g, ' ');

/** What the editor sent, cleaned. Unknown fields are dropped. */
const readDocument = (body = {}) => ({
  title: cleanLine(body.title),
  intro: cleanLine(body.intro),
  content: cleanText(body.content),
});

/**
 * @returns the reason this text cannot be saved, or null. A draft may be unfinished;
 * a text that goes live needs a title and a body.
 */
function problemWith(doc, { forPublish = false } = {}) {
  if (doc.title.length > LIMITS.title) return `The title is too long (at most ${LIMITS.title} characters)`;
  if (doc.intro.length > LIMITS.intro) return `The short description is too long (at most ${LIMITS.intro} characters)`;
  if (doc.content.length > LIMITS.content) return `The text is too long (at most ${LIMITS.content} characters)`;
  if (!forPublish) return null;
  if (doc.title.length < 3) return 'Give the page a title before publishing';
  if (doc.content.length < 50) return 'Write the text before publishing';
  return null;
}

const sameText = (a, b) => !!a && !!b && a.title === b.title && a.intro === b.intro && a.content === b.content;

const isLegalType = (type) => LEGAL_TYPES.includes(type);

/** "3" -> 3; anything that is not a version number -> null. */
const readVersion = (value) => (/^[1-9]\d{0,5}$/.test(String(value)) ? Number(value) : null);

module.exports = {
  LEGAL_TYPES, LIMITS, cleanText, cleanLine, readDocument, problemWith, sameText, isLegalType, readVersion,
};
