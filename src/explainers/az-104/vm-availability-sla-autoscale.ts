import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';
import type { XApi } from '../../lib/explainer/player';

const vm = (id: string, n: string) => `<div class="scl-v scl-${id}"><span class="scl-vi">${I.server}</span><b class="scl-vn">${n}</b></div>`;

type Cfg = { mode: string; sla: string; note: string; boxes: [string, string, string]; on: string[]; names?: Record<string, string>; dead?: string[]; ctl?: string };
const draw = (m: XApi, c: Cfg) => {
  m.text('.scl-mode', c.mode); m.text('.scl-sla', c.sla); m.text('.scl-note', c.note);
  ['1', '2', '3'].forEach((n, i) => {
    m.text(`.scl-bl${n}`, c.boxes[i]);
    m.cls(`.scl-b${n}`, 'scl-off', !c.boxes[i]);
    m.cls(`.scl-b${n}`, 'scl-dead', !!c.dead?.includes(n));
  });
  ['1a', '2a', '3a', '1b', '2b', '3b'].forEach((id) => m.cls(`.scl-${id}`, 'on', c.on.includes(id)));
  Object.entries(c.names ?? {}).forEach(([id, t]) => m.text(`.scl-${id} .scl-vn`, t));
  m.text('.scl-ctl', c.ctl ?? ''); m.cls('.scl-ctl', 'scl-has', !!c.ctl);
};

