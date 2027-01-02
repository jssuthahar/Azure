/** Screens of the practice portal. Each returns markup from the engine's state and the resource JSON; nothing here names a resource. */
import { html, icon, type Safe } from './html';
import { allFields, listOf, visible, eq, ME, NEW, REGIONS, regionName, SUBSCRIPTION, PortalError, type Engine, type Problem, type Result } from '../engine';
import type { ChildDef, FieldDef, ManifestEntry, ResourceDef, Soon } from '../schema';
import type { ChildState, Props, ResourceState } from '../store';
import { bicepFor } from '../bicep';
import { money } from '../../currency';

export interface Draft { name: string; group: string; newGroup: boolean; location: string; props: Props; tags: [string, string][]; touched: string[] }
export interface LabCard { id: string; title: string; mode: string; minutes: number; exams: string[]; objective: string; /** The service it belongs to, for the headings. */ topic?: string }
export interface View { title: string; body: Safe }
export const MODE: Record<string, string> = { guided: 'Guided', challenge: 'Challenge', 'break-fix': 'Break-fix', exam: 'Exam' };
export const href = (e: Engine, r: ResourceState, blade = '', path: string[] = []) => `#/res/${r.def}/${e.isScope(r) ? '-' : encodeURIComponent(r.group)}/${encodeURIComponent(r.name)}${blade ? `/${blade}` : ''}${path.map((p) => `/${encodeURIComponent(p)}`).join('')}`;
const when = (t: number) => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : new Date(t).toLocaleDateString(); };
const per = (usd: number) => html`<span class="pp-price">${money(usd)}</span><small> /month</small>`;
const empty = (text: string, action?: unknown) => html`<div class="pp-empty"><p>${text}</p>${action}</div>`;
export const table = (cols: string[], rows: unknown[][], cap: string) => html`<div class="pp-tablewrap"><table class="pp-table"><caption class="sr-only">${cap}</caption><thead><tr>${cols.map((c) => html`<th scope="col">${c || html`<span class="sr-only">Actions</span>`}</th>`)}</tr></thead><tbody>${rows.map((r) => html`<tr>${r.map((c, i) => html`<td data-l="${cols[i]}" class="${c === '' ? 'pp-none' : ''}"><div>${c}</div></td>`)}</tr>`)}</tbody></table></div>`;

/* ---------- form fields from JSON ---------- */
type Opt = { value: string; label: string };
/** What a reference field can point to: something new, nothing, or what already exists. */
export function refOptions(e: Engine, f: FieldDef, fields: FieldDef[], p: Props, group: string, r?: ResourceState): Opt[] {
  if (f.source) { const l = e.choices(f, r).map((n) => ({ value: n, label: n })); return f.default === undefined && l.length ? l : [{ value: '', label: f.required ? 'None exist yet' : 'None' }, ...l]; }
  if (f.type !== 'reference') return [];
  const t = f.child && e.target(f, fields, p, group), names = f.child ? t?.children.filter((c) => c.def === f.child!.id).map((c) => c.name) ?? [] : e.list(f.ref!).map((r) => r.name);
  return [...(f.allowNew && !f.child ? [{ value: NEW, label: 'Create new' }] : []), ...(f.required || f.child ? (f.allowNew && !f.child ? [] : [{ value: '', label: names.length ? 'Choose…' : 'None exist yet' }]) : [{ value: '', label: 'None' }]), ...[...new Set(names)].map((n) => ({ value: n, label: n }))];
}
export function field(f: FieldDef, v: unknown, o: { pre?: string; error?: string; refs?: Opt[] } = {}): Safe {
  const id = `${o.pre ?? 'f-'}${f.id}`, err = `${id}-e`, desc = [f.help && `${id}-h`, err].filter(Boolean).join(' ');
  const opts = f.type === 'reference' || f.source ? o.refs ?? [] : f.options ?? [];
  const help = f.help && html`<small id="${id}-h">${f.help}</small>`, error = html`<small class="pp-err" id="${err}">${o.error}</small>`;
  if (f.type === 'toggle') return html`<div class="pp-field pp-toggle" data-t="${id}"><label><input type="checkbox" role="switch" id="${id}" name="${f.id}" ${v ? html`checked` : ''} aria-describedby="${desc}"><span>${f.label}</span></label>${help}${error}</div>`;
  if (f.many) return html`<fieldset class="pp-field pp-many" id="${id}" data-t="${id}" aria-describedby="${desc}"><legend>${f.label}${f.required ? html`<span class="pp-req" aria-hidden="true"> *</span>` : ''}</legend><div>${opts.map((x) => html`<label><input type="checkbox" id="${id}--${x.value}" name="${f.id}" value="${x.value}" ${listOf(v).includes(x.value) ? html`checked` : ''}>${x.label}</label>`)}</div>${help}${error}</fieldset>`;
  const input = f.type === 'select' || f.type === 'reference'
    ? html`<select id="${id}" name="${f.id}" aria-describedby="${desc}">${f.default === undefined && f.type === 'select' && !f.source ? html`<option value="">Choose…</option>` : ''}${opts.map((x) => html`<option value="${x.value}" ${x.value === (v ?? '') ? html`selected` : ''}>${x.label}</option>`)}</select>`
    : html`<input id="${id}" name="${f.id}" type="${f.type === 'number' ? 'number' : 'text'}" value="${v ?? ''}" autocomplete="off" spellcheck="false" autocapitalize="none" aria-describedby="${desc}" ${o.error ? html`aria-invalid="true"` : ''}>`;
  return html`<div class="pp-field" data-t="${id}"><label for="${id}">${f.label}${f.required ? html`<span class="pp-req" aria-hidden="true"> *</span>` : ''}</label>${input}${help}${error}</div>`;
}
/** The command for a lab task, or a plain reason why there is none. */
export const command = (t: { cli: string; portalOnly?: unknown }) => (t.cli ? html`<code>${t.cli}</code>` : html`<span>${t.portalOnly ? 'Azure has no az command for this step. Use the portal.' : 'The command before this one covers this step too.'}</span>`);
/** Reads a form back into typed values. */
export function readFields(root: ParentNode, fields: FieldDef[], pre = 'f-'): Props {
  const p: Props = {};
  for (const f of fields) { const el = root.querySelector<HTMLInputElement>(`[id="${pre}${f.id}"]`); if (el) p[f.id] = f.many ? [...el.querySelectorAll<HTMLInputElement>('input:checked')].map((x) => x.value).join(',') : f.type === 'toggle' ? el.checked : f.type === 'number' && el.value !== '' ? Number(el.value) : el.value.trim(); }
  return p;
}
const shown = (f: FieldDef, v: unknown): string => (f.many ? listOf(v).map((x) => f.options!.find((o) => o.value === x)?.label ?? x).join(', ') : (f.type === 'reference' || f.source) && (!v || v === NEW) ? (v ? 'Create new' : 'None') : f.type === 'toggle' ? (v ? 'On' : 'Off') : f.options?.find((o) => o.value === v)?.label ?? String(v ?? ''));
const stateOf = (d: ResourceDef, r: ResourceState) => d.states?.list.find((s) => s.id === r.state);
/** A link to what a reference field names. */
const refLink = (e: Engine, f: FieldDef, fields: FieldDef[], p: Props, group: string): unknown => { const t = f.type === 'reference' && p[f.id] ? e.target(f, fields, p, group) : undefined; return t ? html`<a href="${href(e, t, f.child?.id, f.child ? [String(p[f.id])] : [])}">${p[f.id]}</a>` : shown(f, p[f.id]); };
/** Users and groups live in the directory: no resource group, region or price. */
const dirTable = (e: Engine, list: ResourceState[], cap: string) => table(['Name', 'Type', 'Object ID'], list.map((r) => [html`<a class="pp-rl" href="${href(e, r)}">${icon(e.def(r.def).icon)}${r.name}</a>`, e.def(r.def).name, html`<code>${e.principalId(e.personOf(r))}</code>`]), cap);
const resTable = (e: Engine, list: ResourceState[], cap: string) => table(['Name', 'Type', 'Resource group', 'Location', 'Sample price'], list.map((r) => {
  const d = e.def(r.def);
  return [html`<a class="pp-rl" href="${href(e, r)}">${icon(d.icon)}${r.name}</a>${e.locksOn(r).length ? html`<span class="pp-lock" title="Locked">${icon('lock')}<span class="sr-only">Locked</span></span>` : ''}`, r.state ? html`${d.name}<small class="pp-state" data-tone="${stateOf(d, r)!.tone}">${stateOf(d, r)!.label}</small>` : d.name, e.isScope(r) ? '' : r.group, regionName(r.location), per(e.isScope(r) ? e.total(r.name) : e.cost(r))];
}), cap);

