/**
 * AZ-305 "continuity" commands for the simulated Cloud Shell (EDUCATION ONLY).
 * Only claims command paths no other module knows. Events start arc.
 *
 *   az sql db str-policy set|show                   → arc.sql.str
 *   az sql db ltr-policy set|show                   → arc.sql.ltr
 *   az sql db restore                               → arc.sql.restore
 *   az sql failover-group create|show|set-primary   → arc.fog.create / arc.fog.failover
 *   az cosmosdb restore                             → arc.cosmos.restore
 *   az cosmosdb failover-priority-change            → arc.cosmos.priority
 * Every refusal also emits arc.refused { code }. SQL servers and databases are
 * the ones created by the SC-500 SQL commands (sec-data.ts). Zone redundancy
 * (az sql db update) belongs to arc-data.ts.
 */
import { SimError, adm, bool, has, json, lc, many, now, one, out, req, run, type AdminOut, type Cmd, type Handler, type Parsed, type World } from './kit';

const SQ = { '-s': '--server', '-d': '--database' };
const RG = '--resource-group';
const st = (w: World) => (adm(w).arcCont ??= { fogs: {}, str: {}, ltr: {} }) as { fogs: Record<string, any>; str: Record<string, number>; ltr: Record<string, any> };

function refuse(w: World, code: string, message: string): never {
  w.emit('arc.refused', { code });
  throw new SimError(message, code);
}
const servers = (w: World): Record<string, any> => adm(w).secData?.servers ?? {};
function server(w: World, rg: string | undefined, name: string | undefined) {
  const s = servers(w)[`${lc(rg)}/${lc(name)}`];
  if (!s) throw new SimError(`The Resource 'Microsoft.Sql/servers/${name}' under resource group '${rg}' was not found.`, 'ResourceNotFound');
  return s;
}
function database(w: World, p: Parsed) {
  req(p, [[RG, '-g'], ['--server', '-s'], ['--name', '-n']]);
  const s = server(w, one(p, RG), one(p, '--server'));
  const d = s.dbs[lc(one(p, '--name'))];
  if (!d) throw new SimError(`Database '${one(p, '--name')}' was not found on server '${s.name}'.`, 'ResourceNotFound');
  return { s, d, key: `${lc(s.name)}/${lc(d.name)}` };
}
/* ---------------- Azure SQL: backup retention and restore ---------------- */
const strSet: Handler = (p, w) => {
  const { s, d, key } = database(w, p);
  req(p, [['--retention-days', '']]);
  const days = Number(one(p, '--retention-days'));
  const max = /^basic$/i.test(d.objective) ? 7 : 35;
  if (!Number.isInteger(days) || days < 1 || days > max) refuse(w, 'InvalidRetentionDays', `Point-in-time retention for this database must be 1 to ${max} days. For anything longer use long-term retention: az sql db ltr-policy set.`);
  st(w).str[key] = days;
  w.emit('arc.sql.str', { server: s.name, db: d.name, days });
  return out(p, { retentionDays: days, diffBackupIntervalInHours: Number(one(p, '--diffbackup-hours') ?? 12) });
};
const strShow: Handler = (p, w) => { const { key } = database(w, p); return out(p, { retentionDays: st(w).str[key] ?? 7, diffBackupIntervalInHours: 12 }); };
const DUR = /^P(\d+)([WMY])$/i;
const inYears = (v: string) => { const m = DUR.exec(v)!; return Number(m[1]) / (m[2].toUpperCase() === 'W' ? 52 : m[2].toUpperCase() === 'M' ? 12 : 1); };
const ltrSet: Handler = (p, w) => {
  const { s, d, key } = database(w, p);
  const vals: Record<string, string> = {};
  for (const [flag, k] of [['--weekly-retention', 'weekly'], ['--monthly-retention', 'monthly'], ['--yearly-retention', 'yearly']] as const) {
    const v = one(p, flag);
    if (v === undefined) continue;
    if (!DUR.test(v)) throw new SimError(`${flag} takes an ISO 8601 duration such as P4W, P12M or P7Y.`, 'InvalidArgumentValue');
    if (inYears(v) > 10) refuse(w, 'LtrRetentionTooLong', `${flag} ${v} is longer than the 10-year maximum for long-term retention. Keep older copies somewhere else, for example an export to immutable blob storage.`);
    vals[k] = v.toUpperCase();
  }
  if (!Object.keys(vals).length) throw new SimError('Give at least one of --weekly-retention, --monthly-retention or --yearly-retention.', 'MissingArgs');
  if (vals.yearly && !one(p, '--week-of-year')) throw new SimError('--yearly-retention needs --week-of-year (1 to 52).', 'MissingArgs');
  st(w).ltr[key] = { ...vals, weekOfYear: Number(one(p, '--week-of-year') ?? 0) };
  w.emit('arc.sql.ltr', { server: s.name, db: d.name, ...vals });
  return out(p, { weeklyRetention: vals.weekly ?? 'PT0S', monthlyRetention: vals.monthly ?? 'PT0S', yearlyRetention: vals.yearly ?? 'PT0S', weekOfYear: Number(one(p, '--week-of-year') ?? 0) });
};
const ltrShow: Handler = (p, w) => { const { key } = database(w, p); return out(p, st(w).ltr[key] ?? { weeklyRetention: 'PT0S', monthlyRetention: 'PT0S', yearlyRetention: 'PT0S' }); };
const restore: Handler = (p, w) => {
  req(p, [['--dest-name', ''], ['--time', '']]);
  const { s, d, key } = database(w, p);
  const dest = one(p, '--dest-name')!;
  if (s.dbs[lc(dest)]) refuse(w, 'DatabaseAlreadyExists', `A point-in-time restore always creates a new database, so --dest-name can't be '${dest}', which already exists on ${s.name}.`);
  const t = Date.parse(one(p, '--time')!);
  if (Number.isNaN(t)) throw new SimError('--time must be a UTC timestamp such as 2026-12-20T10:00:00Z.', 'InvalidArgumentValue');
  const days = st(w).str[key] ?? 7;
  if (t > Date.now() || t < Date.now() - days * 864e5) refuse(w, 'PointInTimeOutOfRange', `The restore point is outside the ${days}-day retention window of '${d.name}'. Change the retention before you need it; it can't reach back to data already removed.`);
  s.dbs[lc(dest)] = { name: dest, objective: d.objective, tde: d.tde };
  w.emit('arc.sql.restore', { server: s.name, source: d.name, dest });
  return out(p, { name: dest, createMode: 'PointInTimeRestore', restorePointInTime: one(p, '--time'), status: 'Online' });
};

