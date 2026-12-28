/**
 * AZ-305 "apps" commands for the simulated Cloud Shell (EDUCATION ONLY):
 *
 *   az vm create --priority Spot / --host-group, az vm host group|host create   → arc.spot, arc.host.*
 *   az batch account|pool|job|task …                                           → arc.batch.*
 *   az eventhubs namespace|eventhub|consumer-group create                      → arc.eh.*
 *   az functionapp plan create, create --plan, deployment slot create          → arc.func.*
 *   az apim create --virtual-network (only the tiers that can't)               → arc.refused
 *   az stack group create|list                                                 → arc.stack
 *
 * Only paths no other module knows are claimed; shared paths are guarded with
 * `when`. A refused design emits arc.refused so a lab can check for it.
 * Command and flag names follow Microsoft Learn; output is simplified.
 */
import { SimError, adm, has, lc, many, one, out, req, run, type AdminOut, type Cmd, type Handler, type Parsed, type World } from './kit';

interface Pool { id: string; size: string; dedicated: number; spot: number }
interface State {
  hostGroups: Record<string, { rg: string; fd: number; zone: string; auto: boolean; hosts: { name: string; sku: string }[] }>;
  batch: Record<string, { rg: string; pools: Record<string, Pool>; jobs: Record<string, { pool: string; tasks: string[] }> }>;
  account?: string;
  eh: Record<string, { rg: string; sku: string; hubs: Record<string, { partitions: number; groups: string[] }> }>;
  plans: Record<string, { rg: string; sku: string }>;
  stacks: { name: string; rg: string; aou: string; deny: string }[];
}
const S = (w: World): State => (adm(w).arcApps ??= { hostGroups: {}, batch: {}, eh: {}, plans: {}, stacks: [] });
const RG: [string, string] = ['--resource-group', '-g'];
const NM: [string, string] = ['--name', '-n'];
const rgOf = (p: Parsed, w: World) => w.needRg(one(p, '--resource-group')!).name;
const refuse = (w: World, code: string, msg: string): never => {
  w.emit('arc.refused', { code });
  throw new SimError(msg, code);
};

/* ---------------------------------------------------------- VMs */
const vmCreate: Cmd = {
  when: (p) => has(p, '--priority') || has(p, '--host-group'),
  run: (p, w) => {
    req(p, [RG, NM, ['--image', '']]);
    const name = one(p, '--name')!, size = one(p, '--size') ?? 'Standard_B1s';
    const spot = lc(one(p, '--priority')) === 'spot';
    if (has(p, '--priority') && !['spot', 'regular', 'low'].includes(lc(one(p, '--priority')))) throw new SimError('--priority must be Regular, Spot or Low.', 'InvalidParameter');
    if (spot && /^Standard_B/i.test(size)) refuse(w, 'SpotSizeNotSupported', `${size} is a B-series size, and Azure Spot VMs don't support B-series. Pick a size such as Standard_D2s_v5.`);
    const eviction = lc(one(p, '--eviction-policy') ?? 'Deallocate');
    if (spot && !['deallocate', 'delete'].includes(eviction)) throw new SimError('--eviction-policy must be Deallocate (default) or Delete.', 'InvalidParameter');
    const hgName = one(p, '--host-group');
    let hostName: string | undefined;
    if (hgName) {
      const hg = S(w).hostGroups[lc(hgName)];
      if (!hg) throw new SimError(`Dedicated host group '${hgName}' was not found. Create it with az vm host group create.`, 'ResourceNotFound');
      if (spot) refuse(w, 'SpotOnDedicated', 'A Spot VM uses spare shared capacity, so it cannot be placed on your dedicated host.');
      if ((one(p, '--zone') ?? '') !== hg.zone) refuse(w, 'ZoneMismatch', `The host group is in ${hg.zone ? `zone ${hg.zone}` : 'no zone'}, so the VM must use ${hg.zone ? `--zone ${hg.zone}` : 'no --zone'}.`);
      if (!hg.auto) refuse(w, 'NoAutomaticPlacement', 'This host group does not allow automatic placement. Pick a host with --host, or create the group with --automatic-placement true.');
      const host = hg.hosts.find((h) => /^dsv5-/i.test(h.sku) && /^Standard_D\d+s_v5$/i.test(size));
      if (!host) refuse(w, 'SkuMismatch', `No host in ${hgName} can run ${size}. A host SKU runs one VM series: Dsv5-Type1 runs Standard_D2s_v5, D4s_v5 and so on.`);
      hostName = host!.name;
    }
    const vm = w.createVm({ rg: one(p, '--resource-group')!, name, image: one(p, '--image')!, size, location: one(p, '--location'), zone: one(p, '--zone') }, 'cli');
    Object.assign(vm.props, { priority: spot ? 'Spot' : 'Regular', evictionPolicy: spot ? eviction : undefined, hostGroup: hgName, host: hostName });
    if (spot) w.emit('arc.spot', { name, size, eviction, maxPrice: one(p, '--max-price') ?? '-1' });
    if (hgName) w.emit('arc.host.vm', { name, size, group: hgName, host: hostName });
    return out(p, { id: vm.id, location: vm.location, powerState: 'VM running', resourceGroup: vm.rg, priority: vm.props.priority, evictionPolicy: vm.props.evictionPolicy, host: hostName, note: spot ? 'No SLA. Azure can evict this VM with 30 seconds notice.' : undefined });
  },
};

