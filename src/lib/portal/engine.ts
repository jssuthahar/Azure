/**
 * The practice portal engine: a small, in-browser Azure Resource Manager.
 * It knows nothing about any single resource. Everything specific comes from
 * src/data/portal/resources/*.json and the named handlers those files point to.
 * Education only: nothing here talks to Azure.
 */
import type { ActionDef, ChildDef, FieldDef, ResourceDef, TestDef } from './schema';
import type { ChildState, Lock, Props, ResourceState, State, Via } from './store';

export const SUBSCRIPTION = { id: '00000000-0000-0000-0000-000000000000', name: 'Practice subscription' };
export const ME = 'you@practice.example';
export const REGIONS: Record<string, string> = {
  centralindia: 'Central India', southeastasia: 'Southeast Asia', eastus: 'East US', westus2: 'West US 2', northeurope: 'North Europe',
  westeurope: 'West Europe', uksouth: 'UK South', australiaeast: 'Australia East', japaneast: 'Japan East', brazilsouth: 'Brazil South',
};
export const ROLES = ['Owner', 'Contributor', 'Reader', 'User Access Administrator'];
export const PEOPLE = ['asha@practice.example', 'daniel@practice.example', 'web-team (group)'];

export class PortalError extends Error { constructor(message: string, public code?: string, public field?: string) { super(message); } }
export interface Problem { field: string; message: string; code?: string }
export interface Result { ok: boolean; title: string; text: string; code?: string; rows?: Record<string, string>[]; data?: Record<string, string | number | boolean> }
export interface Fact { label: string; value: string }
export interface HandlerCtx { engine: Engine; res: ResourceState; params: Props; path?: string[]; via?: Via; /** What an `access` handler is asked about, or what an `after` handler reacts to. */ op?: 'list' | 'read' | 'write' | 'create' | 'delete'; /** What a `gate` handler is asked about: the resource as it would be afterwards. */ on?: ResourceState }
export type Handler = (c: HandlerCtx) => Result | void;

/** The name of a region. Some services, such as alerts, have none. */
export const regionName = (l: string) => REGIONS[l] ?? 'Global';
export const eq = (a = '', b = '') => a.toLowerCase() === b.toLowerCase();
/** Value of a reference field that asks the create form to make the other resource too. */
export const NEW = '(new)';
export const allFields = (d: ResourceDef) => d.tabs.flatMap((t) => t.fields);
export const defaults = (fields: FieldDef[]): Props => Object.fromEntries(fields.filter((f) => f.default !== undefined).map((f) => [f.id, f.default!]));
export const visible = (f: FieldDef, p: Props) => !f.dependsOn || (f.dependsOn.in ? f.dependsOn.in.includes(String(p[f.dependsOn.field])) : f.dependsOn.not === undefined ? p[f.dependsOn.field] === f.dependsOn.equals : p[f.dependsOn.field] !== f.dependsOn.not);
/** The values of a `many` field. */
export const listOf = (v: unknown) => String(v ?? '').split(',').filter(Boolean);
const fill = (s: string, name: string, user = '') => s.replaceAll('{name}', name).replaceAll('{user}', user);

export class Engine {
  /** True while a saved setup is rebuilt: the person who made it already had the access. */
  replay = false;
  /** Tags of the resource being created: what is made with it gets them too. */
  private kin?: Record<string, string>;
  constructor(public defs: Map<string, ResourceDef>, public handlers: Map<string, Handler>, public state: State, private changed: () => void = () => {}) {}

