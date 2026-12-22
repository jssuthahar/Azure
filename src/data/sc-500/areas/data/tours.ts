/**
 * SC-500 "data" area: guided walkthroughs of the new Azure portal (and the
 * Microsoft Entra admin center for Private Access). Blade names, field labels
 * and their order follow the current portals; screens are simplified.
 * Education only; nothing here talks to Azure. Ids start sec-.
 */
import { find, list, wizard, wiz, done, proj, summary, resOf, form, note, tbl, sel, txt, ro, pane, type Tour, type Menu } from '../../../az-104/tour-kit';

const RG = 'rg-sec-prod';
const IAM = 'Access control (IAM)';

/* ---------------------------------------------------------------- storage */
const ST_MENU: Menu = ['Overview', 'Activity log', 'Tags', IAM, 'Storage browser', ['Data storage', ['Containers', 'File shares']], ['Security + networking', ['Networking', 'Access keys', 'Shared access signature', 'Encryption', 'Microsoft Defender for Cloud']], ['Settings', ['Configuration', 'Endpoints', 'Locks']], ['Monitoring', ['Diagnostic settings']]];
const st = resOf({ title: 'stfabrikaminvoice', type: 'Storage account', i: 'storage', menu: ST_MENU, crumbs: [RG], cmds: ['Open in Explorer', 'Delete', 'Move', 'Refresh'], ess: [['Resource group', RG], ['Location', 'East US'], ['Performance', 'Standard'], ['Replication', 'Zone-redundant storage (ZRS)'], ['Account kind', 'StorageV2 (general purpose v2)']] });
const CT_MENU: Menu = ['Overview', IAM, ['Settings', ['Shared access tokens', 'Access policy', 'Properties']]];
const ct = resOf({ title: 'invoices', type: 'Container', i: 'container', menu: CT_MENU, crumbs: [RG, 'stfabrikaminvoice', 'Containers'], cmds: ['Upload', 'Refresh', 'Delete'] });

/* ------------------------------------------------------------------ SQL */
const SQL_MENU: Menu = ['Overview', 'Activity log', IAM, 'Tags', ['Settings', ['Microsoft Entra ID', 'SQL databases', 'Properties', 'Locks']], ['Security', ['Networking', 'Microsoft Defender for Cloud', 'Auditing', 'Identity', 'Transparent data encryption']]];
const sql = resOf({ title: 'sql-fabrikam-orders', type: 'SQL server', i: 'sql', menu: SQL_MENU, crumbs: [RG], cmds: ['Set server firewall', 'Delete', 'Refresh'], ess: [['Server name', 'sql-fabrikam-orders.database.windows.net'], ['Status', 'Available'], ['Microsoft Entra admin', 'sg-sql-admins'], ['Location', 'East US']] });

/* ----------------------------------------------------- Defender for Cloud */
const MDC_MENU: Menu = ['Overview', ['General', ['Recommendations', 'Security alerts', 'Attack path analysis']], ['Management', ['Environment settings', 'Security solutions', 'Workflow automation']]];
const mdc = resOf({ title: 'Microsoft Defender for Cloud', type: 'Defender for Cloud', i: 'defender', menu: MDC_MENU, crumbs: [] });

/* -------------------------------------------------- network manager + wan */
const AVNM_MENU: Menu = ['Overview', IAM, ['Settings', ['Network groups', 'Configurations', 'Deployments', 'Properties']]];
const avnm = resOf({ title: 'avnm-contoso', type: 'Network manager', i: 'vnet', menu: AVNM_MENU, crumbs: [RG], cmds: ['Delete', 'Refresh'], ess: [['Scope', 'Contoso (management group)'], ['Features', 'Security admin, Connectivity'], ['Location', 'East US']] });
const WAN_MENU: Menu = ['Overview', IAM, ['Connectivity', ['Hubs', 'VPN sites', 'User VPN configurations', 'Virtual network connections']], ['Settings', ['Properties', 'Locks']]];
const wan = resOf({ title: 'vwan-contoso', type: 'Virtual WAN', i: 'wan', menu: WAN_MENU, crumbs: [RG], cmds: ['Delete', 'Refresh'], ess: [['Type', 'Standard'], ['Hubs', '1'], ['Branch-to-branch', 'Allowed']] });
const HUB_MENU: Menu = ['Overview', ['Connectivity', ['VPN (Site to site)', 'User VPN (Point to site)', 'Virtual network connections']], ['Routing', ['Route Tables', 'Routing intent and routing policies']], ['Security', ['Azure Firewall and Firewall Manager']]];
const hub = resOf({ title: 'hub-eastus', type: 'Virtual hub', i: 'wan', menu: HUB_MENU, crumbs: [RG, 'vwan-contoso'], ess: [['Address space', '10.100.0.0/23'], ['Region', 'East US'], ['Hub status', 'Succeeded']] });

