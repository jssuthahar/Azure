/**
 * Guided labs: when something changed but the open step is still open, say what is different.
 * It reads the same checks that tick the step, so no lab file needs extra text.
 */
import { allFields, eq, type Engine } from './engine';
import { passes } from './checks';
import type { ChildDef, FieldDef, LabDef } from './schema';
import type { ChildState, Props, ResourceState } from './store';

type Task = LabDef['tasks'][number];
const key = (r: ResourceState) => `${r.def}|${r.group}|${r.name}`.toLowerCase();
/** The resources as they are now, to compare with after the next change. */
export const snapshot = (e: Engine) => new Map(e.state.resources.map((r) => [key(r), JSON.stringify(r)]));

const say = (fields: FieldDef[], id: string, v: unknown) => {
  const f = fields.find((x) => x.id === id), o = f?.options?.find((x) => x.value === v);
  return o?.label ?? (v === true ? 'On' : v === false ? 'Off' : v === undefined || v === '' ? 'empty' : String(v));
};
const props = (fields: FieldDef[], want: Props | undefined, have: Props, name: string) => {
  for (const [k, v] of Object.entries(want ?? {})) if (have[k] !== v) {
    const label = fields.find((f) => f.id === k)?.label;
    return label ? `On ${name}, ${label} is ${say(fields, k, have[k])}. This step needs ${say(fields, k, v)}.` : '';
  }
  return '';
};

/** One sentence about what is still different, or '' when there is nothing useful to say. */
export function missing(e: Engine, t: Task, before: Map<string, string>): string {
  const touched = e.state.resources.filter((r) => before.get(key(r)) !== JSON.stringify(r));
  const isNew = (r: ResourceState) => !before.has(key(r));
  for (const c of t.checks) {
    if (passes(e, c) || 'test' in c || ('absent' in c && c.absent)) continue;
    if ('child' in c) {
      for (const r of touched.filter((x) => x.def === c.of && eq(x.group, c.in))) {
        const up = c.child.slice(0, -1), want = c.child.at(-1)!, d = e.def(r.def);
        const list = up.length ? e.child(r, up)?.children : r.children; if (!list) continue;
        const hit = list.find((x) => eq(x.name, want));
        if (hit) { const out = props(e.childDef(d, hit.def).fields, c.props, hit.props, hit.name); if (out) return out; continue; }
        const old = before.get(key(r)), was: ChildState[] = old ? up.reduce<ChildState[]>((l, n) => l.find((x) => eq(x.name, n))?.children ?? [], (JSON.parse(old) as ResourceState).children) : [];
        const extra = list.find((x) => !was.some((y) => y.def === x.def && eq(y.name, x.name))); if (!extra) continue;
        const kind: ChildDef = e.childDef(d, extra.def);
        return `You added ${extra.name} (${kind.name.toLowerCase()}). This step needs ${want}.`;
      }
      continue;
    }
    const same = touched.filter((r) => r.def === c.resource), r = same.find((x) => !c.name || eq(x.name, c.name)) ?? same.find(isNew);
    if (!r) continue;
    const d = e.def(r.def);
    if (c.name && !eq(r.name, c.name)) return `You created ${r.name}. This step needs the name ${c.name}.`;
    if (c.group && !eq(r.group, c.group)) return `${r.name} is in ${r.group}. This step needs it in ${c.group}.`;
    const p = props(allFields(d), c.props, r.props, r.name); if (p) return p;
    for (const [k, v] of Object.entries(c.tags ?? {})) if (r.tags[k] !== v) return `${r.name} still needs the tag ${k} = ${v}.`;
    const state = (id: string | null) => d.states?.list.find((s) => s.id === id)?.label ?? id;
    if (c.state && r.state !== c.state) return `${r.name} is "${state(r.state)}". This step needs "${state(c.state)}".`;
  }
  return '';
}

/** The name this step asks for, when it is written in the step and nothing has it yet. */
export function nameToCopy(e: Engine, t: Task): string {
  for (const c of t.checks) {
    const n = 'child' in c ? c.child.at(-1)! : 'test' in c ? '' : c.name ?? '';
    if (!n || !t.text.includes(`**${n}**`) || passes(e, c)) continue;
    if ('child' in c ? e.list(c.of).some((r) => eq(r.group, c.in) && e.child(r, c.child)) : 'resource' in c && e.list(c.resource).some((r) => eq(r.name, n))) continue;
    return n;
  }
  return '';
}
