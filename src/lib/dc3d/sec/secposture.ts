import { THREE, C, v, mat, box, cyl, tube, person, ground, plate, glow, Packets, after, reducedMotion, type V3 } from '../kit';
import { stepLabels, type Ctx, type Ctl } from '../types';

type M = THREE.MeshStandardMaterial;
const curve = (...p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => v(...x)));

/** One recommendation: where it shows up, what it says and how many score points fixing it earns. */
interface Rec { res: string; text: string; w: number }
const RECS: Rec[] = [
  { res: 'vmWeb', text: 'Close RDP and SSH to the internet', w: 14 },
  { res: 'vmApp', text: 'Fix OS vulnerabilities', w: 8 },
  { res: 'st', text: 'Turn off public network access', w: 12 },
  { res: 'sql', text: 'Turn on auditing', w: 7 },
  { res: 'kv', text: 'Turn on purge protection', w: 5 },
  { res: 'vmWeb', text: 'Trim the identity role to what it needs', w: 12 },
];
const BASE = 42;
const MCSB = ['NS-1 Network', 'PV-5 Vulns', 'DP-3 Transit', 'LT-3 Logging', 'DP-8 Keys', 'PA-7 Least priv.'];
const NIST = ['SC-7 Boundary', 'RA-5 Scanning', 'SC-28 At rest', 'AU-12 Audit', 'SC-12 Keys', 'AC-6 Least priv.'];

/**
 * SC-500 posture: Defender for Cloud on a small estate. Turn on plans,
 * recommendations appear, the secure score rises as they are fixed, an attack
 * path runs from the internet to a storage account and one fix breaks it.
 * Step order matches SIMS3D_SECPOSTURE in src/data/sc-500/sims3d.ts. Scores and
 * weights are teaching numbers, not Defender for Cloud's real values.
 */
