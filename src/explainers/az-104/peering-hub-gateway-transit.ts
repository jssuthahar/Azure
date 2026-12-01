import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const spec: ExplainerSpec = {
  id: 'peering-hub-gateway-transit',
  lesson: 'configure-vnet-peering',
  title: {
    main: 'Peer both sides, <em>and peering never chains.</em>',
    sub: 'Overlapping address spaces, two links, non-transitive peering, gateway transit and spoke-to-spoke.',
  },
  summary: 'An animation of a hub-and-spoke network. A VNet with an overlapping address space cannot be peered. Creating only hub-to-spoke1 leaves the peering Initiated, and creating spoke1-to-hub makes both sides Connected. Spoke1 and spoke2 are each peered to the hub, but spoke1 cannot reach spoke2 because peering is not transitive. Allow gateway transit on the hub link and use remote gateways on the spoke link let the spokes reach on-premises through the hub VPN gateway. Spoke-to-spoke traffic needs a direct peering or a route through a hub firewall.',
  html: `
  <div class="pgh">
    <div class="pgh-on msd-node"><span class="ic">${I.building}</span><span><b>On-premises</b><small class="msd-mono">192.168.0.0/16</small></span></div>
    <div class="pgh-hub msd-card">
      <div class="pgh-hh"><span class="pgh-ic">${I.net}</span><span><b>vnet-hub</b><small class="msd-mono">10.0.0.0/16</small></span></div>
      <div class="pgh-hc"><span class="msd-chip">${I.plug}VPN gateway</span><span class="pgh-gt msd-chip msd-pop">allow gateway transit</span></div>
    </div>
    <div class="pgh-s1 msd-card">
      <div class="pgh-hh"><span class="pgh-ic">${I.net}</span><span><b>vnet-spoke1</b><small class="msd-mono">10.1.0.0/16</small></span></div>
      <span class="pgh-st1 msd-pill">not peered</span>
      <span class="pgh-rg msd-chip msd-pop">use remote gateways</span>
    </div>
    <div class="pgh-s2 msd-card">
      <div class="pgh-hh"><span class="pgh-ic">${I.net}</span><span><b>vnet-spoke2</b><small class="msd-mono">10.2.0.0/16</small></span></div>
      <span class="pgh-st2 msd-pill">not peered</span>
      <span class="pgh-rg2 msd-chip msd-pop">use remote gateways</span>
    </div>
    <div class="pgh-bad msd-card msd-reveal"><b>vnet-lab</b><span class="msd-mono">10.0.4.0/22</span><span class="msd-pill bad">overlaps 10.0.0.0/16</span></div>
    <div class="pgh-res msd-pill msd-pop"><span class="pgh-rt">spoke1 → spoke2 · no route</span></div>
    <div class="pgh-flow"></div>
  </div>`,
  css: `
  @S .pgh{ position:relative; height:100%; display:grid; gap:18px 16px; grid-template-columns:1fr 1fr; grid-template-areas:"on bad" "hub hub" "s1 s2" "res res"; align-content:start; }
  @S .pgh-on{ grid-area:on; padding:14px 18px; } @S .pgh-hub{ grid-area:hub; } @S .pgh-s1{ grid-area:s1; } @S .pgh-s2{ grid-area:s2; } @S .pgh-bad{ grid-area:bad; } @S .pgh-res{ grid-area:res; justify-self:start; }
  @S .pgh-on b{ display:block; color:#fff; font-size:23px; } @S .pgh-on small{ display:block; color:var(--x-dim); font-size:17px; margin-top:3px; }
  @S .pgh-hub, @S .pgh-s1, @S .pgh-s2{ padding:16px 18px; display:flex; flex-direction:column; gap:12px; min-width:0; transition:border-color .3s, box-shadow .3s, opacity .3s; }
  @S .pgh-hub.pgh-hot, @S .pgh-s1.pgh-hot, @S .pgh-s2.pgh-hot{ border-color:var(--x-a1); box-shadow:0 0 0 1px var(--x-a1), 0 0 30px rgb(58 160 255 / .22); }
  @S .pgh-s2.pgh-off{ opacity:.3; }
  @S .pgh-hh{ display:flex; gap:12px; align-items:center; } @S .pgh-hh b{ display:block; color:#fff; font-size:24px; } @S .pgh-hh small{ display:block; color:var(--x-dim); font-size:17px; margin-top:2px; }
  @S .pgh-ic{ width:46px; height:46px; border-radius:12px; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); flex-shrink:0; } @S .pgh-ic svg{ width:26px; height:26px; }
  @S .pgh-hc{ display:flex; flex-wrap:wrap; gap:8px; } @S .pgh-hc .msd-chip, @S .pgh-rg, @S .pgh-rg2{ font-size:18px; padding:6px 12px; align-self:flex-start; }
  @S .pgh-st1, @S .pgh-st2{ align-self:flex-start; font-size:19px; padding:7px 16px; }
  @S .pgh-st1.pgh-i, @S .pgh-st2.pgh-i{ border-color:var(--x-warn); color:var(--x-warn); } @S .pgh-st1.pgh-c, @S .pgh-st2.pgh-c{ border-color:rgb(63 185 80 / .6); color:var(--x-ok); }
  @S .pgh-bad{ padding:14px 18px; display:flex; flex-direction:column; gap:8px; border-color:var(--x-bad); } @S .pgh-bad b{ color:#fff; font-size:22px; } @S .pgh-bad .msd-mono{ color:var(--x-dim); font-size:18px; } @S .pgh-bad .msd-pill{ font-size:17px; padding:5px 12px; align-self:flex-start; }
  @S .pgh-res{ font-size:21px; } @S .pgh-res.pgh-no{ border-color:rgb(244 74 106 / .6); color:var(--x-bad); } @S .pgh-res.pgh-ok{ border-color:rgb(63 185 80 / .6); color:var(--x-ok); }
  @S .pgh-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  `,
  stages: [
    {
      title: 'No overlapping address space',
      key: 'overlapping',
      desc: 'Peered VNets must not share any addresses, or Azure refuses to create the link.',
      status: 'vnet-lab 10.0.4.0/22 overlaps vnet-hub',
      say: "Contoso is building a hub and spoke network. The hub is 10.0.0.0/16 and the first spoke is 10.1.0.0/16. A lab network that uses 10.0.4.0/22 overlaps the hub, so it can't be peered at all. Address spaces can never overlap, and that's the first thing to check when a peering won't create.",
      run: (m) => {
        m.hide('.pgh-gt, .pgh-rg, .pgh-rg2, .pgh-res'); m.cls('.pgh-s2', 'pgh-off');
        ['.pgh-st1', '.pgh-st2'].forEach((s) => { m.cls(s, 'pgh-i', false); m.cls(s, 'pgh-c', false); m.text(s, 'not peered'); });
        m.cls('.pgh-hub, .pgh-s1', 'pgh-hot', false);
        m.show('.pgh-bad', 0); m.shake('.pgh-bad'); m.sfx.error();
      },
    },
    {
      title: 'One side shows Initiated',
      key: 'Initiated',
      desc: 'Each side has its own link. Creating only hub-to-spoke1 leaves it Initiated.',
      status: 'hub-to-spoke1 · Initiated',
      say: "Each side of a peering is its own link. If you only create hub-to-spoke1, the status stays Initiated, and no traffic flows yet. The allow-access setting is on by default, so the second link is all that's missing.",
      run: (m) => {
        m.hide('.pgh-gt, .pgh-rg, .pgh-rg2, .pgh-res, .pgh-bad'); m.cls('.pgh-s2', 'pgh-off');
        m.cls('.pgh-hub, .pgh-s1', 'pgh-hot');
        m.cls('.pgh-st1', 'pgh-c', false); m.cls('.pgh-st1', 'pgh-i'); m.text('.pgh-st1', 'hub-to-spoke1 · Initiated');
        m.cls('.pgh-st2', 'pgh-i', false); m.text('.pgh-st2', 'not peered');
        m.punch('.pgh-st1', 2); m.sfx.focus();
      },
    },
    {
      title: 'Both links, then Connected',
      key: 'Connected',
      desc: 'Create spoke1-to-hub as well. When both links exist, both show Connected and traffic stays on the Microsoft backbone.',
      status: 'both links · Connected',
      say: "Create the matching link from the spoke, and both sides show Connected. The portal's Add peering form makes both links in one go. Traffic now stays private on Microsoft's backbone, with latency like one network. Network security groups still apply, though.",
      run: (m) => {
        m.hide('.pgh-gt, .pgh-rg, .pgh-rg2, .pgh-res, .pgh-bad'); m.cls('.pgh-s2', 'pgh-off');
        m.cls('.pgh-hub, .pgh-s1', 'pgh-hot');
        m.cls('.pgh-st1', 'pgh-i', false); m.cls('.pgh-st1', 'pgh-c'); m.text('.pgh-st1', 'Connected');
        m.cls('.pgh-st2', 'pgh-i', false); m.text('.pgh-st2', 'not peered');
        m.particles('.pgh-flow', { from: '.pgh-s1', to: '.pgh-hub', count: 5, duration: 800, color: '#3fb950' });
        m.after(500, () => { m.punch('.pgh-st1', 2); m.sfx.lock(); });
      },
    },
    {
      title: 'Peering is not transitive',
      key: 'not transitive',
      desc: 'Spoke2 is peered to the hub too, but spoke1 and spoke2 still cannot reach each other.',
      status: 'spoke1 → hub → spoke2 · no route',
      say: "Spoke2 is peered to the hub as well. So can spoke1 reach spoke2 through the hub? No. Peering isn't transitive, so each pair of networks needs its own link. This is the classic exam chain question, and the answer is always no.",
      run: (m) => {
        m.hide('.pgh-gt, .pgh-rg, .pgh-rg2, .pgh-bad'); m.cls('.pgh-s2', 'pgh-off', false);
        m.cls('.pgh-hub, .pgh-s1, .pgh-s2', 'pgh-hot', false);
        ['.pgh-st1', '.pgh-st2'].forEach((s) => { m.cls(s, 'pgh-i', false); m.cls(s, 'pgh-c'); m.text(s, 'Connected'); });
        m.cls('.pgh-res', 'pgh-ok', false); m.cls('.pgh-res', 'pgh-no'); m.text('.pgh-rt', 'spoke1 → spoke2 · no route');
        m.particles('.pgh-flow', { from: '.pgh-s1', to: '.pgh-s2', count: 4, duration: 900 });
        m.after(900, () => { m.show('.pgh-res', 0); m.shake('.pgh-res'); m.sfx.error(); });
      },
    },
    {
      title: 'Share the hub VPN gateway',
      key: 'gateway',
      desc: 'Allow gateway transit on the hub link, and use remote gateways on the spoke link. The spoke cannot have its own gateway.',
      status: 'hub: gateway transit · spoke: remote gateways',
      say: "The hub has the VPN gateway to on-premises, and the spokes shouldn't each need their own. On the hub's link, turn on allow gateway transit. On each spoke's link, turn on use remote gateways, and allow forwarded traffic too. The hub setting has to be on first, and a spoke with its own gateway can't use this.",
      run: (m) => {
        m.hide('.pgh-bad'); m.cls('.pgh-s2', 'pgh-off', false);
        m.cls('.pgh-hub, .pgh-s1, .pgh-s2', 'pgh-hot', false);
        ['.pgh-st1', '.pgh-st2'].forEach((s) => { m.cls(s, 'pgh-i', false); m.cls(s, 'pgh-c'); m.text(s, 'Connected'); });
        m.cls('.pgh-res', 'pgh-no', false); m.cls('.pgh-res', 'pgh-ok'); m.text('.pgh-rt', 'spokes → on-premises · via hub gateway');
        m.show('.pgh-gt', 0); m.after(400, () => m.show('.pgh-rg, .pgh-rg2', 150));
        m.after(1000, () => { m.show('.pgh-res', 0); m.particles('.pgh-flow', { from: '.pgh-s1', to: '.pgh-on', count: 6, duration: 1100, color: '#3fb950' }); m.sfx.resolve(); });
      },
    },
    {
      title: 'Spoke to spoke needs more',
      key: 'Spoke to spoke',
      desc: 'Peer the two spokes directly, or send their traffic through a hub firewall with user-defined routes.',
      status: 'direct peering, or route via hub firewall',
      say: "For spoke to spoke, you have two choices. Peer those two spokes directly, or keep them separate and send their traffic through a firewall in the hub using user-defined routes. Either way you're adding something, because the hub alone won't pass it along.",
      run: (m) => {
        m.hide('.pgh-bad'); m.cls('.pgh-s2', 'pgh-off', false);
        m.cls('.pgh-hub', 'pgh-hot', false); m.cls('.pgh-s1, .pgh-s2', 'pgh-hot');
        ['.pgh-st1', '.pgh-st2'].forEach((s) => { m.cls(s, 'pgh-i', false); m.cls(s, 'pgh-c'); m.text(s, 'Connected'); });
        m.show('.pgh-gt', 0, true); m.show('.pgh-rg, .pgh-rg2', 0, true);
        m.cls('.pgh-res', 'pgh-no', false); m.cls('.pgh-res', 'pgh-ok'); m.text('.pgh-rt', 'spoke1 ↔ spoke2 · direct peering or UDR');
        m.show('.pgh-res', 0);
        m.particles('.pgh-flow', { from: '.pgh-s1', to: '.pgh-s2', count: 6, duration: 1000, color: '#3fb950' });
        m.after(600, () => m.sfx.lock());
      },
    },
  ],
  end: {
    title: 'Two links, no overlap, no chains',
    sub: 'Gateway transit needs a setting on both links. Spoke-to-spoke needs its own peering or a route through the hub.',
  },
};

export default spec;
