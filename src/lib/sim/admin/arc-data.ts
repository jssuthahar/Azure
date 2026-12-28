/**
 * AZ-305 "data" commands for the simulated Cloud Shell (EDUCATION ONLY): the
 * design choices a database, storage or analytics architect makes. Only claims
 * command paths no other module knows. State lives under adm(w).arcData; SQL
 * servers and databases are read from the SC-500 SQL state (adm(w).secData).
 *
 *   az sql mi create · az sql vm create                    → arc.sql.mi / arc.sql.vm
 *   az sql db update · az sql elastic-pool create|list     → arc.sql.tier / arc.sql.pool
 *   az sql db replica create                               → arc.sql.replica
 *   az sql db classification update · sqlcmd -Q "…"        → arc.sql.class / arc.sql.mask|rls|unmask
 *   az storage table create · az cosmosdb table create     → arc.table
 *   az netappfiles account create · pool create            → arc.anf
 *   az storage container immutability-policy …, legal-hold set → arc.worm / arc.hold
 *   az datafactory …                                       → arc.adf.*
 *   az stream-analytics …                                  → arc.asa.* (Event Hubs commands live in arc-apps.ts)
 *
 * A refused command emits arc.refused with its error code.
 */
import { SimError, SUB_ID, adm, bool, has, lc, one, out, parse, req, run, uuid, type AdminOut, type Cmd, type Parsed, type World } from './kit';

interface Data {
  pools: Record<string, { name: string; max: number }>;
  worm: Record<string, { period: number; locked: boolean; etag: string }>;
  factories: Record<string, { rg: string; irs: string[]; ls: string[]; pipelines: string[] }>;
  anf: string[];
  jobs: Record<string, { rg: string; saql?: string; running: boolean }>;
}
const D = (w: World): Data => (adm(w).arcData ??= { pools: {}, worm: {}, factories: {}, anf: [], jobs: {} } as Data);
const RG: [string, string] = ['--resource-group', '-g'];
const NM: [string, string] = ['--name', '-n'];
const g = (p: Parsed) => one(p, '--resource-group')!;
const nm = (p: Parsed) => one(p, '--name')!;
const pick = (v: string | undefined, opts: string[], flag: string) => {
  const m = opts.find((o) => lc(o) === lc(v));
  if (!m) throw new SimError(`${flag} must be one of: ${opts.join(', ')}.`, 'InvalidArgumentValue');
  return m;
};
const id = (rg: string, provider: string, name: string) => `/subscriptions/${SUB_ID}/resourceGroups/${rg}/providers/${provider}/${name}`;

