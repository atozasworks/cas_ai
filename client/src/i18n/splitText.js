/** "🚑 Accident help " → ["🚑 ", "Accident help", " "]: only the words are translated. Also used by scripts/extract-ui-text.js. */
function splitText(text) {
  const [, lead, core, tail] = /^([^\p{L}\p{N}{]*)([\s\S]*?)(\s*)$/u.exec(text);
  return [lead, core.replace(/\s+/g, ' '), tail];
}

module.exports = { splitText };
