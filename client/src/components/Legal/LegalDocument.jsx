import React, { useMemo } from 'react';
import { parseLegal, toSections } from './legalMarkup';
import './LegalPage.css';

const DAY = { day: 'numeric', month: 'long', year: 'numeric' };
const formatDay = (date) => {
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', DAY);
};

function Block({ block }) {
  if (block.kind === 'h3') return <h3>{block.text}</h3>;
  if (block.kind === 'list') return <ul>{block.items.map((item, i) => <li key={i}>{item}</li>)}</ul>;
  if (block.kind === 'points') return <ul className="legal-points">{block.items.map((item, i) => <li key={i}>{item}</li>)}</ul>;
  if (block.kind === 'link') {
    const outside = /^https?:/i.test(block.href);
    return (
      <p className="legal-links">
        <a href={block.href} target={outside ? '_blank' : undefined} rel={outside ? 'noopener noreferrer' : undefined}>{block.text}</a>
      </p>
    );
  }
  return <p>{block.text}</p>;
}

/**
 * One legal page as users read it: title, date and text. The user page and the preview in the
 * admin panel both use it, so the preview is exactly what will be published.
 */
export default function LegalDocument({ title, intro, updatedAt, content }) {
  const sections = useMemo(() => toSections(parseLegal(content)), [content]);
  const day = formatDay(updatedAt);

  return (
    <article className="legal-page__card">
      <h1 className="legal-page__title">{title}</h1>
      {intro && <p className="legal-page__intro">{intro}</p>}
      {day && <p className="legal-page__meta">Last updated: {day}</p>}
      <p className="legal-page__note">
        Translations are made automatically. If a translation differs from the English text, the English
        text applies.
      </p>
      {sections.map((section, i) => (
        <section key={i} className={`legal-section${section.heading ? '' : ' legal-section--summary'}`}>
          {section.heading ? <h2>{section.heading}</h2> : i === 0 && <h2>In short</h2>}
          {section.blocks.map((block, j) => <Block key={j} block={block} />)}
        </section>
      ))}
    </article>
  );
}
