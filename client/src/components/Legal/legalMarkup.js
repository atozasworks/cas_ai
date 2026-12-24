/**
 * The legal pages are plain text with a few marks, one line at a time:
 *
 *   ## Heading              a section heading
 *   ### Small heading       a heading inside a section
 *   - point                 a point in a list
 *   > point                 a highlighted point (at the top of the page: the summary)
 *   [text](https://...)     a link on a line of its own; a web address or an email address
 *                           on a line of its own becomes a link too
 *   any other line          a paragraph
 *
 * The text is never treated as HTML, so what an admin types cannot run as code in a browser.
 * Links are made only from whole lines: a paragraph stays one piece of text, which is how
 * the language feature translates it.
 */
const LINK = /^\[([^\]]+)\]\((\S+)\)$/;
const WEB = /^https?:\/\/\S+$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Only web and email links: never javascript: or data: addresses. */
export const safeHref = (href) => (/^(https?:\/\/|mailto:)[^\s]+$/i.test(String(href)) ? String(href) : null);

/** @returns the blocks of the page, in order: { kind: 'h2' | 'h3' | 'p' | 'link' | 'list' | 'points', ... } */
export function parseLegal(content) {
  const blocks = [];
  const addItem = (kind, text) => {
    const last = blocks[blocks.length - 1];
    if (last && last.kind === kind) last.items.push(text);
    else blocks.push({ kind, items: [text] });
  };

  String(content || '').split(/\r?\n/).forEach((raw) => {
    const line = raw.trim();
    if (!line) return;
    let m;
    if ((m = /^###\s*(\S.*)$/.exec(line))) blocks.push({ kind: 'h3', text: m[1] });
    else if ((m = /^##?\s*(\S.*)$/.exec(line))) blocks.push({ kind: 'h2', text: m[1] });
    else if ((m = /^[-*•]\s+(\S.*)$/.exec(line))) addItem('list', m[1]);
    else if ((m = /^>\s*(\S.*)$/.exec(line))) addItem('points', m[1]);
    else if ((m = LINK.exec(line)) && safeHref(m[2])) blocks.push({ kind: 'link', text: m[1], href: safeHref(m[2]) });
    else if (WEB.test(line)) blocks.push({ kind: 'link', text: line, href: line });
    else if (EMAIL.test(line)) blocks.push({ kind: 'link', text: line, href: `mailto:${line}` });
    else blocks.push({ kind: 'p', text: line });
  });
  return blocks;
}

/** Groups the blocks into the sections of the page: a section starts at each "## " heading. */
export function toSections(blocks) {
  const sections = [];
  blocks.forEach((block) => {
    if (block.kind === 'h2' || !sections.length) sections.push({ heading: null, blocks: [] });
    const section = sections[sections.length - 1];
    if (block.kind === 'h2') section.heading = block.text;
    else section.blocks.push(block);
  });
  return sections;
}
