/** Special behaviour for Microsoft Foundry. No model runs here: every answer is written by this file, and the screens say so. */
import { eq, regionName, type Engine, type Handler, type Result } from '../engine';
import type { ChildState, ResourceState } from '../store';

const no = (text: string, field: string, code?: string): Result => ({ ok: false, title: 'Not allowed', text, code, data: { field } });
const MODELS: Record<string, { version: string; chat: boolean }> = {
  'gpt-5-mini': { version: '2025-08-07', chat: true }, 'gpt-5.4-mini': { version: '2026-03-17', chat: true }, 'gpt-4.1-mini': { version: '2025-04-14', chat: true }, 'text-embedding-3-small': { version: '1', chat: false },
};
/** Sample quota, in thousands of tokens per minute, for each region, model and deployment type. */
const QUOTA = 100;
const deployments = (r: ResourceState) => r.children.filter((c) => c.def === 'deployment');
const find = (r: ResourceState, name: unknown) => deployments(r).find((c) => eq(c.name, String(name ?? '')));
const used = (e: Engine, r: ResourceState, p: { model?: unknown; sku?: unknown }, except: string) => e.list(r.def).filter((x) => x.location === r.location).flatMap((x) => deployments(x).filter((c) => !(x === r && c.name === except) && c.props.model === p.model && c.props.sku === p.sku)).reduce((n, c) => n + Number(c.props.capacity), 0);

/** Azure gives every Foundry resource an address of its own. */
export const create: Handler = ({ res }) => { if (!res.props.domain) res.props.domain = res.name.toLowerCase(); };
export const facts: Handler = ({ res }) => ({ ok: true, title: '', text: '', rows: [{ label: 'Endpoint', value: `https://${res.props.domain}.services.ai.azure.com/` }] });

export const deployGuard: Handler = ({ engine: e, res, params, path }) => {
  const m = MODELS[String(params.model)]; if (!m) return;
  if (!params.version) params.version = m.version;
  if (params.version !== m.version) return no(`${params.model} has no version '${params.version}' here. Use ${m.version}.`, 'version', 'DeploymentModelNotSupported');
  const taken = used(e, res, params, path!.at(-1)!), want = Number(params.capacity), left = Math.max(0, QUOTA - taken);
  if (want > left) return no(`Not enough quota. ${params.model} (${params.sku}) in ${regionName(res.location)} has ${left}K of ${QUOTA}K tokens per minute left, and you asked for ${want}K.`, 'capacity');
};
export const projectGuard: Handler = ({ res, params, path }) => {
  if (res.props.projects !== true) return no('Project management is off for this resource. Turn it on under Configuration first.', 'name');
  Object.assign(params, { region: res.location, identity: 'SystemAssigned', endpoint: `https://${res.props.domain}.services.ai.azure.com/api/projects/${path!.at(-1)}` });
};
export const agentGuard: Handler = ({ res, params }) => { const d = find(res, params.model); if (d && !MODELS[String(d.props.model)]?.chat) return no(`${d.name} is an embedding model. It turns text into numbers and can't hold a conversation. Choose a chat model.`, 'model'); };

const gone = (name: unknown): Result => ({ ok: false, title: '404 DeploymentNotFound', text: `There is no deployment '${name ?? ''}' in this resource.`, data: { works: false, why: 'An app calls the name of the deployment, not the name of the model.' } });
export const chat: Handler = ({ res, params }) => {
  const d = find(res, params.deployment); if (!d) return gone(params.deployment);
  if (!MODELS[String(d.props.model)]?.chat) return { ok: false, title: '400 OperationNotSupported', text: `${d.name} can't chat.`, data: { works: false, why: `${d.props.model} turns text into numbers for search. Deploy a chat model as well.` } };
  const q = String(params.message ?? '').trim(), tokens = Math.max(1, Math.ceil(q.length / 4));
  return { ok: true, title: `Practice answer from ${d.name}`, text: `Your message reached ${d.props.model}. In Azure, the model would answer it here.`, data: { works: true, model: String(d.props.model), why: `You pay for the tokens you send and the tokens you get back. Your message is about ${tokens} token${tokens === 1 ? '' : 's'}.` } };
};
/** One busy minute. */
export const load: Handler = ({ res, params }) => {
  const d = find(res, params.deployment); if (!d) return gone(params.deployment);
  const calls = Math.max(1, Math.floor(Number(params.calls) || 1)), each = Math.max(1, Math.floor(Number(params.tokens) || 1)), limit = Number(d.props.capacity) * 1000, fit = Math.min(calls, Math.floor(limit / each)), ok = fit === calls;
  return { ok, title: ok ? 'Every call was answered' : '429 Too Many Requests', text: `${fit} of ${calls} calls got an answer. They ask for ${(calls * each).toLocaleString('en')} tokens a minute, and ${d.name} allows ${limit.toLocaleString('en')}.`, data: { works: ok, answered: fit, why: ok ? 'The deployment has enough tokens per minute for this.' : 'The rate limit belongs to the deployment, not to the model. Raise its tokens per minute, send less, or wait and try again.' } };
};

const words = (s: string) => (s.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []).map((w) => w.slice(0, 5));
/** The sentence in the agent's files that shares the most words with the question. */
function search(files: ChildState[], q: string) {
  const want = new Set(words(q)); let best = { n: 0, text: '', file: '' };
  for (const f of files) for (const s of String(f.props.text).split(/(?<=[.!?])\s+/)) { const n = new Set(words(s).filter((w) => want.has(w))).size; if (n > best.n) best = { n, text: s, file: f.name }; }
  return best.n ? best : undefined;
}
export const ask: Handler = ({ res, params }) => {
  const a = res.children.filter((c) => c.def === 'project').flatMap((p) => p.children).find((c) => c.def === 'agent' && eq(c.name, String(params.agent ?? '')));
  const fail = (title: string, text: string, why: string): Result => ({ ok: false, title, text, data: { works: false, grounded: false, why } });
  if (!a) return fail('Agent not found', `No project here has an agent '${params.agent ?? ''}'.`, 'Open a project and look at its agents.');
  if (!find(res, a.props.model)) return fail('The agent has no model', `The deployment ${a.props.model} is gone.`, 'An agent needs a model deployment. Deploy one with that name, or choose another.');
  const files = a.children.filter((c) => c.def === 'file'), q = String(params.question ?? '');
  if (!a.props.fileSearch || !files.length) return { ok: true, title: `Practice answer from ${a.name}`, text: 'The agent answers from what its model learned. It knows nothing about your company.', data: { works: true, grounded: false, why: files.length ? 'It has files, but File search is off.' : a.props.fileSearch ? 'File search is on, but the agent has no files.' : 'Turn on File search and add a file to let it answer from your own facts.' } };
  const hit = search(files, q);
  return hit ? { ok: true, title: `Practice answer from ${a.name}`, text: `${hit.text} (Source: ${hit.file})`, data: { works: true, grounded: true, why: `File search found this sentence in ${hit.file}. An answer that rests on your own files is called grounded.` } }
    : { ok: true, title: `Practice answer from ${a.name}`, text: 'I can\'t find that in my files.', data: { works: true, grounded: false, why: 'None of the files says anything about this. Saying so is better than guessing.' } };
};
/** For labs: where the resource really is. */
export const where: Handler = ({ res }) => ({ ok: true, title: '', text: '', data: { location: res.location } });