const hostGroupCreate: Handler = (p, w) => {
  req(p, [RG, NM, ['--platform-fault-domain-count', '']]);
  const rg = rgOf(p, w), name = one(p, '--name')!;
  const fd = Number(one(p, '--platform-fault-domain-count'));
  if (![1, 2, 3].includes(fd)) throw new SimError('--platform-fault-domain-count must be 1, 2 or 3.', 'InvalidParameter');
  const zone = one(p, '--zone') ?? one(p, '-z') ?? '';
  const auto = /^true$/i.test(one(p, '--automatic-placement') ?? 'false');
  S(w).hostGroups[lc(name)] = { rg, fd, zone, auto, hosts: [] };
  w.emit('arc.host.group', { name, fd, zone, auto });
  return out(p, { name, resourceGroup: rg, platformFaultDomainCount: fd, zones: zone ? [zone] : null, supportAutomaticPlacement: auto, provisioningState: 'Succeeded' });
};
const hostCreate: Handler = (p, w) => {
  req(p, [RG, NM, ['--host-group', ''], ['--sku', '']]);
  const hg = S(w).hostGroups[lc(one(p, '--host-group'))];
  if (!hg) throw new SimError(`Dedicated host group '${one(p, '--host-group')}' was not found.`, 'ResourceNotFound');
  const sku = one(p, '--sku')!, name = one(p, '--name')!;
  if (!/-Type\d+$/i.test(sku)) throw new SimError(`'${sku}' is not a dedicated host SKU. Host SKUs name a series and a type, for example Dsv5-Type1.`, 'InvalidParameter');
  const fd = Number(one(p, '--platform-fault-domain') ?? 0);
  if (fd >= hg.fd) throw new SimError(`Fault domain ${fd} is outside the group's ${hg.fd} fault domain(s).`, 'InvalidParameter');
  hg.hosts.push({ name, sku });
  w.emit('arc.host.create', { name, sku, group: one(p, '--host-group'), fd });
  return out(p, { name, sku: { name: sku }, platformFaultDomain: fd, licenseType: one(p, '--license-type') ?? 'None', provisioningState: 'Succeeded', note: 'You pay for the whole physical host, whether or not VMs run on it.' });
};

