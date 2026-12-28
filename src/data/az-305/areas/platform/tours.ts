/**
 * AZ-305 "platform" area: guided walkthroughs of the new Azure portal where a
 * migration or network design choice is made. Ids start arc-. Blade names and
 * field labels follow the current portal; screens are simplified. Azure Migrate
 * was renamed Azure Catalyst in November 2026, and both names appear here.
 * Education only; nothing here talks to Azure.
 */
import { find, wizard, wiz, done, proj, resOf, form, note, tbl, sel, txt, ro, pane, type Tour, type Menu } from '../../../az-104/tour-kit';

const RG = 'rg-arch-prod';
const OV = 'Overview';

/* ------------------------------------------------------------- migrate */
const MIG_MENU: Menu = [OV, ['Discover', ['Discovered items', 'Dependency analysis']], ['Decide', ['Business case', 'Assessments']], ['Plan', ['Waves', 'Applications']], ['Execute', ['Replications', 'Data Box']]];
const mig = resOf({ title: 'migr-contoso', type: 'Azure Migrate project (Azure Catalyst)', i: 'migrate', menu: MIG_MENU, crumbs: [RG], cmds: ['Refresh'], ess: [['Geography', 'Europe'], ['Discovery source', 'Appliance (VMware)'], ['Discovered servers', '48'], ['SQL instances', '6']] });

/* ------------------------------------------------------------ database */
const SQLMI_MENU: Menu = [OV, ['Settings', ['SQL Managed Instance link', 'Databases', 'Compute + storage']], ['Data management', ['Failover groups']]];
const mi = resOf({ title: 'sqlmi-contoso', type: 'SQL managed instance', i: 'sql', menu: SQLMI_MENU, crumbs: [RG], ess: [['Service tier', 'General Purpose'], ['vCores', '8'], ['Virtual network/subnet', 'vnet-data/snet-mi']] });
const DMS_MENU: Menu = [OV, ['Settings', ['Migrations', 'Integration runtime', 'Properties']]];
const dms = resOf({ title: 'dms-contoso', type: 'Azure Database Migration Service', i: 'migrate', menu: DMS_MENU, crumbs: [RG], cmds: ['+ New migration', 'Refresh'], ess: [['Location', 'West Europe'], ['Status', 'Online']] });

/* --------------------------------------------------------------- files */
const SM_MENU: Menu = [OV, ['Resource management', ['Agents', 'Project explorer']]];
const smover = resOf({ title: 'sm-contoso', type: 'Storage Mover', i: 'storage', menu: SM_MENU, crumbs: [RG], cmds: ['Refresh'], ess: [['Location', 'West Europe'], ['Agents', '1 online']] });
const ST_MENU: Menu = [OV, ['Data storage', ['Containers', 'File shares']], ['Settings', ['Configuration']]];
const st = resOf({ title: 'stcontosofiles', type: 'Storage account', i: 'storage', menu: ST_MENU, crumbs: [RG], ess: [['Performance', 'Standard'], ['Replication', 'Zone-redundant storage (ZRS)']] });

/* ------------------------------------------------------------- network */
const SUB_MENU: Menu = [OV, 'Address space', 'Subnets', 'Peerings', ['Security', ['DDoS protection']]];
const vnet = resOf({ title: 'vnet-app', type: 'Virtual network', i: 'vnet', menu: SUB_MENU, crumbs: [RG], cmds: ['Delete', 'Refresh'], ess: [['Address space', '10.40.0.0/16'], ['Location', 'West Europe']] });
const WAN_MENU: Menu = [OV, ['Connectivity', ['Hubs', 'VPN sites', 'User VPN configurations', 'Virtual network connections']]];
const wan = resOf({ title: 'vwan-fabrikam', type: 'Virtual WAN', i: 'wan', menu: WAN_MENU, crumbs: [RG], ess: [['Type', 'Standard'], ['Hubs', '2']] });
const HUB_MENU: Menu = [OV, ['Connectivity', ['VPN (Site to site)', 'ExpressRoute', 'User VPN (Point to site)']], ['Security', ['Azure Firewall and Firewall Manager']]];
const hub = resOf({ title: 'hub-westeurope', type: 'Virtual hub', i: 'wan', menu: HUB_MENU, crumbs: [RG, 'vwan-fabrikam'], ess: [['Address space', '10.100.0.0/23'], ['Hub status', 'Succeeded']] });
const VM_MENU: Menu = [OV, ['Settings', ['Disks', 'Size']], ['Networking', ['Network settings']], ['Availability + scale', ['Availability + scaling']]];
const vm = resOf({ title: 'vm-trade01', type: 'Virtual machine', i: 'vm', menu: VM_MENU, crumbs: [RG], cmds: ['Start', 'Restart', 'Stop'], ess: [['Status', 'Stopped (deallocated)'], ['Size', 'Standard_D4s_v5'], ['Availability zone', '1']] });
const PIP_MENU: Menu = [OV, ['Settings', ['Configuration', 'DDoS protection', 'Properties']]];
const pip = resOf({ title: 'pip-app', type: 'Public IP address', i: 'ip', menu: PIP_MENU, crumbs: [RG], ess: [['SKU', 'Standard'], ['Assignment', 'Static'], ['Associated to', 'agw-shop']] });
const AFD_MENU: Menu = [OV, ['Settings', ['Front Door manager', 'Domains', 'Origin groups', 'Rule sets', 'Security policies']]];
const afd = resOf({ title: 'afd-shop', type: 'Front Door and CDN profile', i: 'fd', menu: AFD_MENU, crumbs: [RG], ess: [['Pricing tier', 'Azure Front Door Premium'], ['Endpoint', 'shop.z01.azurefd.net']] });

