/** Special behaviour for Container Apps: images, ingress and scaling. */
import { NEW, PortalError, type Engine, type Handler, type Result } from '../engine';
import type { ResourceState } from '../store';

const no = (text: string, field: string): Result => ({ ok: false, title: 'Not allowed', text, data: { field } });
/** The images you can run here, and the port each one listens on. */
const IMAGES: Record<string, { port: number; page: string }> = { 'mcr.microsoft.com/k8se/quickstart:latest': { port: 80, page: 'Your container app is running' }, 'registry.practice.example/shop:v1': { port: 8080, page: 'The shop is open' } };
const host = (a: ResourceState) => `${a.name}${a.props.ingress === 'internal' ? '.internal' : ''}.practice.${a.location}.azurecontainerapps.io`;

export const check: Handler = ({ engine, res, params }) => {
  if (params.environment !== NEW && !engine.find('container-env', String(params.environment), res.group) && !engine.find('container-env', String(params.environment))) return no(`The environment '${params.environment}' doesn't exist. Create it first with az containerapp env create.`, 'environment');
  if (Number(params.minReplicas) > Number(params.maxReplicas)) return no('The minimum can\'t be higher than the maximum.', 'minReplicas');
  if (params.ingress && !params.targetPort) return no('Ingress needs a target port.', 'targetPort');
};
export const create: Handler = ({ engine, res, via }) => {
  if (res.props.environment !== NEW) return;
  let n = `env-${res.name}`; for (let i = 2; engine.find('container-env', n, res.group); i++) n = `env-${res.name}-${i}`;
  engine.create({ def: 'container-env', name: n, group: res.group, location: res.location, props: {} }, via!); res.props.environment = n;
};
export const facts: Handler = ({ res }) => ({ ok: true, title: '', text: '', rows: [{ label: 'Application Url', value: res.props.ingress ? `https://${host(res)}` : 'None: ingress is off' }] });
export const envFacts: Handler = ({ engine, res }) => ({ ok: true, title: '', text: '', rows: [{ label: 'Apps', value: String(engine.usersOf(res).length) }] });

export const ingressOn: Handler = ({ res, params }) => {
  res.props.ingress = params.type; res.props.targetPort = Number(params.targetPort);
  return { ok: true, title: 'Ingress is on', text: `${params.type === 'external' ? 'Accepting traffic from anywhere' : 'Limited to the Container Apps environment'}, sent to port ${params.targetPort}.`, rows: [{ fqdn: host(res), external: String(params.type === 'external'), targetPort: String(params.targetPort) }] };
};
export const ingressOff: Handler = ({ res }) => { res.props.ingress = ''; return { ok: true, title: 'Ingress is off', text: `${res.name} has no address now.` }; };

const appOf = (e: Engine, url: string) => { const m = /^https?:\/\/([a-z0-9-]+)(\.internal)?\.practice\.([a-z0-9]+\.)?azurecontainerapps\.io(?:\/.*)?$/i.exec(url.trim()); if (!m) throw new PortalError('Use the Application Url from the overview.', undefined, 'url'); return e.list('container-app').find((a) => a.name.toLowerCase() === m[1].toLowerCase()) ?? null; };
export const open: Handler = ({ engine: e, params }) => {
  const a = appOf(e, String(params.url ?? '')), inside = params.from === 'inside';
  const answer = (status: number, title: string, text: string, why: string): Result => ({ ok: status === 200, title: `${status} ${title}`, text, data: { status, page: status === 200 ? title : `${status} ${title}`, why } });
  const dead = (text: string, why: string): Result => ({ ok: false, title: 'No answer', text, data: { status: 0, page: 'No answer', why } });
  if (!a) return dead('No container app has this name.', 'Copy the Application Url from the overview.');
  if (!a.props.ingress) return dead(`${a.name} has no address.`, 'Ingress is off. Turn it on to let requests in.');
  if (a.props.ingress === 'internal' && !inside) return answer(404, 'Not Found', `${a.name} can't be reached from the internet.`, 'Ingress is limited to the environment. Only apps in the same one can reach it.');
  const i = IMAGES[String(a.props.image)];
  if (Number(a.props.targetPort) !== i.port) return dead(`${a.name} doesn't respond.`, `Ingress sends requests to port ${a.props.targetPort}, but the container listens on port ${i.port}.`);
  return answer(200, i.page, `${a.name} answered.`, Number(a.props.minReplicas) ? 'A replica was ready.' : 'With a minimum of 0, the first request after a quiet time starts a replica, so it takes a little longer.');
};
/** The HTTP rule here adds a replica for every 10 requests at the same time. */
export const replicas: Handler = ({ res, params }) => {
  const q = Math.max(0, Number(params.requests) || 0), lo = Number(res.props.minReplicas), hi = Number(res.props.maxReplicas), n = res.props.ingress ? Math.min(hi, Math.max(lo, Math.ceil(q / 10))) : lo;
  if (!res.props.ingress && !lo) return { ok: false, title: '0 replicas, and no way back', text: 'The app scales to zero and nothing can start it again.', data: { replicas: 0, stuck: true, why: 'There is no ingress and no scale rule. Turn ingress on, or keep at least one replica.' } };
  const short = res.props.ingress && q > hi * 10;
  return { ok: !short, title: `${n} replica${n === 1 ? '' : 's'}`, text: n ? `${q} requests at the same time.` : 'Nobody is asking, so nothing runs.', data: { replicas: n, stuck: false, why: short ? `The maximum is ${hi}, so some requests wait.` : n ? (n === lo && q < lo * 10 ? 'The minimum keeps these running, busy or not, and you pay for them.' : 'One replica for every 10 requests, in this simulator.') : 'No replica, no usage charge. The next request starts one.' } };
};
/** Changes one part of the ingress and keeps the other. */
export const ingressChange: Handler = (c) => { const { type, targetPort } = c.params, p = c.res.props; if (!p.ingress) throw new PortalError(`Ingress is off for ${c.res.name}. Turn it on first.`); if (!type && !targetPort) throw new PortalError('Nothing to update. Add --type or --target-port.'); return ingressOn({ ...c, params: { type: type || p.ingress, targetPort: targetPort || p.targetPort } }); };
/** For labs: who can reach the app. */
export const ingress: Handler = ({ res }) => ({ ok: !!res.props.ingress, title: '', text: '', data: { type: String(res.props.ingress ?? '') } });
