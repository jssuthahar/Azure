/**
 * Addresses and NSG rules for the practice portal. Plain functions with no state, so the
 * tests can check every case. Rules run from the lowest priority number to the highest and
 * stop at the first match, default rules included (Learn: network-security-groups-overview).
 */
export interface Rule { name: string; priority: number; direction: string; access: string; protocol: string; source: string; sourcePort: string; destination: string; port: string }
export interface Flow { direction: 'Inbound' | 'Outbound'; protocol: string; port: number; /** The address at the far end. */ remote: string; /** The VM's own address. Empty when it isn't known. */ local: string }
export interface Verdict { access: 'Allow' | 'Deny'; rule: string; steps: { Priority: string; Rule: string; Action: string; Result: string }[] }

/** The address Azure's load balancer probes come from. */
const PROBE = '168.63.129.16';
export function ipNum(ip: string): number | null {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip.trim());
  if (!m) return null;
  const p = m.slice(1).map(Number);
  return p.some((x) => x > 255) ? null : p.reduce((a, x) => a * 256 + x, 0);
}
export const ipText = (n: number) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join('.');
/** null unless it is a real network address, such as 10.0.1.0/24. */
export function cidr(s: string): { base: number; size: number; bits: number } | null {
  const [ip, b, more] = s.trim().split('/'), base = ipNum(ip), bits = Number(b);
  if (base === null || more !== undefined || !/^\d{1,2}$/.test(b ?? '') || bits > 32) return null;
  const size = 2 ** (32 - bits);
  return base % size ? null : { base, size, bits };
}
export const inCidr = (ip: string, range: string) => { const n = ipNum(ip), c = cidr(range); return n !== null && !!c && n >= c.base && n < c.base + c.size; };
export const contains = (outer: string, inner: string) => { const o = cidr(outer), i = cidr(inner); return !!o && !!i && i.base >= o.base && i.base + i.size <= o.base + o.size; };
export const overlaps = (a: string, b: string) => { const x = cidr(a), y = cidr(b); return !!x && !!y && x.base < y.base + y.size && y.base < x.base + x.size; };
export const isPrivate = (ip: string) => ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'].some((r) => inCidr(ip, r));

export const TAGS = ['VirtualNetwork', 'AzureLoadBalancer', 'Internet'];
const parts = (s: string) => s.split(/[\s,]+/).filter(Boolean);
export const validAddress = (s: string) => parts(s).length > 0 && parts(s).every((x) => x === '*' || TAGS.some((t) => t.toLowerCase() === x.toLowerCase()) || ipNum(x) !== null || cidr(x) !== null);
export const validPorts = (s: string) => parts(s).length > 0 && parts(s).every((x) => { if (x === '*') return true; const m = /^(\d{1,5})(?:-(\d{1,5}))?$/.exec(x); return !!m && Number(m[1]) <= 65535 && (!m[2] || (Number(m[2]) <= 65535 && Number(m[2]) >= Number(m[1]))); });

function addressMatch(rule: string, ip: string, spaces: string[]) {
  const inside = spaces.some((s) => inCidr(ip, s));
  return parts(rule).some((x) => {
    const t = x.toLowerCase();
    if (t === '*' || t === '0.0.0.0/0') return true;
    if (t === 'virtualnetwork') return inside;
    if (t === 'azureloadbalancer') return ip === PROBE;
    if (t === 'internet') return !inside && ip !== PROBE && !isPrivate(ip);
    return ipNum(x) !== null ? x === ip : inCidr(ip, x);
  });
}
const portMatch = (rule: string, port: number) => parts(rule).some((x) => { if (x === '*') return true; const [a, b = a] = x.split('-').map(Number); return port >= a && port <= b; });

/** Walks one NSG's rules. `spaces` are the address ranges the VirtualNetwork tag stands for. */
export function evaluate(rules: Rule[], f: Flow, spaces: string[]): Verdict {
  const steps: Verdict['steps'] = [], [source, destination] = f.direction === 'Inbound' ? [f.remote, f.local] : [f.local, f.remote];
  for (const r of rules.filter((x) => x.direction === f.direction).sort((a, b) => a.priority - b.priority)) {
    // An unknown own address is somewhere in the network, so it only fits rules that don't name one address.
    const own = (rule: string, ip: string) => (ip ? addressMatch(rule, ip, spaces) : /^(\*|virtualnetwork)$/i.test(rule));
    const why = r.protocol !== '*' && r.protocol.toLowerCase() !== f.protocol.toLowerCase() ? `protocol isn't ${r.protocol.toUpperCase()}`
      : !portMatch(r.port, f.port) ? `port isn't ${r.port}`
        : !own(r.source, source) ? `source isn't ${r.source}`
          : !own(r.destination, destination) ? `destination isn't ${r.destination}` : '';
    steps.push({ Priority: String(r.priority), Rule: r.name, Action: r.access, Result: why ? `No match: ${why}` : `Match: ${r.access}, stop here` });
    if (!why) return { access: r.access === 'Allow' ? 'Allow' : 'Deny', rule: r.name, steps };
  }
  return { access: 'Deny', rule: '', steps };
}
