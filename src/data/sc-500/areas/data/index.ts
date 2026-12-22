/**
 * SC-500 "data" area (module storage-databases-networking, domain 2): everything
 * this part of the course plugs into the shared engines. The merge files in
 * src/data/sc-500/*.ts import these names.
 * 3D scenes: AZ-104 adminstorage, adminnet, adminops and AZ-900 identity (see
 * ../../sims3d.ts) · Labs: src/lib/sim/labs-sec/data.ts · Tours: ./tours.ts
 * Exam items are ORIGINAL, written from the skills outline; none are real or
 * recalled exam questions.
 */
import type { LessonSims } from '../../../az-900/lesson-sims';
import type { Tour } from '../../../../lib/portal-tour';
import type { ProblemSolution } from '../../../az-900/problem-solution';
import type { FormatItem } from '../../../az-900/exam-items';
import type { SortSet, Riddle } from '../../../az-900/games';
import type { Comparison } from '../../../az-900/compare';
import type { Service } from '../../../az-900/services';
import { TOURS as DATA_TOURS } from './tours';

/** Lesson slug → 3D step + portal walkthrough. */
export const SIMS: Record<string, LessonSims> = {
  'storage-account-security': { d3: { mode: 'adminstorage', start: 1, intro: 'Call with a key, a SAS and a Microsoft Entra identity, then see what each can do.' }, tour: { id: 'sec-storage-entra-access', intro: 'Give an app a data role, switch the account keys off and sign a user delegation SAS.' } },
  'storage-firewall-and-defender': { d3: { mode: 'adminstorage', start: 0, intro: 'Set the default action to Deny, then call from an allowed and a blocked network.' }, tour: { id: 'sec-storage-firewall-defender', intro: 'Restrict the firewall, then enable Defender for Storage with a scanning cap.' } },
  'azure-sql-security-and-auditing': { d3: { mode: 'adminops', start: 1, intro: 'Route the audit trail to a workspace through a diagnostic setting.' }, tour: { id: 'sec-sql-security-auditing', intro: 'Close the network, go Microsoft Entra only and turn on server auditing.' } },
  'defender-for-databases': { d3: { mode: 'secposture', start: 7, intro: 'Send a query that looks like SQL injection at the database and read the alert.' }, tour: { id: 'sec-defender-databases', intro: 'Turn on the Databases plan and choose which engines it covers.' } },
  'nsg-and-asg': { d3: { mode: 'adminnet', start: 3, intro: 'Send HTTPS, RDP and a packet the NIC NSG blocks.' }, tour: { id: 'adm-nsg-asg-effective', intro: 'Write a rule against an ASG and read the effective rules.' } },
  'virtual-network-manager-security-admin-rules': { d3: { mode: 'adminnet', start: 1, intro: 'Think of the hub and spokes as one network group, then picture one rule applied to all of them.' }, tour: { id: 'sec-vnm-security-admin-rule', intro: 'Create a Deny rule for RDP and SSH and deploy it to a region.' } },
  'virtual-wan-and-vpn-security': { d3: { mode: 'network', start: 4, intro: 'Watch an encrypted tunnel carry traffic between a site and a VNet.' }, tour: { id: 'sec-vwan-vpn-security', intro: 'Pick Microsoft Entra sign-in for User VPN and send hub traffic through Azure Firewall.' } },
  'entra-private-access': { d3: { mode: 'identity', start: 5, intro: 'Every request is verified, and nothing is trusted because of where it comes from.' }, tour: { id: 'sec-entra-private-access', intro: 'Set up a connector, Quick access and a per-app policy with MFA.' } },
  'private-endpoints-and-private-link': { d3: { mode: 'adminnet', start: 5, intro: 'Try the service endpoint, the private endpoint, then forget the DNS.' }, tour: { id: 'sec-private-link-service', intro: 'Publish a service behind a load balancer and approve a pending connection.' } },
  'azure-firewall': { d3: { mode: 'adminnet', start: 2, intro: 'Route the spoke through the appliance, then switch IP forwarding off.' }, tour: { id: 'sec-azure-firewall', intro: 'Deploy a Premium firewall, add an application rule and turn on TLS inspection and IDPS.' } },
  'network-watcher-effective-rules': { d3: { mode: 'adminnet', start: 8, intro: 'Run each Network Watcher tool and read what it says.' }, tour: { id: 'sec-network-watcher-nsg-diagnostics', intro: 'Run NSG diagnostics, read the effective rules and verify the fix.' } },
};

/** Portal walkthroughs for this area. Ids start sec-. */
export const TOURS: Record<string, Tour> = DATA_TOURS;

