/**
 * Questions typed to Nimbus in the practice portal. No AI service: answers come from the lessons' own
 * answer lists (/<exam>/ask-index.json, the same ones Ask Nimbus uses), loaded with the first question.
 * The portal adds what it can do about it: create the service here, or practise it in a lab.
 */
import { html, type Safe } from './html';
import { correct, define, goodHits, makeRanker, tokens, type Ranker } from '../../ask';
import type { AskEntry } from '../../ask-index';
import { intent } from '../../ask-intent';
import type { ManifestEntry } from '../schema';
import type { LabCard } from './views';

/** Basics first. The second list is loaded only when the first has no full answer. */
const EXAMS = ['az-900', 'az-104'], SURE = 0.9, LONG = 420;
const lists = new Map<string, Promise<Ranker>>();
function list(exam: string): Promise<Ranker> {
  let p = lists.get(exam);
  if (!p) {
    p = fetch(`/${exam}/ask-index.json`).then(async (r) => { if (!r.ok) throw new Error(`${r.status}`); return makeRanker(((await r.json()) as { entries: AskEntry[] }).entries); });
    p.catch(() => lists.delete(exam)); // A lost connection must not last until the next reload.
    lists.set(exam, p);
  }
  return p;
}

/** Services named in a question, by name or short name. "sql server" is one service, not also a server. */
export function servicesIn(man: ManifestEntry[], question: string): ManifestEntry[] {
  let q = ` ${question.toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
  const names = man.flatMap((m) => [m.name, m.plural, m.tileName ?? '', ...m.search].filter(Boolean).map((n) => ({ m, n: n.toLowerCase() }))).sort((a, b) => b.n.length - a.n.length || a.m.order - b.m.order);
  const found: { m: ManifestEntry; at: number }[] = [];
  for (const { m, n } of names) for (const w of [n, `${n}s`]) {
    const at = q.indexOf(` ${w} `); if (at < 0) continue;
    q = `${q.slice(0, at + 1)}${'.'.repeat(w.length)}${q.slice(at + 1 + w.length)}`;
    if (!found.some((x) => x.m.id === m.id)) found.push({ m, at });
  }
  return found.sort((a, b) => a.at - b.at).map((x) => x.m);
}
/** The lab that fits the question best: about a named service, then by shared words. Exams only test, so they are left out. */
export function labFor(labs: LabCard[], done: Set<string>, services: ManifestEntry[], question: string): LabCard | undefined {
  const topics = services.map((m) => m.plural), want = new Set(tokens(question));
  return labs.filter((l) => l.mode !== 'exam' && topics.includes(l.topic ?? ''))
    .map((l) => ({ l, n: new Set(tokens(`${l.title} ${l.objective}`).filter((t) => want.has(t))).size - (done.has(l.id) ? 0.5 : 0) })).sort((a, b) => b.n - a.n)[0]?.l;
}
const short = (s: string) => { const t = s.replace(/[`*]/g, ''); if (t.length <= LONG) return t; const cut = t.slice(0, LONG), end = cut.lastIndexOf('. '); return end > 120 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`; };
const entry = (e: AskEntry) => html`<h3>${e.q}</h3><p>${short(e.a)}</p>${e.s?.length ? html`<ol>${e.s.slice(0, 6).map((x) => html`<li>${x.replace(/[`*]/g, '')}</li>`)}</ol>` : ''}<p><a href="${e.u}" target="_blank" rel="noopener">Read more: ${e.t}<span class="sr-only"> (opens in a new tab)</span></a></p>`;

/** `labs` is empty inside a lab or an assignment: starting another lab there would end the one that is open. */
export async function reply(question: string, man: ManifestEntry[], labs: LabCard[], done: Set<string>): Promise<Safe> {
  let hits: AskEntry[] = [], text = question, offline = false;
  try {
    let best = 0;
    for (const exam of EXAMS) {
      const r = await list(exam), fixed = correct(r, question).text, want = intent(fixed);
      const pair = want?.kind === 'compare' ? [define(r, want.a), define(r, want.b)].filter((x) => !!x) : [], top = goodHits(r, fixed, 1)[0];
      const got = top?.e.k === 'Comparison' ? [top.e] : pair.length === 2 ? pair : top ? [top.e] : [], cover = pair.length === 2 ? 1 : top?.cover ?? 0;
      if (got.length && cover > best) { hits = got; best = cover; text = fixed; }
      if (best >= SURE) break;
    }
  } catch { offline = !hits.length; }
  const services = servicesIn(man, text).slice(0, 2), lab = labFor(labs, done, services, text);
  if (!hits.length && !services.length) return offline ? html`<p>The answers couldn't load. Check your connection and ask again.</p>` : html`<p>I don't have a good answer to that. Try a service name, such as "key vault", or a short question, such as "what is a subnet?"</p>`;
  return html`${hits.length ? hits.map(entry) : services.map((m) => html`<h3>${m.name}</h3><p>${m.summary}</p>`)}
    ${services.length ? html`<div class="pp-rowact">${services.map((m) => html`<a class="pp-btn pp-sm" href="#/create/${m.id}">Create: ${m.tileName ?? m.name}</a>`)}${lab ? html`<a class="pp-btn pp-sm" href="#/lab/${lab.id}">Lab: ${lab.title}</a>` : ''}</div>` : ''}`;
}