  /* ---------- lookups ---------- */
  def(id: string) { const d = this.defs.get(id); if (!d) throw new PortalError(`Unknown resource type '${id}'.`); return d; }
  /** The type that holds other resources (resource group). */
  get scopeDef() { return [...this.defs.values()].find((d) => d.nameScope === 'subscription')!; }
  isScope(r: ResourceState) { return this.def(r.def).nameScope === 'subscription'; }
  groups() { return this.state.resources.filter((r) => this.isScope(r)); }
  inGroup(name: string) { return this.state.resources.filter((r) => !this.isScope(r) && eq(r.group, name)); }
  list(def?: string) { return this.state.resources.filter((r) => (def ? r.def === def : !this.isScope(r) && !this.def(r.def).directory)); }
  find(def: string, name: string, group?: string) { return this.state.resources.find((r) => r.def === def && eq(r.name, name) && (group === undefined || eq(r.group, group))); }
  need(def: string, name: string, group?: string): ResourceState {
    if (group) this.needGroup(group);
    const r = this.find(def, name, group), d = this.def(def);
    if (r) return r;
    if (d.nameScope === 'subscription') throw new PortalError(`Resource group '${name}' could not be found.`, 'ResourceGroupNotFound');
    throw new PortalError(`The Resource '${d.armType}/${name}'${group ? ` under resource group '${group}'` : ''} was not found.`, 'ResourceNotFound');
  }
  needGroup(name: string): ResourceState { return this.need(this.scopeDef.id, name); }
  armId(r: ResourceState) {
    const sub = `/subscriptions/${SUBSCRIPTION.id}`, label = this.personOf(r);
    if (label) return this.principalId(label);
    return this.isScope(r) ? `${sub}/resourceGroups/${r.name}` : `${sub}/resourceGroups/${r.group}/providers/${this.def(r.def).armType}/${r.name}`;
  }

  /** The resource a reference field points to: the same group first, then the rest of the subscription. */
  target(f: FieldDef, fields: FieldDef[], p: Props, group: string): ResourceState | undefined {
    const from = f.child ? fields.find((x) => x.id === f.child!.of) : f, v = from && p[from.id];
    return v && v !== NEW ? this.find(from!.ref!, String(v), group) ?? this.find(from!.ref!, String(v)) : undefined;
  }
  /** Everything that refers to a resource, or to one item inside it. */
  usersOf(r: ResourceState, item?: string): { res: ResourceState; label: string }[] {
    const out: { res: ResourceState; label: string }[] = [];
    for (const x of this.state.resources) {
      if (x === r) continue;
      const look = (fields: FieldDef[], p: Props, label: string) => { for (const f of fields) if (f.type === 'reference' && !f.createOnly && !!f.child === (item !== undefined) && (item === undefined || p[f.id] === item) && p[f.id] && this.target(f, fields, p, x.group) === r) out.push({ res: x, label }); };
      const d = this.def(x.def), walk = (l: ChildState[], path: string) => l.forEach((c) => { look(this.childDef(d, c.def).fields, c.props, `${path}/${c.name}`); walk(c.children, `${path}/${c.name}`); });
      look(allFields(d), x.props, x.name); walk(x.children, x.name);
    }
    return out;
  }
  private assertUnused(err: { code?: string; text: string } | undefined, name: string, users: { label: string }[]) { if (err && users.length) throw new PortalError(fill(err.text, name, users.map((u) => u.label).join(', ')), err.code); }