/* ---------------------------------------------------------- Batch */
const batchNeed = (w: World) => {
  const a = S(w).account && S(w).batch[S(w).account!];
  if (!a) throw new SimError('No Batch account context. Run az batch account login -g <rg> -n <account> first.', 'NotSignedIn');
  return a;
};
const batchAccountCreate: Handler = (p, w) => {
  req(p, [RG, NM]);
  const rg = rgOf(p, w), name = one(p, '--name')!;
  if (!/^[a-z0-9]{3,24}$/.test(name)) throw new SimError('A Batch account name uses 3 to 24 lowercase letters and numbers.', 'InvalidName');
  S(w).batch[name] = { rg, pools: {}, jobs: {} };
  w.emit('arc.batch.account', { name });
  return out(p, { name, resourceGroup: rg, accountEndpoint: `${name}.${one(p, '--location') ?? 'eastus'}.batch.azure.com`, poolAllocationMode: 'BatchService', provisioningState: 'Succeeded' });
};
const batchLogin: Handler = (p, w) => {
  req(p, [RG, NM]);
  const name = one(p, '--name')!;
  if (!S(w).batch[name]) throw new SimError(`Batch account '${name}' was not found.`, 'ResourceNotFound');
  S(w).account = name;
  return { out: '' };
};
const poolCreate: Handler = (p, w) => {
  req(p, [['--id', ''], ['--vm-size', ''], ['--image', ''], ['--node-agent-sku-id', '']]);
  const a = batchNeed(w);
  const id = one(p, '--id')!;
  const dedicated = Number(one(p, '--target-dedicated-nodes') ?? 0), spot = Number(one(p, '--target-low-priority-nodes') ?? 0);
  if (a.pools[id]) throw new SimError(`Pool '${id}' already exists.`, 'PoolExists');
  a.pools[id] = { id, size: one(p, '--vm-size')!, dedicated, spot };
  w.emit('arc.batch.pool', { id, dedicated, spot, size: one(p, '--vm-size') });
  return out(p, { id, vmSize: one(p, '--vm-size'), targetDedicatedNodes: dedicated, targetLowPriorityNodes: spot, allocationState: 'resizing', note: spot ? 'Spot (low-priority) nodes can be taken back at any time. Running tasks are requeued.' : undefined });
};
const jobCreate: Handler = (p, w) => {
  req(p, [['--id', ''], ['--pool-id', '']]);
  const a = batchNeed(w);
  const pool = one(p, '--pool-id')!;
  if (!a.pools[pool]) refuse(w, 'PoolNotFound', `Pool '${pool}' does not exist, so the job would have nowhere to run its tasks.`);
  a.jobs[one(p, '--id')!] = { pool, tasks: [] };
  w.emit('arc.batch.job', { id: one(p, '--id'), pool });
  return out(p, { id: one(p, '--id'), poolInfo: { poolId: pool }, state: 'active' });
};
const taskCreate: Handler = (p, w) => {
  req(p, [['--job-id', ''], ['--task-id', ''], ['--command-line', '']]);
  const a = batchNeed(w);
  const job = a.jobs[one(p, '--job-id')!];
  if (!job) throw new SimError(`Job '${one(p, '--job-id')}' was not found.`, 'JobNotFound');
  job.tasks.push(one(p, '--task-id')!);
  w.emit('arc.batch.task', { job: one(p, '--job-id'), id: one(p, '--task-id'), count: job.tasks.length });
  return out(p, { id: one(p, '--task-id'), commandLine: many(p, '--command-line').join(' '), state: 'active' });
};
const poolShow: Handler = (p, w) => {
  const a = batchNeed(w);
  const pool = a.pools[one(p, '--pool-id') ?? ''];
  if (!pool) throw new SimError(`Pool '${one(p, '--pool-id')}' was not found.`, 'PoolNotFound');
  w.emit('arc.batch.show', { id: pool.id, dedicated: pool.dedicated, spot: pool.spot });
  return out(p, { id: pool.id, vmSize: pool.size, currentDedicatedNodes: pool.dedicated, currentLowPriorityNodes: pool.spot, allocationState: 'steady' });
};

