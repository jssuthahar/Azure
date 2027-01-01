/**
 * "Use what I built": packs an environment into a link or an embed, with no server.
 * A link can come from anyone, so nothing in it is trusted: unpacking replays it through
 * the engine, which applies the same names, options and limits as the create form.
 */
import { Engine, PortalError, allFields } from './engine';
import type { ChildDef, FieldDef } from './schema';
import { emptyState, type ChildState, type Lock, type Props, type State } from './store';

const MAX_LINK = 12_000, MAX_JSON = 200_000, MAX_ITEMS = 200;
interface PackedChild { d: string; n: string; p: Props; c?: PackedChild[] }
interface Packed { v: 1; t: string; r: { d: string; n: string; g: string; l: string; p: Props; s?: string | null; m?: Record<string, number>; t?: Record<string, string>; k?: Lock[]; a?: { principal: string; role: string }[]; c?: PackedChild[] }[] }

const through = async (bytes: Uint8Array, stream: CompressionStream | DecompressionStream, max = Infinity) => {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(stream as unknown as ReadableWritablePair<Uint8Array, Uint8Array>).getReader(), parts: Uint8Array[] = [];
  let size = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > max) { void reader.cancel(); throw new PortalError('This setup is too big.'); } parts.push(value); }
  const out = new Uint8Array(size); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out;
};
const b64 = (b: Uint8Array) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function pack(s: State, title: string): Promise<string> {
  const child = (c: ChildState): PackedChild => ({ d: c.def, n: c.name, p: c.props, ...(c.children.length ? { c: c.children.map(child) } : {}) });
  const data: Packed = { v: 1, t: title.trim().slice(0, 60), r: s.resources.map((r) => ({ d: r.def, n: r.name, g: r.group, l: r.location, p: r.props, ...(r.state ? { s: r.state } : {}), ...(Object.keys(r.meta).length ? { m: r.meta } : {}), ...(Object.keys(r.tags).length ? { t: r.tags } : {}), ...(r.locks.length ? { k: r.locks } : {}), ...(r.roles.length ? { a: r.roles } : {}), ...(r.children.length ? { c: r.children.map(child) } : {}) })) };
  const out = b64(await through(new TextEncoder().encode(JSON.stringify(data)), new CompressionStream('deflate-raw')));
  if (out.length > MAX_LINK) throw new PortalError('This setup is too big for a link. Delete a few resources and try again.');
  return out;
}
const text = (v: unknown, max = 1024) => { if (typeof v !== 'string' || v.length > max) throw new PortalError('Unreadable setup.'); return v; };
/** Keeps only fields the JSON knows, each with the right kind of value. */
const clean = (fields: FieldDef[], p: unknown): Props => Object.fromEntries(fields.flatMap((f) => {
  const v = (p as Props | undefined)?.[f.id], want = f.type === 'toggle' ? 'boolean' : f.type === 'number' ? 'number' : 'string';
  return typeof v === want ? [[f.id, v!]] : [];
}));
export async function readPacked(link: string): Promise<Packed> {
  try {
    if (link.length > MAX_LINK) throw 0;
    const d = JSON.parse(new TextDecoder().decode(await through(unb64(link), new DecompressionStream('deflate-raw'), MAX_JSON)));
    if (d?.v !== 1 || !Array.isArray(d.r) || d.r.length > MAX_ITEMS) throw 0;
    return d;
  } catch { throw new PortalError("This setup link is incomplete or damaged."); }
}
/** Rebuilds the environment step by step. Anything the engine refuses stops the import. */
export function rebuild(d: Packed, defs: Engine['defs'], handlers: Engine['handlers']): { state: State; title: string } {
  const e = new Engine(defs, handlers, emptyState()); let count = 0; e.replay = true;
  const order = [...d.r].sort((a, b) => Number(b?.d === e.scopeDef.id) - Number(a?.d === e.scopeDef.id)), made: [ReturnType<Engine['create']>, Packed['r'][number]][] = [];
  for (const r of order) {
    const def = e.def(text(r.d)), tags = Object.fromEntries(Object.entries(r.t ?? {}).slice(0, 50).map(([k, v]) => [text(k, 512), text(v, 256)]));
    const x = e.create({ def: def.id, name: text(r.n), group: text(r.g ?? ''), location: text(r.l), props: clean(allFields(def), r.p), tags: {} }, 'portal', true);
    if (Object.keys(tags).length) e.setTags(x, tags, 'portal');
    if (r.s && def.states?.list.some((s) => s.id === r.s)) x.state = r.s;
    for (const [k, v] of Object.entries(r.m ?? {}).slice(0, 10)) if (/^\w{1,20}$/.test(k) && Number.isInteger(v) && v >= 0 && v < 1e6) x.meta[k] = v;
    made.push([x, r]);
  }
  // Items next: a subnet can name a security group that came later in the list.
  for (const [x, r] of made) {
    const add = (list: PackedChild[] | undefined, allowed: ChildDef[], path: string[]) => { const rank = (c: PackedChild) => allowed.findIndex((y) => y.id === c?.d); for (const c of [...(list ?? [])].sort((a, b) => rank(a) - rank(b))) { // A rule can name a probe made after it.
      if (++count > MAX_ITEMS * 5) throw new PortalError('This setup is too big.');
      const cd = allowed.find((y) => y.id === c.d); if (!cd) throw new PortalError('Unreadable setup.');
      e.addChild(x, cd.id, path, text(c.n), clean(cd.fields, c.p), 'portal'); add(c.c, cd.children, [...path, c.n]);
    } };
    add(r.c, e.def(x.def).children, []);
  }
  for (const [x] of made) { const bad = e.fieldProblems(allFields(e.def(x.def)).filter((f) => !f.createOnly), x.props, x.group)[0]; if (bad) throw new PortalError(`${x.name}: ${bad.message}`, bad.code); }
  // Locks last, or they would stop the rest of the setup.
  for (const [x, r] of made) for (const a of (r.a ?? []).slice(0, 50)) e.addRole(x, text(a.principal, 120), text(a.role, 120), 'portal');
  for (const [x, r] of made) for (const l of (r.k ?? []).slice(0, 20)) e.addLock(x, { name: text(l.name, 90), level: l.level === 'ReadOnly' ? 'ReadOnly' : 'CanNotDelete' }, 'portal');
  e.state.activity = [];
  return { state: e.state, title: typeof d.t === 'string' ? d.t.slice(0, 60) : '' };
}
/** Short, stable key so each setup keeps its own saved work. */
export const fingerprint = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
