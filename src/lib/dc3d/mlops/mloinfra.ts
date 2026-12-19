import { THREE, C, v, mat, box, person, ground, plate, glow, Packets, after, type V3 } from '../kit';
import { stepLabels, type Ctx, type Ctl } from '../types';

type M = THREE.MeshStandardMaterial;
const curve = (...p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => v(...x)));

/** [key, label, color]: first node is the source, last node is the output board, the rest are the parts of the design. */
type N = [string, string, number];
interface A { p: string[]; bad?: boolean; out: string; hud: string }

/**
 * AI-300 infra: eight stations, one per lesson. Each station is a small flow
 * (source, parts, output board); the action buttons in SCENE
 * (src/data/ai-300/areas/infra/scene.ts) send a packet along a path and show
 * whether the setup held. Step order matches SCENE.steps. The scene code
 * follows masarch.ts (AI-500).
 */
const ST_NODES: N[][] = [
  [['in', '🧑‍🔬 Meera, data scientist', 0], ['ws', '🏠 Workspace mlw-churn-prod', C.purple], ['blob', '🗄️ Blob datastore (identity)', C.azure], ['adls', '🏞️ ADLS Gen2 datastore (identity)', C.green], ['key', '🔑 Files datastore (account key)', C.amber], ['out', '…', 0]],
  [['in', '📓 A training job', 0], ['ci', '💻 Compute instance (notebook box)', C.azure], ['cl', '🖥️ Cluster: 0 to 4 nodes', C.green], ['sp', '🏷️ Low-priority GPU cluster', C.purple], ['sv', '☁️ Serverless compute', C.azure], ['ak', '☸️ Attached AKS cluster', C.amber], ['out', '…', 0]],
  [['in', '👩‍💻 Ravi, data scientist', 0], ['ds', '🧪 AzureML Data Scientist role', C.green], ['co', '🛠️ Compute Operator role (Priya)', C.purple], ['wi', '🆔 Workspace managed identity', C.azure], ['st', '🗄️ Storage account', C.amber], ['out', '…', 0]],
  [['in', '🏋️ A training job', 0], ['da', '📦 Data asset churn-train', C.azure], ['v1', '🔒 Version 1 (frozen)', C.purple], ['env', '🐳 Environment churn-train-env', C.green], ['hp', '❓ Hard-coded storage path', C.amber], ['out', '…', 0]],
  [['in', '👩‍🔧 Team A (dev workspace)', 0], ['co', '🧩 Component prep_churn_data', C.azure], ['rg', '🏛️ Registry reg-contoso-ml', C.purple], ['wb', '🏠 Workspace B (East US)', C.green], ['cp', '📋 Copy-pasted YAML', C.amber], ['out', '…', 0]],
  [['in', '🧑‍💻 Platform engineer', 0], ['bi', '📄 infra-ml-workspace.bicep', C.azure], ['wf', '🔍 what-if preview', C.amber], ['dp', '🚀 Incremental deployment', C.green], ['cl', '⌨️ az ml + YAML files', C.purple], ['pt', '🖱️ Portal clicks', 0x8a99a8], ['out', '…', 0]],
  [['in', '🔀 A merged pull request', 0], ['gh', '🐙 GitHub Actions job', C.purple], ['oidc', '🎟️ Short-lived OIDC token', C.green], ['az', '☁️ Azure (federated identity)', C.azure], ['sc', '🔑 Stored client secret', C.amber], ['git', '🌿 Git history', 0x8a99a8], ['out', '…', 0]],
  [['in', '👥 Team and jobs', 0], ['pe', '🔒 Private endpoint (your VNet)', C.green], ['ws', '🏠 Workspace (public access off)', C.purple], ['mv', '🛡️ Managed VNet: approved outbound', C.azure], ['rl', '✅ Rule: pypi.org', C.amber], ['out', '…', 0]],
];

