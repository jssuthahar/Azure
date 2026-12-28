import { find, wizard, wiz, done, proj, summary, resOf, form, note, tbl, sel, txt, ro, pane, type Tour, type Menu } from '../../../az-104/tour-kit';

/** Portal walkthroughs for the AZ-305 data area (design choices). Ids start arc-. Education only. */
const RG = 'rg-arc-data';
const SQLDB_MENU: Menu = ['Overview', 'Activity log', 'Tags', ['Settings', ['Compute + storage', 'Replicas', 'Connection strings']], ['Security', ['Data Discovery & Classification', 'Dynamic Data Masking', 'Transparent data encryption', 'Ledger']]];
const db = resOf({ title: 'shop (sql-contoso-shop/shop)', type: 'SQL database', i: 'sql', menu: SQLDB_MENU, crumbs: [RG], ess: [['Server name', 'sql-contoso-shop.database.windows.net'], ['Pricing tier', 'General Purpose: Gen5, 2 vCores'], ['Elastic pool', 'None']] });
const ST_MENU: Menu = ['Overview', 'Activity log', 'Access control (IAM)', ['Data storage', ['Containers', 'File shares']], ['Data management', ['Redundancy', 'Data protection', 'Lifecycle management']], ['Settings', ['Configuration']]];
const st = resOf({ title: 'stcontosodocs', type: 'Storage account', i: 'storage', menu: ST_MENU, crumbs: [RG], ess: [['Location', 'East US'], ['Performance', 'Standard'], ['Replication', 'Locally-redundant storage (LRS)']] });
const COS_MENU: Menu = ['Overview', 'Data Explorer', ['Settings', ['Default consistency', 'Replicate data globally', 'Backup & Restore']]];
const cos = resOf({ title: 'cosmos-contoso-cat', type: 'Azure Cosmos DB account', i: 'cosmos', menu: COS_MENU, crumbs: [RG], ess: [['API', 'NoSQL'], ['Read locations', 'East US'], ['Write locations', 'East US']] });
const CT_MENU: Menu = ['Overview', 'Access control (IAM)', ['Settings', ['Access policy', 'Properties']]];
const ct = resOf({ title: 'statements', type: 'Container', i: 'container', menu: CT_MENU, crumbs: [RG, 'stcontosodocs', 'Containers'] });

