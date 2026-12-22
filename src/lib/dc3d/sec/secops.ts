import { THREE, C, v, mat, box, cyl, tube, person, ground, plate, glow, Packets, after, reducedMotion, type V3 } from '../kit';
import { stepLabels, type Ctx, type Ctl } from '../types';

type M = THREE.MeshStandardMaterial;
const curve = (...p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => v(...x)));

/** Log sources and the table each one lands in. */
const SRC: [string, string, number][] = [
  ['🆔 Entra sign-ins', 'SigninLogs', C.azure],
  ['☁️ Azure Activity', 'AzureActivity', C.azureLight],
  ['🖥️ Windows servers', 'SecurityEvent', 0x008575],
  ['🐧 Linux servers', 'Syslog', C.green],
  ['🧱 Firewall (CEF)', 'CommonSecurityLog', C.amber],
  ['📧 Microsoft 365 audit', 'OfficeActivity', C.purple],
];
const SZ = (k: number) => -17.5 + k * 7;
const TX = (k: number) => -22 + k * 4.4;
const A_Z = -8, B_Z = 10, SHELF_H = 0.9;

/**
 * SC-500 secops: Microsoft Sentinel. Connectors stream logs into a Log
 * Analytics workspace with two shelves (analytics tier and data lake tier), an
 * analytics rule fires, alerts group into an incident, an automation rule
 * assigns it and a playbook isolates a host. Step order matches
 * SIMS3D_SECOPS in src/data/sc-500/sims3d.ts. Prices and counts are teaching
 * numbers, not Azure prices.
 */
