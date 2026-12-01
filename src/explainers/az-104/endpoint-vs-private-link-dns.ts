import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const spec: ExplainerSpec = {
  id: 'endpoint-vs-private-link-dns',
  lesson: 'service-endpoints-and-private-endpoints',
  title: {
    main: 'Service endpoint or private endpoint? <em>DNS decides.</em>',
    sub: 'Virtual network rules, private IPs through Private Link, on-premises access and the privatelink DNS zone.',
  },
  summary: 'An animation of Fabrikam locking down the storage account stfabrikampaas01. A service endpoint on snet-app sends traffic to Microsoft.Storage over the backbone, and a virtual network rule with default action Deny lets only that subnet in, though the endpoint stays public and on-premises cannot use it. A private endpoint puts a NIC with the private IP 10.30.2.4 in snet-pe, reaches the blob sub-resource through Private Link, works from peered networks and on-premises, and lets public access be disabled. Without a linked privatelink.blob.core.windows.net private DNS zone, the name still resolves to the public IP and the connection fails. Linking the zone resolves it to 10.30.2.4. A blob endpoint does not cover file.',
  html: `
  <div class="sev">
    <div class="sev-vn msd-card">
      <div class="sev-vh"><span class="sev-ic">${I.net}</span><b>vnet-paas</b></div>
      <div class="sev-sn sev-app"><span class="sev-sl msd-mono">snet-app</span><span class="sev-se msd-pill ok msd-pop">${I.check}<span>Microsoft.Storage</span></span></div>
      <div class="sev-sn sev-pe msd-reveal"><span class="sev-sl msd-mono">snet-pe</span><span class="sev-ip msd-pill accent msd-pop"><span>pe-stfabrikam-blob · 10.30.2.4</span></span></div>
    </div>
    <div class="sev-on msd-node"><span class="ic">${I.building}</span><span><b>On-premises</b><small class="msd-mono">VPN</small></span></div>
    <div class="sev-dns msd-card msd-reveal">
      <div class="msd-label">nslookup stfabrikampaas01.blob.core.windows.net</div>
      <div class="sev-dr"><span class="sev-ipv msd-mono">20.60.12.7 · public IP</span><span class="sev-z msd-chip msd-pop">privatelink.blob.core.windows.net · linked</span></div>
    </div>
    <div class="sev-st msd-card">
      <div class="sev-sh"><span class="sev-ic">${I.db}</span><b>stfabrikampaas01</b><span class="sev-res msd-pill msd-pop"><span class="sev-rt">connected</span></span></div>
      <div class="sev-pills">
        <span class="sev-fw msd-pill">firewall · allow all networks</span>
        <span class="sev-vr msd-pill ok msd-pop">vnet rule · snet-app</span>
        <span class="sev-pa msd-pill bad msd-pop">public access · Disabled</span>
      </div>
    </div>
    <div class="sev-flow"></div>
  </div>`,
  css: `
  @S .sev{ position:relative; height:100%; display:grid; gap:16px; grid-template-columns:1.25fr 1fr; grid-template-areas:"vn on" "dns dns" "st st"; align-content:start; }
  @S .sev-vn{ grid-area:vn; } @S .sev-on{ grid-area:on; align-self:start; padding:16px 18px; } @S .sev-dns{ grid-area:dns; } @S .sev-st{ grid-area:st; }
  @S .sev-on b{ display:block; color:#fff; font-size:23px; } @S .sev-on small{ display:block; color:var(--x-dim); font-size:17px; margin-top:3px; } @S .sev-on.sev-ok{ border-color:var(--x-ok); } @S .sev-on.sev-x{ opacity:.55; border-color:var(--x-bad); }
  @S .sev-vn, @S .sev-dns, @S .sev-st{ padding:16px 18px; display:flex; flex-direction:column; gap:12px; min-width:0; transition:border-color .3s, box-shadow .3s; }
  @S .sev-st.sev-hot{ border-color:var(--x-a1); box-shadow:0 0 0 1px var(--x-a1), 0 0 30px rgb(58 160 255 / .22); } @S .sev-st.sev-bad{ border-color:var(--x-bad); box-shadow:0 0 0 1px var(--x-bad); } @S .sev-st.sev-up{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok); }
  @S .sev-vh, @S .sev-sh{ display:flex; gap:12px; align-items:center; } @S .sev-vh b, @S .sev-sh b{ color:#fff; font-size:24px; }
  @S .sev-ic{ width:44px; height:44px; border-radius:12px; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); flex-shrink:0; } @S .sev-ic svg{ width:26px; height:26px; }
  @S .sev-sn{ display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; padding:10px 14px; border-radius:12px; border:1.5px dashed rgb(58 160 255 / .45); background:rgb(14 20 32 / .9); }
  @S .sev-sl{ color:var(--x-text); font-size:20px; font-weight:700; } @S .sev-sn .msd-pill{ font-size:17px; padding:5px 12px; }
  @S .sev-sn.sev-hot{ border-style:solid; border-color:var(--x-a1); }
  @S .sev-dr{ display:flex; flex-wrap:wrap; gap:10px 14px; align-items:center; } @S .sev-ipv{ font-size:24px; font-weight:700; color:var(--x-bad); } @S .sev-ipv.sev-g{ color:var(--x-ok); } @S .sev-z{ font-size:17px; padding:5px 12px; }
  @S .sev-sh .sev-res{ margin-left:auto; font-size:19px; padding:7px 16px; } @S .sev-res.sev-ok{ border-color:rgb(63 185 80 / .6); color:var(--x-ok); } @S .sev-res.sev-no{ border-color:rgb(244 74 106 / .6); color:var(--x-bad); }
  @S .sev-pills{ display:flex; flex-wrap:wrap; gap:8px; } @S .sev-pills .msd-pill{ font-size:17px; padding:6px 14px; }
  @S .sev-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  `,
  stages: [
    {
      title: 'A service endpoint on the subnet',
      key: 'service endpoint',
      desc: 'Enable Microsoft.Storage on snet-app. Traffic to storage takes the backbone, and Azure adds a service endpoint route.',
      status: 'snet-app · Microsoft.Storage · backbone',
      say: "Fabrikam wants its app subnet to reach a storage account privately. The first option is a service endpoint. Turn on Microsoft.Storage for snet-app and traffic from that subnet to storage takes Microsoft's backbone. It's free, and Azure adds a route with next hop VirtualNetworkServiceEndpoint.",
      run: (m) => {
        m.cls('.sev-pe, .sev-dns', 'show', false); m.hide('.sev-ip, .sev-z, .sev-vr, .sev-pa, .sev-res');
        m.cls('.sev-on', 'sev-x', false); m.cls('.sev-on', 'sev-ok', false); m.cls('.sev-st', 'sev-hot', false); m.cls('.sev-st', 'sev-bad', false); m.cls('.sev-st', 'sev-up', false);
        m.text('.sev-fw', 'firewall · allow all networks');
        m.cls('.sev-app', 'sev-hot'); m.show('.sev-se', 0);
        m.particles('.sev-flow', { from: '.sev-app', to: '.sev-st', count: 5, duration: 900 });
        m.after(400, () => m.sfx.lock());
      },
    },
    {
      title: 'Add the virtual network rule',
      key: 'virtual network rule',
      desc: 'Set the default action to Deny and allow snet-app. The endpoint is still public, and on-premises cannot use it.',
      status: 'default action Deny · rule snet-app',
      say: "The endpoint alone doesn't lock anything. On the storage firewall, add a virtual network rule for snet-app and set the default action to deny. Now only that subnet gets in. The storage address is still public, though, and on-premises traffic can't use a service endpoint, so the office link is refused.",
      run: (m) => {
        m.cls('.sev-pe, .sev-dns', 'show', false); m.hide('.sev-ip, .sev-z, .sev-pa');
        m.cls('.sev-app', 'sev-hot'); m.show('.sev-se', 0, true);
        m.text('.sev-fw', 'firewall · default action Deny');
        m.show('.sev-vr', 0); m.show('.sev-res', 0, true);
        m.cls('.sev-res', 'sev-no', false); m.cls('.sev-res', 'sev-ok'); m.text('.sev-rt', 'snet-app · allowed');
        m.cls('.sev-st', 'sev-hot'); m.cls('.sev-st', 'sev-bad', false); m.cls('.sev-st', 'sev-up', false);
        m.cls('.sev-on', 'sev-ok', false); m.cls('.sev-on', 'sev-x', false);
        m.particles('.sev-flow', { from: '.sev-app', to: '.sev-st', count: 4, duration: 800, color: '#3fb950' });
        m.after(900, () => { m.cls('.sev-on', 'sev-x'); m.particles('.sev-flow', { from: '.sev-on', to: '.sev-st', count: 3, duration: 700, color: '#f44a6a' }); m.sfx.error(); });
      },
    },
    {
      title: 'A private endpoint gets a private IP',
      key: 'private endpoint',
      desc: 'A NIC in snet-pe with 10.30.2.4 connects through Private Link to one resource and one sub-resource, blob here.',
      status: 'pe-stfabrikam-blob · 10.30.2.4 · public access off',
      say: "The second option is a private endpoint. It's a network interface in snet-pe with a private IP, 10.30.2.4, connected through Private Link to one resource and one sub-resource, here the blob service. Peered networks and on-premises can reach it, and the account's public network access can be switched off entirely.",
      run: (m) => {
        m.cls('.sev-dns', 'show', false); m.hide('.sev-z, .sev-vr, .sev-res');
        m.show('.sev-pe', 0); m.show('.sev-ip', 0); m.show('.sev-se', 0, true);
        m.cls('.sev-app', 'sev-hot', false); m.cls('.sev-pe', 'sev-hot');
        m.text('.sev-fw', 'firewall · private only');
        m.show('.sev-pa', 0);
        m.cls('.sev-on', 'sev-x', false); m.cls('.sev-on', 'sev-ok');
        m.cls('.sev-st', 'sev-hot'); m.cls('.sev-st', 'sev-bad', false); m.cls('.sev-st', 'sev-up', false);
        m.particles('.sev-flow', { from: '.sev-on', to: '.sev-pe', count: 5, duration: 900, color: '#3fb950' });
        m.after(500, () => m.sfx.lock());
      },
    },
    {
      title: 'Without DNS it still goes public',
      key: 'DNS',
      desc: 'The name resolves to the public IP unless a private DNS zone is linked, and with public access off the connection fails.',
      status: 'nslookup → 20.60.12.7 · connection refused',
      say: "Here's where people get stuck. The app looks up the storage name and still gets the public IP, because no private DNS zone is linked to the network. With public access disabled, the connection fails, even though the private endpoint exists. Another endpoint won't fix it. DNS will.",
      run: (m) => {
        m.show('.sev-pe', 0, true); m.show('.sev-ip', 0, true); m.show('.sev-se', 0, true); m.show('.sev-pa', 0, true);
        m.hide('.sev-z, .sev-vr');
        m.show('.sev-dns', 0);
        m.cls('.sev-ipv', 'sev-g', false); m.text('.sev-ipv', '20.60.12.7 · public IP');
        m.cls('.sev-app', 'sev-hot'); m.cls('.sev-pe', 'sev-hot', false);
        m.text('.sev-fw', 'firewall · private only');
        m.cls('.sev-on', 'sev-ok', false); m.cls('.sev-on', 'sev-x', false);
        m.cls('.sev-st', 'sev-hot', false); m.cls('.sev-st', 'sev-up', false); m.cls('.sev-st', 'sev-bad');
        m.show('.sev-res', 0, true); m.cls('.sev-res', 'sev-ok', false); m.cls('.sev-res', 'sev-no'); m.text('.sev-rt', 'refused');
        m.particles('.sev-flow', { from: '.sev-app', to: '.sev-st', count: 4, duration: 800, color: '#f44a6a' });
        m.after(800, () => { m.shake('.sev-st'); m.sfx.error(); });
      },
    },
    {
      title: 'Link the privatelink zone',
      key: 'privatelink zone',
      desc: 'A private DNS zone privatelink.blob.core.windows.net, linked to the VNet, resolves the name to 10.30.2.4.',
      status: 'private DNS zone linked · → 10.30.2.4',
      say: "Create the private DNS zone privatelink.blob.core.windows.net and link it to the virtual network. The portal's integrate-with-private-DNS option sets up the zone, the link and the record for you. Now the same lookup returns 10.30.2.4, and the connection goes through the private endpoint.",
      run: (m) => {
        m.show('.sev-pe', 0, true); m.show('.sev-ip', 0, true); m.show('.sev-se', 0, true); m.show('.sev-pa', 0, true);
        m.show('.sev-dns', 0, true); m.hide('.sev-vr');
        m.text('.sev-fw', 'firewall · private only');
        m.cls('.sev-app', 'sev-hot'); m.cls('.sev-pe', 'sev-hot');
        m.cls('.sev-on', 'sev-x', false); m.cls('.sev-on', 'sev-ok');
        m.show('.sev-z', 0); m.cls('.sev-ipv', 'sev-g'); m.text('.sev-ipv', '10.30.2.4 · private IP');
        m.cls('.sev-st', 'sev-bad', false); m.cls('.sev-st', 'sev-hot', false); m.cls('.sev-st', 'sev-up');
        m.show('.sev-res', 0, true); m.cls('.sev-res', 'sev-no', false); m.cls('.sev-res', 'sev-ok'); m.text('.sev-rt', 'connected · private');
        m.particles('.sev-flow', { from: '.sev-app', to: '.sev-pe', count: 5, duration: 800, color: '#3fb950' });
        m.after(600, () => { m.punch('.sev-ipv', 2); m.sfx.resolve(); });
      },
    },
    {
      title: 'One endpoint, one sub-resource',
      key: 'sub-resource',
      desc: 'A blob endpoint does not cover file. Each sub-resource needs its own endpoint and its own privatelink zone.',
      status: 'blob ≠ file · one endpoint per sub-resource',
      say: "Last detail. This endpoint targets the blob sub-resource only. Files on the same account would need a second endpoint, and the file privatelink zone. That's the trade-off. A service endpoint covers the whole service for free, while a private endpoint is narrower, works from on-premises, and costs a little per hour.",
      run: (m) => {
        m.show('.sev-pe', 0, true); m.show('.sev-ip', 0, true); m.show('.sev-se', 0, true); m.show('.sev-pa', 0, true);
        m.show('.sev-dns', 0, true); m.show('.sev-z', 0, true); m.hide('.sev-vr');
        m.text('.sev-fw', 'firewall · private only');
        m.cls('.sev-app, .sev-pe', 'sev-hot', false);
        m.cls('.sev-on', 'sev-x', false); m.cls('.sev-on', 'sev-ok');
        m.cls('.sev-ipv', 'sev-g'); m.text('.sev-ipv', '10.30.2.4 · blob only');
        m.cls('.sev-st', 'sev-bad', false); m.cls('.sev-st', 'sev-hot', false); m.cls('.sev-st', 'sev-up');
        m.show('.sev-res', 0, true); m.cls('.sev-res', 'sev-no', false); m.cls('.sev-res', 'sev-ok'); m.text('.sev-rt', 'blob ok · file needs its own');
        m.punch('.sev-ip', 2); m.sfx.focus();
      },
    },
  ],
  end: {
    title: 'Backbone for the subnet, Private Link for everything',
    sub: 'Service endpoint plus a virtual network rule is free. A private endpoint reaches on-premises, but only works once DNS points at it.',
  },
};

export default spec;
