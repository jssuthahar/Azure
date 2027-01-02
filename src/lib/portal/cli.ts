/**
 * Practice Cloud Shell. Every `az` command is built from the resource JSON (cliGroup,
 * fields, children, actions), so a new resource file brings its commands with it.
 * Anything the simulator can't do says so. It never pretends to succeed.
 */
import { ALIAS, parse, one, has, table, type Parsed } from '../sim/admin/kit';
import { Engine, PortalError, REGIONS, SUBSCRIPTION, ME, allFields, eq, regionName, visible, type Result } from './engine';
import { armJson } from './bicep';
import { query } from './query';
import type { ChildDef, FieldDef, ResourceDef } from './schema';
import type { ChildState, Props, ResourceState } from './store';

export interface ShellResult { /** A remark by the simulator, kept apart from the command's own output. */ note?: string; out?: string; error?: string; clear?: boolean; confirm?: { question: string; then: () => ShellResult } }
type Row = Record<string, unknown>;
interface Cmd { simplified?: string; /** Where this service differs from SHORT. "" means the real command has no short form. */ short?: Record<string, string>; /** Required switches that may stand alone, without "true". */ bare?: string[]; help: string; required: string[]; optional: string[]; ignored?: string[]; example: string; run: (p: Parsed) => ShellResult }

/** The short form of a flag. Which long flag -d stands for depends on the command: see `shorts`. */
const SHORT: Record<string, string> = { '--account-name': '-a', '--database-name': '-d', '--server': '-s', '--partition-key-path': '-p', '--resource-group': '-g', '--name': '-n', '--location': '-l', '--output': '-o', '--yes': '-y', '--container-name': '-c', '--file': '-f', '--lock-type': '-t', '--plan': '-p', '--slot': '-s', '--show-details': '-d' };
const COMMON = ['--output', '--query', '--help'];
const label = (f: string, c?: Cmd) => { const s = c?.short?.[f] ?? SHORT[f]; return s ? `${f}/${s}` : f; };
const NOPE = "isn't supported in this simulator.";

/** Like a shell: A="b c" is one word and the quotes go away. */
const tokenize = (line: string) => [...line.matchAll(/(?:"[^"]*"|'[^']*'|[^\s"']+|["'])+/g)].map((m) => m[0].replace(/"([^"]*)"|'([^']*)'/g, (_, a, b) => a ?? b));
const show = (p: Parsed, value: unknown, rows: Row[]): ShellResult => {
  const f = (one(p, '--output') ?? 'json').toLowerCase();
  // With --query, every format shows the answer to the query, as the real az does.
  if (has(p, '--query')) {
    value = query(value, one(p, '--query') ?? ''); if (value === null && f !== 'none') return { out: f === 'json' ? '' : '' };
    const list = Array.isArray(value) ? value : [value], text = (x: unknown) => (x === null || x === undefined ? '' : typeof x === 'object' ? JSON.stringify(x) : String(x)), cap = (s: string) => s[0].toUpperCase() + s.slice(1);
    if (f === 'tsv') return { out: list.map((x) => (x && typeof x === 'object' ? Object.values(x).map(text).join('\t') : text(x))).join('\n') };
    rows = list.map((x) => (x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([, v]) => v === null || typeof v !== 'object').map(([k, v]) => [Array.isArray(x) ? `Column${Number(k) + 1}` : cap(k), text(v)])) : { Result: text(x) }));
  }
  if (f === 'table') return { out: rows.length ? table(rows, Object.keys(rows[0])) : '' };
  if (f === 'tsv') return { out: rows.map((r) => Object.values(r).join('\t')).join('\n') };
  if (f === 'none') return { out: '' };
  if (f !== 'json') throw new PortalError(`Output format '${f}' ${NOPE} Use json, table, tsv or none.`);
  return { out: JSON.stringify(value, null, 2) };
};
const coerce = (f: FieldDef, raw: string): string | number | boolean => {
  if (f.type === 'toggle') { if (/^(true|false)$/i.test(raw)) return /^true$/i.test(raw); throw new PortalError(`argument ${f.cli}: '${raw}' is not valid. Allowed values: false, true.`); }
  if (f.type === 'number') return Number(raw);
  // A name, a full resource ID, or "" for none.
  if (f.type === 'reference') return /^(null|none)$/i.test(raw) ? '' : raw.startsWith('/subscriptions/') ? raw.split('/').pop()! : raw;
  const pick = (v: string) => f.options?.find((x) => eq(x.value, v) || (f.many && eq(x.label, v)));
  if (f.many) { const all = (/,/.test(raw) ? raw.split(',') : pick(raw) ? [raw] : raw.split(/\s+/)).map((x) => x.trim()).filter(Boolean), no = all.find((x) => !pick(x)); if (no) throw new PortalError(`argument ${f.cli}: '${no}' is not offered here. Allowed values: ${f.options!.map((x) => x.value).join(', ')}.`); return f.options!.filter((x) => all.some((y) => pick(y) === x)).map((x) => x.value).join(','); }
  // A built-in choice can have a full ID too.
  const o = pick(raw.startsWith('/providers/') ? raw.split('/').pop()! : raw);
  if (f.options && !o && f.cliHint) throw new PortalError(`argument ${f.cli}: '${raw}' was not found. ${f.cliHint}`);
  if (f.options && !o) throw new PortalError(`argument ${f.cli}: '${raw}' is not offered here. Allowed values: ${f.options.map((x) => x.value).join(', ')}.`);
  return o?.value ?? raw;
};
const propsFrom = (fields: FieldDef[], p: Parsed): Props => Object.fromEntries(fields.filter((f) => f.cli && has(p, f.cli)).map((f) => [f.id, coerce(f, one(p, f.cli!) ?? (f.type === 'toggle' ? 'true' : ''))]));
const flags = (fields: FieldDef[]) => fields.filter((f) => f.cli).map((f) => f.cli!);
/** While creating: what was typed, plus the values the real command picks when a setting is left out. */
const creating = (fields: FieldDef[], p: Parsed): Props => ({ ...Object.fromEntries(fields.filter((f) => f.cliDefault !== undefined).map((f) => [f.id, f.cliDefault!])), ...propsFrom(fields, p) });
const must = (f: FieldDef) => f.cliRequired || (f.required && f.default === undefined && f.cliDefault === undefined);
const sample = (fields: FieldDef[]) => fields.filter((f) => f.cli && must(f)).map((f) => f.type === 'toggle' ? ` ${f.cli}` : ` ${f.cli} ${f.source === 'people' ? ME : f.options?.[0].value ?? f.validation?.min ?? 'my-name'}`).join('');
/** A flag with a value that fits it, for the example of an update command. */
const change = (f?: FieldDef) => (f ? ` ${f.cli} ${f.type === 'toggle' ? 'true' : f.options?.at(-1)?.value ?? f.validation?.min ?? 'my-name'}` : '');
const camel = (s: string) => s.replace(/\W+(\w)/g, (_, c) => c.toUpperCase()).replace(/^\w/, (c) => c.toLowerCase());
const tagsFrom = (p: Parsed) => Object.fromEntries((p.flags['--tags'] ?? []).map((t) => { const i = t.indexOf('='); return i < 0 ? [t, ''] : [t.slice(0, i), t.slice(i + 1)]; }));

