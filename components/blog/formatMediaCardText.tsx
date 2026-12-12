import React from 'react';

/**
 * Applies the site's letter-pair kerning fixes to plain CMS text on /blog cards:
 *   pe|r|formance  → .word-performance / .rf-fix          (same as formatPerformanceText)
 *   indust|r|y, catego|r|y (+ trailing ".") → .ry-word / .ry-fix-body
 *   se|r|vices     → .rv-word / .rv-fix-body
 * Produces the same markup the hand-written card descriptions used before the CMS.
 */
const PATTERN = /(pe)(r)(formance)|(indust|catego)(r)(y\.?)|(se)(r)(vices)/gi;

export function formatMediaCardText(text: string): React.ReactNode {
  if (!text) return text;
  const out: React.ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const m of Array.from(text.matchAll(PATTERN))) {
    const start = m.index ?? 0;
    if (start > last) out.push(text.slice(last, start));
    if (m[1]) {
      out.push(
        <span key={key++} className="word-performance">
          {m[1]}<span className="rf-fix">{m[2]}</span>{m[3]}
        </span>
      );
    } else if (m[4]) {
      out.push(
        <span key={key++} className="ry-word">
          {m[4]}<span className="ry-fix-body">{m[5]}</span>{m[6]}
        </span>
      );
    } else {
      out.push(
        <span key={key++} className="rv-word">
          {m[7]}<span className="rv-fix-body">{m[8]}</span>{m[9]}
        </span>
      );
    }
    last = start + m[0].length;
  }
  if (out.length === 0) return text;
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}