const ACTS: Record<string, A>[] = [
  { open: { p: ['in', 'ws', 'out'], out: 'Jobs, models, data assets and endpoints: one place', hud: '✅ The workspace is the top-level place for everything the team builds. It comes with a storage account, a key vault and Application Insights.' },
    read: { p: ['in', 'ws', 'blob', 'out'], out: 'churn_blob read as meera@contoso.com', hud: '✅ An identity-based datastore reads the data as the person (or the compute identity). No secret is stored, and the storage logs show who read it.' },
    lake: { p: ['in', 'ws', 'adls', 'out'], out: 'churn_adls: raw events read as meera', hud: '✅ ADLS Gen2 suits big analytics data with folders. It connects the same way: a datastore, no key.' },
    key: { p: ['in', 'ws', 'key', 'out'], bad: true, out: 'Worked with the shared key. Who read it? Unknown.', hud: '⚠️ A credential-based datastore keeps an account key in the workspace key vault. It works for everyone, but the key can leak and needs rotating, and the logs can\'t tell people apart.' },
    norole: { p: ['in', 'blob'], bad: true, out: '403 · Ravi has no Storage Blob Data Reader role', hud: '⛔ Identity-based access means the person needs a role on the storage account. The datastore is only the pointer.' } },
  { train: { p: ['in', 'cl', 'out'], out: 'Scaled 0 → 4 nodes, job done, back to 0', hud: '✅ A compute cluster scales out for the job and back to its minimum, zero, when it is idle, so you pay only while it runs.' },
    spot: { p: ['in', 'sp', 'out'], out: 'Low-priority nodes: cheaper, may be taken back', hud: '✅ Low-priority nodes cost less and can be preempted. Good for jobs that checkpoint and can restart. Each VM family has its own quota.' },
    serverless: { p: ['in', 'sv', 'out'], out: 'Nothing to create: pick a VM size and run', hud: '✅ Serverless compute needs no cluster. You choose the size in the job and Azure Machine Learning manages the machines.' },
    aks: { p: ['in', 'ak', 'out'], out: 'Scheduled on aks-ml-prod (you run the cluster)', hud: '☸️ Kubernetes compute is attached, not created. Your team runs the cluster and its nodes; Azure Machine Learning schedules work on it.' },
    forgot: { p: ['in', 'ci'], bad: true, out: 'Instance left running all weekend. Billed.', hud: '⚠️ A compute instance is a personal workstation that bills while it runs. Stop it when you finish or set an idle shutdown.' } },
  { submit: { p: ['in', 'ds', 'out'], out: 'Job submitted and tracked', hud: '✅ Data Scientist can run experiments, create environments and submit jobs in the workspace.' },
    mkc: { p: ['in', 'ds'], bad: true, out: '403 · create compute needs another role', hud: '⛔ Data Scientist can\'t create or delete compute or change the workspace. That is on purpose: cost and settings stay with the people who own them.' },
    ops: { p: ['in', 'co', 'out'], out: 'cpu-cluster created by Priya', hud: '✅ Compute Operator manages compute and nothing else. Give it to the person who watches the bill.' },
    store: { p: ['in', 'wi', 'st', 'out'], out: 'Workspace identity read the storage, no key used', hud: '✅ The workspace has a managed identity. Give it a role on the storage account and jobs read data without any key.' } },
  { latest: { p: ['in', 'da', 'out'], out: 'azureml:churn-train:2 resolved to the December folder', hud: '✅ A job asks for a data asset by name and version, and the workspace resolves the path. Move the data and only the asset changes.' },
    old: { p: ['in', 'v1', 'out'], out: 'Re-ran with version 1: same rows as in November', hud: '🔒 Versions are immutable. Old data stays reachable by its version, so an old model can be reproduced.' },
    env: { p: ['in', 'env', 'out'], out: 'Same image and packages on every node', hud: '✅ An environment pins the base image and the packages. The job runs the same on a laptop-sized instance and on a cluster.' },
    hard: { p: ['in', 'hp'], bad: true, out: 'Path moved. The job broke at 2 a.m.', hud: '⛔ A storage URL typed into code breaks when the folder moves and records nothing about which data trained the model.' } },
  { build: { p: ['in', 'co', 'out'], out: 'Reusable step: inputs, outputs, command, environment', hud: '✅ A component is a reusable pipeline step defined in YAML, so it can be reviewed and versioned like code.' },
    publish: { p: ['in', 'rg', 'out'], out: 'prep_churn_data@1 published to westeurope and eastus', hud: '✅ A registry sits outside any workspace and replicates to the regions you list. Its assets use only other registry assets.' },
    use: { p: ['in', 'rg', 'wb', 'out'], out: 'Workspace B runs prep_churn_data@1 from the registry', hud: '✅ Any workspace with access can use a registry component, even in another region. One copy, many users.' },
    copy: { p: ['in', 'cp'], bad: true, out: 'Two copies of the YAML. They drifted in March.', hud: '⛔ Copying files between workspaces creates versions nobody owns. Share through a registry instead.' } },
  { preview: { p: ['in', 'bi', 'wf', 'out'], out: 'Resource changes: 5 to create', hud: '🔍 what-if shows what a deployment would create, change or leave alone, before anything happens.' },
    deploy: { p: ['in', 'bi', 'dp', 'out'], out: 'Workspace + storage + key vault + App Insights deployed', hud: '✅ Bicep describes the workspace and what it depends on. One command makes the same thing in dev and in prod.' },
    again: { p: ['in', 'bi', 'dp', 'out'], out: 'No changes: nothing was rebuilt', hud: '✅ Deployments are incremental. Running the file again changes only what differs.' },
    assets: { p: ['in', 'cl', 'out'], out: 'Compute and datastores created from YAML', hud: '✅ What lives inside the workspace (compute, datastores, environments, components) is created with az ml and YAML files kept in Git.' },
    clicks: { p: ['in', 'pt'], bad: true, out: 'Dev and prod now differ and nobody knows how', hud: '⚠️ Clicking in the portal can\'t be reviewed or repeated. It works for exploring and fails for a second environment.' } },
  { merge: { p: ['in', 'gh', 'oidc', 'az', 'out'], out: 'Logged in with a 10-minute token. Workspace deployed.', hud: '✅ The job asks GitHub for an OIDC token, Azure trusts it through a federated credential and nothing long-lived is stored.' },
    secret: { p: ['in', 'gh', 'sc'], bad: true, out: 'Client secret expired on Monday. Pipeline red.', hud: '⚠️ A stored client secret expires and can leak from logs or forks. OIDC removes the secret from the picture.' },
    bigfile: { p: ['in', 'git'], bad: true, out: 'train.csv (2 GB) is in history for good', hud: '⛔ Data and models don\'t belong in Git. Keep code, YAML and Bicep in Git, and track data and models as Azure Machine Learning assets.' } },
  { scan: { p: ['in', 'ws'], bad: true, out: 'Refused: public network access is disabled', hud: '⛔ With public access off, the workspace endpoint is not reachable from the internet at all.' },
    team: { p: ['in', 'pe', 'ws', 'out'], out: 'Reached through the private endpoint from the VPN', hud: '✅ A private endpoint puts the workspace on a private IP in your virtual network. Your team connects over that network.' },
    pip: { p: ['in', 'mv', 'rl', 'out'], out: 'pip install allowed: pypi.org is an approved rule', hud: '✅ With approved-outbound isolation, jobs reach only what you allow. You add a rule for the package index.' },
    exfil: { p: ['in', 'mv'], bad: true, out: 'Blocked: unknown-host.example is not approved', hud: '⛔ A job (or a stolen script) can\'t send data to a host you haven\'t approved. That is data exfiltration protection.' } },
];

