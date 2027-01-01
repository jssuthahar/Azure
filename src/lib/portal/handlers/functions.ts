/** Special behaviour for function apps: sample packages, schedules, keys and what a caller gets. */
import { PortalError, type Engine, type Handler, type Result } from '../engine';
import type { ResourceState } from '../store';

const no = (text: string, field: string): Result => ({ ok: false, title: 'Not allowed', text, data: { field } });
/** The versions offered here (Learn: azure-functions/supported-languages). */
const VERSION: Record<string, string> = { node: '24', python: '3.14', 'dotnet-isolated': '10.0' };
/** The sample packages and the functions in them. Nothing is read from your device. */
const PACKS: Record<string, [name: string, trigger: 'HTTP' | 'Timer'][]> = { 'hello.zip': [['hello', 'HTTP']], 'cleanup.zip': [['cleanup', 'Timer']], 'shop.zip': [['order', 'HTTP'], ['cleanup', 'Timer']] };
const SCHEDULE = 'CLEANUP_SCHEDULE';

const fn = (app: ResourceState, name: unknown) => app.children.find((c) => c.def === 'function' && c.name === name);
const setting = (app: ResourceState, name: string) => app.children.find((c) => c.def === 'setting' && c.name === name)?.props.value;
const disabled = (app: ResourceState, name: string) => /^(true|1)$/i.test(String(setting(app, `AzureWebJobs.${name}.Disabled`) ?? ''));
/** A dummy key, always the same for the same function. */
const keyOf = (e: Engine, app: ResourceState, name: string) => `practice-${e.principalId(`${app.name}/${name}`).slice(-8)}`;

export const check: Handler = ({ engine, res, params }) => {
  if (!engine.find('storage-account', String(params.storage), res.group)) return no(`The storage account must be in the same resource group as the app. '${params.storage}' isn't in '${res.group}'.`, 'storage');
  const v = VERSION[String(params.runtime)];
  if (params.version !== v) return no(`Here, ${params.runtime} runs on version ${v}.`, 'version');
};
export const facts: Handler = ({ res }) => ({ ok: true, title: '', text: '', rows: [{ label: 'Hosting plan', value: 'Flex Consumption' }, { label: 'Deployed', value: String(res.props.package || 'Nothing yet') }] });

/* ---------- actions ---------- */
export const deploy: Handler = ({ res, params }) => {
  const list = PACKS[String(params.package)];
  res.props.package = params.package;
  res.children = [...res.children.filter((c) => c.def !== 'function'), ...list.map(([name, trigger]) => ({ def: 'function', name, props: { trigger }, children: [], created: Date.now() }))];
  const timer = list.some(([, t]) => t === 'Timer');
  return { ok: true, title: 'Deployed', text: `${res.name} now has: ${list.map(([n, t]) => `${n} (${t})`).join(', ')}.${timer ? ` The timer reads its schedule from the app setting ${SCHEDULE}.` : ''}` };
};
export const keys: Handler = ({ engine, res, params }) => {
  const f = fn(res, params.function); if (!f) throw new PortalError('Choose a function.', undefined, 'function');
  return { ok: true, title: `Keys of ${f.name}`, text: 'Callers add the key to the address as ?code=. Treat it like a password.', rows: [{ name: 'default', value: keyOf(engine, res, f.name) }] };
};
export const start: Handler = ({ res }) => ({ ok: true, title: 'Running', text: `${res.name} runs its functions again.` });
export const stop: Handler = ({ res }) => ({ ok: true, title: 'Stopped', text: `No function in ${res.name} runs now, on a request or on a timer.` });

