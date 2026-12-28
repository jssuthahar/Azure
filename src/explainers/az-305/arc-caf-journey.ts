import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-caf-journey', lesson: 'evaluate-migration-with-cloud-adoption-framework',
  main: 'Don\'t pack <em>before you have a plan.</em>', sub: 'Strategy, plan, ready, adopt, and the ways to move an app.',
  summary: 'A company wants to move 200 servers. The Cloud Adoption Framework orders the work: strategy, plan, ready and adopt, with govern, secure and manage alongside. Each app is retired, retained, replaced or migrated, and the moves happen in waves.',
  nodes: { str: 'file|Strategy|why are we moving?|0,0', plan: 'search|Plan|what do we have?|1,0', rdy: 'building|Ready|build the landing zone|2,0', ret: 'x|Retire|nobody uses it|0,1', keep: 'pin|Retain|not yet|1,1', rep: 'cloud|Replace|buy it as a service|2,1', reh: 'server|Rehost|move as it is|0,2', plat: 'gear|Replatform|small changes|1,2', arch: 'code|Rearchitect|bigger changes|2,2' },
  steps: [
    { title: 'Why are we moving?', key: 'Why', desc: 'Strategy names the reason and how you will measure it.', status: 'CAF · strategy', say: "Two hundred servers, and the boss says: move them all. Wait. First write down why. Is it cost, speed, or a datacenter contract that ends in June?", on: 'str', hot: 'str' },
    { title: 'What do we have?', key: 'What', desc: 'List every workload, its owner and what it depends on.', status: 'CAF · plan', say: "Then plan. List every application, who owns it and what it talks to. Most companies find something here that nobody knew was still running.", on: 'plan', hot: 'plan', send: ['str>plan reason'] },
    { title: 'Not everything moves', key: 'Not everything', desc: 'Retire, retain or replace before you migrate.', status: 'retire · retain · replace', say: "Now decide for each one. Thirty servers can simply be switched off. Some have to stay for now. The old mail server is better replaced with a service you rent.", on: 'ret keep rep', ok: 'ret rep', warn: 'keep', send: ['plan>ret 30 servers!ok', 'plan>keep for now!warn', 'plan>rep mail!ok'] },
    { title: 'Prepare the ground', key: 'Prepare', desc: 'A landing zone has network, identity and policy in place first.', status: 'CAF · ready · landing zone', say: "Before the first server arrives, get the ground ready. A landing zone already has the network, the identities and the policies, so that nothing lands in a mess.", on: 'rdy', ok: 'rdy', send: ['plan>rdy build first!ok'] },
    { title: 'How should each one move?', key: 'How', desc: 'Rehost for speed, replatform for easy wins, rearchitect for value.', status: 'rehost · replatform · rearchitect', say: "For the rest, choose how. Rehost moves it unchanged, which is fast. Replatform makes small improvements. Rearchitect changes the app, which takes longest and gives the most.", on: 'reh plat arch', hot: 'reh plat arch', dim: 'ret keep rep', send: ['rdy>arch slow, valuable!warn'] },
    { title: 'Go in waves', key: 'waves', desc: 'Begin with a small, low-risk group and learn from it.', status: 'CAF · adopt · wave 1', say: "Don't move everything in one weekend. Start with a small, harmless group, learn, then take the next. Governing, securing and managing carry on the whole time.", ok: 'reh plat', tag: { reh: 'wave 1!ok', plat: 'wave 2!ok', arch: 'later!warn' } },
  ],
  end: ['Why, what, ready, then move', 'Rationalize first, build the landing zone, and migrate in waves.'],
});