/* ---------------------------------------------------------- Private Link */
const PLS_MENU: Menu = ['Overview', ['Settings', ['Properties', 'Private endpoint connections', 'Access security', 'Outbound settings']]];
const pls = resOf({ title: 'pls-orders', type: 'Private Link service', i: 'pe', menu: PLS_MENU, crumbs: [RG], cmds: ['Delete', 'Refresh'], ess: [['Alias', 'pls-orders.3f0c.eastus.azure.privatelinkservice'], ['Load balancer', 'lb-orders (internal, Standard)'], ['Visibility', 'Restricted by subscription']] });

/* -------------------------------------------------------- Azure Firewall */
const FW_MENU: Menu = ['Overview', IAM, ['Settings', ['Configuration', 'Firewall policy', 'Public IP configuration', 'Properties']], ['Monitoring', ['Logs', 'Metrics']]];
const fw = resOf({ title: 'afw-hub', type: 'Firewall', i: 'nsg', menu: FW_MENU, crumbs: [RG], cmds: ['Delete', 'Refresh'], ess: [['SKU', 'Premium'], ['Firewall policy', 'afwp-hub'], ['Private IP', '10.0.2.4'], ['Virtual network', 'vnet-hub']] });
const FWP_MENU: Menu = ['Overview', ['Settings', ['Rules', 'DNS', 'TLS inspection', 'IDPS', 'Threat intelligence', 'Web categories', 'Properties']]];
const fwp = resOf({ title: 'afwp-hub', type: 'Firewall Policy', i: 'nsg', menu: FWP_MENU, crumbs: [RG], ess: [['Tier', 'Premium'], ['Parent policy', 'None'], ['Associated firewalls', 'afw-hub']] });

/* -------------------------------------------------------- Network Watcher */
const NW_MENU: Menu = ['Overview', ['Monitoring', ['Topology', 'Connection monitor']], ['Network diagnostic tools', ['IP flow verify', 'NSG diagnostics', 'Next hop', 'Effective security rules', 'VPN troubleshoot', 'Packet capture', 'Connection troubleshoot']], ['Logs', ['Flow logs', 'Traffic analytics']]];
const nw = resOf({ title: 'Network Watcher', type: 'Network Watcher', i: 'monitor', menu: NW_MENU, crumbs: [] });
const VM_MENU: Menu = ['Overview', IAM, ['Networking', ['Network settings']], ['Help', ['Effective security rules']]];
const vmWeb = resOf({ title: 'web01', type: 'Virtual machine', i: 'vm', menu: VM_MENU, crumbs: ['rg-net-sec'], ess: [['Status', 'Running'], ['Private IP address', '10.20.1.4'], ['Virtual network/subnet', 'vnet-app/snet-web']] });

/* ------------------------------------------------------ Entra (GSA) admin */
const GSA_MENU: Menu = ['Overview', ['Connect', ['Traffic forwarding', 'Connectors', 'Client download']], ['Applications', ['Quick access', 'Enterprise applications']], ['Secure', ['Security profiles']]];
const gsa = resOf({ title: 'Global Secure Access', type: 'Microsoft Entra admin center', i: 'entra', menu: GSA_MENU, crumbs: ['Entra ID'] });

