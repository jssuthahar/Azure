import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-scale-the-db', lesson: 'design-database-scalability',
  main: 'Slow database? <em>Find out why first.</em>', sub: 'Scale up, pools, read replicas, Hyperscale and sharding.',
  summary: 'A database is slow. Adding vCores is the simplest fix. Many small databases with different peaks share an elastic pool, heavy reads move to a replica, and size points to Hyperscale. Sharding splits writes across databases and is the last choice.',
  nodes: { app: 'app|Shop app|reads and writes|0,1', db: 'db|Main database|too busy|1,1', rep: 'layers|Read replica|reports and lists|2,1', ten: 'users|50 small customers|peaks at odd times|0,0', pool: 'scale|Elastic pool|shared power|1,0', hs: 'disk|Hyperscale|for sheer size|2,0', s1: 'db|Shard A to M|half the writes|1,2', s2: 'db|Shard N to Z|half the writes|2,2' },
  steps: [
    { title: 'First, just scale up', key: 'scale up', desc: 'More vCores, no code change.', status: '4 → 16 vCores', say: "The shop's database is struggling. Start with the simple thing: give it more vCores. There's no code to change, and often that's the end of the story.", on: 'app db', warn: 'db', send: ['app>db reads + writes!warn'], tag: { db: 'more vCores!ok' } },
    { title: 'Many small ones: a pool', key: 'a pool', desc: 'Databases that peak at different times can share resources.', status: 'elastic pool', say: "Now a different case: fifty small databases, one for each customer, busy at different hours. Put them in an elastic pool and they share the power instead of each buying its own.", on: 'ten pool', ok: 'pool', dim: 'app db', send: ['ten>pool take turns!ok'] },
    { title: 'Too many reads: a replica', key: 'reads', desc: 'Send read-only work to a copy with ApplicationIntent=ReadOnly.', status: 'read scale-out', say: "Look closer at the shop. Nine requests in ten only read. Send those to a read replica, and the main database can concentrate on taking orders.", on: 'rep', ok: 'rep db', note: { db: 'orders only' }, send: ['app>db orders', 'db>rep keeps in step', 'app>rep reads!ok'] },
    { title: 'Too big: Hyperscale', key: 'Too big', desc: 'Storage grows on its own, with extra named replicas for reads.', status: 'up to 128 TB', say: "If the trouble is size, not speed, look at Hyperscale. The storage grows with your data, and you can add named replicas for more reading.", on: 'hs', hot: 'hs', send: ['db>hs 40 TB'] },
    { title: 'Too many writes: shard', key: 'shard', desc: 'Split rows across databases by a key.', status: 'shard key: customer', say: "Only when writes are too much for the biggest single database do you shard. You split the customers over several databases, and each takes a part of the writes.", on: 's1 s2', off: 'hs', send: ['app>s1 Asha', 'app>s2 Omar'] },
    { title: 'Sharding has a price', key: 'price', desc: 'Queries across shards, moving customers and schema changes all get harder.', status: 'last resort', say: "The price is complexity. A report across all customers now has to ask every shard. So keep sharding for last, after you've tried everything simpler.", warn: 's1 s2', tag: { s1: 'harder reports!warn', s2: 'harder changes!warn' } },
  ],
  end: ['Fix the real bottleneck', 'Scale up, pool, replicate reads, Hyperscale for size. Shard only when writes leave no choice.'],
});
