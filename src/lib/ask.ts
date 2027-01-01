/**
 * Browser-side ranking for the Ask chatbot. A small BM25 over each entry's
 * question (weighted higher) and answer. Light stemming and a few Azure
 * synonyms so "VMs", "virtual machine" and "vm" all meet, spelling repair
 * against the exam's own words, and a coverage check that turns away
 * questions whose main words this exam never uses.
 */
import type { AskEntry } from './ask-index';

const STOP = new Set(
  ('a an and are as at be by can do does for from how i in is it its me my of on or so than that the their them then there these this to us was we what when where which who why will with you your about explain tell define meaning mean please should would could use used using ' +
    'cant dont doesnt isnt wont im ive get got give show help need want know understand between difference differ vs versus compare much many any some just like really work working have has had into out').split(' '),
);

const SYN: Record<string, string[]> = {
  vm: ['virtual', 'machine'],
  vms: ['virtual', 'machine'],
  vnet: ['virtual', 'network'],
  vnets: ['virtual', 'network'],
  nsg: ['network', 'security', 'group'],
  rbac: ['role', 'access', 'control'],
  sla: ['service', 'level', 'agreement'],
  az: ['availability', 'zone'],
  iaas: ['infrastructure', 'service'],
  paas: ['platform', 'service'],
  saas: ['software', 'service'],
  ad: ['entra', 'id'],
  aad: ['entra', 'id'],
  aks: ['kubernetes', 'service'],
  k8s: ['kubernetes'],
  acr: ['container', 'registry'],
  mfa: ['multifactor', 'authentication'],
  cloud: ['computing'],
  cost: ['price', 'pricing'],
  price: ['cost', 'pricing'],
  cheap: ['cost', 'save'],
  cheapest: ['cost', 'save'],
};

const stem = (w: string) => {
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 4 && w.endsWith('es') && !w.endsWith('ses')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
  return w;
};

/** Words of a text. An error code such as ScopeLocked also counts as "scope" and "locked". */
const words = (s: string) =>
  s
    .replace(/['’]/g, '')
    .replace(/\b[A-Za-z]*[a-z]{2}[A-Z][A-Za-z]*\b/g, (w) => `${w} ${w.replace(/([a-z])([A-Z])/g, '$1 $2')}`)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !STOP.has(w));

export const tokens = (s: string, expand = false) => {
  const out: string[] = [];
  for (const raw of words(s)) {
    out.push(stem(raw));
    if (expand && SYN[raw]) out.push(...SYN[raw].map(stem));
  }
  return out;
};

interface Doc { e: AskEntry; q: string[]; a: string[]; /** Question without "What is" and anything in brackets. */ name: string; alt: string }
export interface Ranker { docs: Doc[]; df: Map<string, number>; avgQ: number; avgA: number; /** Word stem to the spelling shown to learners, from questions and titles only. */ spell: Map<string, string> }

const nameOf = (q: string) => tokens(q.replace(/\([^)]*\)/g, ' ').replace(/^what (is|are)\b/i, ' ')).join(' ');

export function makeRanker(entries: AskEntry[]): Ranker {
  const docs = entries.map((e) => ({ e, q: tokens(e.q), a: tokens(e.a), name: nameOf(e.q), alt: tokens(e.q.match(/\(([^)]+)\)/)?.[1] ?? '').join(' ') }));
  const df = new Map<string, number>();
  for (const d of docs) for (const t of new Set([...d.q, ...d.a])) df.set(t, (df.get(t) ?? 0) + 1);
  const avg = (k: 'q' | 'a') => docs.reduce((n, d) => n + d[k].length, 0) / Math.max(1, docs.length);
  const spell = new Map<string, string>();
  for (const e of entries) for (const w of words(`${e.q} ${e.t}`)) if (w.length > 3 && !spell.has(stem(w))) spell.set(stem(w), w);
  return { docs, df, avgQ: avg('q'), avgA: avg('a'), spell };
}

/** Edits between two words (a swap of neighbours counts as one), or max + 1 when they are further apart. */
export function edits(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let pp: number[] = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1);
    }
    if (Math.min(...c) > max) return max + 1;
    pp = p; p = c;
  }
  return p[b.length];
}

