/**
 * The Azure shape of a resource, built from the "arm" paths in the JSON. Bicep export and Cloud Shell's JSON
 * both use it. A path ending in [] is an array; a reference becomes { id: … }.
 */
import type { Engine } from './engine';
import { allFields, visible } from './engine';
import type { FieldDef } from './schema';
import type { Props, ResourceState } from './store';

/** An expression: printed as it is, without quotes. */
class Raw { constructor(public s: string) {} }
type Value = string | number | boolean | Raw | Tree | Value[];
interface Tree { [k: string]: Value }
type Link = (to: ResourceState, item?: { type: string; name: string }, /** The link starts and ends in the same resource. */ self?: boolean) => string | Raw;

function put(t: Tree, path: string, v: Value) {
  const keys = path.replaceAll('\\.', '\0').split('.').map((k) => k.replaceAll('\0', '.')), last = keys.pop()!;
  let at = t;
  for (const k of keys) at = (k.endsWith('[]') ? ((at[k.slice(0, -2)] ??= [{}]) as Tree[])[0] : (at[k] ??= {})) as Tree;
  if (last.endsWith('[]')) at[last.slice(0, -2)] = [v]; else at[last] = v;
}
function fieldsInto(e: Engine, t: Tree, fields: FieldDef[], p: Props, group: string, link: Link, self: ResourceState) {
  for (const f of fields) {
    const v = p[f.id];
    if (v === undefined || v === '' || !visible(f, p)) continue;
    if (v === true) for (const [k, x] of Object.entries(f.armTrue ?? {})) put(t, k, x);
    for (const [k, x] of Object.entries(f.options?.find((o) => o.value === v)?.arm ?? {})) put(t, k, x);
    if (!f.arm) continue;
    if (f.armItem) put(t, f.arm, { id: link(self, { type: f.armItem, name: String(v) }, true) as Value });
    else if (f.type === 'reference' && !f.armOwned) {
      const to = e.target(f, fields, p, group); if (!to) continue;
      const item = f.child && { type: e.childDef(e.def(to.def), f.child.id).arm!.split('.').pop()!, name: String(v) };
      put(t, f.arm, f.armId ? link(to, item) as Value : { id: link(to, item) as Value });
    } else if (f.armMany && /[\s,]/.test(String(v))) put(t, f.armMany, String(v).split(/[\s,]+/).filter(Boolean));
    else put(t, f.arm, v);
  }
}
function tree(e: Engine, r: ResourceState, link: Link): Tree {
  const d = e.def(r.def), t: Tree = {};
  for (const [p, v] of Object.entries(d.armFixed)) put(t, p, typeof v === 'string' ? v.replaceAll('{name}', r.name).replaceAll('{location}', r.location) : v);
  fieldsInto(e, t, allFields(d), r.props, r.group, link, r);
  for (const c of d.children) if (c.arm && r.children.some((x) => x.def === c.id)) put(t, c.arm, r.children.filter((x) => x.def === c.id).map((x) => { const i: Tree = { name: x.name }; fieldsInto(e, i, c.fields, x.props, r.group, link, r); return i; }));
  return t;
}
/** What `az … show` prints: the same tree with every "properties" level folded away. */
export function armJson(e: Engine, r: ResourceState): Record<string, unknown> {
  const flat = (v: Value): unknown => (Array.isArray(v) ? v.map(flat) : typeof v === 'object' && !(v instanceof Raw) ? Object.fromEntries(Object.entries(v).flatMap(([k, x]) => (k === 'properties' ? Object.entries(flat(x) as object) : [[k, flat(x)]]))) : v);
  return flat(tree(e, r, (to, item) => `${e.armId(to)}${item ? `/${item.type}/${item.name}` : ''}`)) as Record<string, unknown>;
}

const q = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\$\{/g, '\\${')}'`;
const key = (k: string) => (/^[A-Za-z_]\w*$/.test(k) ? k : q(k));
const show = (v: Value, pad: string): string => (v instanceof Raw ? v.s : Array.isArray(v) ? `[\n${v.map((x) => `${pad}  ${show(x, `${pad}  `)}`).join('\n')}\n${pad}]`
  : typeof v === 'object' ? `{\n${Object.entries(v).map(([k, x]) => `${pad}  ${key(k)}: ${show(x, `${pad}  `)}`).join('\n')}\n${pad}}` : typeof v === 'string' ? q(v) : String(v));

/** Bicep for a resource, or for everything in a resource group. */
export function bicepFor(e: Engine, r: ResourceState): string {
  const all = e.isScope(r) ? e.inGroup(r.name) : [r];
  if (!all.length) return `// ${r.name} is empty. Add a resource and export again.`;
  // A VM's own disk is described inside the VM, so it isn't exported twice.
  const owned = new Set(all.flatMap((x) => { const f = allFields(e.def(x.def)); return f.filter((y) => y.armOwned).map((y) => e.target(y, f, x.props, x.group)); }));
  const items = all.filter((x) => !owned.has(x)), names = new Map<ResourceState, string>(), seen: Record<string, number> = {};
  for (const x of items) { const s = x.def.replace(/-(\w)/g, (_, c) => c.toUpperCase()), n = (seen[s] = (seen[s] ?? 0) + 1); names.set(x, n > 1 ? `${s}${n}` : s); }
  const link: Link = (to, item, self) => {
    // A resource can't use its own symbol, so a link to itself is spelled out.
    const sym = self ? undefined : names.get(to);
    if (sym) return new Raw(item ? `'\${${sym}.id}/${item.type}/${item.name}'` : `${sym}.id`);
    return new Raw(`resourceId(${[...(to.group === (e.isScope(r) ? r.name : r.group) ? [] : [to.group]), `${e.def(to.def).armType}${item ? `/${item.type}` : ''}`, to.name, ...(item ? [item.name] : [])].map(q).join(', ')})`);
  };
  return items.map((x) => {
    const d = e.def(x.def), body: Tree = { name: x.name, location: x.location, ...(Object.keys(x.tags).length ? { tags: { ...x.tags } } : {}), ...tree(e, x, link) };
    return `${d.armNote ? `// ${d.armNote}\n` : ''}resource ${names.get(x)} '${d.armType}@${d.apiVersion}' = ${show(body, '')}`;
  }).join('\n\n');
}
