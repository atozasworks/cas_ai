import { parseLegal, safeHref, toSections } from './legalMarkup';
import { LEGAL_DEFAULTS, LEGAL_TYPES } from './legalDefaults';
import info from './legalInfo.json';
import catalog from '../../i18n/strings.json';
import { splitText } from '../../i18n/splitText';

describe('the marks of a legal page', () => {
  test('headings, points, links and paragraphs are told apart', () => {
    const blocks = parseLegal([
      '> The short version.',
      '> A second point.',
      '',
      '## 1. Who we are',
      'We are a company.',
      '### Details',
      '- one',
      '* two',
      '[Our site](https://example.com/a?b=1)',
      'https://example.com',
      'help@example.com',
    ].join('\r\n'));
    expect(blocks).toEqual([
      { kind: 'points', items: ['The short version.', 'A second point.'] },
      { kind: 'h2', text: '1. Who we are' },
      { kind: 'p', text: 'We are a company.' },
      { kind: 'h3', text: 'Details' },
      { kind: 'list', items: ['one', 'two'] },
      { kind: 'link', text: 'Our site', href: 'https://example.com/a?b=1' },
      { kind: 'link', text: 'https://example.com', href: 'https://example.com' },
      { kind: 'link', text: 'help@example.com', href: 'mailto:help@example.com' },
    ]);
  });

  test('a link can only open a web page or an email', () => {
    const script = ['java', 'script:alert(1)'].join(''); // written in two parts: it is only ever text here
    expect(safeHref('https://example.com')).toBe('https://example.com');
    expect(safeHref('mailto:a@b.in')).toBe('mailto:a@b.in');
    [script, script.toUpperCase(), 'data:text/html,x', '//evil.example', ' https://x.in', ''].forEach((bad) => {
      expect(safeHref(bad)).toBeNull();
    });
    // Not a safe link: it is shown as the text that was typed, never as a link.
    expect(parseLegal(`[Click](${script})`)).toEqual([{ kind: 'p', text: `[Click](${script})` }]);
  });

  test('HTML that an admin types stays text', () => {
    expect(parseLegal('<img src=x onerror=alert(1)>')).toEqual([{ kind: 'p', text: '<img src=x onerror=alert(1)>' }]);
  });

  test('a section starts at each heading; lines before the first heading are the summary', () => {
    const sections = toSections(parseLegal('> short\n## One\ntext\n## Two\n- a'));
    expect(sections.map((s) => s.heading)).toEqual([null, 'One', 'Two']);
    expect(sections[1].blocks).toEqual([{ kind: 'p', text: 'text' }]);
    expect(toSections(parseLegal(''))).toEqual([]);
  });
});

describe('the built-in pages', () => {
  const known = new Set([...catalog.strings, ...(catalog.lazy || [])]);
  const company = new Set(Object.values(info));

  test.each(LEGAL_TYPES)('%s has a title, a summary, sections and the contact details', (type) => {
    const page = LEGAL_DEFAULTS[type];
    const sections = toSections(parseLegal(page.content));
    expect(page.title.length).toBeGreaterThan(3);
    expect(sections[0].heading).toBeNull();
    expect(sections.length).toBeGreaterThan(8);
    expect(sections.every((s, i) => i === 0 || s.blocks.length > 0)).toBe(true);
    expect(page.content).toContain(info.email);
    expect(page.content.length).toBeLessThan(60000);
  });

  // A line that is missing from the list of app texts would silently stay in English.
  test.each(LEGAL_TYPES)('every line of %s can be translated (run "npm start" or "npm run build" after changing the text)', (type) => {
    const page = LEGAL_DEFAULTS[type];
    const texts = [page.title, page.intro];
    parseLegal(page.content).forEach((block) => {
      if (block.items) texts.push(...block.items);
      else if (block.kind !== 'link' || block.text !== info.email) texts.push(block.text);
    });
    const missing = texts.filter((text) => !company.has(text) && !known.has(splitText(text)[1]));
    expect(missing).toEqual([]);
  });
});
