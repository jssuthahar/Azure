import { THREE, C, v, mat, box, cyl, tube, person, ground, plate, glow, Packets, after, every, reducedMotion, type V3 } from '../kit';
import { stepLabels, type Ctx, type Ctl } from '../types';

type M = THREE.MeshStandardMaterial;
const curve = (...p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => v(...x)));

/**
 * AZ-305 continuity: a workload with RTO and RPO, backup and restore, Site
 * Recovery, warm standby, active-active, a zone failure, a SQL failover group
 * and the cost of a shorter RTO. Step order matches SCENE in
 * src/data/az-305/areas/continuity/scene.ts. Times and costs shown are
 * teaching numbers.
 */
export function arcrecover({ stage, hud, cost }: Ctx): Ctl {
  const S = stage.scene;
  ground(stage, 170, 0xdde6ef);
  const packets = new Packets(stage, 0.4);
  const later = after(stage);
  const solid = (c: number, e = 0.25) => mat(c, { emissive: c, emissiveIntensity: e });
  const add = <T extends THREE.Object3D>(o: T) => { S.add(o); return o; };
  const wait = (sec: number, fn: () => void) => (reducedMotion() ? fn() : later(sec, fn));
  const send = (path: THREE.Curve<THREE.Vector3>, color: number, sec: number, done?: () => void) =>
    packets.send(path, color, reducedMotion() ? 0.05 : sec, done);

  /* Two regions (steps 0 to 4 and 6): app servers, database, vault, users */
  const regions = new THREE.Group();
  S.add(regions);
  const reg = <T extends THREE.Object3D>(o: T) => { regions.add(o); return o; };
  reg(plate(24, 22, 0xd6e6f5, [-20, 0, 0]));
  reg(plate(24, 22, 0xdbe9e2, [20, 0, 0]));
  const appM = [solid(C.azure, 0.3), solid(C.azure, 0.3)];
  const dbM = [solid(C.purple, 0.3), solid(C.purple, 0.3)];
  const apps = appM.map((m, r) => [0, 1, 2].map((k) => reg(box(3.4, 3, 3.4, m, [(r ? 14 : -26) + k * 4.6, 0.12, 4]))));
  const dbs = dbM.map((m, r) => reg(cyl(2.4, 3, m, [r ? 20 : -20, 0.12, -6])));
  const vaultM = solid(0x0f6cbd, 0.3);
  const vault = reg(box(5, 3.4, 5, vaultM, [0, 0.12, -16]));
  const rpM = [0, 1, 2].map(() => solid(C.amber, 0.25));
  const rps = rpM.map((m, k) => reg(box(3.6, 0.5, 3.6, m, [0, 3.8 + k * 0.7, -16])));
  const gwM = solid(C.amber, 0.35);
  const gw = reg(cyl(2.2, 1.2, gwM, [0, 0.12, 14]));
  reg(person(C.green, [-3, 0.1, 20], 1.7));
  reg(person(C.green, [0, 0.1, 21], 1.7));
  reg(person(C.green, [3, 0.1, 20], 1.7));

  const link = (a: V3, b: V3, color: number) => { const t = tube([v(...a), v((a[0] + b[0]) / 2, a[1] + 3, (a[2] + b[2]) / 2), v(...b)], 0.18, color, 0.55); reg(t.mesh); return t; };
  const toA = link([0, 1.4, 14], [-20, 3, 6], C.green);
  const toB = link([0, 1.4, 14], [20, 3, 6], C.green);
  const repl = link([-18, 3.2, -6], [18, 3.2, -6], C.purple);

  /* Zones corner (step 5): three zones, a load balancer */
  const zones = new THREE.Group();
  S.add(zones);
  const zoneM = [0, 1, 2].map(() => mat(0xd6e6f5));
  const zAppM = [0, 1, 2].map(() => solid(C.azure, 0.3));
  const zApps = [0, 1, 2].map((k) => {
    zones.add(box(11, 0.12, 14, zoneM[k], [-14 + k * 14, 0, -44]));
    const b = box(4, 3.2, 4, zAppM[k], [-14 + k * 14, 0.12, -46]);
    zones.add(b);
    return b;
  });
  const zlbM = solid(C.amber, 0.35);
  zones.add(cyl(2, 1.2, zlbM, [0, 0.12, -30]));

  /* Cost bars (step 7) */
  const bars = new THREE.Group();
  S.add(bars);
  const TIERS = [
    { id: 'c-backup', name: 'Backup only', h: 2, usd: 60, rto: 'hours to a day', rpo: 'up to 24 hours' },
    { id: 'c-asr', name: 'Site Recovery', h: 5, usd: 180, rto: 'under an hour', rpo: 'minutes' },
    { id: 'c-warm', name: 'Warm standby', h: 9, usd: 650, rto: 'minutes', rpo: 'seconds to minutes' },
    { id: 'c-active', name: 'Active-active', h: 14, usd: 1400, rto: 'near zero', rpo: 'near zero' },
  ];
  const barM = TIERS.map(() => solid(C.azure, 0.2));
  const barMesh = TIERS.map((t, k) => { const b = box(4.4, t.h, 4.4, barM[k], [-15 + k * 10, 0.12, 36]); bars.add(b); return b; });

  const L = stepLabels(stage);
  const R = [0, 1, 2, 3, 4, 6];
  const aLbl = L.add('Primary region: East US', [-20, 0.5, 10], R, 'd3-label-strong');
  const bLbl = L.add('Second region: West US 2', [20, 0.5, 10], R, 'd3-label-strong');
  const appLbl = L.add('', [-20, 4.4, 4], [0, 1, 2, 3, 4]);
  const bAppLbl = L.add('', [20, 4.4, 4], [2, 3, 4]);
  const dbLbl = L.add('', [-20, 4.6, -6], [0, 1, 6]);
  const dbBLbl = L.add('', [20, 4.6, -6], [6]);
  const clockLbl = L.add('', [0, 9, 0], [0, 1, 2, 3, 4, 6], 'd3-label-strong');
  const vLbl = L.add('', [0, 7.4, -16], [1, 4]);
  const gwLbl = L.add('', [0, 2.6, 14], [2, 3, 4, 6]);
  const zLbl = [0, 1, 2].map((k) => L.add(`Zone ${k + 1}`, [-14 + k * 14, 0.6, -39], [5]));
  const zTop = L.add('', [0, 6, -46], [5], 'd3-label-strong');
  TIERS.forEach((t, k) => L.add(t.name, [-15 + k * 10, t.h + 1.4, 36], [7]));
  const tierLbl = L.add('', [0, 0.5, 43], [7], 'd3-label-strong');

  let step = 0, pinned = false, spread = true, lostZone = false, downA = false;
  const showApps = (r: number, n: number, size = 1) => apps[r].forEach((b, k) => { b.visible = k < n; b.scale.setScalar(size); });
  const colorApps = (r: number, c: number) => glow(appM[r], c, 0.3);
  const setRps = (n: number) => rps.forEach((b, k) => (b.visible = k < n));
  const clock = (t: string) => clockLbl.set(t);
  const lose = (r: number) => { colorApps(r, C.red); glow(dbM[r], C.red, 0.6); };

  const paintZones = () => {
    zApps.forEach((b, k) => (b.visible = pinned ? k === 0 : spread));
    zoneM.forEach((m, k) => m.color.setHex(lostZone && k === 0 ? 0xf3c9ca : 0xd6e6f5));
    zAppM.forEach((m, k) => glow(m, lostZone && k === 0 ? C.red : C.azure, 0.35));
    zTop.set(pinned ? 'Zonal: one VM set in zone 1' : 'Zone-redundant: copies in three zones');
    if (lostZone) hud(pinned ? '🔴 The app lived only in zone 1, so it is down. A zonal deployment is only as available as its zone. Add copies in other zones, or recover from backup.' : '🟢 Zone 1 is gone and users notice little. The load balancer sends requests to zones 2 and 3, which is why zone redundancy gives a higher SLA than one zone.', pinned ? 'bad' : 'ok');
  };

  every(stage, 0.55, () => {
    if (reducedMotion()) return;
    const A = curve([0, 1.4, 14], [-10, 6, 10], [-20, 3, 6]), B = curve([0, 1.4, 14], [10, 6, 10], [20, 3, 6]);
    if (step === 4) { if (!downA) packets.send(A, C.green, 0.9); packets.send(B, C.green, 0.9); }
    if ((step === 2 || step === 3 || step === 6) && !downA) packets.send(curve([-18, 3.2, -6], [0, 7, -6], [18, 3.2, -6]), C.purple, 1.2);
  });

  const CAM: [V3, V3][] = [
    [[0, 34, 50], [0, 1, 0]], [[0, 34, 34], [0, 2, -6]], [[0, 38, 50], [0, 1, 0]], [[0, 38, 50], [0, 1, 0]],
    [[0, 40, 52], [0, 1, 0]], [[0, 28, -4], [0, 1, -42]], [[0, 36, 42], [0, 1, -2]], [[0, 24, 76], [0, 6, 36]],
  ];

  return {
    go(i) {
      step = i;
      later.cancelAll();
      packets.clear();
      hud('');
      L.show(i);
      cost(0, 'month', '');
      pinned = false; spread = true; lostZone = false; downA = false;
      regions.visible = R.includes(i);
      zones.visible = i === 5;
      bars.visible = i === 7;
      vault.visible = i === 1 || i === 4;
      setRps(i === 1 ? 2 : i === 4 ? 3 : 0);
      vLbl.set(i === 4 ? '🛟 Backup is still needed' : '🛟 Vault with recovery points');
      showApps(0, 3); showApps(1, i === 4 ? 3 : i === 3 ? 1 : 0, i === 3 ? 0.75 : 1);
      colorApps(0, C.azure); colorApps(1, C.azure);
      glow(dbM[0], C.purple, 0.3); glow(dbM[1], C.purple, 0.3);
      dbs[1].visible = i === 2 || i === 3 || i === 4 || i === 6;
      gw.visible = [0, 2, 3, 4, 6].includes(i);
      toA.mesh.visible = gw.visible; toB.mesh.visible = i === 4;
      repl.mesh.visible = i === 2 || i === 3 || i === 4 || i === 6;
      glow(gwM, C.amber, 0.35);
      aLbl.set(i === 6 ? 'sql-orders-eus · primary' : 'Primary region: East US');
      bLbl.set(i === 6 ? 'sql-orders-wus2 · secondary' : 'Second region: West US 2');
      appLbl.set(i === 4 ? 'Serving users' : 'Order app (3 VMs)');
      bAppLbl.set(i === 2 ? 'No VMs yet, only replicated disks' : i === 3 ? 'Small copy, already running' : i === 4 ? 'Serving users' : '');
      dbLbl.set(i === 6 ? 'orders DB (read-write)' : 'Orders database');
      dbBLbl.set('orders DB (read-only)');
      gwLbl.set(i === 6 ? 'Listener: fog-orders.database.windows.net' : i === 4 ? 'Global load balancer: both regions' : 'Traffic goes to East US');
      clock(['RTO: not agreed · RPO: not agreed', 'RTO: hours · RPO: up to a day', 'RTO: minutes to an hour · RPO: minutes', 'RTO: minutes · RPO: seconds to minutes', 'RTO: near zero · RPO: near zero', '', 'RPO: seconds, if forced', ''][i]);
      paintZones();
      if (i === 5) hud('Pick a layout, then fail zone 1.', 'info');
      barM.forEach((m) => glow(m, C.azure, 0.2));
      barMesh.forEach((b) => (b.scale.y = 1));
      tierLbl.set(i === 7 ? 'Pick a tier to see its RTO, RPO and cost' : '');
      stage.fly(...CAM[i]);
    },
    act(id) {
      const tier = TIERS.find((t) => t.id === id);
      if (tier) {
        const k = TIERS.indexOf(tier);
        barM.forEach((m, n) => glow(m, n === k ? C.amber : C.azure, n === k ? 0.7 : 0.15));
        tierLbl.set(`${tier.name}: RTO ${tier.rto}, RPO ${tier.rpo}`);
        cost(tier.usd, 'month', 'Teaching number for one small app, not an Azure price');
        hud(`${tier.name} suits an RTO of ${tier.rto} and an RPO of ${tier.rpo}. Choose the cheapest tier that meets what the business agreed.`, 'info');
        return;
      }
      if (id === 'outage') { downA = true; lose(0); clock('⏱️ Down: days · data since last copy: gone'); hud('🔴 One region, no copy anywhere else and no backup. Nobody can say when it will be back or what is lost. That is what an unplanned design looks like.', 'bad'); }
      if (id === 'goals') { downA = false; colorApps(0, C.azure); glow(dbM[0], C.purple, 0.3); clock('🎯 RTO 1 hour · RPO 15 minutes'); hud('🎯 Now the design has a test. A nightly backup fails the RPO of 15 minutes, so you need replication or log backups. A restore that takes a day fails the RTO.', 'ok'); }
      if (id === 'backup') { send(curve([-20, 3, -6], [-10, 9, -14], [0, 4, -16]), C.amber, 1.1, () => { setRps(3); hud('🛟 A new recovery point is in the vault. Older points stay until retention removes them, so you can go back before the mistake.', 'ok'); }); }
      if (id === 'lost') { lose(0); clock('⏱️ Restoring… lost: everything since 11 p.m.'); wait(1.4, () => send(curve([0, 4, -16], [-10, 10, -6], [-20, 3, 4]), C.amber, 1.6, () => { colorApps(0, C.azure); glow(dbM[0], C.purple, 0.3); clock('Back after several hours · 17 hours of orders lost'); hud('🕓 Restore worked, but it took hours and today\'s orders since last night are gone. Backup fits an RTO and RPO measured in hours.', 'bad'); })); }
      if (id === 'ransom') { glow(dbM[0], C.red, 0.8); hud('🦠 Replication would copy the encrypted files to a second site at once. A recovery point from before the attack is what saves you. Soft delete and immutable vaults stop the attacker removing it.', 'bad'); wait(1.6, () => send(curve([0, 4, -16], [-10, 9, -12], [-20, 3, -6]), C.green, 1.2, () => { glow(dbM[0], C.purple, 0.3); hud('🟢 Point-in-time restore brought back a clean copy from before the attack. This is why you keep backup even when you have replicas.', 'ok'); })); }
      if (id === 'drill') { showApps(1, 3); colorApps(1, C.amber); bAppLbl.set('🧪 Test VMs in an isolated network'); hud('🧪 A test failover builds VMs from a recovery point in a separate virtual network. Replication keeps running and users stay on East US. Clean up afterwards.', 'ok'); }
      if (id === 'failover') { downA = true; lose(0); packets.clear(); clock('⏱️ Failing over…'); hud('🌪️ East US is down. You run the recovery plan.', 'bad'); wait(1.4, () => { showApps(1, 3); colorApps(1, C.green); toA.mesh.visible = false; toB.mesh.visible = true; glow(dbM[1], C.green, 0.4); bAppLbl.set('VMs created from replicated disks'); gwLbl.set('Traffic goes to West US 2'); clock('RTO about 30 minutes · RPO a few minutes'); hud('✅ Azure created the VMs from the replicated disks. You commit, then re-protect so changes replicate back.', 'ok'); }); }
      if (id === 'failwarm') { downA = true; lose(0); packets.clear(); hud('🌪️ East US is down. The standby is already running.', 'bad'); wait(1, () => { showApps(1, 3, 1); colorApps(1, C.green); glow(dbM[1], C.green, 0.4); toA.mesh.visible = false; toB.mesh.visible = true; bAppLbl.set('Scaled up and serving'); gwLbl.set('Traffic goes to West US 2'); clock('RTO a few minutes · RPO seconds'); hud('✅ Move traffic, scale out, done. You paid for the idle copy all year to get this.', 'ok'); }); }
      if (id === 'failaa') { downA = true; lose(0); packets.clear(); toA.mesh.visible = false; gwLbl.set('Global load balancer: West US 2 only'); clock('Users barely notice'); hud('✅ The load balancer drops the failed region and West US 2 takes all requests. It must have the capacity to carry the whole load.', 'ok'); }
      if (id === 'corrupt') { glow(dbM[0], C.red, 0.8); send(curve([-18, 3.2, -6], [0, 8, -6], [18, 3.2, -6]), C.red, 1, () => { glow(dbM[1], C.red, 0.8); hud('🐞 Both regions now have the deletion. Replication protects against losing a place, not against bad data. Restore from a point in time.', 'bad'); }); }
      if (id === 'pin') { pinned = true; spread = false; lostZone = false; hud(''); paintZones(); }
      if (id === 'spread') { pinned = false; spread = true; lostZone = false; hud(''); paintZones(); }
      if (id === 'failz') { lostZone = true; paintZones(); }
      if (id === 'planned') { packets.clear(); hud('🔁 Planned failover: finish replicating first…', 'info'); wait(1.4, () => { glow(dbM[0], C.azureLight, 0.3); glow(dbM[1], C.green, 0.5); dbLbl.set('orders DB (read-only)'); dbBLbl.set('orders DB (read-write)'); aLbl.set('sql-orders-eus · secondary'); bLbl.set('sql-orders-wus2 · primary'); gwLbl.set('Same listener, now points to West US 2'); clock('RPO 0: nothing lost'); hud('✅ Roles swapped with no data loss. The app keeps the same server name, because the listener DNS record moved.', 'ok'); }); }
      if (id === 'forced') { downA = true; lose(0); packets.clear(); hud('⚡ Forced failover: it does not wait for the last transactions.', 'bad'); wait(1.2, () => { glow(dbM[1], C.green, 0.5); dbBLbl.set('orders DB (read-write)'); bLbl.set('sql-orders-wus2 · primary'); gwLbl.set('Same listener, now points to West US 2'); clock('RPO: the last few seconds may be lost'); hud('⚠️ The secondary is now primary. Transactions committed in East US but not yet replicated are lost. That is the price of asynchronous replication.', 'bad'); }); }
    },
  };
}