export const TOURS: Record<string, Tour> = {
  'sec-storage-entra-access': {
    title: 'Give an app data access with Microsoft Entra ID and switch the account keys off',
    steps: [
      { sc: st('Overview'), t: `menu:${IAM}`, say: 'Open the storage account and select **Access control (IAM)**. The invoice app should sign in with its **managed identity**, not with an account key.' },
      { sc: st(IAM, [tbl(['Role', 'Type', 'Scope'], [['Owner', 'Built-in', 'Subscription (inherited)']], 'Role assignments', ['+ Add', 'Check access', 'Refresh']), note('**Owner** manages the account but isn\'t a data role. It can\'t read blobs through Microsoft Entra ID.', 'warn')]), t: 'cmd:+ Add', say: 'Select **+ Add → Add role assignment**.' },
      { sc: st(IAM), t: 'btn:Review + assign', say: 'Pick **Storage Blob Data Reader**, assign it to the app\'s **managed identity** and scope it to this account. Use a narrower scope, such as one container, when you can.', pane: pane('Add role assignment', [{ f: [sel('Role', 'Storage Blob Data Reader'), ['Assign access to', 'User, group, or service principal|*Managed identity', 'r'], sel('Members', 'app-invoices (App Service)'), ro('Scope', 'stfabrikaminvoice')] }], ['Review + assign', 'Cancel']) },
      { sc: st('Configuration', [form([{ f: [['Secure transfer required', '*Enabled|Disabled', 'r'], ['Allow Blob anonymous access', 'Enabled|*Disabled', 'r'], ['Allow storage account key access', 'Enabled|*Disabled', 'r', 'Requests signed with the account keys, account SAS and service SAS are refused. Microsoft Entra ID and user delegation SAS keep working.'], ['Default to Microsoft Entra authorization in the Azure portal', '*Enabled|Disabled', 'r'], sel('Minimum TLS version', 'Version 1.2')] }], 'Save')]), t: 'btn:Save', say: 'Once the apps use Entra ID, open **Configuration** and set **Allow storage account key access** to **Disabled**. A leaked key is now worthless. This is also what lets Conditional Access protect the account.' },
      { sc: ct('Shared access tokens', [form([{ f: [['Signing method', 'Account key|*User delegation key', 'r', 'Signed with your Microsoft Entra credentials. It lasts at most 7 days.'], sel('Stored access policy', 'None'), ['Permissions', '*Read|Add|Create|Write|Delete|*List', 'c'], txt('Expiry', '2 days from now'), ['Allowed protocols', '*HTTPS only|HTTPS and HTTP', 'r']] }], 'Generate SAS token and URL')]), t: 'btn:Generate SAS token and URL', say: 'When a SAS is the only option, choose **User delegation key**. Account key and stored access policies are greyed out now, because both depend on the key you just disabled.' },
      { sc: st('Microsoft Defender for Cloud', [note('Defender for Storage flags requests that use a **leaked or overly permissive SAS** from an unusual place.', 'info')]), say: 'Identity is the first layer. The next lesson adds the firewall and Defender for Storage on top.' },
    ],
  },

  'sec-storage-firewall-defender': {
    title: 'Restrict the storage firewall, then turn on Defender for Storage',
    steps: [
      { sc: st('Overview'), t: 'menu:Networking', say: 'Open **Security + networking → Networking**.' },
      { sc: st('Networking', [form([{ h: 'Firewalls and virtual networks', f: [['Public network access', 'Enabled from all networks|*Enabled from selected virtual networks and IP addresses|Disabled', 'r']] }, { h: 'Virtual networks', f: [ro('vnet-app / snet-app', 'Endpoint status: **Enabled** (Microsoft.Storage)')] }, { h: 'Firewall', f: [txt('Address range', '198.51.100.0/24', 'Public IPv4 only. No private ranges.')] }, { h: 'Exceptions', f: [['Exceptions', '*Allow Azure services on the trusted services list to access this storage account', 'c']] }], 'Save')]), t: 'btn:Save', say: 'Select **selected virtual networks and IP addresses**. That sets the default action to **Deny**. Add the app subnet and the office range, keep the trusted services exception, and **Save**.' },
      { sc: st('Microsoft Defender for Cloud', [note('Defender for Storage is **Off** on this account.', 'warn'), form([{ f: [['Microsoft Defender for Storage', 'On|*Off', 'r']] }], 'Save')]), t: 'menu:Microsoft Defender for Cloud', say: 'Now open **Microsoft Defender for Cloud** on the account. It shows whether the plan is on.' },
      { sc: mdc('Environment settings', [tbl(['Plan', 'Status', 'Monitoring coverage'], [['Storage', 'On', 'Full']], 'Defender plans', ['Save', 'Settings'])]), t: 'cmd:Settings', say: 'The plan is set per subscription or per storage account in **Environment settings**. Subscription-wide covers every account, new ones too, and you can exclude individual accounts.' },
      { sc: mdc('Environment settings'), t: 'btn:Apply', say: 'In **Settings** keep **Activity monitoring** on, tick **Malware scanning** (priced per GB, so set a **monthly cap**) and **Sensitive data threat detection**. Send scan results to **Event Grid** to auto-delete or quarantine a bad blob.', pane: pane('Defender for Storage settings', [{ f: [['Activity monitoring', '*Activity monitoring', 'c'], ['On-upload malware scanning', '*On-upload malware scanning', 'c'], txt('Monthly cap per storage account (GB)', '1000'), ['Sensitive data threat detection', '*Sensitive data threat detection', 'c'], sel('Send scan results to', 'Event Grid topic: evgt-malware')] }], ['Apply', 'Cancel']) },
      { sc: mdc('Environment settings', [tbl(['Plan', 'Status', 'Monitoring coverage'], [['Storage', 'On', 'Full (malware scanning, sensitive data)']], 'Defender plans')]), say: 'Alerts such as an upload with malware or a download from a Tor exit node appear in **Security alerts**. The firewall stops who can connect; Defender watches what the allowed callers do.', toast: '✅ **Defender for Storage updated**' },
    ],
  },

  'sec-sql-security-auditing': {
    title: 'Lock down an Azure SQL logical server and turn on auditing',
    steps: [
      { sc: sql('Overview'), t: 'menu:Networking', say: 'Open the SQL server. Under **Security → Networking** decide who can even reach the server.' },
      { sc: sql('Networking', [form([{ h: 'Public access', f: [['Public network access', 'Disable|*Selected networks', 'r'], ['Allow Azure services and resources to access this server', 'Allow Azure services and resources to access this server', 'c', 'Leaves the door open to every Azure customer\'s resources. Leave it off.']] }, { h: 'Firewall rules', f: [txt('Rule name', 'office'), txt('Start IP', '198.51.100.10'), txt('End IP', '198.51.100.20')] }], 'Save')]), t: 'btn:Save', say: 'Use **Selected networks** with a narrow IP rule, or **Disable** public access and use a private endpoint. Leave **Allow Azure services** off unless you need it.' },
      { sc: sql('Microsoft Entra ID', [form([{ f: [ro('Microsoft Entra admin', 'sg-sql-admins (group)'), ['Support only Microsoft Entra authentication for this server', '*Support only Microsoft Entra authentication for this server', 'c', 'Disables SQL logins and passwords.']] }], 'Save')]), t: 'btn:Save', say: 'Under **Settings → Microsoft Entra ID** set a group as the **Microsoft Entra admin** and tick **Support only Microsoft Entra authentication**. SQL logins stop working, so no password can leak.' },
      { sc: sql('Transparent data encryption', [form([{ f: [['Transparent data encryption', '*Service-managed key|Customer-managed key', 'r', 'On by default for new databases.'], ['Encryption status', '*On', 'r']] }], 'Save')]), t: 'menu:Auditing', say: '**Transparent data encryption** already encrypts data at rest with a service-managed key. Choose a customer-managed key in Key Vault if policy demands it. Now open **Auditing**.' },
      { sc: sql('Auditing', [form([{ f: [['Enable Azure SQL Auditing', 'On|*On', 'r'], ['Audit log destination', '*Storage|*Log Analytics|Event Hub', 'c'], sel('Log Analytics workspace', 'law-security'), ['Auditing of Microsoft support operations', 'Auditing of Microsoft support operations', 'c']] }, { p: 'A server-level policy applies to every database on the server, including new ones.' }], 'Save')]), t: 'btn:Save', say: 'Turn **Auditing** on at the **server level** and pick **Log Analytics** (and storage for retention). One server policy covers every database, existing and new.' },
      { sc: sql('Microsoft Defender for Cloud', [note('Defender for SQL: **On**. Vulnerability assessment baselines and Advanced Threat Protection alerts are active.', 'ok')]), say: 'Auditing records what happened; **Defender for SQL** warns about injection and odd sign-ins. That\'s the next lesson.', shell: ['$ az sql server update -g rg-sec-prod -n sql-fabrikam-orders --enable-public-network false', '$ az sql server ad-only-auth enable -g rg-sec-prod -n sql-fabrikam-orders', '$ az sql server audit-policy update -g rg-sec-prod -n sql-fabrikam-orders --state Enabled --lats Enabled --lawri <workspace-id>'] },
    ],
  },

  'sec-defender-databases': {
    title: 'Enable Defender for Databases at subscription scope',
    steps: [
      ...find('defender for cloud', 'Microsoft Defender for Cloud', 'defender', 'Search for **Microsoft Defender for Cloud**.'),
      { sc: mdc('Environment settings', [tbl(['Provider', 'Defender plans'], [['Contoso Production', 'Azure subscription', '4 of 13 plans on']], 'Environment settings')]), t: 'row:Contoso Production', say: 'Open **Environment settings** and select the subscription.' },
      { sc: mdc('Environment settings', [tbl(['Plan', 'Pricing', 'Status'], [['Servers', 'Plan 2', 'On'], ['App Service', 'Per instance', 'On'], ['Databases', 'Per resource type', 'Off'], ['Storage', 'Per storage account', 'On']], 'Defender plans', ['Settings and monitoring', 'Save'])]), t: 'row:Databases', say: 'On **Defender plans** find **Databases**. It\'s **Off**, so SQL injection and brute-force sign-ins go unseen.' },
      { sc: mdc('Environment settings'), t: 'btn:Confirm', say: 'Switch it **On** and choose **Select types**. Four protections sit under this one plan, each priced separately: **Azure SQL Databases**, **SQL servers on machines**, **Open-source relational databases** (PostgreSQL, MySQL, MariaDB) and **Azure Cosmos DB**.', pane: pane('Select resource types', [{ f: [['Azure SQL Databases', '*Azure SQL Databases', 'c'], ['SQL servers on machines', '*SQL servers on machines', 'c'], ['Open-source relational databases', '*Open-source relational databases', 'c'], ['Azure Cosmos DB', '*Azure Cosmos DB', 'c']] }], ['Confirm', 'Cancel']) },
      { sc: mdc('Environment settings', [tbl(['Plan', 'Pricing', 'Status'], [['Databases', 'Per resource type', 'On']], 'Defender plans', ['Save'])]), t: 'cmd:Save', say: 'Select **Save**. Existing and new databases in the subscription are now covered, with no agent for the PaaS services.' },
      { sc: mdc('Security alerts', [tbl(['Severity', 'Alert', 'Resource'], [['High', 'Potential SQL injection', 'sql-fabrikam-orders / orders'], ['Medium', 'Suspicious sign-in from an unusual location', 'sql-fabrikam-orders'], ['Medium', 'Brute-force attack on PostgreSQL server', 'pg-fabrikam-reports']], 'Security alerts')]), say: 'Alerts land in **Security alerts**, and you can stream them to Microsoft Sentinel or email an owner. SQL also gets **vulnerability assessment** findings from this plan.', toast: '✅ **Defender plans updated**' },
    ],
  },

  'sec-vnm-security-admin-rule': {
    title: 'Create and deploy a security admin rule with Azure Virtual Network Manager',
    steps: [
      { sc: avnm('Overview'), t: 'menu:Network groups', say: 'Open the **network manager** (scope: the Contoso management group, feature: **Security admin**). Start with **Network groups**.' },
      { sc: avnm('Network groups', [tbl(['Membership type', 'Members'], [['ng-prod', 'Dynamic', '12 virtual networks']], 'Network groups', ['+ Create'])]), t: 'menu:Configurations', say: '**ng-prod** uses **dynamic membership** (tag Env = prod), so a new production VNet joins on its own. Now go to **Configurations**.' },
      { sc: avnm('Configurations', [tbl(['Type', 'Deployment status'], [], 'Configurations', ['+ Create'])]), t: 'cmd:+ Create', say: 'Select **+ Create → Security admin configuration**.' },
      { sc: wiz('Create a security admin configuration', ['avnm-contoso'], ['Basics', 'Rule collections', 'Tags', 'Review + create'], 1, [{ h: 'Rule collection: block-admin-ports', f: [sel('Target network groups', 'ng-prod')] }, { h: 'Rule: deny-rdp-ssh-from-internet', f: [txt('Priority *', '10'), sel('Action *', 'Deny', 'Allow, Always allow or Deny'), ['Direction', '*Inbound|Outbound', 'r'], sel('Protocol', 'Tcp'), sel('Source type', 'Service tag: Internet'), sel('Destination', 'Any'), txt('Destination port', '22, 3389')] }]), t: 'tab:Review + create', say: 'Add a **rule collection** aimed at **ng-prod**, then a rule: **Deny**, inbound, TCP 22 and 3389 from the **Internet** service tag. Priority runs 1 to 4096, lowest first. **Deny** and **Always allow** end evaluation before any NSG sees the packet.' },
      { sc: avnm('Configurations', [tbl(['Type', 'Deployment status'], [['sec-baseline', 'Security admin', 'Not deployed']], 'Configurations')]), t: 'menu:Deployments', say: 'Saving a configuration doesn\'t apply it. Open **Deployments**.' },
      { sc: avnm('Deployments', [tbl(['Configuration', 'Regions', 'Status'], [['sec-baseline', 'East US', 'Deployed']], 'Deployments', ['+ Deploy configuration']), note('Rules apply per **region** and take a short time to reach resources (eventual consistency). A team\'s NSG that allows RDP from the internet no longer matters: the admin rule denies it first.', 'info')]), say: '**Deploy configuration**, tick the type **Security admin**, select the **East US** region. Only one security admin configuration can be active per region for a network manager.', toast: '✅ **Deployment started**' },
    ],
  },

  'sec-vwan-vpn-security': {
    title: 'Secure a Virtual WAN hub and a User VPN',
    steps: [
      { sc: wan('Overview'), t: 'menu:User VPN configurations', say: 'Open the **Virtual WAN**. First decide how remote users prove who they are: **User VPN configurations**.' },
      { sc: wan('User VPN configurations', [tbl(['Tunnel type', 'Authentication'], [], 'User VPN configurations', ['+ Create user VPN config'])]), t: 'cmd:+ Create user VPN config', say: 'Select **+ Create user VPN config**.' },
      { sc: wiz('Create new User VPN configuration', ['vwan-contoso'], ['Basics', 'Azure Active Directory', 'Tags', 'Review + create'], 0, [{ f: [txt('Configuration name *', 'uvpn-entra'), ['Tunnel type', 'IKEv2|*OpenVPN|IKEv2 and OpenVPN', 'r', 'Microsoft Entra authentication needs OpenVPN.'], ['Authentication method', 'Azure certificate|RADIUS-based authentication|*Microsoft Entra ID', 'r']] }]), t: 'btn:Review + create', say: 'Choose **OpenVPN** and **Microsoft Entra ID** as the authentication method. Users sign in with MFA and Conditional Access applies, which a shared certificate can\'t do.' },
      { sc: hub('Overview'), t: 'menu:Routing intent and routing policies', say: 'Now the hub. Open **hub-eastus → Routing intent and routing policies**. A hub can be **secured** with Azure Firewall.' },
      { sc: hub('Routing intent and routing policies', [form([{ f: [sel('Private traffic', 'Azure Firewall', 'Branch, VNet and inter-hub traffic'), sel('Next hop resource (private)', 'afw-hub'), sel('Internet traffic', 'Azure Firewall'), sel('Next hop resource (internet)', 'afw-hub')] }], 'Save'), note('One private and one internet policy per hub, each with a single next hop. Routing intent replaces hand-built route tables.', 'info')]), t: 'btn:Save', say: 'Set **Private traffic** and **Internet traffic** policies to **Azure Firewall**. Every branch-to-VNet and VNet-to-VNet flow is now inspected. Each hub needs its own firewall.' },
      { sc: hub('User VPN (Point to site)', [form([{ f: [sel('User VPN configuration', 'uvpn-entra'), txt('Gateway scale units', '1 scale unit - 500 Mbps'), txt('Address pool for clients', '172.16.100.0/24'), txt('Custom DNS servers', '10.100.1.4')] }], 'Edit')]), say: 'Attach **uvpn-entra** to the hub\'s User VPN gateway. For site-to-site, set a custom **IPsec/IKE policy** and a long random pre-shared key on each VPN connection.', toast: '✅ **Hub updated**' },
    ],
  },

  'sec-entra-private-access': {
    title: 'Replace the VPN with Microsoft Entra Private Access',
    steps: [
      { sc: gsa('Connectors', [tbl(['Connector group', 'Connectors', 'Status'], [['cg-datacenter', '2', 'Active']], 'Connector groups', ['+ New connector group', 'Download connector service']), note('The **private network connector** sits inside the datacenter and makes **outbound** connections on 80 and 443 only. No inbound ports.', 'info')]), t: 'menu:Quick access', say: 'In the Microsoft Entra admin center open **Global Secure Access → Connect → Connectors**. A connector group with an active connector is the bridge to your private network. Next, **Quick access**.' },
      { sc: gsa('Quick access', [form([{ h: 'Quick access', f: [txt('Name', 'Quick access'), sel('Connector group', 'cg-datacenter')] }, { h: 'Application segments', f: [ro('10.20.0.0/16', 'TCP, UDP · all ports except 53'), ro('dc01.contoso.local', 'FQDN · TCP 389, 445')] }, { h: 'Private DNS', f: [['Enable Private DNS', '*Enable Private DNS', 'c'], txt('DNS suffix', 'contoso.local')] }], 'Save')]), t: 'btn:Save', say: '**Quick access** is the VPN replacement: add the IP ranges and FQDNs users reach today, plus the **private DNS suffix**. Use it as a first step, then narrow things down.' },
      { sc: gsa('Enterprise applications', [tbl(['Application', 'Segments', 'Assigned'], [['Finance SQL', '10.20.5.10:1433', 'sg-finance']], 'Enterprise applications', ['+ New application'])]), t: 'row:Finance SQL', say: '**Per-app access** is where least privilege lives. Create an enterprise application for one resource (10.20.5.10, TCP 1433) and assign only **sg-finance**.' },
      { sc: gsa('Enterprise applications', [form([{ h: 'Conditional Access policy: finance-sql-mfa', f: [sel('Target resources', 'Finance SQL (Global Secure Access app)'), sel('Users', 'sg-finance'), sel('Grant', 'Require multifactor authentication'), sel('Enable policy', 'On')] }], 'Save')]), t: 'btn:Save', say: 'Because it\'s an app, a **Conditional Access** policy can require MFA or a compliant device for just this resource. A VPN can\'t do that.' },
      { sc: gsa('Traffic forwarding', [tbl(['Profile', 'Policy state'], [['Microsoft 365 traffic profile', 'Disabled'], ['Private access profile', 'Enabled'], ['Internet access profile', 'Disabled']], 'Traffic forwarding profiles'), note('Users need the **Global Secure Access client** on Windows, macOS, Android or iOS, and a Microsoft Entra Private Access or Entra Suite license.', 'info')]), say: 'Last switch: enable the **Private access profile** under **Traffic forwarding**. The client now sends only the matching traffic through the service edge to the connector.', toast: '✅ **Private access profile enabled**' },
    ],
  },

  'sec-private-link-service': {
    title: 'Publish your own service with Private Link and approve a connection',
    steps: [
      ...find('private link', 'Private Link', 'pe', 'Search for **Private Link**.'),
      ...wizard('Create private link service', ['Private link center'], ['Basics', 'Outbound settings', 'Access security', 'Tags', 'Review + create'], [
        { tab: 1, groups: [{ f: [sel('Load balancer *', 'lb-orders', 'Standard SKU only. Basic isn\'t supported.'), sel('Load balancer frontend IP address *', 'fe-orders (10.60.1.10)'), sel('Source NAT subnet *', 'snet-pls (10.60.9.0/24)'), ['Enable TCP proxy V2', 'Yes|*No', 'r'], ['Private IP address settings', '*Dynamic|Static', 'r']] }], say: 'The service sits behind a **Standard load balancer** frontend. **Source NAT subnet** supplies the NAT IPs that consumer traffic appears to come from, so address ranges can overlap. Each NAT IP adds about 64k connections per backend VM.' },
        { tab: 2, groups: [{ f: [['Who can request access to your service?', 'Role-based access control only|*Restricted by subscription|Anyone with your alias', 'r'], sel('Subscription', 'Contoso Partner (auto-approve)')] }], say: '**Visibility** decides who can even find the service. **Restricted by subscription** lists the subscriptions allowed to request a connection, and the ones you also tick are **auto-approved**.' },
        { tab: 4, groups: summary([['Name', 'pls-orders'], ['Load balancer', 'lb-orders (Standard)'], ['Visibility', 'Restricted by subscription'], ['Alias', 'Generated after creation']]), say: 'Review and **Create**. Azure generates a globally unique **alias** to share with consumers.' },
      ]),
      done('pls-orders', 'The service is published. Consumers create a private endpoint in their own VNet that points at the alias.', RG),
      { sc: pls('Private endpoint connections', [tbl(['Connection state', 'Private endpoint', 'Subscription'], [['pe-partner-orders', 'Pending', 'pe-partner-orders', 'Contoso Partner']], 'Private endpoint connections', ['Approve', 'Reject', 'Remove'])]), t: 'cmd:Approve', say: 'A partner asked for a connection and it\'s **Pending**. Only **approved** connections can send traffic. Select it and **Approve** (or Reject).', toast: '✅ **Connection approved**' },
    ],
  },

  'sec-azure-firewall': {
    title: 'Deploy Azure Firewall Premium and write a policy',
    steps: [
      ...find('firewalls', 'Firewalls', 'nsg', 'Search for **Firewalls**.'),
      ...wizard('Create a firewall', ['Firewalls'], ['Basics', 'Tags', 'Review + create'], [
        { tab: 0, groups: [proj(RG), { h: 'Instance details', f: [txt('Name *', 'afw-hub'), sel('Region *', '(US) East US'), ['Firewall SKU', 'Basic|Standard|*Premium', 'r', 'Premium adds TLS inspection, IDPS and URL filtering.'], sel('Firewall management', 'Use a Firewall Policy to manage this firewall'), sel('Firewall policy *', 'afwp-hub (Premium)'), ['Choose a virtual network', '*Use existing|Create new', 'r'], sel('Virtual network', 'vnet-hub'), ro('Subnet', 'AzureFirewallSubnet (/26 or larger)'), sel('Public IP address *', 'pip-afw-hub')] }], say: 'Pick the **Premium** SKU and a **firewall policy**. The firewall needs a subnet named exactly **AzureFirewallSubnet** (/26 or larger) and a **Standard** public IP.' },
        { tab: 2, groups: summary([['SKU', 'Premium'], ['Policy', 'afwp-hub'], ['Subnet', 'AzureFirewallSubnet']]), say: 'Review and **Create**. Standard to Premium is an in-place upgrade; Premium to Standard needs a redeploy.' },
      ]),
      done('afw-hub', 'The firewall has a private IP, 10.0.2.4. Next, the rules live in the policy.', RG),
      { sc: fwp('Rules', [tbl(['Priority', 'Type', 'Action'], [['rcg-default', '300', 'Rule collection group', ''], ['  DNAT: publish-web', '100', 'DNAT', 'Dnat'], ['  Network: allow-dns', '200', 'Network', 'Allow'], ['  Application: allow-updates', '300', 'Application', 'Allow']], 'Rule collection groups', ['+ Add a rule collection'])]), t: 'cmd:+ Add a rule collection', say: 'In **afwp-hub → Rules** the order is fixed: **DNAT** rules first, then **network** rules, then **application** rules. Rule collection groups set priority between collections.' },
      { sc: fwp('Rules'), t: 'btn:Add', say: 'An **application rule** allows outbound HTTPS to named FQDNs, such as `*.windowsupdate.com`. Anything no rule allows is **denied by default**. With Premium you can also match **URL paths** and **web categories**.', pane: pane('Add a rule collection', [{ f: [txt('Name', 'allow-updates'), sel('Rule collection type', 'Application'), sel('Priority', '300'), ['Action', '*Allow|Deny', 'r'], txt('Source', '10.1.0.0/16, 10.2.0.0/16'), txt('Protocol', 'https:443'), txt('Destination (FQDN)', '*.windowsupdate.com, *.microsoft.com')] }], ['Add', 'Cancel']) },
      { sc: fwp('TLS inspection', [form([{ f: [['TLS inspection', '*Enabled|Disabled', 'r'], sel('Managed identity', 'mi-firewall'), sel('Key vault', 'kv-security'), sel('Certificate', 'afw-intermediate-ca', 'Intermediate CA, RSA 2048 or larger, in Key Vault')] }], 'Save'), note('Clients must trust the CA that signed the certificate, or users see browser warnings.', 'warn')]), t: 'menu:IDPS', say: '**TLS inspection** decrypts outbound HTTPS to inspect it, using an **intermediate CA certificate in Key Vault**. Then turn on **IDPS**.' },
      { sc: fwp('IDPS', [form([{ f: [['IDPS mode', 'Off|Alert|*Alert and deny', 'r', 'Start with Alert while you tune, then Alert and deny.']] }], 'Apply')]), say: 'Set **IDPS** to **Alert and deny**. Last piece: a route table with 0.0.0.0/0 and next hop **Virtual appliance 10.0.2.4** on each spoke, so traffic actually reaches the firewall.', toast: '✅ **Policy updated**' },
    ],
  },

  'sec-network-watcher-nsg-diagnostics': {
    title: 'Prove which NSG rule blocks traffic with Network Watcher',
    steps: [
      { sc: nw('Overview'), t: 'menu:NSG diagnostics', say: 'Open **Network Watcher → Network diagnostic tools**. **NSG diagnostics** tests one flow against every NSG on the path and shows each decision.' },
      { sc: nw('NSG diagnostics', [form([{ f: [['Target resource type', '*Virtual machine|Virtual machine scale set|Application gateway', 'r'], sel('Virtual machine *', 'web01'), ['Direction', '*Inbound|Outbound', 'r'], sel('Protocol', 'TCP'), sel('Source type', 'IPv4 address/CIDR'), txt('Source IPv4 address', '203.0.113.10'), txt('Destination', '10.20.1.4'), txt('Destination port', '443')] }], 'Check')]), t: 'btn:Check', say: 'Describe the flow: inbound TCP from 203.0.113.10 to web01 on 443. Select **Check**.' },
      { sc: nw('NSG diagnostics', [note('Traffic status: **Denied**', 'bad'), tbl(['Applied NSG', 'Level', 'Rule', 'Result'], [['nsg-snet-web', 'Subnet', 'Allow-HTTPS-to-web (200)', 'Allow'], ['nsg-web01', 'Network interface', 'DenyAllInBound (65500)', 'Deny']], 'Evaluation, in order')]), t: 'menu:Effective security rules', say: 'The subnet NSG allows it, then the NIC NSG denies it at **DenyAllInBound**. One tool, both NSGs, the exact rule. Now the full rule set.' },
      { sc: nw('Effective security rules', [form([{ f: [sel('Subscription', 'Contoso Production'), sel('Resource group', 'rg-net-sec'), sel('Virtual machine', 'web01'), sel('Network interface', 'nic-web01')] }], 'Select')]), t: 'btn:Select', say: 'Under **Effective security rules** pick the VM and its NIC. You see every inbound and outbound rule from every NSG that applies, including the defaults, and **Download** gives you a CSV for auditors.' },
      { sc: nw('IP flow verify', [form([{ f: [sel('Virtual machine *', 'web01'), ['Direction', '*Inbound|Outbound', 'r'], txt('Local port *', '443'), txt('Remote IP address *', '203.0.113.10')] }, { p: 'Run it again after you add an allow rule on nsg-web01.' }], 'Verify IP flow'), note('Access allowed · Security rule: **Allow-HTTPS** · NSG: **nsg-web01**', 'ok')]), say: 'After the fix, **IP flow verify** confirms it. Remember **virtual network flow logs** replace NSG flow logs: new NSG flow logs can\'t be created, and the old ones retire on 30 September 2027.', toast: '✅ **Flow allowed**' },
    ],
  },
};
