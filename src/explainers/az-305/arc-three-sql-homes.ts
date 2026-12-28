import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-three-sql-homes', lesson: 'choose-relational-data-store',
  main: 'Three homes <em>for SQL Server.</em>', sub: 'SQL Database, Managed Instance or SQL on a VM.',
  summary: 'A new web app fits Azure SQL Database. An older ERP uses SQL Server Agent jobs and queries across databases, which SQL Database lacks, so Managed Instance fits. A vendor app that needs the operating system goes to SQL Server on a VM.',
  nodes: { web: 'app|New web app|one database|0,0', erp: 'building|Old ERP|Agent jobs, 3 databases|0,1', ven: 'gear|Vendor app|installs on the server|0,2', db: 'db|SQL Database|least to manage|1,0', mi: 'layers|Managed Instance|almost full SQL Server|1,1', vm: 'server|SQL on a VM|you run it all|1,2', az: 'cloud|Azure does|patches, backups|2,0', you: 'user|You do|OS, patches, backups|2,2' },
  steps: [
    { title: 'Three apps on SQL Server', key: 'Three apps', desc: 'They all say "SQL", but they need different things from it.', status: 'what does each app use?', say: "Three apps, all on SQL Server. It's tempting to send them all to the same place. First, look at what each one really uses.", on: 'web erp ven' },
    { title: 'New app: SQL Database', key: 'SQL Database', desc: 'One database, no instance, the least administration.', status: 'least administration', say: "The new web app needs one database and nothing special. Azure SQL Database is the best fit. Azure patches it and backs it up, and you look after your data.", on: 'db az', ok: 'db', send: ['web>db good fit!ok', 'az>db patches!ok'] },
    { title: 'The ERP breaks there', key: 'breaks', desc: 'No SQL Server Agent and no ordinary cross-database queries.', status: 'Agent jobs? not here', say: "Now try the old ERP in the same place. It relies on SQL Server Agent jobs and queries that jump between databases. SQL Database doesn't offer those, so it breaks.", down: 'erp', send: ['erp>db Agent job?!bad'], tag: { erp: 'fails!bad' } },
    { title: 'Managed Instance fits', key: 'Managed Instance', desc: 'Agent, cross-database queries and CLR, still managed by Azure.', status: 'nearly 100% compatible', say: "Managed Instance has those features, so the ERP moves with very little change, and Azure still does the patching and the backups. That's the usual answer for existing apps.", on: 'mi', ok: 'mi erp', send: ['erp>mi little change!ok', 'az>mi patches!ok'] },
    { title: 'Needs the server itself?', key: 'server itself', desc: 'Operating system access means a virtual machine.', status: 'OS access → VM', say: "The vendor app installs its own files on the server. No managed service lets you do that, so it needs SQL Server on a virtual machine.", on: 'vm', hot: 'vm', send: ['ven>vm needs the OS!ok'] },
    { title: 'But then it\'s your job', key: 'your job', desc: 'More control always means more work.', status: 'control ↔ work', say: "Remember what that costs. On a VM, the operating system, the patches and the backups are yours again. Choose it only when something really needs the server.", on: 'you', warn: 'you vm', send: ['you>vm patch, back up!warn'] },
  ],
  end: ['Go as managed as the app allows', 'New app: SQL Database. Existing app: Managed Instance. OS access: SQL on a VM.'],
});
