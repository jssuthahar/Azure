/** Special behaviour for Entra ID users and groups: membership, clean-up and "can this person see it?". */
import { type Engine, type Handler, type Result } from '../engine';
import type { ResourceState } from '../store';

export const memberGuard: Handler = ({ engine, path }) => { if (!engine.people().includes(path!.at(-1)!)) return { ok: false, title: 'Not found', text: `There is no user '${path!.at(-1)}'.`, data: { field: 'name' } }; };
export const groupFacts: Handler = ({ res }) => ({ ok: true, title: '', text: '', rows: [{ label: 'Group type', value: 'Security' }, { label: 'Membership type', value: 'Assigned' }, { label: 'Direct members', value: String(res.children.length) }] });
export const userFacts: Handler = ({ engine, res }) => ({ ok: true, title: '', text: '', rows: [{ label: 'Member of', value: engine.groupsOf(res.name).join(', ') || 'No group' }] });
const dropRoles = (e: Engine, who: string): number => { let n = 0; for (const r of e.state.resources) { const keep = r.roles.filter((x) => x.principal !== who); n += r.roles.length - keep.length; r.roles = keep; } return n; };
const left = (n: number): Result | undefined => (n ? { ok: true, title: 'Roles removed too', text: 'In Azure a role assignment stays behind and shows "Identity not found". This simulator removes it for you.' } : undefined);
export const userRemove: Handler = ({ engine, res }) => {
  for (const g of engine.state.resources) if (engine.def(g.def).directory === 'group') g.children = g.children.filter((c) => c.name !== res.name);
  return left(dropRoles(engine, res.name));
};
export const groupRemove: Handler = ({ engine, res }) => left(dropRoles(engine, `${res.name} (group)`));

/** Walks the same way Azure does: can the person sign in, and does a role reach them? */
export const access: Handler = ({ engine: e, res, params }): Result => {
  const want = String(params.resource ?? '').trim(), t: ResourceState | undefined = e.state.resources.find((r) => !e.def(r.def).directory && r.name.toLowerCase() === want.toLowerCase());
  if (!t) return { ok: false, title: 'Not found', text: want ? `There is no resource or group named '${want}'.` : 'Type the name of a resource or a resource group.', data: { access: 'Deny', via: '', why: 'Check the spelling under All resources.' } };
  const groups = e.groupsOf(res.name), hit = e.rolesOn(t).find((x) => x.principal === res.name || groups.includes(x.principal));
  if (res.props.accountEnabled !== true) return { ok: false, title: 'Cannot sign in', text: `${res.name} is blocked from signing in.`, data: { access: 'Deny', via: '', why: 'Account enabled is off for this user.' } };
  if (!hit) return { ok: false, title: 'No access', text: `${res.name} can't see ${t.name}.`, data: { access: 'Deny', via: '', why: `No role on ${t.name} or its resource group reaches this user${groups.length ? `, not even through ${groups.join(', ')}` : ', and the user is in no group'}.` } };
  const via = hit.principal === res.name ? 'user' : 'group';
  return { ok: true, title: 'Has access', text: `${res.name} has the role ${hit.role} on ${t.name}.`, data: { access: 'Allow', via, role: hit.role, why: `The role was given to ${via === 'user' ? 'this user directly' : hit.principal}${hit.inherited ? ` on ${hit.from}` : ''}.` } };
};
/** For labs: is this user in the group? */
export const hasMember: Handler = ({ res, params }) => ({ ok: res.children.some((c) => c.name === params.user), title: '', text: '' });