export const TOURS: Record<string, Tour> = {
  'arc-data-relational-choice': {
    title: 'Pick the deployment option on the Azure SQL create page',
    steps: [
      ...find('azure sql', 'Azure SQL', 'sql', 'Start where the decision starts. The **Azure SQL** page puts all three homes side by side.'),
      { sc: { s: 'res', title: 'Azure SQL', type: 'Azure SQL hub', i: 'sql', menu: ['Azure SQL hub'], active: 'Azure SQL hub', body: [tbl(['Option', 'Who patches the OS', 'Pick it when'], [['SQL databases', 'Microsoft', 'New cloud apps'], ['SQL managed instances', 'Microsoft', 'Instance features, low change'], ['SQL virtual machines', 'You', 'Operating system access']], 'Azure SQL', ['+ Create', 'Refresh'])] }, t: 'cmd:+ Create', say: 'Read the requirements against these three rows, then select **+ Create**.' },
      { sc: wiz('Select SQL deployment option', ['Azure SQL'], ['SQL databases', 'SQL managed instances', 'SQL virtual machines'], 1, [{ f: [sel('SQL managed instances', 'Single instance', 'SQL Server Agent, cross-database queries, CLR and native restore.')] }]), t: 'tab:SQL managed instances', say: 'Our finance app uses **SQL Server Agent** and **cross-database queries**, so SQL Database is out. Look at **managed instances**.' },
      ...wizard('Create Azure SQL Managed Instance', ['Azure SQL'], ['Basics', 'Networking', 'Review + create'], [
        { tab: 0, groups: [proj(RG), { h: 'Managed Instance details', f: [txt('Managed Instance name', 'sqlmi-contoso-fin'), sel('Region', 'East US'), ro('Compute + storage', 'General Purpose (Next-gen), 4 vCores, 256 GB')] }], say: 'Choose **Next-gen General Purpose** unless you need the very low latency of Business Critical.' },
        { tab: 1, groups: [{ h: 'Virtual network', f: [sel('Virtual network / subnet', 'vnet-contoso/snet-mi (delegated)', 'A dedicated subnet. This is part of the design, not an afterthought.')] }], say: 'A managed instance lives **inside your network**, so plan its own subnet.' },
        { tab: 2, groups: summary([['Deployment option', 'Managed instance'], ['Service tier', 'General Purpose'], ['Network', 'snet-mi']]), say: 'Review and create. First deployment takes a while.' },
      ]),
      done('sqlmi-contoso-fin', 'The app moves with few code changes, and Microsoft still patches the engine.', RG),
    ],
  },
  'arc-data-sql-tier': {
    title: 'Choose a service tier and compute tier in Compute + storage',
    steps: [
      { sc: db('Overview'), t: 'menu:Compute + storage', say: 'This shop database is idle at night. Open **Compute + storage**.' },
      { sc: db('Compute + storage', [form([{ f: [sel('Service tier', 'General Purpose|*Business Critical|Hyperscale', 'Business Critical keeps hot replicas on local SSD.')] }, { f: [ro('Compute tier', 'Provisioned only in Business Critical')] }], 'Apply')]), t: 'btn:Apply', say: 'Pick **Business Critical** and the **serverless** choice disappears. That rules it out for an idle shop.' },
      { sc: db('Compute + storage', [form([{ f: [sel('Service tier', 'General Purpose'), ['Compute tier', 'Provisioned|*Serverless', 'r', 'Billed per second of use, and it can pause.'], txt('Max vCores', '4'), txt('Min vCores', '0.5'), ['Enable auto-pause', '*Enabled', 'c'], txt('Auto-pause delay', '1 hour')] }], 'Apply')]), t: 'btn:Apply', say: '**General Purpose** plus **Serverless** fits: scale between a floor and a ceiling, and pause when nobody is shopping. Accept a short wake-up delay.' },
      { sc: db('Overview', [note('Updated. Pricing tier: General Purpose Serverless, Gen5, 4 vCores max.', 'ok')]), say: 'If the database ran all day, **provisioned** compute would cost less than serverless. Check the usage pattern first.', toast: '✅ **Database updated**' },
    ],
  },
  'arc-data-sql-scale': {
    title: 'Scale reads with Hyperscale replicas, and many databases with a pool',
    steps: [
      { sc: db('Overview'), t: 'menu:Compute + storage', say: 'Reports are slowing the checkout. Open **Compute + storage**.' },
      { sc: db('Compute + storage', [form([{ f: [sel('Service tier', 'Hyperscale', 'Up to 128 TB. Compute and storage scale separately.'), txt('High-availability secondary replicas', '1', '0 to 4. Reads with ApplicationIntent=ReadOnly go here.')] }], 'Apply')]), t: 'btn:Apply', say: 'Move to **Hyperscale** and keep **1** secondary replica. It now serves read-only queries.' },
      { sc: db('Overview'), t: 'menu:Replicas', say: 'For analysts who need their own size, open **Replicas**.' },
      { sc: db('Replicas', [tbl(['Name', 'Type', 'Region'], [['shop', 'Primary', 'East US']], 'Replicas', ['+ Create replica', 'Refresh'])]), t: 'cmd:+ Create replica', say: 'Select **+ Create replica**.' },
      { sc: db('Replicas'), t: 'btn:Review + create', say: 'Choose **Named replica**: same data, its own compute and its own name, with no copy to wait for.', pane: pane('Create SQL database replica', [{ f: [['Replica type', 'Geo replica|*Named replica', 'r'], txt('Database name', 'shop-reporting'), sel('Compute size', 'Hyperscale, 4 vCores')] }], ['Review + create', 'Cancel']) },
      { sc: db('Overview', [note('Many small databases with different peaks? Put them in an **elastic pool** on one server instead.', 'info')]), say: 'Reads scale out with replicas. Writes that outgrow one database need **sharding**, which the app has to know about.' },
    ],
  },
  'arc-data-sql-protect': {
    title: 'Classify, mask and encrypt sensitive columns',
    steps: [
      { sc: db('Overview'), t: 'menu:Data Discovery & Classification', say: 'First find what is sensitive. Open **Data Discovery & Classification**.' },
      { sc: db('Data Discovery & Classification', [tbl(['Table', 'Column', 'Information type', 'Sensitivity label'], [['dbo.Patients', 'Email', 'Contact Info', 'Confidential - GDPR']], 'Classification recommendations', ['Accept selected', 'Save'])]), t: 'cmd:Accept selected', say: 'Accept the recommendation for **Email** and save. Labels feed auditing.' },
      { sc: db('Data Discovery & Classification'), t: 'menu:Dynamic Data Masking', say: 'Now open **Dynamic Data Masking**.' },
      { sc: db('Dynamic Data Masking', [form([{ h: 'Masking rule', f: [ro('Column', 'dbo.Patients.Email'), sel('Masking field format', 'Email (aXX@XXXX.com)'), txt('SQL users excluded from masking', 'support-leads')] }], 'Save')]), t: 'btn:Save', say: 'Save the rule. Support staff see a mask. **Administrators still see the real value**, so this is not protection from a DBA.' },
      { sc: db('Dynamic Data Masking'), t: 'menu:Transparent data encryption', say: 'Check **Transparent data encryption**.' },
      { sc: db('Transparent data encryption', [form([{ f: [['Data encryption', '*On|Off', 'r', 'Protects files and backups, not query results.']] }], 'Save')]), say: 'TDE is on by default. If even a DBA must not read a column, the design needs **Always Encrypted**, with keys held by the client.' },
    ],
  },
  'arc-data-cosmos': {
    title: 'Choose the API, partition key and consistency in Cosmos DB',
    steps: [
      { sc: wiz('Create an Azure Cosmos DB account', ['Azure Cosmos DB'], ['Azure Cosmos DB for NoSQL', 'Azure Cosmos DB for Table', 'Azure Cosmos DB for MongoDB (RU)'], 0, [{ f: [ro('Best for', 'New document apps. SQL-like queries, vector search.')] }]), t: 'tab:Azure Cosmos DB for NoSQL', say: 'The **API is fixed** once the account exists. A new catalogue app takes **NoSQL**. Existing Table or MongoDB code takes the matching API.' },
      { sc: cos('Overview'), t: 'menu:Default consistency', say: 'Next, how fresh must reads be? Open **Default consistency**.' },
      { sc: cos('Default consistency', [form([{ f: [['Consistency', 'Strong|Bounded staleness|*Session|Consistent prefix|Eventual', 'r', 'Session: each user reads their own writes.']] }], 'Save')]), t: 'btn:Save', say: '**Session** gives a shopper their own writes. Strong costs more read RUs and can\'t be used with multiple write regions.' },
      { sc: cos('Default consistency'), t: 'menu:Data Explorer', say: 'Now the partition key. Open **Data Explorer**.' },
      { sc: cos('Data Explorer', [tbl(['Database', 'Containers'], [['shop', '(none)']], 'NoSQL API', ['New Container'])]), t: 'cmd:New Container', say: 'Select **New Container**.' },
      { sc: cos('Data Explorer'), t: 'btn:OK', say: 'Pick a **partition key** with many values that your queries filter on. You cannot change it later.', pane: pane('New Container', [{ f: [txt('Container id', 'products'), txt('Partition key', '/categoryId'), ['Container throughput', '*Autoscale|Manual', 'r'], txt('Max RU/s', '4000')] }], ['OK', 'Cancel']) },
    ],
  },
  'arc-data-unstructured': {
    title: 'Pick the storage account kind for files and data lakes',
    steps: [
      ...find('storage accounts', 'Storage accounts', 'storage', 'Unstructured data usually starts with a **storage account**.'),
      { sc: { s: 'list', title: 'Storage accounts', i: 'storage', cols: ['Type', 'Resource group', 'Location'], rows: [] }, t: 'cmd:+ Create', say: 'Select **+ Create**.' },
      ...wizard('Create a storage account', ['Storage accounts'], ['Basics', 'Advanced', 'Review + create'], [
        { tab: 0, groups: [proj(RG), { h: 'Instance details', f: [txt('Storage account name', 'stcontosolake'), sel('Preferred storage type', 'Azure Blob Storage or Azure Data Lake Storage'), ['Performance', '*Standard|Premium', 'r', 'Premium block blobs: small, frequent, low-latency reads.']] }], say: '**Standard** suits most blob data. Choose Premium only for heavy small transactions.' },
        { tab: 1, groups: [{ h: 'Hierarchical Namespace', f: [['Enable hierarchical namespace', '*Enable hierarchical namespace', 'c', 'Turns the account into Data Lake Storage: real folders and ACLs.']] }], say: 'Analytics on folders means **hierarchical namespace** on. A shared drive would be **Azure Files** instead, and heavy NFS workloads **Azure NetApp Files**.' },
        { tab: 2, groups: summary([['Kind', 'StorageV2'], ['Hierarchical namespace', 'Enabled'], ['Performance', 'Standard']]), say: 'Review and create.' },
      ]),
      done('stcontosolake', 'The account is a data lake now. Check feature support before you turn this on for an existing app.', RG),
    ],
  },
  'arc-data-lifecycle': {
    title: 'Move cooling data to cheaper tiers with a lifecycle rule',
    steps: [
      { sc: st('Overview'), t: 'menu:Lifecycle management', say: 'Documents are read for a month and then rarely. Open **Lifecycle management**.' },
      { sc: st('Lifecycle management', [tbl(['Rule name', 'Status'], [['(none)', '']], 'Rules', ['+ Add a rule', 'Refresh'])]), t: 'cmd:+ Add a rule', say: 'Select **+ Add a rule**.' },
      { sc: st('Lifecycle management', [form([{ h: 'Base blobs', f: [txt('If base blobs were last modified more than (days)', '30'), sel('Then', 'Move to cool storage')] }, { f: [txt('Then after (days)', '180'), sel('Action', 'Move to archive storage')] }], 'Add')]), t: 'btn:Add', say: '**Cool** after 30 days and **Archive** after 180. Archive needs LRS, GRS or RA-GRS, and reading it back takes hours.' },
      { sc: st('Lifecycle management', [tbl(['Rule name', 'Status'], [['age-out-documents', 'Enabled']], 'Rules')]), say: 'Watch the early-deletion minimums: 30, 90 and 180 days for Cool, Cold and Archive. A zone-redundant account can also use **smart tier**.' },
    ],
  },
  'arc-data-durability': {
    title: 'Choose redundancy, soft delete and an immutability policy',
    steps: [
      { sc: st('Overview'), t: 'menu:Redundancy', say: 'Statements must survive a region outage. Open **Redundancy**.' },
      { sc: st('Redundancy', [form([{ f: [sel('Redundancy', 'Geo-zone-redundant storage (GZRS)', 'Zones in the primary region, a copy in the paired region.')] }], 'Save')]), t: 'btn:Save', say: 'Choose **GZRS**. From LRS this may need a conversion first, so decide early.' },
      { sc: st('Redundancy'), t: 'menu:Data protection', say: 'Copies also copy mistakes. Open **Data protection**.' },
      { sc: st('Data protection', [form([{ f: [['Enable soft delete for blobs', '*Enable soft delete for blobs', 'c'], txt('Keep deleted blobs for (days)', '30'), ['Enable versioning for blobs', '*Enable versioning for blobs', 'c'], ['Enable soft delete for containers', '*Enable soft delete for containers', 'c']] }], 'Save')]), t: 'btn:Save', say: '**Versioning** and **soft delete** give you an undo button.' },
      { sc: ct('Overview'), t: 'menu:Access policy', say: 'Now the seven-year rule. Open the container and select **Access policy**.' },
      { sc: ct('Access policy', [form([{ h: 'Immutable blob storage', f: [sel('Policy type', 'Time-based retention'), txt('Set retention period for (days)', '2555')] }], 'Save')]), say: 'Save, test it, then **lock** the policy. A locked policy can\'t be removed or shortened, so lock it only when you are sure.' },
    ],
  },
  'arc-data-integration': {
    title: 'Give Data Factory a way into a private SQL Server',
    steps: [
      ...find('data factories', 'Data factories', 'adf', 'Sales data sits in your own datacenter. The pipeline starts with a **data factory**.'),
      { sc: { s: 'res', title: 'adf-contoso', type: 'Data factory (V2)', i: 'adf', menu: ['Overview', ['Manage', ['Integration runtimes', 'Linked services']], ['Author', ['Pipelines']]], active: 'Overview', body: [note('Open Azure Data Factory Studio to author. These screens are simplified.', 'info')] }, t: 'menu:Integration runtimes', say: 'First decide **where the work runs**. Open **Integration runtimes**.' },
      { sc: { s: 'res', title: 'adf-contoso', type: 'Data factory (V2)', i: 'adf', menu: ['Overview', ['Manage', ['Integration runtimes', 'Linked services']], ['Author', ['Pipelines']]], active: 'Integration runtimes', body: [tbl(['Name', 'Type'], [['AutoResolveIntegrationRuntime', 'Azure']], 'Integration runtimes', ['+ New'])] }, t: 'cmd:+ New', say: 'The Azure runtime can\'t reach a server behind your firewall. Select **+ New**.' },
      { sc: { s: 'res', title: 'adf-contoso', type: 'Data factory (V2)', i: 'adf', menu: ['Overview', ['Manage', ['Integration runtimes', 'Linked services']], ['Author', ['Pipelines']]], active: 'Integration runtimes' }, t: 'btn:Create', say: 'Pick **Self-hosted** and install it on a machine near the data. It only needs outbound access.', pane: pane('Integration runtime setup', [{ f: [['Type', 'Azure|*Self-Hosted', 'r'], txt('Name', 'ir-onprem')] }], ['Create', 'Cancel']) },
      { sc: { s: 'res', title: 'adf-contoso', type: 'Data factory (V2)', i: 'adf', menu: ['Overview', ['Manage', ['Integration runtimes', 'Linked services']], ['Author', ['Pipelines']]], active: 'Linked services', body: [form([{ h: 'New linked service: SQL Server', f: [txt('Name', 'ls-onprem-sql'), sel('Connect via integration runtime', 'ir-onprem'), txt('Server name', 'SALES-SQL01')] }], 'Create')] }, t: 'btn:Create', say: 'The linked service names **ir-onprem**. Add a second one for the data lake, then a pipeline with a Copy activity and a trigger.' },
      { sc: { s: 'res', title: 'adf-contoso', type: 'Data factory (V2)', i: 'adf', menu: ['Overview', ['Manage', ['Integration runtimes', 'Linked services']], ['Author', ['Pipelines']]], active: 'Pipelines', body: [tbl(['Pipeline', 'Trigger'], [['copy-sales', 'Daily 01:00']], 'Pipelines')] }, say: 'Starting fresh with analytics too? Also weigh **Data Factory in Microsoft Fabric**, which Microsoft points new users to.' },
    ],
  },
  'arc-data-analysis': {
    title: 'Send a live stream through Event Hubs to Stream Analytics',
    steps: [
      ...find('stream analytics', 'Stream Analytics jobs', 'monitor', 'Alerts are needed within seconds, so this is the **hot path**.'),
      { sc: { s: 'list', title: 'Stream Analytics jobs', i: 'monitor', cols: ['Status', 'Resource group', 'Location'], rows: [] }, t: 'cmd:+ Create', say: 'Select **+ Create**. The events already land in an **Event Hubs** hub, which buffers them.' },
      ...wizard('New Stream Analytics job', ['Stream Analytics jobs'], ['Basics', 'Review + create'], [
        { tab: 0, groups: [proj(RG), { h: 'Instance details', f: [txt('Name', 'asa-readings'), sel('Region', 'East US'), txt('Streaming units', '3')] }], say: 'A small managed job. No cluster to run.' },
        { tab: 1, groups: summary([['Name', 'asa-readings'], ['Streaming units', '3']]), say: 'Create it.' },
      ]),
      done('asa-readings', 'Open the job to add the input, the output and the query.', RG),
      { sc: { s: 'res', title: 'asa-readings', type: 'Stream Analytics job', i: 'monitor', menu: ['Overview', ['Job topology', ['Inputs', 'Query', 'Outputs']]], active: 'Query', body: [form([{ f: [['Query', 'SELECT deviceId, AVG(temperature) INTO alerts FROM readings GROUP BY deviceId, TumblingWindow(second, 30)', 'i']] }], 'Save query')] }, t: 'btn:Save query', say: 'A **tumbling window** of 30 seconds averages each device. For heavy Spark work you\'d choose Databricks, and for KQL exploration a Fabric eventhouse.' },
    ],
  },
};
