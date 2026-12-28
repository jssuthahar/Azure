import type { LessonSims } from '../../../az-900/lesson-sims';
import type { ProblemSolution } from '../../../az-900/problem-solution';
import type { FormatItem } from '../../../az-900/exam-items';
import type { SortSet, Riddle } from '../../../az-900/games';
import type { Comparison } from '../../../az-900/compare';
import type { Service } from '../../../az-900/services';

/** Lesson slug → 3D step + portal walkthrough. */
export const SIMS: Record<string, LessonSims> = {
  'evaluate-migration-with-cloud-adoption-framework': { d3: { mode: 'arcmigrate', start: 3, intro: 'Rehost, replatform, retire and rearchitect one workload each.' }, tour: { id: 'arc-mig-caf-plan', intro: 'Read the business case, then group apps into waves.' } },
  'assess-workloads-for-migration': { d3: { mode: 'arcmigrate', start: 2, intro: 'Show the dependencies, then try moving only the web server.' }, tour: { id: 'arc-mig-assess', intro: 'Check dependencies and create a performance-based assessment.' } },
  'migrate-workloads-to-iaas-and-paas': { d3: { mode: 'arcmigrate', start: 4, intro: 'Start replication, then run a test migration.' }, tour: { id: 'arc-mig-replicate', intro: 'Replicate a server, test migrate it and cut over.' } },
  'migrate-databases-to-azure': { d3: { mode: 'arcmigrate', start: 6, intro: 'Migrate offline, then online, and compare the downtime.' }, tour: { id: 'arc-mig-database', intro: 'Choose the target and the online or offline mode.' } },
  'migrate-unstructured-data': { d3: { mode: 'arcmigrate', start: 7, intro: 'Send a small set over the wire and a huge one by truck.' }, tour: { id: 'arc-mig-files', intro: 'Set up a Storage Mover job and see where Data Box fits.' } },
  'design-internet-connectivity': { d3: { mode: 'adminnet', start: 2, intro: 'Point 0.0.0.0/0 at the firewall and follow the outbound traffic.' }, tour: { id: 'arc-net-egress', intro: 'Make a subnet private and give it a NAT gateway.' } },
  'design-on-premises-connectivity': { d3: { mode: 'network', start: 4, intro: 'Send data over the VPN, then step on to ExpressRoute.' }, tour: { id: 'arc-net-hybrid', intro: 'Create a Standard Virtual WAN and connect branches.' } },
  'optimize-network-performance': { d3: { mode: 'regions', start: 7, intro: 'Compare round-trip time from Chennai and London.' }, tour: { id: 'arc-net-performance', intro: 'Turn on accelerated networking and a proximity placement group.' } },
  'optimize-network-security': { d3: { mode: 'adminnet', start: 5, intro: 'Try the service endpoint, the private endpoint, then forget the DNS.' }, tour: { id: 'arc-net-security', intro: 'Choose DDoS protection and close public access behind Private Link.' } },
  'design-load-balancing-and-routing': { d3: { mode: 'regions', start: 4, intro: 'Take West Europe offline and watch traffic fail over.' }, tour: { id: 'arc-net-loadbalance', intro: 'Create a Premium Front Door and set up origins.' } },
};

