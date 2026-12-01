import type { ExplainerSpec } from '../../lib/explainer/types';
import { I } from '../../lib/explainer/icons';

const slot = (cls: string, title: string, host: string, ver: string, env: string) => `
  <div class="slt-slot ${cls} msd-card">
    <div class="slt-h"><span class="slt-ic">${I.app}</span><span><b>${title}</b><small class="msd-mono">${host}</small></span></div>
    <div class="slt-ver msd-pill"><span class="slt-v">${ver}</span><span class="slt-live">live</span></div>
    <div class="slt-set"><span class="msd-mono">ENVIRONMENT=${env}</span><i class="slt-pin">${I.lock}</i></div>
    <div class="slt-set slt-set2"><span class="msd-mono">${title === 'production' ? 'DB=sql-prod' : 'DB=sql-test'}</span><i class="slt-pin">${I.lock}</i></div>
    <div class="slt-warm msd-pill msd-pop"><span>warming up…</span></div>
  </div>`;

const spec: ExplainerSpec = {
  id: 'app-service-slot-swap',
  lesson: 'app-service-deployment-slots',
  title: {
    main: 'Deploy to staging. <em>Swap, don’t overwrite.</em>',
    sub: 'Deployment slots, slot-sticky settings, warm-up, swap and swapping back.',
  },
  summary: 'An animation of Contoso Shop using App Service deployment slots. A staging slot is created beside production on a Standard plan. Version 2 is deployed to staging while users stay on version 1. The ENVIRONMENT and database settings are marked as deployment slot settings so they stay with their slot. On swap, staging instances restart and warm up, then routing switches so version 2 is in production while the sticky settings stay put. When a bug appears, swapping again puts version 1 back without a redeploy.',
  html: `
  <div class="slt">
    <div class="slt-plan msd-chip">App Service plan · Standard S1 · both slots share these instances</div>
    <div class="slt-users msd-node"><span class="ic">${I.users}</span><span><b>Shoppers</b><small class="slt-ut msd-mono">→ production</small></span></div>
    ${slot('slt-prod', 'production', 'app-contoso-shop01.azurewebsites.net', 'v1', 'Production')}
    ${slot('slt-stg msd-reveal', 'staging', 'app-contoso-shop01-staging', 'v1', 'Staging')}
    <div class="slt-swap msd-pill accent msd-pop">${I.arrow}<span>swap</span></div>
    <div class="slt-flow"></div>
  </div>`,
  css: `
  @S .slt{ position:relative; height:100%; display:grid; gap:18px; grid-template-columns:0.7fr 1fr 1fr; grid-template-rows:auto 1fr auto; grid-template-areas:"plan plan plan" "users prod stg" ". swap ."; }
  @S .slt-plan{ grid-area:plan; justify-self:start; font-size:19px; }
  @S .slt-users{ grid-area:users; align-self:center; flex-direction:column; text-align:center; padding:18px 12px; }
  @S .slt-users b{ display:block; color:#fff; font-size:23px; } @S .slt-users small{ display:block; color:var(--x-dim); font-size:17px; margin-top:4px; }
  @S .slt-prod{ grid-area:prod; } @S .slt-stg{ grid-area:stg; }
  @S .slt-swap{ grid-area:swap; justify-self:center; font-size:21px; } @S .slt-swap svg{ width:28px; height:28px; }
  @S .slt-slot{ padding:18px; display:flex; flex-direction:column; gap:12px; min-width:0; transition:border-color .3s, box-shadow .3s; align-self:stretch; }
  @S .slt-slot.slt-on{ border-color:var(--x-ok); box-shadow:0 0 0 1px var(--x-ok), 0 0 36px rgb(63 185 80 / .2); }
  @S .slt-slot.slt-bad{ border-color:var(--x-bad); box-shadow:0 0 0 1px var(--x-bad); }
  @S .slt-h{ display:flex; gap:12px; align-items:center; }
  @S .slt-ic{ width:48px; height:48px; border-radius:14px; display:grid; place-items:center; background:rgb(58 160 255 / .12); color:var(--x-a1); flex-shrink:0; } @S .slt-ic svg{ width:28px; height:28px; }
  @S .slt-h b{ display:block; color:#fff; font-size:26px; } @S .slt-h small{ display:block; color:var(--x-dim); font-size:14px; word-break:break-all; }
  @S .slt-ver{ align-self:flex-start; font-size:26px; font-weight:800; } @S .slt-live{ display:none; font-size:16px; color:var(--x-ok); } 
  @S .slt-slot.slt-on .slt-live{ display:inline; }
  @S .slt-set{ display:flex; align-items:center; gap:10px; padding:8px 12px; border-radius:12px; border:1.5px solid var(--x-line); background:rgb(14 20 32 / .9); font-size:18px; color:var(--x-text); }
  @S .slt-pin{ margin-left:auto; display:none; color:var(--x-warn); } @S .slt-pin svg{ width:22px; height:22px; }
  @S .slt-slot.slt-sticky .slt-pin{ display:grid; } @S .slt-slot.slt-sticky .slt-set{ border-color:rgb(240 166 74 / .6); }
  @S .slt-warm{ align-self:flex-start; font-size:18px; border-color:var(--x-warn); color:var(--x-warn); }
  @S .slt-flow{ position:absolute; inset:0; pointer-events:none; z-index:6; }
  @P .slt{ grid-template-columns:1fr 1fr; grid-template-rows:auto auto 1fr auto; grid-template-areas:"plan plan" "users users" "prod stg" "swap swap"; gap:16px; }
  @P .slt-users{ flex-direction:row; text-align:left; justify-self:start; }
  @P .slt-h small{ font-size:13px; }
  `,
  stages: [
    {
      title: 'Add a staging slot',
      key: 'staging slot',
      desc: 'Slots need a Standard plan or higher. Each slot is a real app with its own hostname, running on the same plan.',
      status: 'Deployment slots › + Add slot · staging',
      say: "Contoso Shop runs on a Standard plan, which allows slots. The admin adds a slot called staging next to production. It's a real app with its own hostname, running on the same plan's instances, and it can clone settings from production.",
      run: (m) => {
        m.cls('.slt-prod', 'slt-on');
        m.show('.slt-users', 0, true);
        m.show('.slt-stg', 0);
        m.sfx.pop();
      },
    },
    {
      title: 'Deploy v2 to staging only',
      key: 'v2',
      desc: 'The new build goes to staging. Shoppers keep using v1 in production, so nothing changes for them.',
      status: 'az webapp deploy --slot staging · v2',
      say: "The new build, version two, goes to staging. Shoppers are still on production, still on version one, so nobody notices. The team can test version two on the staging hostname first.",
      run: (m) => {
        m.text('.slt-stg .slt-v', 'v2');
        m.punch('.slt-stg .slt-ver', 2);
        m.particles('.slt-flow', { from: '.slt-users', to: '.slt-prod', count: 4, duration: 800 });
        m.sfx.blip(3);
      },
    },
    {
      title: 'Pin the settings that belong to a slot',
      key: 'Pin',
      desc: 'Tick Deployment slot setting on values that describe the environment, like the database and ENVIRONMENT, so they don’t travel with the code.',
      status: 'Deployment slot setting · sticky',
      say: "Some settings describe the environment, not the code: which database to use, whether this is production. Tick deployment slot setting on those, and they stay with the slot instead of moving when you swap.",
      run: (m) => {
        m.cls('.slt-prod', 'slt-sticky');
        m.after(400, () => m.cls('.slt-stg', 'slt-sticky'));
        m.sfx.lock();
      },
    },
    {
      title: 'Swap warms up first',
      key: 'warms up',
      desc: 'App Service applies the target’s sticky settings to staging, restarts it and waits for every instance to warm up.',
      status: 'swap · apply settings · restart · warm-up',
      say: "Start the swap. App Service applies production's sticky settings to the staging instances, restarts them, and waits for every instance to respond. It calls the site root, or the paths you list in application initialization. If any instance fails, the swap stops and production is untouched.",
      run: (m) => {
        m.show('.slt-swap', 0, true);
        m.show('.slt-stg .slt-warm', 0, true);
        m.cls('.slt-stg', 'msd-scan');
        m.particles('.slt-flow', { from: '.slt-prod', to: '.slt-stg', count: 5, duration: 900, color: '#f0a64a' });
      },
    },
    {
      title: 'Routing switches, no downtime',
      key: 'no downtime',
      desc: 'The warm instances now serve production. Version 2 is live, and the sticky settings stayed where they were.',
      status: 'swap complete · production = v2',
      say: "Warm-up passes, so Azure switches the routing. The warm version two instances now serve production, with no cold start and no downtime. The database and environment settings didn't move, because they're pinned to their slots.",
      run: (m) => {
        m.hide('.slt-stg .slt-warm');
        m.cls('.slt-stg', 'msd-scan', false);
        m.text('.slt-prod .slt-v', 'v2');
        m.text('.slt-stg .slt-v', 'v1');
        m.punch('.slt-prod .slt-ver', 3);
        m.text('.slt-ut', '→ production v2');
        m.sfx.resolve();
      },
    },
    {
      title: 'A bug shows up',
      key: 'bug',
      desc: 'Version 2 has a checkout problem in production. The old version is still sitting warm in staging.',
      status: 'checkout errors · v1 still warm in staging',
      say: "An hour later, checkout errors appear. Version two has a bug. The good news is that version one didn't go anywhere. It's sitting in staging, still warm.",
      run: (m) => {
        m.cls('.slt-prod', 'slt-bad');
        m.shake('.slt-prod');
        m.sfx.error();
      },
    },
    {
      title: 'Swap back to roll back',
      key: 'Swap back',
      desc: 'Swap again and v1 returns to production in moments. No rebuild and no redeploy.',
      status: 'swap staging ⇄ production · rolled back',
      say: "So swap again. Version one goes back to production in moments, with no rebuild and no redeploy. That's the other half of the value: a fast, boring rollback.",
      run: (m) => {
        m.cls('.slt-prod', 'slt-bad', false);
        m.particles('.slt-flow', { from: '.slt-stg', to: '.slt-prod', count: 5, duration: 800, color: '#3fb950' });
        m.after(700, () => {
          m.text('.slt-prod .slt-v', 'v1');
          m.text('.slt-stg .slt-v', 'v2');
          m.text('.slt-ut', '→ production v1');
          m.punch('.slt-prod .slt-ver', 3);
          m.sfx.resolve();
        });
      },
    },
  ],
  end: {
    title: 'Warm it up, swap it, swap it back',
    sub: 'Slots give no-downtime releases and quick rollback. Mark environment values as deployment slot settings.',
  },
};

export default spec;