export class Shell {
  private cmds = new Map<string, Cmd>();
  constructor(private e: Engine) {
    for (const d of e.defs.values()) { const had = new Set(this.cmds.keys()); this.addResource(d); for (const [k, c] of this.cmds) if (!had.has(k)) c.short = d.cliShort; }
    this.addShared();
  }
  private known(c: Cmd) { return [...c.required, ...c.optional, ...(c.ignored ?? []), ...COMMON]; }
  /** What each short option means for ONE command, built from the flags that command has. */
  private shorts(c: Cmd) {
    const m: Record<string, string> = Object.fromEntries(Object.keys(ALIAS).map((k) => [k, k])); m['-h'] = '--help';
    for (const f of this.known(c)) { const x = c.short?.[f] ?? SHORT[f]; if (x && (m[x] ?? x) === x) m[x] = f; }
    return m;
  }

  /* ---------- JSON shapes ---------- */
  /** With --show-details: the extra values, under the names the real command gives them. */
  private details(r: ResourceState): Row { const l = this.e.factsOf(r), m = this.e.def(r.def).cliDetails; return Object.fromEntries(Object.entries(m).map(([k, label]) => { const v = l.find((f) => f.label === label)?.value ?? ''; return [k, v === 'None' ? '' : v]; })); }
  private json(r: ResourceState, details = false) {
    const d = this.e.def(r.def), who = this.e.personOf(r);
    if (who) return { id: this.e.principalId(who), ...Object.fromEntries(allFields(d).filter((f) => !f.createOnly).map((f) => [f.id, r.props[f.id]])), ...(d.directory === 'user' ? { userPrincipalName: r.name } : { displayName: r.name }) };
    const out: Row = { id: this.e.armId(r), name: r.name, type: d.armType, location: r.location };
    if (!this.e.isScope(r)) out.resourceGroup = r.group;
    Object.assign(out, armJson(this.e, r));
    for (const f of this.e.factsOf(r)) out[camel(f.label)] = f.value;
    if (r.state) out.powerState = this.power(r);
    return { ...out, ...(details ? this.details(r) : {}), tags: r.tags, provisioningState: 'Succeeded' };
  }
  private power(r: ResourceState) { const s = this.e.def(r.def).states!.list.find((x) => x.id === r.state)!; return s.cli ?? s.label; }
  private row(r: ResourceState, details = false): Row { const who = this.e.personOf(r); return who ? { Name: r.name, ObjectId: this.e.principalId(who) } : { Name: r.name, ...(this.e.isScope(r) ? {} : { ResourceGroup: r.group }), Location: r.location, Status: 'Succeeded', ...(r.state ? { PowerState: this.power(r) } : {}), ...(details ? Object.fromEntries(Object.entries(this.details(r)).map(([k, v]) => [k[0].toUpperCase() + k.slice(1), v])) : {}) }; }
  /** A list never shows secret values. */
  private childItem(r: ResourceState, c: ChildState, d: ChildDef) { return this.childJson(r, { ...c, props: Object.fromEntries(Object.entries(c.props).filter(([k]) => !d.fields.some((f) => f.id === k && f.secret))) }, d); }
  private childJson(r: ResourceState, c: ChildState, d: ChildDef) { const list = d.arm && (armJson(this.e, r)[d.arm.split('.').pop()!] as Row[] | undefined); return (list && list.find((x) => x.name === c.name)) ?? { name: c.name, properties: c.props }; }
  private childRow(c: ChildState, d: ChildDef): Row { return { Name: c.name, ...Object.fromEntries(d.fields.filter((f) => f.column !== false && !f.secret).map((f) => [f.id[0].toUpperCase() + f.id.slice(1), c.props[f.id]])) }; }