export function secops({ stage, hud }: Ctx): Ctl {
  const S = stage.scene;
  ground(stage, 150, 0xdde6ef);
  const packets = new Packets(stage, 0.38);
  const later = after(stage);
  const solid = (c: number, e = 0.25) => mat(c, { emissive: c, emissiveIntensity: e });
  const send = (c: THREE.Curve<THREE.Vector3>, col: number, sec: number, done?: () => void, bounce?: number) =>
    packets.send(c, col, reducedMotion() ? 0.05 : sec, done, bounce);
  const flash = (m: M, c: number, base: number, sec = 1) => { glow(m, c, 1); later(sec, () => glow(m, base, 0.25)); };

  // Tiny tween so a table can slide to the other shelf; instant under reduced motion
  const tweens: { o: THREE.Object3D; to: THREE.Vector3; t: number; sec: number; from: THREE.Vector3; done?: () => void }[] = [];
  stage.onTick((_, dt) => {
    for (let i = tweens.length - 1; i >= 0; i--) {
      const w = tweens[i];
      w.t = Math.min(1, w.t + dt / w.sec);
      w.o.position.lerpVectors(w.from, w.to, w.t * w.t * (3 - 2 * w.t));
      if (w.t >= 1) { tweens.splice(i, 1); w.done?.(); }
    }
  });
  const slide = (o: THREE.Object3D, to: V3, sec = 1, done?: () => void) => {
    const t = v(...to);
    if (reducedMotion()) { o.position.copy(t); done?.(); return; }
    tweens.push({ o, to: t, t: 0, sec, from: o.position.clone(), done });
  };

  // Sources
  S.add(plate(14, 46, 0xe8e1f5, [-39, 0, 0]));
  const srcM = SRC.map(([, , c], k) => { const m = solid(c, 0.3); S.add(box(3.4, 2.4, 3, m, [-39, 0.12, SZ(k)])); return m; });

  // Content hub / data collection rule station between the sources and the workspace
  const hubM = solid(C.azure, 0.35);
  const hub = box(4, 3.4, 4, hubM, [-30, 0.12, 0]);
  S.add(hub);
  const solCubes = [C.green, C.amber, C.purple].map((c, k) => { const m = solid(c, 0.5); const b = box(1.1, 1.1, 1.1, m, [-31.4 + k * 1.4, 4, 0]); b.visible = false; S.add(b); return b; });

  // The workspace: two shelves, analytics (fast) and data lake (cheap)
  S.add(plate(34, 40, 0xdbe9e2, [-11, 0, 1]));
  const shelfAM = solid(C.azure, 0.12), shelfBM = solid(0x5b7a99, 0.1);
  S.add(box(27, SHELF_H, 10, shelfAM, [-11, 0.12, A_Z]), box(27, SHELF_H, 10, shelfBM, [-11, 0.12, B_Z]));
  const tabM = SRC.map(([, , c]) => solid(c, 0.2));
  const tabs = SRC.map(([, , ], k) => { const b = box(3.6, 1.4, 3, tabM[k], [TX(k), 0.12 + SHELF_H, A_Z]); S.add(b); return b; });
  const customM = solid(C.red, 0.4);
  const custom = box(3.6, 1.4, 3, customM, [TX(0), 0.12 + SHELF_H, B_Z]);
  custom.visible = false;
  S.add(custom);

  // Detection and response zone
  S.add(plate(46, 30, 0xf3e9d8, [33, 0, 0]));

  // Analytics rule, alerts, incident
  const ruleM = solid(C.amber, 0.35);
  S.add(cyl(2, 3, ruleM, [14, 0.12, A_Z], 8));
  const alertM = solid(C.red, 0.7);
  const alerts = [0, 1, 2].map((k) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 10), alertM); s.position.set(14 + k * 0.6, 5.2 + k * 0.4, A_Z); s.visible = false; S.add(s); return s; });
  const incM = solid(C.amber, 0.3);
  const inc = box(5, 4.2, 1.2, incM, [27, 0.12, A_Z]);
  const inc2 = box(3.6, 3, 1, solid(C.amber, 0.3), [27, 0.12, A_Z - 6]);
  const inc3 = box(3.6, 3, 1, solid(C.amber, 0.3), [27, 0.12, A_Z + 6]);
  inc.visible = inc2.visible = inc3.visible = false;
  S.add(inc, inc2, inc3);
  const owner = person(C.green, [35, 0.1, A_Z], 1.7);
  owner.visible = false;
  S.add(owner);

  // Automation rule, playbook, host
  const autoM = solid(C.purple, 0.35), pbM = solid(C.green, 0.35), hostM = solid(0x34495e, 0.3);
  S.add(cyl(1.8, 2.6, autoM, [27, 0.12, 8], 8), box(4, 3, 3, pbM, [38, 0.12, 8]), box(3.6, 2.4, 2.6, hostM, [48, 0.12, 8]), box(3, 1.4, 3, solid(0x6b7b8c, 0.2), [48, 0.12, -2]));
  const cable = tube([v(48, 1, 6), v(48, 1.2, 3), v(48, 1.2, -1)], 0.18, C.green, 0.99);
  const dome = new THREE.Mesh(new THREE.BoxGeometry(6, 5, 5), new THREE.MeshStandardMaterial({ color: C.red, transparent: true, opacity: 0.28, depthWrite: false, emissive: C.red, emissiveIntensity: 0.4 }));
  dome.position.set(48, 2.6, 8); dome.visible = false;
  S.add(cable.mesh, dome);

  // People with the three built-in Sentinel roles
  const ROLES: [string, number, number][] = [['Reader', C.green, -20], ['Responder', C.azure, -11], ['Contributor', C.purple, -2]];
  const roleP = ROLES.map(([, c, x]) => { const p = person(c, [x, 0.1, 22], 1.8); S.add(p); return p; });

  const L = stepLabels(stage);
  const mid = (k: number) => k >= 2 && k <= 4;
  SRC.forEach(([n], k) => L.add(n, [-39, 3.4, SZ(k)], [0, 1, ...(mid(k) ? [2] : []), ...(k === 0 || k === 5 ? [4] : []), ...(k === 4 ? [3] : [])]));
  const wsLbl = L.add('📚 Log Analytics workspace + 🛡️ Sentinel', [-11, 12, -2], [0, 1, 2], 'd3-label-strong');
  const aLbl = L.add('⚡ Analytics tier: fast KQL, rules run here', [-11, 4.4, A_Z - 6.5], [3, 4, 5, 6, 7]);
  const bLbl = L.add('💧 Data lake tier: cheap, long retention', [-11, 3, B_Z + 6.5], [3]);
  SRC.forEach(([, t], k) => L.add(t, [TX(k), k % 2 ? 6 : 3.8, A_Z], [1, ...(mid(k) ? [2] : []), ...(k === 0 || k === 5 ? [4] : [])]));
  const hubLbl = L.add('', [-30, 8, 0], [1, 2]);
  const customLbl = L.add('FirewallDenied_CL', [TX(0), 3.2, B_Z], [3]);
  const lakeLbl = L.add('', [TX(3), 2.8, B_Z], [3]);
  const retLbl = L.add('', [TX(0), 7.6, A_Z], [3]);
  roleP.forEach((_, k) => L.add(`👤 ${ROLES[k][0]}`, [ROLES[k][2], 3.4, 22], [0]));
  const roleNote = L.add('', [-11, 0.2, 19], [0]);
  L.add('🔎 Analytics rule', [14, 4.4, A_Z], [4, 5, 6, 7]);
  const ruleQ = L.add('', [10, 10.5, A_Z - 4], [4]);
  stage.labels[stage.labels.length - 1].el.style.borderRadius = '12px';
  const incLbl = L.add('', [27, 6.6, A_Z], [5, 6, 7], 'd3-label-strong');
  const inc2Lbl = L.add('', [27, 4.6, A_Z - 6], [5]);
  const inc3Lbl = L.add('', [27, 4.6, A_Z + 6], [5]);
  const ownerLbl = L.add('', [35, 4, A_Z], [6, 7]);
  L.add('⚙️ Automation rule', [27, 4.4, 8], [6, 7]);
  L.add('📜 Playbook (Logic App)', [38, 5, 8], [7]);
  const hostLbl = L.add('💻 Host: ws-0143', [48, 4.8, 8], [7]);
  L.add('🏢 Corporate network', [48, 3, -2], [7]);
  void wsLbl; void aLbl; void bLbl;

  let step = 0, lake = false, bigRet = false, incidents = 1, assigned = false, isolated = false;

  const paintTables = () => {
    tabs[4].position.z = lake ? B_Z : A_Z;
    tabs[0].scale.y = bigRet ? 2.6 : 1;
    retLbl.set(bigRet ? 'SigninLogs · kept 2 years' : 'SigninLogs · kept 90 days');
    lakeLbl.set(lake ? 'CommonSecurityLog · lake tier' : '');
    lakeLbl.show(step === 3 && lake);
  };
  const paintInc = () => {
    inc.visible = step >= 5 && incidents >= 1 && step !== 4;
    inc2.visible = inc3.visible = step === 5 && incidents === 3;
    incM.color.setHex(C.amber);
    incLbl.set(`🚨 Incident #482 · High · ${assigned ? 'Active' : 'New'}${assigned ? '<br>🏷️ credential-access' : ''}`);
    inc2Lbl.set('Incident #483'); inc3Lbl.set('Incident #484');
    inc2Lbl.show(step === 5 && inc2.visible); inc3Lbl.show(step === 5 && inc3.visible);
    owner.visible = assigned && step >= 6;
    ownerLbl.set('👩‍💻 Owner: Tier 1 analyst'); ownerLbl.show(owner.visible);
  };
  const paintHost = () => {
    dome.visible = isolated; cable.mesh.visible = !isolated;
    glow(hostM, isolated ? C.red : 0x34495e, isolated ? 0.7 : 0.3);
    hostLbl.set(isolated ? '💻 Host: ws-0143 · 🔒 isolated' : '💻 Host: ws-0143');
  };
  const stream = (k: number, col: number, via: V3 | null = null, done?: () => void, bounce?: number) => {
    const p: V3[] = [[-39, 2, SZ(k)]];
    if (via) p.push(via); else p.push([-30, 4, SZ(k) / 2]);
    p.push([TX(k), 2.8, A_Z]);
    send(curve(...p), col, 1.5, done, bounce);
  };
  const landed = (k: number) => flash(tabM[k], C.amber, SRC[k][2], 0.7);
  const roleTry = (k: number, ok: boolean, msg: string) => {
    const x = ROLES[k][2];
    send(curve([x, 2, 22], [x, 7, 12], [-11, 3, B_Z + 2]), ok ? C.green : C.red, 1.3, () => { hud(msg, ok ? 'ok' : 'bad'); }, ok ? undefined : 0.6);
  };
  const raise = (k: number, many = false) => {
    stream(k, C.azure, null, () => {
      landed(k);
      later(0.3, () => {
        const n = many ? 3 : 1;
        alerts.forEach((a, i) => { a.visible = i < n; });
        send(curve([TX(k), 2.8, A_Z], [(TX(k) + 14) / 2, 7, A_Z], [14, 3, A_Z]), C.amber, 1.0, () => {
          flash(ruleM, C.red, C.amber, 2);
          hud(many ? '🔔 The query matched many times, so one noisy rule raised a pile of alerts. Tighten the query and set a threshold so analysts see signal, not noise.' : '🚨 The rule\'s KQL ran on the table, matched, and raised an alert. The alert carries the account, the IP address and the time as entities you can pivot on.', many ? 'bad' : 'ok');
        });
      });
    });
  };

  return {
    go(i) {
      step = i;
      later.cancelAll(); packets.clear(); tweens.length = 0; hud('');
      L.show(i);
      lake = false; bigRet = false; assigned = false; isolated = false; incidents = 1;
      tabs[4].position.set(TX(4), 0.12 + SHELF_H, A_Z);
      custom.visible = false; customLbl.show(false);
      solCubes.forEach((b) => (b.visible = false));
      alerts.forEach((a) => { a.visible = i >= 5; });
      assigned = i === 7;
      hubM.color.setHex(C.azure);
      roleP.forEach((p) => (p.visible = i === 0));
      hubLbl.set(i === 1 ? '📦 Content hub' : '📏 Data collection rule + Azure Monitor Agent');
      roleNote.set('Roles are set on the workspace\'s resource group');
      ruleQ.set('SigninLogs<br>| where ResultType != 0<br>| summarize fails=count() by UserPrincipalName, IPAddress<br>| where fails > 10');
      srcM.forEach((m, k) => glow(m, SRC[k][2], 0.3));
      paintTables(); paintInc(); paintHost();
      const cams: [V3, V3][] = [[[-11, 24, 40], [-11, 1, 8]], [[-20, 26, 34], [-20, 1, 0]], [[-20, 26, 34], [-20, 1, 0]], [[-6, 22, 34], [-11, 1, 3]], [[4, 26, 34], [4, 1, -6]], [[18, 22, 30], [26, 1, A_Z]], [[24, 22, 32], [29, 1, 2]], [[34, 22, 32], [40, 1, 4]]];
      const [cp, ct] = cams[i];
      const k = 1.3 * Math.max(1, 1.5 / stage.camera.aspect); // stand further back on a tall phone screen
      stage.fly([ct[0] + (cp[0] - ct[0]) * k, ct[1] + (cp[1] - ct[1]) * k, ct[2] + (cp[2] - ct[2]) * k], ct);
    },
    act(id) {
      if (id === 'r-assign') roleTry(0, false, '⛔ A Reader can see incidents and data but can\'t change them. Assigning an incident needs Microsoft Sentinel Responder.');
      if (id === 'r-resp') roleTry(1, true, '✅ A Responder can assign, close and comment on incidents. It is the usual role for a SOC analyst.');
      if (id === 'r-rule') roleTry(1, false, '⛔ A Responder can\'t create or edit analytics rules. That needs Microsoft Sentinel Contributor.');
      if (id === 'r-contrib') roleTry(2, true, '✅ A Contributor can create and edit rules, workbooks and other Sentinel content. Give it to the engineers who build detections.');

      if (id === 'install') {
        flash(hubM, C.green, C.azure, 1.5);
        solCubes.forEach((b, k) => { b.visible = false; later(0.3 + k * 0.4, () => { b.visible = true; b.position.y = 6; const drop = (n: number) => { b.position.y = Math.max(4, b.position.y - 0.5); if (n > 0) later(0.04, () => drop(n - 1)); }; drop(5); }); });
        later(1.8, () => hud('📦 One solution from the Content hub brought a data connector, a detection rule and a workbook. Install the solution, then open its connector page and finish setup.', 'ok'));
      }
      if (id === 'stream') { [0, 1, 5].forEach((k, n) => later(n * 0.5, () => stream(k, SRC[k][2], [-30, 5, 0], () => landed(k)))); later(2.6, () => hud('🔌 Connectors for Microsoft services are a few clicks: tick what to collect and the logs start to arrive in their tables, each with its own name.', 'ok')); }
      if (id === 'noperm') { stream(1, C.red, [-30, 5, 0], undefined, 0.45); later(1.4, () => hud('⛔ The connector page was set up, but the sign-in has no rights on the source, so nothing arrives. Check the permissions listed on the connector page and the data connector\'s health.', 'bad')); }

      if (id === 'win') stream(2, 0x008575, [-30, 5, 0], () => { landed(2); hud('🖥️ The Azure Monitor Agent reads Security events on the Windows server and sends them through a data collection rule into SecurityEvent. You choose All, Common or Minimal, or write an XPath filter.', 'ok'); });
      if (id === 'syslog') stream(3, C.green, [-30, 5, 0], () => { landed(3); hud('🐧 A data collection rule picks the facilities and the lowest severity (for example auth and authpriv at Warning). The agent forwards them into the Syslog table.', 'ok'); });
      if (id === 'cef') stream(4, C.amber, [-30, 5, 0], () => { landed(4); hud('🧱 The firewall sends CEF messages to a Linux forwarder that runs the Azure Monitor Agent. The data collection rule maps them into CommonSecurityLog.', 'ok'); });
      if (id === 'nodcr') { stream(2, C.red, [-30, 5, 0], undefined, 0.45); later(1.4, () => hud('⛔ Installing the agent isn\'t enough. With no data collection rule linked, the agent has nothing to collect and the table stays empty.', 'bad')); }

      if (id === 'custom') {
        custom.visible = true; customLbl.show(true); custom.position.y = 8;
        const drop = (n: number) => { custom.position.y = Math.max(0.12 + SHELF_H, custom.position.y - 0.7); if (n > 0) later(0.04, () => drop(n - 1)); };
        drop(14);
        later(0.9, () => hud('➕ A custom table ends in _CL. You define its columns, then a data collection rule sends your JSON or CSV logs into it. After that it is a table like any other.', 'ok'));
      }
      if (id === 'lake') {
        lake = true;
        slide(tabs[4], [TX(4), 0.12 + SHELF_H, B_Z], 1.2, () => { lakeLbl.set('CommonSecurityLog · lake tier'); lakeLbl.show(true); hud('💧 Noisy logs you rarely query can sit in the data lake tier: much cheaper to keep for years. Analytics rules run on the analytics tier, so use the lake for investigation and hunting, not live detection.', 'ok'); });
        lakeLbl.show(false);
      }
      if (id === 'retain') {
        bigRet = true; paintTables();
        hud('🕰️ Retention is how long a table keeps data. Interactive retention is up to two years, and long-term retention stretches it to twelve. Set it per table, so keep sign-ins longer than noisy debug logs.', 'ok');
      }
      if (id === 'back') { lake = false; bigRet = false; tabs[4].position.set(TX(4), 0.12 + SHELF_H, A_Z); paintTables(); hud(''); }

      if (id === 'fire') raise(0, false);
      if (id === 'audit') raise(5, false);
      if (id === 'noisy') raise(0, true);

      if (id === 'group') {
        incidents = 1; paintInc();
        alerts.forEach((a, k) => { a.visible = true; a.position.set(14 + k * 0.6, 5.2 + k * 0.4, A_Z); });
        alerts.forEach((a, k) => later(k * 0.4, () => send(curve([14, 5.4, A_Z], [20, 8, A_Z], [27, 3, A_Z]), C.red, 1.0, () => { if (k === 2) { flash(incM, C.red, C.amber, 1.5); hud('🗂️ Three alerts about the same account and IP became one incident. The analyst sees one story with its alerts, entities and timeline, not three separate tickets.', 'ok'); } })));
      }
      if (id === 'split') {
        incidents = 3; paintInc();
        later(0.2, () => { alerts.forEach((a) => (a.visible = true)); });
        [0, 1, 2].forEach((k) => later(k * 0.3, () => send(curve([14, 5.4, A_Z], [20, 8, A_Z + (k - 1) * 3], [27, 3, A_Z + (k - 1) * 6]), C.red, 1.0)));
        later(1.6, () => hud('🗃️ With grouping off, every alert opens its own incident. Three analysts might work the same attack. Grouping by entity keeps related alerts together.', 'bad'));
      }

      if (id === 'assign') {
        assigned = true; paintInc();
        flash(autoM, C.green, C.purple, 1.5);
        send(curve([27, 4.4, A_Z], [27, 8, 0], [27, 3, 8]), C.purple, 1.0, () => send(curve([27, 3, 8], [31, 7, 0], [35, 2, A_Z]), C.green, 1.0, () => hud('⚙️ The rule triggered when the incident was created, checked its conditions (severity High), then set the owner, the status and a tag. Rules run in the order you set, and they can close noise, run a playbook, or all three.', 'ok')));
      }
      if (id === 'noisy-close') {
        send(curve([27, 4.4, A_Z], [27, 8, 0], [27, 3, 8]), C.purple, 1.0, () => hud('🧹 An automation rule with the condition "alert comes from the test subscription" can close the incident on creation with a reason. It saves analysts from known noise.', 'info'));
      }
      if (id === 'isolate') {
        assigned = true; paintInc();
        send(curve([27, 4.4, A_Z], [27, 8, 0], [27, 3, 8]), C.purple, 0.9, () => { flash(pbM, C.green, C.green, 1.2);
          send(curve([27, 3, 8], [32, 6, 8], [38, 3, 8]), C.green, 0.9, () => send(curve([38, 3, 8], [43, 6, 8], [48, 3, 8]), C.red, 1.0, () => {
            isolated = true; paintHost();
            hud('🔒 The playbook is a Logic App. It read the host from the incident, asked Microsoft Defender for Endpoint to isolate it, then commented on the incident. The machine keeps its link to Defender but is cut off from the rest of the network.', 'ok');
          })); });
      }
      if (id === 'pbperm') {
        send(curve([27, 4.4, A_Z], [27, 8, 0], [27, 3, 8]), C.purple, 0.9, () => send(curve([27, 3, 8], [32, 6, 8], [38, 3, 8]), C.red, 1.0, () => hud('⛔ The playbook never ran. Microsoft Sentinel needs permission on the playbook\'s resource group (the Sentinel Automation Contributor role), and the playbook\'s own identity needs rights to isolate machines.', 'bad'), 0.55));
      }
      if (id === 'release') { isolated = false; paintHost(); hud(''); }
    },
  };
}