  /* ---------- locks and roles: inherited from the resource group ---------- */
  locksOn(r: ResourceState): (Lock & { from: string; inherited: boolean })[] {
    const own = r.locks.map((l) => ({ ...l, from: r.name, inherited: false }));
    const parent = this.isScope(r) ? undefined : this.find(this.scopeDef.id, r.group);
    return [...own, ...(parent?.locks ?? []).map((l) => ({ ...l, from: parent!.name, inherited: true }))];
  }
  rolesOn(r: ResourceState) {
    const parent = this.isScope(r) ? undefined : this.find(this.scopeDef.id, r.group);
    return [
      ...r.roles.map((x) => ({ ...x, from: 'This resource', inherited: false })),
      ...(parent?.roles ?? []).map((x) => ({ ...x, from: parent!.name, inherited: true })),
      { principal: ME, role: 'Owner', from: 'Subscription', inherited: true },
    ];
  }
  /* ---------- who can hold a role ---------- */
  /** Resources that have an identity of their own, by the name a role assignment shows. */
  identityOf(r: ResourceState) { return allFields(this.def(r.def)).some((f) => f.principal && r.props[f.id] === true) ? `${r.name} (app identity)` : ''; }
  principals(): string[] { return [...new Set([ME, ...PEOPLE, ...this.state.resources.map((r) => this.personOf(r) || this.identityOf(r)).filter(Boolean)])]; }
  /** The name under which a directory user or group holds roles. */
  personOf(r: ResourceState) { const k = this.def(r.def).directory; return k === 'user' ? r.name : k === 'group' ? `${r.name} (group)` : ''; }
  /** Everyone who can sign in: no groups and no apps. */
  people() { return [ME, ...PEOPLE.filter((x) => !x.endsWith('(group)')), ...this.state.resources.filter((r) => this.def(r.def).directory === 'user').map((r) => r.name)]; }
  /** The groups a person is in. Their roles count for the person too. */
  groupsOf(who: string) { return this.state.resources.filter((r) => this.def(r.def).directory === 'group' && r.children.some((c) => c.def === 'member' && c.name === who)).map((r) => this.personOf(r)); }
  /** A dummy object ID, always the same for the same name. */
  principalId(who: string) { let h = 2166136261; for (let i = 0; i < who.length; i++) h = Math.imul(h ^ who.charCodeAt(i), 16777619); return `00000000-0000-0000-0000-0000${(h >>> 0).toString(16).padStart(8, '0')}`; }
  /** Roles you can give here. A group offers them all, because they reach everything inside it. */
  rolesFor(r: ResourceState) { return [...ROLES, ...(this.isScope(r) ? [...new Set([...this.defs.values()].flatMap((d) => d.roles))] : this.def(r.def).roles)]; }
  hasRole(r: ResourceState, who: string, roles: string[]) { const all = [who, ...this.groupsOf(who)]; return this.rolesOn(r).some((x) => all.includes(x.principal) && roles.includes(x.role)); }
  assertAccess(r: ResourceState, c: ChildDef, op: 'list' | 'read' | 'write') {
    const no = c.access && !this.replay && this.handler(c.access)({ engine: this, res: r, params: {}, op });
    if (no && !no.ok) throw new PortalError(no.text, no.code);
  }
  /** Options of a `source` field. */
  choices(f: FieldDef, r?: ResourceState): string[] {
    const [kind, of] = (f.source ?? '').split(':');
    return kind === 'principals' ? this.principals() : kind === 'people' ? this.people() : !r ? [] : kind === 'items' ? r.children.filter((c) => c.def === of).map((c) => c.name) : kind === 'prop' ? [String(r.props[of])] : [];
  }
  private assertChoices(r: ResourceState, fields: FieldDef[], p: Props) {
    for (const f of fields) if (f.source && p[f.id] && !this.choices(f, r).includes(String(p[f.id]))) throw new PortalError(`${f.label}: '${p[f.id]}' doesn't exist${f.source === 'principals' ? ' here' : ` in '${r.name}'`}.`, undefined, f.id);
  }
  private blocked(r: ResourceState, what: 'write' | 'delete', locks: { from: string }[]): PortalError {
    const scopes = [...new Set(locks.map((l) => `'${l.from}'`))].join(', ');
    return new PortalError(`The scope '${this.armId(r)}' cannot perform ${what} operation because following scope(s) are locked: ${scopes}. Please remove the lock and try again.`, 'ScopeLocked');
  }
  assertWrite(r: ResourceState) { const l = this.locksOn(r).filter((x) => x.level === 'ReadOnly'); if (l.length) throw this.blocked(r, 'write', l); }
  assertDelete(r: ResourceState) {
    const l: { from: string }[] = this.locksOn(r);
    // One locked resource inside a group stops the whole group from being deleted.
    if (this.isScope(r)) for (const x of this.inGroup(r.name)) if (x.locks.length) l.push({ from: x.name });
    if (l.length) throw this.blocked(r, 'delete', l);
  }

