/** What a learner's progress is made of, and how two copies become one. Used by sign-in sync and by progress files. No cloud code here. */
import type { ProgressState, QuizResult, MockResult } from '../progress';
import type { Deck } from '../review';
import type { Cert } from '../certificate';
import { mergeNotes, type NotesState } from '../notes';

/** What gets synced: name in the cloud doc → localStorage key. */
export const KEYS = {
  progress: 'msdb-azure-progress-v1',
  review: 'msdb-azure-review-v1',
  plan: 'msdb-azure-plan-v1',
  cert: 'msdb-azure-cert-v1',
  notes: 'msdb-azure-notes-v1',
} as const;
export type Name = keyof typeof KEYS;

const parse = <T>(s: string | null | undefined): T | null => { try { return s ? (JSON.parse(s) as T) : null; } catch { return null; } };

/* ---------------- merges ---------------- */
const ratio = (q?: QuizResult) => (q && q.total ? q.score / q.total : -1);
const pickBest = (a: Record<string, QuizResult> = {}, b: Record<string, QuizResult> = {}) => {
  const out = { ...b };
  for (const [k, v] of Object.entries(a)) if (ratio(v) >= ratio(out[k])) out[k] = v;
  return out;
};
const maxEach = (a: Record<string, number> = {}, b: Record<string, number> = {}) => {
  const out = { ...b };
  for (const [k, v] of Object.entries(a)) out[k] = Math.max(v, out[k] ?? -Infinity);
  return out;
};
const earliest = (a: Record<string, string> = {}, b: Record<string, string> = {}) => {
  const out = { ...b };
  for (const [k, v] of Object.entries(a)) out[k] = !out[k] || v < out[k] ? v : out[k];
  return out;
};

export function mergeProgress(a: ProgressState, b: ProgressState): ProgressState {
  const mocks = new Map<string, MockResult>();
  for (const m of [...(a.mocks ?? []), ...(b.mocks ?? [])]) mocks.set(m.at, m);
  return {
    ...b,
    ...a,
    done: earliest(a.done, b.done),
    quizzes: pickBest(a.quizzes, b.quizzes),
    activities: pickBest(a.activities, b.activities),
    mocks: [...mocks.values()].sort((x, y) => (x.at < y.at ? 1 : -1)).slice(0, 20),
    labs: earliest(a.labs, b.labs),
    mastered: earliest(a.mastered, b.mastered),
    games: maxEach(a.games, b.games),
    daily: maxEach(a.daily, b.daily),
    days: [...new Set([...(a.days ?? []), ...(b.days ?? [])])].sort(),
    // Counters can't be added without double counting, so keep the higher one.
    xp: Math.max(a.xp ?? 0, b.xp ?? 0),
    interviewsPracticed: Math.max(a.interviewsPracticed ?? 0, b.interviewsPracticed ?? 0),
    gamesPlayed: Math.max(a.gamesPlayed ?? 0, b.gamesPlayed ?? 0),
    perfectSorts: Math.max(a.perfectSorts ?? 0, b.perfectSorts ?? 0),
    detective: Math.max(a.detective ?? 0, b.detective ?? 0),
  };
}

export function mergeDeck(a: Deck, b: Deck): Deck {
  const out = { ...b };
  for (const [k, c] of Object.entries(a)) {
    const o = out[k];
    if (!o || c.last > o.last || (c.last === o.last && c.seen >= o.seen)) out[k] = c;
  }
  return out;
}

/** Plans per exam: this device wins. `_coach` (Nimbus Coach, see coach.ts): the newer copy wins. */
const mergePlan = (a: Record<string, any>, b: Record<string, any>) => {
  const out = { ...b, ...a };
  if (a._coach && b._coach) out._coach = (b._coach.updated ?? 0) > (a._coach.updated ?? 0) ? b._coach : a._coach;
  return out;
};
const mergeCert = (a: Cert, b: Cert) => (b.scaled > a.scaled ? b : a);

export function merge(k: Name, local: string | null, remote: string | null): string | null {
  const a = parse<any>(local), b = parse<any>(remote);
  if (!a) return remote;
  if (!b) return local;
  const m = k === 'progress' ? mergeProgress(a, b) : k === 'review' ? mergeDeck(a, b) : k === 'plan' ? mergePlan(a, b) : k === 'notes' ? mergeNotes(a as NotesState, b as NotesState) : mergeCert(a, b);
  return JSON.stringify(m);
}
