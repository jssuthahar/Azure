import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const pip = `<i class="orx-p"></i>`;

const spec: ExplainerSpec = {
  id: 'storage-geo-failover-replication',
  lesson: 'storage-redundancy-and-object-replication',
  title: {
    main: 'Zones, regions, <em>and a copy you choose.</em>',
    sub: 'LRS, ZRS and GZRS, Last Sync Time, customer-managed failover and object replication.',
  },
  summary: 'An animation of Contoso Media protecting its photos account stcontosoprod in East US. With LRS the three copies sit in one datacenter. Converting to ZRS spreads them across three availability zones. Adding the paired region gives GZRS, with an asynchronous copy in West US that is only readable with an RA option. Object replication is a separate feature that copies block blobs from the photos container to a container in a West Europe account, and it needs versioning on both accounts and the change feed on the source. When East US goes down, the admin checks Last Sync Time first, because writes after it can be lost, then runs a customer-managed failover. Afterwards the account is LRS in the new primary.',
  html: `
  <div class="orx">
    <div class="orx-pri msd-card">
      <div class="orx-ph"><span class="orx-ic">${I.db}</span><span><b class="orx-pn">stcontosoprod</b><small class="orx-pr msd-mono">East US · primary</small></span><span class="orx-sku msd-pill accent">LRS</span></div>
      <div class="orx-dc"><span class="msd-label">One datacenter</span><span class="orx-ps">${pip}${pip}${pip}</span></div>
      <div class="orx-zs">
        <div class="orx-z"><span class="msd-label">Zone 1</span>${pip}</div>
        <div class="orx-z"><span class="msd-label">Zone 2</span>${pip}</div>
        <div class="orx-z"><span class="msd-label">Zone 3</span>${pip}</div>
      </div>
      <div class="orx-sv msd-sub">Survives disk and rack failures.</div>
    </div>
    <div class="orx-sec msd-card msd-reveal">
      <div class="orx-sh"><span class="orx-ic">${I.globe}</span><span><b class="orx-sn">West US</b><small class="orx-sr msd-mono">paired region · async</small></span></div>
      <span class="orx-ps">${pip}${pip}${pip}</span>
      <span class="orx-ls msd-pill msd-pop">${I.clock}<span class="orx-lst">Last Sync Time 10:42</span></span>
    </div>
    <div class="orx-eu msd-card msd-reveal">
      <div class="orx-sh"><span class="orx-ic">${I.db}</span><span><b>streplicaweu</b><small class="msd-mono">West Europe</small></span></div>
      <div class="orx-chips"><span class="msd-chip">photos → photos-replica</span><span class="msd-chip orx-pre">versioning · both</span><span class="msd-chip orx-pre">change feed · source</span></div>
    </div>
    <div class="orx-flow"></div>
  </div>`,
  css: `
  @S .orx{ position:relative; height:100%; display:grid; gap:18px; grid-template-columns:1fr 1fr; grid-template-areas:"pri pri" "sec eu"; align-content:start; }
  @S .orx-pri{ grid-area:pri; } @S .orx-sec{ grid-area:sec; } @S .orx-eu{ grid-area:eu; }
  @S .orx-pri, @S .orx-sec, @S .orx-eu{ padding:18px 20px; display:flex; flex-direction:column; gap:14px; min-width:0; transition:border-color .3s, box-shadow .3s, opacity .3s; }
  @S .orx-pri.orx-hot, @S .orx-sec.orx-hot{ border-color:var(--x-a1); box-shadow:0 0 0 1px var(--x-a1), 0 0 36px rgb(58 160 255 / .22); }
  @S .orx-pri.orx-down{ border-color:var(--x-bad); box-shadow:0 0 0 1px var(--x-bad); opacity:.6; }
  @S .orx-sec.orx-up{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok), 0 0 36px rgb(63 185 80 / .22); }
  @S .orx-eu.orx-dim{ opacity:.45; }
  @S .orx-ph, @S .orx-sh{ display:flex; gap:12px; align-items:center; } @S .orx-ph b, @S .orx-sh b{ display:block; color:#fff; font-size:24px; } @S .orx-ph small, @S .orx-sh small{ display:block; color:var(--x-dim); font-size:17px; margin-top:2px; }
  @S .orx-ic{ width:46px; height:46px; border-radius:12px; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); flex-shrink:0; } @S .orx-ic svg{ width:26px; height:26px; }
  @S .orx-sku{ margin-left:auto; font-size:22px; padding:7px 18px; }
  @S .orx-dc, @S .orx-z{ display:flex; align-items:center; gap:14px; padding:12px 16px; border-radius:14px; border:1.5px dashed rgb(58 160 255 / .45); background:rgb(14 20 32 / .9); }
  @S .orx-dc .msd-label, @S .orx-z .msd-label{ font-size:17px; }
  @S .orx-ps{ display:inline-flex; gap:8px; }
  @S .orx-p{ width:22px; height:22px; border-radius:6px; background:var(--x-a1); box-shadow:0 0 12px rgb(58 160 255 / .5); display:block; }
  @S .orx-zs{ display:none; gap:10px; } @S .orx-zs .orx-z{ flex:1; flex-direction:column; align-items:flex-start; gap:10px; border-style:solid; }
  @S .orx-pri.orx-zone .orx-dc{ display:none; } @S .orx-pri.orx-zone .orx-zs{ display:flex; }
  @S .orx-sv{ font-size:21px; }
  @S .orx-ls{ align-self:flex-start; font-size:19px; padding:7px 16px; } @S .orx-ls.orx-bad{ border-color:var(--x-warn); color:var(--x-warn); }
  @S .orx-chips{ display:flex; flex-wrap:wrap; gap:8px; } @S .orx-chips .msd-chip{ font-size:18px; padding:6px 12px; }
  @S .orx-pre{ border-color:rgb(63 185 80 / .4); color:var(--x-ok); background:rgb(63 185 80 / .1); }
  @S .orx-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  `,
  stages: [
    {
      title: 'LRS: one building',
      key: 'LRS',
      desc: 'Three synchronous copies in a single datacenter protect against disk and rack failures only.',
      status: 'LRS · 3 copies · one datacenter',
      say: "Contoso Media keeps its product photos in one storage account in East US. With locally redundant storage, Azure keeps three copies in a single datacenter. That covers a failed disk or rack, and it's the cheapest option, but a datacenter incident takes the account offline.",
      run: (m) => {
        m.cls('.orx-pri', 'orx-zone', false); m.cls('.orx-pri', 'orx-hot'); m.cls('.orx-pri', 'orx-down', false);
        m.text('.orx-sku', 'LRS'); m.text('.orx-sv', 'Survives disk and rack failures.');
        m.hide('.orx-sec'); m.hide('.orx-eu'); m.hide('.orx-ls');
        m.punch('.orx-sku', 2); m.sfx.focus();
      },
    },
    {
      title: 'ZRS: three zones',
      key: 'ZRS',
      desc: 'Copies spread across three availability zones, so a zone or datacenter failure leaves the account writable.',
      status: 'ZRS · 3 zones · conversion, account stays online',
      say: "Convert it to zone-redundant storage and the three copies spread across three availability zones. A zone or datacenter failure now leaves the account writable. Going from LRS to ZRS is a conversion that runs in the background while the account stays online.",
      run: (m) => {
        m.cls('.orx-pri', 'orx-zone'); m.cls('.orx-pri', 'orx-hot'); m.cls('.orx-pri', 'orx-down', false);
        m.text('.orx-sku', 'ZRS'); m.text('.orx-sv', 'Survives a zone or datacenter failure, still writable.');
        m.hide('.orx-sec'); m.hide('.orx-eu'); m.hide('.orx-ls');
        m.punch('.orx-sku', 2); m.sfx.lock();
      },
    },
    {
      title: 'GZRS adds a second region',
      key: 'GZRS',
      desc: 'Zones in the primary plus an asynchronous copy in the paired region. Reading it needs the RA option.',
      status: 'GZRS · ZRS + paired region West US',
      say: "For a regional disaster, add the paired region. Geo-zone-redundant storage keeps the zone copies and sends an asynchronous copy to West US. That copy isn't readable until you fail over, unless you pick the read-access version, RA-GZRS. Going LRS to GZRS means changing to GRS first, then converting.",
      run: (m) => {
        m.cls('.orx-pri', 'orx-zone'); m.cls('.orx-pri', 'orx-hot', false); m.cls('.orx-pri', 'orx-down', false);
        m.text('.orx-sku', 'GZRS'); m.text('.orx-sv', 'Zones here, plus a copy in the paired region.');
        m.show('.orx-sec', 0); m.cls('.orx-sec', 'orx-hot'); m.cls('.orx-sec', 'orx-up', false); m.hide('.orx-eu'); m.hide('.orx-ls');
        m.text('.orx-sn', 'West US'); m.text('.orx-sr', 'paired region · async');
        m.particles('.orx-flow', { from: '.orx-pri', to: '.orx-sec', count: 5, duration: 900 });
        m.after(500, () => m.sfx.pop());
      },
    },
    {
      title: 'Object replication is a different tool',
      key: 'Object replication',
      desc: 'It copies block blobs from one container to another account. Versioning on both, change feed on the source.',
      status: 'photos → photos-replica · West Europe',
      say: "Object replication isn't the same as GRS. It copies block blobs from the photos container to a container in a second account, here in West Europe, so European shoppers read nearby images. It needs blob versioning on both accounts and the change feed on the source.",
      run: (m) => {
        m.cls('.orx-pri', 'orx-zone'); m.cls('.orx-pri', 'orx-hot', false); m.cls('.orx-pri', 'orx-down', false);
        m.text('.orx-sku', 'GZRS'); m.text('.orx-sv', 'Redundancy stays as it was.');
        m.show('.orx-sec', 0, true); m.cls('.orx-sec', 'orx-hot', false); m.cls('.orx-sec', 'orx-up', false); m.hide('.orx-ls');
        m.show('.orx-eu', 0); m.cls('.orx-eu', 'orx-dim', false);
        m.particles('.orx-flow', { from: '.orx-pri', to: '.orx-eu', count: 5, duration: 900, color: '#3fb950' });
        m.after(600, () => { m.punch('.orx-pre', 2); m.sfx.lock(); });
      },
    },
    {
      title: 'Outage: check Last Sync Time',
      key: 'Last Sync Time',
      desc: 'Replication to the secondary is asynchronous, so writes after Last Sync Time may be lost in an unplanned failover.',
      status: 'East US down · Last Sync Time 10:42',
      say: "Now East US goes down. Before you fail over, look at Last Sync Time on the account. The geo copy is asynchronous, so any writes after that moment may not be in West US, and an unplanned failover loses them. It's worth knowing before you click.",
      run: (m) => {
        m.cls('.orx-pri', 'orx-zone'); m.cls('.orx-pri', 'orx-hot', false); m.cls('.orx-pri', 'orx-down');
        m.text('.orx-sku', 'GZRS'); m.text('.orx-sv', 'Primary region unavailable.');
        m.show('.orx-sec', 0, true); m.cls('.orx-sec', 'orx-hot'); m.cls('.orx-sec', 'orx-up', false);
        m.show('.orx-eu', 0, true); m.cls('.orx-eu', 'orx-dim');
        m.cls('.orx-ls', 'orx-bad'); m.text('.orx-lst', 'Last Sync Time 10:42');
        m.shake('.orx-pri'); m.sfx.error();
        m.after(600, () => { m.show('.orx-ls', 0); m.punch('.orx-ls', 2); });
      },
    },
    {
      title: 'Fail over to the secondary',
      key: 'Fail over',
      desc: 'A customer-managed failover promotes West US. The account is LRS in the new primary until you turn geo-redundancy back on.',
      status: 'failover · West US is primary · LRS',
      say: "Run the customer-managed failover and West US becomes the primary. The account comes back as LRS there, so you have to turn geo-redundancy on again. A planned failover, used for drills, loses nothing. And remember, redundancy isn't a backup, because replication copies deletes too.",
      run: (m) => {
        m.cls('.orx-pri', 'orx-zone'); m.cls('.orx-pri', 'orx-hot', false); m.cls('.orx-pri', 'orx-down');
        m.text('.orx-sku', 'GZRS'); m.text('.orx-sv', 'Primary region unavailable.');
        m.show('.orx-sec', 0, true); m.show('.orx-eu', 0, true); m.cls('.orx-eu', 'orx-dim');
        m.show('.orx-ls', 0, true); m.cls('.orx-ls', 'orx-bad');
        m.cls('.orx-sec', 'orx-hot', false); m.cls('.orx-sec', 'orx-up');
        m.text('.orx-sn', 'West US · now primary'); m.text('.orx-sr', 'LRS · re-enable geo');
        m.particles('.orx-flow', { from: '.orx-pri', to: '.orx-sec', count: 4, duration: 700, color: '#3fb950' });
        m.after(500, () => { m.punch('.orx-sec', 2); m.sfx.resolve(); });
      },
    },
  ],
  end: {
    title: 'Pick the redundancy, then plan the failover',
    sub: 'Zones for datacenters, a paired region for disasters, object replication for a copy you choose, and Last Sync Time before any failover.',
  },
};

export default spec;
