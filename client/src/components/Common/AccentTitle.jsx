import React, { useEffect, useRef, useState } from 'react';
import './AccentTitle.css';

// Kept in an object so the translation list (scripts/extract-ui-text.js) does not pick up "no".
const VIEW_PROPS = { translate: 'no', 'aria-hidden': true };

/**
 * A title whose last word has the accent colour ("Drive Smart").
 *
 * The title stays one text, so it is translated as one phrase (see i18n/index.js). The coloured
 * copy is drawn from what that text says now, in whatever language is chosen.
 * stacked: the accent word goes on a line of its own.
 */
export default function AccentTitle({ as: Tag = 'h1', text, stacked = false, className = '' }) {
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
  const accent = words.length > 1 ? words.pop() : '';

  return (
    <Tag className={`accent-title ${stacked ? 'accent-title--stacked' : ''} ${className}`.replace(/\s+/g, ' ').trim()}>
      <span ref={sourceRef} className="accent-title__source">{text}</span>
      <span className="accent-title__view" {...VIEW_PROPS}>
        {words.join(' ')}
        {accent ? <span className="accent-title__accent"> {accent}</span> : null}
      </span>
    </Tag>
  );
}
