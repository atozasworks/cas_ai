import React, { useEffect, useRef, useState } from 'react';
import './AccentTitle.css';

// Kept in an object so the translation list (scripts/extract-ui-text.js) does not pick up "no".
const VIEW_PROPS = { translate: 'no', 'aria-hidden': true };

/**
 * A title whose last word has the accent colour ("Drive Smart").
 *
 * The title stays one text, so it is translated as one phrase (see i18n/index.js). The coloured
 * copy is drawn from what that text says now, in whatever language is chosen.
 * stacked: the accent goes on a line of its own.
 * accentWords: how many words at the end get the accent.
 * accentWord: accent this word instead, wherever it stands (a brand name, which moves when the
 * phrase is translated). No accent if the translation does not have it.
 */
export default function AccentTitle({
  as: Tag = 'h1',
  text,
  stacked = false,
  accentWords = 1,
  accentWord = '',
  className = '',
}) {
  const sourceRef = useRef(null);
  const [shown, setShown] = useState(text);

  useEffect(() => {
    const el = sourceRef.current;
    if (!el) return undefined;
    const read = () => setShown(el.textContent || text);
    read();
    const observer = new MutationObserver(read);
    observer.observe(el, { characterData: true, childList: true, subtree: true });
    return () => observer.disconnect();
  }, [text]);

  const words = shown.trim().split(/\s+/);
  let from = words.length; // first accent word
  let count = 0;
  if (accentWord) {
    const at = words.findIndex((word) => word.includes(accentWord));
    if (at >= 0) { from = at; count = 1; }
  } else if (words.length > accentWords) {
    from = words.length - accentWords;
    count = accentWords;
  }
  const before = words.slice(0, from).join(' ');
  const accent = words.slice(from, from + count).join(' ');
  const after = words.slice(from + count).join(' ');

  return (
    <Tag className={`accent-title ${stacked ? 'accent-title--stacked' : ''} ${className}`.replace(/\s+/g, ' ').trim()}>
      <span ref={sourceRef} className="accent-title__source">{text}</span>
      <span className="accent-title__view" {...VIEW_PROPS}>
        {before}
        {accent ? <span className="accent-title__accent"> {accent}</span> : null}
        {after ? ` ${after}` : null}
      </span>
    </Tag>
  );
}
