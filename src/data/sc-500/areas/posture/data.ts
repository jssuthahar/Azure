/**
 * SC-500 posture area: problem cards, exam-format items, games, comparisons
 * and service cards. Every item is ORIGINAL, written from the official skills
 * outline; none are real or recalled exam questions. Prices are never written
 * as amounts: they come from the Microsoft pricing pages and change.
 */
import type { ProblemSolution } from '../../../az-900/problem-solution';
import type { FormatItem } from '../../../az-900/exam-items';
import type { SortSet, Riddle } from '../../../az-900/games';
import type { Comparison } from '../../../az-900/compare';
import type { Service } from '../../../az-900/services';

const ps = (problem: string, solution: string, tool: string, pairs: [string, string, string][]): ProblemSolution => ({ problem, solution, tool, pairs: pairs.map(([icon, pain, fix]) => ({ icon, pain, fix })) });

export const PROBLEMS: Record<string, ProblemSolution> = {
  'defender-cspm-and-attack-paths': ps('Defender for Cloud lists 900 recommendations and the team doesn\'t know which one to fix first.', 'Turn on Defender CSPM, start from the attack paths, and prove compliance on the regulatory dashboard.', 'Defender CSPM', [['🧭', 'Every recommendation looks equal', 'Attack paths rank what an attacker can really chain'], ['🔎', 'Custom questions need a ticket to the cloud team', 'Cloud security explorer queries the security graph'], ['📋', 'The auditor wants ISO 27001 evidence', 'Add the standard to the regulatory compliance dashboard']]),
  'workload-protection-plans-and-multicloud': ps('The company runs Azure, a few AWS accounts and a GCP project, and only Azure is watched.', 'Switch on the plans that match the workloads and connect AWS and GCP with native connectors.', 'Defender plans and connectors', [['🧩', 'One plan switch for everything', 'Plans per resource type, set per environment'], ['☁️', 'AWS accounts invisible', 'An AWS connector with CloudFormation or Terraform'], ['🔑', 'Long-lived access keys in a vault', 'Federated trust, no stored secret']]),
  'vulnerability-management-and-easm': ps('A scanner agent was never installed on 40 VMs, and nobody knows which domains the marketing team registered.', 'Scan VMs with Defender Vulnerability Management and map the outside with Defender EASM.', 'Defender Vulnerability Management and EASM', [['🖥️', 'Agents missing on some VMs', 'Agentless scanning with Servers Plan 2 or Defender CSPM'], ['🌐', 'Forgotten domains and hosts', 'EASM discovery from seeds into an inventory'], ['⚖️', 'Patching everything at once', 'Risk-based prioritisation']]),
  'sentinel-workspaces-and-roles': ps('Every analyst can delete the workspace, and the playbook resource group is nobody\'s job.', 'Create the workspace once, connect it to the Defender portal and assign least-privilege Sentinel roles on its resource group.', 'Sentinel workspace and roles', [['👑', 'Everyone is Contributor', 'Reader, Responder and Contributor on the resource group'], ['🏠', 'Two portals, two sets of settings', 'Connect the workspace to the Defender portal'], ['🤖', 'Playbooks can\'t be run by the SOC', 'Playbook Operator to run, Logic App Contributor to build']]),
  'sentinel-content-hub-and-connectors': ps('The SIEM is installed and empty, because no source is connected.', 'Install solutions from the content hub and connect Azure sources.', 'Content hub and data connectors', [['📦', 'Rules and connectors built by hand', 'Solutions bundle connector, rules and workbooks'], ['📜', 'No subscription activity in the SIEM', 'The Azure Activity connector'], ['🗝️', 'Key Vault access invisible', 'A diagnostic setting to the workspace']]),
  'sentinel-syslog-cef-windows-events': ps('Firewalls speak CEF, the domain controllers write Windows events, and nothing reaches the workspace.', 'Collect them through the Azure Monitor Agent and data collection rules.', 'Syslog, CEF and Windows connectors via AMA', [['🔥', 'Appliances can\'t run an agent', 'A Linux log forwarder with AMA'], ['🪟', 'Every event is 40 GB a day', 'Common or Minimal event set, or custom XPath'], ['🔁', 'Same facility in Syslog and CEF', 'Separate facilities or a DCR transformation']]),
  'sentinel-custom-tables-and-retention': ps('A partner feed has no table, and regulators want seven years of logs that the SOC rarely queries.', 'Create a custom table for the feed and move low-value data to the data lake tier.', 'Custom tables, tiers and retention', [['🧱', 'No table for the partner JSON', 'A DCR-based custom table ending in _CL'], ['💸', 'Hot storage for old logs', 'Total retention up to 12 years'], ['🧊', 'Compliance logs never queried', 'Data lake tier, with KQL jobs when needed']]),
  'sentinel-automation-and-playbooks': ps('Analysts spend the first hour of every incident assigning it, tagging it and opening a ticket.', 'Let automation rules triage and playbooks respond.', 'Automation rules and playbooks', [['🏷️', 'Manual tagging and assignment', 'Automation rule actions'], ['🎫', 'Tickets opened by hand', 'A playbook with a Logic Apps connector'], ['🔕', 'Pen-test noise', 'A rule with an expiration date']]),
  'purview-audit-in-defender-xdr': ps('Someone changed a detection rule and nobody knows who.', 'Search the audit log from the Defender portal, and hunt with KQL.', 'Audit search and advanced hunting', [['🕵️', 'No record of admin changes', 'Defender activities are audited automatically'], ['📤', 'Report for legal', 'Export search results'], ['📊', 'Counting events by user', 'CloudAppEvents in advanced hunting']]),
  'security-copilot-setup': ps('The pilot is open to everyone, nobody owns the capacity bill, and a third-party plugin was added by a contributor.', 'Create capacity, scope roles, restrict plugins and give agents their own identity.', 'Security Copilot workspace, roles, plugins and agents', [['💳', 'SCUs running with no owner', 'Capacity bound to a workspace, with Azure Contributor or Owner'], ['🔌', 'Untested custom plugins', 'Plugin settings: owners only'], ['🤖', 'Agent runs as an admin\'s account', 'A Microsoft Entra Agent ID']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'yesno', id: 'sec-ps-yn-cspm', domain: 4, objective: '4.1.1', statements: [
    { text: 'Attack path analysis is available with the Foundational CSPM plan.', answer: false },
    { text: 'Cloud security explorer queries the cloud security graph for assets, exposure and permissions.', answer: true },
    { text: 'The Foundational CSPM plan includes the Microsoft cloud security benchmark and secure score at no cost.', answer: true },
  ], explanation: '**Attack path analysis**, the cloud security explorer, governance rules and agentless scanning belong to the paid **Defender CSPM** plan. **Foundational CSPM** is free and gives recommendations, secure score and the **Microsoft cloud security benchmark**.' },
  { kind: 'dropdown', id: 'sec-ps-dd-compliance', domain: 4, objective: '4.1.2', question: 'Complete each statement about regulatory compliance in Microsoft Defender for Cloud.', parts: [
    'The standard assigned by default to an Azure subscription is ',
    { options: ['the Microsoft cloud security benchmark', 'ISO 27001', 'PCI DSS', 'No standard is assigned'], answer: 0 },
    '. To add another standard to a subscription, a user needs at least the ',
    { options: ['Security Reader role', 'Owner or Policy Contributor role', 'Reader role', 'Billing Reader role'], answer: 1 },
    ' role.',
  ], explanation: 'The **Microsoft cloud security benchmark** is assigned automatically when Defender for Cloud is enabled. Assigning more standards needs **Owner** or **Policy Contributor**, because standards are Azure Policy initiatives.' },
  { kind: 'order', id: 'sec-ps-order-aws', domain: 4, objective: '4.1.4', question: 'You must connect a single AWS account to Microsoft Defender for Cloud with the Defender CSPM plan, without storing long-lived AWS keys. Which five actions should you perform in sequence?', actions: ['In Environment settings, add an Amazon Web Services environment', 'Enter the connector name, account type and AWS account ID', 'Select the Defender plans to enable', 'Choose the permissions type and the deployment method', 'Run the generated template in the AWS account', 'Create an IAM user access key and paste it into Defender for Cloud'], answer: [0, 1, 2, 3, 4], explanation: 'The wizard collects account details, plans and access settings, then you run the **CloudFormation** (or Terraform) template in AWS. It creates IAM roles that Defender for Cloud assumes through **federated trust**, so an access key is never needed.' },
  { kind: 'yesno', id: 'sec-ps-yn-vm', domain: 4, objective: '4.1.5', statements: [
    { text: 'Agentless vulnerability scanning of Azure VMs is included with Defender for Servers Plan 2.', answer: true },
    { text: 'Agent-based vulnerability scanning in Defender for Servers uses the Microsoft Defender for Endpoint sensor.', answer: true },
    { text: 'Security baselines assessment in Defender Vulnerability Management is available with Defender for Servers Plan 1.', answer: false },
  ], explanation: 'Agentless scanning needs **Plan 2** (or Defender CSPM). Agent-based scanning works with **Plan 1 and Plan 2** through the Defender for Endpoint sensor. Premium capabilities such as **security baselines assessment** need **Plan 2**.' },
  { kind: 'dropdown', id: 'sec-ps-dd-easm', domain: 4, objective: '4.1.6', question: 'Complete each statement about Microsoft Defender External Attack Surface Management.', parts: [
    'Discovery starts from known organisation assets called ',
    { options: ['seeds', 'baselines', 'initiatives', 'connectors'], answer: 0 },
    '. A private IP address ',
    { options: ['can be used as a seed', 'cannot be used as a seed'], answer: 1 },
    ' because Defender EASM works from the outside.',
  ], explanation: 'Defender EASM follows connections outward from **seeds** such as domains, IP blocks and hosts. It is an outside-in view, so **private IP addresses** can\'t be seeds.' },
  { kind: 'yesno', id: 'sec-ps-yn-roles', domain: 4, objective: '4.2.2', statements: [
    { text: 'A user who holds Microsoft Sentinel Responder can manage incidents.', answer: true },
    { text: 'Microsoft Sentinel Playbook Operator allows a user to edit the logic of a playbook.', answer: false },
    { text: 'Microsoft Sentinel Automation Contributor is assigned to the Microsoft Sentinel service account so that automation rules can run playbooks.', answer: true },
  ], explanation: '**Responder** adds incident management to Reader. **Playbook Operator** only runs playbooks; editing needs **Logic App Contributor**. **Automation Contributor** is not meant for user accounts: it lets Sentinel run playbooks from automation rules.' },
  { kind: 'order', id: 'sec-ps-order-cef', domain: 4, objective: '4.2.5', question: 'Firewalls must send CEF messages to Microsoft Sentinel through the Azure Monitor Agent. Which five actions should you perform in sequence?', actions: ['Deploy a Linux VM to act as the log forwarder', 'Install the Common Event Format (CEF) via AMA solution from the content hub', 'Create a data collection rule that targets the forwarder', 'Run the installation script on the forwarder to configure the syslog daemon', 'Point the firewalls at the forwarder and check the CommonSecurityLog table', 'Install the legacy Log Analytics agent on each firewall'], answer: [0, 1, 2, 3, 4], explanation: 'A forwarder collects from devices that can\'t run an agent. Install the solution and connector, create the **data collection rule**, run the script that sets up **rsyslog or syslog-ng**, then point devices at it. CEF lands in **CommonSecurityLog**.' },
  { kind: 'dropdown', id: 'sec-ps-dd-retention', domain: 4, objective: '4.2.9', question: 'Complete each statement about retention for a Microsoft Sentinel table.', parts: [
    'Data kept for real-time analytics rules and hunting is controlled by ',
    { options: ['analytics retention', 'total retention', 'the table plan name', 'the DCR region'], answer: 0 },
    '. Total retention for the lake can be extended to ',
    { options: ['90 days', '2 years', '12 years', '99 years'], answer: 2 },
    '.',
  ], explanation: '**Analytics retention** is the interactive period in the Analytics tier (up to two years). **Total retention** covers the whole time data is kept, including the lake, and can reach **12 years**.' },
  { kind: 'yesno', id: 'sec-ps-yn-auto', domain: 4, objective: '4.2.8', statements: [
    { text: 'An automation rule can be triggered when an incident is created.', answer: true },
    { text: 'An automation rule with an incident trigger can run a playbook that has an alert trigger.', answer: false },
    { text: 'The actions in an automation rule run in the order in which they are listed.', answer: true },
  ], explanation: 'Triggers are **incident created**, **incident updated** and **alert created**. The playbook trigger must match the rule trigger. Actions run **in the listed order**, and rules themselves run in their own order.' },
  { kind: 'dropdown', id: 'sec-ps-dd-copilot', domain: 4, objective: '4.3.2', question: 'Complete each statement about Microsoft Security Copilot.', parts: [
    'Security Copilot capacity is measured in ',
    { options: ['Security Compute Units', 'virtual cores', 'data lake credits', 'user licences only'], answer: 0 },
    ', and the two roles specific to the platform are ',
    { options: ['Owner and Contributor', 'Reader and Operator', 'Analyst and Administrator', 'Publisher and Consumer'], answer: 0 },
    '.',
  ], explanation: 'Capacity is bought as **Security Compute Units (SCUs)**, billed hourly. Security Copilot has its own **Owner** and **Contributor** roles; they control the platform and give no access to security data on their own.' },
  { kind: 'yesno', id: 'sec-ps-yn-audit', domain: 4, objective: '4.2.10', statements: [
    { text: 'Audit log search in the Microsoft Defender portal is the same capability as audit search in the Microsoft Purview portal.', answer: true },
    { text: 'A user needs the View-Only Audit Logs or Audit Logs role in Exchange Online to search the audit log.', answer: true },
    { text: 'Actions such as isolating a device in Defender for Endpoint must be enabled for auditing one by one.', answer: false },
  ], explanation: 'Both portals run the **same audit search**. The user needs **View-Only Audit Logs** or **Audit Logs**. Auditing for Defender and Defender for Endpoint is **on automatically**, as long as auditing is turned on in Purview.' },
];

export const SORT: SortSet[] = [
  {
    id: 'sec-ps-which-defender-part', title: 'Which Defender part is it?', icon: '🛡️', intro: 'Pick the plan or capability that does the job.', topic: 'defender-cspm-and-attack-paths',
    buckets: ['Foundational CSPM', 'Defender CSPM', 'Defender for Servers', 'Defender EASM'],
    items: [
      { text: 'Secure score and the Microsoft cloud security benchmark at no cost', bucket: 0, why: 'Both come with the free Foundational CSPM plan.' },
      { text: 'Recommendations and asset inventory with no plan to buy', bucket: 0, why: 'Free, on by default.' },
      { text: 'Attack paths that chain an exposed VM to sensitive data', bucket: 1, why: 'Attack path analysis is a Defender CSPM feature.' },
      { text: 'A graph query for VMs with high-severity findings and internet exposure', bucket: 1, why: 'Cloud security explorer needs Defender CSPM.' },
      { text: 'File integrity monitoring and just-in-time VM access', bucket: 2, why: 'Defender for Servers Plan 2 features.' },
      { text: 'Defender for Endpoint sensor on a server', bucket: 2, why: 'Included in Plans 1 and 2.' },
      { text: 'Find domains and hosts that the company forgot it owned', bucket: 3, why: 'Discovery from seeds builds the external inventory.' },
      { text: 'Rank internet-facing assets by exposure from the outside', bucket: 3, why: 'Defender EASM dashboards.' },
    ],
  },
  {
    id: 'sec-ps-sentinel-where', title: 'Where does it live in Sentinel?', icon: '🛰️', intro: 'Match the job to the Sentinel part that does it.', topic: 'sentinel-automation-and-playbooks',
    buckets: ['Data connector', 'Automation rule', 'Playbook', 'Table setting'],
    items: [
      { text: 'Bring Azure subscription activity into the workspace', bucket: 0, why: 'The Azure Activity connector.' },
      { text: 'Collect CEF messages through a Linux forwarder', bucket: 0, why: 'CEF via AMA connector with a data collection rule.' },
      { text: 'Assign every high-severity incident to the on-call analyst', bucket: 1, why: 'A built-in rule action, no playbook needed.' },
      { text: 'Stop handling alerts after a penetration test ends', bucket: 1, why: 'An expiration date on the rule.' },
      { text: 'Disable a user account in Entra ID and post to Teams', bucket: 2, why: 'A Logic Apps playbook, which can call other services.' },
      { text: 'Open a ticket in an external system', bucket: 2, why: 'Playbooks connect to external systems.' },
      { text: 'Keep firewall logs for seven years at a low cost', bucket: 3, why: 'Total retention or the data lake tier.' },
      { text: 'Change a custom table from Analytics to Data Lake', bucket: 3, why: 'Done in the table\'s manage settings.' },
    ],
  },
];

export const RIDDLES: Riddle[] = [
  { answer: 'Attack path analysis', topic: 'defender-cspm-and-attack-paths', clues: ['I start outside your organisation and walk toward something valuable.', 'I need the paid Defender CSPM plan.', 'Fix one weak link in me and I disappear.'] },
  { answer: 'Cloud security explorer', topic: 'defender-cspm-and-attack-paths', clues: ['You build queries by choosing resource types and conditions.', 'I read the cloud security graph.', 'Reader and Security Reader can use me, but only Defender CSPM makes me complete.'] },
  { answer: 'Discovery seed', topic: 'vulnerability-management-and-easm', clues: ['I\'m a domain, an IP block or a host that you already know belongs to you.', 'Defender EASM follows my connections outward.', 'I can\'t be a private IP address.'] },
  { answer: 'Data collection rule', topic: 'sentinel-syslog-cef-windows-events', clues: ['The Azure Monitor Agent does nothing until I\'m associated with a machine.', 'I decide what to collect and where it goes.', 'I must be in the same region as the machine.'] },
  { answer: 'Automation rule', topic: 'sentinel-automation-and-playbooks', clues: ['I fire when an incident is created or updated, or an alert is created.', 'I can assign an owner or change severity without a playbook.', 'I can have an expiration date.'] },
  { answer: 'Security Compute Unit', topic: 'security-copilot-setup', clues: ['I\'m the unit that Security Copilot capacity is sold in.', 'I\'m billed by the hour.', 'You create me from an Azure subscription and attach me to a workspace.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'foundational-cspm-vs-defender-cspm',
    title: 'Foundational CSPM vs Defender CSPM',
    seoTitle: 'Foundational CSPM vs Defender CSPM | SC-500',
    description: 'What the free Foundational CSPM plan gives you in Microsoft Defender for Cloud and what the paid Defender CSPM plan adds: attack paths, security explorer and more.',
    answer: '**Foundational CSPM** is free and gives you asset inventory, recommendations, **secure score** and the **Microsoft cloud security benchmark**. **Defender CSPM** is the paid plan that adds **attack path analysis**, the **cloud security explorer**, agentless scanning, governance rules, regulatory compliance assessments, data and AI security posture, and the external attack surface view.',
    cols: ['Foundational CSPM', 'Defender CSPM'],
    rows: [
      ['Cost', 'Free', 'Paid, billed on the covered resources'],
      ['Asset inventory and recommendations', 'Yes', 'Yes'],
      ['Secure score and Microsoft cloud security benchmark', 'Yes', 'Yes'],
      ['Attack path analysis', '—', 'Yes'],
      ['Cloud security explorer', '—', 'Yes'],
      ['Agentless VM vulnerability and secrets scanning', '—', 'Yes'],
      ['Governance rules for remediation at scale', '—', 'Yes'],
      ['Regulatory compliance assessments', '—', 'Yes'],
      ['Data security and AI security posture', '—', 'Yes'],
    ],
    pick: [['Foundational CSPM', 'you need a free baseline: score, benchmark and recommendations'], ['Defender CSPM', 'you must prioritise by attacker path, query the graph, or assess other standards']],
    examTip: '"Show the path an attacker could take" or "query internet-exposed VMs with sensitive data access" = **Defender CSPM**. "Free secure score" = **Foundational CSPM**.',
    sim: { mode: 'governance', start: 3, tour: 'sec-defender-cspm', intro: 'Turn on Defender CSPM and read an attack path.' },
    lessons: ['defender-cspm-and-attack-paths', 'workload-protection-plans-and-multicloud'],
    faq: [['Do attack paths work without agentless scanning?', 'Attack path analysis and the security explorer need Defender CSPM, and Microsoft Learn lists agentless scanning of machines as a prerequisite for them.'], ['Can the Microsoft cloud security benchmark be turned off?', 'It is assigned automatically when Defender for Cloud is enabled and is the standard the secure score is based on.']],
  },
  {
    slug: 'sentinel-analytics-tier-vs-data-lake-tier',
    title: 'Analytics Tier vs Data Lake Tier in Microsoft Sentinel',
    seoTitle: 'Sentinel Analytics Tier vs Data Lake Tier | SC-500',
    description: 'Compare the Analytics tier and the Data Lake tier in Microsoft Sentinel: what each is for, what you can run on it, retention limits and when to move a table.',
    answer: 'The **Analytics tier** is hot storage for real-time detection: analytics rules, hunting, workbooks and playbooks all work. The **Data Lake tier** is cold, low-cost storage for compliance and forensics: you query it with **KQL jobs**, search jobs or notebooks, and it can\'t drive real-time analytics rules. Both can keep data up to **12 years** in total.',
    cols: ['Analytics tier', 'Data Lake tier'],
    rows: [
      ['Best for', 'Detections, alerting, hunting, workbooks', 'Compliance, trend analysis, forensics'],
      ['Ingestion cost', 'Standard', 'Minimal'],
      ['Query price included', 'Yes', 'No'],
      ['Real-time analytics features', 'Full', 'Limited (rules, hunting queries, workbooks, playbooks)'],
      ['Search jobs and summary rules', 'Yes', 'Yes'],
      ['Restore and data export', 'Yes', 'No'],
      ['Analytics retention', 'Up to 2 years', 'Not applicable'],
      ['Total retention', 'Up to 12 years', 'Up to 12 years'],
    ],
    pick: [['Analytics tier', 'a detection rule or a hunting query reads the table every day'], ['Data Lake tier', 'the data is for audit and investigation and is rarely queried']],
    examTip: 'A table feeding **analytics rules** stays in the **Analytics** tier. "Keep for seven years at the lowest cost, query occasionally" = **Data Lake** or long **total retention**.',
    sim: { mode: 'adminops', start: 0, tour: 'sec-sentinel-tables-retention', intro: 'Create a table and set its tier and retention.' },
    lessons: ['sentinel-custom-tables-and-retention'],
    faq: [['Can every table move to the data lake tier?', 'No. Some tables must stay in the Analytics tier because Microsoft security services need them for near-real-time analytics.'], ['What is the difference between analytics and total retention?', 'Analytics retention is how long data stays in the hot tier; total retention is how long it is kept altogether, including the lake.']],
  },
  {
    slug: 'sentinel-automation-rule-vs-playbook',
    title: 'Sentinel Automation Rule vs Playbook',
    seoTitle: 'Sentinel Automation Rule vs Playbook | SC-500',
    description: 'An automation rule decides when and applies simple actions; a playbook is a Logic App that does the complex work. Triggers, roles and when to choose each.',
    answer: 'An **automation rule** matches an incident or alert, then runs simple built-in actions (assign, change severity or status, add a tag or task) or calls a playbook. A **playbook** is an **Azure Logic App** that does the work that needs other services. Use the rule to decide, and the playbook to respond.',
    cols: ['Automation rule', 'Playbook'],
    rows: [
      ['What it is', 'Trigger, conditions and ordered actions', 'An Azure Logic App workflow'],
      ['Triggers', 'Incident created, incident updated, alert created', 'Incident, alert or entity trigger'],
      ['Built-in actions', 'Owner, severity, status, tags, tasks', 'Anything a Logic Apps connector supports'],
      ['Order', 'Rules run in a set order', 'Not applicable'],
      ['Expiration', 'Can have an expiration date', 'No'],
      ['To create or edit', 'Microsoft Sentinel Contributor', 'Logic App Contributor'],
      ['To run manually', '—', 'Microsoft Sentinel Playbook Operator'],
    ],
    pick: [['Automation rule', 'triage and housekeeping that Sentinel can do alone'], ['Playbook', 'you must call an external system or build a multi-step response']],
    examTip: 'For a rule to run a playbook, the Microsoft Sentinel service account needs **Microsoft Sentinel Automation Contributor** on the playbook\'s **resource group**, and the playbook trigger must match the rule trigger.',
    sim: { mode: 'adminops', start: 3, tour: 'sec-sentinel-automation', intro: 'Create an automation rule and grant playbook permission.' },
    lessons: ['sentinel-automation-and-playbooks'],
    faq: [['Can one playbook serve several analytics rules?', 'Yes. An automation rule can apply one playbook to many analytics rules at once.'], ['Where do alert-triggered rules still matter?', 'For alerts from analytics rules that don\'t create incidents, which is common when incident creation moves to the Defender portal.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'defender-cspm-posture', name: 'Microsoft Defender CSPM', cat: 'Identity & Security', icon: '🛡️', model: 'Posture management (plan)', what: 'The paid Defender for Cloud plan that adds attack path analysis, the cloud security explorer, agentless scanning, governance rules and regulatory compliance assessments to the free Foundational CSPM baseline, across Azure, AWS and GCP.', use: ['Ranking risk by the path an attacker can really take', 'Asking graph questions about exposure and permissions', 'Proving compliance against standards beyond the benchmark'], avoid: ['A simple free baseline with a score (Foundational CSPM covers it)'], feel: 3, price: 'Billed on the resources in scope; see the Defender for Cloud pricing page and the cost calculator.', sim: { mode: 'governance', start: 3, tour: 'sec-defender-cspm', intro: 'Turn on Defender CSPM and read an attack path.' }, similar: ['defender-for-servers-p1-p2', 'defender-easm'], aws: 'AWS Security Hub', lesson: 'defender-cspm-and-attack-paths', compare: 'foundational-cspm-vs-defender-cspm' },
  { slug: 'defender-for-servers-p1-p2', name: 'Microsoft Defender for Servers', cat: 'Identity & Security', icon: '🖥️', model: 'Workload protection (plan)', what: 'Protection for Windows and Linux servers in Azure, AWS, GCP and on-premises. Plan 1 includes Defender for Endpoint; Plan 2 adds agentless scanning, premium vulnerability management, file integrity monitoring and just-in-time access.', use: ['Vulnerability scanning with Defender Vulnerability Management', 'Server endpoint protection and alerts', 'Agentless machine scanning for secrets and malware'], avoid: ['Container workloads (use Defender for Containers)'], feel: 3, price: 'Billed per protected server per plan; check the Defender for Cloud pricing page.', sim: { mode: 'governance', start: 8, tour: 'sec-vuln-easm', intro: 'Set VM scanning for the Servers plan.' }, similar: ['defender-cspm-posture'], aws: 'Amazon Inspector and GuardDuty', lesson: 'vulnerability-management-and-easm' },
  { slug: 'defender-easm', name: 'Microsoft Defender External Attack Surface Management', cat: 'Identity & Security', icon: '🌐', model: 'Outside-in discovery', what: 'An Azure resource that starts from seeds (domains, IP blocks, hosts, email contacts, ASNs, Whois organisations), discovers the internet-facing assets that belong to you and ranks their exposure on dashboards.', use: ['Finding shadow IT and forgotten domains', 'Seeing risks the way an attacker sees them', 'Feeding exposure data into Defender CSPM'], avoid: ['Scanning your internal network (it only sees the outside)'], feel: 2, price: 'Each new resource starts with a free trial; after that it is billed per asset. See the pricing page.', sim: { mode: 'governance', start: 8, tour: 'sec-vuln-easm', intro: 'Create an EASM resource and a discovery group.' }, similar: ['defender-cspm-posture'], aws: 'AWS Attack Surface scanning (Inspector)', lesson: 'vulnerability-management-and-easm' },
  { slug: 'sentinel-siem', name: 'Microsoft Sentinel', cat: 'Identity & Security', icon: '🛰️', model: 'Cloud-native SIEM and SOAR', what: 'A SIEM and SOAR built on a Log Analytics workspace and the Sentinel data lake. Data connectors bring in logs, analytics rules raise incidents, automation rules and playbooks respond. From 31 March 2027 it is managed only in the Defender portal.', use: ['Collecting and correlating security logs', 'Incident handling with automation', 'Long-term, low-cost log retention in the data lake tier'], avoid: ['A basic need to chart metrics (Azure Monitor is enough)'], feel: 3, price: 'Billed on data ingested and stored, by tier; see the Microsoft Sentinel pricing page.', sim: { mode: 'adminops', start: 3, tour: 'sec-sentinel-automation', intro: 'Raise an alert and follow it into a response.' }, similar: ['security-copilot-agents'], aws: 'Amazon Security Lake with OpenSearch', lesson: 'sentinel-workspaces-and-roles', compare: 'sentinel-automation-rule-vs-playbook' },
  { slug: 'purview-audit-search', name: 'Microsoft Purview Audit', cat: 'Identity & Security', icon: '🧾', model: 'Unified audit log', what: 'The unified audit log records user and admin activity across Microsoft 365 and Defender services. You search it from the Defender portal or the Purview portal, with PowerShell, or with the Graph API.', use: ['Finding who changed a detection rule or isolated a device', 'Exporting evidence for an investigation'], avoid: ['Real-time detection (use Sentinel analytics rules)'], feel: 2, price: 'Audit (Standard) is included with eligible Microsoft 365 plans; Audit (Premium) needs extra licensing.', sim: { mode: 'observe', start: 6, tour: 'sec-purview-audit', intro: 'Search the audit log, then hunt with KQL.' }, similar: ['sentinel-siem'], aws: 'AWS CloudTrail', lesson: 'purview-audit-in-defender-xdr' },
  { slug: 'security-copilot-agents', name: 'Microsoft Security Copilot', cat: 'Identity & Security', icon: '✨', model: 'Generative AI for security', what: 'A generative AI platform for security work. You buy capacity in Security Compute Units, assign Owner and Contributor roles, control plugins, and set up Microsoft-built and Security Store agents that run with their own identity.', use: ['Summarising incidents and writing KQL', 'Agents that triage alerts', 'Reaching Defender, Sentinel and Entra data in one place'], avoid: ['Replacing access control: Copilot only sees what the user can see'], feel: 3, price: 'Capacity is billed hourly per Security Compute Unit; some Microsoft 365 plans include it. See the Security Copilot pricing page.', sim: { mode: 'massecure', start: 0, tour: 'sec-security-copilot', intro: 'Create capacity and set up an agent.' }, similar: ['sentinel-siem'], aws: 'Amazon Q', lesson: 'security-copilot-setup' },
];
