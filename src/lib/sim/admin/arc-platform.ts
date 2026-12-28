/**
 * AZ-305 "platform" commands for the simulated Cloud Shell (EDUCATION ONLY):
 * migration and network design choices that no other module knows.
 *
 *   az sql db import                               → arc.sql.import / arc.refused
 *   az network public-ip prefix create             → arc.pipprefix
 *   az network nat gateway create                  → arc.nat / arc.refused
 *   az network express-route create                → arc.er.circuit
 *   az network express-route gateway create        → arc.er.gateway / arc.refused
 *   az network traffic-manager profile create      → arc.tm
 *   az afd profile create                          → arc.afd
 *   az ppg create|show                             → arc.ppg / arc.refused
 *
 * Every refusal emits arc.refused with a short code so labs can check it.
 */
import { SimError, SUB_ID, adm, has, lc, many, one, out, req, run, type AdminOut, type Cmd, type Handler, type Parsed, type World } from './kit';

const RG = '--resource-group';
const g = (p: Parsed) => one(p, RG)!;
const nm = (p: Parsed) => one(p, '--name')!;
const key = (rg: string, n: string) => `${lc(rg)}/${lc(n)}`;
const tail = (s: string) => s.split('/').pop()!;
const arm = (rg: string, type: string, n: string) => `/subscriptions/${SUB_ID}/resourceGroups/${rg}/providers/Microsoft.Network/${type}/${n}`;

interface Data { prefixes: Record<string, string>; circuits: string[] }
const D = (w: World): Data => (adm(w).arcPlatform ??= { prefixes: {}, circuits: [] } as Data);

function refuse(w: World, code: string, message: string): never {
  w.emit('arc.refused', { code });
  throw new SimError(message, code);
}
function pick(v: string | undefined, opts: string[], flag: string) {
  const m = opts.find((o) => lc(o) === lc(v));
  if (!m) throw new SimError(`${flag} must be one of: ${opts.join(', ')}.`, 'InvalidArgumentValue');
  return m;
}

/* ---------------------------------------------------------- database import */
function sqlImport(p: Parsed, w: World): AdminOut {
  req(p, [['--admin-user', '-u'], ['--admin-password', '-p'], ['--storage-key', ''], ['--storage-key-type', ''], ['--storage-uri', ''], [RG, '-g'], ['--server', '-s'], ['--name', '-n']]);
  const servers = (adm(w).secData?.servers ?? {}) as Record<string, { name: string; dbs: Record<string, unknown> }>;
  const s = servers[key(g(p), one(p, '--server')!)];
  if (!s) throw new SimError(`Server '${one(p, '--server')}' was not found in resource group '${g(p)}'. Create it with az sql server create.`, 'ResourceNotFound');
  const uri = one(p, '--storage-uri')!;
  pick(one(p, '--storage-key-type'), ['ManagedIdentity', 'SharedAccessKey', 'StorageAccessKey'], '--storage-key-type');
  if (!/\.bacpac(\?|$)/i.test(uri)) refuse(w, 'BacpacRequired', `Azure SQL Database imports a BACPAC file, not a native backup: ${tail(uri)} can't be imported. Export a BACPAC from the source, or pick SQL Managed Instance or SQL Server on a VM, which restore .bak files.`);
  const db = nm(p);
  s.dbs[lc(db)] = { name: db, objective: 'GP_S_Gen5_2', tde: true };
  w.emit('arc.sql.import', { server: s.name, name: db });
  return out(p, { databaseName: db, serverName: s.name, requestType: 'ImportExisting', status: 'Succeeded', blobUri: uri });
}