export function secposture({ stage, hud, meter }: Ctx): Ctl {
  const S = stage.scene;
  ground(stage, 150, 0xdde6ef);
  const packets = new Packets(stage, 0.4);
  const later = after(stage);
  const solid = (c: number, e = 0.25) => mat(c, { emissive: c, emissiveIntensity: e });
  const send = (c: THREE.Curve<THREE.Vector3>, col: number, sec: number, done?: () => void, bounce?: number) =>
    packets.send(c, col, reducedMotion() ? 0.05 : sec, done, bounce);
  const flash = (m: M, c: number, base: number, sec = 1) => { glow(m, c, 1); later(sec, () => glow(m, base, 0.25)); };

  // Internet edge: a cloud, an attacker and the public gateway
  S.add(plate(18, 22, 0xe8e1f5, [-36, 0, 0]));
  const cloudM = mat(0xf4f7fb);
  for (const [x, y, z, r] of [[-39, 5, 0, 2.4], [-35, 5.6, 1.5, 2.8], [-33, 4.8, -1.5, 2.2], [-37, 4.6, -2, 2]] as number[][]) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), cloudM);
    s.position.set(x, y, z);
    S.add(s);
  }
  const attacker = person(C.red, [-38, 0.1, 7], 1.7);
  const gwM = solid(0x6b7b8c, 0.2);
  S.add(attacker, box(2.4, 2.4, 3, gwM, [-29, 0.12, 0]));

  // The estate: two VMs, storage, SQL, Key Vault
  S.add(plate(62, 36, 0xd6e6f5, [6, 0, 0]));
  const res: Record<string, { at: V3; top: number; m: M }> = {};
  const addRes = (key: string, mesh: THREE.Mesh, at: V3, top: number, m: M) => { S.add(mesh); res[key] = { at, top, m }; };
  const vmWebM = solid(C.azure, 0.3), vmAppM = solid(C.azure, 0.3), stM = solid(0x008575, 0.3), sqlM = solid(C.purple, 0.3), kvM = solid(C.amber, 0.3);
  addRes('vmWeb', box(4.4, 3, 3.4, vmWebM, [-14, 0.12, -8]), [-14, 0.12, -8], 3.4, vmWebM);
  addRes('vmApp', box(4.4, 3, 3.4, vmAppM, [-14, 0.12, 8]), [-14, 0.12, 8], 3.4, vmAppM);
  addRes('st', cyl(2.4, 3, stM, [6, 0.12, -10]), [6, 0.12, -10], 3.4, stM);
  addRes('sql', cyl(2.4, 3, sqlM, [6, 0.12, 8]), [6, 0.12, 8], 3.4, sqlM);
  addRes('kv', cyl(1.8, 2.4, kvM, [20, 0.12, -8]), [20, 0.12, -8], 2.8, kvM);
  const dataM = solid(C.red, 0.5);
  for (let k = 0; k < 3; k++) S.add(box(0.9, 0.9, 0.9, dataM, [4.4 + k * 1.2, 3.2, -10]));
  const hubM = solid(C.azure, 0.45);
  S.add(box(4, 6, 4, hubM, [28, 0.12, 6]));

  // Defender plan shields and recommendation badges
  const shieldGeo = new THREE.OctahedronGeometry(0.85);
  const shields: Record<string, { m: M; mesh: THREE.Mesh }> = {};
  const badgeGeo = new THREE.SphereGeometry(0.95, 14, 10);
  const badges: Record<string, { m: M; mesh: THREE.Mesh }> = {};
  for (const [k, r] of Object.entries(res)) {
    const sm = solid(C.azureLight, 0.7);
    const sh = new THREE.Mesh(shieldGeo, sm); sh.position.set(r.at[0], r.top + 1.6, r.at[2]); sh.visible = false; S.add(sh); shields[k] = { m: sm, mesh: sh };
    const bm = solid(C.red, 0.6);
    const bd = new THREE.Mesh(badgeGeo, bm); bd.position.set(r.at[0] + 2.4, r.top + 0.6, r.at[2] + 1.6); bd.visible = false; S.add(bd); badges[k] = { m: bm, mesh: bd };
  }

  // Secure score tower and the control tiles (tiles show on the standards step only)
  const tiles = new THREE.Group();
  S.add(tiles);
  const SEG = 10;
  const segM = Array.from({ length: SEG }, (_, k) => { const m = solid(0x8a99a8, 0.1); S.add(box(2.6, 0.9, 2.6, m, [38, 0.12 + k * 1.05, -4])); return m; });
  const tileM = MCSB.map((_, k) => { const m = solid(C.red, 0.35); const b = box(6.6, 0.6, 3, m, [-12 + k * 8, 0.12, -26]); tiles.add(b); return m; });

  // Attack path: internet to VM, VM to storage by its managed identity
  const link0 = tube([v(-29, 2.4, 0), v(-22, 4, -5), v(-14, 3.2, -8)], 0.22, C.red, 0.99);
  const link1 = tube([v(-14, 3.2, -8), v(-4, 5, -12), v(6, 3.4, -10)], 0.22, C.red, 0.99);
  S.add(link0.mesh, link1.mesh);

  const L = stepLabels(stage);
  /** Make the label just added a left-aligned block instead of a one-line pill. */
  const block = () => { const st = stage.labels[stage.labels.length - 1].el.style; st.borderRadius = '12px'; st.textAlign = 'left'; st.lineHeight = '1.35'; };
  L.add('👤 Attacker', [-38, 2.8, 7], [0, 5, 6, 7]);
  const edgeLbl = L.add('🌐 Internet edge', [-36, 8.5, 0], [0, 1, 2, 5, 6], 'd3-label-strong');
  const gwLbl = L.add('🚪 Public IP · RDP 3389', [-29, 3.8, 0], [0, 5, 6]);
  const names: Record<string, string> = { vmWeb: '🖥️ vm-web', vmApp: '🖥️ vm-app', st: '🗄️ Storage · sensitive data', sql: '🛢️ SQL database', kv: '🔐 Key Vault' };
  for (const [k, r] of Object.entries(res)) L.add(names[k], [r.at[0], r.top + 1.9, r.at[2]], 'all', k === 'st' ? 'd3-label-strong' : '');
  const hubLbl = L.add('🛡️ Defender for Cloud', [28, 7.4, 6], 'all', 'd3-label-strong');
  const planLbl = L.add('', [28, 11.5, 6], [1]);
  block();
  const board = L.add('', [10, 0, 29], [2, 3]);
  block();
  const scoreLbl = L.add('', [38, 11.8, -4], [2, 3, 4, 6, 7]);
  const badgeLbl: Record<string, ReturnType<typeof L.add>> = {};
  for (const [k, r] of Object.entries(res)) badgeLbl[k] = L.add('', [r.at[0], 0.3, r.at[2] + 3.4], [2, 3, 4, 6], 'd3-label-bad');
  const std = L.add('', [8, 7.6, -26], [4], 'd3-label-strong');
  MCSB.forEach((_, k) => L.add('', [-12 + k * 8, k % 2 ? 4.4 : 2, -26], [4]));
  const tileLbl = stage.labels.slice(-MCSB.length);
  const p1 = L.add('① Internet-facing VM', [-22, 7.2, -5], [5, 6]);
  const p2 = L.add('② Managed identity', [-4, 8, -12], [5, 6]);
  const p3 = L.add('③ Sensitive data', [6, 8.6, -10], [5, 6]);
  const alertLbl: Record<string, ReturnType<typeof L.add>> = {};
  for (const [k, r] of Object.entries(res)) alertLbl[k] = L.add('', [r.at[0], r.top + 4.8, r.at[2]], [7], 'd3-label-bad');
  void tileLbl; void hubLbl; void edgeLbl; void gwLbl; void p1; void p2; void p3;

  let step = 0;
  let plansOn = false, recsOn = false, nist = false;
  const fixed = new Set<number>();
  const score = () => BASE + RECS.reduce((s, r, i) => s + (fixed.has(i) ? r.w : 0), 0);
  const pathAlive = () => !fixed.has(0) && !fixed.has(5);

  const paintScore = () => {
    const sc = score();
    segM.forEach((m, k) => { const on = sc >= (k + 1) * 10 - 4; const c = !on ? 0x8a99a8 : sc < 50 ? C.red : sc < 75 ? C.amber : C.green; m.color.setHex(c); glow(m, c, on ? 0.55 : 0.1); });
    scoreLbl.set(`🏆 Secure score ${sc}%`);
    meter?.(`🏆 Secure score <b>${sc}%</b> · ${fixed.size} of ${RECS.length} recommendations fixed`);
  };
  const paintBoard = () => {
    board.set(`<b>Recommendations</b><br>${RECS.map((r, i) => `${fixed.has(i) ? '✅' : '⬜'} ${r.text} +${r.w}`).join('<br>')}`);
  };
  const paintBadges = () => {
    for (const k of Object.keys(res)) {
      const n = RECS.filter((r, i) => r.res === k && !fixed.has(i)).length;
      const show = recsOn && n > 0;
      badges[k].mesh.visible = show;
      badgeLbl[k].set(show ? `⚠️ ${n}` : '');
      badgeLbl[k].show(show && [2, 3, 4, 6].includes(step));
    }
  };
  const paintTiles = () => {
    let ok = 0;
    tileM.forEach((m, k) => { const f = fixed.has(k); if (f) ok++; m.color.setHex(f ? C.green : C.red); glow(m, f ? C.green : C.red, 0.4); });
    std.set(`📋 ${nist ? 'NIST SP 800-53 Rev. 5' : 'Microsoft cloud security benchmark'} · ${ok} of 6 controls passing`);
    (nist ? NIST : MCSB).forEach((t, k) => tileLbl[k].el.innerHTML = t);
  };
  const paintShields = () => { for (const k of Object.keys(shields)) { shields[k].mesh.visible = plansOn; glow(shields[k].m, C.azureLight, 0.7); } };
  const paintPath = () => {
    const live = pathAlive();
    const seg = (t: ReturnType<typeof tube>, broken: boolean) => { t.mesh.visible = step === 5 || step === 6; t.mat.color.setHex(broken ? C.green : C.red); glow(t.mat, broken ? C.green : C.red, broken ? 0.2 : 0.6); t.mat.opacity = broken ? 0.3 : 1; t.mat.transparent = true; t.mat.needsUpdate = true; };
    seg(link0, fixed.has(0)); seg(link1, fixed.has(5));
    glow(dataM, live || step < 5 ? C.red : C.green, 0.5);
    dataM.color.setHex(live || step < 5 ? C.red : C.green);
  };
  const paintAll = () => { paintScore(); paintBoard(); paintBadges(); paintTiles(); paintShields(); paintPath(); };
  const fix = (...ids: number[]) => { ids.forEach((i) => fixed.add(i)); paintAll(); };
  const unfix = () => { fixed.clear(); paintAll(); };

  const toRes = (k: string): V3 => [res[k].at[0], res[k].top, res[k].at[2]];
  const attack = (k: string, col: number, done: () => void, bounce?: number) =>
    send(curve([-38, 2, 7], [(-38 + res[k].at[0]) / 2, 12, (7 + res[k].at[2]) / 2], toRes(k)), col, 1.4, done, bounce);
  const trace = () => {
    packets.clear();
    send(curve([-38, 2, 7], [-33, 4, 2], [-29, 2.4, 0]), C.red, 0.8, () => {
      flash(gwM, C.red, 0x6b7b8c, 1.5);
      send(link0.curve, C.red, 1.1, () => {
        if (fixed.has(0)) { hud('🧱 The path is broken at link ①: RDP is closed, so the attacker never gets onto the VM. The attack path analysis no longer lists it.', 'ok'); return; }
        flash(vmWebM, C.red, C.azure, 1.5);
        send(link1.curve, C.red, 1.1, () => {
          if (fixed.has(5)) { hud('🧱 The path is broken at link ②: the identity no longer holds a role on the account, so the attacker is stuck on the VM. A smaller blast radius, and the path is gone from the list.', 'ok'); return; }
          flash(stM, C.red, 0x008575, 1.5);
          hud('🚨 The attacker reached the VM from the internet, used its managed identity, and read the storage account with the sensitive data. Three weak spots made one route.', 'bad');
        }, fixed.has(5) ? 0.5 : undefined);
      }, fixed.has(0) ? 0.45 : undefined);
    });
  };
  const alertMsg: Record<string, [string, string]> = {
    vmWeb: ['🔨 Brute force on RDP', 'Defender for Servers saw hundreds of failed sign-ins from one address, then a success. It raises a high-severity alert with the source IP and the account.'],
    sql: ['💉 SQL injection', 'Defender for Databases saw a query shaped like SQL injection from an unusual app. The alert names the statement and the client, so you can block it and check the data.'],
    kv: ['🕵️ Unusual access', 'Defender for Key Vault saw a vault read from a TOR exit node by a caller that has never touched it. The alert is raised before the secret is misused.'],
    st: ['🦠 Malware upload', 'Defender for Storage scanned a blob on upload and found malware. It raises an alert, and malware scanning can tag the blob so apps skip it.'],
  };
  const threat = (k: string) => {
    packets.clear();
    attack(k, C.red, () => {
      flash(res[k].m, C.red, { vmWeb: C.azure, sql: C.purple, kv: C.amber, st: 0x008575 }[k] ?? C.azure, 2);
      alertLbl[k].set(alertMsg[k][0]); alertLbl[k].show(true);
      send(curve(toRes(k), [(res[k].at[0] + 28) / 2, 12, (res[k].at[2] + 6) / 2], [28, 6, 6]), C.amber, 1.1, () => {
        flash(hubM, C.amber, C.azure, 1.5);
        hud(`🚨 ${alertMsg[k][1]}`, 'bad');
      });
    });
  };

  return {
    go(i) {
      step = i;
      later.cancelAll(); packets.clear(); hud('');
      L.show(i);
      plansOn = i >= 2;
      recsOn = i >= 2;
      nist = false;
      fixed.clear();
      if (i === 4) { fixed.add(3); fixed.add(4); }
      if (i === 7) RECS.forEach((_, k) => fixed.add(k));
      planLbl.set('Plans off:<br>⬜ Servers<br>⬜ Storage<br>⬜ Databases<br>⬜ Key Vault<br>⬜ AI services');
      Object.keys(alertLbl).forEach((k) => { alertLbl[k].set(''); alertLbl[k].show(false); });
      paintAll();
      if (plansOn) planLbl.set('Plans on:<br>✅ Servers<br>✅ Storage<br>✅ Databases<br>✅ Key Vault<br>✅ AI services');
      attacker.visible = [0, 5, 6, 7].includes(i);
      if (i === 5) later(1.2, trace);
      const cams: [V3, V3][] = [[[-2, 34, 54], [-2, 0, 0]], [[8, 26, 44], [8, 2, 0]], [[6, 26, 44], [6, 2, 0]], [[10, 26, 44], [10, 2, 0]], [[8, 26, 30], [8, 1, -10]], [[-8, 24, 36], [-12, 2, -6]], [[-8, 24, 36], [-12, 2, -6]], [[8, 28, 48], [4, 2, 0]]];
      tiles.visible = i === 4;
      const [cp, ct] = cams[i];
      const k = 1.3 * Math.max(1, 1.5 / stage.camera.aspect); // stand further back on a tall phone screen
      stage.fly([ct[0] + (cp[0] - ct[0]) * k, ct[1] + (cp[1] - ct[1]) * k, ct[2] + (cp[2] - ct[2]) * k], ct);
    },
    act(id) {
      if (id === 'plans') {
        plansOn = true;
        planLbl.set('Plans on:<br>✅ Servers<br>✅ Storage<br>✅ Databases<br>✅ Key Vault<br>✅ AI services');
        Object.keys(res).forEach((k, n) => { shields[k].mesh.visible = false; later(0.25 + n * 0.35, () => send(curve([28, 5, 6], [(28 + res[k].at[0]) / 2, 12, 2], [res[k].at[0], res[k].top + 1.6, res[k].at[2]]), C.azureLight, 0.8, () => { shields[k].mesh.visible = true; glow(shields[k].m, C.azureLight, 1.2); })); });
        later(2.4, () => hud('🛡️ Each plan switches on threat protection for one kind of resource. Foundational CSPM stays free; the workload plans bill per resource. Turn them on per subscription, or per resource type.', 'ok'));
      }
      if (id === 'free') {
        plansOn = false; paintShields();
        planLbl.set('Free foundational CSPM only:<br>recommendations and score,<br>no threat alerts');
        hud('🆓 Free foundational CSPM still gives recommendations and a secure score. It does not watch for live attacks: that is what the workload plans add.', 'info');
      }
      if (id === 'off') { plansOn = false; paintShields(); planLbl.set('Plans off:<br>⬜ Servers<br>⬜ Storage<br>⬜ Databases<br>⬜ Key Vault<br>⬜ AI services'); hud(''); }
      if (id === 'easm') {
        for (const k of ['vmWeb', 'st']) send(curve([-29, 2.4, 0], [(-29 + res[k].at[0]) / 2, 9, res[k].at[2] / 2], toRes(k)), C.azureLight, 1.2, () => { flash(res[k].m, C.amber, k === 'st' ? 0x008575 : C.azure, 1.5); });
        later(1.4, () => hud('🔭 Scanning from the outside finds what an attacker would find: a public IP with RDP open on vm-web, and a storage endpoint that answers. Defender EASM does the same across everything your company owns on the internet.', 'info'));
      }
      if (id === 'scan') {
        recsOn = false; paintBadges();
        Object.keys(res).forEach((k, n) => later(0.3 + n * 0.3, () => { recsOn = true; paintBadges(); send(curve([28, 5, 6], [(28 + res[k].at[0]) / 2, 11, 2], toRes(k)), C.amber, 0.7); }));
        later(2.2, () => hud('🔎 Defender for Cloud checks each resource against the security benchmark and the vulnerability scan. Each red badge counts the open recommendations on that resource.', 'info'));
      }
      if (id === 'fix-top') {
        const next = RECS.map((r, i) => ({ i, w: r.w })).filter((x) => !fixed.has(x.i)).sort((a, b) => b.w - a.w)[0];
        if (next) { fix(next.i); hud(`✅ Fixed "${RECS[next.i].text}". The secure score is now ${score()}%. Fix the heaviest ones first: they move the score most.`, 'ok'); }
      }
      if (id === 'fix-all') { fix(...RECS.map((_, i) => i)); hud(step === 4 ? '✅ Every control that a recommendation maps to now passes. The standard shows the same facts as the recommendations, grouped by control.' : `✅ Everything fixed: the secure score is ${score()}%. A score is a ratio of points earned to points available, so it can move down again when a new resource arrives.`, 'ok'); }
      if (id === 'reset') { unfix(); hud(''); }
      if (id === 'nist') { nist = true; paintTiles(); hud('➕ Adding NIST SP 800-53 shows the same findings against a second list of controls. One fix can pass controls in several standards.', 'info'); }
      if (id === 'trace') trace();
      if (id === 'cut-port') { fix(0); hud('🔒 RDP now needs just-in-time access or Bastion, so link ① is cut. Rerun the attack to see it stop at the VM.', 'ok'); later(0.5, trace); }
      if (id === 'cut-role') { fix(5); hud('🔑 The VM identity now has only the role it needs, on the container it needs. Link ② is cut. Rerun the attack to see it stop.', 'ok'); later(0.5, trace); }
      if (id === 'cut-sql') { fix(3); hud('✅ Auditing is a good fix, and the score went up. But it is not on the attack path, so the route to the storage account is still open.', 'bad'); later(0.5, trace); }
      if (id === 'vm-brute') threat('vmWeb');
      if (id === 'sql-inj') threat('sql');
      if (id === 'kv-odd') threat('kv');
      if (id === 'st-mal') threat('st');
    },
  };
}
