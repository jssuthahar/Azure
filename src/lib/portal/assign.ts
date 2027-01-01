/**
 * Class assignments without a server. An assignment is packed into the part of the link after #, which browsers
 * never send anywhere. A result is a small file the learner downloads and hands in. Files and links can come from
 * anyone, so everything is checked when it is read. The checksum only notices simple edits: results stay "self-reported".
 */
import { fingerprint } from './share';

export type AssignMode = 'practice' | 'exam';
/** Lab references: "portal-…" for the practice portal, "<exam>/<lab>" for the older labs. */
export interface Assignment { v: 1; id: string; title: string; labs: string[]; mode: AssignMode; due: string }
export interface LabResult { id: string; done: boolean; score: number | null; minutes: number | null; at: string | null }
export interface ResultFile { v: 1; assignmentId: string; title: string; due: string; learnerLabel: string; created: string; labs: LabResult[]; checksum: string }
/** One lab run, kept in the learner's browser until they download the file. */
export interface Run { started: number; at?: number; done: boolean; score: number }
export const CLASS_KEY = 'msdb-portal-class-v1', TASK_KEY = 'msdb-portal-task', MAX_LABS = 40;
export type ClassStore = Record<string, { code: string; label?: string; runs: Record<string, Run> }>;
export const NOT_VERIFIED = 'Self-reported, not verified';

const REF = /^(portal-[a-z0-9-]{1,60}|[a-z]{2}-\d{3}\/[a-z0-9-]{1,60})$/, ID = /^[a-z0-9]{4,16}$/, DAY = /^(\d{4}-\d\d-\d\d)?$/;
const line = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');
const realDay = (d: string) => !d || (!Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d);
export const isPortal = (ref: string) => ref.startsWith('portal-');

export function encodeAssignment(a: Assignment): string {
  const s = new TextEncoder().encode(JSON.stringify({ v: 1, i: a.id, t: line(a.title, 80), l: a.labs, m: a.mode === 'exam' ? 'x' : 'p', ...(a.due && { d: a.due }) }));
  let b = ''; for (const x of s) b += String.fromCharCode(x);
  return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** null when the link is cut off, edited or from something else. */
export function decodeAssignment(code: string): Assignment | null {
  try {
    if (!code || code.length > 6000) return null;
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))), due = d?.d ?? '';
    if (d?.v !== 1 || typeof d.i !== 'string' || !ID.test(d.i) || !['x', 'p'].includes(d.m) || typeof due !== 'string' || !DAY.test(due) || !realDay(due)) return null;
    if (!Array.isArray(d.l) || !d.l.length || d.l.length > MAX_LABS || !d.l.every((x: unknown) => typeof x === 'string' && REF.test(x))) return null;
    return { v: 1, id: d.i, title: line(d.t, 80) || 'Assignment', labs: [...new Set<string>(d.l)], mode: d.m === 'x' ? 'exam' : 'practice', due };
  } catch { return null; }
}
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => (x % 36).toString(36)).join('');

/* ---------- result files ---------- */
const sum = (r: Omit<ResultFile, 'checksum'>) => fingerprint(JSON.stringify([r.v, r.assignmentId, r.title, r.due, r.learnerLabel, r.created, r.labs.map((l) => [l.id, l.done, l.score, l.minutes, l.at])]));
export function makeResult(a: Assignment, label: string, labs: LabResult[], now = new Date()): ResultFile {
  const r = { v: 1 as const, assignmentId: a.id, title: a.title, due: a.due, learnerLabel: line(label, 40), created: now.toISOString(), labs };
  return { ...r, checksum: sum(r) };
}
const stamp = (v: unknown) => (typeof v === 'string' && v.length < 40 && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);
const num = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v) : null);
/** `intact` is false when the file was changed after it was downloaded. */
export function readResult(text: string): { file: ResultFile; intact: boolean } | null {
  try {
    if (text.length > 200_000) return null;
    const d = JSON.parse(text), created = stamp(d?.created);
    if (d?.v !== 1 || typeof d.assignmentId !== 'string' || !ID.test(d.assignmentId) || !created || !Array.isArray(d.labs) || d.labs.length > MAX_LABS) return null;
    const labs: LabResult[] = d.labs.map((l: any) => { if (typeof l?.id !== 'string' || !REF.test(l.id) || typeof l.done !== 'boolean') throw 0; return { id: l.id, done: l.done, score: num(l.score, 100), minutes: num(l.minutes, 1e6), at: stamp(l.at) }; });
    const file = { v: 1 as const, assignmentId: d.assignmentId, title: line(d.title, 80), due: DAY.test(d.due ?? '') ? d.due ?? '' : '', learnerLabel: line(d.learnerLabel, 40), created, labs };
    return { file: { ...file, checksum: String(d.checksum) }, intact: d.checksum === sum(file) };
  } catch { return null; }
}
/** A due date means the end of that day where the teacher is. */
export const isLate = (at: string | null, due: string) => !!at && !!due && new Date(at) > new Date(`${due}T23:59:59.999`);
/** Spreadsheets run cells that start with = + - or @, so those get a quote mark in front. */
const cell = (v: unknown) => { const s = v === null || v === undefined ? '' : String(v), t = typeof v === 'string' && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export function toCsv(list: { file: ResultFile; intact: boolean }[], titleOf: (ref: string) => string): string {
  const rows: unknown[][] = [['Assignment', 'Learner', 'Lab', 'Done', 'Score %', 'Minutes from start to finish', 'Finished', 'Late', 'File', 'Status']];
  for (const { file: f, intact } of list) for (const l of f.labs) rows.push([f.title, f.learnerLabel, titleOf(l.id), l.done ? 'Yes' : 'No', l.score, l.minutes, l.at, l.at && f.due ? (isLate(l.at, f.due) ? 'Yes' : 'No') : '', intact ? 'Unchanged' : 'Edited after download', NOT_VERIFIED]);
  return `\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
}
/** One row per learner and assignment: the newest file wins. */
export function newestOnly<T extends { file: ResultFile }>(list: T[]): T[] {
  const m = new Map<string, T>();
  for (const x of list) { const k = `${x.file.assignmentId}|${x.file.learnerLabel.toLowerCase()}`, was = m.get(k); if (!was || was.file.created < x.file.created) m.set(k, x); }
  return [...m.values()].sort((a, b) => a.file.title.localeCompare(b.file.title) || a.file.learnerLabel.localeCompare(b.file.learnerLabel, undefined, { numeric: true }));
}
/* ---------- this browser ---------- */
export const readClass = (): ClassStore => { try { const s = JSON.parse(localStorage.getItem(CLASS_KEY) ?? '{}'); return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; } catch { return {}; } };
export const writeClass = (s: ClassStore) => { try { localStorage.setItem(CLASS_KEY, JSON.stringify(s)); return true; } catch { return false; } };
/** Removes everything this website keeps in this browser. */
export const clearDevice = () => { try { localStorage.clear(); sessionStorage.clear(); } catch { /* storage blocked: nothing is kept */ } };
