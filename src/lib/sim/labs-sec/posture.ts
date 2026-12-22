/**
 * SC-500 posture labs (ids start sec-ps-). Each task is checked from simulator
 * events, and every task's `cli` hint completes it when run as written, in
 * order. Defender for Cloud (az security assessment, secure-scores,
 * regulatory-compliance-*, security-connector) and Microsoft Sentinel
 * (az sentinel, Sentinel roles, custom tables) use the real commands. Attack
 * paths, Content Hub installs, EASM, Purview audit and Security Copilot have
 * no CLI, so those stay on the lesson walkthroughs.
 */
import { SUB_ID, type Sim } from '../engine';
import type { Lab } from '../labs';

const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const all = (s: Sim, type: string) => s.events.filter((e) => e.type === type).map((e) => e.data);
const ran = (s: Sim, part: string) => s.events.some((e) => e.type === 'cli' && String(e.data.line).includes(part));
const lc = (x?: string) => (x ?? '').toLowerCase();
const T = 'msdevbuild.onmicrosoft.com';
const id = (rg: string, provider: string, name: string) => `/subscriptions/${SUB_ID}/resourceGroups/${rg}/providers/${provider}/${name}`;
const VM = 'Microsoft.Compute/virtualMachines';
const KV = 'Microsoft.KeyVault/vaults';
const DCR = 'Microsoft.Insights/dataCollectionRules';
const AUDIT = `'[{"categoryGroup":"audit","enabled":true}]'`;
const TENANT = '11111111-2222-4333-8444-555555555555';
const RULE_Q = `"query='SigninLogs | where ResultType == 50126 | summarize Failures = count() by IPAddress | where Failures > 10' query-frequency=PT1H query-period=PT1H severity=High trigger-operator=GreaterThan trigger-threshold=0 enabled=true display-name='Brute force sign-ins'"`;
const TRIG = `'{"isEnabled":true,"triggersOn":"Incidents","triggersWhen":"Created","conditions":[]}'`;
const ACTS = `'[{"order":1,"actionType":"ModifyProperties","actionConfiguration":{"status":"Active","owner":{"userPrincipalName":"tomas@${T}"}}}]'`;

