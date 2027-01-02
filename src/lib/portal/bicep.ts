/**
 * The Azure shape of a resource, built from the "arm" paths in the JSON. Bicep export and Cloud Shell's JSON
 * both use it. A path ending in [] is an array; a reference becomes { id: … }.
 */
import type { Engine } from './engine';
import { allFields, listOf, visible } from './engine';
import type { FieldDef } from './schema';
import type { ChildState, Props, ResourceState } from './store';

/** An expression: printed as it is, without quotes. A function gets the indent of the line it is on. */
export class Raw { constructor(public s: string | ((pad: string) => string)) {} }
export type Value = string | number | boolean | Raw | Tree | Value[];
export interface Tree { [k: string]: Value }
/** undefined = leave the link out. */
type Link = (to: ResourceState, item?: { type: string; name: string }, /** The link starts and ends in the same resource. */ self?: boolean) => string | Raw | undefined;

export function put(t: Tree, path: string, v: Value) {
  const keys = path.replaceAll('\\.', '\0').split('.').map((k) => k.replaceAll('\0', '.')), last = keys.pop()!;
  let at = t;
  for (const k of keys) at = (k.endsWith('[]') ? ((at[k.slice(0, -2)] ??= [{}]) as Tree[])[0] : (at[k] ??= {})) as Tree;
  if (!last.endsWith('[]')) { at[last] = v; return; }
  // Two fields can fill the same item, such as a network card's ID and what happens to it when the VM goes.
  const name = last.slice(0, -2), old = (at[name] as Tree[] | undefined)?.[0], isTree = (x: unknown) => typeof x === 'object' && !(x instanceof Raw) && !Array.isArray(x);
  at[name] = [old && isTree(old) && isTree(v) ? { ...old, ...(v as Tree) } : v];
}
function fieldsInto(e: Engine, t: Tree, fields: FieldDef[], p: Props, group: string, link: Link, self: ResourceState, bicep = false) {
  for (const f of fields) {
    const v = p[f.id];
    if (v === undefined || v === '' || !visible(f, p)) continue;
    if (v === true) for (const [k, x] of Object.entries(f.armTrue ?? {})) put(t, k, x);
    for (const [k, x] of Object.entries(f.options?.find((o) => o.value === v)?.arm ?? {})) put(t, k, x);
    if (!f.arm || (bicep && f.armRead)) continue;
    if (f.many) { put(t, f.arm, listOf(v)); continue; }
    if (f.armOwned) { const own = e.target(f, fields, p, group); for (const [k, x] of Object.entries(f.armFrom ?? {})) if (own?.props[k] !== undefined) put(t, x, own.props[k]); }
    if (f.armItem) put(t, f.arm, { id: link(self, { type: f.armItem, name: String(v) }, true) as Value });
    else if (f.type === 'reference' && !f.armOwned) {
      const to = e.target(f, fields, p, group); if (!to) continue;
      const item = f.child && { type: e.childDef(e.def(to.def), f.child.id).arm!.split('.').pop()!, name: String(v) }, id = link(to, item);
      if (id !== undefined) put(t, f.arm, f.armId ? id : { id });
    } else if (f.armMany && /[\s,]/.test(String(v))) put(t, f.armMany, String(v).split(/[\s,]+/).filter(Boolean));
    else put(t, f.arm, v);
  }
}
function tree(e: Engine, r: ResourceState, link: Link, /** For a file, not for `az … show`. */ bicep = false): Tree {
  const d = e.def(r.def), t: Tree = {};
  for (const [p, v] of Object.entries(d.armFixed)) put(t, p, typeof v === 'string' ? v.replaceAll('{name}', r.name).replaceAll('{location}', r.location) : v);
  fieldsInto(e, t, allFields(d), r.props, r.group, link, r, bicep);
  for (const c of d.children) if (c.arm && !(bicep && c.armResource) && r.children.some((x) => x.def === c.id)) put(t, c.arm, r.children.filter((x) => x.def === c.id).map((x) => { const i: Tree = { name: x.name }; fieldsInto(e, i, c.fields, x.props, r.group, link, r, bicep); return i; }));
  return t;
}
/** What `az … show` prints: the same tree with every "properties" level folded away. */
export function armJson(e: Engine, r: ResourceState): Record<string, unknown> {
  const flat = (v: Value): unknown => (Array.isArray(v) ? v.map(flat) : typeof v === 'object' && !(v instanceof Raw) ? Object.fromEntries(Object.entries(v).flatMap(([k, x]) => (k === 'properties' ? Object.entries(flat(x) as object) : [[k, flat(x)]]))) : v);
  return flat(tree(e, r, (to, item) => `${e.armId(to)}${item ? `/${item.type}/${item.name}` : ''}`)) as Record<string, unknown>;
}

