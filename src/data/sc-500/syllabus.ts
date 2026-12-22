/**
 * SC-500 syllabus: the single source of truth for navigation, the syllabus
 * page, the mock exam's domain weights and objective coverage.
 *
 * Source: "Study guide for Exam SC-500: Implementing End-to-End Security
 * Controls for Cloud and AI Workloads", checked on Microsoft Learn 21 Dec 2026.
 * https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/sc-500
 * The study guide gives no "skills measured as of" date.
 *
 * SC-500 replaced AZ-500 (retired 31 August 2026) and earns Microsoft
 * Certified: Cloud and AI Security Engineer Associate. Candidates need hands-on
 * Azure administration, strong Microsoft Entra ID and some Microsoft 365 admin.
 *
 * Weights: midpoints add up to 95 (22.5 + 27.5 + 22.5 + 22.5); the mock exam
 * sizes papers relative to each other, so that is fine.
 *
 * Objective ids are ours (domain.group.bullet), numbered in the order the
 * study guide lists the bullets. Whether a topic is published is derived from
 * the existence of src/content/tutorials/sc-500/<module>/<slug>.mdx.
 */

import type { ObjectiveGroup, SyllabusTopic, SyllabusModule, ExamFacts } from '../types';
export type { ObjectiveGroup, SyllabusTopic, SyllabusModule, ExamFacts };

export const SKILLS_MEASURED_AS_OF = '';
export const SYLLABUS_VERIFIED_ON = '2026-12-21';
export const STUDY_GUIDE_URL =
  'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/sc-500';
export const EXAM_FACTS: ExamFacts = {
  passingScore: 700,
  scoreScale: '1–1000',
  durationMinutes: 100,
  practiceAssessmentUrl: 'http://aka.ms/SC500-PA',
};

const g = (title: string, prefix: string, bullets: string[]): ObjectiveGroup => ({
  title,
  objectives: bullets.map((text, i) => ({ id: `${prefix}.${i + 1}`, text })),
});

