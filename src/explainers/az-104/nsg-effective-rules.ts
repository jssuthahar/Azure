import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const rule = (cls: string, p: string, name: string, act: 'Allow' | 'Deny', extra = '') =>
  `<div class="nsg-r ${cls} ${extra}"><span class="msd-mono nsg-p">${p}</span><b>${name}</b><i class="nsg-a ${act === 'Allow' ? 'ok' : 'no'}">${act}</i></div>`;

const spec: ExplainerSpec = {
  id: 'nsg-effective-rules',
  lesson: 'nsgs-asgs-and-effective-rules',
  title: {
    main: 'First match wins. <em>Both NSGs must say yes.</em>',
    sub: 'Rule priority, subnet and NIC NSGs, application security groups, effective rules and IP flow verify.',
  },
  summary: 'An animation of an HTTPS packet from the internet to web01. In the subnet NSG, rules are checked from the lowest priority number up and stop at the first match, so the allow at 200 wins over the deny at 300. An application security group lets the rule target a group of web servers. The NIC also has an NSG with only default rules, so DenyAllInBound at 65500 drops the packet. Effective security rules and IP flow verify reveal the cause, and adding an allow rule on the NIC NSG fixes it.',
  html: `
  <div class="nsg">
    <div class="nsg-snet msd-card">
      <div class="nsg-ch"><span class="nsg-ci">${I.shield}</span><span><b>nsg-snet-web</b><small>on subnet snet-web</small></span></div>
      ${rule('nsg-s1', '200', 'Allow-HTTPS-to-web', 'Allow')}
      ${rule('nsg-s2', '300', 'Deny-Any-to-web', 'Deny')}
      ${rule('nsg-s3', '65000', 'AllowVnetInBound', 'Allow')}
      ${rule('nsg-s4', '65500', 'DenyAllInBound', 'Deny')}
    </div>
    <div class="nsg-nic msd-card">
      <div class="nsg-ch"><span class="nsg-ci">${I.shield}</span><span><b>nsg-nic-web01</b><small>on NIC nic-web01</small></span></div>
      ${rule('nsg-n0 nsg-new', '200', 'Allow-HTTPS-web01', 'Allow')}
      ${rule('nsg-n1', '65000', 'AllowVnetInBound', 'Allow')}
      ${rule('nsg-n2', '65500', 'DenyAllInBound', 'Deny')}
    </div>
    <div class="nsg-net msd-node"><span class="ic">${I.globe}</span><span><b>Internet</b><small class="msd-mono">203.0.113.10 → :443</small></span></div>
    <div class="nsg-vm msd-card">
      <div class="nsg-vh"><span class="nsg-ci">${I.server}</span><span><b>web01 · 10.20.1.4</b><small>VM</small></span><i class="nsg-ok msd-pill ok msd-pop">${I.check}</i></div>
      <div class="nsg-asg msd-chip">asg-web</div>
      <div class="nsg-asg2 msd-chip msd-reveal">asg-web · web02 joined</div>
    </div>
    <div class="nsg-ipf msd-card msd-reveal">
      <div class="msd-label nsg-il">IP flow verify</div>
      <div class="nsg-ir msd-mono">203.0.113.10:50000 → 10.20.1.4:443 TCP inbound</div>
      <div class="nsg-iv msd-pill bad"><span class="nsg-ivt">Denied · DenyAllInBound</span></div>
    </div>
    <div class="nsg-flow"></div>
  </div>`,
  css: `
  @S .nsg{ position:relative; height:100%; display:grid; gap:16px; grid-template-columns:1fr 1fr; grid-template-rows:auto auto auto; grid-template-areas:"snet nic" "net vm" "ipf ipf"; align-content:start; }
  @S .nsg-snet{ grid-area:snet; } @S .nsg-nic{ grid-area:nic; } @S .nsg-net{ grid-area:net; } @S .nsg-vm{ grid-area:vm; } @S .nsg-ipf{ grid-area:ipf; }
  @S .nsg-snet, @S .nsg-nic{ padding:16px; display:flex; flex-direction:column; gap:8px; min-width:0; transition:border-color .3s, box-shadow .3s; }
  @S .nsg-snet.nsg-hot, @S .nsg-nic.nsg-hot{ border-color:var(--x-a1); box-shadow:0 0 0 1px var(--x-a1), 0 0 36px rgb(58 160 255 / .22); }
  @S .nsg-snet.nsg-bad, @S .nsg-nic.nsg-bad{ border-color:var(--x-bad); box-shadow:0 0 0 1px var(--x-bad); }
  @S .nsg-ch, @S .nsg-vh{ display:flex; gap:12px; align-items:center; }
  @S .nsg-ch b, @S .nsg-vh b{ display:block; color:#fff; font-size:22px; } @S .nsg-ch small, @S .nsg-vh small{ display:block; color:var(--x-dim); font-size:16px; font-family:var(--x-mono); }
  @S .nsg-ci{ width:44px; height:44px; border-radius:12px; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); flex-shrink:0; } @S .nsg-ci svg{ width:26px; height:26px; }
  @S .nsg-r{ display:grid; grid-template-columns:78px 1fr auto; align-items:center; gap:8px; padding:7px 12px; border-radius:10px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); font-size:19px; transition:all .3s; }
  @S .nsg-r b{ color:#fff; font-size:19px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } @S .nsg-p{ color:var(--x-dim); }
  @S .nsg-a{ font-style:normal; font-size:16px; font-weight:800; padding:2px 10px; border-radius:100px; } @S .nsg-a.ok{ background:rgb(63 185 80 / .16); color:var(--x-ok); } @S .nsg-a.no{ background:rgb(244 74 106 / .16); color:var(--x-bad); }
  @S .nsg-r.nsg-hit{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok); } @S .nsg-r.nsg-drop{ border-color:var(--x-bad); box-shadow:0 0 0 1px var(--x-bad); } @S .nsg-r.nsg-skip{ opacity:.35; }
  @S .nsg-new{ display:none; } @S .nsg-new.show{ display:grid; }
  @S .nsg-net{ align-self:center; } @S .nsg-net b{ display:block; color:#fff; font-size:22px; } @S .nsg-net small{ display:block; color:var(--x-dim); font-size:16px; margin-top:3px; }
  @S .nsg-vm{ padding:16px; display:flex; flex-direction:column; gap:10px; align-self:stretch; transition:border-color .3s; } @S .nsg-vm.nsg-up{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok); }
  @S .nsg-vh .nsg-ok{ margin-left:auto; padding:6px 10px; } @S .nsg-asg, @S .nsg-asg2{ align-self:flex-start; font-size:19px; }
  @S .nsg-asg2{ border-color:rgb(180 140 255 / .4); color:var(--x-you); background:rgb(180 140 255 / .12); }
  @S .nsg-ipf{ padding:16px 20px; display:flex; flex-wrap:wrap; align-items:center; gap:10px 18px; } @S .nsg-ir{ font-size:20px; color:var(--x-text); } @S .nsg-iv{ font-size:20px; }
  @S .nsg-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .nsg{ grid-template-columns:1fr 1fr; grid-template-areas:"snet snet" "nic nic" "net vm" "ipf ipf"; gap:14px; }
  `,
  stages: [
    {
      title: 'Lowest number, first match',
      key: 'first match',
      desc: 'An NSG checks rules from the lowest priority number up and stops at the first one that matches.',
      status: 'inbound · 203.0.113.10 → :443 · rule 200 matches',
      say: "A visitor on the internet opens the shop on port 443. The subnet NSG checks its rules from the lowest priority number upward and stops at the first match. Rule 200 allows HTTPS, so it wins. The deny at 300 is never even looked at.",
      run: (m) => {
        m.cls('.nsg-snet', 'nsg-hot');
        m.particles('.nsg-flow', { from: '.nsg-net', to: '.nsg-s1', count: 5, duration: 900 });
        m.after(800, () => { m.cls('.nsg-s1', 'nsg-hit'); m.cls('.nsg-s2, .nsg-s3, .nsg-s4', 'nsg-skip'); m.sfx.lock(); });
      },
    },
    {
      title: 'Target a group, not an IP',
      key: 'group',
      desc: 'The rule’s destination is an application security group. NICs join it, so new servers need no rule edits.',
      status: 'destination asg-web · NICs join the group',
      say: "Notice the rule doesn't list an IP address. Its destination is an application security group called asg-web. Add a second web server to the group and the same rule covers it, no edit needed. Every NIC in a group has to be in the same virtual network.",
      run: (m) => {
        m.cls('.nsg-s1', 'nsg-hit', false);
        m.cls('.nsg-s2, .nsg-s3, .nsg-s4', 'nsg-skip', false);
        m.cls('.nsg-s1', 'nsg-hit');
        m.punch('.nsg-asg', 2);
        m.after(500, () => { m.show('.nsg-asg2', 0); m.sfx.pop(); });
      },
    },
    {
      title: 'The NIC has an NSG too',
      key: 'NIC',
      desc: 'Subnet NSG first, then the NIC NSG. The packet needs an allow in both, and this one only has defaults.',
      status: 'subnet allow → NIC NSG → DenyAllInBound 65500',
      say: "But web01's network interface has its own NSG, and it only has the default rules. The packet passed the subnet NSG, then hits the NIC NSG. Nothing allows internet traffic there, so the last default, Deny All Inbound at 65500, drops it. Traffic needs an allow at both levels.",
      run: (m) => {
        m.cls('.nsg-snet', 'nsg-hot', false);
        m.cls('.nsg-nic', 'nsg-hot');
        m.particles('.nsg-flow', { from: '.nsg-snet', to: '.nsg-nic', count: 4, duration: 700 });
        m.after(900, () => { m.cls('.nsg-n2', 'nsg-drop'); m.cls('.nsg-n1', 'nsg-skip'); m.cls('.nsg-nic', 'nsg-hot', false); m.cls('.nsg-nic', 'nsg-bad'); m.shake('.nsg-nic'); m.sfx.error(); });
      },
    },
    {
      title: 'See what really applies',
      key: 'really applies',
      desc: 'Effective security rules on the NIC list every NSG that applies, subnet and NIC, with the rules merged.',
      status: 'NIC › Help › Effective security rules',
      say: "From the user's side the site just times out. To see why, open the NIC and look at effective security rules. It lists every NSG that applies to that interface, the subnet one and the NIC one, so you can spot the second NSG you'd forgotten about.",
      run: (m) => {
        m.cls('.nsg-snet', 'nsg-hot');
        m.cls('.nsg-nic', 'nsg-hot');
        m.punch('.nsg-snet', 1);
        m.after(400, () => m.punch('.nsg-nic', 1));
        m.sfx.focus();
      },
    },
    {
      title: 'Test one flow',
      key: 'Test',
      desc: 'IP flow verify takes one source, destination and port and names the rule that allowed or denied it.',
      status: 'Network Watcher › IP flow verify · Denied',
      say: "To prove it, use Network Watcher's IP flow verify. Give it the source, destination, port and direction. It says denied, and it names the rule that did it: Deny All Inbound, on the NIC's NSG.",
      run: (m) => {
        m.cls('.nsg-snet', 'nsg-hot', false);
        m.cls('.nsg-nic', 'nsg-hot', false);
        m.show('.nsg-ipf', 0);
        m.after(800, () => { m.punch('.nsg-iv', 2); m.sfx.error(); });
      },
    },
    {
      title: 'Allow it at the NIC',
      key: 'Allow',
      desc: 'Add an allow for 443 on the NIC NSG. Most designs skip NIC NSGs and keep rules on the subnet.',
      status: 'rule 200 added · IP flow verify → Allowed',
      say: "The fix is an allow rule for 443 on the NIC's NSG. Run the check again and it says allowed. Replies leave without another rule, because NSGs are stateful. The cleaner design is usually to drop the NIC NSG and keep every rule on the subnet.",
      run: (m) => {
        m.cls('.nsg-n2', 'nsg-drop', false);
        m.cls('.nsg-n1', 'nsg-skip', false);
        m.cls('.nsg-nic', 'nsg-bad', false);
        m.show('.nsg-n0', 0, true);
        m.cls('.nsg-n0', 'nsg-hit');
        m.after(500, () => {
          m.cls('.nsg-iv', 'bad', false);
          m.cls('.nsg-iv', 'ok');
          m.text('.nsg-ivt', 'Allowed · Allow-HTTPS-web01');
          m.cls('.nsg-vm', 'nsg-up');
          m.show('.nsg-ok', 0);
          m.particles('.nsg-flow', { from: '.nsg-nic', to: '.nsg-vm', count: 5, duration: 800, color: '#3fb950' });
          m.sfx.resolve();
        });
      },
    },
  ],
  end: {
    title: 'Priority decides, and every layer must allow',
    sub: 'Lowest number wins. Subnet and NIC NSGs both apply. Use effective rules and IP flow verify to find the cause.',
  },
};

export default spec;