  /* ---------- commands from JSON ---------- */
  private ask(p: Parsed, then: () => string): ShellResult {
    const run = () => ({ out: then() });
    return has(p, '--yes') ? run() : { confirm: { question: 'Are you sure you want to perform this operation? (y/n): ', then: run } };
  }
  private addResource(d: ResourceDef) {
    const e = this.e, g = d.cliGroup, scope = d.nameScope === 'subscription', all = allFields(d).filter((x) => !x.system), low = d.name.toLowerCase(), loose = scope || !!d.directory;
    const f = all.filter((x) => x.cliOn !== 'update'), fu = all.filter((x) => x.cliOn !== 'create').map((x) => (x.cliUpdate ? { ...x, cli: x.cliUpdate } : x));
    const where = loose ? [] : ['--resource-group'], makes = d.cliNames?.create ?? '--name', uses = d.cliNames?.use ?? '--name', noPlace = d.locationFlag === 'none', place = noPlace ? '--location' : d.locationFlag ?? '--location', own = !noPlace && !!d.locationFlag, fixed = d.globalLocation || d.directory || noPlace;
    const called = (p: Parsed) => { const n = one(p, uses)!; return d.directory ? e.list(d.id).find((r) => e.principalId(e.personOf(r)) === n.toLowerCase())?.name ?? n : n; };
    const get = (p: Parsed) => e.need(d.id, called(p), loose ? undefined : one(p, '--resource-group'));
    const name = d.nameExample ?? 'my-name', rgx = loose ? '' : ' -g rg-practice', eg = `${SHORT[uses] ?? uses} ${name}${rgx}`, egNew = `${SHORT[makes] ?? makes} ${name}${rgx}`, tagged = d.directory || d.extension ? [] : ['--tags'];
    const need = [...where, uses], put = (verb: NonNullable<ResourceDef['cliVerbs']>[number], cmd: Cmd) => { if (!d.cliVerbs || d.cliVerbs.includes(verb)) this.cmds.set(`${g} ${verb}`, cmd); };
    const more = Object.keys(d.cliDetails).length ? ['--show-details'] : [];
    /** Flags that fill several fields at once. */
    const parts = (p: Parsed): Props => Object.fromEntries(d.cliParts.filter((x) => has(p, x.flag)).flatMap((x) => {
      const m = new RegExp(x.pattern, 'i').exec(one(p, x.flag) ?? ''); if (!m) throw new PortalError(`argument ${x.flag}: ${x.error}`);
      return x.into.map((id, i) => [id, coerce({ ...all.find((y) => y.id === id)!, cli: x.flag }, m[i + 1])]);
    }));
    /** Flags that take JSON. `now` says which fields are in use. */
    const fromJson = (p: Parsed, now: Props): Props => Object.fromEntries(d.cliJson.filter((x) => has(p, x.flag)).flatMap((x) => {
      const raw = one(p, x.flag) ?? '', bad = (why: string) => new PortalError(`argument ${x.flag}: ${why}`), eg = Object.keys(x.into)[0];
      let v: unknown; try { v = JSON.parse(raw); } catch { try { v = JSON.parse(raw.replace(/'/g, '"')); } catch { throw bad(`this isn't valid JSON. Put it in single quotes: ${x.flag} '{"${eg}":{"value":…}}'`); } }
      if (!v || typeof v !== 'object' || Array.isArray(v)) throw bad(`use an object, such as '{"${eg}":{"value":…}}'.`);
      return Object.entries(v).map(([k, o]) => {
        const f = (Object.hasOwn(x.into, k) ? x.into[k] : []).map((id) => all.find((y) => y.id === id)!).find((y) => visible(y, now)), use = Object.entries(x.into).filter(([, ids]) => ids.some((id) => visible(all.find((y) => y.id === id)!, now))).map(([n]) => n);
        if (!f) throw bad(`'${k}' is not a parameter here. Use ${use.join(', ')}.`);
        const val = o && typeof o === 'object' ? (o as Row).value : undefined; if (val === undefined || (val && typeof val === 'object' && !Array.isArray(val))) throw bad(`give '${k}' a value: {"${k}":{"value":…}}.`);
        if (f.many !== Array.isArray(val) && (f.many || Array.isArray(val))) throw bad(f.many ? `'${k}' needs a list, such as ["${f.options![0].value}"].` : `'${k}' takes one value, not a list.`);
        return [f.id, coerce({ ...f, cli: `${x.flag} ${k}` }, Array.isArray(val) ? val.join(',') : String(val))];
      });
    }));
    const jsonFlags = d.cliJson.map((x) => x.flag);
    put('create', {
      bare: f.filter((x) => x.cli && x.type === 'toggle').map((x) => x.cli!), help: `Create a ${low}.`, required: [...where, makes, ...(scope || own ? [place] : []), ...flags(f.filter(must)), ...d.cliParts.filter((x) => x.required).map((x) => x.flag)],
      optional: [...(scope || own || fixed ? [] : [place]), ...flags(f.filter((x) => !must(x))), ...d.cliParts.filter((x) => !x.required).map((x) => x.flag), ...jsonFlags, ...tagged], ignored: d.ignoredFlags, example: `az ${g} create ${egNew}${scope ? ' -l centralindia' : own ? ` ${place} centralindia` : ''}${sample(f)}${d.cliParts.filter((x) => x.required).map((x) => ` ${x.flag} ${x.example}`).join('')}`,
      run: (p) => {
        const rg = one(p, '--resource-group'), group = loose ? undefined : e.needGroup(rg!);
        const location = (one(p, place) ?? group?.location ?? '').toLowerCase().replace(/\s/g, '');
        const r = e.create({ def: d.id, name: one(p, makes)!, group: group?.name, location, props: { ...creating(f, p), ...parts(p), ...fromJson(p, creating(f, p)) }, tags: tagsFrom(p) }, 'cli');
        const shown = show(p, this.json(r), [this.row(r)]), notes = f.filter((x) => x.cliNote && x.cli && !has(p, x.cli)).map((x) => `Simulator note: ${x.cliNote}`);
        return notes.length ? { ...shown, note: notes.join('\n') } : shown;
      },
    });
    put('list', { help: `List ${d.plural.toLowerCase()}.`, required: [], optional: [...where, ...more], bare: more, example: `az ${g} list -o table`, run: (p) => {
      const rg = one(p, '--resource-group'); if (rg && !scope) e.needGroup(rg);
      const l = e.list(d.id).filter((r) => !rg || eq(r.group, rg)); return show(p, l.map((r) => this.json(r, has(p, '--show-details'))), l.map((r) => this.row(r, has(p, '--show-details'))));
    } });
    put('show', { help: `Show one ${low}.`, required: need, optional: more, bare: more, example: `az ${g} show ${eg}`, run: (p) => { const r = get(p), all = has(p, '--show-details'); return show(p, this.json(r, all), [this.row(r, all)]); } });
    put('update', { help: `Change a ${low}.`, required: need, optional: [...flags(fu.filter((x) => x.editable !== false && (!x.createOnly || x.cliOn === 'update'))), ...jsonFlags, ...(d.updateTags ? tagged : [])], example: `az ${g} update ${eg}${d.directory || d.extension || !d.updateTags ? '' : ' --tags env=dev'}`, run: (p) => {
      const r = get(p), set = propsFrom(fu, p), patch = { ...set, ...fromJson(p, { ...r.props, ...set }) }, tags = has(p, '--tags');
      if (!Object.keys(patch).length && !tags) throw new PortalError(`Nothing to update. Add a setting to change. See az ${g} update --help`);
      if (Object.keys(patch).length) e.update(r, patch, 'cli');
      if (tags) e.setTags(r, tagsFrom(p), 'cli');
      return show(p, this.json(r), [this.row(r)]);
    } });
    put('delete', { help: scope ? `Delete a ${low} and everything in it.` : `Delete a ${low}.`, required: need, optional: d.cliConfirm ? ['--yes'] : [], example: `az ${g} delete ${eg}${d.cliConfirm ? ' --yes' : ''}`, run: (p) => { const r = get(p), go = () => e.remove(r, 'cli')?.text ?? ''; return d.cliConfirm ? this.ask(p, go) : { out: go() }; } });
    for (const a of d.actions) if (a.cli) {
      const nm = d.parentFlag ?? '--name', self = a.resourceFlag ?? '--name', global = d.nameScope === 'global', own = a.fields.filter(must);
      this.cmds.set(`${g} ${a.cli}`, { simplified: a.simplified, help: a.help, required: [...(global ? [] : where), self, ...flags(own)], optional: [...(global ? where : []), ...flags(a.fields.filter((x) => !own.includes(x)))], ignored: [...(nm !== '--name' ? [nm] : []), ...a.ignoredFlags], example: `az ${g} ${a.cli} ${eg.replace('-n ', self === '--name' ? '-n ' : `${self} `)}${sample(a.fields)}`, run: (p) => {
        const r = self === uses ? get(p) : e.need(d.id, one(p, self)!, one(p, '--resource-group')), out = e.runAction(r, a, propsFrom(a.fields, p), 'cli');
        return show(p, out.rows ?? { name: r.name, result: out.text }, out.rows ?? [{ Name: r.name, Result: out.text }]);
      } });
    }
    for (const c of d.children) this.addChild(d, c, []);
    for (const x of d.reports) this.cmds.set(x.cli, { help: x.help, simplified: x.simplified, required: flags(x.fields.filter(must)), optional: [...(x.grouped ? ['--resource-group'] : []), ...flags(x.fields.filter((y) => !must(y)))], example: `az ${x.cli}${x.grouped ? ' -g rg-practice' : ''}${sample(x.fields)}`, run: (p) => {
      const rg = one(p, '--resource-group'), out = e.handler(x.handler)({ engine: e, res: (rg ? e.needGroup(rg) : undefined) as never, params: propsFrom(x.fields, p) }) as Result;
      if (!out.ok) throw new PortalError(out.text, out.code);
      const rows = out.rows ?? []; return out.rows ? show(p, rows, rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k[0].toUpperCase() + k.slice(1), v])))) : { out: '', note: out.text };
    } });
  }
  private addChild(d: ResourceDef, c: ChildDef, above: ChildDef[]) {
    const e = this.e, g = c.cliGroup, low = c.name.toLowerCase(), resFlag = c.resourceFlag ?? d.parentFlag ?? '--name', self = c.nameFlag ?? '--name';
    // Only a name that is unique in all of Azure works without its resource group.
    const grouped = c.grouped ?? d.nameScope !== 'global', parents = [...(grouped ? ['--resource-group'] : []), resFlag, ...above.map((a) => a.parentFlag!)], ignored = c.ignoredFlags;
    const res = (p: Parsed) => e.need(d.id, one(p, resFlag)!, grouped ? one(p, '--resource-group') : undefined);
    const path = (p: Parsed) => above.map((a) => one(p, a.parentFlag!)!);
    const eg = [...(grouped ? ['-g rg-practice'] : []), `${resFlag} ${d.nameExample}`, ...above.map((a) => `${(d.cliShort[a.parentFlag!] ?? SHORT[a.parentFlag!]) || a.parentFlag} ${a.nameExample}`)].join(' ');
    if (c.pairs) return this.addPairs(c, g, parents, res, eg);
    // A person is added by object ID, as the real command wants it. A name works here too.
    const call = (p: Parsed) => { const n = one(p, self)!; return c.nameFrom === 'people' ? e.people().find((x) => eq(x, n) || e.principalId(x) === n.toLowerCase()) ?? n : n; };
    const named = [...parents, self], me = `${SHORT[self] ?? self} ${c.nameExample}`, on = (k: 'create' | 'update') => c.fields.filter((f) => !f.system && (!f.cliOn || f.cliOn === k));
    const add = (verb: NonNullable<ChildDef['cliOnly']>[number], name: string, cmd: Cmd) => { if (!c.cliOnly || c.cliOnly.includes(verb)) this.cmds.set(`${g} ${name}`, cmd); };
    add('create', c.createVerb, { help: `${c.createLabel ?? 'Create'} a ${low}.`, required: [...named, ...flags(on('create').filter(must))], optional: flags(on('create').filter((x) => !must(x))), ignored, example: `az ${g} ${c.createVerb} ${eg} ${me}${sample(on('create'))}${ignored.includes('--file') ? ` -f ${c.nameExample}` : ''}`,
      run: (p) => { const r = res(p), x = e.addChild(r, c.id, path(p), call(p), creating(on('create'), p), 'cli'); return show(p, this.childJson(r, x, c), [this.childRow(x, c)]); } });
    add('list', 'list', { help: `List ${c.plural.toLowerCase()}.`, required: parents, optional: c.builtIn.length ? ['--include-default'] : [], ignored, example: `az ${g} list ${eg} -o table`, run: (p) => {
      const r = res(p); e.assertAccess(r, c, 'list'); const up = path(p), l = e.itemsOf(r, c, up, has(p, '--include-default')); return show(p, l.map((x) => this.childItem(r, x, c)), l.map((x) => this.childRow(x, c)));
    } });
    add('show', 'show', { help: `Show one ${low}.`, required: named, optional: [], ignored, example: `az ${g} show ${eg} ${me}`, run: (p) => { const r = res(p); e.assertAccess(r, c, 'read'); const x = e.needChild(r, [...path(p), call(p)]); return show(p, this.childJson(r, x, c), [this.childRow(x, c)]); } });
    const ch = flags(on('update')), one1 = ch.length === 1;
    add('update', c.updateVerb, { help: `Change a ${low}.`, required: [...named, ...(one1 ? ch : [])], optional: one1 ? [] : ch, ignored, example: `az ${g} ${c.updateVerb} ${eg} ${me}${change(on('update').find((x) => x.cli && x.editable !== false))}`,
      run: (p) => { const r = res(p), x = e.updateChild(r, [...path(p), call(p)], propsFrom(on('update'), p), 'cli'); return show(p, this.childJson(r, x, c), [this.childRow(x, c)]); } });
    add('delete', c.deleteVerb, { help: `Delete a ${low}.`, required: named, optional: [], ignored: [...ignored, '--yes'], example: `az ${g} ${c.deleteVerb} ${eg} ${me}`, run: (p) => { e.removeChild(res(p), [...path(p), call(p)], 'cli'); return show(p, { deleted: true }, [{ Deleted: true }]); } });
    for (const k of c.children) this.addChild(d, k, [...above, c]);
  }
  /** Items written as NAME=VALUE, such as app settings. */
  private addPairs(c: ChildDef, g: string, parents: string[], res: (p: Parsed) => ResourceState, eg: string) {
    const e = this.e, { set, remove, field } = c.pairs!, many = c.plural.toLowerCase(), ignored = c.ignoredFlags;
    const all = (p: Parsed, r: ResourceState) => { const l = e.itemsOf(r, c); return show(p, l.map((x) => ({ name: x.name, value: x.props[field] })), l.map((x) => ({ Name: x.name, Value: x.props[field] }))); };
    this.cmds.set(`${g} set`, { help: `Set ${many}.`, required: [...parents, set], optional: [], ignored, example: `az ${g} set ${eg} ${set} ${c.nameExample}=value`, run: (p) => {
      const r = res(p), items = p.flags[set].map((t) => { const i = t.indexOf('='); if (i < 1) throw new PortalError(`'${t}' ${NOPE} Write each one as NAME=VALUE.`); return [t.slice(0, i), t.slice(i + 1)] as const; });
      // Check every name first, so a typing mistake never leaves half of them set.
      for (const [n] of items) if (!new RegExp(c.nameRule).test(n)) throw new PortalError(c.nameError.text, c.nameError.code);
      for (const [n, v] of items) e.addChild(r, c.id, [], n, { [field]: v }, 'cli');
      return all(p, r);
    } });
    this.cmds.set(`${g} list`, { help: `List ${many}.`, required: parents, optional: [], ignored, example: `az ${g} list ${eg} -o table`, run: (p) => all(p, res(p)) });
    this.cmds.set(`${g} delete`, { help: `Delete ${many}.`, required: [...parents, remove], optional: [], ignored, example: `az ${g} delete ${eg} ${remove} ${c.nameExample}`, run: (p) => {
      const r = res(p); for (const n of p.flags[remove]) e.needChild(r, [n]); for (const n of p.flags[remove]) e.removeChild(r, [n], 'cli'); return all(p, r);
    } });
  }
  /* ---------- commands every subscription has ---------- */
  private addShared() {
    const e = this.e;
    this.cmds.set('resource list', { help: 'List every resource.', required: [], optional: ['--resource-group'], example: 'az resource list -o table', run: (p) => {
      const rg = one(p, '--resource-group'); if (rg) e.needGroup(rg);
      const l = rg ? e.inGroup(rg) : e.list(); return show(p, l.map((r) => this.json(r)), l.map((r) => ({ Name: r.name, ResourceGroup: r.group, Location: r.location, Type: e.def(r.def).armType })));
    } });
    this.cmds.set('account show', { help: 'Show the practice subscription.', required: [], optional: [], example: 'az account show', run: (p) => show(p, { ...SUBSCRIPTION, isDefault: true, state: 'Enabled', user: { name: ME, type: 'user' } }, [{ Name: SUBSCRIPTION.name, SubscriptionId: SUBSCRIPTION.id, State: 'Enabled' }]) });
    this.cmds.set('account list-locations', { help: 'List the regions you can use here.', required: [], optional: [], example: 'az account list-locations -o table', run: (p) => { const l = Object.entries(REGIONS); return show(p, l.map(([name, displayName]) => ({ name, displayName })), l.map(([n, d]) => ({ DisplayName: d, Name: n }))); } });
    const target = (p: Parsed) => {
      const rg = one(p, '--resource-group')!, name = one(p, '--resource'), type = one(p, '--resource-type');
      if (!name) return e.needGroup(rg);
      e.needGroup(rg);
      const hit = e.inGroup(rg).filter((r) => eq(r.name, name) && (!type || eq(e.def(r.def).armType, type)));
      if (!hit.length) throw new PortalError(`The Resource '${name}' under resource group '${rg}' was not found.`, 'ResourceNotFound');
      return hit[0];
    };
    /** --scope takes a full resource ID, and --assignee a name or an object ID. */
    const scoped = (p: Parsed) => { const s = one(p, '--scope')!.replace(/\/$/, ''), hit = e.state.resources.find((r) => eq(e.armId(r), s)); if (!hit) throw new PortalError(`The scope '${s}' was not found. Copy the "id" that az … show prints.`); return hit; };
    const who = (p: Parsed) => { const a = one(p, '--assignee')!, hit = e.principals().find((x) => eq(x, a) || e.principalId(x) === a.toLowerCase()); if (!hit) throw new PortalError(`Cannot find user or service principal in graph database for '${a}'.`); return hit; };
    const role = (r: ResourceState, p: Parsed) => { const a = one(p, '--role')!, hit = e.rolesFor(r).find((x) => eq(x, a)); if (!hit) throw new PortalError(`Role '${a}' isn't offered on this scope here. Use ${e.rolesFor(r).join(', ')}.`); return hit; };
    const grant = (r: ResourceState, x: { principal: string; role: string }) => ({ principalId: e.principalId(x.principal), principalName: x.principal, roleDefinitionName: x.role, scope: e.armId(r) });
    const rows = (l: ReturnType<typeof grant>[]) => l.map((x) => ({ Principal: x.principalName, Role: x.roleDefinitionName, Scope: x.scope.split('/').pop() }));
    const askRole = ['--assignee', '--role', '--scope'], egRole = `--assignee ${ME} --role Reader --scope ${`/subscriptions/${SUBSCRIPTION.id}/resourceGroups/rg-practice`}`;
    this.cmds.set('role assignment create', { help: 'Give a person or an app a role.', required: askRole, optional: [], ignored: [], example: `az role assignment create ${egRole}`, run: (p) => { const r = scoped(p), x = { principal: who(p), role: role(r, p) }; e.addRole(r, x.principal, x.role, 'cli'); const g = grant(r, x); return show(p, g, rows([g])); } });
    this.cmds.set('role assignment list', { help: 'List the roles set on one scope.', required: ['--scope'], optional: ['--assignee'], example: `az role assignment list --scope /subscriptions/${SUBSCRIPTION.id}/resourceGroups/rg-practice -o table`, run: (p) => { const r = scoped(p), a = has(p, '--assignee') ? who(p) : '', l = r.roles.filter((x) => !a || x.principal === a).map((x) => grant(r, x)); return show(p, l, rows(l)); } });
    this.cmds.set('role assignment delete', { help: 'Take a role away.', required: askRole, optional: ['--yes'], example: `az role assignment delete ${egRole}`, run: (p) => {
      const r = scoped(p), a = who(p), n = role(r, p); if (!r.roles.some((x) => x.principal === a && x.role === n)) throw new PortalError('No matched assignments were found to delete.');
      e.removeRole(r, a, n, 'cli'); return { out: '' };
    } });
    const at = ['--resource', '--resource-type'];
    const lock = (l: { name: string; level: string; from?: string }) => ({ name: l.name, level: l.level, ...(l.from ? { scope: l.from } : {}) });
    this.cmds.set('lock create', { help: 'Lock a resource group or a resource.', required: ['--name', '--lock-type', '--resource-group'], optional: at, example: 'az lock create -n keep -t CanNotDelete -g rg-practice', run: (p) => {
      const t = ['CanNotDelete', 'ReadOnly'].find((x) => eq(x, one(p, '--lock-type')));
      if (!t) throw new PortalError('argument --lock-type/-t: allowed values: CanNotDelete, ReadOnly.');
      const l = { name: one(p, '--name')!, level: t as 'ReadOnly' }; e.addLock(target(p), l, 'cli'); return show(p, lock(l), [lock(l)]);
    } });
    this.cmds.set('lock list', { help: 'List locks, including inherited ones.', required: ['--resource-group'], optional: at, example: 'az lock list -g rg-practice -o table', run: (p) => { const l = e.locksOn(target(p)); return show(p, l.map(lock), l.map((x) => ({ Name: x.name, Level: x.level, Scope: x.from }))); } });
    this.cmds.set('lock delete', { help: 'Remove a lock.', required: ['--name', '--resource-group'], optional: at, example: 'az lock delete -n keep -g rg-practice', run: (p) => { e.removeLock(target(p), one(p, '--name')!, 'cli'); return { out: '' }; } });
  }