const ps = (problem: string, solution: string, tool: string, pairs: [string, string, string][]): ProblemSolution => ({ problem, solution, tool, pairs: pairs.map(([icon, pain, fix]) => ({ icon, pain, fix })) });
export const PROBLEMS: Record<string, ProblemSolution> = {
  'storage-account-security': ps('A storage account key sits in six config files, and nobody can say who used it last.', 'Give apps a Microsoft Entra identity with a data role, use a user delegation SAS when a link is needed and disallow Shared Key.', 'Microsoft Entra ID, SAS and access policies', [['🔑', 'One key opens everything', 'Entra ID with a narrow data role'], ['🔗', 'A SAS link that can\'t be recalled', 'Stored access policy or user delegation SAS'], ['🕵️', 'No idea who read the data', 'Identity-based access shows up in logs']]),
  'storage-firewall-and-defender': ps('The reports account answers to the whole internet, and a malicious file landed in it last month.', 'Set the firewall default action to Deny and turn on Defender for Storage with malware scanning.', 'Storage firewall and Defender for Storage', [['🌍', 'Reachable from any network', 'Default action Deny plus IP and subnet rules'], ['🦠', 'Uploaded files nobody scanned', 'On-upload malware scanning'], ['💸', 'Scan costs that could surprise you', 'A monthly cap per storage account']]),
  'azure-sql-security-and-auditing': ps('The orders database accepts SQL logins from anywhere, and nobody can show an auditor who ran what.', 'Close the network path, allow only Microsoft Entra sign-in and send audit logs to a workspace.', 'Azure SQL security and auditing', [['🔓', 'SQL passwords in connection strings', 'Microsoft Entra-only authentication'], ['🌐', 'Public endpoint open to all', 'Private endpoint or tight firewall rules'], ['📜', 'No audit trail', 'Server-level auditing to Log Analytics']]),
  'defender-for-databases': ps('A brute-force attack on the reporting PostgreSQL server ran for a week before anyone noticed.', 'Turn on Defender for Databases so each engine gets threat detection and alerts.', 'Defender for Databases', [['💉', 'SQL injection attempts go unseen', 'Threat detection alerts'], ['🔍', 'Misconfigured databases', 'Vulnerability assessment findings'], ['🧩', 'Four engines, four tools', 'One plan with four protections']]),
  'nsg-and-asg': ps('Every new web server means editing five NSG rules with new IP addresses.', 'Group the NICs in an application security group and write rules against the group.', 'NSGs and application security groups', [['📋', 'IP lists in every rule', 'Rules that target an ASG'], ['🤔', 'Allowed on the subnet, still blocked', 'Check the NIC NSG too'], ['🚪', 'RDP open to the world', 'Deny rule and Azure Bastion']]),
  'virtual-network-manager-security-admin-rules': ps('Security wants SSH and RDP blocked from the internet on 200 VNets, and each team owns its own NSGs.', 'Deploy a security admin rule to a network group so it applies before any NSG.', 'Azure Virtual Network Manager', [['🏢', 'Teams can open any port in their NSG', 'Deny admin rule is evaluated first'], ['➕', 'New VNets start unprotected', 'Dynamic network group membership'], ['🗺️', 'One config per region', 'Deploy to each region you use']]),
  'virtual-wan-and-vpn-security': ps('Branch offices and remote users each connect their own way, and no one inspects the traffic.', 'Use a Virtual WAN hub with strong VPN settings and route traffic through Azure Firewall.', 'Virtual WAN and VPN security', [['🔐', 'Shared certificate for all users', 'Microsoft Entra sign-in for User VPN'], ['🧱', 'Branch traffic goes uninspected', 'Routing intent to Azure Firewall'], ['🔑', 'Weak tunnel settings', 'Custom IPsec/IKE policy and long keys']]),
  'entra-private-access': ps('Remote staff need a full VPN just to reach one finance server, and a stolen VPN login sees the whole network.', 'Use Microsoft Entra Private Access so each private app has its own Conditional Access policy.', 'Microsoft Entra Private Access', [['🛣️', 'VPN gives network-wide reach', 'Per-app access to named resources'], ['📱', 'No MFA per app', 'Conditional Access on each app'], ['🧰', 'Inbound firewall holes', 'Connector makes outbound connections only']]),
  'private-endpoints-and-private-link': ps('The storage account is reachable from the whole internet just so one app can use it.', 'Give it a private endpoint, add the private DNS zone and switch public access off.', 'Private endpoints and Private Link', [['🌐', 'Open public endpoint', 'Private IP in your VNet'], ['🧭', 'Name still resolves public', 'privatelink private DNS zone'], ['🤝', 'Partners need your service privately', 'Private Link service behind a Standard load balancer']]),
  'azure-firewall': ps('Spokes send traffic straight to the internet, and nobody can say which sites servers call.', 'Route spoke traffic through Azure Firewall with a policy of rule collection groups.', 'Azure Firewall', [['🕳️', 'Outbound traffic is uncontrolled', 'Application rules by FQDN'], ['🔒', 'Threats hide inside HTTPS', 'Premium TLS inspection and IDPS'], ['📚', 'Rules copied per firewall', 'One Firewall policy for many firewalls']]),
  'network-watcher-effective-rules': ps('"The app can\'t reach the database" and three teams blame each other.', 'Use NSG diagnostics, effective security rules and IP flow verify to name the exact rule.', 'Network Watcher', [['🛡️', 'Which NSG blocks it?', 'NSG diagnostics shows each decision'], ['📄', 'Auditors want the rules', 'Effective security rules download'], ['📉', 'Flow logs ending', 'Move to virtual network flow logs']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'yesno', id: 'sec-dn-yn-sharedkey', domain: 2, objective: '2.1.1', statements: [
    { text: 'A storage account has Shared Key authorization disallowed. A client that presents a service SAS signed with an account key can still read blobs.', answer: false },
    { text: 'A storage account has Shared Key authorization disallowed. A client that presents a user delegation SAS to Blob Storage can still read blobs if the signer holds a suitable data role.', answer: true },
    { text: 'Assigning the Owner role on a storage account to a user allows that user to read blob data by using Microsoft Entra authorization.', answer: false },
  ], explanation: 'A service SAS and an account SAS are authorized with the account key, so they stop working. A **user delegation SAS** is signed with Microsoft Entra credentials and never exceeds the signer\'s data permissions. **Owner** manages the account but is not a data role.' },
  { kind: 'order', id: 'sec-dn-order-revoke-sas', domain: 2, objective: '2.1.4', question: 'Auditors use a service SAS that references a stored access policy on a container. You must stop their access without disrupting applications that use the account keys. Which two actions should you perform in sequence?', actions: ['Delete the stored access policy from the container', 'Regenerate key1 and key2', 'Disable Shared Key authorization on the account', 'Verify that a request with the SAS returns an authentication failure'], answer: [0, 3], explanation: 'Deleting the **stored access policy** invalidates every SAS that references it, and the account keys are untouched. Regenerating keys or disabling Shared Key would break the applications.' },
  { kind: 'dropdown', id: 'sec-dn-dd-storage-firewall', domain: 2, objective: '2.1.2', question: 'Complete the configuration.', parts: [
    'To allow only Subnet1 and the office range 198.51.100.0/24 to reach a storage account over its public endpoint, set the default action to ',
    { options: ['Allow', 'Deny'], answer: 1 },
    ' and add a ',
    { options: ['virtual network rule', 'private DNS zone link', 'route table'], answer: 0 },
    ' for Subnet1. To make the account reachable only through private endpoints, set public network access to ',
    { options: ['Enabled from all networks', 'Disabled'], answer: 1 },
    '.',
  ], explanation: 'Default action **Deny** plus a **virtual network rule** (which needs the Microsoft.Storage service endpoint on the subnet) and an IP rule. **Disabled** public network access leaves only private endpoints.' },
  { kind: 'yesno', id: 'sec-dn-yn-defender-storage', domain: 2, objective: '2.1.3', statements: [
    { text: 'Malware scanning in Defender for Storage can scan objects when they are uploaded.', answer: true },
    { text: 'Defender for Storage requires diagnostic logs to be enabled on the storage account before it can analyze activity.', answer: false },
    { text: 'A monthly cap in GB can be set for malware scanning on a storage account.', answer: true },
  ], explanation: 'Malware scanning runs **on upload** and on demand, is priced per GB scanned and can have a **monthly cap**. Activity monitoring analyzes the data and control plane telemetry **without** you enabling diagnostic logs.' },
  { kind: 'yesno', id: 'sec-dn-yn-sql-audit', domain: 2, objective: '2.2.2', statements: [
    { text: 'An auditing policy enabled at the server level of Azure SQL Database applies to all existing and newly created databases on that server.', answer: true },
    { text: 'Azure SQL Database auditing can write to an Azure Storage account, a Log Analytics workspace or Event Hubs.', answer: true },
    { text: 'Enabling auditing on a database replaces the server auditing policy for that database.', answer: false },
  ], explanation: 'A **server** policy covers every database. Destinations are storage, Log Analytics and Event Hubs. A database policy runs **side by side** with the server policy, so the database is audited twice.' },
  { kind: 'match', id: 'sec-dn-match-sql-features', domain: 2, objective: '2.2.1', question: 'Match each requirement to the Azure SQL feature you should configure. Each feature may be used once, more than once, or not at all.', itemsLabel: 'Features', items: ['Microsoft Entra-only authentication', 'Dynamic data masking', 'Always Encrypted', 'Row-level security'], targets: [
    { text: 'Prevent SQL logins and passwords from being used to connect', answer: 0 },
    { text: 'Show only the last four digits of a card number to nonprivileged users without changing stored data', answer: 1 },
    { text: 'Keep a column unreadable to database administrators because the keys stay on the client', answer: 2 },
    { text: 'Let each sales manager see only the rows for their own region', answer: 3 },
  ], explanation: '**Entra-only authentication** disables SQL logins. **Dynamic data masking** changes only query results. **Always Encrypted** keeps the keys client-side. **Row-level security** filters rows by user.' },
  { kind: 'match', id: 'sec-dn-match-defender-db', domain: 2, objective: '2.2.3', question: 'Match each database to the Defender for Databases protection that covers it. Each protection may be used once, more than once, or not at all.', itemsLabel: 'Protections', items: ['Defender for Azure SQL Databases', 'Defender for SQL servers on machines', 'Defender for open-source relational databases', 'Defender for Azure Cosmos DB'], targets: [
    { text: 'An Azure Database for PostgreSQL flexible server', answer: 2 },
    { text: 'SQL Server 2022 installed on an Azure virtual machine', answer: 1 },
    { text: 'An Azure SQL database in the General Purpose tier', answer: 0 },
    { text: 'A Cosmos DB for NoSQL account', answer: 3 },
  ], explanation: 'The Databases plan has **four** protections, one per engine family, each priced separately.' },
  { kind: 'yesno', id: 'sec-dn-yn-nsg', domain: 2, objective: '2.3.1', statements: [
    { text: 'An inbound packet to a VM must be allowed by both the subnet NSG and the NSG on the network interface.', answer: true },
    { text: 'Network interfaces in an application security group can belong to different virtual networks.', answer: false },
    { text: 'If two rules in one NSG match a packet, the rule with the higher priority number is applied.', answer: false },
  ], explanation: 'Inbound traffic passes the **subnet NSG then the NIC NSG**, and both must allow. All NICs in an **ASG** must be in the same VNet. The **lowest** priority number wins.' },
  { kind: 'dropdown', id: 'sec-dn-dd-avnm', domain: 2, objective: '2.3.2', question: 'Complete the statement.', parts: [
    'A security admin rule that uses the action ',
    { options: ['Allow', 'Deny', 'Always allow'], answer: 1 },
    ' blocks matching traffic before any network security group is evaluated. A security admin rule configuration takes effect only after you ',
    { options: ['associate it with a subnet', 'deploy it to a region', 'attach it to a NIC'], answer: 1 },
    '.',
  ], explanation: '**Deny** and **Always allow** end evaluation at the admin rule. **Allow** hands the packet to the NSGs. A saved configuration does nothing until it is **deployed** to the regions you choose.' },
  { kind: 'order', id: 'sec-dn-order-private-endpoint', domain: 2, objective: '2.3.6', question: 'A storage account must be reachable only through a private IP address from VNet1, and VMs must resolve its blob name to that address. Which four actions should you perform in sequence?', actions: ['Create a private endpoint for the blob sub-resource in a VNet1 subnet', 'Create the privatelink.blob.core.windows.net private DNS zone', 'Link the private DNS zone to VNet1', 'Disable public network access on the storage account', 'Delete the storage account firewall rules'], answer: [0, 1, 2, 3], explanation: 'Create the **private endpoint**, create and **link** the **privatelink** zone so the name resolves to the private IP, then **disable public network access**. Deleting firewall rules is not needed.' },
  { kind: 'yesno', id: 'sec-dn-yn-firewall', domain: 2, objective: '2.3.8', statements: [
    { text: 'TLS inspection is available in the Azure Firewall Premium tier.', answer: true },
    { text: 'Azure Firewall evaluates DNAT rules before network rules and network rules before application rules.', answer: true },
    { text: 'Azure Firewall must be deployed in a subnet named GatewaySubnet.', answer: false },
  ], explanation: 'TLS inspection and IDPS are **Premium** features. The processing order is **DNAT, network, application**. The subnet must be named **AzureFirewallSubnet**.' },
  { kind: 'match', id: 'sec-dn-match-watcher', domain: 2, objective: '2.3.9', question: 'Match each requirement to the Network Watcher capability you should use. Each capability may be used once, more than once, or not at all.', itemsLabel: 'Capabilities', items: ['NSG diagnostics', 'Effective security rules', 'IP flow verify', 'Virtual network flow logs'], targets: [
    { text: 'Export every rule from all NSGs that apply to one network interface as a CSV for an audit', answer: 1 },
    { text: 'Find which NSG and rule deny a described inbound flow, across the NSGs on the path', answer: 0 },
    { text: 'Record ongoing traffic metadata for a virtual network for later analysis', answer: 3 },
  ], explanation: '**Effective security rules** list and export the rules. **NSG diagnostics** evaluates one flow against every NSG. **Virtual network flow logs** record traffic and replace NSG flow logs.' },
];

export const SORT: SortSet[] = [
  {
    id: 'sec-dn-which-layer', title: 'Which control stops it?', icon: '🧱', topic: 'storage-firewall-and-defender',
    intro: 'Put each control on the layer it protects.',
    buckets: ['Who you are (identity)', 'Where you come from (network)', 'What you do (threat detection)'],
    items: [
      { text: 'Storage Blob Data Reader role for a managed identity', bucket: 0, why: 'A data role decides what an authenticated identity can read.' },
      { text: 'Disallow Shared Key authorization', bucket: 0, why: 'It removes the key as a way to authenticate.' },
      { text: 'User delegation SAS', bucket: 0, why: 'It is signed with Microsoft Entra credentials.' },
      { text: 'Default action Deny with a subnet rule', bucket: 1, why: 'The storage firewall filters by source network.' },
      { text: 'Private endpoint with public access disabled', bucket: 1, why: 'Only the private path remains.' },
      { text: 'Security admin rule that denies RDP from the Internet tag', bucket: 1, why: 'It filters traffic by source and port.' },
      { text: 'On-upload malware scanning', bucket: 2, why: 'Defender for Storage inspects the files themselves.' },
      { text: 'Alert for a download from a Tor exit node', bucket: 2, why: 'Activity monitoring spots odd behavior.' },
      { text: 'SQL injection alert from Defender for Databases', bucket: 2, why: 'Threat detection watches the queries.' },
    ],
  },
  {
    id: 'sec-dn-firewall-or-nsg', title: 'NSG or Azure Firewall?', icon: '🔥', topic: 'azure-firewall',
    intro: 'Pick the tool that does the job.',
    buckets: ['NSG', 'Azure Firewall'],
    items: [
      { text: 'Allow TCP 443 to the web tier by priority', bucket: 0, why: 'A basic stateful filter on a subnet or NIC.' },
      { text: 'Target an application security group', bucket: 0, why: 'ASGs are used only in NSG rules.' },
      { text: 'Free, with no extra resource to deploy', bucket: 0, why: 'NSGs have no separate charge.' },
      { text: 'Allow outbound HTTPS only to *.windowsupdate.com', bucket: 1, why: 'FQDN filtering is an application rule.' },
      { text: 'Decrypt and inspect outbound TLS', bucket: 1, why: 'TLS inspection is a Premium feature.' },
      { text: 'Block traffic that matches known attack signatures', bucket: 1, why: 'IDPS is a Premium feature.' },
      { text: 'Publish an internal web server on a public IP with DNAT', bucket: 1, why: 'DNAT rules belong to the firewall.' },
    ],
  },
];

export const RIDDLES: Riddle[] = [
  { answer: 'User delegation SAS', topic: 'storage-account-security', clues: ['I am a link with limited rights and a short life.', 'I am signed with a Microsoft Entra credential, not an account key.', 'I last at most 7 days, and I keep working when Shared Key is disallowed.'] },
  { answer: 'Stored access policy', topic: 'storage-account-security', clues: ['I live on a container and hold permissions and an expiry.', 'There can be at most five of me per container.', 'Delete me, and every service SAS that points at me stops working.'] },
  { answer: 'Defender for Storage', topic: 'storage-firewall-and-defender', clues: ['I watch your storage accounts without any agent.', 'I can scan uploaded files for malware, and you can cap the monthly cost.', 'My alerts show up in Defender for Cloud.'] },
  { answer: 'Security admin rule', topic: 'virtual-network-manager-security-admin-rules', clues: ['I come from Azure Virtual Network Manager.', 'I am evaluated before any NSG rule.', 'My actions are Allow, Always allow and Deny.'] },
  { answer: 'Private Link service', topic: 'private-endpoints-and-private-link', clues: ['I publish your own service to other VNets.', 'I sit in front of a Standard load balancer.', 'Consumers find me by an alias, and I can approve or reject their endpoints.'] },
  { answer: 'Azure Firewall Premium', topic: 'azure-firewall', clues: ['I live in a subnet named AzureFirewallSubnet.', 'My policy is processed as DNAT, then network, then application rules.', 'I can decrypt outbound TLS with a certificate kept in Key Vault.'] },
  { answer: 'NSG diagnostics', topic: 'network-watcher-effective-rules', clues: ['I am a Network Watcher tool.', 'You describe one flow and I test it against every NSG on the path.', 'I show which rule allowed or denied it at each level.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'nsg-vs-azure-firewall',
    title: 'NSG vs Azure Firewall',
    seoTitle: 'NSG vs Azure Firewall: Which to Use? | SC-500',
    description: 'Network security groups and Azure Firewall compared: layers, FQDN filtering, TLS inspection, cost and which one SC-500 scenarios expect.',
    answer: 'An **NSG** is a free, stateful **layer 3 and 4 filter** attached to a subnet or NIC. **Azure Firewall** is a managed firewall you deploy once, usually in a hub, that adds **FQDN and URL filtering, threat intelligence, DNAT** and, in Premium, **TLS inspection and IDPS**. Most designs use both: NSGs for micro-segmentation, the firewall for the border.',
    cols: ['Network security group', 'Azure Firewall'],
    rows: [
      ['Works at', 'Layers 3 and 4: IP, port, protocol', 'Layers 3 to 7, including FQDN and URL'],
      ['Attached to', 'Subnet or network interface', 'A dedicated AzureFirewallSubnet; traffic is routed to it'],
      ['FQDN filtering', 'No', 'Yes (application rules)'],
      ['TLS inspection and IDPS', 'No', 'Premium tier'],
      ['Rule targets', 'IPs, service tags, application security groups', 'IPs, service tags, FQDN tags, FQDNs, web categories'],
      ['Central policy', 'Per NSG', 'Firewall policy shared by many firewalls'],
      ['Cost', 'No charge', 'Hourly per firewall plus data processed, by SKU'],
    ],
    pick: [['NSG', 'you need simple allow and deny rules on every subnet'], ['Azure Firewall', 'you need FQDN rules, threat intelligence, central logging or TLS inspection']],
    examTip: '"Allow outbound traffic only to specific domain names" or "inspect encrypted traffic" points to **Azure Firewall** (Premium for TLS). "Allow a port between tiers" points to an **NSG**.',
    sim: { mode: 'adminnet', start: 2, tour: 'sec-azure-firewall', intro: 'Route traffic through a firewall, then write an application rule.' },
    lessons: ['nsg-and-asg', 'azure-firewall'],
    faq: [['Can I use both?', 'Yes. NSGs filter inside and between subnets, and the firewall inspects traffic that crosses trust boundaries.'], ['Does a UDR have to point at the firewall?', 'Yes. The firewall only sees traffic you route to it, for example 0.0.0.0/0 with next hop Virtual appliance.']],
  },
  {
    slug: 'private-endpoint-vs-service-endpoint-security',
    title: 'Private Endpoint vs Service Endpoint',
    seoTitle: 'Private Endpoint vs Service Endpoint for Security | SC-500',
    description: 'Private endpoints and service endpoints compared for securing PaaS: IP addressing, data exfiltration, DNS, on-premises access and SC-500 exam clues.',
    answer: 'A **private endpoint** gives one resource a **private IP** in your subnet through Private Link, reachable from peered networks and on-premises, with **public access switchable off**. A **service endpoint** keeps the service on its public IP and lets its firewall allow your **subnet** over the Microsoft backbone. For data exfiltration control, the private endpoint is stronger, because it names exactly one resource.',
    cols: ['Service endpoint', 'Private endpoint'],
    rows: [
      ['Address used', 'Public IP of the service', 'Private IP in your subnet'],
      ['Scope', 'Whole service type in the region unless a policy narrows it', 'One resource and one sub-resource'],
      ['On-premises access', 'No', 'Yes, through VPN or ExpressRoute'],
      ['DNS work', 'None', 'privatelink private DNS zone and link'],
      ['Public access can be disabled', 'No, the firewall limits it', 'Yes'],
      ['Exfiltration risk', 'Higher: any account of that service type is reachable', 'Lower: only the approved resource'],
    ],
    pick: [['Service endpoint', 'only Azure subnets need access and you want a free, quick lock-down'], ['Private endpoint', 'on-premises needs access, or public access must be off, or you must stop exfiltration']],
    examTip: '"Reach the service from on-premises without the internet" or "disable the public endpoint" = **private endpoint**. "Allow only this subnet through the storage firewall" = **service endpoint**.',
    sim: { mode: 'adminnet', start: 5, tour: 'sec-private-link-service', intro: 'Try both paths, then break the DNS.' },
    lessons: ['storage-firewall-and-defender', 'private-endpoints-and-private-link'],
    faq: [['Do I still need the storage firewall with a private endpoint?', 'Set public network access to Disabled, and the public endpoint is gone. Otherwise keep the firewall rules.'], ['Why does my private endpoint resolve to a public IP?', 'The privatelink private DNS zone is missing, not linked to the VNet, or has no record for the endpoint.']],
  },
  {
    slug: 'entra-private-access-vs-vpn',
    title: 'Microsoft Entra Private Access vs VPN',
    seoTitle: 'Microsoft Entra Private Access vs VPN | SC-500',
    description: 'Microsoft Entra Private Access compared with a traditional VPN: access scope, Conditional Access, inbound ports, client and when each one fits.',
    answer: '**Microsoft Entra Private Access** is a Zero Trust network access service. Users run the **Global Secure Access client**, a **private network connector** inside your network makes outbound connections only, and **Conditional Access** can apply per app. A traditional **VPN** puts the device on the network, so one stolen login can see far more than one app.',
    cols: ['Traditional VPN', 'Microsoft Entra Private Access'],
    rows: [
      ['Access model', 'Device joins the network', 'Per-app or per-segment access'],
      ['Conditional Access', 'Only at sign-in to the VPN', 'Per application, including MFA and device state'],
      ['Inbound firewall rules', 'Required for the VPN gateway', 'None: connector connects outbound on 80 and 443'],
      ['What you configure', 'Gateway, routes, client profiles', 'Connector group, Quick access, per-app enterprise applications'],
      ['Migration path', '—', 'Start with Quick access, then narrow to per-app access'],
      ['Client', 'VPN client', 'Global Secure Access client'],
    ],
    pick: [['Entra Private Access', 'you want least-privilege access to private apps with Conditional Access'], ['VPN', 'you need full network-level connectivity for a site or a protocol the service does not carry']],
    examTip: '"Remove the VPN and require MFA for one on-premises app" = **Entra Private Access** with a **per-app** enterprise application and Conditional Access. "Replace the VPN quickly with the same reach" = **Quick access**.',
    sim: { mode: 'identity', start: 5, tour: 'sec-entra-private-access', intro: 'Set up a connector and Quick access, then narrow to one app.' },
    lessons: ['entra-private-access', 'virtual-wan-and-vpn-security'],
    faq: [['Does the connector need inbound ports?', 'No. It connects outbound on ports 80 and 443 to the service.'], ['Which license do users need?', 'Microsoft Entra Private Access (standalone) or the Microsoft Entra Suite. Check the current licensing page.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'azure-storage-security', name: 'Azure Storage security', cat: 'Storage', icon: '🗝️', model: 'PaaS', what: 'The security layers of a storage account: Microsoft Entra ID with data roles, SAS tokens and stored access policies, the account firewall, private endpoints and Defender for Storage.', use: ['Replacing account keys with Entra ID', 'Locking an account to selected networks', 'Scanning uploads for malware'], avoid: ['Leaving Shared Key on when every app can use Entra ID'], feel: 1, price: 'Security settings are free; Defender for Storage is billed per protected storage account, and malware scanning per GB (see the pricing page).', sim: { mode: 'adminstorage', start: 1, tour: 'sec-storage-entra-access', intro: 'Compare a key, a SAS and an Entra identity.' }, similar: ['microsoft-defender-for-databases', 'azure-private-link'], aws: 'S3 bucket policies and Macie', lesson: 'storage-account-security' },
  { slug: 'azure-sql-database-security', name: 'Azure SQL Database security', cat: 'Databases', icon: '🛢️', model: 'PaaS', what: 'Built-in protections for Azure SQL: Microsoft Entra-only authentication, firewall and private endpoints, transparent data encryption, Always Encrypted, dynamic data masking, row-level security and auditing.', use: ['Removing SQL logins', 'Audit trails for compliance', 'Hiding sensitive columns from some users'], avoid: ['Treating dynamic data masking as a security boundary against admins'], feel: 2, price: 'Most features are included; auditing storage and Log Analytics are billed by volume.', sim: { mode: 'adminops', start: 1, tour: 'sec-sql-security-auditing', intro: 'Route the audit log to a workspace.' }, similar: ['microsoft-defender-for-databases', 'azure-private-link'], aws: 'RDS security groups and CloudTrail', lesson: 'azure-sql-security-and-auditing' },
  { slug: 'microsoft-defender-for-databases', name: 'Microsoft Defender for Databases', cat: 'Identity & Security', icon: '🛡️', model: 'Security plan', what: 'A Defender for Cloud plan with four protections: Azure SQL Databases, SQL servers on machines, open-source relational databases and Azure Cosmos DB. It detects injection, brute force and odd access, and reports vulnerabilities.', use: ['Threat detection across all database engines', 'Vulnerability assessment baselines for Azure SQL'], avoid: ['Assuming one switch is priced as one thing: each protection is priced separately'], feel: 3, price: 'Priced per resource type; see the Defender for Cloud pricing page.', sim: { mode: 'identity', start: 6, tour: 'sec-defender-databases', intro: 'Turn on the plan and pick the engines.' }, similar: ['azure-sql-database-security', 'azure-storage-security'], aws: 'GuardDuty RDS Protection', lesson: 'defender-for-databases' },
  { slug: 'network-security-groups', name: 'Network Security Groups (NSG)', cat: 'Networking', icon: '🛡️', model: 'Networking', what: 'Stateful allow and deny rules by source, destination, port and protocol, attached to subnets or NICs, with application security groups as rule targets.', use: ['Opening only the ports a tier needs', 'Role-based rules with ASGs'], avoid: ['FQDN filtering or threat intelligence (use Azure Firewall)'], feel: 1, price: 'Free.', sim: { mode: 'adminnet', start: 3, tour: 'adm-nsg-asg-effective', intro: 'Send HTTPS and RDP at two NSGs.' }, similar: ['azure-firewall', 'azure-virtual-network-manager'], aws: 'Security groups and network ACLs', lesson: 'nsg-and-asg', compare: 'nsg-vs-azure-firewall' },
  { slug: 'azure-virtual-network-manager', name: 'Azure Virtual Network Manager', cat: 'Networking', icon: '🗺️', model: 'Networking', what: 'Groups virtual networks across subscriptions and applies connectivity and security admin configurations to them. Security admin rules are evaluated before NSG rules.', use: ['Organization-wide baseline rules such as no RDP from the internet', 'Hub-and-spoke or mesh connectivity at scale'], avoid: ['A single VNet where an NSG is enough'], feel: 2, price: 'Billed per virtual network in scope; see the pricing page.', sim: { mode: 'adminnet', start: 1, tour: 'sec-vnm-security-admin-rule', intro: 'Create and deploy a Deny rule.' }, similar: ['network-security-groups', 'azure-firewall'], aws: 'AWS Firewall Manager', lesson: 'virtual-network-manager-security-admin-rules' },
  { slug: 'azure-virtual-wan', name: 'Azure Virtual WAN', cat: 'Networking', icon: '🕸️', model: 'Hub networking', what: 'Microsoft-managed hubs that connect branches, VNets and remote users, with VPN gateways and optional Azure Firewall and routing intent in the hub.', use: ['Many branches and VNets', 'Inspecting hub traffic with a secured hub'], avoid: ['A single office and one VNet'], feel: 3, price: 'Hourly per hub and gateway scale unit, plus data; see the pricing page.', sim: { mode: 'network', start: 4, tour: 'sec-vwan-vpn-security', intro: 'Secure a hub and a User VPN.' }, similar: ['azure-firewall', 'microsoft-entra-private-access'], aws: 'Transit Gateway and Cloud WAN', lesson: 'virtual-wan-and-vpn-security' },
  { slug: 'microsoft-entra-private-access', name: 'Microsoft Entra Private Access', cat: 'Identity & Security', icon: '🛣️', model: 'Security service edge', what: 'Zero Trust access to private apps through the Global Secure Access client and a private network connector, with Conditional Access per app. It replaces a traditional VPN.', use: ['Replacing a VPN with per-app access', 'MFA on a single on-premises app'], avoid: ['Cases that need full network-level connectivity'], feel: 3, price: 'Licensed per user (standalone or in the Microsoft Entra Suite).', sim: { mode: 'identity', start: 5, tour: 'sec-entra-private-access', intro: 'Connector, Quick access, per-app policy.' }, similar: ['azure-virtual-wan', 'azure-private-link'], aws: 'AWS Verified Access', lesson: 'entra-private-access', compare: 'entra-private-access-vs-vpn' },
  { slug: 'azure-private-link', name: 'Azure Private Link (private endpoints)', cat: 'Networking', icon: '🔒', model: 'Networking', what: 'Private endpoints give a PaaS resource a private IP in your VNet. A Private Link service publishes your own workload behind a Standard load balancer to other VNets.', use: ['Turning off public access to storage or SQL', 'Sharing a service with a partner privately'], avoid: ['Forgetting the private DNS zone'], feel: 2, price: 'Hourly per endpoint plus data processed; see the pricing page.', sim: { mode: 'adminnet', start: 5, tour: 'sec-private-link-service', intro: 'Publish a service and approve a connection.' }, similar: ['azure-storage-security', 'azure-firewall'], aws: 'AWS PrivateLink', lesson: 'private-endpoints-and-private-link', compare: 'private-endpoint-vs-service-endpoint-security' },
  { slug: 'azure-firewall', name: 'Azure Firewall', cat: 'Networking', icon: '🔥', model: 'Managed firewall', what: 'A managed, stateful firewall in Basic, Standard and Premium tiers, with a policy of DNAT, network and application rules. Premium adds TLS inspection, IDPS and URL filtering.', use: ['Central egress control for many VNets', 'Inspecting encrypted traffic'], avoid: ['A single small VNet where NSGs are enough'], feel: 4, price: 'Hourly per firewall plus data processed, by tier; see the pricing page.', sim: { mode: 'adminnet', start: 2, tour: 'sec-azure-firewall', intro: 'Deploy a firewall and write rules.' }, similar: ['network-security-groups', 'azure-virtual-wan'], aws: 'AWS Network Firewall', lesson: 'azure-firewall', compare: 'nsg-vs-azure-firewall' },
  { slug: 'azure-network-watcher', name: 'Azure Network Watcher', cat: 'Networking', icon: '🔍', model: 'Diagnostics', what: 'Network diagnostic tools: NSG diagnostics, effective security rules, IP flow verify, next hop and connection troubleshoot, plus virtual network flow logs.', use: ['Finding the exact rule that blocks traffic', 'Exporting effective rules for audits'], avoid: ['Relying on NSG flow logs, which retire on 30 September 2027'], feel: 1, price: 'Diagnostic tools are mostly free; flow logs and traffic analytics are billed by volume.', sim: { mode: 'adminnet', start: 8, tour: 'sec-network-watcher-nsg-diagnostics', intro: 'Run NSG diagnostics.' }, similar: ['network-security-groups', 'azure-firewall'], aws: 'VPC Reachability Analyzer', lesson: 'network-watcher-effective-rules' },
];
