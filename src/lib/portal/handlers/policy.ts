/** Special behaviour for Azure Policy: what each built-in policy looks at, what it refuses, and what it reports. */
import { allFields, eq, listOf, regionName, type Engine, type Handler, type Result } from '../engine';
import type { ResourceState } from '../store';

const LOCATIONS = 'e56962a6-4747-49cd-b67b-bf8b01975c4c', TAG = '871b6d14-10aa-478d-b590-94f262ecfa99', TAG_VALUE = '1e30110a-5ceb-460c-a204-c1c3969c6d62', SIZES = 'cccc23c7-8427-4f53-ad12-b6a63eb452b3', HTTPS = '404c3081-a854-4457-ae30-26a93ef643f9';
const ID = 'policy-assignment';
const catalog = (e: Engine) => allFields(e.def(ID)).find((f) => f.id === 'policy')!.options!;
const nameOf = (e: Engine, a: ResourceState) => catalog(e).find((o) => o.value === a.props.policy)?.label ?? '';
const mine = (e: Engine, a: ResourceState, r: ResourceState) => !e.isScope(r) && !e.def(r.def).directory && !e.def(r.def).extension && eq(a.group, r.group);
const tag = (r: ResourceState, name: unknown) => Object.entries(r.tags).find(([k]) => eq(k, String(name)))?.[1];

/** undefined = the policy doesn't look at this resource. `bad` says what is wrong with it. */
function judge(e: Engine, a: ResourceState, r: ResourceState): { bad?: string; field: string } | undefined {
  const p = a.props; if (!mine(e, a, r)) return;
  if (p.policy === LOCATIONS) return p.effect === 'Disabled' || r.location === 'global' ? undefined : { field: 'location', bad: listOf(p.locations).includes(r.location) ? undefined : `It is in ${regionName(r.location)}` };
  if (p.policy === TAG) return { field: 'tags', bad: tag(r, p.tagName) === undefined ? `It has no tag ${p.tagName}` : undefined };
  if (p.policy === TAG_VALUE) { const v = tag(r, p.tagName); return { field: 'tags', bad: v === undefined ? `It has no tag ${p.tagName}` : eq(v, String(p.tagValue)) ? undefined : `Its tag ${p.tagName} is ${v || 'empty'}, not ${p.tagValue}` }; }
  if (p.policy === SIZES) return r.def !== 'virtual-machine' ? undefined : { field: 'size', bad: listOf(p.sizes).includes(String(r.props.size)) ? undefined : `Its size is ${r.props.size}` };
  if (p.policy === HTTPS) return r.def !== 'storage-account' || p.effectHttps === 'Disabled' ? undefined : { field: 'secureTransfer', bad: r.props.secureTransfer === false ? 'It accepts requests without HTTPS' : undefined };
}
/** Tag and size policies always deny. The other two let you choose. */
const denies = (a: ResourceState) => a.props.enforcement === 'Default' && (a.props.policy === LOCATIONS ? a.props.effect : a.props.policy === HTTPS ? a.props.effectHttps : 'Deny') === 'Deny';

export const gate: Handler = ({ engine: e, res: a, on }) => {
  const v = on && denies(a) ? judge(e, a, on) : undefined; if (!v?.bad) return;
  return { ok: false, title: 'Disallowed by policy', code: 'RequestDisallowedByPolicy', text: `Resource '${on!.name}' was disallowed by policy. ${v.bad}. Policy assignment: '${a.name}'. Policy definition: '${nameOf(e, a)}'.`, data: { field: v.field } };
};
export const facts: Handler = ({ res }) => ({ ok: true, title: '', text: '', rows: [{ label: 'Scope', value: `${res.group} and every resource in it` }] });

const states = (e: Engine, a: ResourceState) => e.list().flatMap((r) => { const v = judge(e, a, r); return v ? [{ r, bad: v.bad }] : []; });
export const compliance: Handler = ({ engine: e, res: a }) => {
  const all = states(e, a), bad = all.filter((x) => x.bad).length, rows = all.map(({ r, bad: b }) => ({ Resource: r.name, Type: e.def(r.def).name, State: b ? 'Non-compliant' : 'Compliant', Reason: b ?? '' }));
  const data = { total: all.length, bad, why: !all.length ? 'The policy looks at no resource in this group yet.' : !bad ? 'Everything the policy looks at follows the rule.' : denies(a) ? 'The policy refuses new resources like these. It never deletes or repairs the ones that were here before.' : 'The policy only reports. It refuses nothing.' };
  return { ok: !bad, title: bad ? 'Non-compliant' : 'Compliant', text: `${all.length - bad} of ${all.length} resources follow ${nameOf(e, a)}.`, rows, data };
};

/* ---------- commands that belong to no single assignment ---------- */
export const definitions: Handler = ({ engine: e }) => ({ ok: true, title: '', text: '', rows: catalog(e).map((o) => ({ displayName: o.label, name: o.value, policyType: 'BuiltIn', id: `/providers/Microsoft.Authorization/policyDefinitions/${o.value}` })) });
export const stateList: Handler = ({ engine: e, res: g, params }) => ({ ok: true, title: '', text: '', rows: e.list(ID).filter((a) => (!g || eq(a.group, g.name)) && (!params.assignment || eq(a.name, String(params.assignment)))).flatMap((a) => states(e, a).map(({ r, bad }) => ({ complianceState: bad ? 'NonCompliant' : 'Compliant', policyAssignmentName: a.name, policyDefinitionName: String(a.props.policy), resourceGroup: r.group, resourceId: e.armId(r) }))) });
export const scan: Handler = (): Result => ({ ok: true, title: '', text: 'Scan finished. Here the results are always up to date. In Azure a scan can take several minutes.' });
/** For labs: where a resource really is. */
export const place: Handler = ({ res }) => ({ ok: true, title: '', text: '', data: { location: res.location } });