  /* ---------- help ---------- */
  help(path: string): string | null {
    const c = this.cmds.get(path);
    if (c) return [`Command\n    az ${path} : ${c.help}`, '\nArguments', ...c.required.map((f) => `    ${label(f, c).padEnd(34)}[Required]`), ...[...c.optional, ...(c.ignored ?? []), ...COMMON].map((f) => `    ${label(f, c)}`), ...(c.simplified ? [`\nSimplified\n    ${c.simplified}`] : []), `\nExample\n    ${c.example}`].join('\n');
    const pre = path ? `${path} ` : '', under = [...this.cmds.keys()].filter((k) => k.startsWith(pre));
    if (!under.length) return null;
    const subs = new Map<string, string>();
    for (const k of under) { const rest = k.slice(pre.length).split(' '); subs.set(rest[0], rest.length === 1 ? this.cmds.get(k)!.help : subs.get(rest[0]) ?? 'Command group.'); }
    return [`Group\n    az${path ? ` ${path}` : ''}`, '\nAvailable here', ...[...subs].map(([k, h]) => `    ${k.padEnd(16)}${h}`), ...(path ? [] : ['\nAlso: curl <an address from here>, history, clear'])].join('\n');
  }
  /** Commands and names that could come next, for the Tab key. */
  complete(line: string): string[] {
    const t = line.split(/\s+/), last = t.at(-1) ?? '', before = t.slice(0, -1);
    if (before.length === 0) return ['az', 'curl', 'history', 'clear', 'help'].filter((x) => x.startsWith(last));
    if (before[0] !== 'az') return [];
    const words = before.slice(1).filter((x) => !x.startsWith('-')), cmd = this.cmds.get(this.match(words));
    const prev = before.at(-1)!;
    if (cmd && /^(-g|--resource-group)$/.test(prev)) return this.e.groups().map((r) => r.name).filter((n) => n.startsWith(last));
    if (cmd && /^(-n|--name|--account-name|--resource)$/.test(prev)) return [...new Set(this.e.state.resources.map((r) => r.name))].filter((n) => n.startsWith(last));
    if (/^(-o|--output)$/.test(prev)) return ['json', 'table', 'tsv', 'none'].filter((x) => x.startsWith(last));
    if (cmd) return [...cmd.required, ...cmd.optional, ...COMMON].filter((f) => f.startsWith(last || '--') && !before.includes(f));
    const pre = words.length ? `${words.join(' ')} ` : '';
    return [...new Set([...this.cmds.keys()].filter((k) => k.startsWith(pre)).map((k) => k.slice(pre.length).split(' ')[0]))].filter((x) => x.startsWith(last));
  }
  private match(words: string[]) { for (let n = words.length; n > 0; n--) { const k = words.slice(0, n).join(' '); if (this.cmds.has(k)) return k; } return ''; }

