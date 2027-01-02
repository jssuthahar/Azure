/** Special behaviour for Azure DNS: record rules and a lookup. */
import { eq, type Handler, type Result } from '../engine';
import { ipNum } from '../net';

const no = (text: string, field: string): Result => ({ ok: false, title: 'Not allowed', text, data: { field } });
const HOST = /^(?=.{1,253}$)(?:[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9_])?\.)+[a-z0-9-]{2,63}$/i;

export const recordGuard: Handler = ({ params, path }) => {
  const name = path!.at(-1)!;
  if (params.ip !== undefined && ipNum(String(params.ip)) === null) return no('Enter one IPv4 address, such as 203.0.113.20.', 'ip');
  if (params.target === undefined) return;
  if (name === '@') return no('A CNAME record can\'t sit at the top of the domain (@), because the zone\'s own records are there. Use an A record.', 'name');
  if (!HOST.test(String(params.target).replace(/\.$/, ''))) return no('Enter a full name, such as app-shop.azurewebsites.net.', 'target');
};
/** Follows CNAME records inside the zone. Outside it, the other name's owner answers. */
export const lookup: Handler = ({ res, params }) => {
  const asked = String(params.name ?? '').trim().toLowerCase().replace(/\.$/, ''), zone = res.name.toLowerCase();
  const fail = (text: string, why: string): Result => ({ ok: false, title: 'Name not found', text, data: { found: false, answer: '', why } });
  let full = asked;
  for (let hop = 0; hop < 8; hop++) {
    if (full !== zone && !full.endsWith(`.${zone}`)) return hop ? { ok: true, title: 'Found', text: `${asked} is another name for ${full}.`, data: { found: true, answer: full, why: 'That name is in another zone, so its owner gives the address.' } } : fail(`${asked} isn't in this zone.`, `This zone only answers for names that end in ${zone}.`);
    const short = full === zone ? '@' : full.slice(0, -zone.length - 1), at = (n: string) => res.children.find((c) => eq(c.name, n) && c.def !== 'txt-record');
    const exact = res.children.find((c) => eq(c.name, short)), r = exact ? (exact.def === 'txt-record' ? undefined : exact) : at(`*.${short.split('.').slice(1).join('.')}`.replace(/\.$/, '')) ?? (short === '@' ? undefined : at('*'));
    if (!r) {
      const twice = res.children.find((c) => eq(c.name, full) && full !== short);
      return fail(`There is no address for ${full}.`, twice ? `A record is named '${twice.name}', and the zone adds its own name to that: ${twice.name}.${zone}.` : `The zone has no A or CNAME record named '${short}'.`);
    }
    if (r.def === 'a-record') return { ok: true, title: 'Found', text: `${asked} is at ${r.props.ip}.`, data: { found: true, answer: String(r.props.ip), why: hop ? 'A CNAME record led to an A record.' : `The A record '${r.name}' answered.` } };
    full = String(r.props.target).toLowerCase().replace(/\.$/, '');
  }
  return fail(`${asked} never ends.`, 'The CNAME records point at each other in a circle.');
};
/** For labs: does any record still lead to this address? */
export const usesIp: Handler = ({ res, params }) => ({ ok: true, title: '', text: '', data: { used: res.children.some((c) => c.props.ip === params.ip) } });
