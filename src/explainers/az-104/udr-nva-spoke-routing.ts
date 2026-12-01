import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const row = (cls: string, pfx: string, hop: string, src: string, extra = '') =>
  `<div class="rte-r ${cls} ${extra}"><span class="msd-mono rte-p">${pfx}</span><span class="rte-h">${hop}</span><i class="rte-s">${src}</i></div>`;

const spec: ExplainerSpec = {
  id: 'udr-nva-spoke-routing',
  lesson: 'user-defined-routes',
  title: {
    main: 'Override the route, <em>send it through the firewall.</em>',
    sub: 'System routes, a route table on a subnet, longest prefix match, IP forwarding, return routes and next hop None.',
  },
  summary: 'An animation of spoke-to-spoke routing through a hub firewall. The effective routes of nic-app1 show the system routes: the VNet space, the peered hub, and 0.0.0.0/0 to the Internet, with nothing for spoke2. A route table rt-spoke1 with 10.2.0.0/16 to a virtual appliance at 10.0.2.4 is associated with the snet-app subnet, and longest prefix match picks it over 0.0.0.0/0. The firewall drops the packet until IP forwarding is on. A return route on spoke2 sends 10.1.0.0/16 back through the same firewall so replies are not dropped. A route with next hop None drops traffic to a range.',
  html: `
  <div class="rte">
    <div class="rte-tb msd-card">
      <div class="rte-th"><span class="msd-label rte-tl">Effective routes · nic-app1</span><span class="rte-rt msd-chip msd-pop">rt-spoke1 on snet-app</span></div>
      ${row('rte-r1', '10.1.0.0/16', 'Virtual network', 'Default')}
      ${row('rte-r2', '10.0.0.0/16', 'VNet peering', 'Default')}
      ${row('rte-r3', '0.0.0.0/0', 'Internet', 'Default')}
      ${row('rte-r4 msd-reveal', '10.2.0.0/16', 'Virtual appliance 10.0.2.4', 'User')}
      ${row('rte-r5 msd-reveal', '10.99.0.0/16', 'None', 'User')}
    </div>
    <div class="rte-path">
      <div class="rte-n rte-a msd-node"><span class="ic">${I.server}</span><span><b>app1</b><small class="msd-mono">10.1.1.4</small></span></div>
      <div class="rte-n rte-f msd-node"><span class="ic">${I.shield}</span><span><b>fw-hub</b><small class="msd-mono rte-fi">10.0.2.4 · IP fwd off</small></span></div>
      <div class="rte-n rte-b msd-node"><span class="ic">${I.server}</span><span><b>app2</b><small class="msd-mono">10.2.1.4</small></span></div>
    </div>
    <div class="rte-ret msd-card msd-reveal"><span class="msd-label">Return route · rt-spoke2</span><span class="msd-chip">10.1.0.0/16 → 10.0.2.4</span></div>
    <div class="rte-res msd-pill msd-pop"><span class="rte-rs">dropped</span></div>
    <div class="rte-flow"></div>
  </div>`,
  css: `
  @S .rte{ position:relative; height:100%; display:flex; flex-direction:column; gap:16px; }
  @S .rte-tb{ padding:16px 18px; display:flex; flex-direction:column; gap:8px; }
  @S .rte-th{ display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; } @S .rte-tl{ font-size:19px; } @S .rte-rt{ font-size:17px; padding:5px 12px; }
  @S .rte-r{ display:grid; grid-template-columns:150px 1fr auto; gap:10px; align-items:center; padding:7px 12px; border-radius:10px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); font-size:19px; transition:all .3s; }
  @S .rte-p{ color:var(--x-text); font-weight:700; } @S .rte-h{ color:#fff; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } @S .rte-s{ font-style:normal; font-size:15px; font-weight:800; padding:2px 10px; border-radius:100px; background:rgb(58 160 255 / .14); color:var(--x-a1); }
  @S .rte-r4 .rte-s, @S .rte-r5 .rte-s{ background:rgb(180 140 255 / .16); color:var(--x-you); }
  @S .rte-r.rte-win{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok); } @S .rte-r.rte-dim{ opacity:.35; } @S .rte-r.rte-drop{ border-color:var(--x-bad); box-shadow:0 0 0 1px var(--x-bad); }
  @S .rte-path{ display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
  @S .rte-n{ flex-direction:column; text-align:center; padding:14px 8px; gap:10px; min-width:0; transition:border-color .3s, box-shadow .3s; } @S .rte-n b{ display:block; color:#fff; font-size:22px; } @S .rte-n small{ display:block; color:var(--x-dim); font-size:15px; margin-top:3px; font-weight:600; }
  @S .rte-n .ic{ width:50px; height:50px; } @S .rte-n .ic svg{ width:28px; height:28px; }
  @S .rte-n.rte-bad{ border-color:var(--x-bad); box-shadow:0 0 0 1px var(--x-bad); } @S .rte-n.rte-good{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok); }
  @S .rte-ret{ padding:12px 18px; display:flex; flex-wrap:wrap; align-items:center; gap:8px 14px; } @S .rte-ret .msd-label{ font-size:18px; } @S .rte-ret .msd-chip{ font-size:19px; }
  @S .rte-res{ align-self:flex-start; font-size:21px; } @S .rte-res.rte-no{ border-color:rgb(244 74 106 / .6); color:var(--x-bad); } @S .rte-res.rte-ok{ border-color:rgb(63 185 80 / .6); color:var(--x-ok); }
  @S .rte-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .rte-r{ grid-template-columns:140px 1fr auto; font-size:18px; }
  `,
  stages: [
    {
      title: 'Start with the system routes',
      key: 'system routes',
      desc: 'Azure creates routes for the VNet, each peered VNet and the internet. Nothing points at spoke2.',
      status: 'Effective routes · nic-app1 · no route to 10.2.0.0/16',
      say: "Open Effective routes on app1's network interface and you'll see what Azure built on its own. Traffic inside the network stays local, the peered hub has a route, and 0.0.0.0/0 goes straight out to the internet. There's no route to spoke2, so a packet for 10.2.1.4 heads out the wrong way.",
      run: (m) => {
        m.hide('.rte-r4, .rte-r5, .rte-ret, .rte-res, .rte-rt');
        m.cls('.rte-r', 'rte-win', false); m.cls('.rte-r', 'rte-dim', false); m.cls('.rte-r', 'rte-drop', false); m.cls('.rte-n', 'rte-bad', false); m.cls('.rte-n', 'rte-good', false);
        m.text('.rte-fi', '10.0.2.4 · IP fwd off');
        m.punch('.rte-tb', 1); m.sfx.focus();
        m.after(500, () => { m.cls('.rte-r3', 'rte-drop'); });
      },
    },
    {
      title: 'A route table on the subnet',
      key: 'subnet',
      desc: 'rt-spoke1 sends 10.2.0.0/16 to a virtual appliance at 10.0.2.4. Route tables attach to subnets, never to a NIC.',
      status: 'rt-spoke1 · 10.2.0.0/16 → Virtual appliance 10.0.2.4',
      say: "Create a route table, rt-spoke1, with one route. The destination is 10.2.0.0/16 and the next hop type is virtual appliance, at the firewall's private IP, 10.0.2.4. Then associate it with the snet-app subnet. Route tables go on subnets, never on a single NIC or a whole VNet.",
      run: (m) => {
        m.hide('.rte-r5, .rte-ret, .rte-res');
        m.cls('.rte-r', 'rte-win', false); m.cls('.rte-r', 'rte-dim', false); m.cls('.rte-r', 'rte-drop', false); m.cls('.rte-n', 'rte-bad', false); m.cls('.rte-n', 'rte-good', false);
        m.text('.rte-fi', '10.0.2.4 · IP fwd off');
        m.show('.rte-rt', 0); m.show('.rte-r4', 0);
        m.after(300, () => m.punch('.rte-r4', 2));
      },
    },
    {
      title: 'Longest prefix wins',
      key: 'Longest prefix',
      desc: 'For 10.2.1.4, the /16 user route beats 0.0.0.0/0. At equal length, user beats BGP beats system.',
      status: '10.2.1.4 → /16 matches · next hop 10.0.2.4',
      say: "Now app1 sends a packet to 10.2.1.4. Azure picks the route with the longest matching prefix, so the slash 16 beats the default route. If two routes have the same prefix, a user route beats a BGP route, and a BGP route beats a system one. A /24 would beat this /16.",
      run: (m) => {
        m.hide('.rte-r5, .rte-ret, .rte-res');
        m.show('.rte-rt', 0, true); m.show('.rte-r4', 0, true);
        m.cls('.rte-r', 'rte-drop', false); m.cls('.rte-n', 'rte-bad', false); m.cls('.rte-n', 'rte-good', false);
        m.text('.rte-fi', '10.0.2.4 · IP fwd off');
        m.cls('.rte-r4', 'rte-win'); m.cls('.rte-r3', 'rte-dim'); m.cls('.rte-r1, .rte-r2', 'rte-dim');
        m.sfx.lock();
      },
    },
    {
      title: 'The firewall must forward',
      key: 'forward',
      desc: 'A network appliance needs IP forwarding on its NIC, and on the peerings the hub must allow forwarded traffic.',
      status: 'fw-hub · IP forwarding off → on',
      say: "The packet reaches the firewall and stops. A virtual appliance has to have IP forwarding turned on, on its NIC and in the guest operating system, or it drops anything not addressed to it. Azure Firewall handles that itself. Switch it on, allow forwarded traffic on the peerings, and the packet carries on to app2.",
      run: (m) => {
        m.hide('.rte-r5, .rte-ret');
        m.show('.rte-rt', 0, true); m.show('.rte-r4', 0, true);
        m.cls('.rte-r', 'rte-dim', false); m.cls('.rte-r4', 'rte-win'); m.cls('.rte-r3', 'rte-dim');
        m.cls('.rte-n', 'rte-good', false);
        m.particles('.rte-flow', { from: '.rte-a', to: '.rte-f', count: 4, duration: 700 });
        m.cls('.rte-f', 'rte-bad'); m.show('.rte-res', 0, true); m.cls('.rte-res', 'rte-ok', false); m.cls('.rte-res', 'rte-no'); m.text('.rte-rs', 'dropped at the NVA · IP forwarding off');
        m.text('.rte-fi', '10.0.2.4 · IP fwd off');
        m.after(1200, () => {
          m.cls('.rte-f', 'rte-bad', false); m.cls('.rte-f', 'rte-good'); m.text('.rte-fi', '10.0.2.4 · IP fwd on');
          m.cls('.rte-res', 'rte-no', false); m.cls('.rte-res', 'rte-ok'); m.text('.rte-rs', 'forwarded to app2');
          m.particles('.rte-flow', { from: '.rte-f', to: '.rte-b', count: 4, duration: 700, color: '#3fb950' }); m.sfx.resolve();
        });
      },
    },
    {
      title: 'Add the return route',
      key: 'return route',
      desc: 'rt-spoke2 sends 10.1.0.0/16 back through 10.0.2.4, so replies use the same path as the request.',
      status: 'rt-spoke2 · 10.1.0.0/16 → 10.0.2.4',
      say: "Replies need a way back too. Without a route on the spoke2 side, app2 answers app1 directly over the peering, skipping the firewall. A stateful firewall never saw the request's return leg, so it drops the traffic. Add rt-spoke2 with 10.1.0.0/16 pointing at 10.0.2.4, and both directions go through the same appliance.",
      run: (m) => {
        m.hide('.rte-r5'); m.show('.rte-rt', 0, true); m.show('.rte-r4', 0, true);
        m.cls('.rte-r', 'rte-dim', false); m.cls('.rte-r4', 'rte-win'); m.cls('.rte-r3', 'rte-dim');
        m.cls('.rte-f', 'rte-bad', false); m.cls('.rte-f', 'rte-good'); m.text('.rte-fi', '10.0.2.4 · IP fwd on');
        m.show('.rte-ret', 0);
        m.show('.rte-res', 0, true); m.cls('.rte-res', 'rte-no', false); m.cls('.rte-res', 'rte-ok'); m.text('.rte-rs', 'request and reply both inspected');
        m.particles('.rte-flow', { from: '.rte-b', to: '.rte-f', count: 4, duration: 700, color: '#3fb950' });
        m.after(700, () => { m.particles('.rte-flow', { from: '.rte-f', to: '.rte-a', count: 4, duration: 700, color: '#3fb950' }); m.sfx.lock(); });
      },
    },
    {
      title: 'Next hop None drops it',
      key: 'None',
      desc: 'Besides appliance, the next hop types are virtual network gateway, virtual network, Internet and None.',
      status: '10.99.0.0/16 → None · dropped',
      say: "The next hop type decides the behaviour. Virtual appliance sends to a firewall, virtual network gateway sends on-premises, and Internet goes straight out. A route with next hop None simply drops the traffic, which is how you block a range at the routing layer. That's the whole toolbox, set per route.",
      run: (m) => {
        m.show('.rte-rt', 0, true); m.show('.rte-r4', 0, true); m.show('.rte-ret', 0, true);
        m.cls('.rte-r', 'rte-dim', false); m.cls('.rte-r4', 'rte-win', false);
        m.cls('.rte-f', 'rte-bad', false); m.cls('.rte-f', 'rte-good'); m.text('.rte-fi', '10.0.2.4 · IP fwd on');
        m.show('.rte-r5', 0); m.cls('.rte-r5', 'rte-drop');
        m.show('.rte-res', 0, true); m.cls('.rte-res', 'rte-ok', false); m.cls('.rte-res', 'rte-no'); m.text('.rte-rs', '10.99.0.0/16 · next hop None · dropped');
        m.after(300, () => { m.shake('.rte-r5'); m.sfx.error(); });
      },
    },
  ],
  end: {
    title: 'Longest prefix picks the route, the appliance does the rest',
    sub: 'Route tables attach to subnets. Turn on IP forwarding and add the return route, or the firewall drops the reply.',
  },
};

export default spec;