  /* ---------- run ---------- */
  run(line: string): ShellResult {
    const t = tokenize(line.trim());
    if (!t.length) return { out: '' };
    try {
      if (t[0] === 'clear') return { clear: true };
      if (t[0] === 'help') return { out: this.help('')! };
      if (t[0] === 'history') return { out: this.e.state.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join('\n') };
      if (t[0] !== 'az') return this.tool(t);
      if (/[|;&<>]|\$\(/.test(line.replace(/"[^"]*"|'[^']*'/g, ''))) return { error: `Pipes, chains and redirects: that ${NOPE} Run one command at a time.` };
      return this.az(t.slice(1));
    } catch (err) {
      if (err instanceof PortalError) return { error: err.code ? `(${err.code}) ${err.message}\nCode: ${err.code}\nMessage: ${err.message}` : err.message };
      throw err;
    }
  }
  private az(tokens: string[]): ShellResult {
    // The words come before the first flag, so the command is known before its short options are read.
    const first = parse(tokens).words, path = this.match(first), words = first.join(' '), c = this.cmds.get(path), p = parse(tokens, c ? this.shorts(c) : {});
    if (!p.words.length) return { out: this.help('')! };
    if (has(p, '--help')) return { out: this.help(words) ?? `'az ${words}' ${NOPE} Type az --help to see what is.` };
    if (!c || path !== words) { const h = !c && this.help(words); return h ? { out: h } : { error: `'az ${words}' ${NOPE} Nothing was changed. Type az --help to see what is.` }; }
    const known = this.known(c);
    // Like the real az, accept the start of a flag when only one flag fits.
    for (const f of Object.keys(p.flags)) if (f.startsWith('--') && !known.includes(f)) { const hit = known.filter((k) => k.startsWith(f)); if (hit.length === 1 && !has(p, hit[0])) { p.flags[hit[0]] = p.flags[f]; delete p.flags[f]; } }
    const odd = Object.keys(p.flags).filter((f) => !known.includes(f));
    if (odd.length) return { error: `${odd.join(', ')} ${odd.length > 1 ? "aren't" : "isn't"} supported in this simulator for 'az ${path}'. Nothing was changed. Try az ${path} --help` };
    const missing = c.required.filter((f) => !p.flags[f]?.length && !(has(p, f) && c.bare?.includes(f)));
    if (missing.length) return { error: `the following arguments are required: ${missing.map((f) => label(f, c)).join(', ')}\n\nExample\n    ${c.example}` };
    return c.run(p);
  }
  /** curl and friends: a resource can offer one of its tests as a shell tool. */
  private tool(t: string[]): ShellResult {
    const offers = [...this.e.defs.values()].flatMap((d) => d.tests.filter((x) => x.shell === t[0]).map((x) => ({ d, x })));
    if (!offers.length) return { error: `${t[0]}: command not found here. This practice shell runs az and curl. Type help.` };
    const { urls, head, include, odd } = curlOptions(t.slice(1));
    if (odd) return { error: `${t[0]}: the option ${odd} ${NOPE} Nothing was sent. Use -i to see the status with the page, or -I for the status alone.` };
    if (!urls.length) return { error: `${t[0]}: add an address, such as https://${offers[0].d.nameExample}.blob.core.windows.net/images/logo.png` };
    if (urls.length > 1) return { error: `${t[0]}: one address at a time. Nothing was sent.` };
    const hit = offers.find(({ x }) => !x.match || new RegExp(x.match, 'i').test(urls[0]));
    if (!hit) return { error: `${t[0]}: that address ${NOPE} It opens the addresses of VMs, load balancers, storage, web apps, functions and container apps you made here.` };
    const { d, x } = hit, r = this.e.handler(x.handler)({ engine: this.e, res: this.e.list(d.id)[0], params: { [x.fields[0].id]: urls[0] } }) as Result;
    const status = Number(r.data?.status ?? 0), raw = !!r.data?.raw, body = typeof r.data?.raw === 'string' ? r.data.raw : r.text, line = `HTTP/1.1 ${status} ${REASON[status] ?? ''}`.trim();
    // No status means that nothing answered. curl prints its own error then, whatever the options are.
    if (raw && !status) return { error: r.text, note: `Why: ${r.data!.why}` };
    if (status && (head || include)) return { out: head ? line : `${line}\n\n${body}` };
    if (raw) return { out: body, note: `Status ${status} ${REASON[status]}. Add -i to see it in the answer.` };
    return r.ok ? { out: `HTTP ${r.title}\n${r.text}` } : { error: `HTTP ${r.title}\n${r.text}` };
  }
}
const REASON: Record<number, string> = { 200: 'OK', 403: 'Forbidden', 404: 'Not Found', 409: 'Conflict', 500: 'Internal Server Error' };
/** The curl options that make sense here. The first one that doesn't is named, and nothing is sent. */
function curlOptions(args: string[]) {
  const urls: string[] = []; let head = false, include = false, odd = '';
  for (let i = 0; i < args.length && !odd; i++) {
    const a = args[i];
    if (/^(-m|--max-time|--connect-timeout)$/.test(a)) { if (!/^\d+(\.\d+)?$/.test(args[++i] ?? '')) odd = `${a} without a number of seconds`; }
    else if (a === '--head') head = true; else if (a === '--include') include = true;
    else if (/^--(silent|show-error|location)$/.test(a)) continue;
    else if (/^-[sSLiI]+$/.test(a)) { head ||= a.includes('I'); include ||= a.includes('i'); }
    else if (a.startsWith('-')) odd = a; else urls.push(a);
  }
  return { urls, head, include, odd };
}
