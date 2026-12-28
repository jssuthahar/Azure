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

const ACTIONS = new Set(('answer assess audit authorize automate balance bring build choose collect configure connect create cut decompose deploy design diagnose enforce enrich '
  + 'evaluate extract generate govern implement ingest interpret manage measure migrate move optimize orchestrate plan protect provision query read register '
  + 'remediate run secure specify train track translate troubleshoot tune use validate').split(' '));

/** The question a lesson's 30-second answer answers, worded the way people search. Shown on the page and used in FAQ schema. */
export function lessonQuestion(title: string, code: string): string {
  if (/^(what|why|how|when|which|who)\b/i.test(title)) {
    // "How Copilot Handles Your Data" is a statement: only real questions get a question mark.
    return /\?$/.test(title) || /^\w+ (is|are|do|does|can|should)\b/i.test(title) ? `${title.replace(/\?$/, '')}?` : title;
  }
  const main = title.split(': ')[0];
  if (main === 'Azure Functions') return 'What is Azure Functions?';
  const [first, ...rest] = main.split(' ');
  const verb = first.toLowerCase();
  const twoWord = /^(back up|set up|test and|monitor (a|models)) /i.test(main); // these first words can also be nouns
  if (rest.length && (ACTIONS.has(verb) || twoWord) && !/^Audit Log/.test(main)) return `How do you ${verb} ${rest.join(' ').replace(/^Up\b/, 'up').replace(/\b(It|Its|Your|Them|Restore|Test|Call|Index|Compare|Promote|Fine-Tune|Troubleshoot|Reduce|Review|Rotate|Modernize|Modify|Scale|Edit)\b/g, (w) => w.toLowerCase())
    .replace(/((?:\band|,) )(\w+)/g, (m, join, w) => (ACTIONS.has(w.toLowerCase()) ? join + w.toLowerCase() : m))}?`;
  // Several topics, a plural or an "-ing" title: "What is X" would read wrong.
  if (/,|\b(and|vs|with|for)\b|^\w+ing\b|^(The|Factors) /i.test(main) || /[^s]s$/i.test(main)) return `What should you know about ${main.replace(/^The /, 'the ')} for ${code}?`;
  return `What is ${main}?`;
}

/** The year search titles carry. It comes from the build date, so it rolls over by itself each January. */
export const THIS_YEAR = new Date().getFullYear();