/* ---------- Home, services, lists, cost, activity ---------- */
const shareLab = (l: LabCard) => html`<button type="button" class="pp-btn pp-sm pp-labshare" data-do="embed" data-lab="${l.id}">${icon('code')}Share<span class="sr-only"> or embed the lab ${l.title}</span></button>`;
const labCards = (labs: LabCard[], done: Set<string>, share: boolean) => html`<ul class="pp-labs">${labs.map((l) => html`<li><a href="#/lab/${l.id}"><span class="pp-mode">${MODE[l.mode]}</span><strong>${l.title}</strong><span>${l.objective}</span><small>${l.minutes} min · ${l.exams.join(', ')}${done.has(l.id) ? ' · Done ✓' : ''}</small></a>${share ? shareLab(l) : ''}</li>`)}</ul>`;
/** A lab that was opened and not finished. `step` is the first open task. */
export interface Going { lab: LabCard; step: number; of: number }
/** Everyday services first, in the learning order. */
const creatable = (man: ManifestEntry[]) => man.filter((m) => !m.supporting).sort((a, b) => a.order - b.order);
const createTiles = (man: ManifestEntry[]) => html`<ul class="pp-tiles">${creatable(man).map((m) => html`<li><a href="#/create/${m.id}">${icon(m.icon)}<strong>${m.tileName ?? m.name}</strong><span>${m.summary}</span></a></li>`)}</ul>`;
const QUICK = 8;
export const home = (e: Engine, man: ManifestEntry[], labs: LabCard[], done: Set<string>, inLab: boolean, share = false, take: unknown = '', going: Going | null = null): View => {
  const recent = [...e.list()].sort((a, b) => b.created - a.created).slice(0, 6);
  const open = labs.filter((l) => !done.has(l.id)), top = going?.lab ?? open[0], rest = (open.length ? open : labs).filter((l) => l.id !== top?.id);
  const locks = e.state.resources.reduce((n, r) => n + r.locks.length, 0), count = labs.length - open.length;
  const label = going ? 'Continue' : count ? 'Next lab' : 'Start here';
  // In a lab every service stays on Home, because the next step may need any of them.
  return { title: 'Home', body: html`
    ${inLab || !labs.length ? '' : html`<section class="pp-start" aria-labelledby="h-start"><div><h2 id="h-start">${top ? label : 'All labs done'}</h2>${top ? html`<strong>${top.title}</strong><p>${top.objective}</p>` : html`<p>Build anything you like in your sandbox, or repeat a lab.</p>`}<small>${going ? `Step ${going.step} of ${going.of} · ` : top ? `${MODE[top.mode]} · ${top.minutes} min · ` : ''}${count} of ${labs.length} labs done</small></div>${top ? html`<a class="pp-btn pp-primary" id="pp-start" href="#/lab/${top.id}">${going ? 'Continue lab' : 'Start lab'}</a>` : html`<a class="pp-btn" href="#/labs">All labs</a>`}</section>`}
    ${e.state.resources.length ? html`<div class="pp-stats"><a href="#/all"><small>Resources</small><strong>${e.list().length}</strong></a><a href="#/cost"><small>Sample price a month</small><strong>${money(e.total())}</strong></a><a href="#/list/${e.scopeDef.id}"><small>Groups · locks</small><strong>${e.groups().length} · ${locks}</strong></a></div>` : ''}
    <section aria-labelledby="h-new"><h2 id="h-new">Create</h2>${inLab ? createTiles(man) : html`<ul class="pp-quick">${creatable(man).slice(0, QUICK).map((m) => html`<li><a href="#/create/${m.id}" title="${m.summary}">${icon(m.icon)}<span>${m.tileName ?? m.name}</span></a></li>`)}<li><a href="#/services">${icon('grid')}<span>All services</span></a></li></ul>`}</section>
    <section aria-labelledby="h-rec"><h2 id="h-rec">Recent resources</h2>${recent.length ? resTable(e, recent, 'Recent resources') : empty('Nothing here yet. Create a resource, or let a lab guide you.')}${take ? html`<p class="pp-take">${take}</p>` : ''}</section>
    ${inLab || !rest.length ? '' : html`<section aria-labelledby="h-lab"><h2 id="h-lab">${top ? 'More labs' : 'Labs'}</h2>${labCards(rest.slice(0, 4), done, share)}<p class="pp-alllabs"><a class="pp-btn" href="#/labs">All labs</a></p></section>`}` };
};
/** What the search box finds among services: short names and names first, then descriptions. */
export function findServices(man: ManifestEntry[], q: string): { m: ManifestEntry; rank: number }[] {
  const rank = (m: ManifestEntry) => {
    const names = [m.plural, m.name, m.tileName ?? ''].map((x) => x.toLowerCase());
    if (names.includes(q) || m.search.includes(q)) return 0;
    if (names.some((n) => n.startsWith(q))) return 1;
    if (names.some((n) => n.includes(q))) return 2;
    if (q.length > 1 && m.search.some((w) => w.startsWith(q) || w.split(' ').some((x) => x.startsWith(q)) || q === `${w}s`)) return 3;
    return `${m.category} ${m.summary}`.toLowerCase().includes(q) ? 4 : 9;
  };
  return man.map((m) => ({ m, rank: rank(m) })).filter((x) => x.rank < 9).sort((a, b) => a.rank - b.rank || Number(a.m.supporting) - Number(b.m.supporting) || a.m.order - b.m.order);
}
const SOON = html`<span class="pp-tag pp-soon">Coming soon</span>`;
/** Planned services with their labs, folded up by category. Not links: there is nothing to open yet. Also used by the intro page. `open` is a service to show first, from search. */
export const soonLabs = (soon: Soon[], open = '') => html`<div class="pp-soongroups">${[...new Set(soon.map((s) => s.category))].map((c) => { const l = soon.filter((s) => s.category === c); return html`<details${l.some((s) => s.name === open) ? html` open` : ''}><summary><h3>${c}</h3><small>${l.length} ${l.length === 1 ? 'service' : 'services'}, ${l.reduce((n, s) => n + s.labs.length, 0)} labs</small></summary><ul class="pp-tiles pp-planned">${l.map((s) => html`<li data-t="soon:${s.name}"><div>${icon(s.icon)}<strong>${s.name}</strong>${SOON}<span>${s.summary}</span><ul>${s.labs.map((x) => html`<li><small>${MODE[x.mode]}</small>${x.title}</li>`)}</ul></div></li>`)}</ul></details>`; })}</div>`;
/** Planned services that match a search: by name, by another name, or by a planned lab. */
export const findSoon = (soon: Soon[], s: string) => {
  const rank = (x: Soon) => { const n = x.name.toLowerCase(); return n === s || x.search.includes(s) ? 0 : n.includes(s) ? 1 : x.search.some((w) => w.startsWith(s)) ? 2 : s.length > 3 && x.labs.some((l) => l.title.toLowerCase().includes(s)) ? 3 : 9; };
  return soon.map((x) => ({ x, r: rank(x) })).filter((v) => v.r < 9).sort((a, b) => a.r - b.r).map((v) => v.x);
};
const soonPart = (soon: Soon[], open = '') => (soon.length ? html`<section aria-labelledby="h-soon"><h2 id="h-soon">Coming soon</h2><p>${soon.length} services and ${soon.reduce((n, s) => n + s.labs.length, 0)} labs are planned. You can't open them yet.</p>${soonLabs(soon, open)}</section>` : '');
export const labsView = (labs: LabCard[], done: Set<string>, soon: Soon[], share = false, thanks: unknown = ''): View => ({ title: 'Labs', body: html`<p>Each lab has its own environment. Your sandbox stays as it is.</p>${[...new Set(labs.map((l) => l.topic ?? ''))].map((t) => { const l = labs.filter((x) => (x.topic ?? '') === t); return html`<section class="pp-labtopic"><h2>${t || 'Labs'} <small>${l.filter((x) => done.has(x.id)).length} of ${l.length} done</small></h2>${labCards(l, done, share)}</section>`; })}${thanks}${soonPart(soon)}` });
export const createAny = (man: ManifestEntry[]): View => ({ title: 'Create a resource', body: createTiles(man) });
export const services = (man: ManifestEntry[], e: Engine, soon: Soon[], open = '', thanks: unknown = ''): View => ({ title: 'All services', body: html`${[...new Set(man.map((m) => m.category))].sort().map((c) => html`<section><h2>${c}</h2><ul class="pp-tiles">${man.filter((m) => m.category === c).map((m) => html`<li><a href="#/list/${m.id}">${icon(m.icon)}<strong>${m.plural}</strong><span>${m.summary}</span><small>${e.defs.has(m.id) ? e.list(m.id).length : 0} created</small></a></li>`)}</ul></section>`)}${thanks}${soonPart(soon.filter((s) => !s.resource), open)}` });
export const list = (e: Engine, m: ManifestEntry | null, man: ManifestEntry[]): View => {
  const l = e.list(m?.id);
  const add = m ? html`<a class="pp-btn pp-primary" href="#/create/${m.id}">${icon('add')}Create</a>` : html`<a class="pp-btn pp-primary" href="#/services">${icon('add')}Create</a>`;
  return { title: m?.plural ?? 'All resources', body: html`<div class="pp-bar">${add}</div>${l.length ? (m?.directory ? dirTable : resTable)(e, l, m?.plural ?? 'All resources') : empty(m ? `No ${m.plural.toLowerCase()} yet.` : `No resources yet. ${man.length} types are ready to create.`)}` };
};
export const cost = (e: Engine, currency: Safe): View => {
  const l = [...e.list()].sort((a, b) => e.cost(b) - e.cost(a)), t = e.total();
  return { title: 'Cost', body: html`<div class="pp-total"><p>Sample price for everything you have running</p><p class="pp-big">${per(t)}</p>${currency}</div>
    ${l.length ? table(['Resource', 'Sample price', 'What it covers'], l.map((r) => [html`<a class="pp-rl" href="${href(e, r)}">${icon(e.def(r.def).icon)}${r.name}</a>`, html`${per(e.cost(r))}<span class="pp-share" aria-hidden="true"><i style="width:${Math.round((e.cost(r) / (t || 1)) * 100)}%"></i></span>`, e.def(r.def).cost.basis]), 'Sample price by resource') : empty('Nothing is running, so nothing costs anything.')}
    <p class="pp-note">Sample prices show how choices change a bill. They aren't Azure's prices.</p>` };
};
const activityTable = (e: Engine, group?: string, name?: string) => {
  const l = e.state.activity.filter((a) => (!name || eq(a.target.split('/')[0], name) || (!!group && eq(a.group, group)))).slice(0, 60);
  return l.length ? table(['Operation', 'Target', 'Status', 'From', 'When'], l.map((a) => [a.op, a.target, html`<span class="${a.ok ? 'pp-ok' : 'pp-bad'}">${a.ok ? 'Succeeded' : `Failed${a.detail ? `: ${a.detail}` : ''}`}</span>`, a.via === 'cli' ? 'Cloud Shell' : 'Portal', when(a.at)]), 'Activity log') : empty('No activity yet.');
};

