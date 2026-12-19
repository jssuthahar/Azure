/** Titles and descriptions that fit search results without stopping mid-word. */

/** First candidate that fits, or the last one cut at a word. Order them best first. */
export function pickTitle(candidates: string[], max = 60): string {
  return candidates.find((t) => t.length <= max) ?? cutAtWord(candidates[candidates.length - 1], max);
}

/** Whole sentences up to `max`; if that leaves too little, a cut at a word with "…". Never mid-word. */
export function fitDescription(text: string, max = 160, min = 90): string {
  const t = text.replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  let end = 0;
  for (const m of t.matchAll(/[.!?](?=\s+[A-Z])/g)) if (m.index! + 1 <= max) end = m.index! + 1;
  return end >= min ? t.slice(0, end) : cutAtWord(t, max);
}

function cutAtWord(t: string, max: number): string {
  if (t.length <= max) return t;
  return `${t.slice(0, max).replace(/\s+\S*$/, '').replace(/[\s,;:·(–-]+$/, '')}…`;
}
