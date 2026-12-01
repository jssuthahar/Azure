import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const lvl = (n: number, icon: string, name: string, kind: string) =>
  `<div class="rbc-lvl rbc-l${n} msd-card"><span class="rbc-ic">${icon}</span><span class="rbc-n"><b>${name}</b><small>${kind}</small></span><span class="rbc-tags"><i class="rbc-t rbc-tr msd-pop">Reader</i><i class="rbc-t rbc-tc msd-pop">Contributor</i></span></div>`;

const spec: ExplainerSpec = {
  id: 'rbac-roles-scopes',
  lesson: 'rbac-roles-and-scopes',
  title: {
    main: 'Who, what, where. <em>Then it flows down.</em>',
    sub: 'An Azure role assignment, scope inheritance and why Contributor still can’t hand out access.',
  },
  summary: 'An animation of Ben getting access in Azure. A role assignment is built from a security principal, a role definition and a scope. Reader at the mg-contoso management group is inherited by the subscription, resource group and VM. Contributor on rg-app adds to it, so Ben has both there, but his attempt to grant access to someone else is denied. The last step swaps Ben for a group, the smallest role at the smallest scope.',
  html: `
  <div class="rbc">
    <div class="rbc-tree">
      ${lvl(0, I.layers, 'mg-contoso', 'management group')}
      ${lvl(1, I.key, 'Contoso-Prod', 'subscription')}
      ${lvl(2, I.layers, 'rg-app', 'resource group')}
      ${lvl(3, I.server, 'vm-app01', 'resource')}
    </div>
    <div class="rbc-card msd-card accent">
      <div class="msd-label">Role assignment</div>
      <div class="rbc-slots">
        <div class="rbc-s rbc-s1 msd-reveal"><span class="rbc-sk">who</span><span class="rbc-si">${I.user}</span><b>Ben</b></div>
        <div class="rbc-s rbc-s2 msd-reveal"><span class="rbc-sk">what</span><span class="rbc-si">${I.tag}</span><b>Reader</b></div>
        <div class="rbc-s rbc-s3 msd-reveal"><span class="rbc-sk">where</span><span class="rbc-si">${I.pin}</span><b>mg-contoso</b></div>
      </div>
      <div class="rbc-sum msd-pill accent msd-pop">Ben in rg-app: Reader + Contributor</div>
      <div class="rbc-bad msd-pill bad msd-pop">${I.x}<span>roleAssignments/write · denied</span></div>
      <div class="rbc-good msd-pill ok msd-pop">${I.check}<span>group · smallest role · smallest scope</span></div>
    </div>
    <div class="rbc-flow"></div>
  </div>`,
  css: `
  @S .rbc{ position:relative; height:100%; display:grid; gap:22px; grid-template-columns:1.25fr 1fr; grid-template-areas:"tree card"; }
  @S .rbc-tree{ grid-area:tree; display:flex; flex-direction:column; justify-content:space-between; gap:14px; }
  @S .rbc-lvl{ display:flex; align-items:center; gap:14px; padding:14px 18px; transition:border-color .3s, box-shadow .3s; min-width:0; }
  @S .rbc-l1{ margin-left:34px; } @S .rbc-l2{ margin-left:68px; } @S .rbc-l3{ margin-left:102px; }
  @S .rbc-lvl.rbc-hot{ border-color:var(--x-a1); box-shadow:0 0 0 1px var(--x-a1), 0 0 36px rgb(58 160 255 / .25); }
  @S .rbc-ic{ width:50px; height:50px; border-radius:14px; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); flex-shrink:0; }
  @S .rbc-ic svg{ width:28px; height:28px; }
  @S .rbc-n{ min-width:0; flex:1; } @S .rbc-n b{ display:block; color:#fff; font-size:24px; } @S .rbc-n small{ display:block; color:var(--x-dim); font-size:18px; font-family:var(--x-mono); }
  @S .rbc-tags{ display:flex; flex-direction:column; gap:6px; align-items:flex-end; }
  @S .rbc-t{ font-style:normal; font-family:var(--x-mono); font-size:19px; font-weight:700; padding:3px 12px; border-radius:100px; border:1.5px dashed var(--x-dim); color:var(--x-dim); white-space:nowrap; }
  @S .rbc-t.rbc-direct{ border-style:solid; border-color:var(--x-a1); color:var(--x-a1); background:rgb(58 160 255 / .14); }
  @S .rbc-tc.rbc-direct{ border-color:var(--x-ok); color:var(--x-ok); background:rgb(63 185 80 / .14); }
  @S .rbc-card{ grid-area:card; padding:22px; display:flex; flex-direction:column; gap:16px; align-content:start; }
  @S .rbc-slots{ display:flex; flex-direction:column; gap:12px; }
  @S .rbc-s{ display:flex; align-items:center; gap:14px; padding:12px 16px; border-radius:16px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); }
  @S .rbc-sk{ width:78px; color:var(--x-dim); font-family:var(--x-mono); font-size:19px; font-weight:700; text-transform:uppercase; }
  @S .rbc-si{ color:var(--x-a1); display:grid; } @S .rbc-si svg{ width:28px; height:28px; }
  @S .rbc-s b{ color:#fff; font-size:25px; }
  @S .rbc-sum, @S .rbc-bad, @S .rbc-good{ align-self:flex-start; font-size:20px; text-align:left; }
  @S .rbc-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .rbc{ grid-template-columns:1fr; grid-template-rows:auto auto; grid-template-areas:"tree" "card"; align-content:start; }
  @P .rbc-tree{ gap:12px; } @P .rbc-l1{ margin-left:28px; } @P .rbc-l2{ margin-left:56px; } @P .rbc-l3{ margin-left:84px; }
  @P .rbc-lvl{ padding:12px 16px; }
  `,
  stages: [
    {
      title: 'Who, what, where',
      key: 'Who, what, where',
      desc: 'A role assignment joins three things: a security principal, a role definition and a scope.',
      status: 'role assignment · principal + role + scope',
      say: "Every Azure role assignment is three things. Who gets access, which is a user, group, service principal or managed identity. What they can do, which is the role. And where it applies, which is the scope. Here, Ben gets Reader at the mg-contoso management group.",
      run: (m) => {
        m.show('.rbc-s1, .rbc-s2, .rbc-s3', 450);
      },
    },
    {
      title: 'Assigned high up',
      key: 'high up',
      desc: 'Ben gets Reader at the management group. That is the assignment, and the scope is the top of the tree.',
      status: 'Reader · scope mg-contoso',
      say: "Contoso assigns Reader on the management group. That's the highest scope, so it covers everything underneath.",
      run: (m) => {
        m.cls('.rbc-l0', 'rbc-hot');
        m.show('.rbc-l0 .rbc-tr', 0, true);
        m.cls('.rbc-l0 .rbc-tr', 'rbc-direct');
        m.sfx.lock();
        m.punch('.rbc-s3', 2);
      },
    },
    {
      title: 'It inherits downward',
      key: 'inherits',
      desc: 'Subscription, resource group and VM all pick up Reader. Assignments only flow down, never up.',
      status: 'inheritance · mg → sub → rg → resource',
      say: "Role assignments inherit downward. The subscription, the resource group and the VM all give Ben Reader without a single extra assignment.",
      run: (m) => {
        m.cls('.rbc-l0', 'rbc-hot', false);
        m.particles('.rbc-flow', { from: '.rbc-l0', to: '.rbc-l3', count: 6, duration: 1100 });
        m.after(300, () => m.show('.rbc-l1 .rbc-tr, .rbc-l2 .rbc-tr, .rbc-l3 .rbc-tr', 380));
      },
    },
    {
      title: 'Contributor on one group',
      key: 'Contributor',
      desc: 'Ben’s team owns rg-app, so he also gets Contributor there. It covers the resource group and the VM.',
      status: 'Contributor · scope rg-app',
      say: "Ben also builds things in rg-app, so he gets Contributor on that resource group. It applies to the group and the VM inside it, but not to the rest of the subscription.",
      run: (m) => {
        m.text('.rbc-s2 b', 'Contributor');
        m.text('.rbc-s3 b', 'rg-app');
        m.punch('.rbc-s2', 2);
        m.cls('.rbc-l2', 'rbc-hot');
        m.show('.rbc-l2 .rbc-tc', 0, true);
        m.cls('.rbc-l2 .rbc-tc', 'rbc-direct');
        m.after(450, () => { m.show('.rbc-l3 .rbc-tc', 0); m.sfx.lock(); });
      },
    },
    {
      title: 'Permissions add up',
      key: 'add up',
      desc: 'In rg-app Ben has Reader and Contributor together. Everywhere else, he only has Reader.',
      status: 'effective access · rg-app = Reader + Contributor',
      say: "Permissions add up. Inside rg-app, Ben has Reader and Contributor together. Everywhere else he's still just a reader.",
      run: (m) => {
        m.show('.rbc-sum', 0);
        m.punch('.rbc-l2', 2);
      },
    },
    {
      title: 'Still no access to hand out',
      key: 'no access',
      desc: 'Contributor excludes Microsoft.Authorization writes. To grant access he needs Owner, User Access Administrator or RBAC Administrator.',
      status: 'Microsoft.Authorization/roleAssignments/write · 403',
      say: "Now Ben tries to give a colleague access. It's denied. Contributor can build and change resources, but it can't create role assignments. That takes Owner, User Access Administrator or Role Based Access Control Administrator.",
      run: (m) => {
        m.cls('.rbc-l2', 'rbc-hot', false);
        m.show('.rbc-bad', 0, true);
        m.sfx.error();
        m.shake('.rbc-bad');
      },
    },
    {
      title: 'Smallest role, smallest scope',
      key: 'Smallest',
      desc: 'Assign job-function roles to a group at the lowest scope that works, so access follows the team and not one person.',
      status: 'least privilege · group assignment',
      say: "The habit to build is least privilege. Pick the smallest role that does the job, at the smallest scope, and give it to a group instead of one person. When people move teams, you change the group, not a pile of assignments.",
      run: (m) => {
        m.hide('.rbc-bad');
        m.text('.rbc-s1 b', 'grp-app-ops');
        m.punch('.rbc-s1', 2);
        m.after(300, () => { m.show('.rbc-good', 0); m.sfx.resolve(); });
      },
    },
  ],
  end: {
    title: 'Principal + role + scope, inherited down',
    sub: 'Pick the smallest role at the smallest scope, and assign it to a group.',
  },
};

export default spec;
