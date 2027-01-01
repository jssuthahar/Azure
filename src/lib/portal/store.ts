/**
 * The one state the portal, Cloud Shell, cost view and lab checker all share.
 * Saved in this browser with a version number. The sandbox and each lab have their own key.
 */
export const STATE_VERSION = 1;
export type Props = Record<string, string | number | boolean>;
export interface Lock { name: string; level: 'CanNotDelete' | 'ReadOnly' }
export interface Role { principal: string; role: string }
export interface ChildState { def: string; name: string; props: Props; children: ChildState[]; created: number }
export interface ResourceState {
  def: string; name: string; /** Empty for a resource group itself. */ group: string; location: string;
  props: Props; tags: Record<string, string>; locks: Lock[]; roles: Role[]; children: ChildState[];
  state: string | null; /** Handler data, such as key versions. */ meta: Record<string, number>; created: number;
}
export interface Activity { at: number; op: string; target: string; group: string; ok: boolean; via: Via; detail?: string }
export interface Note { at: number; ok: boolean; title: string; text: string; read: boolean }
export type Via = 'portal' | 'cli';
export interface State { version: number; resources: ResourceState[]; activity: Activity[]; notes: Note[]; history: string[]; /** An exam lab in progress or finished. */ lab?: { started: number; untimed?: boolean; done?: boolean[]; score?: number } }

export const emptyState = (): State => ({ version: STATE_VERSION, resources: [], activity: [], notes: [], history: [] });
export const SANDBOX_KEY = 'msdb-portal-v1';
export const labKey = (id: string) => `msdb-portal-lab-v1-${id}`;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const validResource = (r: unknown) => isObj(r) && ['def', 'name', 'group', 'location'].every((k) => typeof r[k] === 'string')
  && ['props', 'tags', 'meta'].every((k) => isObj(r[k])) && ['locks', 'roles', 'children'].every((k) => Array.isArray(r[k]));

/** Reads a saved environment. Anything unreadable, or from another version, gives a clean one with `recovered` set. */
export function parseState(raw: string | null, knownDefs: string[]): { state: State; recovered: boolean } {
  if (!raw) return { state: emptyState(), recovered: false };
  try {
    const s = JSON.parse(raw);
    const ok = isObj(s) && s.version === STATE_VERSION && ['resources', 'activity', 'notes', 'history'].every((k) => Array.isArray(s[k]))
      && (s.resources as unknown[]).every((r) => validResource(r) && knownDefs.includes((r as ResourceState).def));
    if (ok) return { state: s as unknown as State, recovered: false };
  } catch { /* fall through to a clean environment */ }
  return { state: emptyState(), recovered: true };
}
export function loadState(key: string, knownDefs: string[]) {
  let raw: string | null = null;
  try { raw = localStorage.getItem(key); } catch { /* storage blocked */ }
  return parseState(raw, knownDefs);
}
export function saveState(key: string, s: State) {
  s.activity = s.activity.slice(0, 200); s.notes = s.notes.slice(0, 30); s.history = s.history.slice(-100);
  try { localStorage.setItem(key, JSON.stringify(s)); return true; } catch { return false; }
}
export function clearState(key: string) { try { localStorage.removeItem(key); } catch { /* storage blocked */ } }