/* ---------- Create ---------- */
export const createTabs = (d: ResourceDef) => [
  { id: 'basics', label: 'Basics', fields: d.tabs.find((t) => t.id === 'basics')?.fields ?? [] },
  ...d.tabs.filter((t) => t.id !== 'basics'), ...(d.directory || d.extension ? [] : [{ id: 'tags', label: 'Tags', fields: [] as FieldDef[] }]), { id: 'review', label: 'Review + create', fields: [] as FieldDef[] },
];
const tagRows = (tags: [string, string][]) => html`<div class="pp-tags" data-t="tags">${[...tags, ['', '']].map(([k, v], i) => html`<div class="pp-tagrow"><label class="sr-only" for="tk${i}">Tag ${i + 1} name</label><input id="tk${i}" data-tag="k" value="${k}" placeholder="Name, such as env" autocomplete="off"><label class="sr-only" for="tv${i}">Tag ${i + 1} value</label><input id="tv${i}" data-tag="v" value="${v}" placeholder="Value, such as dev" autocomplete="off"></div>`)}</div>`;
export function readTags(root: ParentNode): [string, string][] {
  const k = [...root.querySelectorAll<HTMLInputElement>('[data-tag=k]')], v = [...root.querySelectorAll<HTMLInputElement>('[data-tag=v]')];
  return k.map((x, i) => [x.value.trim(), v[i].value.trim()] as [string, string]).filter(([a, b]) => a || b);
}
const draftCost = (e: Engine, d: ResourceDef, x: Draft) => e.cost({ def: d.id, props: x.props, state: d.states?.initial ?? null } as ResourceState);
export const summary = (e: Engine, d: ResourceDef, x: Draft) => html`<h2>Your ${d.name.toLowerCase()}</h2><dl>
  <div><dt>Name</dt><dd>${x.name || '…'}</dd></div>${d.facts.filter((f) => f.value.includes('{name}')).map((f) => html`<div><dt>${f.label}</dt><dd class="pp-mono">${f.value.replaceAll('{name}', x.name || '…')}</dd></div>`)}
  ${d.directory || d.extension ? '' : html`<div><dt>Sample price</dt><dd class="pp-big">${per(draftCost(e, d, x))}</dd></div>`}</dl><p class="pp-note">${d.cost.basis}</p>`;
