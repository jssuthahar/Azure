/** Loads one resource JSON and its handlers only when a screen needs them. Adding a file is enough: nothing to register. */
import type { Handler } from '../engine';
import type { ChildDef, LabDef, ResourceDef } from '../schema';

const defFiles = import.meta.glob<{ default: unknown }>('/src/data/portal/resources/*.json');
const labFiles = import.meta.glob<{ default: unknown }>('/src/data/portal/labs/*.json');
const handlerFiles = import.meta.glob<Record<string, Handler>>('/src/lib/portal/handlers/*.ts');

/** The build already validated the file, so this only fills the optional lists the validator would add. */
function withDefaults(raw: any): ResourceDef {
  const child = (c: any): any => ({ createVerb: 'create', updateVerb: 'update', deleteVerb: 'delete', upsert: false, menu: 'Settings', ignoredFlags: [], fields: [], builtIn: [], ...c, children: (c.children ?? []).map(child), ...(c.cost ? { cost: { multiply: {}, ...c.cost } } : {}) });
  return { extension: false, cliJson: [], nameLabel: 'Name', takenNames: [], armFixed: {}, facts: [], tests: [], labs: [], search: [], help: [], lessons: [], roles: [], ignoredFlags: [], hooks: {}, supporting: false, cliConfirm: true, cliParts: [], cliDetails: {}, cliShort: {}, updateTags: true, ...raw,
    states: raw.states ? { ...raw.states, list: raw.states.list.map((s: any) => ({ tone: 'ok', ...s })) } : null,
    actions: (raw.actions ?? []).map((a: any) => ({ fields: [], ignoredFlags: [], ...a })), reports: (raw.reports ?? []).map((x: any) => ({ fields: [], grouped: false, ...x })), cost: { multiply: {}, ...raw.cost }, children: (raw.children ?? []).map(child) };
}
/** Loads a type and every type its fields point to, because creating one can create the others. */
export async function loadResource(id: string, defs: Map<string, ResourceDef>, handlers: Map<string, Handler>) {
  const seen = new Set<string>();
  for (let next = [id]; next.length;) {
    next.forEach((x) => seen.add(x));
    await Promise.all(next.map((x) => loadOne(x, defs, handlers)));
    const refs = next.flatMap((x) => { const out: string[] = []; JSON.stringify(defs.get(x), (k, v) => { if (k === 'ref' && typeof v === 'string') out.push(v); return v; }); return out; });
    next = [...new Set(refs)].filter((x) => !seen.has(x));
  }
}
/** From their exact places: a security rule also has an "access", and that one is Allow or Deny. */
function handlerNames(d: ResourceDef): string[] {
  const items = (l: ChildDef[]): string[] => l.flatMap((c) => [c.guard ?? '', c.access ?? '', c.after ?? '', ...items(c.children)]);
  return [...Object.values(d.hooks), ...[...d.actions, ...d.tests, ...d.reports].map((x) => x.handler), ...items(d.children)].filter(Boolean);
}
async function loadOne(id: string, defs: Map<string, ResourceDef>, handlers: Map<string, Handler>) {
  if (defs.has(id)) return;
  const get = defFiles[`/src/data/portal/resources/${id}.json`];
  if (!get) throw new Error(`No resource file for ${id}`);
  const def = withDefaults((await get()).default), names = handlerNames(def);
  for (const prefix of new Set(names.map((n) => n.split('.')[0]))) for (const [k, h] of Object.entries(await handlerFiles[`/src/lib/portal/handlers/${prefix}.ts`]())) handlers.set(`${prefix}.${k}`, h);
  defs.set(id, def);
}
export async function loadLab(id: string): Promise<LabDef | null> {
  const get = labFiles[`/src/data/portal/labs/${id}.json`];
  return get ? ({ startState: [], timeLimit: null, ...((await get()).default as object) } as unknown as LabDef) : null;
}
