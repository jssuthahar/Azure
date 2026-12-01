import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const pts = (pre: string) =>
  [1, 2, 3, 4, 5].map((n) => `<i class="vbk-pt ${pre}${n} msd-pop msd-mono">night ${n}</i>`).join('');

const spec: ExplainerSpec = {
  id: 'vm-backup-vault',
  lesson: 'recovery-services-and-backup-vaults',
  title: {
    main: 'Back up the VM, <em>and protect the backups.</em>',
    sub: 'Recovery Services vault, backup policy, snapshot and vault tiers, restore choices and soft delete.',
  },
  summary: 'An animation of Contoso protecting vm-prod01. A Recovery Services vault is created in the same region as the VM, and a VM in another region needs its own vault. A policy named DailyAt23-Keep60 runs a nightly backup. Each run takes an instant restore snapshot kept for 2 days and copies the data to the vault tier, so older recovery points exist only in the vault. A restore can create a new VM, restore disks, replace the existing VM or recover files. When someone deletes the backup data, soft delete keeps it recoverable for 14 days by default, and always-on soft delete, immutability and multi-user authorization protect the vault further.',
  html: `
  <div class="vbk">
    <div class="vbk-vm msd-node"><span class="ic">${I.server}</span><span><b>vm-prod01</b><small class="msd-mono">East US</small></span></div>
    <div class="vbk-eu msd-node msd-reveal"><span class="ic">${I.server}</span><span><b>vm-web-weu</b><small class="msd-mono">West Europe · needs its own vault</small></span></div>
    <div class="vbk-vault msd-card">
      <div class="vbk-vh"><span class="vbk-vi">${I.lock}</span><span><b>rsv-contoso-eus</b><small class="msd-mono">Recovery Services vault · GRS</small></span></div>
      <div class="vbk-pol msd-chip msd-reveal">policy DailyAt23-Keep60 · daily 23:00 · keep 60</div>
      <div class="vbk-tiers">
        <div class="vbk-tier vbk-snap"><div class="msd-label">Snapshot tier · 2 days</div><div class="vbk-pts">${pts('sn')}</div></div>
        <div class="vbk-tier vbk-vt"><div class="msd-label">Vault tier</div><div class="vbk-pts">${pts('vt')}</div></div>
      </div>
      <div class="vbk-sd msd-pill warn msd-pop">${I.clock}<span class="vbk-sdt">soft delete · 14 days</span></div>
      <div class="vbk-prot msd-pill ok msd-pop">${I.shield}<span>always-on · immutable · Resource Guard</span></div>
    </div>
    <div class="vbk-rest msd-card msd-reveal">
      <div class="msd-label">Restore from a recovery point</div>
      <div class="vbk-opts"><span class="msd-chip">Create new VM</span><span class="msd-chip">Restore disks</span><span class="msd-chip">Replace existing</span><span class="msd-chip">File recovery</span></div>
    </div>
    <div class="vbk-flow"></div>
  </div>`,
  css: `
  @S .vbk{ position:relative; height:100%; display:grid; gap:18px; grid-template-columns:0.7fr 1.5fr; grid-template-rows:auto auto 1fr; grid-template-areas:"vm vault" "eu vault" "rest vault"; align-content:start; }
  @S .vbk-vm{ grid-area:vm; } @S .vbk-eu{ grid-area:eu; } @S .vbk-vault{ grid-area:vault; } @S .vbk-rest{ grid-area:rest; align-self:start; }
  @S .msd-node b{ display:block; color:#fff; font-size:23px; } @S .msd-node small{ display:block; color:var(--x-dim); font-size:16px; margin-top:3px; font-weight:600; }
  @S .vbk-vm.vbk-ok{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok); } @S .vbk-eu{ border-color:var(--x-bad); }
  @S .vbk-vault{ padding:20px; display:flex; flex-direction:column; gap:14px; min-width:0; transition:border-color .3s, box-shadow .3s; }
  @S .vbk-vault.vbk-hot{ border-color:var(--x-a1); box-shadow:0 0 0 1px var(--x-a1), 0 0 36px rgb(58 160 255 / .25); }
  @S .vbk-vault.vbk-bad{ border-color:var(--x-bad); box-shadow:0 0 0 1px var(--x-bad); }
  @S .vbk-vh{ display:flex; gap:12px; align-items:center; } @S .vbk-vh b{ display:block; color:#fff; font-size:26px; } @S .vbk-vh small{ display:block; color:var(--x-dim); font-size:17px; }
  @S .vbk-vi{ width:54px; height:54px; border-radius:14px; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); } @S .vbk-vi svg{ width:30px; height:30px; }
  @S .vbk-pol{ align-self:flex-start; font-size:18px; }
  @S .vbk-tiers{ display:flex; flex-direction:column; gap:12px; }
  @S .vbk-tier{ padding:12px 14px; border-radius:16px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); display:flex; flex-direction:column; gap:10px; }
  @S .vbk-tier .msd-label{ font-size:17px; }
  @S .vbk-pts{ display:flex; flex-wrap:wrap; gap:8px; min-height:38px; }
  @S .vbk-pt{ font-style:normal; font-size:18px; font-weight:700; padding:5px 12px; border-radius:100px; border:1.5px solid rgb(58 160 255 / .5); color:var(--x-a1); background:rgb(58 160 255 / .12); }
  @S .vbk-pts .vbk-pt:not(.show){ display:none; }
  @S .vbk-pt.vbk-pick{ border-color:var(--x-ok); color:var(--x-ok); background:rgb(63 185 80 / .15); }
  @S .vbk-sd, @S .vbk-prot{ align-self:flex-start; font-size:19px; } @S .vbk-sd.msd-pill.warn{ border-color:var(--x-warn); color:var(--x-warn); } @S .vbk-sd.vbk-del{ border-color:var(--x-bad); color:var(--x-bad); }
  @S .vbk-rest{ padding:16px; display:flex; flex-direction:column; gap:10px; } @S .vbk-opts{ display:flex; flex-wrap:wrap; gap:8px; } @S .vbk-opts .msd-chip{ font-size:17px; padding:6px 12px; }
  @S .vbk-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .vbk{ grid-template-columns:1fr 1fr; grid-template-rows:auto auto auto auto; grid-template-areas:"vm eu" "vault vault" "rest rest"; }
  @P .vbk-vm, @P .vbk-eu{ flex-direction:column; text-align:center; align-items:center; }
  `,
  stages: [
    {
      title: 'A vault in the VM’s region',
      key: 'region',
      desc: 'For VM backup the Recovery Services vault must sit in the same region as the VM. Another region means another vault.',
      status: 'rsv-contoso-eus · East US · GRS',
      say: "Contoso wants vm-prod01 backed up. First, a Recovery Services vault, and it has to be in the same region as the VM, so East US. The VM in West Europe will need its own vault there. Redundancy is chosen now, because you can't change it once items are protected.",
      run: (m) => {
        m.cls('.vbk-vault', 'vbk-hot');
        m.show('.vbk-eu', 0);
        m.after(500, () => { m.cls('.vbk-eu', 'msd-recede'); m.sfx.lock(); });
      },
    },
    {
      title: 'The policy sets the rhythm',
      key: 'policy',
      desc: 'DailyAt23-Keep60 backs up nightly at 23:00, keeps 60 daily points and 2 days of instant restore snapshots.',
      status: 'policy DailyAt23-Keep60 · enable-for-vm',
      say: "A backup policy decides when and how long. This one backs up daily at eleven at night and keeps sixty daily recovery points, with two days of instant restore snapshots. Each protected VM follows exactly one policy, and editing the policy changes every VM that uses it.",
      run: (m) => {
        m.cls('.vbk-vault', 'vbk-hot', false);
        m.show('.vbk-pol', 0);
        m.after(600, () => { m.particles('.vbk-flow', { from: '.vbk-pol', to: '.vbk-vm', count: 4, duration: 800 }); m.cls('.vbk-vm', 'vbk-ok'); m.sfx.chime(); });
      },
    },
    {
      title: 'Snapshot first, vault second',
      key: 'Snapshot first',
      desc: 'Each run takes a snapshot next to the VM’s disks for fast restores, then copies the data into the vault tier.',
      status: 'night 1 · snapshot tier → vault tier',
      say: "On the first night, Azure Backup takes a snapshot of the disks and keeps it close for quick restores. Then it copies the data into the vault. That gives you two tiers: the snapshot tier, fast, and the vault tier, long term.",
      run: (m) => {
        m.show('.vbk-sn1', 0, true);
        m.after(500, () => m.particles('.vbk-flow', { from: '.vbk-vm', to: '.vbk-snap', count: 4, duration: 700 }));
        m.after(1300, () => { m.show('.vbk-vt1', 0, true); m.particles('.vbk-flow', { from: '.vbk-snap', to: '.vbk-vt', count: 4, duration: 700, color: '#3fb950' }); m.sfx.blip(4); });
      },
    },
    {
      title: 'Older points live only in the vault',
      key: 'only in the vault',
      desc: 'Snapshots roll off after the instant restore window. The vault keeps every point until its retention ends.',
      status: 'night 5 · snapshots 4–5 · vault 1–5',
      say: "Five nights later, the snapshot tier holds only the last two. Older recovery points are still there, but only in the vault tier. Snapshots are billed like disk snapshots, so long snapshot retention costs money.",
      run: (m) => {
        m.hide('.vbk-sn1');
        m.show('.vbk-sn4, .vbk-sn5', 200, true);
        m.show('.vbk-vt2, .vbk-vt3, .vbk-vt4, .vbk-vt5', 180);
        m.after(900, () => m.sfx.resolve());
      },
    },
    {
      title: 'Restore from a point',
      key: 'Restore',
      desc: 'Pick a recovery point, then create a new VM, restore disks, replace the existing VM, or recover single files.',
      status: 'recovery point night 5 · snapshot tier · instant restore',
      say: "A bad deployment breaks the app. Pick the latest recovery point, and because it's in the snapshot tier, the restore is quick. You can create a new VM, restore only the disks, replace the existing VM, or mount the point and recover single files.",
      run: (m) => {
        m.cls('.vbk-sn5, .vbk-vt5', 'vbk-pick');
        m.show('.vbk-rest', 0);
        m.after(700, () => m.sfx.ding());
      },
    },
    {
      title: 'Someone deletes the backups',
      key: 'deletes',
      desc: 'Soft delete keeps deleted backup data for 14 days by default, so a mistake or an attacker can be undone.',
      status: 'stop protection + delete data · soft delete 14 days',
      say: "Now the scary part. Someone stops protection and deletes the backup data. Soft delete is on by default, so the data isn't gone. It's kept for fourteen days, and you can undelete it. You can raise that up to a hundred and eighty days.",
      run: (m) => {
        m.cls('.vbk-vault', 'vbk-bad');
        m.show('.vbk-sd', 0, true);
        m.cls('.vbk-sd', 'vbk-del');
        m.text('.vbk-sdt', 'deleted · kept 14 days');
        m.cls('.vbk-pts', 'msd-recede');
        m.shake('.vbk-vault');
        m.sfx.error();
      },
    },
    {
      title: 'Lock the vault down',
      key: 'Lock',
      desc: 'Undelete from soft delete, then make soft delete always on, add immutability and put critical changes behind a Resource Guard.',
      status: 'undelete · always-on · immutable · MUA',
      say: "Undelete brings the recovery points back. To stop it happening again, set soft delete to always on, add immutability so points can't be deleted early, and use multi-user authorization with a Resource Guard owned by someone else.",
      run: (m) => {
        m.cls('.vbk-vault', 'vbk-bad', false);
        m.cls('.vbk-pts', 'msd-recede', false);
        m.cls('.vbk-sd', 'vbk-del', false);
        m.text('.vbk-sdt', 'undeleted · soft delete always on');
        m.after(500, () => { m.show('.vbk-prot', 0); m.sfx.resolve(); });
      },
    },
  ],
  end: {
    title: 'Same-region vault, one policy, safe copies',
    sub: 'Back up to the vault, restore from snapshot or vault tier, and protect the backups with soft delete and more.',
  },
};

export default spec;