/* ---------------------------------------------------------------- Azure SQL */
const SQ = { '-s': '--server', '-e': '--edition', '-f': '--family', '-c': '--capacity' };
function sqlServer(w: World, p: Parsed): any {
  req(p, [RG, ['--server', '-s']]);
  const s = adm(w).secData?.servers?.[`${lc(g(p))}/${lc(one(p, '--server'))}`];
  if (!s) throw new SimError(`Server '${one(p, '--server')}' was not found in '${g(p)}'. Create it with az sql server create first.`, 'ResourceNotFound');
  return s;
}
function sqlDb(w: World, p: Parsed, name = nm(p)): { s: any; d: any } {
  const s = sqlServer(w, p);
  const d = s.dbs[lc(name)];
  if (!d) throw new SimError(`Database '${name}' was not found on server '${s.name}'. Create it with az sql db create first.`, 'ResourceNotFound');
  return { s, d };
}
const EDITIONS = ['GeneralPurpose', 'BusinessCritical', 'Hyperscale'];
function dbUpdate(p: Parsed, w: World): AdminOut {
  req(p, [NM]);
  const { s, d } = sqlDb(w, p);
  const next = { edition: d.edition ?? 'GeneralPurpose', model: d.model ?? 'Provisioned', pause: d.pause as number | undefined, readScale: d.readScale ?? 'Disabled', replicas: d.replicas ?? 0, zone: d.zone ?? false, pool: d.pool as string | undefined, capacity: d.capacity ?? 2, backup: d.backup ?? 'Geo' };
  if (has(p, '--edition')) next.edition = pick(one(p, '--edition'), EDITIONS, '--edition');
  if (has(p, '--compute-model')) next.model = pick(one(p, '--compute-model'), ['Provisioned', 'Serverless'], '--compute-model');
  if (has(p, '--capacity')) next.capacity = Number(one(p, '--capacity'));
  if (next.model === 'Serverless' && next.edition === 'BusinessCritical') throw new SimError('The serverless compute tier exists for General Purpose and Hyperscale only. Business Critical is provisioned compute.', 'ProvisioningDisabled');
  if (has(p, '--auto-pause-delay')) {
    if (next.model !== 'Serverless') throw new SimError('--auto-pause-delay applies to the serverless compute tier only.', 'InvalidParameterValue');
    const n = Number(one(p, '--auto-pause-delay'));
    const min = next.edition === 'Hyperscale' ? 60 : 15;
    if (n !== -1 && (!Number.isInteger(n) || n < min || n > 10080)) throw new SimError(`Auto-pause delay must be -1 (off) or ${min} to 10080 minutes for ${next.edition}.`, 'InvalidParameterValue');
    next.pause = n;
  }
  if (has(p, '--zone-redundant')) next.zone = bool(p, '--zone-redundant', true);
  if (has(p, '--backup-storage-redundancy')) next.backup = pick(one(p, '--backup-storage-redundancy'), ['Local', 'Zone', 'Geo', 'GeoZone'], '--backup-storage-redundancy');
  if (has(p, '--ha-replicas') || has(p, '--read-replicas')) {
    const n = Number(one(p, '--ha-replicas', '--read-replicas'));
    if (next.edition !== 'Hyperscale') throw new SimError('You choose the number of high-availability replicas in Hyperscale only. Business Critical manages its own replicas.', 'InvalidParameterValue');
    if (!(n >= 0 && n <= 4)) throw new SimError('Hyperscale allows 0 to 4 high-availability replicas.', 'InvalidParameterValue');
    next.replicas = n;
  }
  if (has(p, '--read-scale')) {
    next.readScale = pick(one(p, '--read-scale'), ['Enabled', 'Disabled'], '--read-scale');
    if (next.readScale === 'Enabled' && next.edition === 'GeneralPurpose') throw new SimError('Read scale-out is not available in General Purpose: it has no readable replica. Use Business Critical, or Hyperscale with at least one replica.', 'ReadScaleNotSupported');
    if (next.readScale === 'Enabled' && next.edition === 'Hyperscale' && next.replicas < 1) throw new SimError('Hyperscale needs at least one high-availability replica before reads can go to a secondary.', 'ReadScaleNotSupported');
  }
  if (has(p, '--elastic-pool')) {
    const pool = one(p, '--elastic-pool')!;
    if (!D(w).pools[`${lc(s.name)}/${lc(pool)}`]) throw new SimError(`Elastic pool '${pool}' was not found on server '${s.name}'. A pool and its databases share one server.`, 'ElasticPoolNotFound');
    next.pool = pool;
  }
  Object.assign(d, next);
  w.emit('arc.sql.tier', { server: s.name, db: d.name, ...next });
  return out(p, { name: d.name, edition: next.edition, computeModel: next.model, capacity: next.capacity, autoPauseDelay: next.pause, readScale: next.readScale, highAvailabilityReplicaCount: next.replicas, zoneRedundant: next.zone, elasticPoolName: next.pool, requestedBackupStorageRedundancy: next.backup });
}
function poolCreate(p: Parsed, w: World): AdminOut {
  req(p, [NM]);
  const s = sqlServer(w, p);
  const edition = pick(one(p, '--edition') ?? 'GeneralPurpose', EDITIONS, '--edition');
  const capacity = Number(one(p, '--capacity') ?? 2);
  const max = Number(one(p, '--db-max-capacity') ?? capacity);
  if (max > capacity) throw new SimError(`A database can't use more than the whole pool: --db-max-capacity ${max} is larger than --capacity ${capacity}.`, 'ElasticPoolInconsistentDtuGuarantees');
  D(w).pools[`${lc(s.name)}/${lc(nm(p))}`] = { name: nm(p), max };
  w.emit('arc.sql.pool', { server: s.name, name: nm(p), edition, capacity, max });
  return out(p, { name: nm(p), edition, sku: { capacity }, perDatabaseSettings: { maxCapacity: max, minCapacity: Number(one(p, '--db-min-capacity') ?? 0) } });
}
function replicaCreate(p: Parsed, w: World): AdminOut {
  req(p, [NM, ['--partner-server', '']]);
  const { s, d } = sqlDb(w, p);
  const type = pick(one(p, '--secondary-type') ?? 'Geo', ['Geo', 'Named'], '--secondary-type');
  const partnerDb = one(p, '--partner-database') ?? d.name;
  if (type === 'Named') {
    if ((d.edition ?? 'GeneralPurpose') !== 'Hyperscale') throw new SimError(`Named replicas exist in Hyperscale only. '${d.name}' is ${d.edition ?? 'GeneralPurpose'}.`, 'NamedReplicaNotSupported');
    if (lc(partnerDb) === lc(d.name) && lc(one(p, '--partner-server')) === lc(s.name)) throw new SimError('A named replica on the same server needs a different name. Add --partner-database.', 'InvalidParameterValue');
  }
  w.emit('arc.sql.replica', { server: s.name, db: d.name, type, partnerDb });
  return out(p, { role: 'Primary', partnerServer: one(p, '--partner-server'), partnerDatabase: partnerDb, secondaryType: type, replicationState: 'CATCH_UP' });
}
function miCreate(p: Parsed, w: World): AdminOut {
  req(p, [NM, RG, ['--subnet', '']]);
  const edition = pick(one(p, '--edition') ?? 'GeneralPurpose', ['GeneralPurpose', 'BusinessCritical'], '--edition');
  if (has(p, '--vnet-name')) w.need('vnet', g(p), one(p, '--vnet-name')!);
  const gpv2 = bool(p, '--gpv2', false);
  w.emit('arc.sql.mi', { name: nm(p), rg: g(p), edition, gpv2 });
  return out(p, { name: nm(p), id: id(g(p), 'Microsoft.Sql', `managedInstances/${nm(p)}`), sku: { tier: edition }, isGeneralPurposeV2: gpv2, vCores: Number(one(p, '--capacity') ?? 4), subnetId: one(p, '--subnet'), state: 'Ready' });
}
function sqlVm(p: Parsed, w: World): AdminOut {
  req(p, [NM, RG]);
  const vm = w.res.find((r) => r.type === 'vm' && lc(r.name) === lc(nm(p)) && lc(r.rg) === lc(g(p)));
  if (!vm) throw new SimError(`There is no virtual machine '${nm(p)}' in '${g(p)}'. A SQL virtual machine resource registers a VM that already exists, with the same name.`, 'ResourceNotFound');
  const license = pick(one(p, '--license-type') ?? 'PAYG', ['PAYG', 'AHUB', 'DR'], '--license-type');
  w.emit('arc.sql.vm', { name: vm.name, rg: vm.rg, license });
  return out(p, { name: vm.name, sqlServerLicenseType: license, sqlManagement: one(p, '--sql-mgmt-type') ?? 'Full', provisioningState: 'Succeeded' });
}
function classify(p: Parsed, w: World): AdminOut {
  req(p, [NM, ['--schema', ''], ['--table', ''], ['--column', '']]);
  const { s, d } = sqlDb(w, p);
  const info = one(p, '--information-type'), label = one(p, '--label');
  if (!info && !label) throw new SimError('Give a --label, an --information-type, or both.', 'MissingArgs');
  w.emit('arc.sql.class', { server: s.name, db: d.name, table: one(p, '--table'), column: one(p, '--column'), label });
  return out(p, { schema: one(p, '--schema'), table: one(p, '--table'), column: one(p, '--column'), informationType: info, labelName: label });
}