  /* ---------- validation ---------- */
  nameProblem(def: string, name: string, group = ''): Problem | null {
    const d = this.def(def);
    if (!name) return { field: 'name', message: 'Enter a name.' };
    if (!new RegExp(d.nameRule).test(name)) return { field: 'name', message: d.nameError.text, code: d.nameError.code };
    const taken = d.nameScope === 'global' ? d.takenNames.includes(name.toLowerCase()) || !!this.find(def, name) : !!this.find(def, name, d.nameScope === 'subscription' ? undefined : group);
    if (!taken) return null;
    return d.takenError && d.nameScope === 'global'
      ? { field: 'name', message: fill(d.takenError.text, name), code: d.takenError.code }
      : { field: 'name', message: `'${name}' already exists.`, code: 'Conflict' };
  }
  fieldProblems(fields: FieldDef[], p: Props, group = '', bare = false): Problem[] {
    const out: Problem[] = [];
    for (const f of fields) {
      if (!visible(f, p) || f.system) continue;
      const v = p[f.id], bad = (message: string, code?: string) => out.push({ field: f.id, message, code });
      if (v === undefined || v === '') { if (f.required) bad(`${f.label} is required.`); continue; }
      const odd = f.type === 'select' && f.options && (f.many ? listOf(v) : [v]).find((x) => !f.options!.some((o) => o.value === x));
      if (odd) bad(`'${odd}' isn't offered here. Choose ${f.options!.map((o) => o.value).join(', ')}.`);
      if (f.type === 'number' && (Number.isNaN(Number(v)) || Number(v) < (f.validation?.min ?? -Infinity) || Number(v) > (f.validation?.max ?? Infinity))) bad(f.validation?.message ?? 'Enter a number.');
      if (f.validation?.pattern && !new RegExp(f.validation.pattern).test(String(v))) bad(f.validation.message);
      if (f.type === 'reference' && !f.allowNew && !bare) { const t = this.target(f, fields, p, group); if (f.child ? t && !t.children.some((c) => c.def === f.child!.id && c.name === v) : !t) bad(`'${v}' doesn't exist yet. Create it first.`, 'InvalidResourceReference'); }
    }
    return out;
  }
  validate(o: { def: string; name: string; group: string; location: string; props: Props; tags?: Record<string, string> | [string, string][]; newGroup?: boolean; bare?: boolean }): Problem[] {
    const d = this.def(o.def), out: Problem[] = [];
    if (d.nameScope !== 'subscription' && !d.directory) {
      if (!o.group) out.push({ field: 'group', message: 'Choose a resource group, or create one here.' });
      else if (o.newGroup) { const g = this.nameProblem(this.scopeDef.id, o.group); if (g) out.push({ ...g, field: 'group' }); }
      else if (!this.find(this.scopeDef.id, o.group)) out.push({ field: 'group', message: `Resource group '${o.group}' could not be found.`, code: 'ResourceGroupNotFound' });
    }
    const n = this.nameProblem(o.def, o.name, o.group);
    if (n) out.push(n);
    if (!d.directory && !d.globalLocation && !REGIONS[o.location]) out.push({ field: 'location', message: `'${o.location}' isn't a region in this simulator. Try ${Object.keys(REGIONS).slice(0, 4).join(', ')}.`, code: 'LocationNotAvailableForResourceType' });
    out.push(...this.fieldProblems(allFields(d), o.props, o.group, o.bare));
    const draft = this.blank({ ...o, location: d.globalLocation || d.directory ? 'global' : o.location, tags: Array.isArray(o.tags) ? Object.fromEntries(o.tags) : o.tags });
    if (d.hooks.check && !o.bare && !out.length) { const r = this.handler(d.hooks.check)({ engine: this, res: draft, params: o.props }); if (r && !r.ok) out.push({ field: String(r.data?.field ?? 'name'), message: r.text, code: r.code }); }
    if (!o.bare && !out.length) { const r = this.gate(draft); if (r) out.push({ field: String(r.data?.field ?? 'name'), message: r.text, code: r.code }); }
    return out;
  }

  /** Asks everything that may refuse a change, such as a policy. Returns the first refusal. A saved setup is rebuilt without asking. */
  private gate(on: ResourceState): Result | undefined {
    if (this.replay) return;
    for (const g of this.state.resources) { const h = this.def(g.def).hooks.gate, r = h && this.handler(h)({ engine: this, res: g, params: {}, on }); if (r && !r.ok) return r; }
  }
  private assertGate(on: ResourceState) { const r = this.gate(on); if (r) throw new PortalError(r.text, r.code, r.data && String(r.data.field)); }