export function create(e: Engine, d: ResourceDef, x: Draft, tab: string, problems: Problem[]): View {
  const tabs = createTabs(d), i = Math.max(0, tabs.findIndex((t) => t.id === tab)), t = tabs[i], scope = d.nameScope === 'subscription';
  const msg = (id: string) => (x.touched.includes(id) ? problems.find((p) => p.field === id)?.message : undefined);
  const tabOf = (p: Problem) => tabs.find((y) => y.fields.some((f) => f.id === p.field)) ?? tabs[0];
  const basics = html`
    ${scope || d.directory ? '' : html`<div class="pp-field" data-t="f-group"><label for="f-group">Resource group<span class="pp-req" aria-hidden="true"> *</span></label>
      ${x.newGroup ? html`<div class="pp-inline"><input id="f-group" value="${x.group}" placeholder="New group name, such as rg-web" autocomplete="off" spellcheck="false" autocapitalize="none" aria-describedby="f-group-e">${e.groups().length ? html`<button type="button" class="pp-btn" data-do="group-pick">Use existing</button>` : ''}</div>`
    : html`<div class="pp-inline"><select id="f-group" aria-describedby="f-group-e"><option value="">Choose…</option>${e.groups().map((g) => html`<option ${eq(g.name, x.group) ? html`selected` : ''}>${g.name}</option>`)}</select><button type="button" class="pp-btn" data-do="group-new">${icon('add')}New</button></div>`}
      <small class="pp-err" id="f-group-e">${msg('group')}</small></div>`}
    <div class="pp-field" data-t="f-name"><label for="f-name">${d.nameLabel}<span class="pp-req" aria-hidden="true"> *</span></label><input id="f-name" value="${x.name}" placeholder="${d.nameExample}" autocomplete="off" spellcheck="false" autocapitalize="none" aria-describedby="f-name-h f-name-e"><small id="f-name-h">${d.nameError.text}${d.nameScope === 'global' && !d.directory ? ' Unique across all of Azure.' : ''}</small><small class="pp-err" id="f-name-e">${msg('name')}</small></div>
    ${d.directory || d.globalLocation ? '' : html`<div class="pp-field" data-t="f-location"><label for="f-location">Region<span class="pp-req" aria-hidden="true"> *</span></label><select id="f-location">${Object.entries(REGIONS).map(([k, v]) => html`<option value="${k}" ${k === x.location ? html`selected` : ''}>${v}</option>`)}</select></div>`}`;
  const fields = t.fields.filter((f) => !f.system && visible(f, x.props)).map((f) => field(f, x.props[f.id], { error: msg(f.id), refs: refOptions(e, f, allFields(d), x.props, x.group) }));
  const review = html`${problems.length
    ? html`<div class="pp-msg pp-msg-bad" role="alert"><strong>Validation failed</strong><ul>${problems.map((p) => html`<li><a href="#/create/${d.id}/${tabOf(p).id}">${tabOf(p).label}</a>: ${p.message}${p.code ? html` <code>${p.code}</code>` : ''}</li>`)}</ul></div>`
    : html`<div class="pp-msg pp-msg-ok" role="status"><strong>Validation passed</strong></div>`}
    <dl class="pp-facts">${scope || d.directory ? '' : html`<div><dt>Resource group</dt><dd>${x.group}${x.newGroup && x.group ? ' (new)' : ''}</dd></div>`}<div><dt>Name</dt><dd>${x.name}</dd></div>${d.directory || d.extension ? '' : html`<div><dt>Region</dt><dd>${d.globalLocation ? 'Global' : regionName(x.location)}</dd></div>`}${allFields(d).filter((f) => !f.system && visible(f, x.props)).map((f) => html`<div><dt>${f.label}</dt><dd>${shown(f, x.props[f.id])}</dd></div>`)}${x.tags.map(([k, v]) => html`<div><dt>Tag</dt><dd>${k}: ${v}</dd></div>`)}</dl>`;
  return { title: `Create ${/^(?!user)[aeiou]/i.test(d.name) ? 'an' : 'a'} ${d.name.toLowerCase()}`, body: html`
    <nav class="pp-steps" aria-label="Create steps"><ol>${tabs.map((y, n) => html`<li><a href="#/create/${d.id}/${y.id}" data-t="step-${y.id}" ${n === i ? html`aria-current="step"` : ''}>${y.label}</a></li>`)}</ol></nav>
    <form class="pp-create" data-form="create" novalidate><div class="pp-form">
      ${t.id === 'basics' ? html`${basics}${fields}` : t.id === 'tags' ? html`<p>Tags help you find resources and split the bill.</p>${tagRows(x.tags)}` : t.id === 'review' ? review : fields}
      <div class="pp-foot">${i ? html`<a class="pp-btn" href="#/create/${d.id}/${tabs[i - 1].id}">Previous</a>` : ''}
        ${t.id === 'review' ? html`<button class="pp-btn pp-primary" data-t="create" ${problems.length ? html`disabled` : ''}>Create</button>`
    : html`<a class="pp-btn" href="#/create/${d.id}/${tabs[i + 1].id}">Next: ${tabs[i + 1].label}</a>${tabs[i + 1].id === 'review' ? '' : html`<a class="pp-btn pp-primary" href="#/create/${d.id}/review">Review + create</a>`}`}</div>
    </div><aside class="pp-summary" id="pp-summary" aria-label="Summary">${summary(e, d, x)}</aside></form>` };
}
export const deploying = (d: ResourceDef, x: Draft, step: number, done: ResourceState | null, e: Engine, error = '', made: ResourceState[] = []): View => {
  const steps = ['Validated', ...(x.newGroup && x.group ? [`Resource group ${x.group}`] : []), `${d.name} ${x.name}`];
  return { title: error ? 'Deployment failed' : done ? 'Deployment complete' : 'Deployment in progress', body: html`
    <ol class="pp-deploy">${steps.map((s, i) => html`<li data-s="${i < step || done ? 'done' : i === step ? (error ? 'bad' : 'now') : 'wait'}"><span aria-hidden="true">${i < step || done ? icon('check') : ''}</span>${s}<small>${i < step || done ? 'OK' : i === step ? (error ? 'Failed' : 'Creating…') : 'Waiting'}</small></li>`)}</ol>
    ${error ? html`<div class="pp-msg pp-msg-bad" role="alert">${error}</div><a class="pp-btn" href="#/create/${d.id}/review">Back to the form</a>` : ''}
    ${done && made.length ? html`<p>Made with it, each one a resource of its own:</p><ul class="pp-made">${made.map((r) => html`<li><a class="pp-rl" href="${href(e, r)}">${icon(e.def(r.def).icon)}${r.name}</a><small>${e.def(r.def).name}</small></li>`)}</ul>` : ''}
    ${done ? html`<div class="pp-foot"><a class="pp-btn pp-primary" data-t="go" href="${href(e, done)}">Go to resource</a><a class="pp-btn" href="#/create/${d.id}/basics">Create another</a></div>` : ''}` };
};