/* ---------------------------------------------------------- Event Hubs */
const ehNs = (w: World, name?: string) => {
  const n = S(w).eh[lc(name)];
  if (!n) throw new SimError(`Event Hubs namespace '${name ?? ''}' was not found.`, 'ResourceNotFound');
  return n;
};
const ehNsCreate: Handler = (p, w) => {
  req(p, [RG, NM]);
  const rg = rgOf(p, w), name = one(p, '--name')!;
  const sku = ['Basic', 'Standard', 'Premium'].find((s) => lc(s) === lc(one(p, '--sku') ?? 'Standard'));
  if (!sku) throw new SimError('--sku must be Basic, Standard or Premium.', 'InvalidSku');
  S(w).eh[lc(name)] = { rg, sku, hubs: {} };
  w.emit('arc.eh.ns', { name, sku });
  return out(p, { name, resourceGroup: rg, sku: { name: sku, tier: sku }, serviceBusEndpoint: `https://${name}.servicebus.windows.net:443/`, provisioningState: 'Succeeded' });
};
const hubCreate: Handler = (p, w) => {
  req(p, [RG, ['--namespace-name', ''], NM]);
  const ns = ehNs(w, one(p, '--namespace-name'));
  const partitions = Number(one(p, '--partition-count') ?? 4);
  const max = ns.sku === 'Premium' ? 100 : 32;
  if (partitions < 1 || partitions > max) refuse(w, 'PartitionCount', `The ${ns.sku} tier allows 1 to ${max} partitions per event hub.`);
  const name = one(p, '--name')!;
  ns.hubs[lc(name)] = { partitions, groups: ['$Default'] };
  w.emit('arc.eh.hub', { name, partitions, sku: ns.sku });
  return out(p, { name, partitionCount: partitions, status: 'Active' });
};
const groupCreate: Handler = (p, w) => {
  req(p, [RG, ['--namespace-name', ''], ['--eventhub-name', ''], NM]);
  const ns = ehNs(w, one(p, '--namespace-name'));
  const hub = ns.hubs[lc(one(p, '--eventhub-name'))];
  if (!hub) throw new SimError(`Event hub '${one(p, '--eventhub-name')}' was not found.`, 'ResourceNotFound');
  const max = ns.sku === 'Basic' ? 1 : ns.sku === 'Standard' ? 20 : 100;
  if (hub.groups.length >= max) refuse(w, 'ConsumerGroupLimit', `The ${ns.sku} tier allows ${max} consumer group${max > 1 ? 's' : ''} per event hub${max === 1 ? ' ($Default only)' : ''}. Each independent reader needs its own, so use Standard or higher.`);
  hub.groups.push(one(p, '--name')!);
  w.emit('arc.eh.group', { hub: one(p, '--eventhub-name'), name: one(p, '--name'), sku: ns.sku });
  return out(p, { name: one(p, '--name'), eventHubName: one(p, '--eventhub-name') });
};

/* ---------------------------------------------------------- Functions plans */
const funcPlanCreate: Handler = (p, w) => {
  req(p, [RG, NM, ['--sku', '']]);
  const rg = rgOf(p, w), name = one(p, '--name')!;
  const sku = one(p, '--sku')!.toUpperCase();
  if (!/^EP[123]$/.test(sku)) throw new SimError('A Functions Premium plan uses --sku EP1, EP2 or EP3.', 'InvalidSku');
  S(w).plans[lc(name)] = { rg, sku };
  w.emit('arc.func.plan', { name, sku });
  return out(p, { name, resourceGroup: rg, sku: { name: sku, tier: 'ElasticPremium' }, provisioningState: 'Succeeded' });
};
const funcOnPlan: Cmd = {
  when: (p) => has(p, '--plan'),
  extra: { '-s': '--storage-account', '-p': '--plan' },
  run: (p, w) => {
    req(p, [RG, NM, ['--storage-account', '-s'], ['--plan', '-p']]);
    const plan = S(w).plans[lc(one(p, '--plan'))];
    if (!plan) throw new SimError(`Premium plan '${one(p, '--plan')}' was not found. Create it with az functionapp plan create.`, 'ResourceNotFound');
    const f = w.createFunctionApp({ rg: one(p, '--resource-group')!, name: one(p, '--name')!, storage: one(p, '--storage-account')!, runtime: one(p, '--runtime') ?? 'python' }, 'cli');
    Object.assign(f.props, { plan: `Premium ${plan.sku}`, settings: {}, published: false, functions: [] });
    w.emit('arc.func.app', { name: f.name, plan: plan.sku });
    return out(p, { name: f.name, kind: 'functionapp,linux', sku: 'ElasticPremium', plan: one(p, '--plan'), note: 'Premium keeps always-ready instances warm and bills for them even when idle.' });
  },
};
const funcSlot: Cmd = {
  extra: { '-s': '--slot' },
  run: (p, w) => {
    req(p, [RG, NM, ['--slot', '-s']]);
    const f = w.res.find((r) => r.type === 'functionapp' && lc(r.name) === lc(one(p, '--name')));
    if (!f) throw new SimError(`Function app '${one(p, '--name')}' was not found.`, 'ResourceNotFound');
    if (/flex/i.test(String(f.props.plan))) refuse(w, 'SlotsNotSupported', 'Deployment slots are not supported on the Flex Consumption plan. If you need slot swaps, host the app on a Premium or Dedicated plan.');
    w.emit('arc.func.slot', { app: f.name, slot: one(p, '--slot') });
    return out(p, { name: `${f.name}/${one(p, '--slot')}`, state: 'Running' });
  },
};