/* ---------------- Azure SQL failover groups ---------------- */
const fogView = (f: any) => ({ name: f.name, partnerServers: [{ location: f.partnerLoc, serverName: f.secondary, replicationRole: 'Secondary' }], primaryServer: f.primary, readWriteEndpoint: { failoverPolicy: f.policy, failoverWithDataLossGracePeriodMinutes: f.policy === 'Automatic' ? f.grace * 60 : undefined }, databases: f.dbs, listener: `${f.name}.database.windows.net`, readOnlyListener: `${f.name}.secondary.database.windows.net` });
const fogCreate: Handler = (p, w) => {
  req(p, [['--name', '-n'], [RG, '-g'], ['--server', '-s'], ['--partner-server', '']]);
  const s = server(w, one(p, RG), one(p, '--server'));
  const partner = server(w, one(p, '--partner-resource-group') ?? one(p, RG), one(p, '--partner-server'));
  if (lc(partner.location) === lc(s.location)) refuse(w, 'FailoverGroupSameRegion', `'${partner.name}' is in ${partner.location}, the same region as '${s.name}'. A failover group needs the partner server in a different region. For protection inside one region use zone redundancy.`);
  const name = one(p, '--name')!;
  if (st(w).fogs[lc(name)]) throw new SimError(`A failover group named '${name}' already exists. The listener name must be unique.`, 'Conflict');
  const policy = lc(one(p, '--failover-policy') ?? 'Manual') === 'automatic' ? 'Automatic' : 'Manual';
  const grace = Number(one(p, '--grace-period') ?? 1);
  if (grace < 1) throw new SimError('--grace-period is in hours and can\'t be below 1.', 'InvalidArgumentValue');
  const dbs = many(p, '--add-db').flatMap((x) => x.split(/[\s,]+/)).filter(Boolean);
  for (const db of dbs) if (!s.dbs[lc(db)]) throw new SimError(`Database '${db}' was not found on '${s.name}'.`, 'ResourceNotFound');
  st(w).fogs[lc(name)] = { name, primary: s.name, primaryRg: s.rg, secondary: partner.name, secondaryRg: partner.rg, partnerLoc: partner.location, policy, grace, dbs };
  for (const db of dbs) partner.dbs[lc(db)] ??= { ...s.dbs[lc(db)] };
  w.emit('arc.fog.create', { name, primary: s.name, secondary: partner.name, policy, dbs });
  return out(p, fogView(st(w).fogs[lc(name)]));
};
function fogFor(w: World, p: Parsed) {
  req(p, [['--name', '-n'], [RG, '-g'], ['--server', '-s']]);
  const s = server(w, one(p, RG), one(p, '--server'));
  const f = st(w).fogs[lc(one(p, '--name'))];
  if (!f || (lc(f.primary) !== lc(s.name) && lc(f.secondary) !== lc(s.name))) throw new SimError(`Failover group '${one(p, '--name')}' was not found on '${s.name}'.`, 'ResourceNotFound');
  return { f, s };
}
const fogShow: Handler = (p, w) => { const { f } = fogFor(w, p); return out(p, fogView(f)); };
const fogSetPrimary: Handler = (p, w) => {
  const { f, s } = fogFor(w, p);
  if (lc(f.secondary) !== lc(s.name)) refuse(w, 'RunOnSecondaryServer', `'${s.name}' is already the primary. Run set-primary against the secondary server, '${f.secondary}', which becomes the new primary.`);
  const forced = has(p, '--allow-data-loss');
  const oldPartner = server(w, f.primaryRg, f.primary);
  [f.primary, f.secondary] = [f.secondary, f.primary];
  [f.primaryRg, f.secondaryRg] = [f.secondaryRg, f.primaryRg];
  f.partnerLoc = oldPartner.location;
  w.emit('arc.fog.failover', { name: f.name, primary: f.primary, forced });
  return { out: json(fogView(f)) + `\nℹ ${forced ? 'Forced failover: it did not wait, so transactions not yet replicated are lost.' : 'Planned failover: the secondary caught up first, so no data was lost.'} The listener ${f.name}.database.windows.net now points to ${f.primary}.` };
};

