/** Special behaviour for Cosmos DB: throughput steps, a load test and a partition key check. */
import { type Handler, type Result } from '../engine';
import type { ResourceState } from '../store';

const no = (text: string, field: string): Result => ({ ok: false, title: 'Not allowed', text, data: { field } });
/** "shop/products" → the container. */
const find = (r: ResourceState, path: unknown) => { const [d, c] = String(path ?? '').trim().split('/'); return r.children.find((x) => x.def === 'database' && x.name === d)?.children.find((x) => x.name === c); };
const missing = (path: unknown): Result => ({ ok: false, title: 'Not found', text: `There is no container '${path ?? ''}'.`, data: { why: 'Write the database and the container, such as shop/products.' } });

export const containerGuard: Handler = ({ params }) => { if (Number(params.throughput) % 100) return no('Throughput goes in steps of 100 RU/s.', 'throughput'); };
/** What the app asks for, against what the container may use in a second. */
export const load: Handler = ({ res, params }) => {
  const c = find(res, params.container), need = Math.max(0, Number(params.need) || 0); if (!c) return missing(params.container);
  const has = Number(c.props.throughput), late = need > has ? Math.round((1 - has / need) * 100) : 0;
  return late
    ? { ok: false, title: '429 Request rate too large', text: `About ${late}% of the requests are turned away and must try again.`, code: '429', data: { why: `The app needs ${need} RU/s and the container has ${has}.`, throttled: true } }
    : { ok: true, title: 'All requests answered', text: `${need} of ${has} RU/s used.`, data: { why: has - need >= 400 && has > 400 ? 'It works, but you pay for much more than the app uses.' : 'You pay for the throughput you set, used or not.', throttled: false } };
};
/** Many different values spread the load. A key the app searches by keeps each query in one partition. */
export const spread: Handler = ({ res, params }) => {
  const c = find(res, params.container); if (!c) return missing(params.container);
  const key = String(c.props.partitionKey).slice(1), many = /id$/i.test(key), fits = key.toLowerCase() === String(params.by ?? '').toLowerCase();
  const text = many ? `${key} has many different values, so the data and the load spread out.` : `${key} has only a few different values, so a few partitions carry most of the load.`;
  return { ok: many && fits, title: many && fits ? 'A good partition key' : 'Not a good fit', text, data: { spread: many, oneQuery: fits, why: fits ? `The app searches by ${params.by}, so each search goes to one partition.` : `The app searches by ${params.by}, so each search has to ask every partition.` } };
};
/** For labs: the throughput of a container, and what a database holds. */
export const throughput: Handler = ({ res, params }) => { const c = find(res, params.container); return { ok: !!c, title: '', text: '', data: { value: Number(c?.props.throughput ?? 0) } }; };
export const containers: Handler = ({ res, params }) => { const l = res.children.find((c) => c.def === 'database' && c.name === params.database)?.children ?? []; return { ok: true, title: '', text: '', data: { count: l.length, old: l.some((c) => c.name === 'orders') } }; };