  /* ---------- operations ---------- */
  /** Runs one operation, writes the activity log and saves, whether it worked or not. */
  private op<T>(op: string, target: string, group: string, via: Via, fn: () => T): T {
    const entry = { at: Date.now(), op, target, group, via };
    try { const r = fn(); this.state.activity.unshift({ ...entry, ok: true }); this.changed(); return r; }
    catch (e) { this.state.activity.unshift({ ...entry, ok: false, detail: (e as PortalError).code ?? (e as Error).message }); this.changed(); throw e; }
  }
  private blank(o: { def: string; name: string; group: string; location: string; props: Props; tags?: Record<string, string> }): ResourceState {
    return { def: o.def, name: o.name, group: o.group, location: o.location, props: o.props, tags: o.tags ?? {}, locks: [], roles: [], children: [], state: this.def(o.def).states?.initial ?? null, meta: {}, created: Date.now() };
  }
  /** `bare` rebuilds a saved resource exactly as it was: no companions, and what it points to may come later. */
  create(o: { def: string; name: string; group?: string; location: string; props?: Props; tags?: Record<string, string> }, via: Via, bare = false): ResourceState {
    const d = this.def(o.def), group = d.directory ? '' : o.group ?? '', tags = o.tags ?? this.kin;
    return this.op(`Create ${d.name.toLowerCase()}`, o.name, group, via, () => {
      const props = this.canon(allFields(d), { ...defaults(allFields(d)), ...o.props }, group);
      const bad = this.validate({ def: o.def, name: o.name, group, location: o.location, props, tags, bare })[0];
      if (bad) throw new PortalError(bad.message, bad.code, bad.field);
      if (!bare) this.assertChoices(this.blank({ def: o.def, name: o.name, group, location: o.location, props }), allFields(d).filter((f) => f.source === 'people'), props);
      const parent = d.nameScope === 'subscription' || d.directory ? undefined : this.needGroup(group);
      if (parent) this.assertWrite(parent);
      const r = this.blank({ def: d.id, name: o.name, group: parent?.name ?? '', location: d.globalLocation || d.directory ? 'global' : o.location, props, tags: { ...tags } }), before = [...this.state.resources];
      this.state.resources.push(r);
      const tidy = () => { for (const f of allFields(d)) if (f.createOnly) delete r.props[f.id]; return r; };
      if (bare) return tidy();
      // All or nothing: if a companion can't be made, none of them stays.
      const kin = this.kin; this.kin = r.tags;
      try { if (d.hooks.create) this.handler(d.hooks.create)({ engine: this, res: r, params: props, via }); } catch (e) { this.state.resources = before; throw e; } finally { this.kin = kin; }
      return tidy();
    });
  }
  /** Names in Azure ignore case, so a reference keeps the spelling of what it points to. */
  private canon(fields: FieldDef[], p: Props, group: string): Props {
    const out = { ...p };
    for (const f of fields) if (f.type === 'reference' && out[f.id]) { const t = this.target(f, fields, out, group), hit = f.child ? t?.children.find((c) => c.def === f.child!.id && eq(c.name, String(out[f.id]))) : t; if (hit) out[f.id] = hit.name; }
    return out;
  }
  private checkChange(fields: FieldDef[], now: Props, patch: Props, group: string) {
    for (const [k, v] of Object.entries(patch)) {
      const f = fields.find((x) => x.id === k);
      if (!f || now[k] === v) continue;
      if (f.editable === false) throw new PortalError(f.changeError?.text ?? `${f.label} can't be changed after creation.`, f.changeError?.code ?? 'PropertyChangeNotAllowed', k);
      if (f.changeGroups && !f.changeGroups.some((g) => g.includes(String(now[k])) && g.includes(String(v)))) throw new PortalError(f.changeError!.text, f.changeError!.code, k);
    }
    const bad = this.fieldProblems(fields, { ...now, ...patch }, group)[0];
    if (bad) throw new PortalError(bad.message, bad.code, bad.field);
  }
  update(r: ResourceState, patch: Props, via: Via) {
    return this.op('Update settings', r.name, r.group || r.name, via, () => { 
      const d = this.def(r.def), next = this.canon(allFields(d), { ...r.props, ...patch }, r.group); patch = Object.fromEntries(Object.keys(patch).map((k) => [k, next[k]]));
      this.assertWrite(r); this.checkChange(allFields(d), r.props, patch, r.group);
      const bad = d.hooks.check && this.handler(d.hooks.check)({ engine: this, res: r, params: next });
      if (bad && !bad.ok) throw new PortalError(bad.text, bad.code, String(bad.data?.field ?? ''));
      this.assertGate({ ...r, props: next });
      Object.assign(r.props, patch); return r;
    });
  }
  /** Returns a note when something was left behind. */
  remove(r: ResourceState, via: Via): Result | undefined {
    let left: Result | undefined;
    this.op(`Delete ${this.def(r.def).name.toLowerCase()}`, r.name, r.group || r.name, via, () => {
      this.assertDelete(r);
      const scope = this.isScope(r), d = this.def(r.def);
      // Things inside the group can use each other. Only a user outside it stops the delete.
      if (scope) for (const x of this.inGroup(r.name)) this.assertUnused(this.def(x.def).inUseError, x.name, this.usersOf(x).filter((u) => !eq(u.res.group, r.name)));
      else this.assertUnused(d.inUseError, r.name, this.usersOf(r));
      const before = this.state.resources;
      this.state.resources = before.filter((x) => x !== r && !(scope && !this.isScope(x) && eq(x.group, r.name)));
      try { left = (d.hooks.remove && this.handler(d.hooks.remove)({ engine: this, res: r, params: r.props, via })) || undefined; } catch (e) { this.state.resources = before; throw e; }
    });
    return left;
  }
  setTags(r: ResourceState, tags: Record<string, string>, via: Via) {
    this.op('Update tags', r.name, r.group || r.name, via, () => {
      for (const k of Object.keys(tags)) if (!k || k.length > 512 || /[<>%&\\?/]/.test(k)) throw new PortalError('Tag names can\'t be empty or use < > % & \\ ? /', 'InvalidTagNameCharacters');
      this.assertWrite(r); this.assertGate({ ...r, tags }); r.tags = tags;
    });
  }
  addLock(r: ResourceState, lock: Lock, via: Via) {
    this.op('Add lock', r.name, r.group || r.name, via, () => {
      if (!lock.name) throw new PortalError('Enter a lock name.', undefined, 'lockName');
      r.locks = [...r.locks.filter((l) => !eq(l.name, lock.name)), lock];
    });
  }
  removeLock(r: ResourceState, name: string, via: Via) {
    this.op('Delete lock', r.name, r.group || r.name, via, () => {
      if (!r.locks.some((l) => eq(l.name, name))) throw new PortalError(`The lock '${name}' was not found on '${r.name}'.`, 'LockNotFound');
      r.locks = r.locks.filter((l) => !eq(l.name, name));
    });
  }
  addRole(r: ResourceState, principal: string, role: string, via: Via) {
    this.op('Add role assignment', r.name, r.group || r.name, via, () => {
      this.assertWrite(r);
      if (r.roles.some((x) => x.principal === principal && x.role === role)) throw new PortalError('The role assignment already exists.', 'RoleAssignmentExists');
      r.roles.push({ principal, role });
    });
  }
  /** Any lock, even CanNotDelete, stops a role assignment from being removed. */
  removeRole(r: ResourceState, principal: string, role: string, via: Via) {
    this.op('Remove role assignment', r.name, r.group || r.name, via, () => {
      const l = this.locksOn(r);
      if (l.length) throw this.blocked(r, 'delete', l);
      r.roles = r.roles.filter((x) => !(x.principal === principal && x.role === role));
    });
  }