/** A Bicep string. Every character that means something to Bicep is escaped. */
export const q = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\$\{/g, '\\${').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')}'`;
const key = (k: string) => (/^[A-Za-z_]\w*$/.test(k) ? k : q(k));
export const show = (v: Value, pad: string): string => (v instanceof Raw ? (typeof v.s === 'string' ? v.s : v.s(pad)) : Array.isArray(v) && !v.length ? '[]' : Array.isArray(v) ? `[\n${v.map((x) => `${pad}  ${show(x, `${pad}  `)}`).join('\n')}\n${pad}]`
  : typeof v === 'object' ? `{\n${Object.entries(v).map(([k, x]) => `${pad}  ${key(k)}: ${show(x, `${pad}  `)}`).join('\n')}\n${pad}}` : typeof v === 'string' ? q(v) : String(v));

/** What an export may change: names, regions, tags, links it has to drop, and the tree itself. */
export interface BicepOptions {
  name?: (r: ResourceState) => Value; location?: (r: ResourceState) => Value; tags?: (r: ResourceState) => Record<string, string>;
  /** false = the link points to something that isn't exported. */
  keepLink?: (to: ResourceState) => boolean; keepItem?: (r: ResourceState, c: ChildState) => boolean;
  edit?: (r: ResourceState, t: Tree) => void; /** For items that are resources of their own. */ editItem?: (r: ResourceState, c: ChildState, t: Tree) => void; notes?: boolean;
}
/** Resources that are described inside another one, such as a VM's own disk, with their owner. */
export const ownedBy = (e: Engine, all: ResourceState[]) => new Map(all.flatMap((x) => { const f = allFields(e.def(x.def)); return f.filter((y) => y.armOwned).flatMap((y) => { const t = e.target(y, f, x.props, x.group); return t ? [[t, x] as const] : []; }); }));
/** One Bicep block per resource, in order. `symbols` says what each one is called in the file. */
export function bicepBlocks(e: Engine, all: ResourceState[], group: string, o: BicepOptions = {}) {
  const owned = ownedBy(e, all), items = all.filter((x) => !owned.has(x)), symbols = new Map<ResourceState, string>(), seen: Record<string, number> = {};
  const symbol = (id: string) => { const s = id.replace(/-(\w)/g, (_, c) => c.toUpperCase()), n = (seen[s] = (seen[s] ?? 0) + 1); return n > 1 ? `${s}${n}` : s; };
  for (const x of items) symbols.set(x, symbol(x.def));
  const link: Link = (to, item, self) => {
    if (!self && o.keepLink && !o.keepLink(to)) return undefined;
    // A resource can't use its own symbol, so a link to itself is spelled out.
    const sym = self ? undefined : symbols.get(to);
    if (sym) return new Raw(item ? `'\${${sym}.id}/${item.type}/${item.name}'` : `${sym}.id`);
    return new Raw(`resourceId(${[...(to.group === group ? [] : [to.group]), `${e.def(to.def).armType}${item ? `/${item.type}` : ''}`, to.name, ...(item ? [item.name] : [])].map(q).join(', ')})`);
  };
  const blocks = items.flatMap((x) => {
    const d = e.def(x.def), sym = symbols.get(x)!, tags = o.tags?.(x) ?? x.tags, t = tree(e, x, link, true), out: string[] = []; o.edit?.(x, t);
    const body: Tree = { name: o.name?.(x) ?? x.name, ...(d.extension ? {} : { location: o.location?.(x) ?? x.location }), ...(Object.keys(tags).length ? { tags: { ...tags } } : {}), ...t };
    out.push(`${d.armNote && o.notes !== false ? `// ${d.armNote}\n` : ''}resource ${sym} '${d.armType}@${d.apiVersion}' = ${show(body, '')}`);
    for (const c of d.children) {
      const own = c.armResource ? x.children.filter((y) => y.def === c.id && o.keepItem?.(x, y) !== false) : []; if (!own.length) continue;
      const [first, fixed, last] = c.armResource!.split('/'); let type = `${d.armType}/${first}`, parent = sym;
      if (fixed) { parent = symbol(first); out.push(`resource ${parent} '${type}@${d.apiVersion}' = ${show({ parent: new Raw(sym), name: fixed }, '')}`); type += `/${last}`; }
      for (const y of own) { const i: Tree = { parent: new Raw(parent), name: y.name }; fieldsInto(e, i, c.fields, y.props, x.group, link, x, true); o.editItem?.(x, y, i); out.push(`resource ${symbol(c.id)} '${type}@${d.apiVersion}' = ${show(i, '')}`); }
    }
    return out;
  });
  return { symbols, blocks };
}
/** Bicep for a resource, or for everything in a resource group. */
export function bicepFor(e: Engine, r: ResourceState): string {
  const all = e.isScope(r) ? e.inGroup(r.name) : [r];
  return all.length ? bicepBlocks(e, all, e.isScope(r) ? r.name : r.group).blocks.join('\n\n') : `// ${r.name} is empty. Add a resource and export again.`;
}
