import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-where-files-go', lesson: 'choose-unstructured-data-store',
  main: 'Ask how it\'s opened, <em>then pick the store.</em>', sub: 'Blob, Data Lake, Files, NetApp Files and disks.',
  summary: 'The choice depends on how data is reached. Photos over HTTPS go to Blob Storage, analytics folders to Data Lake Storage, a mapped drive to Azure Files, a demanding enterprise share to Azure NetApp Files, and a VM\'s own drive to managed disks.',
  nodes: { web: 'image|Website photos|opened by a link|0,0', blob: 'globe|Blob Storage|objects over HTTPS|1,0', lake: 'layers|Data Lake Storage|real folders for Spark|2,0', off: 'users|Office team|S: drive|0,1', files: 'file|Azure Files|SMB and NFS shares|1,1', anf: 'bolt|NetApp Files|very fast shares|2,1', vm: 'server|One VM|needs a drive|0,2', disk: 'disk|Managed disk|attached to the VM|1,2', sap: 'building|SAP system|heavy file traffic|2,2' },
  steps: [
    { title: 'It\'s all just files?', key: 'just files', desc: 'The question that matters is how something reaches the data.', status: 'link · drive letter · disk', say: "Photos, a shared drive and a server disk. They're all files, so why so many storage services? Because each one is opened in a different way.", on: 'web off vm' },
    { title: 'Opened by a link', key: 'link', desc: 'Blob Storage serves objects over HTTPS at any scale.', status: 'HTTPS → Blob Storage', say: "Website photos are opened with a link. That's Blob Storage: objects over HTTPS, as many as you like, for apps and browsers.", on: 'blob', ok: 'blob', send: ['web>blob https://...!ok'] },
    { title: 'Folders for analytics', key: 'analytics', desc: 'Turn on the hierarchical namespace to get Data Lake Storage.', status: 'hierarchical namespace', say: "If Spark jobs work through that data folder by folder, turn on the hierarchical namespace. Now it's Data Lake Storage, with real folders and folder permissions.", on: 'lake', ok: 'lake', send: ['blob>lake + real folders!ok'] },
    { title: 'Opened as a drive', key: 'a drive', desc: 'Azure Files gives SMB and NFS shares that people can map.', status: 'S: drive → Azure Files', say: "The office team wants an S drive, exactly as before. That's Azure Files, a share that Windows, Linux and Mac can mount without a file server.", on: 'files', ok: 'files', send: ['off>files map S:!ok'] },
    { title: 'A share with muscles', key: 'muscles', desc: 'Azure NetApp Files suits SAP, HPC and other demanding file work.', status: 'very low latency shares', say: "SAP also uses a share, but it hammers it all day. For very low latency and heavy enterprise file work, step up to Azure NetApp Files.", on: 'anf sap', ok: 'anf', send: ['sap>anf heavy traffic!ok'] },
    { title: 'The server\'s own disk', key: 'own disk', desc: 'Managed disks are block storage for a VM.', status: 'block storage → managed disk', say: "And a VM that needs its own drive for a database gets a managed disk. It's attached to the machine, and other people don't browse it.", on: 'disk', ok: 'disk', send: ['vm>disk read, write!ok'] },
  ],
  end: ['Link, drive letter or disk', 'Link: Blob. Folders for analytics: Data Lake. Mapped drive: Files or NetApp Files. VM drive: managed disk.'],
});