export const TOURS: Record<string, Tour> = {
  'arc-mig-caf-plan': {
    title: 'Turn discovery into a business case and migration waves',
    steps: [
      ...find('Azure Migrate', 'Azure Migrate', 'migrate', 'Your Cloud Adoption Framework plan needs numbers. Search for the migration service: the portal may show it as **Azure Migrate** or **Azure Catalyst**.'),
      { sc: mig(OV), t: 'menu:Business case', say: 'The project holds the discovered inventory. Open **Business case** to answer the first CAF question: is moving worth it?' },
      { sc: mig('Business case', [tbl(['Cost view', 'On-premises', 'Azure'], [['Compute', 'Higher', 'Right-sized'], ['Licensing', 'Full price', 'Azure Hybrid Benefit'], ['Facilities', 'Power, space, cooling', 'None']], 'Total cost of ownership'), note('A business case compares total cost of ownership and shows a year-by-year view. It informs the decision; it doesn\'t approve it.', 'info')]), t: 'menu:Waves', say: 'Money makes the case. Next, **Waves** decides the order: dependencies first, simple apps early.' },
      { sc: mig('Waves', [tbl(['Wave', 'Applications', 'Strategy'], [['1 (pilot)', 'Intranet', 'Replatform'], ['2', 'Ordering', 'Rehost'], ['3', 'Reporting', 'Rearchitect'], ['—', 'old-report', 'Retire']], 'Migration waves', ['+ Create wave'])]), say: 'Start with a **low-risk pilot wave**, group dependent apps together and record the strategy for each. Retired workloads never enter a wave.', toast: '✅ **Wave plan saved**' },
    ],
  },

  'arc-mig-assess': {
    title: 'Discover, map dependencies and assess with rightsizing',
    steps: [
      ...find('Azure Migrate', 'Azure Migrate', 'migrate', 'Assessment starts with discovery. Open the migration service from the search bar.'),
      { sc: mig(OV), t: 'menu:Dependency analysis', say: 'Discovery ran through the **appliance**, without agents on your servers. Now check what talks to what.' },
      { sc: mig('Dependency analysis', [tbl(['Source', 'Destination', 'Port'], [['web01', 'app01', '8080'], ['app01', 'sql01', '1433'], ['app01', 'ldap01', '389']], 'Connections (last 30 days)'), note('**Agentless** dependency analysis is the current option. The agent-based one only exists in the classic view and is being phased out.', 'info')]), t: 'menu:Assessments', say: 'web01, app01 and sql01 move together, and they need a domain controller in Azure. Now create an **assessment**.' },
      { sc: mig('Assessments'), t: 'btn:Create', say: 'Choose **performance-based** sizing with a comfort factor. **As-is** sizing copies the old hardware, which usually overpays.', pane: pane('Create assessment', [{ f: [sel('Assessment type', 'Application assessment'), ['Sizing criteria', '*Performance-based|As on-premises', 'r'], sel('Performance history', '1 Month'), sel('Percentile utilization', '95th'), txt('Comfort factor', '1.3'), sel('Target location', 'West Europe')] }], ['Create', 'Cancel']) },
      { sc: mig('Assessments', [tbl(['Server', 'Azure readiness', 'Recommended size'], [['web01', 'Ready', 'Standard_D2s_v5'], ['app01', 'Ready with conditions', 'Standard_D4s_v5'], ['old-report', 'Not ready (unsupported OS)', '-']], 'Assessment results'), note('A workload that fails **readiness** gets no size or cost: fix the blocker first.', 'warn')]), say: 'Each result has **readiness, a right-sized target and a monthly cost**. Old-report is a retire or remediate candidate.' },
    ],
  },

  'arc-mig-replicate': {
    title: 'Replicate servers, test migrate and cut over',
    steps: [
      ...find('Azure Migrate', 'Azure Migrate', 'migrate', 'Time to move servers. Open the migration service and use the execution tools.'),
      { sc: mig(OV), t: 'menu:Replications', say: 'Open **Replications**. You choose the method per source: **agentless** for VMware and Hyper-V, **agent-based** for physical servers and other clouds.' },
      { sc: mig('Replications'), t: 'btn:Replicate', say: 'Pick the source and target. Replication runs while your servers keep serving users.', pane: pane('Replicate', [{ f: [['Migration intent', '*Servers or virtual machines (VM)|Web apps', 'r'], sel('Source', 'Yes, with VMware vSphere (agentless)'), sel('Target region', 'West Europe'), sel('Virtual machine size', 'Use assessed size: Standard_D4s_v5'), sel('Test migration network', 'vnet-test (isolated)')] }], ['Replicate', 'Cancel']) },
      { sc: mig('Replications', [tbl(['Server', 'Status', 'Health'], [['app01', 'Protected', 'Healthy']], 'Replicating items', ['Test migration', 'Migrate'])]), t: 'cmd:Test migration', say: 'Once the initial sync is done, run a **test migration** into the isolated network. It doesn\'t touch the source or stop replication.' },
      { sc: mig('Replications', [note('Test VM app01-test is running in vnet-test. Sign in, check the app, then **clean up the test migration**.', 'ok'), tbl(['Server', 'Status', 'Health'], [['app01', 'Protected', 'Healthy']], 'Replicating items', ['Test migration', 'Migrate'])]), t: 'cmd:Migrate', say: 'When the test passes, select **Migrate**. That is the cutover.' },
      { sc: mig('Replications', [note('**Shut down** the source so no changes are lost, then the last delta is replicated and the VM starts in Azure. Keep the source powered off as your rollback.', 'info')]), say: 'For **web apps** you would replatform to App Service or containers instead of copying the VM.', toast: '✅ **Migration completed**' },
    ],
  },

  'arc-mig-database': {
    title: 'Choose an online or offline path to Azure SQL',
    steps: [
      ...find('Azure Database Migration Services', 'Azure Database Migration Services', 'migrate', 'Databases need their own decision: target first, then how much downtime you can take.'),
      { sc: dms(OV), t: 'cmd:+ New migration', say: 'Open the migration service and start a **new migration**.' },
      { sc: dms('Migrations'), t: 'btn:Select', say: 'Source, target and mode decide everything. **Online** is offered for SQL Managed Instance and SQL Server on Azure VMs. For **Azure SQL Database**, this service migrates **offline** only.', pane: pane('Select new migration scenario', [{ f: [sel('Source server type', 'SQL Server'), sel('Target server type', 'Azure SQL Managed Instance'), ['Migration mode', '*Online|Offline', 'r']] }], ['Select', 'Cancel']) },
      { sc: mi('SQL Managed Instance link', [note('The **Managed Instance link** replicates with availability group technology, so the database stays online until you fail over. It is the lowest-downtime route to SQL Managed Instance, on the General Purpose or Business Critical tiers.', 'info'), tbl(['Database', 'Link status'], [['crmdb', 'Synchronized']], 'Linked databases', ['+ New link'])]), t: 'menu:SQL Managed Instance link', say: 'For near-zero downtime to Managed Instance, look at the **link feature** too.' },
      { sc: mi('SQL Managed Instance link', [tbl(['Database', 'Link status'], [['crmdb', 'Synchronized']], 'Linked databases', ['+ New link']), note('Cut over by failing over the link once the replica is caught up and writes have stopped.', 'ok')]), say: 'Offline paths are **backup and restore** (.bak to Managed Instance or a VM) or **BACPAC** (to SQL Database). Pick by the downtime the business accepts.' },
    ],
  },

  'arc-mig-files': {
    title: 'Plan an unstructured data migration',
    steps: [
      ...find('Storage Movers', 'Storage Movers', 'storage', 'Files need a plan based on size, bandwidth and whether people still use them on site.'),
      { sc: smover(OV), t: 'menu:Project explorer', say: '**Storage Mover** is a managed way to move file shares. It uses an **agent** near the source, or agentless options for some sources.' },
      { sc: smover('Project explorer', [form([{ h: 'Job definition', f: [sel('Source endpoint', '\\\\fs01\\hr (SMB)'), sel('Target endpoint', 'Azure file share: hr'), ['Copy mode', '*Merge source into target|Mirror source to target', 'r']] }], 'Start job')]), t: 'btn:Start job', say: 'Define source and target, then **start the job**. Run it again before cutover to copy only the changes.' },
      { sc: st('File shares', [tbl(['Name', 'Quota', 'Tier'], [['hr', '5 TiB', 'Hot']], 'File shares', ['+ File share'])]), t: 'menu:Containers', say: 'SMB and NFS shares go to **Azure Files**. Object data, archives and analytics data go to **Blob Storage** or Data Lake.' },
      { sc: st('Containers', [note('For hundreds of TB on a slow link, order **Azure Data Box** instead. If users still need a fast local copy of the shares, add **Azure File Sync**.', 'info')]), say: 'The rule of thumb: work out **size ÷ bandwidth**. If it doesn\'t fit your window, ship it.' },
    ],
  },

  'arc-net-egress': {
    title: 'Give a private subnet explicit outbound access with NAT gateway',
    steps: [
      { sc: vnet(OV), t: 'menu:Subnets', say: 'New virtual networks no longer rely on **default outbound access**. Choose how this one reaches the internet.' },
      { sc: vnet('Subnets', [tbl(['Name', 'Address range', 'NAT gateway'], [['snet-app', '10.40.1.0/24', '-']], 'Subnets', ['+ Subnet'])]), t: 'row:snet-app', say: 'Open **snet-app**. It has no outbound method yet.' },
      { sc: vnet('Subnets'), t: 'btn:Save', say: 'Enable **private subnet** and attach a **NAT gateway**. Use a firewall route instead when you must filter or log destinations.', pane: pane('Edit subnet', [{ f: [['Private subnet', '*Enable private subnet (no default outbound access)', 'c'], sel('NAT gateway', 'nat-app (StandardV2, zone-redundant)'), ro('Outbound IP', 'Public IP prefix pfx-nat (/28)')] }], ['Save', 'Cancel']) },
      { sc: vnet('Subnets', [tbl(['Name', 'Address range', 'NAT gateway'], [['snet-app', '10.40.1.0/24', 'nat-app']], 'Subnets'), note('Outbound traffic now uses the prefix addresses. **Nothing inbound** is opened.', 'ok')]), say: 'Inbound from the internet is a separate choice: Application Gateway, Front Door or a public load balancer.', toast: '✅ **Subnet updated**' },
    ],
  },

  'arc-net-hybrid': {
    title: 'Choose branch and datacentre connectivity with Virtual WAN',
    steps: [
      ...find('Virtual WANs', 'Virtual WANs', 'wan', 'Many branches and a datacentre: managing one VPN gateway per VNet gets painful. Look at **Virtual WAN**.'),
      ...wizard('Create WAN', ['Virtual WANs'], ['Basics', 'Review + create'], [
        { tab: 0, groups: [proj(RG), { h: 'Instance details', f: [txt('Name', 'vwan-fabrikam'), sel('Resource group location', 'West Europe'), ['Type', 'Basic|*Standard', 'r', 'Standard adds ExpressRoute, User VPN, firewall and transit between hubs and VNets. Basic is site-to-site VPN only.']] }], say: 'Pick **Standard**: Basic only does site-to-site VPN.' },
        { tab: 1, groups: [{ f: [ro('Type', 'Standard'), ro('Region', 'West Europe')] }], say: 'Review and create.' },
      ]),
      done('vwan-fabrikam', 'The WAN exists. Add a **hub** per region.', RG),
      { sc: wan(OV), t: 'menu:Hubs', say: 'Open **Hubs** to add one.' },
      { sc: hub('ExpressRoute', [note('An **ExpressRoute gateway** in the hub joins your datacentre circuit. A **VPN (Site to site)** gateway joins branches, and both can run at once, with VPN as backup.', 'info')]), t: 'menu:VPN (Site to site)', say: 'The datacentre takes a private **ExpressRoute** circuit. Now the branches.' },
      { sc: hub('VPN (Site to site)', [tbl(['VPN site', 'Connection', 'Status'], [['branch-leeds', 'IPsec', 'Connected'], ['branch-pune', 'IPsec', 'Connected']], 'Connected sites', ['+ Create new VPN site'])]), say: 'Branches connect by **IPsec over the internet**, with no provider lead time. Choose ExpressRoute where you need private, predictable bandwidth.', toast: '✅ **Branches connected**' },
    ],
  },

  'arc-net-performance': {
    title: 'Lower VM latency with accelerated networking and placement',
    steps: [
      { sc: vm(OV), t: 'menu:Network settings', say: 'The trading VM feels slow talking to its database. Stop it, then check its network card.' },
      { sc: vm('Network settings', [form([{ f: [['Accelerated networking', '*Enabled|Disabled', 'r', 'Sends traffic straight to the VM in hardware (SR-IOV). The VM must be stopped and deallocated to change it.']] }], 'Save')]), t: 'btn:Save', say: 'Turn on **Accelerated networking**. It cuts latency, jitter and CPU use, at no extra charge for the feature.' },
      { sc: vm('Network settings', [note('Accelerated networking is **enabled**.', 'ok')]), t: 'menu:Availability + scaling', say: 'Next, where do the two VMs sit?' },
      { sc: vm('Availability + scaling', [form([{ f: [sel('Proximity placement group', 'ppg-trading (zone 1)', 'Puts resources physically close. It cannot span zones, so it trades resilience for latency.')] }], 'Save')]), t: 'btn:Save', say: 'A **proximity placement group** keeps the app and database VMs in the same place. Use it only when microseconds matter.' },
      { sc: vm(OV), say: 'For users far away, use a different tool: a closer region, or **Front Door** caching at the edge.', toast: '✅ **VM updated**' },
    ],
  },

  'arc-net-security': {
    title: 'Protect a public endpoint with DDoS and close PaaS with Private Link',
    steps: [
      { sc: pip(OV), t: 'menu:DDoS protection', say: 'This public IP fronts your shop. Azure already filters basic floods for free; now decide whether you need more.' },
      { sc: pip('DDoS protection', [form([{ f: [['Protection type', 'Network|*IP|Disable', 'r', 'IP protection covers one public IP. Network protection covers a whole VNet and adds rapid response support and cost protection.']] }], 'Save')]), t: 'btn:Save', say: 'With one public IP, **IP protection** is the lean choice. Dozens of them, or you need rapid response support: choose **Network protection**.' },
      ...find('Storage accounts', 'Storage accounts', 'storage', 'Now the data side: the app should reach storage privately.'),
      { sc: st(OV), t: 'menu:Configuration', say: 'Open the account. Keep a private path and close the public one.' },
      { sc: st('Configuration', [note('Create a **private endpoint** (with the privatelink DNS zone), then set **Public network access** to **Disabled**.', 'info'), form([{ f: [['Public network access', 'Enabled from all networks|*Disabled', 'r']] }], 'Save')]), t: 'btn:Save', say: 'Private Link gives the service an IP in your network. Then disable public access, after DNS resolves correctly.', toast: '✅ **Configuration saved**' },
    ],
  },

  'arc-net-loadbalance': {
    title: 'Set up global HTTP routing with Front Door and WAF',
    steps: [
      ...find('Front Door and CDN profiles', 'Front Door and CDN profiles', 'fd', 'Users on three continents reach a web app in two regions. That is a **global HTTP** problem.'),
      ...wizard('Create a Front Door profile', ['Front Door and CDN profiles'], ['Basics', 'Review + create'], [
        { tab: 0, groups: [proj(RG), { h: 'Profile details', f: [txt('Name', 'afd-shop'), ['Tier', 'Standard|*Premium', 'r', 'Premium adds Microsoft managed WAF rules, bot protection and Private Link to origins.'], txt('Endpoint name', 'shop'), sel('Origin type', 'App service')] }], say: 'Choose **Premium** because you need managed WAF rules and a private connection to the origin.' },
        { tab: 1, groups: [{ f: [ro('Tier', 'Premium'), ro('Origins', 'app-shop-weu, app-shop-eus')] }], say: 'Review and create.' },
      ]),
      done('afd-shop', 'Front Door is up. Now set how it picks a region.', RG),
      { sc: afd(OV), t: 'menu:Origin groups', say: 'Open **Origin groups**: health probes and routing live here.' },
      { sc: afd('Origin groups', [tbl(['Origin', 'Priority', 'Weight'], [['app-shop-weu', '1', '1000'], ['app-shop-eus', '1', '1000']], 'og-shop'), note('Equal priority and weight means latency-based routing across healthy origins. Priority 2 makes a passive standby.', 'info')]), say: 'For a VM tier **inside** a region, add a Load Balancer (TCP/UDP) or Application Gateway (HTTP) behind it.', toast: '✅ **Front Door configured**' },
    ],
  },
};