/** `sqlcmd -S <server>.database.windows.net -d <db> -G -Q "<T-SQL>"`: only the data protection statements. */
function sqlcmd(tokens: string[], w: World): AdminOut {
  const arg = (f: string) => { const i = tokens.indexOf(f); return i >= 0 ? tokens[i + 1] : undefined; };
  const host = arg('-S'), db = arg('-d'), q = arg('-Q');
  w.emit('cli', { command: 'sqlcmd', path: 'sqlcmd', line: tokens.join(' ') });
  if (!host || !db || !q) return { error: 'Usage: sqlcmd -S <server>.database.windows.net -d <database> -G -Q "<T-SQL>"' };
  const server = lc(host.replace(/\.database\.windows\.net.*$/i, ''));
  const s: any = Object.values(adm(w).secData?.servers ?? {}).find((x: any) => lc(x.name) === server);
  if (!s?.dbs[lc(db)]) return { error: `Sqlcmd: Error: Cannot open database "${db}" on ${host}. Check the server and database names.` };
  if (/\bMASKED\s+WITH\s*\(/i.test(q)) { w.emit('arc.sql.mask', { db }); return { out: 'Commands completed successfully. Users without UNMASK now see masked values. Server admins still see everything.' }; }
  if (/CREATE\s+SECURITY\s+POLICY/i.test(q)) {
    if (!/PREDICATE/i.test(q)) return { error: 'Msg 102: A security policy needs a FILTER or BLOCK PREDICATE.' };
    w.emit('arc.sql.rls', { db }); return { out: 'Commands completed successfully. Each query now returns only the rows the predicate allows.' };
  }
  if (/GRANT\s+UNMASK/i.test(q)) { w.emit('arc.sql.unmask', { db }); return { out: 'Commands completed successfully.' }; }
  return { error: 'This practice sqlcmd understands ADD MASKED WITH, CREATE SECURITY POLICY and GRANT UNMASK.' };
}

/* ----------------------------------------------------- tables, files, WORM */
function storageTable(p: Parsed, w: World): AdminOut {
  req(p, [NM, ['--account-name', '']]);
  const st = w.storageByName(one(p, '--account-name')!);
  w.emit('arc.table', { kind: 'storage', account: st.name, name: nm(p) });
  return out(p, { created: true });
}
function cosmosTable(p: Parsed, w: World): AdminOut {
  req(p, [NM, RG, ['--account-name', '']]);
  const a = w.need('cosmos', g(p), one(p, '--account-name')!);
  if (!((a.props as any).capabilities ?? []).some((c: string) => /EnableTable/i.test(c))) throw new SimError(`Account '${a.name}' uses the API for NoSQL. The API is fixed when the account is created: make a new account with --capabilities EnableTable.`, 'ApiMismatch');
  w.emit('arc.table', { kind: 'cosmos', account: a.name, name: nm(p) });
  return out(p, { name: nm(p), resource: { id: nm(p) } });
}
function anfAccount(p: Parsed, w: World): AdminOut {
  req(p, [['--account-name', '-a'], RG]);
  const n = one(p, '--account-name', '--name')!;
  D(w).anf.push(lc(n));
  w.emit('arc.anf', { kind: 'account', name: n });
  return out(p, { name: n, provisioningState: 'Succeeded' });
}
function anfPool(p: Parsed, w: World): AdminOut {
  req(p, [['--account-name', '-a'], RG, ['--pool-name', '-p'], ['--service-level', ''], ['--size', '']]);
  if (!D(w).anf.includes(lc(one(p, '--account-name')))) throw new SimError(`NetApp account '${one(p, '--account-name')}' was not found.`, 'ResourceNotFound');
  const level = pick(one(p, '--service-level'), ['Standard', 'Premium', 'Ultra', 'Flexible'], '--service-level');
  w.emit('arc.anf', { kind: 'pool', name: one(p, '--pool-name'), level });
  return out(p, { name: one(p, '--pool-name'), serviceLevel: level, size: one(p, '--size'), provisioningState: 'Succeeded' });
}
const WK = (p: Parsed) => `${lc(one(p, '--account-name'))}/${lc(one(p, '--container-name'))}`;
const worm = (verb: 'create' | 'extend' | 'lock' | 'delete') => (p: Parsed, w: World): AdminOut => {
  req(p, [['--account-name', ''], ['--container-name', '-c']]);
  w.storageByName(one(p, '--account-name')!);
  const cur = D(w).worm[WK(p)];
  if (verb === 'create') {
    req(p, [['--period', '']]);
    const period = Number(one(p, '--period'));
    if (cur?.locked) throw new SimError('The retention policy is locked. It can only be extended, never replaced or shortened.', 'ContainerImmutabilityPolicyFailure');
    D(w).worm[WK(p)] = { period, locked: false, etag: `"0x${uuid().slice(0, 8)}"` };
  } else {
    if (!cur) throw new SimError('No immutability policy on this container.', 'ImmutabilityPolicyNotFound');
    if (verb === 'lock') cur.locked = true;
    if (verb === 'delete') {
      if (cur.locked) throw new SimError('A locked time-based retention policy can\'t be deleted, not even by the subscription owner.', 'ContainerImmutabilityPolicyFailure');
      delete D(w).worm[WK(p)];
    }
    if (verb === 'extend') {
      const period = Number(one(p, '--period'));
      if (!cur.locked) throw new SimError('Extend applies to a locked policy. Change an unlocked one with create.', 'ContainerImmutabilityPolicyFailure');
      if (!(period > cur.period)) throw new SimError(`A locked policy can only get longer. ${period} days is not more than ${cur.period}.`, 'ContainerImmutabilityPolicyFailure');
      cur.period = period;
    }
  }
  const x = D(w).worm[WK(p)];
  w.emit('arc.worm', { verb, account: one(p, '--account-name'), container: one(p, '--container-name'), period: x?.period, locked: !!x?.locked });
  return out(p, x ? { immutabilityPeriodSinceCreationInDays: x.period, state: x.locked ? 'Locked' : 'Unlocked', etag: x.etag } : {});
};
function legalHold(p: Parsed, w: World): AdminOut {
  req(p, [['--account-name', ''], ['--container-name', '-c'], ['--tags', '']]);
  w.storageByName(one(p, '--account-name')!);
  w.emit('arc.hold', { account: one(p, '--account-name'), container: one(p, '--container-name') });
  return out(p, { hasLegalHold: true, tags: p.flags['--tags'] });
}

/* ------------------------------------------------------------- integration */
const factory = (w: World, p: Parsed) => {
  req(p, [['--factory-name', ''], RG]);
  const f = D(w).factories[lc(one(p, '--factory-name'))];
  if (!f) throw new SimError(`Data factory '${one(p, '--factory-name')}' was not found.`, 'ResourceNotFound');
  return f;
};
function adfCreate(p: Parsed, w: World): AdminOut {
  req(p, [RG, ['--factory-name', '']]);
  const n = one(p, '--factory-name', '--name')!;
  D(w).factories[lc(n)] = { rg: g(p), irs: [], ls: [], pipelines: [] };
  w.emit('arc.adf.create', { name: n });
  return out(p, { name: n, provisioningState: 'Succeeded' });
}
function adfIr(p: Parsed, w: World): AdminOut {
  const f = factory(w, p);
  const n = one(p, '--integration-runtime-name', '--name');
  if (!n) throw new SimError('the following arguments are required: --integration-runtime-name/--name/-n', 'MissingArgs');
  f.irs.push(lc(n));
  w.emit('arc.adf.ir', { name: n });
  return out(p, { name: n, properties: { type: 'SelfHosted' }, note: 'Install the runtime on a machine that can reach the data, then register it with an authentication key.' });
}
function adfLs(p: Parsed, w: World): AdminOut {
  const f = factory(w, p);
  const n = one(p, '--linked-service-name', '--name');
  const body = one(p, '--properties');
  if (!n || !body) throw new SimError('the following arguments are required: --linked-service-name/--name and --properties', 'MissingArgs');
  let j: any;
  try { j = JSON.parse(body); } catch { throw new SimError('--properties must be JSON, wrapped in single quotes.', 'InvalidArgumentValue'); }
  const via = j.connectVia?.referenceName;
  if (j.type === 'SqlServer' && !via) throw new SimError('This SQL Server is inside your network. The Azure integration runtime runs in Azure and can\'t reach it. Create a self-hosted integration runtime and name it in connectVia.', 'SqlServerUnreachable');
  if (via && !f.irs.includes(lc(via))) throw new SimError(`Integration runtime '${via}' does not exist in this factory.`, 'IntegrationRuntimeNotFound');
  f.ls.push(lc(n));
  w.emit('arc.adf.ls', { name: n, type: j.type, via });
  return out(p, { name: n, properties: j });
}
function adfPipeline(p: Parsed, w: World): AdminOut {
  const f = factory(w, p);
  const n = one(p, '--name', '--pipeline-name');
  if (!n || !one(p, '--pipeline')) throw new SimError('the following arguments are required: --name and --pipeline', 'MissingArgs');
  if (f.ls.length < 2) throw new SimError('A copy activity needs a source and a sink. Create both linked services first.', 'LinkedServiceNotFound');
  f.pipelines.push(lc(n));
  w.emit('arc.adf.pipeline', { name: n });
  return out(p, { name: n });
}
function adfRun(p: Parsed, w: World): AdminOut {
  const f = factory(w, p);
  const n = one(p, '--name', '--pipeline-name')!;
  if (!f.pipelines.includes(lc(n))) throw new SimError(`Pipeline '${n}' was not found.`, 'PipelineNotFound');
  w.emit('arc.adf.run', { name: n });
  return out(p, { runId: uuid() });
}

/* ---------------------------------------------------------------- streaming */
const job = (w: World, p: Parsed) => {
  req(p, [['--job-name', ''], RG]);
  const j = D(w).jobs[lc(one(p, '--job-name'))];
  if (!j) throw new SimError(`Stream Analytics job '${one(p, '--job-name')}' was not found.`, 'ResourceNotFound');
  return j;
};
function asaCreate(p: Parsed, w: World): AdminOut {
  req(p, [['--job-name', ''], RG]);
  const n = one(p, '--job-name', '--name')!;
  D(w).jobs[lc(n)] = { rg: g(p), running: false };
  w.emit('arc.asa.create', { name: n });
  return out(p, { name: n, jobState: 'Created' });
}
function asaQuery(p: Parsed, w: World): AdminOut {
  const j = job(w, p);
  const q = one(p, '--saql');
  if (!q) throw new SimError('the following arguments are required: --saql', 'MissingArgs');
  if (!/select/i.test(q) || !/into/i.test(q) || !/from/i.test(q)) throw new SimError('The query needs SELECT … INTO <output> FROM <input>.', 'InvalidQuery');
  j.saql = q;
  const windowed = /(tumbling|hopping|sliding|session)window\s*\(/i.test(q);
  w.emit('arc.asa.query', { job: one(p, '--job-name'), windowed });
  return out(p, { name: one(p, '--name', '--transformation-name') ?? 'Transformation', query: q, streamingUnits: Number(one(p, '--streaming-units') ?? 3) });
}
function asaStart(p: Parsed, w: World): AdminOut {
  const j = job(w, p);
  if (!j.saql) throw new SimError('The job has no transformation query, so there is nothing to run.', 'TransformationRequired');
  j.running = true;
  w.emit('arc.asa.start', { job: one(p, '--job-name') });
  return { out: '' };
}

const sq = (run: (p: Parsed, w: World) => AdminOut): Cmd => ({ run, extra: SQ });
const TABLE: Record<string, Cmd> = {
  'sql db update': sq(dbUpdate),
  'sql elastic-pool create': sq(poolCreate),
  'sql elastic-pool list': sq((p, w) => { const s = sqlServer(w, p); const rows = Object.entries(D(w).pools).filter(([k]) => k.startsWith(`${lc(s.name)}/`)).map(([, v]) => ({ Name: v.name, DbMax: v.max })); return out(p, rows, rows, ['Name', 'DbMax']); }),
  'sql db replica create': sq(replicaCreate),
  'sql db classification update': sq(classify),
  'sql mi create': { run: miCreate, extra: { '-e': '--edition', '-c': '--capacity' } },
  'sql vm create': { run: sqlVm },
  'storage table create': { run: storageTable },
  'cosmosdb table create': { run: cosmosTable, extra: { '-a': '--account-name' } },
  'netappfiles account create': { run: anfAccount, extra: { '-a': '--account-name' } },
  'netappfiles pool create': { run: anfPool, extra: { '-a': '--account-name', '-p': '--pool-name' } },
  'storage container immutability-policy create': { run: worm('create') },
  'storage container immutability-policy extend': { run: worm('extend') },
  'storage container immutability-policy lock': { run: worm('lock') },
  'storage container immutability-policy delete': { run: worm('delete') },
  'storage container legal-hold set': { run: legalHold },
  'datafactory create': { run: adfCreate },
  'datafactory integration-runtime self-hosted create': { run: adfIr },
  'datafactory linked-service create': { run: adfLs },
  'datafactory pipeline create': { run: adfPipeline },
  'datafactory pipeline create-run': { run: adfRun },
  'stream-analytics job create': { run: asaCreate },
  'stream-analytics transformation create': { run: asaQuery },
  'stream-analytics job start': { run: asaStart },
};

export function az(tokens: string[], w: World): AdminOut | null {
  const r = run(TABLE, tokens, w);
  if (r?.error) {
    const path = parse(tokens).words.join(' ');
    w.emit('arc.refused', { code: /^\((\w+)\)/.exec(r.error)?.[1] ?? 'MissingArgs', path });
  }
  return r;
}
export const shell = (tokens: string[], w: World): AdminOut | null => (tokens[0] === 'sqlcmd' ? sqlcmd(tokens, w) : null);
export const COMPLETIONS: string[] = Object.keys(TABLE).map((k) => `az ${k}`);
