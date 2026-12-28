import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-pick-sql-tier', lesson: 'choose-database-service-and-compute-tier',
  main: 'Busy, huge or sleepy: <em>pick the tier.</em>', sub: 'General Purpose, Business Critical, Hyperscale and serverless.',
  summary: 'Three databases need different tiers. An HR app fits General Purpose, a payment system needs Business Critical for low latency and a readable replica, and a 60 TB archive needs Hyperscale. Serverless pauses a sleepy test database.',
  nodes: { hr: 'users|HR app|normal use|0,0', gp: 'db|General Purpose|the sensible start|1,0', test: 'code|Test database|used in office hours|2,0', pay: 'coin|Payments|every millisecond counts|0,1', bc: 'bolt|Business Critical|fast local storage|1,1', rep: 'layers|Readable copy|reports go here|2,1', big: 'disk|Order history|60 TB, growing|0,2', hs: 'scale|Hyperscale|up to 128 TB|1,2', sl: 'clock|Serverless|pauses when idle|2,2' },
  steps: [
    { title: 'Three databases, one question', key: 'one question', desc: 'What is the problem: cost, speed or size?', status: 'service tier first', say: "Three databases need a home. The HR app is ordinary, payments must be quick, and the order history is enormous. The tier depends on which problem you have.", on: 'hr pay big' },
    { title: 'Start with General Purpose', key: 'General Purpose', desc: 'It fits most business apps at a fair price.', status: 'HR app → General Purpose', say: "The HR app has no special need, so give it General Purpose. That's the right answer for most workloads, and you shouldn't pay for more without a reason.", on: 'gp', ok: 'gp', send: ['hr>gp good fit!ok'] },
    { title: 'Every millisecond: Critical', key: 'Critical', desc: 'Business Critical keeps data on fast local storage.', status: 'low IO latency', say: "Payments can't wait. Business Critical keeps the data on fast local disks next to the engine, so reads and writes come back much sooner.", on: 'bc', ok: 'bc', send: ['pay>bc 1-2 ms!ok'] },
    { title: 'And a copy for reports', key: 'copy', desc: 'Read scale-out uses a replica that is already included.', status: 'read scale-out included', say: "You also get a readable copy with it. Send the heavy reports there, and they stop slowing down the people who are trying to pay.", on: 'rep', hot: 'rep', send: ['bc>rep same data', 'pay>bc still fast!ok'] },
    { title: 'Too big for the others', key: 'Too big', desc: 'Hyperscale grows to 128 TB, with quick backups and restores.', status: 'order history → Hyperscale', say: "Sixty terabytes won't suit the others. Hyperscale grows up to a hundred and twenty eight terabytes, and backups and restores stay quick because they use snapshots.", on: 'hs', ok: 'hs', send: ['big>hs 60 TB!ok'] },
    { title: 'Now choose how it runs', key: 'how it runs', desc: 'Provisioned for steady use, serverless for on-and-off use.', status: 'compute: provisioned or serverless', say: "Then pick the compute. Steady use suits provisioned. A test database that sleeps all night suits serverless, which scales by itself and can pause when it's idle.", on: 'test sl', ok: 'sl', send: ['test>sl idle at night!ok'], tag: { sl: 'paused!ok' } },
  ],
  end: ['Tier for the problem, compute for the pattern', 'General Purpose by default, Business Critical for latency, Hyperscale for size, serverless for on and off.'],
});
