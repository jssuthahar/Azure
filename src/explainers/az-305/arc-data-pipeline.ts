import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-data-pipeline', lesson: 'design-data-integration',
  main: 'Move it raw, <em>then make it useful.</em>', sub: 'Data Factory, integration runtimes, Fabric and the lake.',
  summary: 'Data Factory needs a self-hosted integration runtime to read an on-premises SQL Server. It copies data unchanged into a raw folder in a data lake, transforms it into a clean layer, and passes it to analysts. A new estate should also consider Data Factory in Microsoft Fabric.',
  nodes: { sql: 'server|Office SQL Server|behind a firewall|0,0', ir: 'plug|Self-hosted runtime|inside the office|0,1', saas: 'cloud|Online shop API|public|0,2', adf: 'gear|Data Factory|copies and schedules|1,1', raw: 'disk|Raw data|exactly as it came|1,2', cl: 'layers|Clean data|checked and joined|2,2', an: 'users|Analysts|trust the numbers|2,1', fab: 'sparkle|Fabric|for a new estate|1,0' },
  steps: [
    { title: 'Data in two places', key: 'two places', desc: 'Sales sit in the office and online. Reports need both.', status: 'on-premises + SaaS', say: "Half the sales data is in an office database, and the other half is in an online shop. The analysts want one picture by eight every morning.", on: 'sql saas an', warn: 'an' },
    { title: 'Data Factory runs the show', key: 'Data Factory', desc: 'It connects to sources, copies data and runs steps in order.', status: 'pipeline · every night', say: "Azure Data Factory is the coordinator. A pipeline copies data from many kinds of sources and runs each step in the right order, every night.", on: 'adf', hot: 'adf', send: ['saas>adf online sales!ok'] },
    { title: 'But the office is locked', key: 'locked', desc: 'The cloud cannot reach a private network by itself.', status: 'no way in', say: "The online shop is easy. The office database isn't, because it sits behind a firewall and Data Factory can't see it.", down: 'sql', send: ['adf>sql hello?!bad'], tag: { sql: 'unreachable!bad' } },
    { title: 'A helper on the inside', key: 'on the inside', desc: 'The self-hosted integration runtime connects outward and carries the data.', status: 'self-hosted integration runtime', say: "So install a self-hosted integration runtime on a machine inside the office. It reads the database locally and sends the data out. No inbound port is opened.", on: 'ir', ok: 'ir sql', send: ['sql>ir rows', 'ir>adf calls out!ok'] },
    { title: 'Keep the raw copy', key: 'raw copy', desc: 'Load first, transform later. You can always start again.', status: 'ELT · raw → clean', say: "First, save everything to the lake just as it arrived. Then clean and join it. If there's a mistake in the cleaning, you still have the raw data and can run it again.", on: 'raw cl', hot: 'raw', send: ['adf>raw untouched', 'raw>cl clean, join!ok'] },
    { title: 'Eight o\'clock, on time', key: 'on time', desc: 'For a new analytics estate, weigh Data Factory in Microsoft Fabric.', status: 'new estate? look at Fabric', say: "At eight, the analysts open numbers they can trust. If you're starting from nothing, look at Data Factory in Microsoft Fabric as well. That's where Microsoft points new users.", on: 'fab', ok: 'an cl', send: ['cl>an 8:00!ok'] },
  ],
  end: ['Raw first, clean second', 'Data Factory runs the pipeline, a self-hosted runtime reaches private networks, the lake keeps the original.'],
});