/** Repairs words this exam never uses but nearly spells: "storge acount" becomes "storage account". */
export function correct(r: Ranker, question: string): { text: string; fixed: boolean } {
  let fixed = false;
  const text = question.replace(/[A-Za-z]{4,}/g, (raw) => {
    const w = raw.toLowerCase(), s = stem(w);
    if (STOP.has(w) || SYN[w] || r.df.has(s)) return raw;
    for (const x of STOP) if (x.length > 3 && x[0] === w[0] && edits(w, x, 1) === 1) { fixed = true; return x; }
    const max = w.length >= 7 ? 2 : 1;
    let best = '', score = Infinity;
    for (const [k, shown] of r.spell) {
      if (shown[0] !== w[0]) continue;
      const d = Math.min(edits(w, shown, max), edits(s, k, max));
      if (d > max) continue;
      const v = d - Math.min(0.9, (r.df.get(k) ?? 0) / 200);
      if (v < score) { score = v; best = shown; }
    }
    if (!best) return raw;
    fixed = true;
    return best;
  });
  return { text, fixed };
}

const bm25 = (tf: number, len: number, avg: number, k1 = 1.2, b = 0.75) => (tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * len) / avg));

export interface Hit { e: AskEntry; score: number; /** 0..1: how much of the question's meaning the entry covers. */ cover: number }

/** Below these the best match is usually off-topic. Tuned in scripts/qa/ask-unit.ts on real and junk questions. */
export const MIN_SCORE = 12;
export const MIN_COVER = 0.517;

export function ask(r: Ranker, question: string, limit = 3): Hit[] {
  const own = [...new Set(tokens(question))];
  if (!own.length) return [];
  const extra = [...new Set(tokens(question, true))].filter((t) => !own.includes(t));
  const comparing = /\b(vs|versus|difference|differ|compare|between)\b/i.test(question);
  const name = nameOf(question);
  const N = r.docs.length;
  const idf = (t: string) => { const n = r.df.get(t) ?? 0; return Math.log(1 + (N - n + 0.5) / (n + 0.5)); };
  const total = own.reduce((n, t) => n + idf(t), 0);
  const scored: Hit[] = [];
  for (const d of r.docs) {
    let s = 0, matched = 0, got = 0;
    for (const t of [...own, ...extra]) {
      const fq = d.q.filter((x) => x === t).length;
      const fa = d.a.filter((x) => x === t).length;
      if (!fq && !fa) continue;
      const mine = own.includes(t);
      if (mine) { matched++; got += idf(t); }
      s += idf(t) * (mine ? 1 : 0.6) * (2.2 * bm25(fq, d.q.length, r.avgQ) + bm25(fa, d.a.length, r.avgA));
    }
    if (!s) continue;
    // A synonym hit covers the word it stands for ("vm" in an entry that only says "virtual machine").
    for (const raw of words(question)) {
      const t = stem(raw);
      if (SYN[raw] && !d.q.includes(t) && !d.a.includes(t) && SYN[raw].map(stem).some((x) => d.q.includes(x))) { matched++; got += idf(t); }
    }
    s *= 0.5 + matched / own.length; // reward covering more of the question
    if (name && (d.name === name || d.alt === name)) s *= 2.5; // asked for exactly this
    else if (name.includes(' ') && d.q.join(' ').includes(name)) s *= 1.5;
    if (comparing && d.e.k === 'Comparison') s *= 1.4;
    if (d.e.k === 'Lesson' || d.e.k === 'Glossary') s *= 1.1;
    scored.push({ e: d.e, score: s, cover: Math.min(1, got / total) });
  }
  scored.sort((x, y) => y.score - x.score);
  const out: Hit[] = [];
  const seen = new Set<string>();
  for (const h of scored) {
    const key = h.e.a.slice(0, 80);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(h);
    if (out.length === limit) break;
  }
  return out;
}

/** Answers worth showing, best first. Empty when the question isn't about this exam. */
export function goodHits(r: Ranker, question: string, limit = 3): Hit[] {
  const all = ask(r, question, limit);
  if (!all.length || all[0].score < MIN_SCORE || all[0].cover < MIN_COVER) return [];
  return all.filter((h, i) => i === 0 || h.score >= Math.max(MIN_SCORE, all[0].score * 0.45));
}

/** The definition of one thing, or null: used to put two things side by side. */
export function define(r: Ranker, thing: string): AskEntry | null {
  const name = nameOf(thing);
  if (!name) return null;
  const long = tokens(thing, true).filter((t) => t !== name).join(' ');
  const same = r.docs.filter((d) => [d.name, d.alt].some((n) => n && (n === name || n === `azure ${name}` || n === long)));
  const rank = (d: Doc) => (d.e.k === 'Glossary' ? 0 : d.e.k === 'Lesson' ? 1 : 2);
  return same.filter((d) => rank(d) < 2).sort((a, b) => rank(a) - rank(b))[0]?.e ?? null;
}
