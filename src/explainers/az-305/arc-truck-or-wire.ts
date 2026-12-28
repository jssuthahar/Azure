import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-truck-or-wire', lesson: 'migrate-unstructured-data',
  main: 'Is a truck faster <em>than your internet?</em>', sub: 'AzCopy, Storage Mover, Data Box and Azure File Sync.',
  summary: 'Divide the data by the usable bandwidth. 2 TB fits an online copy with AzCopy or Storage Mover. 80 TB over a 100 Mbps line would take about 74 days, so Azure Data Box is shipped. Azure File Sync keeps a local cache for people who still need fast access in the office.',
  nodes: { fs: 'server|Office file server|80 TB|0,1', net: 'wifi|Internet line|100 Mbps|1,1', az: 'cloud|Azure Storage|the new home|2,1', azc: 'code|AzCopy|you run it|1,0', mov: 'gear|Storage Mover|managed passes|2,0', sm: 'file|Small share|2 TB|0,0', box: 'disk|Data Box|shipped by truck|1,2', sync: 'layers|Azure File Sync|local cache|0,2', u: 'users|Office staff|want fast files|2,2' },
  steps: [
    { title: 'Do the sum first', key: 'the sum', desc: 'Data size divided by usable bandwidth gives the days.', status: 'size ÷ bandwidth = time', say: "Before you choose a tool, do one sum. Divide the size of the data by the speed of your line. The answer picks the tool for you.", on: 'fs net az', send: ['fs>net 80 TB', 'net>az how long?!warn'] },
    { title: '2 TB: send it', key: 'send it', desc: 'About two days on this line. An online copy is fine.', status: '2 TB ÷ 100 Mbps ≈ 2 days', say: "The small share is two terabytes. On this line it takes about two days, so send it over the network. AzCopy is a quick command that you run yourself.", on: 'sm azc', ok: 'sm', send: ['sm>azc azcopy copy', 'azc>az 2 days!ok'] },
    { title: 'Want it managed?', key: 'managed', desc: 'Storage Mover runs repeated passes and copies only what changed.', status: 'Azure Storage Mover', say: "If people keep changing files, use Azure Storage Mover. It copies everything once, then goes back for what changed, so the last pass is short.", on: 'mov', ok: 'mov', send: ['sm>az first pass', 'mov>az only changes!ok'] },
    { title: '80 TB: seventy four days', key: 'seventy four days', desc: 'Even with the whole line, that is far too long.', status: '80 TB ÷ 100 Mbps ≈ 74 days', say: "Now the big one. Eighty terabytes on the same line takes about seventy four days, and nobody else could use the internet. That doesn't fit any plan.", down: 'net', send: ['fs>net 74 days!bad'], tag: { net: 'far too slow!bad' } },
    { title: 'So send a box', key: 'a box', desc: 'Data Box arrives, you fill it, and it travels back to Azure.', status: 'Azure Data Box', say: "So Microsoft ships you a box. You plug in the Data Box, fill it, and send it back, and the data is loaded in the datacenter. A truck beats the wire.", on: 'box', ok: 'box az', send: ['fs>box fill it', 'box>az by truck!ok'] },
    { title: 'Still want local speed?', key: 'local speed', desc: 'Azure File Sync keeps often-used files on a local Windows server.', status: 'Azure Files + local cache', say: "Staff still want files to open quickly. With Azure File Sync, everything is stored in Azure Files, and the office server keeps the files that people use most.", on: 'sync u', ok: 'sync', send: ['az>sync all files', 'sync>u from nearby!ok'] },
  ],
  end: ['Size divided by bandwidth', 'It fits: AzCopy or Storage Mover. It doesn\'t: Data Box. Local speed: Azure File Sync.'],
});
