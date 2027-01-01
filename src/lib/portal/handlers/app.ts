/** Special behaviour for App Service: plan limits, slots, deployments and what a visitor sees. */
import { NEW, PortalError, type Engine, type Handler, type Result } from '../engine';
import type { ResourceState } from '../store';
import { nicCheck } from './network';
import { readAs } from './vault';

const no = (text: string, field: string): Result => ({ ok: false, title: 'Not allowed', text, data: { field } });
/** Instances and slots per tier (Learn: azure-subscription-service-limits). */
const TIER: Record<string, { name: string; max: number; slots: number }> = { F1: { name: 'Free', max: 1, slots: 0 }, B1: { name: 'Basic', max: 3, slots: 0 }, S1: { name: 'Standard', max: 10, slots: 5 }, P0V3: { name: 'Premium v3', max: 30, slots: 20 } };
/** The sample apps you can deploy. Nothing is read from your device. */
const APPS: Record<string, { page: string; needs?: string }> = { 'hello-v1.zip': { page: 'Hello from version 1' }, 'hello-v2.zip': { page: 'Hello from version 2' }, 'shop.zip': { page: 'The shop is open', needs: 'DB_PASSWORD' } };

const planOf = (e: Engine, app: ResourceState) => e.find('app-service-plan', String(app.props.plan), app.group) ?? e.find('app-service-plan', String(app.props.plan));
const appsOn = (e: Engine, plan: ResourceState) => e.list('web-app').filter((a) => planOf(e, a) === plan);
const slotsOf = (a: ResourceState) => a.children.filter((c) => c.def === 'slot');

/* ---------- plan ---------- */
export const planCheck: Handler = ({ engine, res, params }) => {
  const t = TIER[String(params.sku)];
  if (!params.linux) return no('This simulator offers Linux plans only.', 'linux');
  if (Number(params.workers) > t.max) return no(`The ${t.name} tier runs up to ${t.max} instance${t.max > 1 ? 's' : ''}.`, 'workers');
  const busy = appsOn(engine, res).find((a) => slotsOf(a).length > t.slots);
  if (busy) return no(t.slots ? `${busy.name} has more slots than the ${t.name} tier allows.` : `${busy.name} has deployment slots, and the ${t.name} tier has none. Delete the slots first.`, 'sku');
};
export const planFacts: Handler = ({ engine, res }) => ({ ok: true, title: '', text: '', rows: [{ label: 'Apps', value: String(appsOn(engine, res).length) }] });

/** For labs: does this tier have deployment slots? */
export const hasSlots: Handler = ({ res }) => ({ ok: TIER[String(res.props.sku)].slots > 0, title: '', text: '' });

/* ---------- web app ---------- */
export const appCheck: Handler = (c) => {
  if (c.params.plan !== NEW && !planOf(c.engine, { ...c.res, props: c.params })) return no(`The plan '${c.params.plan}' doesn't exist. Create it first with az appservice plan create.`, 'plan');
  return nicCheck(c);
};
export const appCreate: Handler = ({ engine, res, params, via }) => {
  if (res.props.plan !== NEW) return;
  let n = `plan-${res.name}`.slice(0, 60); for (let i = 2; engine.find('app-service-plan', n, res.group); i++) n = `plan-${res.name}`.slice(0, 56) + `-${i}`;
  engine.create({ def: 'app-service-plan', name: n, group: res.group, location: res.location, props: { sku: params.newPlanSku } }, via!); res.props.plan = n;
};
/** Azure deletes the plan with its last app, so it doesn't stay on the bill (Learn: app-service-plan-manage). */
export const appRemove: Handler = ({ engine, res, via }) => {
  const plan = planOf(engine, res);
  if (!plan || appsOn(engine, plan).length) return;
  if (engine.locksOn(plan).length) return { ok: true, title: 'Left behind', text: `${plan.name} has no apps now, but a lock keeps it. It is still billed.` };
  engine.remove(plan, via!);
  return { ok: true, title: 'Plan deleted too', text: `${plan.name} had no other app, so it was deleted as well.` };
};
export const appFacts: Handler = ({ engine, res }) => ({ ok: true, title: '', text: '', rows: [{ label: 'Running', value: String(res.props.package || 'Nothing deployed yet') }, ...(engine.identityOf(res) ? [{ label: 'Identity object ID', value: engine.principalId(engine.identityOf(res)) }] : [])] });
export const slotGuard: Handler = ({ engine, res, path }) => {
  const plan = planOf(engine, res), t = TIER[String(plan?.props.sku)], name = path!.at(-1)!.toLowerCase();
  if (name === 'production') return no("'production' is the app itself. Use another name, such as staging.", 'name');
  if (!t?.slots) return no(`The ${t?.name ?? ''} tier has no deployment slots. Scale ${plan?.name} up to Standard or Premium.`, 'name');
  if (slotsOf(res).filter((s) => s.name !== path!.at(-1)).length >= t.slots) return no(`The ${t.name} tier allows ${t.slots} slots per app.`, 'name');
};