/* ------------------------------------------------------------------ egress */
function prefixCreate(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--name', '-n'], ['--length', '']]);
  const rg = w.needRg(g(p));
  const sku = pick(one(p, '--sku') ?? 'Standard', ['Standard', 'StandardV2'], '--sku');
  const length = Number(one(p, '--length'));
  if (!Number.isInteger(length) || length < 28 || length > 31) throw new SimError('--length is the prefix length. This practice shell accepts /28 to /31.', 'InvalidArgumentValue');
  D(w).prefixes[key(rg.name, nm(p))] = sku;
  w.emit('arc.pipprefix', { name: nm(p), sku, length });
  return out(p, { name: nm(p), prefixLength: length, ipPrefix: `20.120.44.0/${length}`, sku: { name: sku }, provisioningState: 'Succeeded' });
}
function natCreate(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--name', '-n']]);
  const rg = w.needRg(g(p));
  const sku = pick(one(p, '--sku') ?? 'Standard', ['Standard', 'StandardV2'], '--sku');
  const pips = many(p, '--public-ip-addresses').map(tail);
  const prefixes = many(p, '--public-ip-prefixes').map(tail);
  if (!pips.length && !prefixes.length) throw new SimError('Give the NAT gateway an address: --public-ip-addresses or --public-ip-prefixes.', 'MissingArgs');
  for (const ip of pips) {
    w.need('pip', rg.name, ip);
    if (sku === 'StandardV2') refuse(w, 'NatPublicIpSkuMismatch', `A StandardV2 NAT gateway needs StandardV2 public IP addresses or prefixes. '${ip}' is a Standard SKU address.`);
  }
  for (const x of prefixes) {
    const s = D(w).prefixes[key(rg.name, x)];
    if (!s) throw new SimError(`Public IP prefix '${x}' was not found in '${rg.name}'.`, 'ResourceNotFound');
    if (s !== sku) refuse(w, 'NatPublicIpSkuMismatch', `A ${sku} NAT gateway needs ${sku} public IP prefixes, and '${x}' is ${s}.`);
  }
  if (sku === 'StandardV2' && has(p, '--zone')) refuse(w, 'NatZoneNotAllowed', 'A StandardV2 NAT gateway is zone redundant already, so --zone does not apply. Remove it.');
  w.emit('arc.nat', { name: nm(p), sku, zone: one(p, '--zone') ?? null });
  return out(p, { name: nm(p), id: arm(rg.name, 'natGateways', nm(p)), sku: { name: sku }, zones: sku === 'StandardV2' ? ['1', '2', '3'] : one(p, '--zone') ? [one(p, '--zone')] : [], publicIpAddresses: pips, publicIpPrefixes: prefixes, provisioningState: 'Succeeded' });
}

/* ------------------------------------------------------------ ExpressRoute */
function circuitCreate(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--name', '-n'], ['--bandwidth', ''], ['--peering-location', ''], ['--provider', '']]);
  const rg = w.needRg(g(p));
  const tier = pick(one(p, '--sku-tier') ?? 'Standard', ['Local', 'Standard', 'Premium'], '--sku-tier');
  const family = pick(one(p, '--sku-family') ?? 'MeteredData', ['MeteredData', 'UnlimitedData'], '--sku-family');
  D(w).circuits.push(nm(p));
  w.emit('arc.er.circuit', { name: nm(p), tier, family, location: one(p, '--peering-location') });
  return out(p, { name: nm(p), id: arm(rg.name, 'expressRouteCircuits', nm(p)), sku: { tier, family }, serviceProviderProvisioningState: 'NotProvisioned', circuitProvisioningState: 'Enabled' }) as AdminOut;
}
function erGatewayCreate(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--name', '-n'], ['--virtual-hub', '']]);
  const rg = w.needRg(g(p));
  const sec = adm(w).secData;
  const hub = sec?.vhubs?.[key(rg.name, tail(one(p, '--virtual-hub')!))];
  if (!hub) throw new SimError(`Virtual hub '${one(p, '--virtual-hub')}' was not found. Create it with az network vhub create.`, 'ResourceNotFound');
  const wan = sec.vwans[key(rg.name, hub.vwan)];
  if (wan?.type === 'Basic') refuse(w, 'BasicVirtualWan', `Virtual WAN '${hub.vwan}' is type Basic, which supports site-to-site VPN only. ExpressRoute needs a Standard virtual WAN.`);
  w.emit('arc.er.gateway', { name: nm(p), hub: hub.name });
  return out(p, { name: nm(p), virtualHub: { id: arm(rg.name, 'virtualHubs', hub.name) }, autoScaleConfiguration: { bounds: { min: Number(one(p, '--min-val') ?? 1) } }, provisioningState: 'Succeeded' });
}

