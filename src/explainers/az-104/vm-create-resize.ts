import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const piece = (cls: string, icon: string, name: string, sub: string) =>
  `<div class="vmz-pc ${cls} msd-node msd-pop"><span class="ic">${icon}</span><span><b>${name}</b><small>${sub}</small></span></div>`;
const size = (cls: string, name: string, spec: string) =>
  `<div class="vmz-sz ${cls}"><b class="msd-mono">${name}</b><span class="msd-mono">${spec}</span><i class="vmz-st"></i></div>`;

const spec: ExplainerSpec = {
  id: 'vm-create-resize',
  lesson: 'create-and-size-virtual-machines',
  title: {
    main: 'One VM, a few pieces, <em>and a size that can change.</em>',
    sub: 'What creating a VM builds, how to read a size name, and why you sometimes must deallocate to resize.',
  },
  summary: 'An animation of Contoso creating vm-app-01. The wizard choices produce a VM plus an OS disk, a network interface, a public IP and an NSG. The size name Standard_D4ds_v5 is split into family, vCPUs, temp disk, Premium SSD support and version. Resizing to D4s_v5 works while running but restarts the VM, E8s_v5 is greyed out because the current hardware cluster does not offer it, and after the VM is deallocated the resize to E8s_v5 succeeds and the VM is started again.',
  html: `
  <div class="vmz">
    <div class="vmz-wiz msd-card">
      <div class="msd-label">+ Create · Basics</div>
      <div class="vmz-w msd-reveal"><span>Region</span><b>East US</b></div>
      <div class="vmz-w msd-reveal"><span>Image</span><b>Ubuntu 24.04</b></div>
      <div class="vmz-w msd-reveal"><span>Size</span><b class="vmz-wsz">Standard_D2s_v5</b></div>
      <div class="vmz-w msd-reveal"><span>Admin</span><b>SSH public key</b></div>
    </div>
    <div class="vmz-vm msd-card">
      <div class="vmz-top">
        <span class="vmz-ic">${I.server}</span>
        <span class="vmz-t"><b>vm-app-01</b><small class="vmz-spec msd-mono">2 vCPU · 8 GiB</small></span>
        <span class="vmz-state msd-pill ok"><span class="vmz-s">Running</span></span>
      </div>
      <div class="vmz-pcs">
        ${piece('vmz-disk', I.disk, 'OS disk', 'managed disk')}
        ${piece('vmz-nic', I.plug, 'NIC', 'network interface')}
        ${piece('vmz-pip', I.globe, 'Public IP', 'optional')}
        ${piece('vmz-nsg', I.shield, 'NSG', 'inbound rules')}
      </div>
      <div class="vmz-name msd-reveal msd-mono"><i>Standard</i><i class="n1">D</i><i class="n2">4</i><i class="n3">d</i><i class="n4">s</i><i class="n5">v5</i></div>
      <div class="vmz-key msd-reveal"><span class="n1">D = general purpose</span><span class="n2">4 vCPUs</span><span class="n3">d = local temp disk</span><span class="n4">s = Premium SSD capable</span><span class="n5">v5 = generation</span></div>
    </div>
    <div class="vmz-sizes msd-card msd-reveal">
      <div class="msd-label">VM › Size</div>
      ${size('vmz-s1', 'Standard_D2s_v5', '2 vCPU · 8 GiB')}
      ${size('vmz-s2', 'Standard_D4s_v5', '4 vCPU · 16 GiB')}
      ${size('vmz-s3', 'Standard_E8s_v5', '8 vCPU · 64 GiB')}
    </div>
    <div class="vmz-flow"></div>
  </div>`,
  css: `
  @S .vmz{ position:relative; height:100%; display:grid; gap:18px; grid-template-columns:0.8fr 1.4fr; grid-template-rows:auto 1fr; grid-template-areas:"wiz vm" "sizes vm"; }
  @S .vmz-wiz{ grid-area:wiz; padding:18px; display:flex; flex-direction:column; gap:10px; }
  @S .vmz-w{ display:flex; flex-direction:column; padding:8px 14px; border-radius:12px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); }
  @S .vmz-w span{ color:var(--x-dim); font-size:16px; font-weight:700; text-transform:uppercase; letter-spacing:1.3px; } @S .vmz-w b{ color:#fff; font-size:22px; font-family:var(--x-mono); }
  @S .vmz-vm{ grid-area:vm; padding:20px; display:flex; flex-direction:column; gap:16px; min-width:0; transition:border-color .3s, box-shadow .3s; }
  @S .vmz-vm.vmz-hot{ border-color:var(--x-a1); box-shadow:0 0 0 1px var(--x-a1), 0 0 40px rgb(58 160 255 / .25); }
  @S .vmz-top{ display:flex; align-items:center; gap:14px; }
  @S .vmz-ic{ width:60px; height:60px; border-radius:16px; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); } @S .vmz-ic svg{ width:34px; height:34px; }
  @S .vmz-t{ flex:1; } @S .vmz-t b{ display:block; color:#fff; font-size:30px; } @S .vmz-t small{ display:block; color:var(--x-dim); font-size:21px; margin-top:2px; }
  @S .vmz-state{ font-size:20px; } @S .vmz-vm .vmz-state.msd-pill.warn{ border-color:var(--x-warn); color:var(--x-warn); } @S .vmz-vm .vmz-state.msd-pill.dim{ border-color:var(--x-dim); color:var(--x-dim); }
  @S .vmz-pcs{ display:grid; grid-template-columns:1fr 1fr; gap:12px; }
  @S .vmz-pc{ padding:12px 14px; gap:12px; } @S .vmz-pc .ic{ width:46px; height:46px; } @S .vmz-pc .ic svg{ width:26px; height:26px; }
  @S .vmz-pc b{ display:block; color:#fff; font-size:21px; } @S .vmz-pc small{ display:block; color:var(--x-dim); font-size:16px; font-weight:600; }
  @S .vmz-name{ display:flex; gap:4px; font-size:30px; font-weight:800; color:#fff; align-items:baseline; flex-wrap:wrap; } @S .vmz-name i{ font-style:normal; padding:2px 8px; border-radius:8px; }
  @S .vmz-name i.n1{ color:var(--x-a1); } @S .vmz-name i.n2{ color:var(--x-ok); } @S .vmz-name i.n3{ color:var(--x-warn); } @S .vmz-name i.n4{ color:var(--x-you); } @S .vmz-name i.n5{ color:var(--x-cyan); }
  @S .vmz-key{ display:flex; flex-wrap:wrap; gap:8px; font-size:18px; font-family:var(--x-mono); font-weight:600; }
  @S .vmz-key span{ padding:4px 12px; border-radius:100px; border:1.5px solid var(--x-line); }
  @S .vmz-key .n1{ color:var(--x-a1); } @S .vmz-key .n2{ color:var(--x-ok); } @S .vmz-key .n3{ color:var(--x-warn); } @S .vmz-key .n4{ color:var(--x-you); } @S .vmz-key .n5{ color:var(--x-cyan); }
  @S .vmz-sizes{ grid-area:sizes; padding:18px; display:flex; flex-direction:column; gap:10px; }
  @S .vmz-sz{ display:grid; grid-template-columns:1fr auto; gap:2px 10px; padding:10px 14px; border-radius:12px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); transition:all .3s; }
  @S .vmz-sz b{ color:#fff; font-size:20px; } @S .vmz-sz span{ grid-column:1; color:var(--x-dim); font-size:17px; } @S .vmz-st{ grid-row:1 / span 2; grid-column:2; font-style:normal; font-size:17px; font-weight:700; align-self:center; font-family:var(--x-mono); }
  @S .vmz-sz.cur{ border-color:var(--x-a1); } @S .vmz-sz.cur .vmz-st::after{ content:'current'; color:var(--x-a1); }
  @S .vmz-sz.no{ opacity:.45; } @S .vmz-sz.no .vmz-st::after{ content:'not on cluster'; color:var(--x-bad); }
  @S .vmz-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .vmz{ grid-template-columns:1fr; grid-template-rows:auto auto auto; grid-template-areas:"wiz" "vm" "sizes"; align-content:start; gap:14px; }
  @P .vmz-wiz{ display:grid; grid-template-columns:1fr 1fr; } @P .vmz-wiz .msd-label{ grid-column:1 / -1; }
  `,
  stages: [
    {
      title: 'Pick the basics',
      key: 'basics',
      desc: 'The Basics tab sets region, image, size and the admin account. Contoso builds vm-app-01 in East US.',
      status: 'Virtual machines › + Create › Basics',
      say: "Contoso needs a small app server. In the create wizard, the Basics tab is where the real choices live: region, image, size, and how the admin signs in. Here it's East US, Ubuntu, a D2s v5, and an SSH key.",
      run: (m) => {
        m.show('.vmz-w', 350);
        m.after(1500, () => m.sfx.lock());
      },
    },
    {
      title: 'A VM is more than a VM',
      key: 'more than',
      desc: 'Creating it also builds an OS disk and a network interface, usually a public IP and an NSG.',
      status: 'vm-app-01 · disk + NIC + public IP + NSG',
      say: "When you create it, Azure builds more than the machine. There's an OS disk, a network interface, usually a public IP, and an NSG. If you didn't pick a virtual network, it makes one of those too.",
      run: (m) => {
        m.cls('.vmz-vm', 'vmz-hot');
        m.show('.vmz-pc', 380);
        m.after(1700, () => m.sfx.resolve());
      },
    },
    {
      title: 'Read the size name',
      key: 'size name',
      desc: 'Standard_D4ds_v5: family D, 4 vCPUs, a local temp disk, Premium SSD capable, generation 5.',
      status: 'Standard_D4ds_v5 · family · vCPU · features · version',
      say: "Sizes have a code. Standard D4ds v5 reads: D for general purpose, four vCPUs, a lowercase d for a local temp disk, s for Premium SSD support, and version five. B, E, F, L and N are the other families you'll meet.",
      run: (m) => {
        m.cls('.vmz-vm', 'vmz-hot', false);
        m.cls('.vmz-pcs', 'msd-recede');
        m.show('.vmz-name', 0, true);
        m.after(300, () => m.show('.vmz-key', 0));
        m.after(600, () => m.sfx.chime());
      },
    },
    {
      title: 'Resize a running VM',
      key: 'Resize',
      desc: 'D2s_v5 to D4s_v5 is on the same cluster, so it works, but the VM restarts.',
      status: 'resize → Standard_D4s_v5 · VM restarts',
      say: "A month later the app is slow, so they resize. D4s v5 is available on the cluster this VM runs on, so it works. But resizing a running VM always restarts it, so it isn't zero downtime.",
      run: (m) => {
        m.hide('.vmz-name'); m.hide('.vmz-key');
        m.cls('.vmz-pcs', 'msd-recede', false);
        m.show('.vmz-sizes', 0, true);
        m.cls('.vmz-s1', 'cur');
        m.text('.vmz-wsz', 'Standard_D2s_v5');
        m.after(500, () => {
          m.text('.vmz-s', 'Restarting');
          m.cls('.vmz-state', 'warn');
          m.sfx.thud();
        });
        m.after(1500, () => {
          m.cls('.vmz-s1', 'cur', false);
          m.cls('.vmz-s2', 'cur');
          m.text('.vmz-spec', '4 vCPU · 16 GiB');
          m.cls('.vmz-state', 'warn', false);
          m.text('.vmz-s', 'Running');
          m.punch('.vmz-spec', 2);
        });
      },
    },
    {
      title: 'The size is greyed out',
      key: 'greyed out',
      desc: 'E8s_v5 isn’t offered by the hardware cluster that hosts this VM, so it can’t be picked while the VM runs.',
      status: 'Standard_E8s_v5 · not on this hardware cluster',
      say: "Now the database team wants a memory-heavy E8s v5. It's greyed out. The cluster hosting this VM doesn't offer that size, so a running VM can't move to it. In the CLI, list VM resize options shows only what's available now.",
      run: (m) => {
        m.cls('.vmz-s1', 'cur', false);
        m.cls('.vmz-s2', 'cur');
        m.text('.vmz-spec', '4 vCPU · 16 GiB');
        m.cls('.vmz-s3', 'no');
        m.shake('.vmz-s3');
        m.sfx.error();
      },
    },
    {
      title: 'Deallocate, then resize',
      key: 'Deallocate',
      desc: 'Deallocating releases the VM from its host. Compute billing stops and every size in the region becomes available.',
      status: 'Stopped (deallocated) · all sizes available',
      say: "The fix is to stop the VM so it deallocates. That releases it from its host, compute billing stops, and every size in the region opens up. Shutting down from inside the OS isn't enough. It has to say deallocated.",
      run: (m) => {
        m.text('.vmz-s', 'Deallocated');
        m.cls('.vmz-state', 'dim');
        m.cls('.vmz-state', 'ok', false);
        m.cls('.vmz-s3', 'no', false);
        m.cls('.vmz-pcs', 'msd-recede');
        m.sfx.whoosh();
      },
    },
    {
      title: 'Resize and start it back up',
      key: 'start',
      desc: 'E8s_v5 is now selectable. The disks, NIC and IP stay attached, and the VM starts with 8 vCPUs and 64 GiB.',
      status: 'resize → Standard_E8s_v5 · started',
      say: "Now E8s v5 can be picked. Resize, then start the VM. The disks and the network interface stay attached, and the app comes back with eight vCPUs and sixty-four gigabytes of memory. One more check: quotas per region and family can still block a size.",
      run: (m) => {
        m.cls('.vmz-pcs', 'msd-recede', false);
        m.cls('.vmz-s2', 'cur', false);
        m.cls('.vmz-s3', 'cur');
        m.text('.vmz-spec', '8 vCPU · 64 GiB');
        m.text('.vmz-wsz', 'Standard_E8s_v5');
        m.after(500, () => {
          m.cls('.vmz-state', 'dim', false);
          m.cls('.vmz-state', 'ok');
          m.text('.vmz-s', 'Running');
          m.punch('.vmz-spec', 3);
          m.sfx.resolve();
        });
      },
    },
  ],
  end: {
    title: 'Resize restarts it. Deallocate when it’s greyed out.',
    sub: 'Read the size name, remember the pieces around the VM, and stop (deallocate) first when a size isn’t offered.',
  },
};

export default spec;
