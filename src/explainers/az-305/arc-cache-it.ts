import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-cache-it', lesson: 'design-caching-solution',
  main: 'Ask once, <em>answer a thousand times.</em>', sub: 'Azure Managed Redis, cache-aside, TTL and Front Door.',
  summary: 'A product page asks the database the same question for every visitor. With cache-aside, the app checks Azure Managed Redis first and only asks the database on a miss. A TTL limits stale data, and Front Door caches images at the edge near users.',
  nodes: { u: 'users|Visitors|same page, 1,000 times|0,1', app: 'app|Shop app|several instances|1,1', db: 'db|Database|doing it all again|2,1', red: 'bolt|Managed Redis|memory, very fast|2,0', ttl: 'clock|TTL|gone after 5 min|1,0', fd: 'globe|Front Door|edge near you|0,0', img: 'image|Images, scripts|rarely change|0,2', old: 'warn|Azure Cache for Redis|being retired|2,2' },
  steps: [
    { title: 'The same question, again', key: 'again', desc: 'Every visit makes the database do the same work.', status: '1,000 visits = 1,000 queries', say: "A thousand people open the same product page, and the database answers the same question a thousand times. It's tired, and the page is slow.", on: 'u app db', warn: 'db', send: ['u>app show product', 'app>db query!warn'] },
    { title: 'Look in the cache first', key: 'cache first', desc: 'On a miss, read the database and keep a copy.', status: 'cache-aside · miss', say: "Now the app looks in Azure Managed Redis first. The first time, nothing's there. That's a miss, so it asks the database and leaves a copy in the cache.", on: 'red', send: ['app>red have it?', 'red>app no!warn', 'app>db query', 'app>red keep this!ok'] },
    { title: 'The other 999', key: '999', desc: 'A hit comes from memory and never touches the database.', status: 'cache hit · about 1 ms', say: "The other nine hundred and ninety nine visitors get their answer from memory in about a millisecond. The database hardly notices them.", ok: 'red db', send: ['app>red have it?', 'red>app yes!ok'], tag: { db: 'resting!ok' } },
    { title: 'But the price changed', key: 'changed', desc: 'A time to live limits how old a cached answer can be.', status: 'TTL: 5 minutes', say: "Then the price changes, and the cache still has the old one. Give each entry a time to live, say five minutes, and delete it when you save a new price.", on: 'ttl', warn: 'red', send: ['ttl>red expire!warn', 'app>red new price!ok'] },
    { title: 'Files belong at the edge', key: 'the edge', desc: 'Front Door keeps static content close to people.', status: 'Front Door caching (CDN)', say: "Images and scripts don't need to travel across the world for every visit. Azure Front Door keeps copies at the edge, close to the visitor.", on: 'fd img', ok: 'fd', send: ['img>fd copy', 'fd>u from nearby!ok'] },
    { title: 'Mind the product name', key: 'product name', desc: 'Azure Cache for Redis is being retired. Design new work on Azure Managed Redis.', status: 'new design → Azure Managed Redis', say: "One exam note. The older service, Azure Cache for Redis, is being retired. For a new design, recommend Azure Managed Redis.", on: 'old', warn: 'old', ok: 'red', tag: { old: 'not for new work!warn', red: 'choose this!ok' } },
  ],
  end: ['Read often, changes rarely: cache it', 'Managed Redis for shared data, Front Door for files, a TTL so answers don\'t grow old.'],
});
