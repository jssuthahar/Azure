import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const spec: ExplainerSpec = {
  id: 'asr-drill-failover-reprotect',
  lesson: 'site-recovery-failover',
  title: {
    main: 'Rehearse it, fail over, <em>commit and re-protect.</em>',
    sub: 'Azure Site Recovery replication, test failover, recovery point choice, commit and re-protect.',
  },
  summary: 'An animation of protecting vm-erp01 from East US to West US 2 with Azure Site Recovery. Enabling replication puts the Recovery Services vault in the target region, buffers writes in a cache storage account in the source region and keeps replica disks in West US 2, with no VM running there. Recovery points are crash-consistent every 5 minutes. A test failover builds a VM from a recovery point in an isolated VNet while production keeps running, and cleanup deletes it. In a real outage, failover creates the VM in West US 2 from a recovery point such as Latest processed. Commit makes the point final, and re-protect starts replication back to East US so you can fail back.',
  html: `
  <div class="drx">
    <div class="drx-src msd-card">
      <div class="drx-rh"><span class="drx-ic">${I.pin}</span><b>East US</b><span class="drx-tag msd-label">source</span></div>
      <div class="drx-vm msd-node"><span class="ic">${I.server}</span><span><b>vm-erp01</b><small class="drx-vs msd-mono">running</small></span></div>
      <div class="drx-cache msd-chip">${I.db}cache storage account</div>
    </div>
    <div class="drx-tgt msd-card">
      <div class="drx-rh"><span class="drx-ic">${I.pin}</span><b>West US 2</b><span class="drx-tag2 msd-label">target</span></div>
      <div class="drx-vault msd-chip msd-pop">${I.lock}Recovery Services vault</div>
      <div class="drx-rep msd-chip msd-pop">${I.disk}replica managed disks</div>
      <div class="drx-pts msd-pop"><span class="msd-label">Recovery points</span><span class="drx-pp"><i></i><i></i><i></i><i></i><i></i></span><span class="drx-pt msd-mono">every 5 min</span></div>
      <div class="drx-tvm msd-node msd-pop"><span class="ic">${I.server}</span><span><b class="drx-tn">vm-erp01-test</b><small class="drx-tv msd-mono">isolated test VNet</small></span></div>
    </div>
    <div class="drx-state msd-pill msd-pop"><span class="drx-st">Replicating</span></div>
    <div class="drx-flow"></div>
  </div>`,
  css: `
  @S .drx{ position:relative; height:100%; display:grid; gap:18px 18px; grid-template-columns:1fr 1.15fr; grid-template-areas:"src tgt" "st st"; align-content:start; }
  @S .drx-src{ grid-area:src; } @S .drx-tgt{ grid-area:tgt; } @S .drx-state{ grid-area:st; justify-self:start; font-size:22px; padding:10px 22px; }
  @S .drx-src, @S .drx-tgt{ padding:18px 20px; display:flex; flex-direction:column; gap:14px; min-width:0; transition:border-color .3s, box-shadow .3s, opacity .3s; }
  @S .drx-src.drx-down{ border-color:var(--x-bad); box-shadow:0 0 0 1px var(--x-bad); opacity:.6; } @S .drx-tgt.drx-hot{ border-color:var(--x-a1); box-shadow:0 0 0 1px var(--x-a1), 0 0 36px rgb(58 160 255 / .22); } @S .drx-tgt.drx-up{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok), 0 0 36px rgb(63 185 80 / .22); }
  @S .drx-rh{ display:flex; align-items:center; gap:10px; } @S .drx-rh b{ color:#fff; font-size:26px; } @S .drx-tag, @S .drx-tag2{ margin-left:auto; font-size:16px; }
  @S .drx-ic{ width:40px; height:40px; border-radius:11px; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); flex-shrink:0; } @S .drx-ic svg{ width:24px; height:24px; }
  @S .drx-vm, @S .drx-tvm{ padding:14px 16px; gap:14px; } @S .drx-vm b, @S .drx-tvm b{ display:block; color:#fff; font-size:22px; } @S .drx-vm small, @S .drx-tvm small{ display:block; color:var(--x-dim); font-size:16px; margin-top:3px; font-weight:600; }
  @S .drx-vm .ic, @S .drx-tvm .ic{ width:50px; height:50px; } @S .drx-vm .ic svg, @S .drx-tvm .ic svg{ width:28px; height:28px; }
  @S .drx-tvm.drx-real{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok); } @S .drx-tvm.drx-test{ border-color:var(--x-warn); }
  @S .drx-chip, @S .drx-cache, @S .drx-vault, @S .drx-rep{ align-self:flex-start; font-size:18px; padding:6px 12px; } @S .drx-cache{ font-size:18px; padding:6px 12px; } @S .drx-vault, @S .drx-rep{ font-size:18px; padding:6px 12px; align-self:flex-start; }
  @S .drx-pts{ display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; } @S .drx-pts .msd-label{ font-size:16px; } @S .drx-pp{ display:inline-flex; gap:6px; } @S .drx-pp i{ width:16px; height:16px; border-radius:50%; background:var(--x-a1); display:block; } @S .drx-pp i.drx-pk{ background:var(--x-ok); box-shadow:0 0 12px var(--x-ok); } @S .drx-pt{ font-size:17px; color:var(--x-dim); }
  @S .drx-state.drx-ok{ border-color:rgb(63 185 80 / .6); color:var(--x-ok); } @S .drx-state.drx-wn{ border-color:var(--x-warn); color:var(--x-warn); } @S .drx-state.drx-no{ border-color:rgb(244 74 106 / .6); color:var(--x-bad); }
  @S .drx-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .drx{ grid-template-columns:1fr 1fr; }
  @P .drx-vm, @P .drx-tvm{ flex-direction:column; text-align:center; } @P .drx-rh b{ font-size:23px; }
  `,
  stages: [
    {
      title: 'Replicate to another region',
      key: 'Replicate',
      desc: 'The vault sits in the target region. Writes buffer in a cache account at the source and flow to replica disks. No VM runs there yet.',
      status: 'East US → West US 2 · vault in target region',
      say: "Contoso protects vm-erp01 in East US by replicating it to West US 2. The Recovery Services vault lives in the target region, never next to the source. Disk writes buffer in a cache storage account, then flow to replica managed disks. No VM runs in West US 2 yet, so you aren't paying for compute there.",
      run: (m) => {
        m.cls('.drx-src', 'drx-down', false); m.cls('.drx-tgt', 'drx-hot'); m.cls('.drx-tgt', 'drx-up', false);
        m.text('.drx-vs', 'running');
        m.hide('.drx-pts, .drx-tvm'); m.show('.drx-vault', 0); m.after(300, () => m.show('.drx-rep', 0));
        m.show('.drx-state', 0, true); m.cls('.drx-state', 'drx-wn', false); m.cls('.drx-state', 'drx-no', false); m.cls('.drx-state', 'drx-ok'); m.text('.drx-st', 'Replicating');
        m.particles('.drx-flow', { from: '.drx-cache', to: '.drx-rep', count: 6, duration: 1000 });
        m.after(700, () => m.sfx.lock());
      },
    },
    {
      title: 'Recovery points build up',
      key: 'Recovery points',
      desc: 'Crash-consistent points every 5 minutes, app-consistent on the policy schedule. The default policy keeps 24 hours, up to 15 days.',
      status: 'crash-consistent every 5 min · kept 24 h by default',
      say: "While it replicates, Site Recovery takes crash-consistent recovery points every five minutes, plus app-consistent ones on the policy schedule. The default policy keeps them for 24 hours, and you can extend that up to 15 days. Those points are what you choose from at failover.",
      run: (m) => {
        m.cls('.drx-src', 'drx-down', false); m.cls('.drx-tgt', 'drx-hot'); m.cls('.drx-tgt', 'drx-up', false);
        m.text('.drx-vs', 'running'); m.hide('.drx-tvm');
        m.show('.drx-vault', 0, true); m.show('.drx-rep', 0, true);
        m.show('.drx-pts', 0); m.cls('.drx-pp i', 'drx-pk', false);
        m.cls('.drx-state', 'drx-wn', false); m.cls('.drx-state', 'drx-no', false); m.cls('.drx-state', 'drx-ok'); m.text('.drx-st', 'Replicating · points every 5 min');
        m.punch('.drx-pts', 2); m.sfx.pop();
      },
    },
    {
      title: 'Rehearse with a test failover',
      key: 'test failover',
      desc: 'A VM is built from a recovery point in an isolated VNet. Production keeps running, then you clean up the test VM.',
      status: 'test failover · isolated VNet · production untouched',
      say: "Before you need it, rehearse. A test failover builds a VM from a recovery point in an isolated test network, so addresses don't clash with production. Production keeps running and replicating the whole time. Check the app, then run cleanup test failover and the test VM disappears.",
      run: (m) => {
        m.cls('.drx-src', 'drx-down', false); m.cls('.drx-tgt', 'drx-hot'); m.cls('.drx-tgt', 'drx-up', false);
        m.text('.drx-vs', 'running · replicating');
        m.show('.drx-vault', 0, true); m.show('.drx-rep', 0, true); m.show('.drx-pts', 0, true); m.cls('.drx-pp i', 'drx-pk', false);
        m.cls('.drx-tvm', 'drx-real', false); m.cls('.drx-tvm', 'drx-test'); m.text('.drx-tn', 'vm-erp01-test'); m.text('.drx-tv', 'isolated test VNet');
        m.show('.drx-tvm', 0);
        m.cls('.drx-state', 'drx-ok', false); m.cls('.drx-state', 'drx-no', false); m.cls('.drx-state', 'drx-wn'); m.text('.drx-st', 'Test failover · drill');
        m.particles('.drx-flow', { from: '.drx-rep', to: '.drx-tvm', count: 4, duration: 800, color: '#f0a64a' });
        m.after(500, () => m.sfx.focus());
      },
    },
    {
      title: 'Real outage: fail over',
      key: 'fail over',
      desc: 'Pick a recovery point and create the VM in the target. Latest processed gives the lowest RTO, Latest the lowest data loss.',
      status: 'East US down · failover · Latest processed',
      say: "Then East US really goes down. Run the failover and pick a recovery point. Latest processed is the default and gives the lowest downtime. Latest has the least data loss but processes pending data first, so it's slower. The VM is created in West US 2 from that point. If several VMs must come up in order, a recovery plan does it as one button.",
      run: (m) => {
        m.cls('.drx-src', 'drx-down'); m.cls('.drx-tgt', 'drx-hot', false); m.cls('.drx-tgt', 'drx-up');
        m.text('.drx-vs', 'unreachable');
        m.show('.drx-vault', 0, true); m.show('.drx-rep', 0, true); m.show('.drx-pts', 0, true);
        m.cls('.drx-pp i', 'drx-pk', false); m.cls('.drx-pp i:last-child', 'drx-pk');
        m.cls('.drx-tvm', 'drx-test', false); m.cls('.drx-tvm', 'drx-real'); m.text('.drx-tn', 'vm-erp01'); m.text('.drx-tv', 'Latest processed');
        m.show('.drx-tvm', 0);
        m.cls('.drx-state', 'drx-ok', false); m.cls('.drx-state', 'drx-wn', false); m.cls('.drx-state', 'drx-no'); m.text('.drx-st', 'Failed over · not committed');
        m.shake('.drx-src'); m.sfx.error();
        m.after(700, () => { m.particles('.drx-flow', { from: '.drx-rep', to: '.drx-tvm', count: 5, duration: 800, color: '#3fb950' }); m.sfx.resolve(); });
      },
    },
    {
      title: 'Commit the recovery point',
      key: 'Commit',
      desc: 'Until you commit, you can change the recovery point. Commit makes it final and removes the others.',
      status: 'commit · other recovery points removed',
      say: "Until you commit, you can still change recovery point if the app looks wrong. Once it looks right, commit. That makes the chosen point final and deletes the other recovery points, so there's no going back to a different one.",
      run: (m) => {
        m.cls('.drx-src', 'drx-down'); m.cls('.drx-tgt', 'drx-hot', false); m.cls('.drx-tgt', 'drx-up');
        m.text('.drx-vs', 'unreachable');
        m.show('.drx-vault', 0, true); m.show('.drx-rep', 0, true); m.show('.drx-pts', 0, true);
        m.cls('.drx-tvm', 'drx-test', false); m.cls('.drx-tvm', 'drx-real'); m.text('.drx-tn', 'vm-erp01'); m.text('.drx-tv', 'Latest processed · committed');
        m.show('.drx-tvm', 0, true);
        m.cls('.drx-pp i', 'drx-pk', false); m.cls('.drx-pp i:last-child', 'drx-pk');
        m.after(300, () => { m.qa('.drx-pp i:not(:last-child)').forEach((e) => (e.style.opacity = '0.15')); });
        m.cls('.drx-state', 'drx-no', false); m.cls('.drx-state', 'drx-wn', false); m.cls('.drx-state', 'drx-ok'); m.text('.drx-st', 'Committed');
        m.sfx.lock();
      },
    },
    {
      title: 'Re-protect, then fail back',
      key: 'Re-protect',
      desc: 'Re-protect replicates from West US 2 back to East US. When East US is healthy, a planned failover returns, then commit and re-protect.',
      status: 're-protect · West US 2 → East US',
      say: "Now the VM runs in West US 2 with no protection. Re-protect starts replication back toward East US, reusing the original disks where it can. When East US is healthy again, fail back with a planned failover, then commit and re-protect once more. Site Recovery sits next to Azure Backup, not instead of it.",
      run: (m) => {
        m.cls('.drx-src', 'drx-down', false); m.cls('.drx-tgt', 'drx-hot', false); m.cls('.drx-tgt', 'drx-up');
        m.text('.drx-vs', 'replica target again');
        m.show('.drx-vault', 0, true); m.show('.drx-rep', 0, true); m.show('.drx-pts', 0, true);
        m.cls('.drx-tvm', 'drx-test', false); m.cls('.drx-tvm', 'drx-real'); m.text('.drx-tn', 'vm-erp01'); m.text('.drx-tv', 'running in West US 2');
        m.show('.drx-tvm', 0, true);
        m.qa('.drx-pp i').forEach((e) => (e.style.opacity = ''));
        m.cls('.drx-pp i', 'drx-pk', false);
        m.cls('.drx-state', 'drx-no', false); m.cls('.drx-state', 'drx-wn', false); m.cls('.drx-state', 'drx-ok'); m.text('.drx-st', 'Re-protecting → East US');
        m.particles('.drx-flow', { from: '.drx-tvm', to: '.drx-src', count: 6, duration: 1000, color: '#3aa0ff' });
        m.after(500, () => m.sfx.resolve());
      },
    },
  ],
  end: {
    title: 'Drill, fail over, commit, re-protect',
    sub: 'Vault in the target region, tests in an isolated VNet, and a recovery plan when several VMs must move together.',
  },
};

export default spec;
