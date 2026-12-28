import { THREE, C, v, mat, box, cyl, person, ground, plate, glow, Packets, after, reducedMotion, type V3 } from '../kit';
import { stepLabels, type Ctx, type Ctl } from '../types';

const curve = (...p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => v(...x)));
type M = THREE.MeshStandardMaterial;

/**
 * AZ-305 migration: an on-premises server room on the left, Azure on the right.
 * Discover with the appliance, map dependencies, pick a strategy, replicate and
 * test, cut over, then move a database and files. Step order matches SCENE in
 * src/data/az-305/areas/platform/scene.ts. Numbers are teaching examples.
 */
export function arcmigrate({ stage, hud }: Ctx): Ctl {
  const S = stage.scene;
  ground(stage, 180, 0xdde6ef);
  const packets = new Packets(stage, 0.4);
  const later = after(stage);
  const solid = (c: number, e = 0.25) => mat(c, { emissive: c, emissiveIntensity: e });
  const add = <T extends THREE.Object3D>(o: T) => { S.add(o); return o; };
  const send = (c: THREE.Curve<THREE.Vector3>, col: number, sec: number, done?: () => void) => packets.send(c, col, reducedMotion() ? 0.05 : sec, done);
  const flash = (m: M, c: number, base: number, sec = 1.2) => { glow(m, c, 1); later(sec, () => glow(m, base, 0.25)); };

  /* On-premises room */
  S.add(plate(40, 40, 0xf5ecd6, [-28, 0, 0]));
  const webM = solid(C.azure), appM = solid(C.purple), dbM = solid(0x0063b1), oldM = solid(0x6b7b8c), nasM = solid(0x008575);
  const web = add(box(4, 4, 4, webM, [-38, 0.12, -10]));
  const app = add(box(4, 4, 4, appM, [-28, 0.12, -10]));
  const db = add(cyl(2.4, 4, dbM, [-18, 0.12, -10]));
  const old = add(box(4, 2.6, 4, oldM, [-38, 0.12, 4]));
  const nas = add(box(6, 3, 4, nasM, [-28, 0.12, 12]));
  add(person(C.green, [-20, 0.1, 6], 1.6));
  const applianceM = solid(C.amber);
  const appliance = add(box(3, 2, 3, applianceM, [-20, 0.12, 2]));

  /* Azure side */
  S.add(plate(46, 40, 0xd6e6f5, [28, 0, 0]));
  const hubM = solid(0x0f6cbd);
  const project = add(cyl(2.6, 2.4, hubM, [12, 0.12, 2]));
  const ghost = () => mat(C.azure, { transparent: true, opacity: 0.3, emissive: C.azure, emissiveIntensity: 0.2 });
  const vmWebM = ghost(), vmAppM = ghost();
  const vmWeb = add(box(4, 4, 4, vmWebM, [24, 0.12, -10]));
  const vmApp = add(box(4, 4, 4, vmAppM, [34, 0.12, -10]));
  const paasM = solid(C.green);
  const paas = add(box(4, 3, 4, paasM, [44, 0.12, -10]));
  const miM = solid(C.purple);
  const mi = add(cyl(2.4, 4, miM, [34, 0.12, 4]));
  const testNet = add(box(20, 0.3, 10, mat(C.amber, { transparent: true, opacity: 0.35 }), [29, 0.14, 16]));
  const testVm = add(box(3, 3, 3, solid(C.amber), [29, 0.42, 16]));
  const stM = solid(0x008575);
  const store = add(cyl(3, 3, stM, [20, 0.12, 14]));
  const truck = add(box(6, 3, 3.4, solid(C.red), [-10, 0.12, 14]));

  /* Dependency lines between on-premises servers */
  const link = (a: V3, b: V3) => {
    const m = solid(C.green, 0.5);
    const t = new THREE.Mesh(new THREE.TubeGeometry(curve(a, [(a[0] + b[0]) / 2, 8, (a[2] + b[2]) / 2], b), 32, 0.2, 8, false), m);
    S.add(t);
    return { t, m };
  };
  const l1 = link([-38, 4, -10], [-28, 4, -10]);
  const l2 = link([-28, 4, -10], [-18, 4, -10]);

  const L = stepLabels(stage);
  L.add('🏢 Datacentre', [-28, 8, -18], 'all', 'd3-label-strong');
  L.add('☁️ Azure', [30, 8, -18], 'all', 'd3-label-strong');
  L.add('🖥️ web01', [-38, 5.4, -10], [0, 1, 2, 3, 4, 5]);
  L.add('⚙️ app01', [-28, 5.4, -10], [0, 1, 2, 3, 4, 5]);
  L.add('🛢️ sql01', [-18, 5.4, -10], [0, 1, 2, 3, 6]);
  L.add('🕰️ old-report (2012)', [-38, 4, 4], [0, 1, 3]);
  L.add('🗄️ File server', [-28, 4, 12], [0, 7], 'd3-label-strong');
  const apLbl = L.add('📡 Azure Migrate appliance', [-20, 3.6, 2], [1, 2]);
  L.add('📋 Azure Migrate project', [12, 3.8, 2], [1, 2], 'd3-label-strong');
  const depLbl = L.add('', [-28, 9, -10], [2]);
  const stratLbl = L.add('', [-28, 0.5, -4], [3]);
  L.add('🖥️ vm-web01', [24, 5.4, -10], [4, 5]);
  L.add('🖥️ vm-app01', [34, 5.4, -10], [4, 5]);
  const paasLbl = L.add('🌐 App Service', [44, 4.4, -10], [3]);
  L.add('🧪 Isolated test VNet', [29, 4, 16], [4]);
  const dbLbl = L.add('🛢️ SQL Managed Instance', [34, 5.4, 4], [3, 6], 'd3-label-strong');
  const downLbl = L.add('', [8, 9, -4], [6]);
  L.add('📦 Data Box', [-10, 4, 14], [7]);
  L.add('🪣 Azure Files / Blob', [20, 4.4, 14], [7], 'd3-label-strong');
  const wireLbl = L.add('', [-6, 8, 8], [7]);

  let step = 0;
  const show = (o: THREE.Object3D, on: boolean) => { o.visible = on; };
  const links = (on: boolean, color = C.green) => { [l1, l2].forEach((l) => { l.t.visible = on; l.m.color.setHex(color); glow(l.m, color, 0.5); }); };

  const copy = (from: V3, to: V3, col: number, done?: () => void) => send(curve(from, [(from[0] + to[0]) / 2, 12, (from[2] + to[2]) / 2], to), col, 1.3, done);

  const cams: [V3, V3][] = [
    [[-28, 26, 40], [-28, 1, -2]],
    [[-10, 34, 54], [-10, 1, -2]],
    [[-28, 24, 30], [-28, 3, -8]],
    [[3, 46, 74], [3, 1, -2]],
    [[1, 44, 70], [1, 1, 2]],
    [[1, 44, 70], [1, 1, 0]],
    [[8, 34, 54], [8, 1, 0]],
    [[-6, 34, 52], [-4, 1, 8]],
  ];

  return {
    go(i) {
      step = i;
      later.cancelAll();
      packets.clear();
      hud('');
      L.show(i);
      show(appliance, i === 1 || i === 2);
      apLbl.set('📡 Azure Migrate appliance');
      show(project, i === 1 || i === 2);
      links(i === 2, C.green);
      depLbl.set('');
      stratLbl.set('');
      paasLbl.set('🌐 App Service');
      show(paas, i === 3);
      show(vmWeb, i >= 3 && i <= 5); show(vmApp, i >= 3 && i <= 5);
      vmWebM.opacity = vmAppM.opacity = i === 5 ? 0.55 : 0.3;
      show(mi, i === 3 || i === 6);
      dbLbl.set('🛢️ SQL Managed Instance');
      show(testNet, i === 4); show(testVm, false);
      show(store, i === 7); show(truck, i === 7); truck.position.x = -10;
      downLbl.set(''); wireLbl.set('');
      [web, app, db, old, nas].forEach((o) => (o.visible = true));
      glow(webM, C.azure, 0.25); glow(appM, C.purple, 0.25); glow(dbM, 0x0063b1, 0.25); glow(oldM, 0x6b7b8c, 0.25); glow(nasM, 0x008575, 0.25);
      if (i === 0) hud('Five workloads, one deadline: the lease on this room ends next year. Count what you have before you move anything.', 'info');
      stage.fly(...cams[i]);
    },
    act(id) {
      if (id === 'count') { [webM, appM, dbM, oldM, nasM].forEach((m, k) => later(k * 0.2, () => glow(m, C.amber, 0.9))); later(1.2, () => hud('🔢 Web, app, database, an old report server and a file server. A spreadsheet can list them, but it can\'t tell you how busy they are or who talks to whom.', 'info')); }
      if (id === 'eol') { flash(oldM, C.red, 0x6b7b8c, 2); hud('🕰️ old-report runs an out-of-support operating system and nobody has opened it in months. Ask its owner before you pay to move it: it may be a candidate to retire.', 'bad'); }
      if (id === 'discover') {
        [[-38, -10], [-28, -10], [-18, -10], [-38, 4]].forEach(([x, z], k) => later(k * 0.25, () => send(curve([x, 3, z], [(x - 20) / 2, 7, (z + 2) / 2], [-20, 2, 2]), C.azure, 0.9)));
        later(1.6, () => { flash(applianceM, C.green, C.amber); send(curve([-20, 2, 2], [-4, 9, 2], [12, 2.4, 2]), C.green, 1, () => { flash(hubM, C.green, 0x0f6cbd); hud('📡 The appliance found the servers without agents and sent configuration data to the project. Readiness, sizes and cost come from that.', 'ok'); }); });
      }
      if (id === 'perf') { flash(applianceM, C.amber, C.amber, 2); hud('📈 Performance history lets you size on real use. web01 peaks at 18% CPU, so a like-for-like copy of the hardware would pay for idle cores.', 'ok'); }
      if (id === 'deps') { links(true, C.green); depLbl.set('web01 → app01 :8080 → sql01 :1433'); [webM, appM, dbM].forEach((m) => flash(m, C.green, C.azure, 2)); hud('🕸️ Dependency analysis shows web01 talking to app01 and app01 to sql01. These three move together in one wave. old-report has no connections.', 'ok'); }
      if (id === 'split') { links(true, C.red); depLbl.set('❌ only web01 moved'); copy([-38, 3, -10], [24, 3, -10], C.azure, () => { vmWeb.visible = true; vmWebM.opacity = 1; copy([24, 3, -10], [-28, 3, -10], C.red, () => hud('🐌 web01 is now in Azure and app01 is not. Every request crosses the link and back, so the app is slow and breaks when the link drops. Move dependent servers in the same wave.', 'bad')); }); vmWeb.visible = true; }
      if (id === 'rehost') { stratLbl.set('Rehost: move the VM as it is'); vmApp.visible = true; vmAppM.opacity = 0.3; copy([-28, 3, -10], [34, 3, -10], C.azure, () => { vmAppM.opacity = 1; hud('🚚 Rehost moves app01 to an Azure VM with minimal change. Fast and low risk, but you still patch the operating system.', 'ok'); }); }
      if (id === 'replatform') { stratLbl.set('Replatform: small changes, managed host'); paas.visible = true; copy([-38, 3, -10], [44, 3, -10], C.green, () => { flash(paasM, C.amber, C.green); paasLbl.set('🌐 web01 on App Service'); hud('🔧 Replatform puts the web tier on App Service with small changes. Microsoft patches the platform; you test the app on it.', 'ok'); }); }
      if (id === 'retire') { stratLbl.set('Retire: switch it off'); flash(oldM, C.red, 0x6b7b8c, 1.5); later(1, () => { old.visible = false; hud('🗑️ Retire old-report. Archive data you must keep, get the owner to sign off and remove it from the plan. No assessment, no licence, no bill.', 'ok'); }); }
      if (id === 'rearchitect') { stratLbl.set('Rearchitect: change design and code'); flash(appM, C.amber, C.purple, 2); hud('🏗️ Rearchitecting splits the app into services that scale on their own. It gives the most cloud value and takes the longest, so it rarely fits a tight datacentre deadline.', 'info'); }
      if (id === 'replicate') {
        hud('🔁 Replicating disks to Azure while the servers keep running…', 'info');
        for (let k = 0; k < 4; k++) later(k * 0.45, () => { copy([-38, 3, -10], [24, 3, -10], C.azure); copy([-28, 3, -10], [34, 3, -10], C.purple); });
        later(3, () => { vmWebM.opacity = vmAppM.opacity = 0.6; hud('🔁 Initial copy done. Only changes are sent from now on, and users still use the old servers.', 'ok'); });
      }
      if (id === 'test') { testVm.visible = true; copy([24, 3, -10], [29, 3, 16], C.amber, () => hud('🧪 Test migration booted a copy of the VM in an isolated test VNet. Check the app, then clean up. Production and replication carry on untouched.', 'ok')); }
      if (id === 'cutover') { flash(webM, C.amber, C.azure, 2); copy([-38, 3, -10], [24, 3, -10], C.green, () => { vmWebM.opacity = vmAppM.opacity = 1; web.visible = app.visible = false; hud('✅ Cutover: shut down the source, replicate the last changes, start the Azure VMs and repoint DNS. Downtime is minutes, not days.', 'ok'); }); }
      if (id === 'rollback') { web.visible = app.visible = true; vmWebM.opacity = vmAppM.opacity = 0.3; hud('↩️ Rollback: the source servers were only shut down, not deleted, so you start them again and repoint DNS. Writes made in Azure after cutover must be carried back, so decide fast.', 'bad'); }
      if (id === 'offline') { downLbl.set('⏱️ Application down for the whole copy'); flash(dbM, C.red, 0x0063b1, 3); for (let k = 0; k < 5; k++) later(k * 0.4, () => copy([-18, 3, -10], [34, 3, 4], C.red)); later(3.2, () => hud('⛔ Offline: stop writes, back up, copy, restore, then point the app at Azure. Simple and reliable, but downtime lasts as long as the copy.', 'bad')); }
      if (id === 'online') { downLbl.set('⏱️ Down only at cutover'); for (let k = 0; k < 8; k++) later(k * 0.35, () => copy([-18, 3, -10], [34, 3, 4], C.green)); later(3.4, () => { flash(miM, C.green, C.purple, 2); hud('✅ Online: the database keeps serving while changes are replicated (for example through the Managed Instance link). You stop writes only for the final switch.', 'ok'); }); }
      if (id === 'wire') { wireLbl.set('2 TB over 500 Mbps ≈ 9 hours'); for (let k = 0; k < 4; k++) later(k * 0.4, () => copy([-28, 3, 12], [20, 3, 14], C.green)); later(2.2, () => { flash(stM, C.green, 0x008575); hud('📶 Small data, good link: copy it online with AzCopy or Storage Mover. 2 TB at 500 Mbps is about 9 hours if the link is all yours.', 'ok'); }); }
      if (id === 'box') { wireLbl.set('200 TB over 100 Mbps ≈ 6 months'); copy([-28, 3, 12], [-10, 3, 14], C.amber, () => { const from = truck.position.x; const to = 10; if (reducedMotion()) truck.position.x = to; else for (let k = 1; k <= 20; k++) later(k * 0.08, () => { truck.position.x = from + ((to - from) * k) / 20; }); later(1.8, () => { flash(stM, C.green, 0x008575); hud('📦 Too big for the wire: order Data Box devices, fill them on site, ship them back and Microsoft uploads the data. Then sync the changes over the network.', 'ok'); }); }); }
      if (id === 'sync') { wireLbl.set('Azure File Sync: cache on site, data in Azure'); copy([-28, 3, 12], [20, 3, 14], C.green, () => copy([20, 3, 14], [-28, 3, 12], C.azure, () => hud('🔄 Azure File Sync keeps the Windows file server as a fast local cache of an Azure file share. Cloud tiering keeps hot files local and the rest in Azure.', 'ok'))); }
    },
  };
}