/* ---------- when a timer runs ---------- */
const RANGE: [number, number][] = [[0, 59], [0, 59], [0, 23], [1, 31], [1, 12], [0, 6]];
/** One part of a schedule as the numbers it stands for. null = this simulator can't read it. */
function part(s: string, [lo, hi]: [number, number]): number[] | null {
  const out = new Set<number>();
  for (const p of s.split(',')) {
    const m = /^(?:\*|(\d+)(?:-(\d+))?)(?:\/(\d+))?$/.exec(p); if (!m) return null;
    const from = m[1] === undefined ? lo : Number(m[1]), to = m[2] !== undefined ? Number(m[2]) : m[1] === undefined || m[3] ? hi : from, step = Number(m[3] ?? 1);
    if (from < lo || to > hi || from > to || step < 1) return null;
    for (let i = from; i <= to; i += step) out.add(i);
  }
  return [...out].sort((a, b) => a - b);
}
/** Six parts, seconds first. With five parts the seconds are 0 (Learn: functions-bindings-timer). */
export function nextRuns(text: string, now: Date, want = 3): Date[] | null {
  const raw = text.trim().split(/\s+/), six = raw.length === 5 ? ['0', ...raw] : raw; if (six.length !== 6) return null;
  const sets = six.map((s, i) => part(s, RANGE[i])); if (sets.some((s) => !s)) return null;
  const [sec, min, hour, dom, mon, dow] = sets as number[][], out: Date[] = [];
  for (let d = 0; d < 1500 && out.length < want; d++) {
    const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + d));
    if (!dom.includes(day.getUTCDate()) || !mon.includes(day.getUTCMonth() + 1) || !dow.includes(day.getUTCDay())) continue;
    for (const h of hour) for (const m of min) for (const s of sec) { const t = new Date(day.getTime() + ((h * 60 + m) * 60 + s) * 1000); if (t > now) { out.push(t); if (out.length === want) return out; } }
  }
  return out;
}
const utc = (d: Date) => d.toISOString().slice(0, 16).replace('T', ' ');
export const schedule: Handler = ({ res, params }) => {
  const name = String(params.function ?? ''), f = fn(res, name), bad = (text: string, why: string): Result => ({ ok: false, title: 'It will not run', text, data: { why, runs: 'never' } });
  if (!f) return bad(`There is no function named '${name}' in ${res.name}.`, 'Functions appear when you deploy code.');
  if (f.props.trigger !== 'Timer') return { ok: false, title: 'No schedule', text: `${name} waits for a web request.`, data: { why: 'Only a timer trigger has a schedule.', runs: 'request' } };
  if (res.state === 'stopped') return bad(`${res.name} is stopped.`, 'Start the app first.');
  const s = String(setting(res, SCHEDULE) ?? '');
  if (!s) return bad(`${name} can't find its schedule.`, `The code reads it from the app setting ${SCHEDULE}, and there isn't one with exactly that name.`);
  const next = nextRuns(s, new Date());
  if (!next) return bad(`'${s}' isn't a schedule this simulator can read.`, 'Use six parts: second, minute, hour, day, month, weekday. Example: 0 30 9 * * * is 09:30 every day.');
  if (!next.length) return bad(`'${s}' never matches a date.`, 'Check the day and the month.');
  if (disabled(res, name)) return bad(`${name} is disabled.`, `The app setting AzureWebJobs.${name}.Disabled is true.`);
  const day = next.length > 1 && next[1].getTime() - next[0].getTime() === 864e5 && next[2].getTime() - next[1].getTime() === 864e5, daily = day ? utc(next[0]).slice(11) : '';
  return { ok: true, title: daily ? `Runs every day at ${daily} UTC` : 'It will run', text: 'The next three times:', data: { why: 'Timers use UTC. On the Flex Consumption plan you can\'t change that.', runs: daily ? 'daily' : 'other', daily },
    rows: next.map((d) => ({ UTC: utc(d), 'India (UTC+5:30)': utc(new Date(d.getTime() + 198e5)) })) };
};

/* ---------- a caller ---------- */
export const openUrl: Handler = ({ engine: e, params }) => {
  const m = /^https?:\/\/([a-z0-9-]+)\.azurewebsites\.net\/api\/([\w-]+)\/?(?:\?(.*))?$/i.exec(String(params.url ?? '').trim());
  if (!m) throw new PortalError('Use a function address, such as https://func-hello-0142.azurewebsites.net/api/hello', undefined, 'url');
  const app = e.list('function-app').find((a) => a.name.toLowerCase() === m[1].toLowerCase());
  if (!app) return { ok: false, title: 'Could not resolve host', text: `${m[1]}.azurewebsites.net`, data: { status: 0, why: 'No function app has this name.' } };
  const answer = (status: number, title: string, text: string, why: string): Result => ({ ok: status === 200, title: `${status} ${title}`, text, data: { status, page: `${status} ${title}`, why } });
  const f = app.children.find((c) => c.def === 'function' && c.name.toLowerCase() === m[2].toLowerCase());
  if (app.state === 'stopped') return answer(403, 'This app is stopped', 'The function app is stopped.', 'Start the app.');
  if (!f) return answer(404, 'Not Found', `${app.name} has no function named '${m[2]}'.`, app.props.package ? 'Check the name under Functions.' : 'Nothing is deployed yet.');
  if (f.props.trigger !== 'HTTP') return answer(404, 'Not Found', `${f.name} has no web address.`, 'It runs on a timer, so no request can start it.');
  if (disabled(app, f.name)) return answer(404, 'Not Found', `${f.name} is disabled.`, `The app setting AzureWebJobs.${f.name}.Disabled is true.`);
  if (new URLSearchParams(m[3] ?? '').get('code') !== keyOf(e, app, f.name)) return answer(401, 'Unauthorized', 'The key is missing or wrong.', 'This function asks for a key. Get it with Show function key, then add ?code= and the key to the address.');
  const greet = String(setting(app, 'GREETING') ?? 'Hello from Azure Functions');
  return { ok: true, title: '200 OK', text: f.name === 'order' ? 'Order received.' : greet, data: { status: 200, page: f.name === 'order' ? 'Order received' : greet, why: 'The request started the function. It ran, answered and stopped.', greeting: greet } };
};
/** For labs: does a setting with exactly this name exist? */
export const hasSetting: Handler = ({ res, params }) => ({ ok: setting(res, String(params.name)) !== undefined, title: '', text: '' });
