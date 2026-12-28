/** AZ-305 "data" practice labs. Lab ids start arc-. Every task's cli hint must complete it when run as written, in order. */
import type { Sim } from '../engine';
import type { Lab } from '../labs';

export const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const refused = (s: Sim, code: string) => ev(s, 'arc.refused', (d) => d.code === code);
const sqlServer = (rg: string, n: string) => `az sql server create -g ${rg} -n ${n} -l eastus --enable-ad-only-auth --external-admin-principal-type User --external-admin-name learner@msdevbuild.com --external-admin-sid 00000000-0000-0000-0000-0000000000a1`;
const tier = (s: Sim, db: string, pred: (d: Record<string, any>) => boolean) => ev(s, 'arc.sql.tier', (d) => d.db === db && pred(d));

export const LABS: Lab[] = [
  {
    id: 'arc-data-sql-platform', title: 'Choose where a relational database runs', icon: '🛢️', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Three Contoso apps are moving. A new web app wants the least administration, an old finance system needs SQL Server Agent and cross-database queries, and a vendor app insists on access to the operating system. Give each one a home. Nothing here is real Azure.',
    learn: ['SQL Database, SQL Managed Instance and SQL Server on a VM', 'General Purpose, Business Critical and Hyperscale', 'Serverless compute and its limits'],
    topics: ['choose-relational-data-store', 'choose-database-service-and-compute-tier'],
    tasks: [
      { text: 'New web app: create **rg-arc-sql**, the server **sql-arc-shop01** (Microsoft Entra-only) and the database **shop**.', cli: `az group create -n rg-arc-sql -l eastus && ${sqlServer('rg-arc-sql', 'sql-arc-shop01')} && az sql db create -g rg-arc-sql -s sql-arc-shop01 -n shop`, check: (s) => ev(s, 'sec.sql.db', (d) => d.name === 'shop') },
      { text: 'The shop is idle every night. Someone asks for **Business Critical** with **serverless** compute. Try it and read why it is refused.', cli: 'az sql db update -g rg-arc-sql -s sql-arc-shop01 -n shop --edition BusinessCritical --compute-model Serverless', check: (s) => refused(s, 'ProvisioningDisabled') },
      { text: 'Meet the requirement instead: **General Purpose**, **serverless**, auto-pause after **60** minutes.', cli: 'az sql db update -g rg-arc-sql -s sql-arc-shop01 -n shop --edition GeneralPurpose --compute-model Serverless --auto-pause-delay 60', check: (s) => tier(s, 'shop', (d) => d.model === 'Serverless' && d.pause === 60) },
      { text: 'Finance needs SQL Server Agent and cross-database queries with little change. Create the **managed instance** **sqlmi-arc-fin01** in its own subnet, with **Next-gen General Purpose** (**--gpv2 true**).', cli: 'az network vnet create -g rg-arc-sql -n vnet-arc --address-prefixes 10.60.0.0/16 --subnet-name snet-mi --subnet-prefixes 10.60.1.0/24 && az sql mi create -g rg-arc-sql -n sqlmi-arc-fin01 --vnet-name vnet-arc --subnet snet-mi --edition GeneralPurpose --capacity 4 --gpv2 true --enable-ad-only-auth', check: (s) => ev(s, 'arc.sql.mi', (d) => d.name === 'sqlmi-arc-fin01' && d.gpv2) },
      { text: 'The vendor app needs the operating system. Create the VM **vm-arc-sql01** and register it as a **SQL virtual machine** with your own licence (**AHUB**).', cli: 'az vm create -g rg-arc-sql -n vm-arc-sql01 --image Win2022Datacenter --admin-username azureuser --admin-password Fabr1k4m-Lab-2026x && az sql vm create -g rg-arc-sql -n vm-arc-sql01 --license-type AHUB', check: (s) => ev(s, 'arc.sql.vm', (d) => d.name === 'vm-arc-sql01' && d.license === 'AHUB') },
    ],
    wrap: 'New cloud apps start with SQL Database. Instance features such as SQL Server Agent and cross-database queries point to Managed Instance. Operating system access is the one thing only SQL Server on a VM gives you, and you pay for it with patching and backups you now own. Serverless suits intermittent use, and Business Critical does not offer it.',
  },
  {
    id: 'arc-data-sql-scale', title: 'Scale Azure SQL: pools, readable replicas and Hyperscale', icon: '📈', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'A software company has one database per customer, each busy at a different hour, and one large database whose reports slow down the checkout. Pick the right way to scale each problem.',
    learn: ['Elastic pools for spiky databases', 'Read scale-out and which tiers offer it', 'Hyperscale named replicas'],
    topics: ['design-database-scalability'],
    tasks: [
      { text: 'Create **rg-arc-scale**, the server **sql-arc-saas01** and the databases **tenant1** and **orders**.', cli: `az group create -n rg-arc-scale -l eastus && ${sqlServer('rg-arc-scale', 'sql-arc-saas01')} && az sql db create -g rg-arc-scale -s sql-arc-saas01 -n tenant1 && az sql db create -g rg-arc-scale -s sql-arc-saas01 -n orders`, check: (s) => ev(s, 'sec.sql.db', (d) => d.name === 'tenant1') && ev(s, 'sec.sql.db', (d) => d.name === 'orders') },
      { text: 'Create the elastic pool **pool-tenants** (4 vCores, at most 2 per database) and move **tenant1** into it.', cli: 'az sql elastic-pool create -g rg-arc-scale -s sql-arc-saas01 -n pool-tenants --edition GeneralPurpose --capacity 4 --db-max-capacity 2 && az sql db update -g rg-arc-scale -s sql-arc-saas01 -n tenant1 --elastic-pool pool-tenants', check: (s) => tier(s, 'tenant1', (d) => d.pool === 'pool-tenants') },
      { text: 'Send reports to a replica: turn **read scale-out** on for **orders** while it is General Purpose. Read the refusal.', cli: 'az sql db update -g rg-arc-scale -s sql-arc-saas01 -n orders --read-scale Enabled', check: (s) => refused(s, 'ReadScaleNotSupported') },
      { text: 'Move **orders** to **Hyperscale** with one high-availability replica and read scale-out on.', cli: 'az sql db update -g rg-arc-scale -s sql-arc-saas01 -n orders --edition Hyperscale --ha-replicas 1 --read-scale Enabled', check: (s) => tier(s, 'orders', (d) => d.edition === 'Hyperscale' && d.readScale === 'Enabled') },
      { text: 'Give the analysts their own compute: create the **named replica** **orders-reporting**.', cli: 'az sql db replica create -g rg-arc-scale -s sql-arc-saas01 -n orders --partner-server sql-arc-saas01 --partner-database orders-reporting --secondary-type Named', check: (s) => ev(s, 'arc.sql.replica', (d) => d.type === 'Named' && d.partnerDb === 'orders-reporting') },
    ],
    wrap: 'Pools share compute between databases that peak at different times. Read scale-out needs a tier with a readable replica (Business Critical, or Hyperscale with replicas), and the app asks for it with ApplicationIntent=ReadOnly. A Hyperscale named replica is a separately sized read-only copy that shares the same storage. Writes that outgrow one database need sharding, which is an application design.',
  },
  {
    id: 'arc-data-sql-protect', title: 'Protect sensitive columns in Azure SQL', icon: '🙈', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'A clinic stores patient records. Support staff must not see full email addresses, each clinic may see only its own rows, and auditors want sensitive columns labelled. Build the layers and see which one does what.',
    learn: ['TDE protects files and backups, not query results', 'Dynamic data masking and UNMASK', 'Row-level security', 'Data classification labels'],
    topics: ['design-relational-data-protection'],
    tasks: [
      { text: 'Create **rg-arc-protect**, the server **sql-arc-clinic01** and the database **patients**.', cli: `az group create -n rg-arc-protect -l eastus && ${sqlServer('rg-arc-protect', 'sql-arc-clinic01')} && az sql db create -g rg-arc-protect -s sql-arc-clinic01 -n patients`, check: (s) => ev(s, 'sec.sql.db', (d) => d.name === 'patients') },
      { text: 'Check **TDE**. It is on already, so encryption at rest needs no work.', cli: 'az sql db tde show -g rg-arc-protect -s sql-arc-clinic01 -d patients', check: (s) => ev(s, 'sec.sql.tde.show', (d) => d.db === 'patients' && d.enabled) },
      { text: 'Label the **Email** column of **dbo.Patients** as **Confidential - GDPR**.', cli: 'az sql db classification update -g rg-arc-protect -s sql-arc-clinic01 -n patients --schema dbo --table Patients --column Email --information-type "Contact Info" --label "Confidential - GDPR"', check: (s) => ev(s, 'arc.sql.class', (d) => d.column === 'Email') },
      { text: 'Mask the email addresses with the built-in **email()** function.', cli: `sqlcmd -S sql-arc-clinic01.database.windows.net -d patients -G -Q "ALTER TABLE dbo.Patients ALTER COLUMN Email ADD MASKED WITH (FUNCTION = 'email()')"`, check: (s) => ev(s, 'arc.sql.mask') },
      { text: 'Masking still returns every row. Add a **row-level security** policy so each clinic sees only its own patients.', cli: `sqlcmd -S sql-arc-clinic01.database.windows.net -d patients -G -Q "CREATE SECURITY POLICY dbo.ClinicFilter ADD FILTER PREDICATE dbo.fn_clinic(ClinicId) ON dbo.Patients WITH (STATE = ON)"`, check: (s) => ev(s, 'arc.sql.rls') },
    ],
    wrap: 'TDE encrypts data and backups on disk, and anyone who can query still reads plain text. Masking hides values in results for users without UNMASK, but administrators see everything. Row-level security decides which rows come back. When even database administrators must not read a column, use Always Encrypted, where the keys stay with the client.',
  },
  {
    id: 'arc-data-cosmos', title: 'Choose a semi-structured store: Cosmos DB or Table storage', icon: '🪐', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'A retailer needs two stores: a product catalogue read all over the world with a shopper always seeing their own changes, and a cheap key-value log of device pings. Pick each one and hit a choice you cannot undo.',
    learn: ['Cosmos DB consistency and partition keys', 'Table storage for cheap key-value data', 'The API is fixed when the account is created'],
    topics: ['choose-semi-structured-data-store'],
    tasks: [
      { text: 'Create **rg-arc-nosql** and the Cosmos DB account **cosmos-arc-cat01** with **Session** consistency.', cli: 'az group create -n rg-arc-nosql -l eastus && az cosmosdb create -g rg-arc-nosql -n cosmos-arc-cat01 --default-consistency-level Session', check: (s) => ev(s, 'cosmos.create', (d) => d.name === 'cosmos-arc-cat01' && d.consistency === 'Session') },
      { text: 'Create the database **shop** and the container **products** partitioned on **/categoryId**.', cli: 'az cosmosdb sql database create -g rg-arc-nosql -a cosmos-arc-cat01 -n shop && az cosmosdb sql container create -g rg-arc-nosql -a cosmos-arc-cat01 -d shop -n products --partition-key-path /categoryId', check: (s) => ev(s, 'cosmos.container', (d) => d.name === 'products' && d.pk === '/categoryId') },
      { text: 'A colleague wants a **Table** in this account. Try it and read why it is refused.', cli: 'az cosmosdb table create -g rg-arc-nosql -a cosmos-arc-cat01 -n pings', check: (s) => refused(s, 'ApiMismatch') },
      { text: 'The pings only need cheap key lookups. Create the account **starcpings01** and a **table** called **pings** in Table storage.', cli: 'az storage account create -g rg-arc-nosql -n starcpings01 --sku Standard_LRS && az storage table create --account-name starcpings01 -n pings', check: (s) => ev(s, 'arc.table', (d) => d.kind === 'storage' && d.account === 'starcpings01') },
    ],
    wrap: 'Cosmos DB is for global, low-latency data that needs elastic throughput. Session consistency lets a user read their own writes without the cost of Strong. The partition key and the API are fixed at creation, so decide them first. Table storage is the cheap choice for simple key lookups in one region pair.',
  },
  {
    id: 'arc-data-storage-choice', title: 'Choose Blob, Data Lake, Files or NetApp Files', icon: '🗄️', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'A media company has raw video, an analytics lake, a shared drive for Linux render servers and an archive. Match each to a store, and let Azure refuse the combinations that can\'t work.',
    learn: ['Hierarchical namespace for Data Lake Storage', 'NFS shares need premium file storage', 'Archive tier and redundancy limits', 'Lifecycle rules'],
    topics: ['choose-unstructured-data-store', 'balance-storage-features-performance-cost'],
    tasks: [
      { text: 'Create **rg-arc-files** and the **Data Lake** account **starclake01** (hierarchical namespace on).', cli: 'az group create -n rg-arc-files -l eastus && az storage account create -g rg-arc-files -n starclake01 --sku Standard_LRS --kind StorageV2 --enable-hierarchical-namespace true', check: (s) => ev(s, 'adm.st.create', (d) => d.account === 'starclake01') },
      { text: 'The render servers mount **NFS**. Try an NFS share on a standard account and read the refusal.', cli: 'az storage share-rm create -g rg-arc-files --storage-account starclake01 -n render --enabled-protocols NFS --quota 100', check: (s) => ev(s, 'adm.st.share.blocked', (d) => d.reason === 'nfs') },
      { text: 'For demanding shared storage create a **NetApp account** **anf-arc01** and a **Premium** capacity pool **pool1** of 4 TiB.', cli: 'az netappfiles account create -g rg-arc-files -a anf-arc01 -l eastus && az netappfiles pool create -g rg-arc-files -a anf-arc01 -p pool1 -l eastus --service-level Premium --size 4', check: (s) => ev(s, 'arc.anf', (d) => d.kind === 'pool' && d.level === 'Premium') },
      { text: 'Create the zone-redundant account **starcmedia01** with a container **raw**, upload **clip.mp4** and try to move it to **Archive**. Read the refusal.', cli: 'az storage account create -g rg-arc-files -n starcmedia01 --sku Standard_ZRS && az storage container create --account-name starcmedia01 -n raw && az storage blob upload --account-name starcmedia01 -c raw -n clip.mp4 -f clip.mp4 && az storage blob set-tier --account-name starcmedia01 -c raw -n clip.mp4 --tier Archive', check: (s) => ev(s, 'adm.st.archive.blocked', (d) => d.account === 'starcmedia01') },
      { text: 'Use **Cold** instead: move the clip.', cli: 'az storage blob set-tier --account-name starcmedia01 -c raw -n clip.mp4 --tier Cold', check: (s) => ev(s, 'blob.tier', (d) => d.name === 'clip.mp4' && d.to === 'Cold') },
    ],
    wrap: 'Turn on the hierarchical namespace for analytics on folders. NFS needs premium file storage, and Azure NetApp Files suits heavy shared-file workloads. Archive is only available on LRS, GRS and RA-GRS, so a zone-redundant account uses Cold for long-kept data that must stay online.',
  },
  {
    id: 'arc-data-durability', title: 'Make storage durable and tamper proof', icon: '🧷', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'A bank keeps statements that must survive a region outage, must not be altered for seven years, and must come back after an honest mistake. Each need has its own feature.',
    learn: ['Redundancy choices', 'Soft delete and versioning', 'Time-based retention and legal hold'],
    topics: ['design-data-durability-and-protection'],
    tasks: [
      { text: 'Create **rg-arc-durable** and a **Standard_GZRS** account **starcbank01** with a container **statements**.', cli: 'az group create -n rg-arc-durable -l eastus && az storage account create -g rg-arc-durable -n starcbank01 --sku Standard_GZRS && az storage container create --account-name starcbank01 -n statements', check: (s) => ev(s, 'storage.create', (d) => d.name === 'starcbank01' && d.sku === 'Standard_GZRS') },
      { text: 'Turn on **blob versioning** and **blob soft delete** for 30 days.', cli: 'az storage account blob-service-properties update -g rg-arc-durable -n starcbank01 --enable-versioning true --enable-delete-retention true --delete-retention-days 30', check: (s) => ev(s, 'adm.st.blobsvc', (d) => d.versioning && d.deleteDays === 30) },
      { text: 'Add a time-based retention policy of **2555** days to **statements**, then **lock** it.', cli: 'az storage container immutability-policy create --account-name starcbank01 -c statements --period 2555 && az storage container immutability-policy lock --account-name starcbank01 -c statements --if-match "*"', check: (s) => ev(s, 'arc.worm', (d) => d.verb === 'lock' && d.locked && d.period === 2555) },
      { text: 'Somebody wants the policy gone. Try to **delete** it.', cli: 'az storage container immutability-policy delete --account-name starcbank01 -c statements --if-match "*"', check: (s) => refused(s, 'ContainerImmutabilityPolicyFailure') },
      { text: 'A court case starts. Place a **legal hold** tagged **case2041**.', cli: 'az storage container legal-hold set --account-name starcbank01 -c statements --tags case2041', check: (s) => ev(s, 'arc.hold', (d) => d.container === 'statements') },
    ],
    wrap: 'Redundancy protects against hardware and site failures. It copies a deletion just as faithfully, so add versioning and soft delete for mistakes. A locked time-based retention policy blocks changes even from an owner and can only get longer. A legal hold lasts until someone clears it.',
  },
  {
    id: 'arc-data-integration', title: 'Build a hybrid data pipeline', icon: '🔀', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Sales data sits in SQL Server in your own datacenter and has to land in a data lake every night. Azure can\'t see that server, so you have to give the factory a way in.',
    learn: ['Self-hosted integration runtime', 'Linked services, pipelines and runs'],
    topics: ['design-data-integration'],
    tasks: [
      { text: 'Create **rg-arc-etl** and the data factory **adf-arc01**.', cli: 'az group create -n rg-arc-etl -l eastus && az datafactory create -g rg-arc-etl --factory-name adf-arc01 -l eastus', check: (s) => ev(s, 'arc.adf.create', (d) => d.name === 'adf-arc01') },
      { text: 'Add the on-premises SQL Server as a linked service without any runtime setting. Read the refusal.', cli: `az datafactory linked-service create -g rg-arc-etl --factory-name adf-arc01 -n ls-onprem-sql --properties '{"type":"SqlServer"}'`, check: (s) => refused(s, 'SqlServerUnreachable') },
      { text: 'Create the **self-hosted integration runtime** **ir-onprem**.', cli: 'az datafactory integration-runtime self-hosted create -g rg-arc-etl --factory-name adf-arc01 -n ir-onprem', check: (s) => ev(s, 'arc.adf.ir', (d) => d.name === 'ir-onprem') },
      { text: 'Create both linked services: the SQL Server through **ir-onprem**, and the Data Lake.', cli: `az datafactory linked-service create -g rg-arc-etl --factory-name adf-arc01 -n ls-onprem-sql --properties '{"type":"SqlServer","connectVia":{"referenceName":"ir-onprem","type":"IntegrationRuntimeReference"}}' && az datafactory linked-service create -g rg-arc-etl --factory-name adf-arc01 -n ls-lake --properties '{"type":"AzureBlobFS"}'`, check: (s) => ev(s, 'arc.adf.ls', (d) => d.via === 'ir-onprem') && ev(s, 'arc.adf.ls', (d) => d.type === 'AzureBlobFS') },
      { text: 'Create the pipeline **copy-sales** and run it once.', cli: 'az datafactory pipeline create -g rg-arc-etl --factory-name adf-arc01 -n copy-sales --pipeline @copy-sales.json && az datafactory pipeline create-run -g rg-arc-etl --factory-name adf-arc01 -n copy-sales', check: (s) => ev(s, 'arc.adf.run', (d) => d.name === 'copy-sales') },
    ],
    wrap: 'Data in a private network needs a self-hosted integration runtime on a machine that can reach it. Linked services hold connections, pipelines hold the steps, and a trigger would run it nightly. For a new analytics platform, also weigh Data Factory in Microsoft Fabric.',
  },
  {
    id: 'arc-data-analysis', title: 'Design the hot path: Event Hubs and Stream Analytics', icon: '🌊', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'A factory floor sends temperature readings every second. Alerts must come within seconds, not after tonight\'s batch. Build the streaming path.',
    learn: ['Event Hubs as the ingestion buffer', 'Windowed queries', 'Hot path and cold path'],
    topics: ['design-data-analysis'],
    tasks: [
      { text: 'Create **rg-arc-stream**, the Event Hubs namespace **evhns-arc01** and the hub **readings** with **4** partitions.', cli: 'az group create -n rg-arc-stream -l eastus && az eventhubs namespace create -g rg-arc-stream -n evhns-arc01 --sku Standard && az eventhubs eventhub create -g rg-arc-stream --namespace-name evhns-arc01 -n readings --partition-count 4', check: (s) => ev(s, 'arc.eh.hub', (d) => d.name === 'readings' && d.partitions === 4) },
      { text: 'Create the Stream Analytics job **asa-arc01** and try to **start** it straight away.', cli: 'az stream-analytics job create -g rg-arc-stream --job-name asa-arc01 -l eastus && az stream-analytics job start -g rg-arc-stream --job-name asa-arc01', check: (s) => refused(s, 'TransformationRequired') },
      { text: 'Add a query that averages the temperature per device over a **30 second tumbling window**.', cli: 'az stream-analytics transformation create -g rg-arc-stream --job-name asa-arc01 -n avg-temp --streaming-units 3 --saql "SELECT deviceId, AVG(temperature) AS avgTemp INTO alerts FROM readings GROUP BY deviceId, TumblingWindow(second, 30)"', check: (s) => ev(s, 'arc.asa.query', (d) => d.windowed) },
      { text: 'Start the job.', cli: 'az stream-analytics job start -g rg-arc-stream --job-name asa-arc01', check: (s) => ev(s, 'arc.asa.start', (d) => d.job === 'asa-arc01') },
    ],
    wrap: 'Event Hubs takes in the flood and keeps it for a while, and a stream processor reads it with windows. Stream Analytics is the small, SQL-style choice. The same events can also be captured to the lake for the slower batch path.',
  },
];