/* ---------- actions ---------- */
const slot = (app: ResourceState, name: unknown) => slotsOf(app).find((s) => s.name === name);
export const deploy: Handler = ({ res, params }) => {
  (params.slot ? slot(res, params.slot)! : res).props.package = params.package;
  const needs = APPS[String(params.package)].needs;
  return { ok: true, title: 'Deployed', text: `${params.package} is in ${params.slot || 'production'}.${needs ? ` It reads its password from the app setting ${needs}.` : ''}` };
};
/** Swaps content. Running it again swaps back, which is the quick way to undo a bad release. */
export const swap: Handler = ({ res, params }) => {
  const s = slot(res, params.slot); if (!s) throw new PortalError('Choose a slot.', undefined, 'slot');
  const live = res.props.package ?? ''; res.props.package = s.props.package ?? ''; s.props.package = live;
  return { ok: true, title: 'Swapped', text: `${res.props.package || 'An empty slot'} is live. ${live || 'Nothing'} moved to ${s.name}. Swap again to go back.` };
};
const identity = (e: Engine, res: ResourceState): Result => { const who = e.identityOf(res); return { ok: true, title: 'App identity', text: 'Give this identity a role on whatever the app needs to reach.', rows: [{ principalId: e.principalId(who), name: who, type: 'SystemAssigned' }] }; };
export const identityOn: Handler = ({ engine, res }) => { res.props.identity = true; return identity(engine, res); };
export const identityShow: Handler = ({ engine, res }) => { if (!engine.identityOf(res)) throw new PortalError(`${res.name} has no identity yet. Turn it on first.`); return identity(engine, res); };
export const start: Handler = ({ res }) => ({ ok: true, title: 'Running', text: `${res.name} answers visitors again.` });
export const stop: Handler = ({ res }) => ({ ok: true, title: 'Stopped', text: `Visitors now get an error 403. The plan ${res.props.plan} is still billed.` });
export const restart: Handler = ({ res }) => ({ ok: true, title: 'Restarted', text: `${res.name} restarted and read its settings again.` });

/* ---------- a visitor ---------- */
/** What the app gets when it reads a setting. A reference that can't be resolved is handed over as it is written (Learn: app-service-key-vault-references). */
function setting(e: Engine, app: ResourceState, name: string, inSlot: boolean): { ok: boolean; from: string; why: string } {
  const s = app.children.find((c) => c.def === 'setting' && c.name === name);
  if (!s || !s.props.value) return { ok: false, from: 'none', why: `The app needs a setting named ${name}, and there isn't one with exactly that name.` };
  const ref = /^@Microsoft\.KeyVault\((.*)\)$/i.exec(String(s.props.value));
  if (!ref) return { ok: true, from: 'setting', why: 'The password sits in the app settings as plain text.' };
  const uri = /^SecretUri=https:\/\/([\w-]+)\.vault\.azure\.net\/secrets\/([\w-]+)\/?$/i.exec(ref[1]), v = uri?.[1] ?? /VaultName=([^;]+)/i.exec(ref[1])?.[1], n = uri?.[2] ?? /SecretName=([^;]+)/i.exec(ref[1])?.[1];
  const bad = (why: string) => ({ ok: false, from: 'Key Vault', why: `The Key Vault reference in ${name} didn't resolve, so the app got the reference text instead of the password. ${why}` });
  if (!v || !n) return bad('Write it as @Microsoft.KeyVault(VaultName=my-vault;SecretName=my-secret).');
  const vault = e.find('key-vault', v.trim()); if (!vault) return bad(`There is no key vault named '${v}'.`);
  if (inSlot) return bad('A slot has its own identity in Azure. This simulator gives one to the app only.');
  const who = e.identityOf(app); if (!who) return bad('The app has no identity yet.');
  const r = readAs(e, vault, who, n.trim()); return r.ok ? { ok: true, from: 'Key Vault', why: 'The password came from Key Vault.' } : bad(String(r.data?.why ?? r.text));
}
export const openSite: Handler = ({ engine: e, params }) => {
  const m = /^(https?):\/\/([a-z0-9-]+)\.azurewebsites\.net(?:\/.*)?$/i.exec(String(params.url ?? '').trim());
  if (!m) throw new PortalError('Use a site address, such as https://app-hello-0142.azurewebsites.net', undefined, 'url');
  const host = m[2].toLowerCase(), all = e.list('web-app'), app = all.find((a) => a.name.toLowerCase() === host) ?? all.find((a) => slotsOf(a).some((s) => `${a.name}-${s.name}`.toLowerCase() === host));
  const answer = (status: number, title: string, text: string, why: string, more = {}): Result => ({ ok: status === 200, title: `${status} ${title}`, text, data: { status, page: status === 200 ? title : `${status} ${title}`, why, ...more } });
  if (!app) return { ok: false, title: 'Could not resolve host', text: `${host}.azurewebsites.net`, data: { status: 0, why: 'No web app has this name.' } };
  const s = slotsOf(app).find((x) => `${app.name}-${x.name}`.toLowerCase() === host), pkg = String((s ?? app).props.package ?? ''), what = APPS[pkg];
  const http = m[1].toLowerCase() === 'http' ? (app.props.httpsOnly ? ' The app sent this visitor from HTTP to HTTPS.' : ' This visit used plain HTTP, so anyone on the way can read it.') : '', info = { package: pkg, https: m[1].toLowerCase() === 'https' || app.props.httpsOnly === true };
  if (!s && app.state === 'stopped') return answer(403, 'This web app is stopped', 'Error 403 - This web app is stopped.', 'Start the app in the portal.', info);
  if (!what) return answer(200, 'Waiting for your content', 'The app runs, but nothing is deployed yet.', `Deploy an app to ${s ? `the slot ${s.name}` : 'see it here'}.`, info);
  const pw = what.needs ? setting(e, app, what.needs, !!s) : null;
  if (pw && !pw.ok) return answer(500, 'Internal Server Error', "The shop can't sign in to its database.", pw.why, { ...info, from: pw.from });
  return answer(200, what.page, `${pkg} answered.`, `${pw?.why ?? `This is what ${s ? `the slot ${s.name}` : 'production'} runs now.`}${http}`, { ...info, ...(pw ? { from: pw.from } : {}) });
};
/** For labs: is this package anywhere in the app? */
export const has: Handler = ({ res, params }) => { const ok = [res, ...slotsOf(res)].some((x) => x.props.package === params.package); return { ok, title: '', text: '' }; };
