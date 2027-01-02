/** Build-time registry: reads and validates every practice portal JSON file. Any mistake fails the build. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { resourceSchema, labSchema, soonSchema, type Soon, type ChildDef, type LabDef, type ManifestEntry, type ResourceDef } from './schema';

const ROOT = join(process.cwd(), 'src/data/portal');
const files = (dir: string) => readdirSync(join(ROOT, dir)).filter((f) => f.endsWith('.json')).sort();

export function readPortalData(): { resources: ResourceDef[]; labs: LabDef[]; soon: Soon[]; path: string[] } {
  const errors: string[] = [];
  const read = <T>(dir: string, schema: { safeParse: (v: unknown) => any }): T[] => files(dir).flatMap((f) => {
    const at = `src/data/portal/${dir}/${f}`;
    let raw: any;
    try { raw = JSON.parse(readFileSync(join(ROOT, dir, f), 'utf8')); } catch (e) { errors.push(`${at}: not valid JSON (${(e as Error).message})`); return []; }
    const r = schema.safeParse(raw);
    if (!r.success) { for (const i of r.error.issues) errors.push(`${at}: ${i.path.join('.') || '(file)'}: ${i.message}`); return []; }
    if (`${r.data.id}.json` !== f) errors.push(`${at}: id "${r.data.id}" must match the file name`);
    return [r.data];
  });
  const resources = read<ResourceDef>('resources', resourceSchema), labs = read<LabDef>('labs', labSchema);
  const ids = new Set(resources.map((r) => r.id)), labIds = new Set(labs.map((l) => l.id)), groups = new Map<string, string>();
  for (const r of resources) {
    for (const l of r.labs) if (!labIds.has(l)) errors.push(`${r.id}: lab "${l}" has no file`);
    const own = r.tabs.flatMap((t) => t.fields), walk = (l: ChildDef[]): ChildDef[] => l.flatMap((c) => [c, ...walk(c.children)]);
    for (const list of [own, ...walk(r.children).map((c) => c.fields), ...r.actions.map((a) => a.fields), ...r.tests.map((t) => t.fields)]) for (const f of list) {
      if (f.ref && !ids.has(f.ref)) errors.push(`${r.id}: ${f.id} points to unknown resource "${f.ref}"`);
      if (f.dependsOn && !list.some((x) => x.id === f.dependsOn!.field)) errors.push(`${r.id}: ${f.id} depends on unknown field "${f.dependsOn.field}"`);
      if (f.child) { const of = list.find((x) => x.id === f.child!.of); if (!resources.find((x) => x.id === of?.ref)?.children.some((c) => c.id === f.child!.id)) errors.push(`${r.id}: ${f.id} points to unknown item "${f.child.id}" of field "${f.child.of}"`); }
    }
    const kids = new Set(walk(r.children).map((c) => c.id));
    for (const f of [...own, ...walk(r.children).flatMap((c) => c.fields), ...[...r.actions, ...r.tests].flatMap((a) => a.fields)]) {
      const [kind, of] = (f.source ?? '').split(':');
      if ((kind === 'items' && !kids.has(of)) || (kind === 'prop' && !own.some((x) => x.id === of))) errors.push(`${r.id}: ${f.id} gets its options from unknown "${of}"`);
    }
    for (const c of walk(r.children)) { if (c.nameFrom && c.nameFrom !== 'people' && !ids.has(c.nameFrom)) errors.push(`${r.id}: ${c.id} takes names from unknown resource "${c.nameFrom}"`); if (c.pairs && !c.fields.some((f) => f.id === c.pairs!.field)) errors.push(`${r.id}: ${c.id} has no field "${c.pairs.field}"`); }
    for (const c of r.states?.changes ?? []) if (!r.actions.some((a) => a.id === c.action) || [c.to, ...c.from].some((s) => !r.states!.list.some((x) => x.id === s))) errors.push(`${r.id}: state change "${c.action}" names an unknown action or state`);
    for (const x of r.cliParts) for (const i of x.into) if (!own.some((f) => f.id === i)) errors.push(`${r.id}: ${x.flag} fills unknown field "${i}"`);
    for (const x of r.cliJson) for (const i of Object.values(x.into).flat()) if (!own.some((f) => f.id === i)) errors.push(`${r.id}: ${x.flag} fills unknown field "${i}"`);
    if (groups.has(r.cliGroup)) errors.push(`${r.id}: cliGroup "${r.cliGroup}" is already used by ${groups.get(r.cliGroup)}`);
    groups.set(r.cliGroup, r.id);
  }
  if (resources.filter((r) => r.nameScope === 'subscription').length !== 1) errors.push('exactly one resource must have nameScope "subscription" (the resource group)');
  for (const l of labs) for (const c of l.tasks.flatMap((t) => t.checks)) { const t = 'child' in c ? c.of : c.resource; if (!ids.has(t)) errors.push(`${l.id}: check uses unknown resource "${t}"`); }
  const planned = soonSchema.safeParse(JSON.parse(readFileSync(join(ROOT, 'coming-soon.json'), 'utf8'))), soon: Soon[] = planned.success ? planned.data : [];
  if (!planned.success) for (const i of planned.error.issues) errors.push(`coming-soon.json: ${i.path.join('.')}: ${i.message}`);
  for (const s of soon) {
    if (s.resource && !ids.has(s.resource)) errors.push(`coming-soon.json: ${s.name} names unknown resource "${s.resource}"`);
    if (!s.resource && resources.some((r) => [r.name, r.plural].some((n) => n.toLowerCase() === s.name.toLowerCase()))) errors.push(`coming-soon.json: ${s.name} is built, so set "resource" or remove it`);
    for (const l of s.labs) if (labs.some((x) => x.title.toLowerCase() === l.title.toLowerCase())) errors.push(`coming-soon.json: lab "${l.title}" is built, so remove it`);
  }
  // One learning order for every list of labs and for the Next lab button: simple services first.
  const path = JSON.parse(readFileSync(join(ROOT, 'lab-path.json'), 'utf8')) as string[], place = (l: LabDef) => path.findIndex((id) => resources.find((r) => r.id === id)?.labs.includes(l.id));
  for (const id of path) if (!ids.has(id)) errors.push(`lab-path.json: unknown resource "${id}"`);
  for (const l of labs) if (place(l) < 0) errors.push(`lab-path.json: no service in the list has the lab ${l.id}`);
  labs.sort((a, b) => place(a) - place(b));
  if (errors.length) throw new Error(`Practice portal data is not valid:\n  ${errors.join('\n  ')}`);
  return { resources, labs, soon, path };
}
export const NOTICE = 'Practice portal, for education only. Nothing is created in Azure. Not affiliated with Microsoft.';
const ORDER = ['guided', 'challenge', 'break-fix', 'exam'];
/** Easiest kind first, then the learning order from lab-path.json. With the resources, each card also says which service it belongs to. */
export const labCards = (labs: LabDef[], of: ResourceDef[] = []) => [...labs].sort((a, b) => ORDER.indexOf(a.mode) - ORDER.indexOf(b.mode)).map(({ id, title, mode, minutes, exams, objective }) => ({ id, title, mode, minutes, exams, objective, topic: [...of].sort((a, b) => Number(a.supporting) - Number(b.supporting)).find((r) => r.labs.includes(id))?.plural ?? '' }));
export const manifest = (r: ResourceDef[], path: string[] = []): ManifestEntry[] => r.map(({ id, name, plural, category, icon, summary, armType, nameScope, supporting, directory, search, tileName }) => ({ id, name, plural, category, icon, summary, armType, scope: nameScope === 'subscription', supporting, directory: !!directory, search, tileName, order: path.includes(id) ? path.indexOf(id) : path.length }));