const spec: ExplainerSpec = {
  id: 'vm-availability-sla-autoscale',
  lesson: 'vm-availability-and-scale-sets',
  title: {
    main: 'Match the failure to the feature, <em>then let it scale.</em>',
    sub: 'Single VM, availability set, availability zones, a Flexible scale set and autoscale with a cool down.',
  },
  summary: 'An animation of the Contoso web tier getting more resilient. A single VM on Premium SSD has a 99.9 percent SLA and dies with its host. An availability set spreads VMs across fault domains and update domains for 99.95 percent, but a VM joins a set only at creation. Availability zones spread VMs across datacenters for 99.99 percent, and a VM can be in a set or a zone, never both. A Flexible scale set spreads three instances over three zones. Autoscale with a minimum of 3 and a maximum of 10 scales out by 2 above 70 percent CPU, waits out a cool down, and a paired rule scales in by 1 below 30 percent.',
  html: `
  <div class="scl">
    <div class="scl-top msd-card">
      <div class="scl-th"><span class="scl-ic">${I.layers}</span><span><b class="scl-mode">Single VM</b><small class="scl-note">Premium SSD on all disks</small></span></div>
      <span class="scl-sla msd-pill accent">99.9%</span>
    </div>
    <div class="scl-boxes">
      <div class="scl-b scl-b1"><div class="msd-label scl-bl1">Host</div>${vm('1a', 'vm-web-01')}${vm('1b', 'vm-web-04')}</div>
      <div class="scl-b scl-b2"><div class="msd-label scl-bl2"></div>${vm('2a', 'vm-web-02')}${vm('2b', 'vm-web-05')}</div>
      <div class="scl-b scl-b3"><div class="msd-label scl-bl3"></div>${vm('3a', 'vm-web-03')}${vm('3b', 'vm-web-06')}</div>
    </div>
    <div class="scl-ctl msd-pill"></div>
    <div class="scl-flow"></div>
  </div>`,
  css: `
  @S .scl{ position:relative; height:100%; display:flex; flex-direction:column; gap:18px; }
  @S .scl-top{ padding:18px 22px; display:flex; align-items:center; justify-content:space-between; gap:14px; }
  @S .scl-th{ display:flex; gap:14px; align-items:center; min-width:0; } @S .scl-th b{ display:block; color:#fff; font-size:26px; } @S .scl-th small{ display:block; color:var(--x-dim); font-size:19px; margin-top:3px; }
  @S .scl-ic{ width:52px; height:52px; border-radius:14px; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); flex-shrink:0; } @S .scl-ic svg{ width:30px; height:30px; }
  @S .scl-sla{ font-size:26px; padding:8px 20px; flex-shrink:0; }
  @S .scl-boxes{ display:grid; grid-template-columns:repeat(3,1fr); gap:14px; }
  @S .scl-b{ padding:14px; border-radius:20px; border:1.5px dashed rgb(58 160 255 / .45); background:rgb(14 20 32 / .6); display:flex; flex-direction:column; gap:10px; min-width:0; min-height:190px; transition:all .3s; }
  @S .scl-b.scl-off{ display:none; } @S .scl-b .msd-label{ font-size:18px; }
  @S .scl-b.scl-dead{ border-color:var(--x-bad); border-style:solid; background:rgb(244 74 106 / .08); } @S .scl-b.scl-dead .scl-v{ opacity:.35; filter:saturate(.3); }
  @S .scl-v{ display:none; align-items:center; gap:10px; padding:10px 12px; border-radius:12px; border:1.5px solid var(--x-ok); background:rgb(63 185 80 / .08); } @S .scl-v.on{ display:flex; }
  @S .scl-vi{ width:30px; height:30px; color:var(--x-ok); flex-shrink:0; } @S .scl-vi svg{ width:30px; height:30px; } @S .scl-vn{ color:#fff; font-size:19px; font-family:var(--x-mono); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  @S .scl-ctl{ display:none; align-self:flex-start; font-size:21px; border-color:rgb(58 160 255 / .5); color:var(--x-a1); } @S .scl-ctl.scl-has{ display:inline-flex; }
  @S .scl-ctl.scl-w{ border-color:var(--x-warn); color:var(--x-warn); }
  @S .scl-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .scl-b{ min-height:0; } @P .scl-vn{ font-size:17px; }
  `,
  stages: [
    {
      title: 'One VM, one host',
      key: 'One VM',
      desc: 'A single VM with Premium SSD or better on every disk gets a 99.9 percent SLA, but it lives and dies with its host.',
      status: 'single VM · 99.9% · host failure',
      say: "The Contoso web tier starts as one VM. With Premium SSD on all its disks it gets a 99.9 percent connectivity SLA, but it sits on one host. When that host fails, the site goes down with it.",
      run: (m) => {
        draw(m, { mode: 'Single VM', sla: '99.9%', note: 'Premium SSD on all disks', boxes: ['Host', '', ''], on: ['1a'] });
        m.after(800, () => { m.cls('.scl-b1', 'scl-dead'); m.shake('.scl-b1'); m.sfx.error(); });
      },
    },
    {
      title: 'Availability set: fault domains',
      key: 'Availability set',
      desc: 'VMs spread over fault domains and update domains, for 99.95 percent. A VM joins a set only when it is created.',
      status: 'avset-web · FD0 / FD1 · 99.95%',
      say: "An availability set spreads two or more VMs across fault domains, which are racks, and update domains, which are maintenance groups. A rack failure now takes out only one of them, and the SLA rises to 99.95 percent. A VM can only join a set when it's created.",
      run: (m) => {
        draw(m, { mode: 'Availability set avset-web', sla: '99.95%', note: 'Fault domains and update domains', boxes: ['Fault domain 0', 'Fault domain 1', ''], on: ['1a', '2a'], names: { '1a': 'web-01 · UD0', '2a': 'web-02 · UD1' } });
        m.after(800, () => { m.cls('.scl-b1', 'scl-dead'); m.shake('.scl-b1'); m.sfx.error(); });
      },
    },
    {
      title: 'Zones survive a datacenter',
      key: 'Zones',
      desc: 'VMs in two or more zones get 99.99 percent. A VM can sit in a set or a zone, never both.',
      status: 'zone 1 + zone 2 · 99.99%',
      say: "Availability zones are separate datacenters in a region. Put one VM in zone 1 and another in zone 2 and a whole datacenter can fail while the other keeps serving. The SLA is 99.99 percent. A VM can be in an availability set or a zone, but never both, and you choose at creation.",
      run: (m) => {
        draw(m, { mode: 'Availability zones', sla: '99.99%', note: 'One VM per zone, set at creation', boxes: ['Zone 1', 'Zone 2', ''], on: ['1a', '2a'], names: { '1a': 'vm-api-z1', '2a': 'vm-api-z2' } });
        m.after(800, () => { m.cls('.scl-b1', 'scl-dead'); m.shake('.scl-b1'); m.sfx.error(); });
      },
    },
    {
      title: 'A scale set runs identical VMs',
      key: 'scale set',
      desc: 'A Flexible scale set spreads instances across zones and can grow and shrink.',
      status: 'vmss-web · Flexible · zones 1 2 3',
      say: "A scale set runs identical VMs and can grow and shrink. Flexible orchestration is the recommended mode. Here vmss-web starts with three instances, one in each of three zones, so it gets the same spread as separate zonal VMs, plus the ability to add more.",
      run: (m) => {
        draw(m, { mode: 'Scale set vmss-web', sla: '99.99%', note: 'Flexible · zones 1, 2, 3', boxes: ['Zone 1', 'Zone 2', 'Zone 3'], on: ['1a', '2a', '3a'], names: { '1a': 'vmss-web_1', '2a': 'vmss-web_2', '3a': 'vmss-web_3' }, ctl: 'count 3 · min 3 · max 10' });
        m.punch('.scl-ctl', 2); m.sfx.lock();
      },
    },
    {
      title: 'Autoscale out, then cool down',
      key: 'out',
      desc: 'CPU above 70 percent for 5 minutes adds 2 instances. A cool down stops it reacting again too soon.',
      status: 'CPU > 70% avg 5m · scale out 2 · cool down',
      say: "Autoscale watches CPU. When it averages above 70 percent for five minutes, the rule adds two instances, taking the count from three to five. Then the cool down, five minutes by default, gives the new instances time to settle before the next decision. The maximum of ten is a hard ceiling.",
      run: (m) => {
        draw(m, { mode: 'Scale set vmss-web', sla: '99.99%', note: 'CPU 85% · rule: scale out 2', boxes: ['Zone 1', 'Zone 2', 'Zone 3'], on: ['1a', '2a', '3a'], names: { '1a': 'vmss-web_1', '2a': 'vmss-web_2', '3a': 'vmss-web_3', '1b': 'vmss-web_4', '2b': 'vmss-web_5' }, ctl: 'count 3 · min 3 · max 10' });
        m.cls('.scl-ctl', 'scl-w', false);
        m.after(700, () => {
          m.cls('.scl-1b, .scl-2b', 'on'); m.punch('.scl-1b', 2); m.punch('.scl-2b', 2);
          m.text('.scl-ctl', 'count 5 · cool down 5 min'); m.cls('.scl-ctl', 'scl-w'); m.sfx.pop();
        });
      },
    },
    {
      title: 'Pair it with a scale-in rule',
      key: 'scale-in',
      desc: 'CPU below 30 percent removes 1 instance at a time. Without this rule the extra instances never leave.',
      status: 'CPU < 30% avg 5m · scale in 1',
      say: "When the rush ends and CPU drops below 30 percent, a second rule removes one instance at a time, each after a cool down, down to the minimum of three. Always pair a scale-out rule with a scale-in rule. Otherwise the extra instances stay and keep costing money.",
      run: (m) => {
        draw(m, { mode: 'Scale set vmss-web', sla: '99.99%', note: 'CPU 20% · rule: scale in 1', boxes: ['Zone 1', 'Zone 2', 'Zone 3'], on: ['1a', '2a', '3a', '1b', '2b'], names: { '1a': 'vmss-web_1', '2a': 'vmss-web_2', '3a': 'vmss-web_3', '1b': 'vmss-web_4', '2b': 'vmss-web_5' }, ctl: 'count 5 · cool down 5 min' });
        m.cls('.scl-ctl', 'scl-w');
        m.after(700, () => {
          m.cls('.scl-2b', 'on', false); m.text('.scl-ctl', 'count 4 · next check after cool down'); m.sfx.resolve();
        });
      },
    },
  ],
  end: {
    title: 'Pick the spread, then let autoscale do the rest',
    sub: 'Racks need a set, datacenters need zones, changing load needs a scale set with paired rules and sensible limits.',
  },
};

export default spec;