/* ---------------------------------------------------------- API Management networking */
const apimVnet: Cmd = {
  // The service itself is created by the API Management module; this only refuses tiers that can't do it.
  when: (p) => has(p, '--virtual-network') && !/^(developer|premium)$/i.test(one(p, '--sku-name') ?? 'Developer'),
  extra: { '-v': '--virtual-network' },
  run: (p, w) => {
    const sku = one(p, '--sku-name')!;
    return refuse(w, 'ApimVnetTier', `The ${sku} tier can't be injected into a virtual network with --virtual-network. Classic injection needs Developer or Premium; Premium v2 has its own injection, and Standard v2 offers outbound integration only.`);
  },
};

/* ---------------------------------------------------------- Deployment stacks */
const AOU = ['detachAll', 'deleteResources', 'deleteAll'];
const DENY = ['none', 'denyDelete', 'denyWriteAndDelete'];
const stackCreate: Handler = (p, w) => {
  req(p, [RG, NM, ['--template-file', '-f'], ['--action-on-unmanage', '--aou'], ['--deny-settings-mode', '--dm']]);
  const rg = rgOf(p, w), name = one(p, '--name')!;
  const aou = AOU.find((x) => lc(x) === lc(one(p, '--action-on-unmanage')));
  const deny = DENY.find((x) => lc(x) === lc(one(p, '--deny-settings-mode')));
  if (!aou) throw new SimError(`--action-on-unmanage must be one of: ${AOU.join(', ')}.`, 'InvalidParameter');
  if (!deny) throw new SimError(`--deny-settings-mode must be one of: ${DENY.join(', ')}.`, 'InvalidParameter');
  S(w).stacks = S(w).stacks.filter((s) => !(s.name === name && s.rg === rg)).concat({ name, rg, aou, deny });
  w.emit('arc.stack', { name, aou, deny });
  return out(p, { name, resourceGroup: rg, actionOnUnmanage: { resources: aou === 'detachAll' ? 'detach' : 'delete' }, denySettings: { mode: deny }, provisioningState: 'succeeded' });
};
const stackList: Handler = (p, w) => {
  const rows = S(w).stacks.map((s) => ({ Name: s.name, ResourceGroup: s.rg, ActionOnUnmanage: s.aou, DenySettings: s.deny }));
  return out(p, rows, rows, ['Name', 'ResourceGroup', 'ActionOnUnmanage', 'DenySettings']);
};

const TABLE: Record<string, Cmd | Handler> = {
  'vm create': vmCreate,
  'vm host group create': hostGroupCreate,
  'vm host create': hostCreate,
  'batch account create': batchAccountCreate,
  'batch account login': batchLogin,
  'batch pool create': poolCreate,
  'batch pool show': poolShow,
  'batch job create': jobCreate,
  'batch task create': taskCreate,
  'eventhubs namespace create': ehNsCreate,
  'eventhubs eventhub create': hubCreate,
  'eventhubs eventhub consumer-group create': groupCreate,
  'functionapp plan create': funcPlanCreate,
  'functionapp create': funcOnPlan,
  'functionapp deployment slot create': funcSlot,
  'apim create': apimVnet,
  'stack group create': { extra: { '-f': '--template-file' }, run: stackCreate },
  'stack group list': stackList,
};

export const az = (tokens: string[], w: World): AdminOut | null => run(TABLE, tokens, w);
export const shell = (_tokens: string[], _w: World): AdminOut | null => null;
export const COMPLETIONS: string[] = [
  'az vm host group create', 'az vm host create', 'az batch account create', 'az batch pool create', 'az batch job create', 'az batch task create',
  'az eventhubs namespace create', 'az eventhubs eventhub create', 'az functionapp plan create', 'az functionapp deployment slot create', 'az stack group create --action-on-unmanage',
];