export function mloinfra({ stage, hud, cost }: Ctx): Ctl {
  const S = stage.scene;
  ground(stage, 190, 0xdde6ef);
  const packets = new Packets(stage, 0.4);
  const later = after(stage);
  const solid = (c: number, e = 0.25) => mat(c, { emissive: c, emissiveIntensity: e });
  const flash = (m: M, c: number, base: number, sec = 1) => { glow(m, c, 1); later(sec, () => glow(m, base, 0.25)); };
  const L = stepLabels(stage);

  const COL = [-54, -18, 18, 54];
  const ROW = [-42, 0, 42];
  const PLATES = [0xe3ecf7, 0xeee8f8, 0xe2f0e4, 0xf7ece0, 0xe0eef2, 0xe9e4f5, 0xf0e8e8, 0xe6eef7, 0xf2ece0, 0xe4efe9, 0xece6f4];
  const hi = (p: V3, y = 1.6): V3 => [p[0], y, p[2]];
  const path = (a: V3, b: V3) => curve(hi(a), [(a[0] + b[0]) / 2, 4, (a[2] + b[2]) / 2], hi(b));

  interface Node { pos: V3; m: M | null; base: number; out?: { set(t: string): void } }
  const nodes: Record<string, Node>[] = [];
  const outs: M[] = [];
  const centre: [number, number][] = [];

  ST_NODES.forEach((list, k) => {
    const cx = COL[k % 4], cz = ROW[Math.floor(k / 4)];
    centre.push([cx, cz]);
    S.add(plate(32, 20, PLATES[k], [cx, 0, cz]));
    const tools = list.slice(1, -1);
    const map: Record<string, Node> = {};
    list.forEach(([key, label, color], j) => {
      let pos: V3, m: M | null = null, dy = 3.8;
      if (j === 0) { pos = [cx - 11, 0.1, cz]; S.add(person(C.azure, pos, 1.7)); dy = 4.2; }
      else if (j === list.length - 1) { pos = [cx + 11, 0.8, cz]; m = solid(0x1b1a19, 0.15); m.emissive.setHex(0x223355); S.add(box(5, 3.2, 0.4, m, pos)); outs.push(m); dy = 3.2; }
      else { const n = tools.length; pos = [cx - 1, 0.1, cz + (n === 1 ? 0 : -8 + (16 * (j - 1)) / (n - 1))]; m = solid(color, 0.3); S.add(box(4, 3, 3.4, m, pos)); }
      const lab = L.add(label, [pos[0], pos[1] + dy, pos[2]], [k], j > 0 && j < list.length - 1 ? 'd3-label-strong' : '');
      map[key] = { pos, m, base: color, out: j === list.length - 1 ? lab : undefined };
    });
    nodes.push(map);
  });

  const bad = (m: M) => flash(m, C.red, 0x1b1a19, 1.4);
  const ok = (m: M) => flash(m, C.green, 0x1b1a19, 1.4);

  let step = 0;
  const run = (k: number, a: A) => {
    const N = nodes[k];
    const walk = (i: number) => {
      if (i >= a.p.length - 1) {
        const last = N[a.p[a.p.length - 1]];
        if (a.bad) { if (last.m) flash(last.m, C.red, last.base, 1.6); const o = N.out; if (o.m) bad(o.m); }
        else { const o = N.out; if (o.m) ok(o.m); }
        N.out.out?.set(a.out);
        hud(a.hud, a.bad ? 'bad' : 'ok');
        return;
      }
      const from = N[a.p[i]], to = N[a.p[i + 1]];
      packets.send(path(from.pos, to.pos), a.bad && i === a.p.length - 2 ? C.red : C.azure, 0.8, () => {
        if (to.m && i + 1 < a.p.length - 1) flash(to.m, C.amber, to.base, 0.7);
        later(0.15, () => walk(i + 1));
      });
    };
    walk(0);
  };

  return {
    go(i) {
      step = i;
      later.cancelAll();
      packets.clear();
      hud('');
      L.show(i);
      cost(0, 'month', '');
      nodes.forEach((N) => { Object.values(N).forEach((n) => { if (n.m && n.base) glow(n.m, n.base, 0.25); n.out?.set('…'); }); });
      outs.forEach((m) => glow(m, 0x223355, 0.4));
      const [cx, cz] = centre[i];
      stage.fly([cx, 20, cz + 28], [cx, 1, cz]);
    },
    act(id) {
      const a = ACTS[step]?.[id];
      if (!a) return;
      later.cancelAll(); packets.clear(); run(step, a);
    },
  };
}