  /* ---------- children (containers, blobs, subnets, rules…) ---------- */
  /** Walks names such as ['images', 'logo.png']. Returns the child, its siblings and its definition. */
  child(r: ResourceState, path: string[]): ChildState | undefined {
    let list = r.children, hit: ChildState | undefined;
    for (const n of path) { hit = list.find((c) => c.name === n); if (!hit) return undefined; list = hit.children; }
    return hit;
  }
  childDef(d: ResourceDef, id: string): ChildDef {
    const walk = (l: ChildDef[]): ChildDef | undefined => { for (const c of l) { if (c.id === id) return c; const x = walk(c.children); if (x) return x; } };
    const c = walk(d.children);
    if (!c) throw new PortalError(`Unknown item type '${id}'.`);
    return c;
  }
  private siblings(r: ResourceState, parent: string[]) {
    if (!parent.length) return r.children;
    const p = this.child(r, parent);
    if (!p) throw new PortalError(`'${parent.join('/')}' does not exist.`, 'ResourceNotFound');
    return p.children;
  }
  /** Items of one type, in the order Azure shows them. `all` adds the ones Azure puts there itself. */
  itemsOf(r: ResourceState, c: ChildDef, parent: string[] = [], all = false): ChildState[] {
    const l = this.siblings(r, parent).filter((x) => x.def === c.id);
    if (all) l.push(...c.builtIn.map((x) => ({ def: c.id, name: x.name, props: x.props, children: [], created: 0 })));
    return c.sortBy ? l.sort((a, b) => Number(a.props[c.sortBy!]) - Number(b.props[c.sortBy!])) : l;
  }
  needChild(r: ResourceState, path: string[]) { const c = this.child(r, path); if (!c) throw new PortalError(`'${path.join('/')}' does not exist in '${r.name}'.`, 'ResourceNotFound'); return c; }
  private guard(c: ChildDef, r: ResourceState, params: Props, path: string[]) {
    if (!c.guard) return;
    const g = this.handler(c.guard)({ engine: this, res: r, params, path });
    if (g && !g.ok) throw new PortalError(g.text, g.code, g.data && String(g.data.field));
  }
  /** Lets others react to a change. If they refuse, the change is undone. */
  private after(c: ChildDef, r: ResourceState, x: ChildState, path: string[], op: 'create' | 'delete', via: Via, undo: () => void) {
    if (c.after && !this.replay) try { this.handler(c.after)({ engine: this, res: r, params: x.props, path, op, via }); } catch (e) { undo(); throw e; }
  }
  addChild(r: ResourceState, childId: string, parent: string[], name: string, props: Props, via: Via) {
    const c = this.childDef(this.def(r.def), childId);
    return this.op(`${c.createLabel ?? 'Create'} ${c.name.toLowerCase()}`, `${r.name}/${[...parent, name].join('/')}`, r.group, via, () => {
      if (!new RegExp(c.nameRule).test(name)) throw new PortalError(c.nameError.text, c.nameError.code, 'name');
      const list = this.siblings(r, parent);
      const old = list.find((x) => x.name === name);
      if (old && !c.upsert) throw new PortalError(`'${name}' already exists.`, 'Conflict', 'name');
      if (c.madeBy && !this.replay) throw new PortalError(c.madeBy);
      if (c.planes.create === 'control') this.assertWrite(r);
      this.assertAccess(r, c, 'write');
      const all = this.canon(c.fields, { ...defaults(c.fields), ...old?.props, ...props }, r.group);
      if (c.builtIn.some((x) => eq(x.name, name))) throw new PortalError(`'${name}' is the name of a default ${c.name.toLowerCase()}.`, undefined, 'name');
      const bad = this.fieldProblems(c.fields, all, r.group)[0];
      if (bad) throw new PortalError(bad.message, bad.code, bad.field);
      this.assertChoices(r, c.fields, all);
      this.guard(c, r, all, [...parent, name]);
      if (old) { old.props = all; return old; }
      const x: ChildState = { def: c.id, name, props: all, children: [], created: Date.now() };
      list.push(x);
      this.after(c, r, x, [...parent, name], 'create', via, () => list.splice(list.indexOf(x), 1));
      return x;
    });
  }
  updateChild(r: ResourceState, path: string[], patch: Props, via: Via) {
    return this.op('Update item', `${r.name}/${path.join('/')}`, r.group, via, () => {
      const x = this.needChild(r, path), c = this.childDef(this.def(r.def), x.def);
      if (c.planes.update === 'control') this.assertWrite(r);
      this.assertAccess(r, c, 'write');
      const next = this.canon(c.fields, { ...x.props, ...patch }, r.group); patch = Object.fromEntries(Object.keys(patch).map((k) => [k, next[k]]));
      this.checkChange(c.fields, x.props, patch, r.group);
      this.assertChoices(r, c.fields, next);
      this.guard(c, r, next, path);
      Object.assign(x.props, patch);
      return x;
    });
  }
  removeChild(r: ResourceState, path: string[], via: Via) {
    this.op('Delete item', `${r.name}/${path.join('/')}`, r.group, via, () => {
      const x = this.needChild(r, path), c = this.childDef(this.def(r.def), x.def);
      if (c.planes.delete === 'control') this.assertDelete(r);
      this.assertAccess(r, c, 'write');
      const mates = r.children.filter((y) => this.childDef(this.def(r.def), y.def).fields.some((f) => f.source === `items:${c.id}` && y.props[f.id] === x.name)).map((y) => ({ label: y.name }));
      this.assertUnused(c.inUseError, x.name, [...this.usersOf(r, x.name), ...mates]);
      const list = this.siblings(r, path.slice(0, -1)), at = list.indexOf(x);
      list.splice(at, 1);
      this.after(c, r, x, path, 'delete', via, () => list.splice(at, 0, x));
    });
  }

