/**
 * SC-500 posture area: guided walkthroughs of Microsoft Defender for Cloud,
 * Microsoft Sentinel, Microsoft Defender XDR, Microsoft Purview Audit and
 * Microsoft Security Copilot. Screens are simplified and shown in the portal
 * layout; names follow Microsoft Learn. Education only, nothing here talks to
 * Azure or Microsoft 365. Ids start sec-.
 */
import { find, list, wiz, proj, summary, resOf, form, note, code, tbl, sel, txt, ro, pane, type Tour, type Menu } from '../../../az-104/tour-kit';

const RGS = 'rg-sentinel-prod';

/* ---------------- resources ---------------- */
const DFC_MENU: Menu = ['Overview', 'Recommendations', 'Attack path analysis', 'Security alerts', 'Inventory', 'Cloud Security Explorer', ['Cloud Security', ['Security posture', 'Regulatory compliance', 'Workload protections', 'DevOps security']], ['Management', ['Environment settings', 'Workflow automation']]];
const dfc = resOf({ title: 'Microsoft Defender for Cloud', type: 'Cloud security', i: 'defender', menu: DFC_MENU, crumbs: [] });

const EASM_MENU: Menu = ['Overview', 'Access control (IAM)', ['Manage', ['Discovery', 'Inventory', 'Data connections']], ['Dashboards', ['Attack surface summary', 'Security posture']]];
const easm = resOf({ title: 'easm-contoso-prod', type: 'Microsoft Defender EASM', i: 'shield', menu: EASM_MENU, crumbs: [RGS], cmds: ['Delete', 'Refresh'], ess: [['Resource group', RGS], ['Location', 'East US'], ['Plan', '30-day free trial']] });

const LAW_MENU: Menu = ['Overview', 'Access control (IAM)', 'Logs', ['Settings', ['Tables', 'Usage and estimated costs', 'Agents']]];
const law = resOf({ title: 'law-sentinel-prod', type: 'Log Analytics workspace', i: 'log', menu: LAW_MENU, crumbs: [RGS], cmds: ['Delete', 'Refresh'], ess: [['Resource group', RGS], ['Location', 'East US'], ['Pricing tier', 'Pay-as-you-go'], ['Retention', '30 days']] });
const rgres = resOf({ title: RGS, type: 'Resource group', i: 'rg', menu: ['Overview', 'Activity log', 'Access control (IAM)', 'Tags', 'Deployments'], crumbs: [], cmds: ['+ Create', 'Delete resource group', 'Refresh'] });

const SEN_MENU: Menu = ['Overview', 'Incidents', 'Hunting', ['Content management', ['Content hub']], ['Configuration', ['Data connectors', 'Analytics', 'Automation', 'Tables', 'Settings']]];
const sen = resOf({ title: 'Microsoft Sentinel | law-sentinel-prod', type: 'Microsoft Defender portal', i: 'defender', menu: SEN_MENU, crumbs: [] });

const SEC_MENU: Menu = ['Home', 'Incidents & alerts', 'Hunting', 'Audit', ['System', ['Settings']]];
const sec = resOf({ title: 'Microsoft Defender', type: 'security.microsoft.com', i: 'defender', menu: SEC_MENU, crumbs: [] });

const SCP_MENU: Menu = ['Home', 'Agents', 'Sessions', ['Owner', ['Capacity', 'Plugin settings', 'Roles']]];
const scp = resOf({ title: 'Microsoft Security Copilot', type: 'securitycopilot.microsoft.com', i: 'copilot', menu: SCP_MENU, crumbs: [] });

const DFC_PLANS = ['Foundational CSPM', 'Servers', 'Containers', 'Storage', 'Databases', 'Key Vault'];
const ENV_ROWS = [['Contoso Production', 'Azure subscription', 'Defender CSPM, Servers P2', '2 of 8 plans'], ['aws-contoso-prod', 'AWS account', 'Foundational CSPM', '1 plan']];