/* ---------- One resource ---------- */
/** Shows where the resource sits and which scope each lock or role comes from: settings flow left to right. */
const trail = (e: Engine, r: ResourceState, path: string[]) => {
  if (e.def(r.def).directory) return html`<nav class="pp-trail" aria-label="Scope"><ol><li><a href="#/list/${r.def}">${icon('sub')}<span><small>Directory</small>Practice directory</span></a></li><li><a href="${href(e, r)}" ${path.length ? '' : html`aria-current="page"`}>${icon(e.def(r.def).icon)}<span><small>${e.def(r.def).name}</small>${r.name}</span></a></li></ol></nav>`;
  const g = e.isScope(r) ? r : e.find(e.scopeDef.id, r.group)!, chip = (x: ResourceState) => html`${x.locks.length ? html`<span class="pp-tl" title="${x.locks.map((l) => `${l.name}: ${l.level}`).join(', ')}">${icon('lock')}${x.locks.some((l) => l.level === 'ReadOnly') ? 'Read-only' : 'Delete'} lock</span>` : ''}`;
  return html`<nav class="pp-trail" aria-label="Scope"><ol><li><a href="#/all">${icon('sub')}<span><small>Subscription</small>${SUBSCRIPTION.name}</span></a></li>
    <li data-locked="${g.locks.length > 0}"><a href="${href(e, g)}" ${g === r ? html`aria-current="page"` : ''}>${icon('group')}<span><small>Resource group</small>${g.name}</span>${chip(g)}</a></li>
    ${g === r ? '' : html`<li data-locked="${e.locksOn(r).length > 0}"><a href="${href(e, r)}" ${path.length ? '' : html`aria-current="page"`}>${icon(e.def(r.def).icon)}<span><small>${e.def(r.def).name}</small>${r.name}</span>${chip(r)}</a></li>`}</ol></nav>`;
};
interface Blade { id: string; label: string; group: string; child?: ChildDef; only?: string; tabs?: ResourceDef['tabs'] }
/** The menu beside a resource, in the real portal's order: the common four, then groups. Only pages that work here are listed. */
export const blades = (d: ResourceDef): Blade[] => {
  const plain = d.tabs.filter((t) => t.fields.length && !t.menu), kids = d.children.flatMap((c): Blade[] => c.views ? c.views.list.map((v, i) => ({ id: i ? `${c.id}-${v.value.toLowerCase()}` : c.id, label: v.label, group: c.menu, child: c, only: v.value })) : [{ id: c.id, label: c.menuLabel ?? c.plural, group: c.menu, child: c }]);
  const own: Blade[] = [...kids, ...(plain.length ? [{ id: 'settings', label: 'Configuration', group: 'Settings', tabs: plain }] : []), ...d.tabs.filter((t) => t.fields.length && t.menu).map((t) => ({ id: `settings-${t.id}`, ...t.menu!, tabs: [t] })), ...(d.directory || d.extension ? [] : [{ id: 'locks', label: 'Locks', group: 'Settings' }])];
  const groups = [...new Set(own.map((b) => b.group))].sort((a, b) => Number(a === 'Settings') - Number(b === 'Settings'));
  return [{ id: 'overview', label: 'Overview', group: '' }, { id: 'activity', label: 'Activity log', group: '' }, ...(d.directory || d.extension ? [] : [{ id: 'iam', label: 'Access control (IAM)', group: '' }, { id: 'tags', label: 'Tags', group: '' }]),
    ...groups.flatMap((g) => own.filter((b) => b.group === g)), ...(d.directory ? [] : [{ id: 'export', label: 'Export template', group: 'Automation' }]), ...d.tests.map((t) => ({ id: `test-${t.id}`, label: t.label, group: 'Practice tools' }))];
};
/** Menu items under their headings. */
const grouped = (all: Blade[]) => [...new Set(all.map((b) => b.group))].map((g) => ({ g, items: all.filter((b) => b.group === g) }));
/** Where the simulator does less than Azure, it says so. */
export const simplified = (t?: string) => (t ? html`<p class="pp-note pp-simple"><span class="pp-tag">Simplified</span> ${t}</p>` : '');
export const resultCard = (x: Result | null, url = '') => !x ? '' : html`<div class="pp-result" data-ok="${x.ok}" role="status">
  ${x.data?.status !== undefined ? html`<div class="pp-browser"><p class="pp-url">${url}</p><div class="pp-page">${x.data.page ? html`<strong>${x.data.page}</strong><span>${x.text}</span>` : x.ok ? html`<svg viewBox="0 0 120 70" role="img" aria-label="Picture ${x.data.file}"><rect width="120" height="70" rx="6"/><circle cx="92" cy="20" r="8"/><path d="M0 64l34-34 24 24 16-14 46 30z"/></svg><span>${x.data.file}</span>` : html`<strong>${x.title}</strong><span>${x.text}</span>`}</div></div>` : html`<strong>${x.title}</strong><p>${x.text}</p>`}
  ${x.data?.why ? html`<p class="pp-why"><strong>Why:</strong> ${x.data.why}</p>` : ''}
  ${x.rows?.length ? table(Object.keys(x.rows[0]), x.rows.map((r) => Object.values(r).map((v) => html`<code>${v}</code>`)), x.title) : ''}</div>`;