  /* ---------- actions and tests ---------- */
  handler(name: string) { const h = this.handlers.get(name); if (!h) throw new PortalError(`Handler '${name}' is missing.`); return h; }
  runAction(r: ResourceState, a: ActionDef, params: Props, via: Via): Result {
    return this.op(a.label, r.name, r.group || r.name, via, () => {
      // Actions are POST calls, so a ReadOnly lock stops them even when they only read (list keys).
      if (a.plane === 'control') this.assertWrite(r);
      const p = { ...defaults(a.fields), ...params }, bad = this.fieldProblems(a.fields, p)[0];
      if (bad) throw new PortalError(bad.message, bad.code, bad.field);
      this.assertChoices(r, a.fields, p);
      const move = this.def(r.def).states?.changes.find((c) => c.action === a.id);
      // Azure accepts "start" for something that already runs. Nothing changes.
      if (move && move.to === r.state && !move.from.includes(r.state)) return { ok: true, title: a.label, text: `${r.name} is already in that state. Nothing changed.` };
      if (move && !move.from.includes(r.state!)) throw new PortalError(`'${a.label}' isn't possible while '${r.name}' is ${r.state}.`);
      const was = { ...r.props }, out = this.handler(a.handler)({ engine: this, res: r, params: p, via }) ?? { ok: true, title: a.label, text: 'Done.' };
      if (JSON.stringify(was) !== JSON.stringify(r.props)) try { this.assertGate(r); } catch (e) { r.props = was; throw e; }
      if (move) r.state = move.to;
      return out;
    });
  }
  /** false when the resource is in a state this action doesn't apply to. */
  canRun(r: ResourceState, a: ActionDef) { const m = this.def(r.def).states?.changes.find((c) => c.action === a.id); return !m || m.from.includes(r.state!); }
  /** Lines a handler works out, such as a VM's addresses. */
  factsOf(r: ResourceState): Fact[] { const h = this.def(r.def).hooks.facts, out = h && this.handler(h)({ engine: this, res: r, params: {} }); return (out && (out.rows as unknown as Fact[])) || []; }
  /** Tests look at the environment and never change it. */
  runTest(t: Pick<TestDef, 'handler'>, r: ResourceState, params: Props): Result { return this.handler(t.handler)({ engine: this, res: r, params }) as Result; }

  /* ---------- cost ---------- */
  cost(r: ResourceState) {
    const d = this.def(r.def), one = (c: NonNullable<ChildDef['cost']>, p: Props) => Object.entries(c.multiply).reduce((sum, [k, m]) => sum * (m[k === 'state' ? r.state ?? '' : String(p[k])] ?? 1), c.baseUsd + (c.per ? (Number(p[c.per.field] ?? 0) / c.per.units) * c.per.usd : 0));
    const items = (l: ChildState[]): number => l.reduce((sum, x) => { const c = this.childDef(d, x.def).cost; return sum + (c ? one(c, x.props) : 0) + items(x.children); }, 0);
    return one(d.cost, r.props) + items(r.children ?? []);
  }
  total(group?: string) { return (group ? this.inGroup(group) : this.list()).reduce((s, r) => s + this.cost(r), 0); }

  note(ok: boolean, title: string, text: string) { this.state.notes.unshift({ at: Date.now(), ok, title, text, read: false }); this.changed(); }
  save() { this.changed(); }
}