/* ----------------------------------------------------------- global routing */
function tmCreate(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--name', '-n'], ['--routing-method', ''], ['--unique-dns-name', '']]);
  w.needRg(g(p));
  const method = pick(one(p, '--routing-method'), ['Performance', 'Priority', 'Weighted', 'Geographic', 'MultiValue', 'Subnet'], '--routing-method');
  w.emit('arc.tm', { name: nm(p), method });
  return out(p, { TrafficManagerProfile: { name: nm(p), trafficRoutingMethod: method, dnsConfig: { fqdn: `${one(p, '--unique-dns-name')}.trafficmanager.net`, ttl: Number(one(p, '--ttl') ?? 30) }, profileStatus: 'Enabled' } });
}
function afdCreate(p: Parsed, w: World): AdminOut {
  req(p, [['--profile-name', ''], [RG, '-g'], ['--sku', '']]);
  w.needRg(g(p));
  const sku = pick(one(p, '--sku'), ['Standard_AzureFrontDoor', 'Premium_AzureFrontDoor'], '--sku');
  w.emit('arc.afd', { name: one(p, '--profile-name'), sku });
  return out(p, { name: one(p, '--profile-name'), sku: { name: sku }, location: 'Global', provisioningState: 'Succeeded' });
}

/* ------------------------------------------------ proximity placement groups */
interface Ppg { name: string; rg: string; location: string; zone?: string; sizes: string[] }
const ppgs = (w: World): Record<string, Ppg> => (adm(w).arcPpg ??= {});
function ppgCreate(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--name', '-n']]);
  const rg = w.needRg(g(p));
  const zone = one(p, '--zone');
  const sizes = many(p, '--intent-vm-sizes');
  if (zone && !sizes.length) refuse(w, 'PpgZoneNeedsIntent', 'The --zone parameter can only be used together with --intent-vm-sizes. Add the VM sizes you plan to place in the group.');
  const x: Ppg = { name: nm(p), rg: rg.name, location: one(p, '--location') ?? rg.location, zone, sizes };
  ppgs(w)[key(rg.name, x.name)] = x;
  w.emit('arc.ppg', { name: x.name, zone: zone ?? null, sizes });
  return out(p, { name: x.name, location: x.location, proximityPlacementGroupType: 'Standard', zones: zone ? [zone] : null, intent: sizes.length ? { vmSizes: sizes } : null });
}
function ppgShow(p: Parsed, w: World): AdminOut {
  req(p, [[RG, '-g'], ['--name', '-n']]);
  const x = ppgs(w)[key(g(p), nm(p))];
  if (!x) throw new SimError(`Proximity placement group '${nm(p)}' was not found.`, 'ResourceNotFound');
  w.emit('arc.ppg.show', { name: x.name });
  return out(p, { name: x.name, location: x.location, zones: x.zone ? [x.zone] : null, intent: x.sizes.length ? { vmSizes: x.sizes } : null, colocationStatus: { code: 'ProximityPlacementGroupStatus', displayStatus: 'Aligned' } });
}

const TABLE: Record<string, Cmd | Handler> = {
  'sql db import': { run: sqlImport, extra: { '-s': '--server', '-u': '--admin-user', '-p': '--admin-password' } },
  'network public-ip prefix create': prefixCreate,
  'network nat gateway create': natCreate,
  'network express-route create': circuitCreate,
  'network express-route gateway create': erGatewayCreate,
  'network traffic-manager profile create': tmCreate,
  'afd profile create': afdCreate,
  'ppg create': ppgCreate,
  'ppg show': ppgShow,
};

export const az = (tokens: string[], w: World): AdminOut | null => run(TABLE, tokens, w);
export const shell = (_tokens: string[], _w: World): AdminOut | null => null;
export const COMPLETIONS: string[] = Object.keys(TABLE).map((k) => `az ${k}`);