export const MODULES: SyllabusModule[] = [
  {
    slug: 'identity-access-governance',
    domain: 1,
    title: 'Manage identity, access, and governance',
    shortTitle: 'Identity & Governance',
    weight: '20–25%',
    weightMid: 22.5,
    summary:
      'Lock down who gets in and what they can do: PIM, Conditional Access, MFA and passwordless, app identities and consent, managed identities, Key Vault, Azure Policy, Defender for Cloud compliance, RBAC and custom roles, locks, backup protection and security as code.',
    groups: [
      g('Secure access to resources by using Microsoft Entra ID', '1.1', [
        'Implement and configure Privileged Identity Management (PIM)',
        'Implement conditional access policies',
        'Implement and configure authentication methods, including multifactor authentication (MFA) and passwordless',
        'Implement and configure identity for applications, including enterprise applications and app registrations',
        'Manage OAuth permission grants and consent settings',
        'Implement and configure managed identities for Azure resources',
      ]),
      g('Secure secrets and keys by using Azure Key Vault', '1.2', [
        'Deploy Key Vault',
        'Configure Key Vault settings',
        'Configure access to Key Vault',
        'Configure firewall settings on Key Vault',
        'Manage keys, secrets, and certificates',
        'Scan for secrets by using Defender Cloud Security Posture Management (Defender CSPM)',
        'Implement Defender for Key Vault',
      ]),
      g('Implement governance to enforce security and regulatory compliance', '1.3', [
        'Implement and configure security controls by using Azure Policy, including built-in and custom policy definitions',
        'Evaluate regulatory compliance by using Microsoft Defender for Cloud',
        'Implement and configure security controls in Defender for Cloud, including security standards and recommendations',
        'Implement resource locks',
        'Manage Azure built-in role assignments',
        'Manage custom roles, including Azure roles and Microsoft Entra roles',
        'Evaluate and remediate overprivileged access assignments by using Azure role-based access control (RBAC)',
        'Configure security controls for backup protection by using Azure Backup security features',
        'Implement and configure security controls by using infrastructure as code',
      ]),
    ],
    topics: [
      { slug: 'privileged-identity-management', title: 'Privileged Identity Management: Just-in-Time Admin Roles', objectives: ['1.1.1'] },
      { slug: 'conditional-access-policies', title: 'Conditional Access Policies: Signals, Conditions and Controls', objectives: ['1.1.2'] },
      { slug: 'mfa-and-passwordless', title: 'MFA and Passwordless: Authentication Methods and Strength', objectives: ['1.1.3'] },
      { slug: 'app-registrations-and-consent', title: 'App Registrations, Enterprise Apps and OAuth Consent', objectives: ['1.1.4', '1.1.5'] },
      { slug: 'managed-identities-security', title: 'Managed Identities: No Secrets for Azure Resources', objectives: ['1.1.6'] },
      { slug: 'key-vault-deploy-and-access', title: 'Deploy Key Vault: Settings, Access Model and Firewall', objectives: ['1.2.1', '1.2.2', '1.2.3', '1.2.4'] },
      { slug: 'key-vault-keys-secrets-certificates', title: 'Manage Keys, Secrets and Certificates in Key Vault', objectives: ['1.2.5'] },
      { slug: 'defender-for-key-vault-and-secret-scanning', title: 'Defender for Key Vault and Secret Scanning with Defender CSPM', objectives: ['1.2.6', '1.2.7'] },
      { slug: 'azure-policy-security-controls', title: 'Azure Policy for Security: Built-in and Custom Definitions', objectives: ['1.3.1'] },
      { slug: 'defender-for-cloud-standards-and-compliance', title: 'Defender for Cloud: Security Standards, Recommendations and Compliance', objectives: ['1.3.2', '1.3.3'] },
      { slug: 'rbac-built-in-and-custom-roles', title: 'Azure RBAC and Entra Roles: Built-in and Custom', objectives: ['1.3.5', '1.3.6'] },
      { slug: 'remediate-overprivileged-access', title: 'Find and Fix Overprivileged Access', objectives: ['1.3.7'] },
      { slug: 'locks-and-backup-security', title: 'Resource Locks and Azure Backup Security Features', objectives: ['1.3.4', '1.3.8'] },
      { slug: 'security-as-code', title: 'Security Controls as Infrastructure as Code', objectives: ['1.3.9'] },
    ],
  },
  {
    slug: 'storage-databases-networking',
    domain: 2,
    title: 'Secure storage, databases, and networking',
    shortTitle: 'Data & Network',
    weight: '25–30%',
    weightMid: 27.5,
    summary:
      'Keep data private and traffic on the right path: storage access and firewalls, Defender for Storage, Azure SQL security and auditing, Defender for Databases, NSGs and ASGs, Virtual Network Manager, Virtual WAN and VPN, Entra Private Access, private endpoints and Private Link, Azure Firewall and Network Watcher.',
    groups: [
      g('Implement security for storage accounts', '2.1', [
        'Implement and configure security for storage accounts',
        'Configure Azure Storage firewall rules',
        'Implement Defender for Storage threat protection configurations',
        'Manage access to storage, including access policies',
      ]),
      g('Implement security for databases', '2.2', [
        'Implement platform-level security configurations in Azure SQL',
        'Configure database auditing for Azure SQL Database and Azure SQL Managed Instance',
        'Configure Defender for Databases protection across Azure database services',
      ]),
      g('Implement security for Azure network services', '2.3', [
        'Implement and manage network security groups (NSGs) and application security groups (ASGs)',
        'Implement and configure network access policies by using Azure Virtual Network Manager',
        'Configure security for an Azure Virtual WAN',
        'Implement and configure security for virtual private network (VPN) connections',
        'Implement and configure Microsoft Entra Private Access',
        'Configure Azure private endpoints to secure access to Azure platform as a service (PaaS) resources',
        'Configure Azure Private Link services to secure access to network resources',
        'Implement and configure Azure Firewall',
        'Evaluate effective security rules by using Azure Network Watcher diagnostics',
      ]),
    ],
    topics: [
      { slug: 'storage-account-security', title: 'Secure a Storage Account: Keys, SAS, Entra ID and Access Policies', objectives: ['2.1.1', '2.1.4'] },
      { slug: 'storage-firewall-and-defender', title: 'Storage Firewall Rules and Defender for Storage', objectives: ['2.1.2', '2.1.3'] },
      { slug: 'azure-sql-security-and-auditing', title: 'Azure SQL Security and Database Auditing', objectives: ['2.2.1', '2.2.2'] },
      { slug: 'defender-for-databases', title: 'Defender for Databases Across Azure Database Services', objectives: ['2.2.3'] },
      { slug: 'nsg-and-asg', title: 'Network Security Groups and Application Security Groups', objectives: ['2.3.1'] },
      { slug: 'virtual-network-manager-security-admin-rules', title: 'Azure Virtual Network Manager: Security Admin Rules', objectives: ['2.3.2'] },
      { slug: 'virtual-wan-and-vpn-security', title: 'Secure Virtual WAN Hubs and VPN Connections', objectives: ['2.3.3', '2.3.4'] },
      { slug: 'entra-private-access', title: 'Microsoft Entra Private Access: Replace the VPN', objectives: ['2.3.5'] },
      { slug: 'private-endpoints-and-private-link', title: 'Private Endpoints and Private Link Services', objectives: ['2.3.6', '2.3.7'] },
      { slug: 'azure-firewall', title: 'Azure Firewall: Rules, Policies and Premium Features', objectives: ['2.3.8'] },
      { slug: 'network-watcher-effective-rules', title: 'Network Watcher: Prove Which Rule Blocks Traffic', objectives: ['2.3.9'] },
    ],
  },
  {
    slug: 'secure-compute',
    domain: 3,
    title: 'Secure compute',
    shortTitle: 'Compute & AI',
    weight: '20–25%',
    weightMid: 22.5,
    summary:
      'Protect what runs your workloads, including AI: oversharing and DSPM for AI, Copilot Studio agent protection, Entra Agent ID, AI Gateway, Defender for AI and Foundry guardrails, then VM hardening, Bastion and JIT, Defender for Servers, Machine Configuration, containers, App Service, Functions, Logic Apps, WAF and API Management.',
    groups: [
      g('Implement security for AI', '3.1', [
        'Identify overexposure of data in SharePoint',
        'Identify risks related to Microsoft Copilot and AI apps by using Microsoft Purview Data Security Posture Management (DSPM)',
        'Enable and configure real-time protection for Microsoft Copilot Studio agents',
        'Implement conditional access for Microsoft Entra Agent ID',
        'Analyze blast radius for security risks related to Entra Agent ID by using Defender XDR',
        'Manage Entra Agent ID access',
        'Configure and deploy AI Gateway in Azure API Management for Microsoft Foundry',
        'Enable Defender for AI Service in Cloud Workload Protection in Defender for Cloud',
        'Configure guardrails for agent security in Foundry',
        'Monitor AI security by using the Data and AI security dashboard in Defender for Cloud',
        'Manage agents in Microsoft 365 admin center',
      ]),
      g('Implement security for servers and virtual machines (VMs)', '3.2', [
        'Implement and configure disk encryption',
        'Plan and implement Azure Bastion',
        'Enable and enforce use of just-in-time (JIT) VM access',
        'Extend security controls to hybrid and multicloud servers by using Azure Arc',
        'Onboard servers to Defender for Servers in Defender for Cloud, including hybrid and multicloud scenarios',
        'Configure Defender for Servers settings, including vulnerability scanning, and endpoint detection and response (EDR)',
        'Implement and manage agentless scanning for VMs in Defender for Servers',
        'Configure security features on a VM, including secure boot, virtual Trusted Platform Module (vTPM), integrity monitoring, and security type',
        'Enforce security configuration of Azure-managed servers by using Azure Machine Configuration',
      ]),
      g('Implement security for application platform services', '3.3', [
        'Detect misconfigurations and runtime risks in container workloads by using Defender for Containers',
        'Implement and configure security controls for Azure Kubernetes Service (AKS)',
        'Implement and configure security controls for Azure Container Registry',
        'Implement and configure security controls for Azure Container Instances and Azure Container Apps',
        'Implement and configure security controls for Azure Functions, including authentication and network access',
        'Implement and configure security controls for Azure Logic Apps',
        'Implement and configure security controls for Azure App Service',
        'Implement and configure Azure Web Application Firewall',
        'Implement security policies for back-end API protection by using API Management',
      ]),
    ],
    topics: [
      { slug: 'ai-data-oversharing-and-dspm', title: 'Oversharing in SharePoint and DSPM for AI', objectives: ['3.1.1', '3.1.2'] },
      { slug: 'copilot-studio-agent-protection', title: 'Protect Copilot Studio Agents and Manage Agents in Microsoft 365', objectives: ['3.1.3', '3.1.11'] },
      { slug: 'entra-agent-id', title: 'Microsoft Entra Agent ID: Access, Conditional Access and Blast Radius', objectives: ['3.1.4', '3.1.5', '3.1.6'] },
      { slug: 'ai-gateway-api-management', title: 'AI Gateway in API Management for Microsoft Foundry', objectives: ['3.1.7'] },
      { slug: 'defender-for-ai-services', title: 'Defender for AI Services and the Data and AI Security Dashboard', objectives: ['3.1.8', '3.1.10'] },
      { slug: 'foundry-agent-guardrails', title: 'Guardrails for Agent Security in Microsoft Foundry', objectives: ['3.1.9'] },
      { slug: 'vm-disk-encryption-and-trusted-launch', title: 'VM Disk Encryption and Trusted Launch: Secure Boot and vTPM', objectives: ['3.2.1', '3.2.8'] },
      { slug: 'bastion-and-just-in-time-access', title: 'Azure Bastion and Just-in-Time VM Access', objectives: ['3.2.2', '3.2.3'] },
      { slug: 'defender-for-servers', title: 'Defender for Servers with Azure Arc: Onboarding, EDR and Scanning', objectives: ['3.2.4', '3.2.5', '3.2.6', '3.2.7'] },
      { slug: 'azure-machine-configuration', title: 'Enforce Server Settings with Azure Machine Configuration', objectives: ['3.2.9'] },
      { slug: 'container-security', title: 'Secure Containers: Defender for Containers, AKS, ACR, ACI and Container Apps', objectives: ['3.3.1', '3.3.2', '3.3.3', '3.3.4'] },
      { slug: 'app-service-functions-logic-apps-security', title: 'Secure App Service, Azure Functions and Logic Apps', objectives: ['3.3.5', '3.3.6', '3.3.7'] },
      { slug: 'waf-and-api-management-security', title: 'Web Application Firewall and API Management Security Policies', objectives: ['3.3.8', '3.3.9'] },
    ],
  },
  {
    slug: 'security-posture',
    domain: 4,
    title: 'Manage and monitor security posture',
    shortTitle: 'Posture & SecOps',
    weight: '20–25%',
    weightMid: 22.5,
    summary:
      'See your risk and act on it: Defender CSPM and compliance, workload protection plans, AWS and GCP connectors, vulnerability management and EASM, then Microsoft Sentinel workspaces, roles, connectors, custom tables, retention and automation, Purview Audit in Defender XDR and Security Copilot.',
    groups: [
      g('Manage security posture by using Defender for Cloud', '4.1', [
        'Identify security risks by using Defender CSPM',
        'Evaluate compliance against security frameworks by using Defender for Cloud',
        'Enable and configure Defender for Cloud workload protection plans',
        'Connect hybrid cloud and multicloud environments to Defender for Cloud, including Amazon Web Services (AWS) and Google Cloud Platform (GCP)',
        'Configure Microsoft Defender Vulnerability Management settings for Azure VMs',
        'Discover unprotected assets and vulnerabilities by using Microsoft Defender External Attack Surface Management (EASM)',
      ]),
      g('Implement activity and event collection in Microsoft Sentinel', '4.2', [
        'Create and connect workspaces in Microsoft Sentinel',
        'Assign roles in Microsoft Sentinel',
        'Implement and use content hub solutions',
        'Configure and use Microsoft data connectors for Azure resources',
        'Implement and configure syslog and Common Event Format (CEF) event collections',
        'Implement and configure collection of Windows Security events by using data collection rules, including Windows Event Forwarding (WEF)',
        'Create custom log tables in the workspace to store ingested data',
        'Implement automation rules and playbooks in Microsoft Sentinel',
        'Implement data retention in Microsoft Sentinel data stores',
        'Query Microsoft Purview Audit in Defender XDR',
      ]),
      g('Implement Microsoft Security Copilot', '4.3', [
        'Configure workspaces for Security Copilot',
        'Manage permissions and roles in Security Copilot',
        'Enable and configure plugins',
        'Enable and configure Microsoft agents and Security Store agents',
      ]),
    ],
    topics: [
      { slug: 'defender-cspm-and-attack-paths', title: 'Defender CSPM: Attack Paths, Security Explorer and Compliance', objectives: ['4.1.1', '4.1.2'] },
      { slug: 'workload-protection-plans-and-multicloud', title: 'Workload Protection Plans and AWS and GCP Connectors', objectives: ['4.1.3', '4.1.4'] },
      { slug: 'vulnerability-management-and-easm', title: 'Defender Vulnerability Management and External Attack Surface Management', objectives: ['4.1.5', '4.1.6'] },
      { slug: 'sentinel-workspaces-and-roles', title: 'Microsoft Sentinel: Workspaces and Roles', objectives: ['4.2.1', '4.2.2'] },
      { slug: 'sentinel-content-hub-and-connectors', title: 'Sentinel Content Hub and Azure Data Connectors', objectives: ['4.2.3', '4.2.4'] },
      { slug: 'sentinel-syslog-cef-windows-events', title: 'Collect Syslog, CEF and Windows Security Events', objectives: ['4.2.5', '4.2.6'] },
      { slug: 'sentinel-custom-tables-and-retention', title: 'Custom Log Tables and Data Retention in Sentinel', objectives: ['4.2.7', '4.2.9'] },
      { slug: 'sentinel-automation-and-playbooks', title: 'Sentinel Automation Rules and Playbooks', objectives: ['4.2.8'] },
      { slug: 'purview-audit-in-defender-xdr', title: 'Query Microsoft Purview Audit in Defender XDR', objectives: ['4.2.10'] },
      { slug: 'security-copilot-setup', title: 'Security Copilot: Workspaces, Roles, Plugins and Agents', objectives: ['4.3.1', '4.3.2', '4.3.3', '4.3.4'] },
    ],
  },
];
