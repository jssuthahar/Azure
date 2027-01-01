/**
 * "Take my progress with me": one small file, for anyone on a shared computer who doesn't want to sign in.
 * Opening a file ADDS to what this browser has. It never deletes: progress merges exactly as sign-in does, and for
 * practice portal work the copy that was used last wins. A file can come from anyone, so it is checked before a byte is saved.
 */
import { KEYS, merge } from './cloud/merge';
import { CLASS_KEY, type ClassStore } from './portal/assign';

/** "all" is everything a learner made. "class" is only assignment work, without the rest of the browser's progress. */
export type Scope = 'all' | 'class';
export interface ProgressFile { kind: 'msdevbuild-azure-progress'; v: 1; saved: string; data: Record<string, unknown> }
type Obj = Record<string, unknown>;
const KIND = 'msdevbuild-azure-progress', MAX = 6_000_000;
const SYNCED = Object.fromEntries(Object.entries(KEYS).map(([name, key]) => [key, name])) as Record<string, keyof typeof KEYS>;
const CLASS_LAB = /^msdb-portal-lab-v1-portal-[a-z0-9-]{1,60}-a-[a-z0-9]{4,16}$/, WORK = /^msdb-portal-(v1|lab-v1-portal-[a-z0-9-]{1,90})$/;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const wanted = (key: string, scope: Scope) => key === CLASS_KEY || CLASS_LAB.test(key) || (scope === 'all' && (key in SYNCED || WORK.test(key)));
const parse = (s: string | null): unknown => { try { return s ? JSON.parse(s) : null; } catch { return null; } };

export function makeFile(scope: Scope, store: Storage = localStorage, now = new Date()): ProgressFile | null {
  const data: Obj = {};
  for (let i = 0; i < store.length; i++) { const k = store.key(i)!, v = wanted(k, scope) ? parse(store.getItem(k)) : null; if (isObj(v) && Object.keys(v).length) data[k] = v; }
  return Object.keys(data).length ? { kind: KIND, v: 1, saved: now.toISOString(), data } : null;
}

/** Nothing that could run as code, and no link that leaves this site. Learners' own notes may hold any text: pages print it as text. */
function safe(v: unknown, freeText: boolean, key = '', depth = 0): boolean {
  if (depth > 12) return false;
  if (typeof v === 'string') return key === 'url' ? /^\/(?!\/)/.test(v) && !v.includes('<') : freeText || !v.includes('<');
  if (Array.isArray(v)) return v.every((x) => safe(x, freeText, key, depth + 1));
  return !isObj(v) || Object.entries(v).every(([k, x]) => !k.includes('<') && k !== '__proto__' && safe(x, freeText, k, depth + 1));
}
const OBJECTS = ['done', 'quizzes', 'activities', 'labs', 'mastered', 'games', 'daily'], LISTS = ['days', 'mocks'], NUMBERS = ['xp', 'interviewsPracticed', 'gamesPlayed', 'perfectSorts', 'detective'];
/** The pages trust their own saved progress, so a file has to have the same shape. */
function shaped(key: string, v: Obj): boolean {
  if (key === KEYS.progress) return OBJECTS.every((k) => v[k] === undefined || isObj(v[k])) && LISTS.every((k) => v[k] === undefined || Array.isArray(v[k])) && NUMBERS.every((k) => v[k] === undefined || Number.isFinite(v[k]))
    && ((v.mocks ?? []) as unknown[]).every((m) => isObj(m) && typeof m.at === 'string') && ((v.days ?? []) as unknown[]).every((d) => typeof d === 'string');
  if (key === KEYS.review) return Object.values(v).every(isObj);
  if (key === CLASS_KEY) return Object.entries(v).every(([id, a]) => /^[a-z0-9]{4,16}$/.test(id) && isObj(a) && typeof a.code === 'string' && isObj(a.runs) && Object.values(a.runs).every(isObj));
  if (WORK.test(key)) return v.version === 1 && ['resources', 'activity', 'notes', 'history'].every((k) => Array.isArray(v[k]));
  return true;
}
/** null when the file isn't ours, is damaged, or holds something it shouldn't. */
export function readFile(text: string): ProgressFile | null {
  if (text.length > MAX) return null;
  const f = parse(text);
  if (!isObj(f) || f.kind !== KIND || f.v !== 1 || typeof f.saved !== 'string' || Number.isNaN(Date.parse(f.saved)) || !isObj(f.data)) return null;
  for (const [k, v] of Object.entries(f.data)) if (!wanted(k, 'all') || !isObj(v) || !safe(v, k === KEYS.notes || WORK.test(k)) || !shaped(k, v)) return null;
  return f as unknown as ProgressFile;
}

const lastUsed = (s: unknown) => { const a = isObj(s) && Array.isArray(s.activity) ? s.activity[0] : null; return isObj(a) && typeof a.at === 'number' ? a.at : 0; };
function mergeClass(a: ClassStore, b: ClassStore): ClassStore {
  const out: ClassStore = { ...b, ...a };
  for (const id of Object.keys(a)) if (b[id]) {
    const runs = { ...b[id].runs };
    for (const [lab, r] of Object.entries(a[id].runs)) { const o = runs[lab]; if (!o || Number(r.done) > Number(o.done) || (r.done === o.done && r.score >= o.score)) runs[lab] = r; }
    out[id] = { ...b[id], ...a[id], runs };
  }
  return out;
}
/** Adds the file to this browser: all of it, or nothing when the browser has no room. */
export function applyFile(f: ProgressFile, store: Storage = localStorage): boolean {
  const before = new Map<string, string | null>();
  try {
    for (const [k, v] of Object.entries(f.data)) {
      const mine = store.getItem(k), here = parse(mine), theirs = JSON.stringify(v); let next = theirs;
      if (isObj(here)) next = k in SYNCED ? merge(SYNCED[k], mine, theirs) ?? theirs : k === CLASS_KEY ? JSON.stringify(mergeClass(here as ClassStore, v as unknown as ClassStore)) : lastUsed(here) >= lastUsed(v) && (here.resources as unknown[] | undefined)?.length ? mine! : theirs;
      before.set(k, mine); store.setItem(k, next);
    }
    return true;
  } catch { for (const [k, v] of before) try { if (v === null) store.removeItem(k); else store.setItem(k, v); } catch { /* putting back what was there */ } return false; }
}