function childView(r: ResourceState, c: ChildDef, parent: ChildState | null, path: string[], adding: boolean, e: Engine, only?: string): Safe {
  try { e.assertAccess(r, c, 'list'); } catch (x) { if (!(x instanceof PortalError)) throw x; return html`<div class="pp-msg pp-msg-bad" role="alert"><strong>You can't see these ${c.plural.toLowerCase()}</strong><p>${x.message} ${x.code ? html`<code>${x.code}</code>` : ''}</p></div><p><a class="pp-btn" href="${href(e, r, 'iam')}">Access control (IAM)</a></p>`; }
  const items = e.itemsOf(r, c, parent ? path : [], c.builtIn.length > 0).filter((x) => !only || x.props[c.views!.field] === only), d = e.def(r.def), cols = c.fields.filter((f) => f.column !== false && !f.secret), form = c.fields.filter((f) => !f.system).map((f) => (only && f.id === c.views!.field ? { ...f, default: only, options: f.options!.filter((o) => o.value === only) } : f)), names = c.nameFrom ? (c.nameFrom === 'people' ? e.people() : e.list(c.nameFrom).map((x) => x.name)).filter((n) => !items.some((x) => x.name === n)) : null;
  const link = (x: ChildState) => c.link?.url.replace('{resource}', r.name).replace('{path}', [...path, x.name].map(encodeURIComponent).join('/'));
  return html`${c.madeBy ? html`<p class="pp-note" data-t="new-child">${c.madeBy}</p>` : html`<div class="pp-bar"><button type="button" class="pp-btn pp-primary" data-do="child-add" data-t="new-child" aria-expanded="${adding}">${icon('add')}${c.createLabel ?? `New ${c.name.toLowerCase()}`}</button></div>`}
    ${adding && !c.madeBy ? html`<form class="pp-card pp-form" data-form="child" data-child="${c.id}" novalidate><div class="pp-field"><label for="c-name">${c.nameFrom ? c.name : 'Name'}</label>${names ? html`<select id="c-name" aria-describedby="c-name-h c-error">${names.length ? names.map((n) => html`<option>${n}</option>`) : html`<option value="">None left to add</option>`}</select>` : html`<input id="c-name" placeholder="${c.nameExample}" autocomplete="off" spellcheck="false" autocapitalize="none" aria-describedby="c-name-h c-error">`}<small id="c-name-h">${c.nameError.text}${c.createLabel === 'Upload' ? ' This is a practice file: nothing is read from your device.' : ''}</small></div>${form.map((f) => field(f, f.default, { pre: 'c-', refs: refOptions(e, f, c.fields, {}, r.group, r) }))}<small class="pp-err" id="c-error" role="alert"></small><div class="pp-foot"><button class="pp-btn pp-primary">${c.createLabel ?? 'Create'}</button><button type="button" class="pp-btn" data-do="child-add">Cancel</button></div></form>` : ''}
    ${items.length ? table(['Name', ...cols.map((f) => f.label), ''], items.map((x) => !x.created ? [html`${x.name}<span class="pp-tag">Default</span>`, ...cols.map((f) => shown(f, x.props[f.id])), ''] : [
      c.children.length || form.length ? html`<a href="${href(e, r, d.children.find((k) => k.id === c.id) ? c.id : d.children[0].id, [...path, x.name])}">${x.name}</a>` : x.name,
      ...cols.map((f) => refLink(e, f, c.fields, x.props, r.group)),
      html`<span class="pp-rowact">${link(x) ? html`<button type="button" class="pp-btn pp-sm" data-do="try" data-url="${link(x)}" data-test="${c.link!.test}">${icon('open')}Open URL<span class="sr-only"> of ${x.name}</span></button>` : ''}<button type="button" class="pp-btn pp-sm" data-do="child-del" data-path="${JSON.stringify([...path, x.name])}">${icon('trash')}<span>Delete</span><span class="sr-only"> ${x.name}</span></button></span>`]), c.plural) : empty(`No ${c.plural.toLowerCase()} yet.`)}`;
}
export function resource(e: Engine, r: ResourceState, blade: string, path: string[], ui: { adding: boolean; result: Result | null; params: Props }): View {
  const d = e.def(r.def), scope = e.isScope(r), all = blades(d), open = all.find((x) => x.id === blade) ?? (blade === 'settings' ? all.find((x) => x.tabs) : undefined) ?? all[0],
    // An opened outbound rule belongs under Outbound in the menu, though every rule shares one address.
    kind = open.child?.views && path.length ? r.children.find((x) => x.def === open.child!.id && eq(x.name, path[0]))?.props[open.child.views.field] : undefined, at = all.find((x) => kind !== undefined && x.child === open.child && x.only === kind) ?? open, b = at.id, locks = e.locksOn(r);
  const top = at.child, test = d.tests.find((t) => `test-${t.id}` === b);
  const fields = allFields(d).filter((f) => !f.createOnly && visible(f, r.props)), main = fields.filter((f) => d.tabs[0].fields.includes(f) || (f.type === 'reference' && f.system)), users = scope ? [] : e.usersOf(r);
  let body: Safe = html``, sub = at.label;
  if (b === 'overview') body = html`
    <div class="pp-bar">${d.actions.filter((a) => !a.cliOnly).map((a) => html`<button type="button" class="pp-btn" data-do="action" data-action="${a.id}" data-t="act-${a.id}" ${e.canRun(r, a) ? '' : html`disabled`}>${a.label}</button>`)}<button type="button" class="pp-btn pp-danger" data-do="delete" data-t="delete">${icon('trash')}${scope ? 'Delete resource group' : 'Delete'}</button></div>
    ${resultCard(ui.result)}
    <h3 class="pp-ess">Essentials</h3><dl class="pp-facts">${scope || d.directory ? '' : html`<div><dt>Resource group</dt><dd><a href="${href(e, e.needGroup(r.group))}">${r.group}</a></dd></div>`}<div><dt>Status</dt><dd>${r.state ? html`<span class="pp-state" data-tone="${stateOf(d, r)!.tone}">${stateOf(d, r)!.label}</span>` : html`<span class="pp-ok">Available</span>`}</dd></div>${d.directory ? html`<div><dt>Object ID</dt><dd class="pp-mono">${e.principalId(e.personOf(r))}</dd></div>` : html`${d.extension ? '' : html`<div><dt>Location</dt><dd>${regionName(r.location)}</dd></div>`}<div><dt>Subscription</dt><dd><a href="#/all">${SUBSCRIPTION.name}</a></dd></div><div><dt>Subscription ID</dt><dd class="pp-mono">${SUBSCRIPTION.id}</dd></div>`}${e.factsOf(r).map((f) => html`<div><dt>${f.label}</dt><dd>${f.value}</dd></div>`)}
      ${d.facts.map((f) => html`<div><dt>${f.label}</dt><dd class="${f.value.includes('{') ? 'pp-mono' : ''}">${f.value.replaceAll('{name}', r.name)}</dd></div>`)}${main.map((f) => html`<div><dt>${f.label}</dt><dd>${refLink(e, f, allFields(d), r.props, r.group)}</dd></div>`)}${users.length ? html`<div><dt>Used by</dt><dd>${users.map((u, i) => html`${i ? ', ' : ''}<a href="${href(e, u.res)}">${u.label}</a>`)}</dd></div>` : ''}
      ${d.directory || d.extension ? '' : html`<div><dt>Sample price</dt><dd>${per(scope ? e.total(r.name) : e.cost(r))}</dd></div><div><dt>Tags</dt><dd>${Object.entries(r.tags).map(([k, v]) => html`<span class="pp-tag">${k}: ${v}</span>`)}<a href="${href(e, r, 'tags')}">Edit</a></dd></div>`}</dl>
    ${scope ? html`<h2>Resources</h2>${e.inGroup(r.name).length ? resTable(e, e.inGroup(r.name), 'Resources in this group') : empty('This group is empty.', html`<a class="pp-btn" href="#/services">${icon('add')}Create a resource</a>`)}` : ''}
    ${d.lessons.length ? html`<p class="pp-note">Learn more: ${d.lessons.map((l, i) => html`${i ? ' · ' : ''}<a href="${l.url}" target="_blank" rel="noopener">${l.title}<span class="sr-only"> (opens in a new tab)</span></a>`)}</p>` : ''}`;
  else if (top) {
    const item = path.length ? e.child(r, path) : null;
    if (path.length && !item) body = empty(`${path.join('/')} doesn't exist any more.`, html`<a class="pp-btn" href="${href(e, r, top.id)}">Back to ${top.plural.toLowerCase()}</a>`);
    else if (!item) body = childView(r, top, null, [], ui.adding, e, at.only);
    else {
      const c = e.childDef(d, item.def), up = path.slice(0, -1), form = c.fields.filter((f) => !f.system); sub = item.name;
      let no = ''; try { e.assertAccess(r, c, 'read'); } catch (x) { if (!(x instanceof PortalError)) throw x; no = x.message; }
      body = no ? html`<div class="pp-msg pp-msg-bad" role="alert">${no}</div>` : html`<p class="pp-back"><a href="${href(e, r, up.length ? top.id : b, up)}">← ${up.at(-1) ?? at.label}</a></p>
        ${form.length ? html`<form class="pp-card pp-row" data-form="child-edit" data-path="${JSON.stringify(path)}" novalidate>${form.map((f) => field(f, item.props[f.id], { pre: 'e-', refs: refOptions(e, f, c.fields, item.props, r.group, r) }))}<button class="pp-btn">Save</button><small class="pp-err" id="e-error" role="alert"></small></form>` : ''}
        ${c.children.map((k) => html`<h3>${k.plural}</h3>${childView(r, k, item, path, ui.adding, e)}`)}`;
    }
  } else if (test) body = html`<form class="pp-card pp-form" data-form="test" data-test="${test.id}" novalidate><p>${test.help}</p>${simplified(test.simplified)}${test.fields.map((f) => field(f, ui.params[f.id] ?? (typeof f.default === 'string' ? f.default.replaceAll('{name}', r.name) : f.default), { pre: 't-', refs: refOptions(e, f, test.fields, {}, r.group, r) }))}<div class="pp-foot"><button class="pp-btn pp-primary">Run test</button></div><small class="pp-err" id="t-error" role="alert"></small></form>${resultCard(ui.result, String(ui.params[test.fields[0]?.id] ?? ''))}`;
  else if (at.tabs) {
    const here = fields.filter((f) => at.tabs!.some((t) => t.fields.includes(f))), can = (f: FieldDef) => f.editable !== false && !f.system, fixed = here.filter((f) => !can(f));
    body = html`${here.some(can) ? html`<form class="pp-form" data-form="settings" novalidate>${at.tabs.filter((t) => t.fields.some((f) => here.includes(f) && can(f))).map((t) => html`<fieldset>${at.tabs!.length > 1 ? html`<legend>${t.label}</legend>` : html`<legend class="sr-only">${sub}</legend>`}${t.fields.filter((f) => here.includes(f) && can(f)).map((f) => field(f, r.props[f.id], { refs: refOptions(e, f, allFields(d), r.props, r.group) }))}</fieldset>`)}<small class="pp-err" id="s-error" role="alert"></small><div class="pp-foot"><button class="pp-btn pp-primary">Save</button></div></form>` : ''}
      ${fixed.length ? html`<h3>Set at creation</h3><dl class="pp-facts">${fixed.map((f) => html`<div><dt>${f.label}</dt><dd>${refLink(e, f, allFields(d), r.props, r.group)}</dd></div>`)}</dl>` : ''}`;
  }
  else if (b === 'activity') body = activityTable(e, scope ? r.name : undefined, r.name);
  else if (b === 'tags') body = html`<form class="pp-form" data-form="tags" novalidate>${tagRows(Object.entries(r.tags))}<small class="pp-err" id="g-error" role="alert"></small><div class="pp-foot"><button class="pp-btn pp-primary">Save</button></div></form>`;
  else if (b === 'locks') body = html`${locks.length ? table(['Lock name', 'Lock type', 'Scope', ''], locks.map((l) => [l.name, l.level === 'ReadOnly' ? 'Read-only' : 'Delete', l.inherited ? html`${l.from} <span class="pp-tag">Inherited</span>` : 'This resource', l.inherited ? '' : html`<button type="button" class="pp-btn pp-sm" data-do="lock-del" data-name="${l.name}">${icon('trash')}<span>Remove</span><span class="sr-only"> ${l.name}</span></button>`]), 'Locks') : empty('No locks.')}
    <form class="pp-card pp-row" data-form="lock" novalidate><div class="pp-field"><label for="l-name">Lock name</label><input id="l-name" value="" placeholder="keep" autocomplete="off"></div><div class="pp-field"><label for="l-level">Lock type</label><select id="l-level"><option value="CanNotDelete">Delete: can change, can't delete</option><option value="ReadOnly">Read-only: can't change or delete</option></select></div><button class="pp-btn pp-primary" data-t="lock-add">Add lock</button><small class="pp-err" id="l-error" role="alert"></small></form>`;
  else if (b === 'iam') body = html`${table(['Who', 'Role', 'Scope', ''], e.rolesOn(r).map((x) => [x.principal === ME ? `${ME} (you)` : x.principal, x.role, x.inherited ? html`${x.from} <span class="pp-tag">Inherited</span>` : x.from, x.inherited ? '' : html`<button type="button" class="pp-btn pp-sm" data-do="role-del" data-who="${x.principal}" data-role="${x.role}">${icon('trash')}<span>Remove</span><span class="sr-only"> ${x.role} for ${x.principal}</span></button>`]), 'Role assignments')}
    <form class="pp-card pp-row" data-form="role" novalidate><div class="pp-field" data-t="r-who"><label for="r-who">Person, group or app</label><select id="r-who">${e.principals().map((p) => html`<option>${p}</option>`)}</select></div><div class="pp-field" data-t="r-role"><label for="r-role">Role</label><select id="r-role">${e.rolesFor(r).map((p) => html`<option ${p === 'Reader' ? html`selected` : ''}>${p}</option>`)}</select></div><button class="pp-btn pp-primary">Add role assignment</button><small class="pp-err" id="r-error" role="alert"></small></form>`;
  else if (b === 'export') body = html`<div class="pp-bar"><button type="button" class="pp-btn" data-do="copy">Copy Bicep</button></div><pre class="pp-code" id="pp-bicep" tabindex="0" aria-label="Bicep template">${bicepFor(e, r)}</pre><p class="pp-note">Microsoft Learn: ${d.sourceUrl.slice(0, 1).map((u) => html`<a href="${u}" target="_blank" rel="noopener">${d.armType}</a>`)} (checked ${d.lastChecked})</p>`;
  return { title: r.name, body: html`${trail(e, r, path)}<div class="pp-res">
    <nav class="pp-blades" aria-label="${r.name} sections">${grouped(all).map(({ g, items }) => html`${g ? html`<h3>${g}</h3>` : ''}<ul>${items.map((x) => html`<li><a href="${href(e, r, x.id)}" data-t="b-${x.id}" ${x.id === b ? html`aria-current="page"` : ''}>${x.label}</a></li>`)}</ul>`)}</nav>
    <div class="pp-field pp-bladepick"><label for="pp-blade">Section</label><select id="pp-blade">${grouped(all).map(({ g, items }) => { const o = items.map((x) => html`<option value="${href(e, r, x.id)}" ${x.id === b ? html`selected` : ''}>${x.label}</option>`); return g ? html`<optgroup label="${g}">${o}</optgroup>` : o; })}</select></div>
    <div class="pp-blade"><h2 class="pp-sub">${sub}</h2>${body}</div></div>` };
}