export const TOURS: Record<string, Tour> = {
  /* 1 · Defender CSPM, attack paths, compliance */
  'sec-defender-cspm': {
    title: 'Turn on Defender CSPM, read an attack path and a compliance standard',
    steps: [
      ...find('defender for cloud', 'Microsoft Defender for Cloud', 'defender', 'Open **Microsoft Defender for Cloud**. Security posture lives here, and the same data is in the Defender portal.'),
      { sc: dfc('Environment settings', [tbl(['Type', 'Plans', 'Coverage'], ENV_ROWS, 'Environment settings')]), t: 'row:Contoso Production', say: 'Posture is set **per environment**: an Azure subscription, an AWS account or a GCP project. **Foundational CSPM** is free and always on. Select your subscription to look at its plans.' },
      { sc: dfc('Environment settings'), t: 'btn:Save', say: 'Turn **Defender CSPM** on and leave **Agentless scanning for machines** on. Attack paths and the security explorer need that scanning, and Defender CSPM is billed on the resources it covers.', pane: pane('Defender plans: Contoso Production', [{ h: 'Plan', f: [['Foundational CSPM', '*Free', 'c'], ['Defender CSPM', '*On|Off', 'r']] }, { h: 'Defender CSPM components', f: [['Agentless scanning for machines', '*On', 'c'], ['Sensitive data discovery', '*On', 'c'], ['Agentless container posture', '*On', 'c'], ['Permissions management (CIEM)', 'Off', 'c']] }], ['Save', 'Cancel']) },
      { sc: dfc('Attack path analysis', [tbl(['Risk level', 'Entry point', 'Target'], [['Critical', 'Internet-exposed VM with high-severity vulnerabilities', 'Storage account with sensitive data'], ['High', 'Container image with a known vulnerability', 'Key vault']], 'Attack paths')], ['Refresh', 'Open query in cloud security explorer']), t: 'row:Critical', say: '**Attack path analysis** starts from outside and walks to a critical target. This one chains an exposed VM, a vulnerability and a permission into a storage account holding sensitive data. Fix one link and the whole path goes away.' },
      { sc: dfc('Cloud Security Explorer', [code('Virtual machines\n  that have high severity vulnerabilities\n  and are exposed to the Internet\n  and have permission to  Storage accounts\n  that contain sensitive data', 'Query'), tbl(['Resource', 'Type', 'Exposure'], [['vm-web01', 'Virtual machine', 'Internet'], ['vm-api02', 'Virtual machine', 'Internet']], 'Results')], ['Search', 'Save query']), t: 'cmd:Search', say: '**Cloud security explorer** is for questions of your own. You pick resource types and conditions, and it queries the **cloud security graph**. Reader, Security Reader, Security Admin, Contributor or Owner can run it.' },
      { sc: dfc('Regulatory compliance', [{ b: 'cards', items: [{ t: 'Microsoft cloud security benchmark', v: '38 of 61', s: 'Controls passed', c: 'warn' }, { t: 'Assessments refresh', v: '≈ 12 hours', s: 'Fix, then wait for the next run' }] }, tbl(['Standard', 'Scope', 'Passed controls'], [['Microsoft cloud security benchmark', 'Contoso Production', '38 of 61'], ['ISO 27001', 'Contoso Production', '70 of 93']], 'Standards')], ['Manage compliance policies', 'Download report', 'Open query']), t: 'cmd:Manage compliance policies', say: 'The **Microsoft cloud security benchmark** is on by default. To add another standard, such as ISO 27001, use **Manage compliance policies**. You need **Owner** or **Policy Contributor**, and the standard appears once a paid plan covers resources in scope.' },
    ],
  },

  /* 2 · Workload protection plans and AWS/GCP connectors */
  'sec-defender-plans-aws': {
    title: 'Enable workload protection plans and connect an AWS account',
    steps: [
      ...find('defender for cloud', 'Microsoft Defender for Cloud', 'defender', 'Open **Microsoft Defender for Cloud** again. Workload protection is switched on per plan.'),
      { sc: dfc('Environment settings', [tbl(['Type', 'Plans', 'Coverage'], ENV_ROWS, 'Environment settings')], ['+ Add environment', 'Refresh']), t: 'row:Contoso Production', say: 'Open the subscription under **Environment settings** to see its plans.' },
      { sc: dfc('Environment settings'), t: 'btn:Save', say: 'Each plan has its own switch. **Servers** has Plan 1 and Plan 2: Plan 2 adds agentless scanning, file integrity monitoring and just-in-time access. **Resource Manager** and **Key Vault** are single-tier. Turn on what matches the resources you run.', pane: pane('Defender plans: Contoso Production', [{ h: 'Cloud workload protection', f: DFC_PLANS.slice(1).map((p) => [p, p === 'Servers' ? '*Plan 2|Plan 1|Off' : '*On|Off', 'r'] as [string, string, 'r']) }], ['Save', 'Cancel']) },
      { sc: dfc('Environment settings', [tbl(['Type', 'Plans', 'Coverage'], ENV_ROWS)], ['+ Add environment', 'Refresh']), t: 'cmd:+ Add environment', say: 'To cover AWS, select **+ Add environment** and pick **Amazon Web Services**. You need **Contributor** on the Azure subscription that will hold the connector.' },
      { sc: wiz('Add AWS account', ['Microsoft Defender for Cloud', 'Environment settings'], ['Account details', 'Select plans', 'Configure access', 'Review and generate'], 0, [{ h: 'Account details', f: [txt('Connector name *', 'aws-contoso-prod'), ['Onboard', '*Single account|Management account', 'r'], txt('AWS account ID *', '123456789012'), sel('Scan interval', 'Every 12 hours')] }]), t: 'tab:Select plans', say: 'Name the connector and choose **Single account** or **Management account** (a management account onboards its member accounts too). Pick the scan interval.' },
      { sc: wiz('Add AWS account', ['Microsoft Defender for Cloud', 'Environment settings'], ['Account details', 'Select plans', 'Configure access', 'Review and generate'], 1, [{ h: 'Plans', f: [['Defender CSPM', '*On', 'c'], ['Servers', '*Plan 2', 'c'], ['Containers', 'Off', 'c'], ['Databases', 'Off', 'c']] }]), t: 'tab:Configure access', say: 'Choose the plans. Each one needs more IAM permissions in AWS, and the connector template changes with your choice.' },
      { sc: wiz('Add AWS account', ['Microsoft Defender for Cloud', 'Environment settings'], ['Account details', 'Select plans', 'Configure access', 'Review and generate'], 2, [{ h: 'Configure access', f: [['Permissions type', '*Default access|Least privilege access', 'r'], ['Deployment method', '*AWS CloudFormation|Terraform', 'r']] }, { p: 'Download the CloudFormation template and run it in AWS. It creates IAM roles that Defender for Cloud assumes through federated trust, with no long-lived keys.' }]), t: 'tab:Review and generate', say: 'Pick **Default access** or **Least privilege**, and **CloudFormation** or **Terraform**. The template creates the roles in AWS, and a federated trust lets Defender for Cloud assume them without stored secrets.' },
      { sc: wiz('Add AWS account', ['Microsoft Defender for Cloud', 'Environment settings'], ['Account details', 'Select plans', 'Configure access', 'Review and generate'], 3, summary([['Connector', 'aws-contoso-prod'], ['Plans', 'Defender CSPM, Servers P2'], ['Deployment', 'AWS CloudFormation']])), t: 'btn:Create', say: 'Review and select **Create**. Recommendations from AWS appear within a few hours.' },
    ],
  },

  /* 3 · Vulnerability management and EASM */
  'sec-vuln-easm': {
    title: 'Configure vulnerability scanning for VMs and start an EASM discovery',
    steps: [
      ...find('defender for cloud', 'Microsoft Defender for Cloud', 'defender', 'Open **Microsoft Defender for Cloud**. VM vulnerability scanning is a setting of the Servers plan.'),
      { sc: dfc('Environment settings', [tbl(['Type', 'Plans', 'Coverage'], ENV_ROWS, 'Environment settings')]), t: 'row:Contoso Production', say: 'Open the subscription, then the **Servers** plan settings.' },
      { sc: dfc('Environment settings'), t: 'btn:Apply', say: 'In **Settings and monitoring**, vulnerability assessment uses **Microsoft Defender Vulnerability Management**. Agentless scanning needs **Servers Plan 2** (or Defender CSPM). The agent-based scan comes with **Plan 1 and Plan 2** through the Defender for Endpoint sensor.', pane: pane('Settings and monitoring', [{ f: [['Vulnerability assessment for machines', '*On', 'c'], sel('Scanner', 'Microsoft Defender Vulnerability Management'), ['Agentless scanning for machines', '*On', 'c'], ['Endpoint protection', '*On', 'c'], ['File integrity monitoring', 'Off', 'c']] }], ['Apply', 'Cancel']) },
      ...find('external attack surface', 'Microsoft Defender EASM', 'shield', 'Now the outside view. Search for **Defender EASM**: it\'s a separate Azure resource.', [{ g: 'Marketplace', n: 'Microsoft Defender EASM', i: 'shield' }]).slice(0, 2),
      { sc: wiz('Create an EASM resource', ['Microsoft Defender EASM'], ['Basics', 'Tags', 'Review + create'], 0, [proj(RGS), { h: 'Instance details', f: [txt('Name *', 'easm-contoso-prod'), sel('Region *', 'East US')] }]), t: 'btn:Review + create', say: 'Create the resource in a resource group and region. Each new resource includes a **30-day free trial**.' },
      { sc: easm('Discovery', [tbl(['Group', 'Seeds', 'Recurrence', 'Last run'], [['contoso-main', '3', 'Weekly', 'Today']], 'Discovery groups')], ['+ Add discovery group', 'Refresh']), t: 'cmd:+ Add discovery group', say: 'Under **Discovery**, add a discovery group. Defender EASM starts from **seeds** (domains, IP blocks, hosts, email contacts, ASNs, Whois organizations) and follows their connections outward. Private IP addresses can\'t be seeds, because this is an outside-in view.' },
      { sc: easm('Inventory', [tbl(['Asset', 'Type', 'State'], [['contoso.com', 'Domain', 'Approved'], ['shop.contoso.com', 'Host', 'Approved'], ['203.0.113.0/24', 'IP block', 'Approved']], 'Inventory')], ['Filter', 'Export']), t: 'row:contoso.com', say: 'Discovered assets land in the **Inventory**, marked recent or historic. The dashboards then rank the exposure: vulnerabilities, hygiene and compliance.' },
    ],
  },

  /* 4 · Sentinel workspaces and roles */
  'sec-sentinel-workspace-roles': {
    title: 'Create a Sentinel workspace, connect it to the Defender portal and assign roles',
    steps: [
      ...find('sentinel', 'Microsoft Sentinel', 'defender', 'Search for **Microsoft Sentinel**. It\'s added to a Log Analytics workspace.'),
      { sc: wiz('Create Log Analytics workspace', ['Microsoft Sentinel'], ['Basics', 'Tags', 'Review + create'], 0, [proj(RGS), { h: 'Instance details', f: [txt('Name *', 'law-sentinel-prod'), sel('Region *', 'East US')] }]), t: 'btn:Review + create', say: 'Create a new workspace, or reuse one. Choose the **region** with care: it decides where the data lives, and the Sentinel data lake follows the primary workspace\'s region.' },
      { sc: list('Microsoft Sentinel', 'defender', ['Resource group', 'Location'], [['law-sentinel-prod', RGS, 'East US']]), t: 'row:law-sentinel-prod', say: 'Select the workspace and choose **Add Microsoft Sentinel**. Nothing is collected yet, but the SIEM features are on.' },
      { sc: rgres('Access control (IAM)', [tbl(['Role', 'Members', 'Scope'], [['Microsoft Sentinel Contributor', 'Soc-Engineers', 'This resource group'], ['Microsoft Sentinel Reader', 'Soc-Auditors', 'This resource group']], 'Role assignments')], ['+ Add', 'Check access', 'Refresh']), t: 'cmd:+ Add', say: 'Assign roles on the **resource group** that holds the workspace, not on the workspace alone. That covers the Logic Apps playbooks next to it. **Reader** views, **Responder** manages incidents, **Contributor** also edits rules and content.' },
      { sc: rgres('Access control (IAM)'), t: 'btn:Review + assign', say: 'Add the role assignment for the group. Playbooks need two more roles: **Playbook Operator** to run one, and **Logic App Contributor** to build one.', pane: pane('Add role assignment', [{ f: [sel('Role', 'Microsoft Sentinel Responder'), sel('Assign access to', 'User, group, or service principal'), txt('Members', 'Soc-Analysts')] }], ['Review + assign', 'Cancel']) },
      { sc: sen('Settings', [tbl(['Workspace', 'Role in Defender portal', 'Status'], [['law-sentinel-prod', 'Primary', 'Connected']], 'SIEM workspaces')], ['Connect a workspace']), t: 'cmd:Connect a workspace', say: 'In the **Defender portal**, go to **System → Settings → Microsoft Sentinel** and **Connect a workspace**. Choose the **primary** workspace. Onboarding needs Security Administrator in Entra and Owner (unconditional) on the subscription, or User Access Administrator plus Sentinel Contributor.' },
    ],
  },

  /* 5 · Content hub and connectors */
  'sec-sentinel-content-hub': {
    title: 'Install a solution from the content hub and connect Azure Activity',
    steps: [
      { sc: sen('Content hub', [tbl(['Solution', 'Content', 'Status'], [['Azure Activity', 'Connector, rules, workbook', 'Not installed'], ['Microsoft Entra ID', 'Connector, rules, workbook', 'Not installed'], ['Azure Key Vault', 'Connector, rules', 'Installed']], 'Content hub')], ['Refresh']), t: 'row:Azure Activity', say: 'The **content hub** is the catalogue. A solution packs a data connector with its analytics rules, workbooks and hunting queries. You need **Microsoft Sentinel Contributor** at resource group level to install.' },
      { sc: sen('Content hub'), t: 'btn:Create', say: 'Select **Install** (or **Install with dependencies** when a solution depends on a connector such as Syslog via AMA). Pick the subscription, resource group and workspace, then review and create.', pane: pane('Azure Activity solution', [{ f: [sel('Subscription *', 'Contoso Production'), sel('Resource group *', RGS), sel('Workspace *', 'law-sentinel-prod')] }], ['Create', 'Cancel']) },
      { sc: sen('Data connectors', [tbl(['Connector', 'Status', 'Data types'], [['Azure Activity', 'Disconnected', 'AzureActivity'], ['Microsoft Entra ID', 'Disconnected', 'SigninLogs, AuditLogs']], 'Connectors (classic)')], ['Refresh']), t: 'row:Azure Activity', say: 'Installed connectors show under **Data connectors** (in the Defender portal: **Data management → Data & connectors**, classic Sentinel connectors). Open **Azure Activity**.' },
      { sc: sen('Data connectors'), t: 'btn:Review + create', say: 'The Azure Activity connector is an **Azure Policy** assignment. Launch the wizard, set the scope and point **Primary Log Analytics workspace** at your Sentinel workspace. Its status turns **Connected** once data arrives.', pane: pane('Azure Activity: Azure Policy assignment', [{ f: [sel('Scope', 'Contoso Production'), sel('Primary Log Analytics workspace', 'law-sentinel-prod')] }], ['Review + create', 'Cancel']) },
      { sc: sen('Data connectors', [note('Diagnostic settings based connectors (Key Vault, Azure Firewall, Storage and more) work differently: you open the resource, add a **diagnostic setting** and select **Send to Log Analytics workspace**.', 'info')]), t: 'menu:Data connectors', say: 'Many Azure resources use a **diagnostic setting** instead: open the resource, add a setting and send the logs to the same workspace.' },
    ],
  },

  /* 6 · Syslog, CEF and Windows events */
  'sec-sentinel-syslog-cef-windows': {
    title: 'Collect CEF and Windows Security events with data collection rules',
    steps: [
      { sc: sen('Data connectors', [tbl(['Connector', 'Status', 'Table'], [['Syslog via AMA', 'Disconnected', 'Syslog'], ['Common Event Format (CEF) via AMA', 'Disconnected', 'CommonSecurityLog'], ['Windows Security Events via AMA', 'Disconnected', 'SecurityEvent'], ['Windows Forwarded Events', 'Disconnected', 'WindowsEvent']], 'Connectors')]), t: 'row:Common Event Format (CEF) via AMA', say: 'Four connectors cover this skill. Start with **CEF via AMA**: it reads CEF messages from a Linux **log forwarder** that firewalls and appliances send to on port 514.' },
      { sc: sen('Data connectors'), t: 'btn:Next', say: 'Create a **data collection rule**, choose the forwarder machine and the facilities and log levels. CEF lands in **CommonSecurityLog**, plain Syslog in **Syslog**. Don\'t send the same facility to both, or you ingest twice.', pane: pane('Create data collection rule', [{ f: [txt('Rule name *', 'dcr-cef-firewalls'), sel('Resource', 'vm-fwd01'), sel('Facilities', 'LOG_LOCAL4'), sel('Minimum log level', 'LOG_INFO')] }], ['Next', 'Cancel']) },
      { sc: wiz('Create data collection rule', ['Microsoft Sentinel', 'Windows Security Events via AMA'], ['Basic', 'Resources', 'Collect', 'Review + create'], 1, [{ h: 'Resources', f: [ro('Machines', 'dc01, dc02 (Windows Server)'), ['Scope', 'Select a subscription, resource group or machine', 'i']] }]), t: 'tab:Collect', say: 'For **Windows Security Events via AMA**, the rule goes on your domain controllers. Machines can also be Azure Arc-enabled servers.' },
      { sc: wiz('Create data collection rule', ['Microsoft Sentinel', 'Windows Security Events via AMA'], ['Basic', 'Resources', 'Collect', 'Review + create'], 2, [{ h: 'Select which events to stream', f: [['Event set', 'All Security Events|*Common|Minimal|Custom', 'r']] }, { p: '**Common** keeps a full audit trail at lower volume. **Minimal** keeps only events that point to a breach. **Custom** uses XPath, for example *[System[EventID=4688]].' }]), t: 'btn:Review + create', say: 'Choose an event set: **All**, **Common**, **Minimal** or **Custom** with XPath. Cost follows volume, so start with Common unless an auditor needs everything.' },
      { sc: sen('Data connectors', [note('**Windows Forwarded Events** reads from a Windows Event Collector (WEC) server where **Windows Event Forwarding** subscriptions gather events from many machines. Install the Azure Monitor Agent on the WEC server, not on every client. Events land in **WindowsEvent**.', 'info')]), t: 'menu:Data connectors', say: 'With **Windows Event Forwarding**, clients push to a WEC server and only that server runs the agent. The **Windows Forwarded Events** connector sends them to the **WindowsEvent** table, which differs from SecurityEvent.' },
    ],
  },

  /* 7 · Custom tables and retention */
  'sec-sentinel-tables-retention': {
    title: 'Create a custom table and set retention and tier',
    steps: [
      { sc: law('Tables', [tbl(['Table', 'Plan', 'Analytics retention', 'Total retention'], [['SecurityEvent', 'Analytics', '90 days', '2 years'], ['CommonSecurityLog', 'Analytics', '90 days', '90 days'], ['Syslog', 'Analytics', '90 days', '90 days']], 'Tables')], ['+ Create', 'Refresh']), t: 'cmd:+ Create', say: 'Open the workspace\'s **Tables**. Each table has a plan and two retention numbers. Select **+ Create** to add a **New custom log (DCR-based)**.' },
      { sc: wiz('Create a custom log', ['law-sentinel-prod', 'Tables'], ['Basics', 'Schema and transformation', 'Review + create'], 0, [{ h: 'Table', f: [txt('Table name *', 'PartnerFeed', 'The portal adds the _CL suffix, so the table becomes PartnerFeed_CL.'), sel('Table plan', 'Analytics'), sel('Data collection rule', 'dcr-partner-feed (new)'), sel('Data collection endpoint', 'dce-contoso-eus')] }]), t: 'tab:Schema and transformation', say: 'Name the table (the portal adds **_CL**), choose its **plan** (Analytics, Basic or Auxiliary/Lake) and the **data collection rule**. The DCR and endpoint must be in the workspace\'s region.' },
      { sc: wiz('Create a custom log', ['law-sentinel-prod', 'Tables'], ['Basics', 'Schema and transformation', 'Review + create'], 1, [{ h: 'Schema and transformation', f: [ro('Sample file', 'partner-feed.json'), ro('Columns', 'TimeGenerated (datetime), SourceIp (string), Action (string)')] }, { p: 'Upload a JSON sample so the portal reads the schema. If it has no TimeGenerated column, the portal adds one in the transformation.' }]), t: 'btn:Review + create', say: 'Upload a **JSON sample** and the portal builds the schema. A **transformation** (a KQL query) can filter or reshape records before they are stored.' },
      { sc: sen('Tables', [tbl(['Table', 'Tier', 'Analytics retention', 'Total retention'], [['PartnerFeed_CL', 'Analytics', '90 days', '1 year'], ['AzureNetworkAnalytics_CL', 'Data Lake', '-', '7 years']], 'Tables')], ['Manage table']), t: 'cmd:Manage table', say: 'In the **Defender portal**, **Microsoft Sentinel → Configuration → Tables** shows tier and retention. Select a table and **Manage table**.' },
      { sc: sen('Tables'), t: 'btn:Save', say: 'In the **Analytics tier**, set **Analytics retention** (the hot, interactive period) and **Total retention** (up to **12 years** in the lake). The **Data Lake tier** keeps data only in the lake, which costs less but can\'t power analytics rules or hunting queries. Some tables must stay in Analytics.', pane: pane('Manage table: PartnerFeed_CL', [{ f: [['Tier', '*Analytics|Data Lake', 'r'], sel('Analytics retention', '90 days'), sel('Total retention', '2 years')] }], ['Save', 'Cancel']) },
    ],
  },

  /* 8 · Automation rules and playbooks */
  'sec-sentinel-automation': {
    title: 'Create an automation rule that runs a playbook',
    steps: [
      { sc: sen('Automation', [tbl(['Order', 'Name', 'Trigger', 'Status'], [['1', 'Close pentest noise', 'Incident created', 'Enabled'], ['2', 'Isolate host on high severity', 'Incident created', 'Enabled']], 'Automation rules')], ['+ Create', 'Active playbooks', 'Refresh']), t: 'cmd:+ Create', say: 'Under **Automation**, select **+ Create → Automation rule**. Rules run in **order**, and a later rule sees what an earlier one changed.' },
      { sc: sen('Automation'), t: 'btn:Apply', say: 'Pick the **trigger**: incident created, incident updated, or alert created. Add **conditions**, then **actions**: assign an owner, change severity or status, add a tag or task, or **run a playbook**. An **expiration date** switches the rule off, handy for a pen test.', pane: pane('Create new automation rule', [{ f: [txt('Automation rule name', 'Isolate host on high severity'), sel('Trigger', 'When incident is created'), sel('Condition', 'Severity equals High'), sel('Action', 'Run playbook: Isolate-Host'), ['Rule expiration', 'Never', 'i'], txt('Order', '2')] }], ['Apply', 'Cancel']) },
      { sc: sen('Settings', [tbl(['Resource group', 'Microsoft Sentinel Automation Contributor'], [[RGS, 'Granted'], ['rg-playbooks-eu', 'Not granted']], 'Playbook permissions')], ['Configure permissions']), t: 'cmd:Configure permissions', say: 'An automation rule can run a playbook only if Microsoft Sentinel\'s service account holds **Microsoft Sentinel Automation Contributor** on the playbook\'s **resource group**. **Configure permissions** assigns it. You need **Owner** or **User Access Administrator** there.' },
      { sc: sen('Automation', [note('A **playbook** is a Logic App. Use the **Microsoft Sentinel incident** trigger for incident rules, or the alert trigger for alert rules. Only incident-trigger playbooks run from incident-trigger rules. The author needs **Logic App Contributor**; whoever runs one manually needs **Microsoft Sentinel Playbook Operator**.', 'info')]), t: 'menu:Automation', say: 'The playbook itself is an **Azure Logic App** that starts on an incident or alert trigger. Match the trigger of the playbook to the trigger of the rule.' },
    ],
  },

  /* 9 · Purview Audit in Defender XDR */
  'sec-purview-audit': {
    title: 'Search the Microsoft Purview audit log from the Defender portal',
    steps: [
      { sc: sec('Audit', [form([{ f: [sel('Date and time range (UTC)', 'Last 7 days'), sel('Activities: friendly names', 'Deleted file, Isolated device'), sel('Record types', 'MS365DIncident'), txt('Users', 'ben@contoso.com'), txt('File, folder or site', '')] }], 'Search', 'New search')]), t: 'btn:Search', say: 'Open **Audit** in the Defender portal (security.microsoft.com/auditlogsearch). It\'s the same search as the Microsoft Purview portal. Filter by date range, activity, record type and user, then **Search**. You need the **View-Only Audit Logs** or **Audit Logs** role.' },
      { sc: sec('Audit', [tbl(['Date (UTC)', 'User', 'Activity', 'Item'], [['Dec 18, 09:41', 'ben@contoso.com', 'Isolated device', 'srv-fin01'], ['Dec 18, 09:55', 'ana@contoso.com', 'Created custom detection rule', 'Impossible travel'], ['Dec 18, 10:10', 'ben@contoso.com', 'Deleted indicator', '203.0.113.9']], 'Results'), note('Retention follows your Purview audit retention policies. Auditing for Defender is on automatically.', 'info')], ['Export', 'Filter']), t: 'row:Dec 18, 09:41', say: 'Results list who did what. Defender XDR and Defender for Endpoint actions are audited by default: isolating a device, creating a detection rule, deleting an indicator. **Export** sends them to a file.' },
      { sc: sec('Hunting', [code('CloudAppEvents\n| where Timestamp > ago(7d)\n| where ActionType == "FileDeleted"\n| summarize Deleted = count() by AccountDisplayName\n| top 5 by Deleted desc', 'Advanced hunting'), tbl(['AccountDisplayName', 'Deleted'], [['Ben Okafor', '412'], ['Ana Silva', '37']], 'Results')], ['Run query', 'Save']), t: 'cmd:Run query', say: 'The same activity is also queryable with KQL in **advanced hunting**. The **CloudAppEvents** table holds audit-style events from Microsoft 365 workloads, so you can count and join them.' },
      { sc: sec('Audit', [note('You can also use the **Search-UnifiedAuditLog** cmdlet in Exchange Online PowerShell, or the Audit Search Graph API, for scripts.', 'info')]), t: 'menu:Audit', say: 'For scripted pulls, use the **Search-UnifiedAuditLog** cmdlet or the Audit Search Graph API.' },
    ],
  },

  /* 10 · Security Copilot */
  'sec-security-copilot': {
    title: 'Set up Security Copilot capacity, roles, plugins and an agent',
    steps: [
      ...find('security compute', 'Microsoft Security compute capacities', 'defender', 'Security Copilot runs on **Security Compute Units (SCUs)**. Search for **Microsoft Security compute capacities** to buy them in Azure.'),
      { sc: wiz('Create capacity', ['Microsoft Security compute capacities'], ['Basics', 'Review + create'], 0, [proj(RGS), { h: 'Capacity details', f: [txt('Capacity name *', 'scu-contoso-prod'), sel('Prompt evaluation location', 'Within my geography'), sel('Security compute units *', '1'), sel('Overage units', '0')] }]), t: 'btn:Review + create', say: 'Pick the subscription and resource group, name the capacity, set the **SCU** count and the prompt evaluation location. SCUs are billed **hourly** from the moment the capacity exists. You need Azure **Contributor** or **Owner** and at least Security Administrator in Entra.' },
      { sc: scp('Roles', [tbl(['Role', 'Members', 'Source'], [['Security Copilot owner', 'Global Administrator, Security Administrator', 'Inherited from Entra roles'], ['Security Copilot contributor', 'Soc-Analysts', 'Assigned']], 'Roles')], ['+ Add members']), t: 'cmd:+ Add members', say: 'Security Copilot has two roles of its own: **Owner** and **Contributor**. They control the platform and give no access to security data by themselves. Several Entra roles inherit Owner, so there are always at least two owners.' },
      { sc: scp('Plugin settings', [form([{ h: 'Custom plugins', f: [['Who can add and manage their own custom plugins', 'Owners only|*Contributors and Owners', 'r'], ['Who can add custom plugins for the whole organization', '*Owners only|Contributors and Owners', 'r']] }, { h: 'Preinstalled plugins', f: [['Availability', 'All users|*Owners only', 'r']] }], 'Save')]), t: 'btn:Save', say: 'In **Plugin settings**, owners decide who can add custom plugins for themselves and for everyone, and whether preinstalled plugins are open to all users or owners only. Restricting a plugin changes the embedded experiences in Defender and Entra at once.' },
      { sc: scp('Agents', [tbl(['Agent', 'Publisher', 'State'], [['Security Alert Triage Agent (Preview)', 'Microsoft', 'Ready for setup'], ['Partner threat-intel agent', 'Security Store', 'Needs Global Administrator approval']], 'Agents')], ['Browse more agents']), t: 'row:Security Alert Triage Agent (Preview)', say: 'The **Agents** page lists Microsoft-built agents and agents bought in the **Security Store**. Select an agent and **Set up**.' },
      { sc: scp('Agents'), t: 'btn:Finish', say: 'Choose an **identity**. Creating an **agent identity** (Microsoft Entra Agent ID) is recommended, and it\'s available for Microsoft-built agents. The alternative is an existing user account, which hands the agent that person\'s access. A partner agent that reads Microsoft data needs a **Global Administrator** to approve its permissions first.', pane: pane('Set up agent', [{ f: [['Identity', '*Create an agent identity|Use an existing user account', 'r'], sel('Trigger', 'On the trigger'), ro('Plugins', 'Microsoft Defender XDR, Microsoft Sentinel')] }], ['Finish', 'Cancel']) },
    ],
  },
};