/* ---------------- Cosmos DB ---------------- */
/** The az cosmosdb create line for this account, from the shell history (that command keeps only the first region). */
const createLine = (w: World, name: string): string => w.events.filter((e) => e.type === 'cli').map((e) => String(e.data.line)).reverse().find((l) => / cosmosdb create /.test(l) && l.split(/\s+/).includes(name)) ?? '';
const regionsOf = (line: string) => [...line.matchAll(/regionName=([a-z0-9]+)/gi)].map((m) => lc(m[1]));
const cosmosRestore: Handler = (p, w) => {
  req(p, [[RG, '-g'], ['--account-name', '-n'], ['--target-database-account-name', ''], ['--restore-timestamp', ''], ['--location', '-l']]);
  const src = w.need('cosmos', one(p, RG)!, one(p, '--account-name')!);
  const target = one(p, '--target-database-account-name')!;
  if (lc(target) === lc(src.name)) refuse(w, 'RestoreNeedsNewAccount', 'az cosmosdb restore writes into a new account. Pick a different --target-database-account-name.');
  if (!/--backup-policy-type\s+Continuous/i.test(createLine(w, src.name))) refuse(w, 'PeriodicBackupNoSelfRestore', `'${src.name}' uses periodic backup, so you can't restore it to a point in time yourself. Point-in-time restore needs --backup-policy-type Continuous, chosen before the accident.`);
  w.emit('arc.cosmos.restore', { source: src.name, target });
  return out(p, { name: target, provisioningState: 'Succeeded', restoreParameters: { restoreSource: src.name, restoreTimestampInUtc: one(p, '--restore-timestamp') } });
};
const cosmosPriority: Handler = (p, w) => {
  req(p, [[RG, '-g'], ['--name', '-n'], ['--failover-policies', '']]);
  const a = w.need('cosmos', one(p, RG)!, one(p, '--name')!);
  const have = regionsOf(createLine(w, a.name));
  if (have.length < 2) refuse(w, 'SingleRegionAccount', `'${a.name}' has one region, so there is nowhere to fail over to. Add a second region when you create the account (two --locations entries).`);
  const pols = many(p, '--failover-policies').flatMap((x) => x.split(/\s+/)).filter(Boolean).map((x) => x.split('='));
  const unknown = pols.find(([r]) => !have.includes(lc(r)));
  if (unknown) refuse(w, 'RegionNotInAccount', `'${unknown[0]}' isn't a region of '${a.name}'. Its regions are ${have.join(', ')}.`);
  const nums = pols.map(([, n]) => Number(n)).sort((x, y) => x - y);
  if (pols.length !== have.length || nums.some((n, i) => n !== i)) refuse(w, 'InvalidFailoverPriorities', `List every region once, with priorities 0 to ${have.length - 1}. Priority 0 is the write region.`);
  const writer = lc(pols.find(([, n]) => Number(n) === 0)![0]);
  w.emit('arc.cosmos.priority', { account: a.name, writeRegion: writer, at: now() });
  return { out: `Write region of '${a.name}' is now ${writer}. Priorities: ${pols.map(([r, n]) => `${r}=${n}`).join(', ')}.` };
};

const TABLE: Record<string, Cmd | Handler> = {
  'sql db str-policy set': { run: strSet, extra: SQ },
  'sql db str-policy show': { run: strShow, extra: SQ },
  'sql db ltr-policy set': { run: ltrSet, extra: SQ },
  'sql db ltr-policy show': { run: ltrShow, extra: SQ },
  'sql db restore': { run: restore, extra: SQ },
  'sql failover-group create': { run: fogCreate, extra: SQ },
  'sql failover-group show': { run: fogShow, extra: SQ },
  'sql failover-group set-primary': { run: fogSetPrimary, extra: SQ },
  'cosmosdb restore': cosmosRestore,
  'cosmosdb failover-priority-change': cosmosPriority,
};

export const az = (tokens: string[], w: World): AdminOut | null => run(TABLE, tokens, w);
export const shell = (_tokens: string[], _w: World): AdminOut | null => null;
export const COMPLETIONS: string[] = ['az sql db str-policy set', 'az sql db ltr-policy set', 'az sql db restore', 'az sql failover-group create', 'az sql failover-group set-primary', 'az cosmosdb restore', 'az cosmosdb failover-priority-change'];
