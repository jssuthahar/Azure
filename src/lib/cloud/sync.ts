/**
 * Progress sync for signed-in learners. The browser stays the source of truth
 * while studying (everything works offline); this mirrors it to
 * Firestore `users/<uid>` so a second device picks up where the first stopped.
 *
 * On sign-in the local and cloud copies are MERGED, never overwritten:
 * completed lessons are united, best scores kept, the newer review card wins,
 * the better certificate wins. After that, every change is pushed a moment later.
 */
import type { User } from 'firebase/auth';
import { db } from './firebase';
import { KEYS, merge, type Name } from './merge';

const readLocal = (k: Name) => { try { return localStorage.getItem(KEYS[k]); } catch { return null; } };
const writeLocal = (k: Name, v: string) => { try { localStorage.setItem(KEYS[k], v); } catch { /* blocked */ } };

/* ---------------- cloud ---------------- */
// Set when the deployed security rules don't accept `notes` yet: the rest keeps syncing.
let skipNotes = false;
const snapshot = () => {
  const v: Partial<Record<Name, string>> = {};
  for (const k of Object.keys(KEYS) as Name[]) { if (k === 'notes' && skipNotes) continue; const s = readLocal(k); if (s) v[k] = s; }
  return v;
};

async function push(uid: string) {
  const [{ doc, setDoc, serverTimestamp }, d] = await Promise.all([import('firebase/firestore/lite'), db()]);
  try {
    await setDoc(doc(d, 'users', uid), { v: snapshot(), updatedAt: serverTimestamp() });
  } catch (err) {
    if (skipNotes || (err as { code?: string })?.code !== 'permission-denied' || !readLocal('notes')) throw err;
    skipNotes = true;
    await setDoc(doc(d, 'users', uid), { v: snapshot(), updatedAt: serverTimestamp() });
  }
  lastSync = new Date();
  window.dispatchEvent(new CustomEvent('msdb-sync', { detail: { state: 'synced', at: lastSync } }));
}

let lastSync: Date | null = null;
let stop: ((flush: boolean) => void) | null = null;

/** Merge local and cloud, then keep pushing changes until stopSync(). */
export async function startSync(user: User) {
  stopSync();
  window.dispatchEvent(new CustomEvent('msdb-sync', { detail: { state: 'syncing' } }));
  try {
    const [{ doc, getDoc }, d] = await Promise.all([import('firebase/firestore/lite'), db()]);
    const snap = await getDoc(doc(d, 'users', user.uid));
    const remote = (snap.exists() ? (snap.data().v as Partial<Record<Name, string>>) : {}) ?? {};
    let changed = false;
    for (const k of Object.keys(KEYS) as Name[]) {
      const local = readLocal(k);
      const m = merge(k, local, remote[k] ?? null);
      if (m && m !== local) { writeLocal(k, m); changed = true; }
    }
    await push(user.uid);
    if (changed) {
      for (const e of ['progress-change', 'review-change', 'plan-change', 'notes-change']) window.dispatchEvent(new CustomEvent(e));
      window.dispatchEvent(new CustomEvent('msdb-sync', { detail: { state: 'merged', at: lastSync } }));
    }
  } catch (err) {
    window.dispatchEvent(new CustomEvent('msdb-sync', { detail: { state: 'error', error: String(err) } }));
    return;
  }

  let t = 0, dirty = false;
  const later = () => { dirty = true; clearTimeout(t); t = window.setTimeout(now, 2000); };
  const now = () => { if (!dirty) return; dirty = false; push(user.uid).catch(() => { dirty = true; }); };
  const hidden = () => { if (document.visibilityState === 'hidden') now(); };
  const evs = ['progress-change', 'review-change', 'msdb-data-change'];
  evs.forEach((e) => window.addEventListener(e, later));
  document.addEventListener('visibilitychange', hidden);
  window.addEventListener('online', now);
  stop = (flush) => {
    if (flush) now();
    clearTimeout(t);
    evs.forEach((e) => window.removeEventListener(e, later));
    document.removeEventListener('visibilitychange', hidden);
    window.removeEventListener('online', now);
  };
}

/** Stop pushing. flush=false drops a pending push (used before deleting the cloud copy). */
export function stopSync(flush = true) { stop?.(flush); stop = null; }
export const lastSynced = () => lastSync;