const ps = (problem: string, solution: string, tool: string, pairs: [string, string, string][]): ProblemSolution => ({ problem, solution, tool, pairs: pairs.map(([icon, pain, fix]) => ({ icon, pain, fix })) });
export const PROBLEMS: Record<string, ProblemSolution> = {
  'evaluate-migration-with-cloud-adoption-framework': ps('A company has 300 servers, a lease that ends in a year and no agreed plan for which ones move or how.', 'Follow the Cloud Adoption Framework: set drivers, rationalize the estate, pick a strategy per workload and move in waves.', 'Cloud Adoption Framework for Azure', [['🗺️', 'No order of work', 'Waves, with a small pilot first'], ['🗑️', 'Money spent moving junk', 'Retire or replace before you assess'], ['🎯', 'One approach for everything', 'A strategy per workload']]),
  'assess-workloads-for-migration': ps('Nobody knows which servers the ordering app depends on, or how big they need to be in Azure.', 'Discover with the Azure Migrate appliance, map dependencies and run performance-based assessments.', 'Azure Migrate (Azure Catalyst)', [['🕸️', 'Hidden dependencies', 'Agentless dependency analysis'], ['💸', 'Copying old hardware sizes', 'Performance-based rightsizing'], ['🚧', 'Surprise blockers', 'Readiness checks before you move']]),
  'migrate-workloads-to-iaas-and-paas': ps('The team can\'t decide whether each app should become a VM or move to a managed platform.', 'Rehost what depends on the server, replatform what fits App Service or containers and test each in isolation first.', 'Migration and modernization tool', [['🖥️', 'App needs its operating system', 'Rehost to an Azure VM'], ['🌐', 'Plain web app, patching by hand', 'Replatform to App Service'], ['🧪', 'Fear of breaking production', 'Test migration in an isolated VNet']]),
  'migrate-databases-to-azure': ps('A 24x7 sales database must move, and the business allows a few minutes of downtime.', 'Pick the target for compatibility first, then an online method that fits the downtime.', 'Managed Instance link, DMS, BACPAC', [['⏱️', 'A weekend outage isn\'t allowed', 'Online replication with a short cutover'], ['🧩', 'Uses SQL Agent and cross-database queries', 'SQL Managed Instance or SQL on a VM'], ['📦', 'Tiny database, downtime fine', 'BACPAC export and import']]),
  'migrate-unstructured-data': ps('200 TB of files must reach Azure over a 100 Mbps link before the datacentre closes.', 'Compare size with bandwidth, then use Data Box for the bulk and an online tool for the changes.', 'Data Box, AzCopy, Storage Mover, File Sync', [['🐌', 'Months to upload', 'Ship it on Data Box devices'], ['📁', 'Users still work on the share', 'Azure File Sync'], ['🔁', 'Files change during the move', 'Repeat incremental copies before cutover']]),
  'design-internet-connectivity': ps('New VMs can\'t reach the internet, and partners need to allow one fixed address from your app.', 'Choose an explicit outbound method: NAT Gateway for a stable address, a firewall when you must filter.', 'NAT Gateway, Azure Firewall, public IPs', [['🚫', 'No default outbound access', 'NAT gateway on the subnet'], ['📌', 'Partner needs a fixed IP', 'Public IP prefix on the gateway'], ['🧱', 'Must block unknown sites', 'Azure Firewall through a route']]),
  'design-on-premises-connectivity': ps('A bank\'s datacentre needs predictable private access, and forty branches need cheap access.', 'ExpressRoute for the datacentre, site-to-site VPN for branches, joined in a Virtual WAN.', 'ExpressRoute, VPN Gateway, Virtual WAN', [['🛣️', 'Internet latency varies', 'ExpressRoute private circuit'], ['🏪', 'Branches are small', 'Site-to-site VPN'], ['🕸️', 'Dozens of VNets to wire up', 'Virtual WAN hubs']]),
  'optimize-network-performance': ps('An order app is slow for users in Asia and chatty tiers add milliseconds.', 'Shorten the path: closer regions, Front Door at the edge, accelerated networking and proximity placement.', 'Accelerated networking, PPG, Front Door', [['🌏', 'Users are far away', 'Edge caching and regional deployments'], ['🐢', 'VM network overhead', 'Accelerated networking'], ['📏', 'Tiers in different places', 'Proximity placement group']]),
  'optimize-network-security': ps('One flat network and public PaaS endpoints mean one breach reaches everything.', 'Segment with NSGs, inspect with a firewall, use Private Link for PaaS and protect public IPs with DDoS Protection.', 'NSG, Azure Firewall, Private Link, DDoS', [['🕳️', 'Flat network', 'Hub and spoke with NSGs and a firewall'], ['🌍', 'PaaS open to the internet', 'Private endpoints'], ['🌊', 'Flood attacks on public IPs', 'DDoS Protection']]),
  'design-load-balancing-and-routing': ps('A shop runs in two regions, and it has a web front end, a TCP service and a legacy protocol.', 'Ask global or regional, HTTP or not: Front Door, Application Gateway, Load Balancer or Traffic Manager.', 'Azure load-balancing services', [['🌐', 'Users on three continents', 'Front Door'], ['🛡️', 'Regional web app needs WAF', 'Application Gateway'], ['🔌', 'Raw TCP or UDP', 'Load Balancer']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'match', id: 'arc-pf-match-strategy', domain: 4, objective: '4.3.1', question: 'Match each situation to the Cloud Adoption Framework migration strategy you should recommend. Each strategy may be used once, more than once, or not at all.', itemsLabel: 'Strategies', items: ['Retire', 'Rehost', 'Replatform', 'Rearchitect'], targets: [
    { text: 'A report server has no users and duplicates a newer system', answer: 0 },
    { text: 'A stable application must leave the datacenter in three months with no code changes', answer: 1 },
    { text: 'A web application should move to a managed hosting platform with small changes', answer: 2 },
    { text: 'A monolith cannot scale and must be split into independently scaling services', answer: 3 },
  ], explanation: '**Retire** removes workloads with no value. **Rehost** changes location only. **Replatform** moves to a managed platform with small changes. **Rearchitect** changes the design and the code.' },
  { kind: 'yesno', id: 'arc-pf-yn-assess', domain: 4, objective: '4.3.2', statements: [
    { text: 'Agentless dependency analysis in Azure Migrate requires an agent on each server that you analyze.', answer: false },
    { text: 'A performance-based assessment uses collected utilization data to recommend the size of Azure resources.', answer: true },
    { text: 'An assessment is updated automatically whenever the source server changes, without recalculation.', answer: false },
  ], explanation: 'Agentless dependency analysis collects connection data through the appliance. Assessments are **point-in-time** snapshots, and you recalculate them.' },
  { kind: 'order', id: 'arc-pf-order-servers', domain: 4, objective: '4.3.3', question: 'You plan to migrate VMware virtual machines to Azure by using agentless replication. Which four actions should you perform in sequence?', actions: ['Deploy the Azure Migrate appliance and discover the servers', 'Start replication for the servers', 'Run a test migration in an isolated virtual network', 'Migrate the servers at the planned cutover time', 'Delete the source servers before replication starts'], answer: [0, 1, 2, 3], explanation: 'Discover, **replicate**, **test**, then **migrate**. The source stays until the move is proven.' },
  { kind: 'dropdown', id: 'arc-pf-dd-database', domain: 4, objective: '4.3.4', question: 'Complete the recommendation.', parts: [
    'A SQL Server 2019 database needs SQL Agent jobs and only minutes of downtime. Migrate to ',
    { options: ['Azure SQL Database', 'Azure SQL Managed Instance', 'Azure Table Storage'], answer: 1 },
    ' by using ',
    { options: ['the Managed Instance link', 'a BACPAC import', 'AzCopy of the .mdf file'], answer: 0 },
    '.',
  ], explanation: '**SQL Managed Instance** keeps instance features such as SQL Agent. The **Managed Instance link** replicates while the source stays online.' },
  { kind: 'match', id: 'arc-pf-match-files', domain: 4, objective: '4.3.5', question: 'Match each requirement to the tool you should recommend. Each tool may be used once, more than once, or not at all.', itemsLabel: 'Tools', items: ['AzCopy', 'Azure Data Box', 'Azure File Sync', 'Azure Storage Mover'], targets: [
    { text: 'Move 300 TB to Blob Storage when the internet link is too slow to finish in time', answer: 1 },
    { text: 'Keep a local Windows file server as a cache for an Azure file share', answer: 2 },
    { text: 'Script a one-time copy of 500 GB to a blob container', answer: 0 },
    { text: 'Run a managed, repeatable migration of SMB shares to Azure Files with incremental passes', answer: 3 },
  ], explanation: '**Data Box** beats a slow link. **File Sync** caches on site. **AzCopy** suits scripted copies. **Storage Mover** is the managed migration service.' },
  { kind: 'yesno', id: 'arc-pf-yn-egress', domain: 4, objective: '4.4.1', statements: [
    { text: 'Virtual machines in a private subnet of a new virtual network need an explicit outbound method to reach the internet.', answer: true },
    { text: 'A NAT gateway accepts inbound connections that start from the internet.', answer: false },
    { text: 'A StandardV2 NAT gateway can use Standard SKU public IP addresses.', answer: false },
  ], explanation: 'NAT Gateway is **outbound only**. StandardV2 needs **StandardV2** public IPs or prefixes.' },
  { kind: 'dropdown', id: 'arc-pf-dd-hybrid', domain: 4, objective: '4.4.2', question: 'Complete the design statement.', parts: [
    'To connect two on-premises sites to each other through their ExpressRoute circuits, enable ',
    { options: ['ExpressRoute FastPath', 'ExpressRoute Global Reach', 'gateway transit'], answer: 1 },
    '. To connect many branches and virtual networks with transit between them, use ',
    { options: ['a Standard virtual WAN', 'a Basic virtual WAN', 'one VNet peering'], answer: 0 },
    '.',
  ], explanation: '**Global Reach** links circuits. **Standard** Virtual WAN provides transit; Basic only offers site-to-site VPN.' },
  { kind: 'yesno', id: 'arc-pf-yn-perf', domain: 4, objective: '4.4.3', statements: [
    { text: 'Accelerated networking can be enabled on a supported virtual machine while it is running.', answer: false },
    { text: 'A proximity placement group can span several availability zones.', answer: false },
    { text: 'ExpressRoute FastPath lets traffic bypass the ExpressRoute virtual network gateway on the data path.', answer: true },
  ], explanation: 'Stop and deallocate the VM to enable accelerated networking. A PPG stays in one zone. **FastPath** needs a supported gateway SKU.' },
  { kind: 'match', id: 'arc-pf-match-netsec', domain: 4, objective: '4.4.4', question: 'Match each requirement to the Azure feature you should recommend. Each feature may be used once, more than once, or not at all.', itemsLabel: 'Features', items: ['Network security group', 'Azure Firewall', 'Private endpoint', 'Azure DDoS Protection'], targets: [
    { text: 'Allow only port 1433 from the app subnet to the database subnet', answer: 0 },
    { text: 'Allow outbound HTTPS only to approved domain names for all spokes', answer: 1 },
    { text: 'Give a storage account a private IP address in the virtual network', answer: 2 },
    { text: 'Protect public IP addresses against large volumetric attacks with attack analytics', answer: 3 },
  ], explanation: 'NSGs filter by address and port. **Azure Firewall** filters by domain name. A **private endpoint** gives a private IP. **DDoS Protection** handles volumetric attacks.' },
  { kind: 'order', id: 'arc-pf-order-lb', domain: 4, objective: '4.4.5', question: 'You design a global web application with a regional web tier on virtual machines. Order the components that a user request passes through, from first to last.', actions: ['Azure Front Door', 'Regional Application Gateway', 'Web tier virtual machines', 'Internal load balancer in front of the database tier', 'Azure Traffic Manager for the database tier'], answer: [0, 1, 2, 3], explanation: '**Front Door** picks a region, **Application Gateway** routes HTTP inside it, the VMs call the database through an **internal load balancer**.' },
];

export const SORT: SortSet[] = [
  {
    id: 'arc-pf-offline-or-online', title: 'Offline or online?', icon: '⏱️', topic: 'migrate-databases-to-azure',
    intro: 'Put each situation or method on the side it belongs to.',
    buckets: ['Offline migration', 'Online migration'],
    items: [
      { text: 'BACPAC export and import into Azure SQL Database', bucket: 0, why: 'Writes must stop before the export is taken.' },
      { text: 'Native .bak restore over a weekend window', bucket: 0, why: 'The database is down while the backup is copied and restored.' },
      { text: 'Azure DMS migration to Azure SQL Database', bucket: 0, why: 'DMS migrates SQL Server to SQL Database offline.' },
      { text: 'Managed Instance link with a planned failover', bucket: 1, why: 'Replication runs while the source stays online.' },
      { text: 'Transactional replication until cutover', bucket: 1, why: 'Changes keep flowing to the target.' },
      { text: 'Only a few minutes of downtime are allowed', bucket: 1, why: 'A short cutover needs continuous sync.' },
      { text: 'A full weekend outage is acceptable and the database is small', bucket: 0, why: 'The simpler method is enough.' },
    ],
  },
  {
    id: 'arc-pf-which-balancer', title: 'Which load balancer?', icon: '⚖️', topic: 'design-load-balancing-and-routing',
    intro: 'Match each need to a service.',
    buckets: ['Azure Front Door', 'Application Gateway', 'Load Balancer', 'Traffic Manager'],
    items: [
      { text: 'Global HTTPS site with caching at the edge', bucket: 0, why: 'Front Door is global layer 7.' },
      { text: 'Path-based routing to services inside one region', bucket: 1, why: 'Regional layer 7 reads the URL.' },
      { text: 'Web application firewall for a private regional app', bucket: 1, why: 'WAF on Application Gateway protects regional apps.' },
      { text: 'Millions of TCP flows to a VM scale set', bucket: 2, why: 'Layer 4, very low latency.' },
      { text: 'DNS failover for a custom TCP protocol across regions', bucket: 3, why: 'DNS routing works for any protocol.' },
      { text: 'Send users to a region by their geography using DNS answers', bucket: 3, why: 'Geographic routing method.' },
    ],
  },
];

export const RIDDLES: Riddle[] = [
  { answer: 'Cloud Adoption Framework', topic: 'evaluate-migration-with-cloud-adoption-framework', clues: ['I am guidance, not a service.', 'I cover strategy, plan, ready, adopt, govern and manage.', 'I list strategies such as retire, rehost and replatform.'] },
  { answer: 'Azure Migrate appliance', topic: 'assess-workloads-for-migration', clues: ['I sit on your own network.', 'I find servers without installing agents on them.', 'I send configuration and performance data to a project.'] },
  { answer: 'Test migration', topic: 'migrate-workloads-to-iaas-and-paas', clues: ['I boot a copy of your server in Azure.', 'I live in an isolated network.', 'You clean me up, and replication never stopped.'] },
  { answer: 'Managed Instance link', topic: 'migrate-databases-to-azure', clues: ['I use availability group technology.', 'I keep SQL Server and a managed instance in step.', 'You fail over when the replica has caught up.'] },
  { answer: 'Azure Data Box', topic: 'migrate-unstructured-data', clues: ['I arrive by courier.', 'You copy your data onto me and send me back.', 'I beat a slow internet link.'] },
  { answer: 'NAT gateway', topic: 'design-internet-connectivity', clues: ['I attach to a subnet.', 'Outbound connections use my public addresses.', 'Nobody on the internet can start a connection through me.'] },
  { answer: 'ExpressRoute', topic: 'design-on-premises-connectivity', clues: ['I avoid the public internet.', 'A provider sets me up and it can take weeks.', 'I am often paired with a VPN as a backup.'] },
  { answer: 'Azure Front Door', topic: 'design-load-balancing-and-routing', clues: ['I live at the edge of Microsoft\'s network.', 'I only speak HTTP and HTTPS.', 'I send each user to the fastest healthy origin.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'rehost-vs-replatform-vs-rearchitect',
    title: 'Rehost vs Replatform vs Rearchitect',
    seoTitle: 'Rehost vs Replatform vs Rearchitect | AZ-305',
    description: 'Compare three Cloud Adoption Framework migration strategies by effort, risk, operations savings and the requirements that point to each one in AZ-305.',
    answer: '**Rehost** moves a workload to Azure with minimal change, usually to virtual machines. **Replatform** moves it to a managed platform such as App Service or SQL Managed Instance with small changes. **Rearchitect** changes the design and code, for example splitting a monolith, to get more cloud value at a higher cost in time and skill.',
    cols: ['Rehost', 'Replatform', 'Rearchitect'],
    rows: [
      ['What changes', 'Hosting location only', 'Hosting platform, small code changes', 'Architecture and code'],
      ['Speed', 'Fastest', 'Medium', 'Slowest'],
      ['Who patches the OS', 'You', 'Microsoft, for most of it', 'Microsoft, mostly'],
      ['Skills needed', 'Infrastructure', 'Infrastructure and some development', 'Strong development and design'],
      ['Typical target', 'Azure VMs', 'App Service, containers, SQL Managed Instance', 'Container Apps, AKS, Functions'],
      ['Risk', 'Low', 'Moderate, needs testing', 'High, it is a development project'],
    ],
    pick: [['Rehost', 'there is a hard deadline or the app cannot be changed'], ['Replatform', 'you want less patching with little code change'], ['Rearchitect', 'the current design limits scale or delivery speed']],
    examTip: '"Migrate with **minimal code changes** and reduce administrative effort" usually means **replatform**. "**No code changes** and a short deadline" means **rehost**.',
    sim: { mode: 'arcmigrate', start: 3, tour: 'arc-mig-replicate', intro: 'Try each strategy on a different server.' },
    lessons: ['evaluate-migration-with-cloud-adoption-framework', 'migrate-workloads-to-iaas-and-paas'],
    faq: [['Can one app use more than one strategy?', 'Yes. A web tier can be replatformed while the database is rehosted.'], ['Is rehost a bad choice?', 'No. It is often the right first step when time matters. Plan the modernization afterwards.']],
  },
  {
    slug: 'managed-instance-link-vs-log-replay-service',
    title: 'Managed Instance link vs Log Replay Service',
    seoTitle: 'MI Link vs Log Replay Service | AZ-305',
    description: 'Compare the Managed Instance link and Log Replay Service for moving SQL Server to Azure SQL Managed Instance: downtime, network needs and direction.',
    answer: 'Both move SQL Server to **Azure SQL Managed Instance** with low downtime. The **Managed Instance link** uses distributed availability groups for near real-time replication and needs a network path between the server and the instance. **Log Replay Service** restores full, differential and log backups from Blob Storage, so it is simpler to set up but lags by the backup cycle.',
    cols: ['Managed Instance link', 'Log Replay Service'],
    rows: [
      ['Technology', 'Distributed availability groups', 'Log shipping from backup files'],
      ['Downtime at cutover', 'Lowest of the options', 'Time to restore the last backups'],
      ['Network', 'Needs connectivity between SQL Server and the instance', 'Backups go to Blob Storage'],
      ['Read on the replica before cutover', 'Yes', 'No'],
      ['Setup effort', 'Higher', 'Lower'],
      ['Also useful for', 'Disaster recovery and read offload', 'Simple one-off migrations'],
    ],
    pick: [['Managed Instance link', 'the database is critical and downtime must be minimal'], ['Log Replay Service', 'you can send backups and accept a slightly longer cutover']],
    examTip: '"Migrate to Managed Instance with **minimal downtime** and keep reading from the target" points to the **link**.',
    sim: { mode: 'arcmigrate', start: 6, tour: 'arc-mig-database', intro: 'Compare offline and online downtime.' },
    lessons: ['migrate-databases-to-azure'],
    faq: [['Which SQL Server versions support the link?', 'SQL Server 2016 and later. Check the preparation article for the exact builds.'], ['Can I fail back?', 'With SQL Server 2022 and 2025 the link supports fail back. Older versions are one-way.']],
  },
  {
    slug: 'azcopy-vs-data-box-vs-azure-file-sync',
    title: 'AzCopy vs Data Box vs Azure File Sync',
    seoTitle: 'AzCopy vs Data Box vs File Sync | AZ-305',
    description: 'Choose how to move files to Azure: AzCopy over the network, Azure Data Box by courier, or Azure File Sync to keep a local cache. AZ-305 decision clues.',
    answer: '**AzCopy** is a command-line copy tool for moving data over the network. **Azure Data Box** is a device you fill and ship when the link is too slow. **Azure File Sync** keeps Windows file servers in step with an Azure file share, so users still work against a local server.',
    cols: ['AzCopy', 'Data Box', 'Azure File Sync'],
    rows: [
      ['Path', 'Network', 'Courier', 'Network, continuous'],
      ['Best for', 'Scripted copies when bandwidth allows', 'Very large data or poor links', 'Keeping local access after the move'],
      ['Target', 'Blob Storage, Azure Files, Data Lake', 'Blob Storage, Azure Files', 'Azure file share'],
      ['Changes after first copy', 'Use sync to copy again', 'Copy them online afterwards', 'Synced automatically'],
      ['Needs', 'A machine to run it', 'Time for shipping', 'A Windows Server with the agent'],
    ],
    pick: [['AzCopy', 'the transfer fits your window and you can script it'], ['Data Box', 'the transfer would take weeks or months online'], ['Azure File Sync', 'users need a local cache of a cloud file share']],
    examTip: '"Limited bandwidth" plus "terabytes" points to **Data Box**. "Users continue to access files **locally**" points to **File Sync**.',
    sim: { mode: 'arcmigrate', start: 7, tour: 'arc-mig-files', intro: 'Copy small data over the wire, then a huge set by truck.' },
    lessons: ['migrate-unstructured-data'],
    faq: [['Which Data Box size should I order?', 'Current devices offer 120 TB or 525 TB usable capacity, Data Box Disk suits up to about 35 TB, and the older 80 TB device is being retired region by region.'], ['Is AzCopy free?', 'The tool is free. You pay for storage and transactions as usual.']],
  },
  {
    slug: 'front-door-vs-application-gateway-vs-traffic-manager',
    title: 'Front Door vs Application Gateway vs Traffic Manager',
    seoTitle: 'Front Door vs App Gateway vs Traffic Manager',
    description: 'Front Door, Application Gateway and Traffic Manager compared: global or regional, HTTP or any protocol, WAF, failover speed and the AZ-305 exam clues.',
    answer: '**Front Door** is a global HTTP(S) front end at Microsoft\'s edge with caching and WAF. **Application Gateway** is a regional layer 7 load balancer that lives in your virtual network. **Traffic Manager** is DNS only: it answers with the right endpoint and never touches the traffic.',
    cols: ['Front Door', 'Application Gateway', 'Traffic Manager'],
    rows: [
      ['Scope', 'Global', 'Regional', 'Global'],
      ['Protocols', 'HTTP and HTTPS', 'HTTP(S), plus TCP and TLS proxy', 'Any, because it only answers DNS'],
      ['WAF', 'Yes', 'Yes (WAF_v2)', 'No'],
      ['Caching at the edge', 'Yes', 'No', 'No'],
      ['Failover speed', 'Fast, at the edge', 'Within the region', 'Slowed by DNS caching'],
      ['Sits in your VNet', 'No', 'Yes', 'No'],
    ],
    pick: [['Front Door', 'web users are worldwide'], ['Application Gateway', 'the web app is regional or private and needs URL routing or WAF'], ['Traffic Manager', 'you need DNS routing for a non-HTTP service']],
    examTip: '"Global HTTP with WAF" is **Front Door**. "Regional, path-based, inside the VNet" is **Application Gateway**. "Any protocol, DNS-based" is **Traffic Manager**.',
    sim: { mode: 'regions', start: 4, tour: 'arc-net-loadbalance', intro: 'Fail a region and see traffic move.' },
    lessons: ['design-load-balancing-and-routing'],
    faq: [['Can Front Door and Application Gateway be used together?', 'Yes. Front Door picks the region and Application Gateway routes inside it.'], ['Where does Load Balancer fit?', 'Azure Load Balancer is layer 4 for TCP and UDP, mostly inside a region, with a cross-region tier for global cases.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'azure-migrate', name: 'Azure Migrate (Azure Catalyst)', cat: 'Migration & Hybrid', icon: '🚚', model: 'Migration service', what: 'A hub to discover, assess and migrate servers, SQL Server, web apps and data to Azure. Microsoft renamed it Azure Catalyst in November 2026.', use: ['Inventory and dependency mapping', 'Rightsized assessments and a business case', 'Server replication with test migration'], avoid: ['A single tiny VM you can rebuild by hand', 'Pure file copies (use AzCopy, Storage Mover or Data Box)'], feel: 1, price: 'The service is free; you pay for the Azure resources you create and any partner tools.', similar: ['data-box', 'azure-database-migration-service'], aws: 'Application Migration Service', lesson: 'assess-workloads-for-migration', compare: 'rehost-vs-replatform-vs-rearchitect' },
  { slug: 'azure-database-migration-service', name: 'Azure Database Migration Service', cat: 'Migration & Hybrid', icon: '🛢️', model: 'Migration service', what: 'A managed service that moves databases to Azure data platforms. For SQL Server it offers online and offline moves to Managed Instance and VMs, and offline to SQL Database.', use: ['Many SQL Server databases to move', 'Monitoring migrations from the portal', 'Automating with PowerShell or CLI'], avoid: ['Online migration to Azure SQL Database (it is offline there)', 'Databases with TDE you have not planned for'], feel: 1, price: 'Check the pricing page for the tier you need.', similar: ['azure-migrate'], aws: 'Database Migration Service', lesson: 'migrate-databases-to-azure', compare: 'managed-instance-link-vs-log-replay-service' },
  { slug: 'data-box', name: 'Azure Data Box', cat: 'Migration & Hybrid', icon: '📦', model: 'Offline transfer', what: 'Rugged devices shipped to you. You copy data, ship them back and Microsoft uploads it. Current devices hold 120 TB or 525 TB usable.', use: ['Very large one-time transfers', 'Slow or costly links', 'Seeding before online sync'], avoid: ['Small data sets that upload in hours', 'Data that changes faster than you can ship'], feel: 2, price: 'Charged per order, with shipping and any extra days.', similar: ['azcopy', 'azure-file-sync'], aws: 'Snowball', lesson: 'migrate-unstructured-data', compare: 'azcopy-vs-data-box-vs-azure-file-sync' },
  { slug: 'azcopy', name: 'AzCopy', cat: 'Migration & Hybrid', icon: '📋', model: 'Command-line tool', what: 'A free command-line tool to copy and sync data to, from and between Azure Storage accounts.', use: ['Scripted uploads', 'Copying between accounts', 'Incremental sync before cutover'], avoid: ['Huge data over a thin link', 'A managed migration with central tracking (use Storage Mover)'], feel: 1, price: 'Free tool; storage and transactions are billed.', similar: ['data-box', 'azure-file-sync'], aws: 'AWS CLI s3 sync', lesson: 'migrate-unstructured-data', compare: 'azcopy-vs-data-box-vs-azure-file-sync' },
  { slug: 'azure-file-sync', name: 'Azure File Sync', cat: 'Migration & Hybrid', icon: '🔄', model: 'Hybrid sync', what: 'Syncs Windows file servers with Azure file shares and can tier cold files to the cloud, keeping the hot ones local.', use: ['Branch file servers', 'Moving a file server while users keep working', 'Centralising file data in Azure'], avoid: ['Linux file servers', 'Object storage workloads'], feel: 2, price: 'Billed per server endpoint plus Azure Files storage.', similar: ['azcopy', 'data-box'], aws: 'Storage Gateway', lesson: 'migrate-unstructured-data', compare: 'azcopy-vs-data-box-vs-azure-file-sync' },
  { slug: 'nat-gateway', name: 'Azure NAT Gateway', cat: 'Networking', icon: '🚪', model: 'Managed outbound', what: 'Gives a subnet outbound internet access through a stable set of public IP addresses. StandardV2 is zone-redundant.', use: ['Private subnets that need outbound', 'A fixed address for partner allow lists', 'Avoiding SNAT port exhaustion'], avoid: ['Inbound publishing', 'Filtering by domain name (use Azure Firewall)'], feel: 2, price: 'Billed per hour and per GB processed.', similar: ['azure-firewall', 'load-balancer'], aws: 'NAT Gateway', lesson: 'design-internet-connectivity' },
  { slug: 'expressroute', name: 'Azure ExpressRoute', cat: 'Networking', icon: '🛣️', model: 'Private connectivity', what: 'A private connection between your network and Microsoft, arranged through a provider or through ExpressRoute Direct ports.', use: ['Predictable bandwidth and latency', 'Large regular transfers', 'Keeping traffic off the public internet'], avoid: ['A quick pilot (use VPN first)', 'Small branches on a tight budget'], feel: 4, price: 'Circuit fee by bandwidth and SKU, plus the provider.', similar: ['vpn-gateway', 'virtual-wan'], aws: 'Direct Connect', lesson: 'design-on-premises-connectivity' },
  { slug: 'virtual-wan', name: 'Azure Virtual WAN', cat: 'Networking', icon: '🕸️', model: 'Managed hub and spoke', what: 'Microsoft-managed hubs that join branches, users, ExpressRoute and VNets with transit between them. Standard is needed for most features.', use: ['Many branches in several regions', 'Any-to-any transit without hand-built hubs', 'Central firewall in the hub'], avoid: ['One or two VNets', 'Full control of the hub network is required'], feel: 3, price: 'Per hub, per gateway scale unit and data processed.', similar: ['expressroute', 'vpn-gateway'], aws: 'Cloud WAN', lesson: 'design-on-premises-connectivity' },
  { slug: 'front-door', name: 'Azure Front Door', cat: 'Networking', icon: '🌍', model: 'Global edge', what: 'Global HTTP(S) load balancing and acceleration with caching, WAF and health-based failover. Standard and Premium tiers.', use: ['Worldwide web users', 'Failover between regions', 'WAF at the edge'], avoid: ['Non-HTTP protocols', 'Regional-only private apps'], feel: 3, price: 'Base fee per profile plus requests and data; Premium costs more.', similar: ['application-gateway', 'load-balancer'], aws: 'CloudFront with Global Accelerator', lesson: 'design-load-balancing-and-routing', compare: 'front-door-vs-application-gateway-vs-traffic-manager' },
];
