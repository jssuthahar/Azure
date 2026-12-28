import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-listener-failover', lesson: 'design-relational-data-high-availability',
  main: 'The region moved. <em>The app didn\'t notice.</em>', sub: 'Zone redundancy, failover groups and geo-replication.',
  summary: 'A zone-redundant database survives the loss of a datacenter with no committed data lost. For a region, a failover group replicates asynchronously and keeps one listener name, so the app does not change. Active geo-replication gives up to four readable copies.',
  nodes: { app: 'app|Booking app|one connection string|0,1', lis: 'tag|Listener name|always the same|1,1', z1: 'db|Primary|zone 1|1,0', z2: 'db|Replica|zone 2|2,0', sec: 'globe|Secondary|other region|2,1', geo: 'layers|Geo-replication|up to 4 readable|1,2', pg: 'db|PostgreSQL, MySQL|standby in a zone|2,2' },
  frames: ['East US|1,0,2,0'],
  steps: [
    { title: 'A database with a twin', key: 'twin', desc: 'Zone redundancy keeps a synchronous replica in another zone.', status: 'zone redundant', say: "The booking app uses one Azure SQL database. Turn on zone redundancy, and a twin lives in another datacenter. Every commit is saved in both before it counts.", on: 'app z1 z2', send: ['app>z1 book', 'z1>z2 same moment!ok'] },
    { title: 'Zone lost, nothing lost', key: 'nothing lost', desc: 'The replica takes over. Committed data is safe.', status: 'zone failure · RPO 0', say: "Zone one loses power. The twin takes over in moments, and no committed booking is lost. The app only needs to retry its connection.", down: 'z1', ok: 'z2', send: ['app>z2 retry!ok'] },
    { title: 'What if the region goes?', key: 'region', desc: 'Both twins live in the same region.', status: 'region failure', say: "But both twins are in East US. If the whole region is lost, they go together. Now you need a copy much further away.", down: 'z1 z2', warn: 'app', tag: { app: 'no database!bad' } },
    { title: 'A failover group', key: 'failover group', desc: 'It copies to another region, slightly behind, under one listener name.', status: 'failover group · asynchronous', say: "A failover group keeps a copy in another region. The copy runs a few seconds behind. The clever part is the listener, one name that always points at the live side.", on: 'lis sec', hot: 'lis', send: ['app>lis connect', 'lis>z1 live here!ok', 'z1>sec seconds behind'] },
    { title: 'Flip it, keep the name', key: 'keep the name', desc: 'The app keeps its connection string. A few seconds of data may be lost.', status: 'same name, new region', say: "Now fail over. The listener points to the other region, and the app carries on with the same connection string. A few seconds of data may be missing, so say that out loud.", down: 'z1 z2', ok: 'sec', send: ['app>lis same name', 'lis>sec moved!ok'] },
    { title: 'Two close relatives', key: 'relatives', desc: 'Active geo-replication for more readable copies. Flexible servers have their own zone standby.', status: 'geo-replication · flexible server', say: "If you need several readable copies, active geo-replication allows up to four, but there's no shared name. PostgreSQL and MySQL flexible servers have a zone-redundant standby of their own.", on: 'geo pg', hot: 'geo pg' },
  ],
  end: ['Zone: no loss. Region: seconds.', 'Zone redundancy inside a region, a failover group across regions, one listener name for the app.'],
});