export const LABS: Lab[] = [
  /* -------------------------------------------- Defender CSPM: recommendations, secure score, MCSB */
  {
    id: 'sec-ps-compliance-baseline', title: 'Read recommendations, secure score and the benchmark', icon: '📋', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Contoso\'s auditor wants to know how exposed the subscription is. Defender for Cloud answers with recommendations, a secure score and the Microsoft cloud security benchmark. You\'ll build a small workload, turn on Defender CSPM, read what\'s unhealthy, fix one thing and watch the score move. Nothing here is real Azure; the recommendations are worked out from what you create. Attack paths and the security explorer are portal-only, so they stay in the lesson walkthrough.',
    learn: ['Recommendations come from the resources you actually have', 'Secure score is healthy weight over total weight', 'The benchmark groups recommendations into controls such as NS-2 and ES-1', 'Defender CSPM adds attack paths and agentless scanning on top of the free foundation'],
    topics: ['defender-cspm-and-attack-paths'],
    tasks: [
      { text: 'Create **rg-posture** in East US with a storage account **stcontosoposture01** and a VM **vm-web01**. These are the workloads you\'ll assess.', cli: 'az group create -n rg-posture -l eastus && az storage account create -g rg-posture -n stcontosoposture01 --sku Standard_LRS && az vm create -g rg-posture -n vm-web01 --image Ubuntu2204 --size Standard_B1s --generate-ssh-keys', check: (s) => ev(s, 'vm.create', (d) => d.name === 'vm-web01') && ev(s, 'storage.create', (d) => lc(d.name) === 'stcontosoposture01') },
      { text: 'Turn on **Defender CSPM** (the plan is named **CloudPosture**).', cli: 'az security pricing create -n CloudPosture --tier standard', check: (s) => ev(s, 'sec.pricing', (d) => d.name === 'CloudPosture' && d.tier === 'Standard') },
      { text: 'List the recommendations as a table. Find what is **Unhealthy** and why.', cli: 'az security assessment list -o table', check: (s) => ev(s, 'sec.assessment.list', (d) => d.unhealthy > 0 && d.cspm) },
      { text: 'Ask for the benchmark controls of **PCI-DSS-4**. It will refuse: only the standards assigned to the subscription can be read.', cli: 'az security regulatory-compliance-controls list --standard-name PCI-DSS-4', check: (s) => ran(s, 'regulatory-compliance-controls') && !ev(s, 'sec.compliance.controls') },
      { text: 'List the assigned standards, then read the controls of **Microsoft-cloud-security-benchmark**.', cli: 'az security regulatory-compliance-standards list -o table && az security regulatory-compliance-controls list --standard-name Microsoft-cloud-security-benchmark -o table', check: (s) => ev(s, 'sec.compliance.standards') && ev(s, 'sec.compliance.controls', (d) => d.failed > 0) },
      { text: 'Fix the storage recommendation: turn off public network access on stcontosoposture01.', cli: 'az storage account update -g rg-posture -n stcontosoposture01 --public-network-access Disabled', check: (s) => ev(s, 'storage.public', (d) => d.value === 'Disabled') },
      { text: 'List the recommendations again and read the **secure score**. Fewer things should be unhealthy than the first time.', cli: 'az security assessment list -o table && az security secure-scores list -o table', check: (s) => { const l = all(s, 'sec.assessment.list'); return l.length >= 2 && l[l.length - 1].unhealthy < l[0].unhealthy && ev(s, 'sec.securescore'); } },
    ],
    wrap: 'Recommendations are computed from your resources, so the list changes as you build and fix things. Secure score is the weight of the healthy recommendations over the total, and the benchmark groups them into controls. A control fails while any recommendation under it is unhealthy. Defender CSPM isn\'t needed to see this foundation; it adds attack paths, agentless scanning and governance. Only the standards you\'ve assigned can be read: adding PCI DSS or ISO 27001 assigns an Azure Policy initiative from Environment settings.',
  },

  /* -------------------------------------------- Defender plans and multicloud connectors */
  {
    id: 'sec-ps-plans-multicloud', title: 'Turn on plans and connect AWS and GCP', icon: '☁️', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Contoso also runs a few workloads in AWS and a data project in GCP. You\'ll enable the Azure plan for servers, then connect both clouds with security connectors. One connector offering needs Defender CSPM first, so you\'ll hit that refusal on purpose. The accounts are made up and nothing here is real Azure.',
    learn: ['Plans are switched on per resource type, with sub-plans for servers', 'A security connector holds an environment and the offerings you turn on', 'Defender CSPM is a prerequisite for the Defender CSPM offering in AWS and GCP', 'AWS needs a 12-digit account id, GCP the project number'],
    topics: ['workload-protection-plans-and-multicloud'],
    tasks: [
      { text: 'Create **rg-multicloud** and turn on **Defender for Servers Plan 2** (plan name **VirtualMachines**, sub-plan **P2**).', cli: 'az group create -n rg-multicloud -l eastus && az security pricing create -n VirtualMachines --tier standard --subplan P2', check: (s) => ev(s, 'sec.pricing', (d) => d.name === 'VirtualMachines' && d.subplan === 'P2') },
      { text: 'Connect the AWS account **123456789012** as **aws-prod** with the **DefenderCspmAws** offering. It will be refused, because Defender CSPM is still off.', cli: `az security security-connector create -g rg-multicloud -n aws-prod --location centralus --environment-name AWS --hierarchy-identifier 123456789012 --offerings '[{"offeringType":"DefenderCspmAws"}]'`, check: (s) => ran(s, 'security-connector create') && !ev(s, 'sec.connector') },
      { text: 'Turn on **Defender CSPM** (plan **CloudPosture**), then run the same connector command again.', cli: `az security pricing create -n CloudPosture --tier standard && az security security-connector create -g rg-multicloud -n aws-prod --location centralus --environment-name AWS --hierarchy-identifier 123456789012 --offerings '[{"offeringType":"DefenderCspmAws"}]'`, check: (s) => ev(s, 'sec.connector', (d) => d.name === 'aws-prod' && d.environment === 'AWS') },
      { text: 'Connect the GCP project **843025268399** as **gcp-data** with the **CspmMonitorGcp** offering.', cli: `az security security-connector create -g rg-multicloud -n gcp-data --location centralus --environment-name GCP --hierarchy-identifier 843025268399 --offerings '[{"offeringType":"CspmMonitorGcp"}]'`, check: (s) => ev(s, 'sec.connector', (d) => d.name === 'gcp-data' && d.environment === 'GCP') },
      { text: 'List the connectors to see both clouds in one place.', cli: 'az security security-connector list -o table', check: (s) => all(s, 'sec.connector').length >= 2 && ran(s, 'security-connector list') },
    ],
    wrap: 'Each plan is its own switch, and servers have two sub-plans. A security connector is the object that links an AWS account or a GCP project, and the offerings inside it decide what Defender does there. The Defender CSPM offerings need the Azure CSPM plan first, which is why the first attempt failed. In the real portal the connector wizard also builds the AWS CloudFormation stack or the GCP setup script; here you only see the Azure side.',
  },

  /* -------------------------------------------- agentless scanning through plan extensions */
  {
    id: 'sec-ps-agentless-vuln', title: 'Find an unprotected VM and add agentless scanning', icon: '🔍', level: 'Intermediate', minutes: 8, start: 'shell',
    intro: 'A new VM at Contoso has no endpoint protection and nobody installed a scanner. Defender for Servers can scan the disk snapshot without an agent. You\'ll see the gap, try a sub-plan that doesn\'t exist, then turn the plan and its agentless scanning extension on. Nothing here is real Azure. Defender External Attack Surface Management has no CLI, so that part stays in the lesson.',
    learn: ['A recommendation turns healthy when the plan that fixes it is on', 'Agentless scanning is an extension of the Servers plan, not a separate product', 'Sub-plans are P1 and P2 for servers; anything else is refused', 'Plan 2 is the one that includes vulnerability management features'],
    topics: ['vulnerability-management-and-easm'],
    tasks: [
      { text: 'Create **rg-vuln** and a VM **vm-app01**, then list the recommendations. **Endpoint protection should be installed on your machines** will be Unhealthy.', cli: 'az group create -n rg-vuln -l eastus && az vm create -g rg-vuln -n vm-app01 --image Ubuntu2204 --size Standard_B1s --generate-ssh-keys && az security assessment list -o table', check: (s) => ev(s, 'vm.create', (d) => d.name === 'vm-app01') && ev(s, 'sec.assessment.list', (d) => d.unhealthy > 0) },
      { text: 'Try Servers sub-plan **P3**. It will be refused, because only P1 and P2 exist.', cli: 'az security pricing create -n VirtualMachines --tier standard --subplan P3', check: (s) => ran(s, '--subplan P3') && !ev(s, 'sec.pricing', (d) => d.name === 'VirtualMachines') },
      { text: 'Turn on **Plan 2** with the **AgentlessVmScanning** extension.', cli: 'az security pricing create -n VirtualMachines --tier standard --subplan P2 --extensions name=AgentlessVmScanning isEnabled=True', check: (s) => ev(s, 'sec.pricing', (d) => d.name === 'VirtualMachines' && d.subplan === 'P2' && d.extensions?.AgentlessVmScanning === true) },
      { text: 'List the recommendations again. The endpoint protection one should now be Healthy.', cli: 'az security assessment list -o table', check: (s) => { const l = all(s, 'sec.assessment.list'); return l.length >= 2 && l[l.length - 1].unhealthy < l[0].unhealthy; } },
    ],
    wrap: 'Defender for Servers Plan 2 brings in Defender for Endpoint and vulnerability assessment, and agentless scanning reads a snapshot of the disk so nothing runs on the VM. Extensions are switched on inside the plan, which is why the command is the same pricing command you already know. Defender EASM is a separate Azure resource with a portal and REST experience, so there is nothing to type for it here.',
  },

  /* -------------------------------------------- Sentinel workspace, roles and connectors */
  {
    id: 'sec-ps-sentinel-workspace-connectors', title: 'Onboard Sentinel, assign roles and connect sources', icon: '🛰️', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Contoso is starting a security operations team. You\'ll create the Log Analytics workspace, add Microsoft Sentinel to it, give an analyst the Responder role, and connect Defender for Cloud, Microsoft Entra ID and Key Vault audit logs. Nothing here is real Azure. Installing solutions from the Content Hub is portal-only, so you\'ll look at rule templates instead.',
    learn: ['Sentinel is added to a workspace with an onboarding state named default', 'Nothing works on a workspace that isn\'t onboarded', 'Sentinel Reader, Responder and Contributor differ in what they can change', 'Data connectors and diagnostic settings bring data into workspace tables'],
    topics: ['sentinel-workspaces-and-roles', 'sentinel-content-hub-and-connectors'],
    tasks: [
      { text: 'Create **rg-sentinel** in East US and the workspace **law-sentinel-prod**.', cli: 'az group create -n rg-sentinel -l eastus && az monitor log-analytics workspace create -g rg-sentinel -n law-sentinel-prod', check: (s) => ev(s, 'law.create', (d) => d.name === 'law-sentinel-prod') },
      { text: 'List the data connectors **before** onboarding. It will be refused: the workspace isn\'t a Sentinel workspace yet.', cli: 'az sentinel data-connector list -g rg-sentinel -w law-sentinel-prod', check: (s) => ran(s, 'data-connector list') && !ev(s, 'sec.sentinel.onboard') },
      { text: 'Onboard the workspace to Microsoft Sentinel.', cli: 'az sentinel onboarding-state create -n default -g rg-sentinel -w law-sentinel-prod', check: (s) => ev(s, 'sec.sentinel.onboard', (d) => d.workspace === 'law-sentinel-prod') },
      { text: 'Create the analyst **Tomas Berg** (tomas@' + T + ') and give him **Microsoft Sentinel Responder** on rg-sentinel, so he can work incidents but not create rules.', cli: `az ad user create --display-name "Tomas Berg" --user-principal-name tomas@${T} --password "Contoso!2026x" && az role assignment create --assignee tomas@${T} --role "Microsoft Sentinel Responder" --resource-group rg-sentinel`, check: (s) => ev(s, 'sec.sentinel.role', (d) => d.role === 'Microsoft Sentinel Responder' && d.scope === 'rg/rg-sentinel') },
      { text: 'Connect **Defender for Cloud** alerts as **asc-alerts**, and **Microsoft Entra ID** sign-in logs as **entra-signins**.', cli: `az sentinel data-connector create -g rg-sentinel -w law-sentinel-prod -n asc-alerts --azure-security-center "subscription-id=${SUB_ID} data-types={alerts:{state:Enabled}}" && az sentinel data-connector create -g rg-sentinel -w law-sentinel-prod -n entra-signins --azure-active-directory "tenant-id=${TENANT} data-types={alerts:{state:Enabled}}"`, check: (s) => ev(s, 'sec.sentinel.connector', (d) => d.kind === 'AzureSecurityCenter') && ev(s, 'sec.sentinel.connector', (d) => d.kind === 'AzureActiveDirectory') },
      { text: 'Create a Key Vault **kv-sentinel-demo01** and send its **audit** logs to the workspace with a diagnostic setting **diag-kv-audit**.', cli: `az keyvault create -g rg-sentinel -n kv-sentinel-demo01 --enable-rbac-authorization true && az monitor diagnostic-settings create --name diag-kv-audit --resource ${id('rg-sentinel', KV, 'kv-sentinel-demo01')} --workspace law-sentinel-prod --logs ${AUDIT}`, check: (s) => ev(s, 'adm.diag', (d) => d.resource === 'kv-sentinel-demo01' && d.workspace === 'law-sentinel-prod') },
      { text: 'Ask KQL which Key Vault operations were **Forbidden**, and from which IP address.', cli: 'az monitor log-analytics query -w law-sentinel-prod --analytics-query "AzureDiagnostics | where ResultType == \'Forbidden\' | summarize count() by CallerIPAddress"', check: (s) => ev(s, 'adm.kql', (d) => d.table === 'azurediagnostics' && d.ops.includes('where')) },
      { text: 'List the analytics rule templates that content solutions give you.', cli: 'az sentinel alert-rule template list -g rg-sentinel -w law-sentinel-prod -o table', check: (s) => ev(s, 'sec.sentinel.template') },
    ],
    wrap: 'Microsoft Sentinel is added to a Log Analytics workspace, and until you create the onboarding state the Sentinel commands refuse to work. Assign Sentinel roles at the resource group that holds the workspace: Reader reads, Responder also manages incidents, Contributor also builds rules and connectors. Connectors bring data into the workspace tables, and Azure resource logs arrive through diagnostic settings. In the portal, a Content Hub solution installs connectors, rules, workbooks and playbooks together; the templates you listed are the rules part of that.',
  },

  {
    id: 'sec-ps-sentinel-collection-rules', title: 'Collect Syslog, CEF and Windows events with data collection rules', icon: '📡', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Contoso has firewalls that speak CEF and domain controllers that write Windows Security events. Both reach the workspace through the Azure Monitor Agent and a data collection rule. You\'ll build the Linux log forwarder, create two rules and associate them, then review who changed what in the activity log. Data from these rules isn\'t simulated, so the lab ends at the rule and the association.',
    learn: ['A Linux forwarder VM with the Azure Monitor Agent for Syslog and CEF', 'A data collection rule per source type, kept in the same region as the machine', 'Associating a rule with a machine is what starts collection', 'The activity log as your own audit trail for these changes'],
    topics: ['sentinel-syslog-cef-windows-events'],
    tasks: [
      { text: 'Create **rg-collect** in East US, the workspace **law-collect-prod** and a Linux VM **vm-fwd01** that will act as the log forwarder.', cli: 'az group create -n rg-collect -l eastus && az monitor log-analytics workspace create -g rg-collect -n law-collect-prod && az vm create -g rg-collect -n vm-fwd01 --image Ubuntu2204 --size Standard_B1s --generate-ssh-keys', check: (s) => ev(s, 'law.create', (d) => d.name === 'law-collect-prod') && ev(s, 'vm.create', (d) => d.name === 'vm-fwd01') },
      { text: 'Create a data collection rule **dcr-syslog-cef** for the forwarder (Syslog and CEF streams), then associate it with vm-fwd01.', cli: `az monitor data-collection rule create -g rg-collect -n dcr-syslog-cef --location eastus --rule-file syslog-cef-dcr.json --workspace law-collect-prod && az monitor data-collection rule association create --name dcra-syslog-cef --rule-id ${id('rg-collect', DCR, 'dcr-syslog-cef')} --resource ${id('rg-collect', VM, 'vm-fwd01')}`, check: (s) => ev(s, 'adm.dcr', (d) => d.name === 'dcr-syslog-cef') && ev(s, 'adm.dcr.assoc', (d) => d.dcr === 'dcr-syslog-cef' && d.vm === 'vm-fwd01') },
      { text: 'Create a second rule **dcr-win-security** for Windows Security events and associate it with the same machine. A rule must be in the machine\'s region, so use East US.', cli: `az monitor data-collection rule create -g rg-collect -n dcr-win-security --location eastus --rule-file windows-security-dcr.json --workspace law-collect-prod && az monitor data-collection rule association create --name dcra-win-security --rule-id ${id('rg-collect', DCR, 'dcr-win-security')} --resource ${id('rg-collect', VM, 'vm-fwd01')}`, check: (s) => ev(s, 'adm.dcr.assoc', (d) => d.dcr === 'dcr-win-security') },
      { text: 'Review the activity log for rg-collect from the last hour: this is the audit trail of everything you just changed.', cli: 'az monitor activity-log list -g rg-collect --offset 1h -o table', check: (s) => ev(s, 'adm.activity', (d) => d.rg === 'rg-collect' && d.count > 0) },
    ],
    wrap: 'The Azure Monitor Agent does nothing until a data collection rule is associated with the machine. One rule can carry several data sources and one machine can have several rules, but the rule must sit in the machine\'s region. Syslog and CEF go through a Linux forwarder and land in the Syslog and CommonSecurityLog tables; Windows Security events land in SecurityEvent. The activity log records the rule and association changes themselves.',
  },

  /* -------------------------------------------- custom tables and retention */
  {
    id: 'sec-ps-sentinel-custom-table', title: 'Create a custom table and set its retention', icon: '🗄️', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Contoso\'s partner sends a JSON feed that no built-in table fits, and the auditor wants a year of it. You\'ll create a custom table, set how long it stays hot and how long it is kept in total, hit the limits on purpose, and move it to the Basic plan to save cost. Nothing here is real Azure. Sending data through the Logs Ingestion API is not simulated.',
    learn: ['Custom table names end in _CL and need a TimeGenerated column', 'Retention is 4 to 730 days, total retention up to 2556 days', 'Basic plan tables keep 30 days of interactive retention', 'Total retention includes the time spent in long-term storage'],
    topics: ['sentinel-custom-tables-and-retention'],
    tasks: [
      { text: 'Create **rg-logs** and the workspace **law-logs**.', cli: 'az group create -n rg-logs -l eastus && az monitor log-analytics workspace create -g rg-logs -n law-logs', check: (s) => ev(s, 'law.create', (d) => d.name === 'law-logs') },
      { text: 'Try to create **PartnerFeed_CL** with only a **Message** column. It will be refused: every custom table needs **TimeGenerated**.', cli: 'az monitor log-analytics workspace table create -g rg-logs --workspace-name law-logs -n PartnerFeed_CL --columns Message=string', check: (s) => ran(s, 'table create') && !ev(s, 'sec.table', (d) => d.action === 'create') },
      { text: 'Create **PartnerFeed_CL** properly: columns **TimeGenerated**, **Message** and **SourceIp**, 90 days of interactive retention and 365 days in total.', cli: 'az monitor log-analytics workspace table create -g rg-logs --workspace-name law-logs -n PartnerFeed_CL --columns TimeGenerated=datetime Message=string SourceIp=string --retention-time 90 --total-retention-time 365', check: (s) => ev(s, 'sec.table', (d) => d.name === 'PartnerFeed_CL' && d.action === 'create' && d.retention === 90 && d.total === 365) },
      { text: 'Ask for **3000** days of total retention. It will be refused: the maximum is 2556.', cli: 'az monitor log-analytics workspace table update -g rg-logs --workspace-name law-logs -n PartnerFeed_CL --total-retention-time 3000', check: (s) => ran(s, '--total-retention-time 3000') && !ev(s, 'sec.table', (d) => d.action === 'update') },
      { text: 'Move the table to the **Basic** plan, because nobody runs analytics rules on this feed. Keep 365 days in total.', cli: 'az monitor log-analytics workspace table update -g rg-logs --workspace-name law-logs -n PartnerFeed_CL --plan Basic --total-retention-time 365', check: (s) => ev(s, 'sec.table', (d) => d.name === 'PartnerFeed_CL' && d.action === 'update' && d.plan === 'Basic' && d.total === 365 && d.retention === 30) },
      { text: 'Show the table and read the plan, the retention and the archive period.', cli: 'az monitor log-analytics workspace table show -g rg-logs --workspace-name law-logs -n PartnerFeed_CL', check: (s) => ev(s, 'sec.table.show', (d) => d.name === 'PartnerFeed_CL') },
    ],
    wrap: 'A custom table is a name ending in _CL plus a schema with TimeGenerated. Interactive retention is how long data stays queryable at full speed, and total retention is how long it is kept at all; the difference sits in cheaper long-term storage. Moving a table to Basic cuts the ingestion cost but fixes interactive retention at 30 days and limits what you can do with the data, so it suits high-volume logs you only search. The Auxiliary plan and the data lake tier are set from the portal or the API, not this command.',
  },

  /* -------------------------------------------- analytics rule, automation rule, incident */
  {
    id: 'sec-ps-sentinel-automation-flow', title: 'Detect, triage automatically and close an incident', icon: '🤖', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Contoso wants brute-force sign-ins detected and handed to the right analyst without anyone clicking. In Sentinel that is an analytics rule that raises incidents and an automation rule that triages them. You\'ll build both, create an incident to see the automation run, then close it the right way. Nothing here is real Azure. Running a playbook (a Logic App) isn\'t simulated, but you\'ll see the permission warning real Azure gives.',
    learn: ['An analytics rule needs a query on a table that exists', 'An automation rule runs when an incident is created or updated, lowest order first', 'Actions can assign an owner, change status or severity, or run a playbook', 'Closing an incident requires a classification'],
    topics: ['sentinel-automation-and-playbooks'],
    tasks: [
      { text: 'Create **rg-soc**, the workspace **law-soc**, and onboard it to Sentinel.', cli: 'az group create -n rg-soc -l eastus && az monitor log-analytics workspace create -g rg-soc -n law-soc && az sentinel onboarding-state create -n default -g rg-soc -w law-soc', check: (s) => ev(s, 'sec.sentinel.onboard', (d) => d.workspace === 'law-soc') },
      { text: 'Try a rule on **FirewallLogs_CL**, a custom table that doesn\'t exist. It will be refused.', cli: `az sentinel alert-rule create -g rg-soc -w law-soc -n rule-firewall --scheduled "query='FirewallLogs_CL | take 10' query-frequency=PT1H query-period=PT1H severity=Low trigger-operator=GreaterThan trigger-threshold=0 enabled=true"`, check: (s) => ran(s, 'rule-firewall') && !ev(s, 'sec.sentinel.rule') },
      { text: 'Create the scheduled rule **rule-bruteforce**: sign-in failures (error 50126) over 10 per IP address, every hour, severity High.', cli: `az sentinel alert-rule create -g rg-soc -w law-soc -n rule-bruteforce --scheduled ${RULE_Q}`, check: (s) => ev(s, 'sec.sentinel.rule', (d) => d.name === 'rule-bruteforce' && d.severity === 'High' && d.table === 'signinlogs') },
      { text: 'Create the analyst **Tomas Berg**, then an automation rule **auto-triage** that runs when an incident is **created**: set the status to **Active** and assign it to Tomas.', cli: `az ad user create --display-name "Tomas Berg" --user-principal-name tomas@${T} --password "Contoso!2026x" && az sentinel automation-rule create -g rg-soc -w law-soc -n auto-triage --display-name "Assign and activate" --order 1 --triggering-logic ${TRIG} --actions ${ACTS}`, check: (s) => ev(s, 'sec.sentinel.automation', (d) => d.name === 'auto-triage' && d.trigger === 'Incidents.Created') },
      { text: 'Create an incident **inc-001** (severity High, status New) and watch the automation rule act on it.', cli: 'az sentinel incident create -g rg-soc -w law-soc -n inc-001 --title "Brute force from 203.0.113.9" --severity High --status New', check: (s) => ev(s, 'sec.sentinel.incident', (d) => d.name === 'inc-001' && d.automated && d.status === 'Active' && d.owner === `tomas@${T}`) },
      { text: 'Try to close inc-001 without saying why. It will be refused.', cli: 'az sentinel incident update -g rg-soc -w law-soc -n inc-001 --status Closed', check: (s) => ran(s, 'incident update') && !ev(s, 'sec.sentinel.incident', (d) => d.status === 'Closed') },
      { text: 'Close it with a classification: **FalsePositive**.', cli: 'az sentinel incident update -g rg-soc -w law-soc -n inc-001 --status Closed --classification FalsePositive', check: (s) => ev(s, 'sec.sentinel.incident', (d) => d.name === 'inc-001' && d.status === 'Closed' && d.classification === 'FalsePositive') },
    ],
    wrap: 'An analytics rule is a scheduled KQL query: it must reference a table that exists in the workspace, and its frequency and lookback are bounded. When it matches, Sentinel raises an incident, and automation rules then run in order. They can assign an owner, change status or severity, add tasks or start a playbook. A playbook is a Logic App, and Sentinel itself needs the Microsoft Sentinel Automation Contributor role on the playbook\'s resource group before it can run one. Every closed incident carries a classification, which feeds the false-positive tuning of your rules.',
  },
];
