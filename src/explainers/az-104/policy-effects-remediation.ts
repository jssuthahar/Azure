import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const spec: ExplainerSpec = {
  id: 'policy-effects-remediation',
  lesson: 'azure-policy-for-admins',
  title: {
    main: 'Deny, audit, modify, <em>then fix what already exists.</em>',
    sub: 'Policy effects, DoNotEnforce testing, managed identity and remediation tasks.',
  },
  summary: 'An animation of an admin assigning policies at the Tailwind Traders management group. An Allowed locations assignment with the Deny effect refuses a storage account in East US with RequestDisallowedByPolicy, even for an Owner. An Audit assignment lets a VM with unmanaged disks be created but marks it non-compliant. Enforcement mode DoNotEnforce evaluates without blocking, so you can test first. A Modify assignment that inherits the costcenter tag needs a managed identity and tags new disks. It only acts on create and update, so 40 existing disks stay non-compliant until a remediation task tags them.',
  html: `
  <div class="pel">
    <div class="pel-as msd-card">
      <div class="pel-ah"><span class="pel-ic">${I.shield}</span><span><b class="pel-an">Allowed locations</b><small class="msd-mono">scope · mg-contoso</small></span></div>
      <div class="pel-pills">
        <span class="pel-eff msd-pill accent">Deny</span>
        <span class="pel-mode pel-w msd-pill msd-pop">DoNotEnforce</span>
        <span class="pel-mi msd-pill msd-pop">${I.key}<span>managed identity · Tag Contributor</span></span>
      </div>
    </div>
    <div class="pel-req msd-card">
      <div class="msd-label pel-rl">Request</div>
      <div class="pel-rr"><span class="pel-rn msd-mono">storage · East US</span><span class="pel-rv msd-pill bad"><span class="pel-rvt">RequestDisallowedByPolicy</span></span></div>
      <div class="pel-note msd-sub">Even an Owner is refused.</div>
    </div>
    <div class="pel-cmp msd-card msd-reveal">
      <div class="pel-ch"><span class="msd-label">Compliance</span><span class="pel-cn msd-mono">40 non-compliant</span></div>
      <div class="pel-bar"><i class="pel-fill"></i></div>
      <div class="pel-cmd msd-mono msd-reveal">az policy remediation create</div>
    </div>
    <div class="pel-flow"></div>
  </div>`,
  css: `
  @S .pel{ position:relative; height:100%; display:flex; flex-direction:column; gap:18px; justify-content:flex-start; }
  @S .pel-as, @S .pel-req, @S .pel-cmp{ padding:18px 22px; display:flex; flex-direction:column; gap:14px; transition:border-color .3s, box-shadow .3s; }
  @S .pel-as.pel-hot{ border-color:var(--x-a1); box-shadow:0 0 0 1px var(--x-a1), 0 0 36px rgb(58 160 255 / .22); }
  @S .pel-ah{ display:flex; gap:14px; align-items:center; } @S .pel-ah b{ display:block; color:#fff; font-size:27px; } @S .pel-ah small{ display:block; color:var(--x-dim); font-size:18px; margin-top:3px; }
  @S .pel-ic{ width:52px; height:52px; border-radius:14px; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); flex-shrink:0; } @S .pel-ic svg{ width:30px; height:30px; }
  @S .pel-pills{ display:flex; flex-wrap:wrap; gap:10px; } @S .pel-pills .msd-pill{ font-size:19px; padding:7px 16px; }
  @S .pel-w{ border-color:var(--x-warn); color:var(--x-warn); } @S .pel-mi{ border-color:rgb(180 140 255 / .5); color:var(--x-you); }
  @S .pel-rr{ display:flex; flex-wrap:wrap; align-items:center; gap:10px 16px; } @S .pel-rn{ color:#fff; font-size:24px; font-weight:700; } @S .pel-rv{ font-size:19px; padding:7px 16px; }
  @S .pel-rv.pel-ok{ border-color:rgb(63 185 80 / .6); color:var(--x-ok); } @S .pel-rv.pel-wn{ border-color:var(--x-warn); color:var(--x-warn); } @S .pel-rv.pel-no{ border-color:rgb(244 74 106 / .6); color:var(--x-bad); }
  @S .pel-note{ font-size:21px; }
  @S .pel-ch{ display:flex; justify-content:space-between; align-items:center; } @S .pel-cn{ font-size:21px; color:var(--x-bad); font-weight:700; } @S .pel-cn.pel-g{ color:var(--x-ok); }
  @S .pel-bar{ height:18px; border-radius:9px; background:var(--x-line); overflow:hidden; } @S .pel-fill{ display:block; height:100%; width:0; border-radius:9px; background:linear-gradient(90deg,var(--x-a1),var(--x-ok)); transition:width .9s ease; }
  @S .pel-cmd{ font-size:20px; color:var(--x-cyan); }
  @S .pel-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  `,
  stages: [
    {
      title: 'Deny blocks the request',
      key: 'Deny',
      desc: 'An Allowed locations assignment at the management group refuses anything outside the approved regions.',
      status: 'Deny · RequestDisallowedByPolicy',
      say: "Tailwind Traders assigns Allowed locations at the management group, with the effect set to Deny. Someone tries to create a storage account in East US and the request is refused with RequestDisallowedByPolicy. It doesn't matter that they're an Owner. RBAC says who can act, policy says what's allowed to exist.",
      run: (m) => {
        m.text('.pel-an', 'Allowed locations'); m.text('.pel-eff', 'Deny');
        m.cls('.pel-mode, .pel-mi', 'show', false); m.cls('.pel-cmp', 'show', false); m.cls('.pel-cmd', 'show', false);
        m.cls('.pel-as', 'pel-hot');
        m.text('.pel-rn', 'storage · East US');
        m.cls('.pel-rv', 'pel-ok', false); m.cls('.pel-rv', 'pel-wn', false); m.cls('.pel-rv', 'pel-no');
        m.text('.pel-rvt', 'RequestDisallowedByPolicy'); m.text('.pel-note', 'Even an Owner is refused.');
        m.particles('.pel-flow', { from: '.pel-req', to: '.pel-as', count: 4, duration: 700 });
        m.after(700, () => { m.shake('.pel-req'); m.sfx.error(); });
      },
    },
    {
      title: 'Audit flags it, lets it through',
      key: 'Audit',
      desc: 'Audit allows the request and marks the resource non-compliant in the compliance report.',
      status: 'Audit · created · Non-compliant',
      say: "Audit works differently. A VM with unmanaged disks is created without a fuss, but it shows up as non-compliant in the compliance view. Nothing is blocked, you just get a report. That makes it a gentle way to find out how big a problem is.",
      run: (m) => {
        m.text('.pel-an', 'Require managed disks'); m.text('.pel-eff', 'Audit');
        m.cls('.pel-mode, .pel-mi', 'show', false); m.cls('.pel-cmp', 'show', false); m.cls('.pel-cmd', 'show', false);
        m.cls('.pel-as', 'pel-hot');
        m.text('.pel-rn', 'vm-legacy01 · unmanaged disks');
        m.cls('.pel-rv', 'pel-no', false); m.cls('.pel-rv', 'pel-ok', false); m.cls('.pel-rv', 'pel-wn');
        m.text('.pel-rvt', 'Created · Non-compliant'); m.text('.pel-note', 'Allowed, but flagged in Policy › Compliance.');
        m.punch('.pel-rv', 2); m.sfx.focus();
      },
    },
    {
      title: 'Test before you block',
      key: 'Test',
      desc: 'Enforcement mode DoNotEnforce evaluates compliance without applying the effect.',
      status: 'enforcement · DoNotEnforce',
      say: "Before you flip a big estate to Deny, set the assignment's enforcement mode to Disabled, which the CLI calls DoNotEnforce. The policy is still evaluated, so you see what would fail, but nothing is blocked. Switch it back to Enabled when you're happy.",
      run: (m) => {
        m.text('.pel-an', 'Allowed locations'); m.text('.pel-eff', 'Deny');
        m.cls('.pel-mi', 'show', false); m.cls('.pel-cmp', 'show', false); m.cls('.pel-cmd', 'show', false);
        m.cls('.pel-as', 'pel-hot');
        m.show('.pel-mode', 0);
        m.text('.pel-rn', 'storage · East US');
        m.cls('.pel-rv', 'pel-no', false); m.cls('.pel-rv', 'pel-ok', false); m.cls('.pel-rv', 'pel-wn');
        m.text('.pel-rvt', 'Evaluated only · not blocked'); m.text('.pel-note', 'It shows as non-compliant, and the deployment goes ahead.');
        m.punch('.pel-mode', 2); m.sfx.pop();
      },
    },
    {
      title: 'Modify fixes it for you',
      key: 'Modify',
      desc: 'Modify changes the request, so it needs a managed identity with a role such as Tag Contributor.',
      status: 'Modify · inherit costcenter · identity on',
      say: "Modify goes further. This assignment copies the costcenter tag from the resource group onto new resources. Because Policy itself makes the change, the assignment needs a managed identity with a role like Tag Contributor. The portal creates it for you. A new disk arrives tagged FIN-042 without anyone typing it.",
      run: (m) => {
        m.text('.pel-an', 'Inherit costcenter tag'); m.text('.pel-eff', 'Modify');
        m.cls('.pel-mode', 'show', false); m.cls('.pel-cmp', 'show', false); m.cls('.pel-cmd', 'show', false);
        m.cls('.pel-as', 'pel-hot');
        m.show('.pel-mi', 0);
        m.text('.pel-rn', 'disk-new01 · new');
        m.cls('.pel-rv', 'pel-no', false); m.cls('.pel-rv', 'pel-wn', false); m.cls('.pel-rv', 'pel-ok');
        m.text('.pel-rvt', 'costcenter = FIN-042 added'); m.text('.pel-note', 'Applied during the create request.');
        m.punch('.pel-mi', 2); m.after(500, () => { m.punch('.pel-rv', 2); m.sfx.lock(); });
      },
    },
    {
      title: 'Old resources stay untouched',
      key: 'Old',
      desc: 'Modify only acts on create and update, so the 40 disks that already existed are still non-compliant.',
      status: '40 existing disks · no tag · non-compliant',
      say: "But 40 disks existed before the assignment, and they're still untagged. Modify only acts when a resource is created or updated, so nothing touches them. And a new Deny policy won't remove old resources either, they just show as non-compliant.",
      run: (m) => {
        m.text('.pel-an', 'Inherit costcenter tag'); m.text('.pel-eff', 'Modify');
        m.cls('.pel-mode', 'show', false); m.show('.pel-mi', 0, true); m.cls('.pel-cmd', 'show', false);
        m.cls('.pel-as', 'pel-hot');
        m.text('.pel-rn', '40 disks · created before');
        m.cls('.pel-rv', 'pel-ok', false); m.cls('.pel-rv', 'pel-wn', false); m.cls('.pel-rv', 'pel-no');
        m.text('.pel-rvt', 'No costcenter tag'); m.text('.pel-note', 'Modify skips resources that already exist.');
        m.cls('.pel-cn', 'pel-g', false); m.text('.pel-cn', '40 non-compliant');
        m.q('.pel-fill')!.style.width = '0%';
        m.show('.pel-cmp', 0);
        m.sfx.error();
      },
    },
    {
      title: 'Remediation tags the 40',
      key: 'Remediation',
      desc: 'A remediation task applies Modify or DeployIfNotExists to existing resources, using the managed identity.',
      status: 'az policy remediation create · 40 of 40',
      say: "For those, create a remediation task. It uses the assignment's managed identity to tag every non-compliant disk, and compliance climbs to the full count. Only Modify and DeployIfNotExists can be remediated. Deny and Audit can't.",
      run: (m) => {
        m.text('.pel-an', 'Inherit costcenter tag'); m.text('.pel-eff', 'Modify');
        m.cls('.pel-mode', 'show', false); m.show('.pel-mi', 0, true); m.show('.pel-cmp', 0, true);
        m.cls('.pel-as', 'pel-hot');
        m.show('.pel-cmd', 0);
        m.text('.pel-rn', '40 disks · remediation task');
        m.cls('.pel-rv', 'pel-no', false); m.cls('.pel-rv', 'pel-wn');
        m.text('.pel-rvt', 'Running'); m.text('.pel-note', 'Runs as the managed identity.');
        m.q('.pel-fill')!.style.width = '0%';
        m.after(300, () => { m.q('.pel-fill')!.style.width = '100%'; });
        m.after(1300, () => {
          m.cls('.pel-cn', 'pel-g'); m.text('.pel-cn', '0 non-compliant');
          m.cls('.pel-rv', 'pel-wn', false); m.cls('.pel-rv', 'pel-ok'); m.text('.pel-rvt', '40 of 40 tagged'); m.text('.pel-note', 'Existing resources fixed.');
          m.punch('.pel-rv', 2); m.sfx.resolve();
        });
      },
    },
  ],
  end: {
    title: 'Deny, audit, modify, then remediate',
    sub: 'Test in DoNotEnforce first. Modify and DeployIfNotExists need a managed identity, and remediation fixes what existed before.',
  },
};

export default spec;
