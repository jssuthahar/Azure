/**
 * AZ-305 syllabus: the single source of truth for navigation, the syllabus
 * page, the mock exam's domain weights and objective coverage.
 *
 * Source: "Study guide for Exam AZ-305: Designing Microsoft Azure
 * Infrastructure Solutions", checked on Microsoft Learn 28 Dec 2026.
 * https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-305
 *
 * Passing AZ-305 and holding AZ-104 earns Microsoft Certified: Azure Solutions
 * Architect Expert.
 *
 * Objective ids are ours (domain.group.bullet), numbered in the order the
 * study guide lists the bullets. Whether a topic is published is derived from
 * the existence of src/content/tutorials/az-305/<module>/<slug>.mdx.
 */

import type { ObjectiveGroup, SyllabusTopic, SyllabusModule, ExamFacts } from '../types';
export type { ObjectiveGroup, SyllabusTopic, SyllabusModule, ExamFacts };

export const SKILLS_MEASURED_AS_OF = 'April 17, 2026';
export const SYLLABUS_VERIFIED_ON = '2026-12-28';
export const STUDY_GUIDE_URL =
  'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-305';
export const EXAM_FACTS: ExamFacts = {
  passingScore: 700,
  scoreScale: '1–1000',
  durationMinutes: 100,
  practiceAssessmentUrl: 'http://aka.ms/AZ305-PA',
};

const g = (title: string, prefix: string, bullets: string[]): ObjectiveGroup => ({
  title,
  objectives: bullets.map((text, i) => ({ id: `${prefix}.${i + 1}`, text })),
});

export const MODULES: SyllabusModule[] = [
  {
    slug: 'identity-governance-monitoring',
    domain: 1,
    title: 'Design identity, governance, and monitoring solutions',
    shortTitle: 'Identity & Governance',
    weight: '25–30%',
    weightMid: 27.5,
    summary:
      'Decide how people and apps sign in, who can touch what, how the estate is organised and how you see it: Log Analytics and log routing, Azure Monitor, Microsoft Entra ID, B2B and hybrid identity, RBAC, Key Vault, management groups, tags, Azure Policy and identity governance.',
    groups: [
      g('Design solutions for logging and monitoring', '1.1', [
        'Recommend a logging solution',
        'Recommend a solution for routing logs',
        'Recommend a monitoring solution',
      ]),
      g('Design authentication and authorization solutions', '1.2', [
        'Recommend an authentication solution',
        'Recommend an identity management solution',
        'Recommend a solution for authorizing access to Azure resources',
        'Recommend a solution for authorizing access to on-premises resources',
        'Recommend a solution to manage secrets, certificates, and keys',
      ]),
      g('Design governance', '1.3', [
        'Recommend a structure for management groups, subscriptions, and resource groups, and a strategy for resource tagging',
        'Recommend a solution for managing compliance',
        'Recommend a solution for identity governance',
      ]),
    ],
    topics: [
      { slug: 'design-logging-solution', title: 'Design a Logging Solution: Log Analytics Workspaces', objectives: ['1.1.1'] },
      { slug: 'design-log-routing', title: 'Design Log Routing: Diagnostic Settings, DCRs and Event Hubs', objectives: ['1.1.2'] },
      { slug: 'design-monitoring-solution', title: 'Design a Monitoring Solution with Azure Monitor', objectives: ['1.1.3'] },
      { slug: 'design-authentication-solution', title: 'Design Authentication: Entra ID, Hybrid Sign-In and Conditional Access', objectives: ['1.2.1'] },
      { slug: 'design-identity-management', title: 'Design Identity Management: Workforce, Partners and Customers', objectives: ['1.2.2'] },
      { slug: 'design-azure-resource-authorization', title: 'Authorize Access to Azure Resources: RBAC and Managed Identities', objectives: ['1.2.3'] },
      { slug: 'design-on-premises-authorization', title: 'Authorize Access to On-Premises Resources', objectives: ['1.2.4'] },
      { slug: 'design-secrets-keys-certificates', title: 'Design Secrets, Certificates and Keys with Key Vault', objectives: ['1.2.5'] },
      { slug: 'design-management-groups-and-subscriptions', title: 'Design Management Groups, Subscriptions and Resource Groups', objectives: ['1.3.1'] },
      { slug: 'design-resource-tagging-strategy', title: 'Design a Resource Tagging Strategy', objectives: ['1.3.1'] },
      { slug: 'design-compliance-solution', title: 'Design for Compliance with Azure Policy', objectives: ['1.3.2'] },
      { slug: 'design-identity-governance', title: 'Design Identity Governance: PIM, Access Reviews and Entitlement Management', objectives: ['1.3.3'] },
    ],
  },
  {
    slug: 'data-storage-solutions',
    domain: 2,
    title: 'Design data storage solutions',
    shortTitle: 'Data Storage',
    weight: '20–25%',
    weightMid: 22.5,
    summary:
      'Pick the right store and the right size: Azure SQL Database, Managed Instance and SQL on VMs, service and compute tiers, sharding and read scale-out, Cosmos DB, Blob, Files and Data Lake Storage, redundancy and data protection, then Data Factory, Fabric, Databricks and stream analytics.',
    groups: [
      g('Design data storage solutions for relational data', '2.1', [
        'Recommend a solution for storing relational data',
        'Recommend a database service tier and compute tier',
        'Recommend a solution for database scalability',
        'Recommend a solution for data protection',
      ]),
      g('Design data storage solutions for semi-structured and unstructured data', '2.2', [
        'Recommend a solution for storing semi-structured data',
        'Recommend a solution for storing unstructured data',
        'Recommend a data storage solution to balance features, performance, and costs',
        'Recommend a data solution for protection and durability',
      ]),
      g('Design data integration', '2.3', [
        'Recommend a solution for data integration',
        'Recommend a solution for data analysis',
      ]),
    ],
    topics: [
      { slug: 'choose-relational-data-store', title: 'Choose a Relational Store: SQL Database, Managed Instance or SQL on VMs', objectives: ['2.1.1'] },
      { slug: 'choose-database-service-and-compute-tier', title: 'Choose a Database Service Tier and Compute Tier', objectives: ['2.1.2'] },
      { slug: 'design-database-scalability', title: 'Design Database Scalability: Pools, Read Scale-Out and Sharding', objectives: ['2.1.3'] },
      { slug: 'design-relational-data-protection', title: 'Design Relational Data Protection: Encryption, Masking and Access', objectives: ['2.1.4'] },
      { slug: 'choose-semi-structured-data-store', title: 'Choose a Semi-Structured Store: Cosmos DB and Table Storage', objectives: ['2.2.1'] },
      { slug: 'choose-unstructured-data-store', title: 'Choose an Unstructured Store: Blob, Files, NetApp Files and Disks', objectives: ['2.2.2'] },
      { slug: 'balance-storage-features-performance-cost', title: 'Balance Storage Features, Performance and Cost', objectives: ['2.2.3'] },
      { slug: 'design-data-durability-and-protection', title: 'Design Data Durability: Redundancy, Immutability and Soft Delete', objectives: ['2.2.4'] },
      { slug: 'design-data-integration', title: 'Design Data Integration: Data Factory, Fabric and Data Lake', objectives: ['2.3.1'] },
      { slug: 'design-data-analysis', title: 'Design Data Analysis: Batch, Streaming and Warehousing', objectives: ['2.3.2'] },
    ],
  },
  {
    slug: 'business-continuity-solutions',
    domain: 3,
    title: 'Design business continuity solutions',
    shortTitle: 'Business Continuity',
    weight: '15–20%',
    weightMid: 17.5,
    summary:
      'Plan for the bad day: recovery time and recovery point objectives, Azure Site Recovery for Azure and hybrid workloads, Azure Backup for VMs, databases, files and blobs, then high availability for compute, relational data and non-relational data across zones and regions.',
    groups: [
      g('Design solutions for backup and disaster recovery', '3.1', [
        'Recommend a recovery solution for Azure and hybrid workloads that meets recovery objectives',
        'Recommend a backup and recovery solution for compute',
        'Recommend a backup and recovery solution for databases',
        'Recommend a backup and recovery solution for unstructured data',
      ]),
      g('Design for high availability', '3.2', [
        'Recommend a high availability solution for compute',
        'Recommend a high availability solution for relational data',
        'Recommend a high availability solution for semi-structured and unstructured data',
      ]),
    ],
    topics: [
      { slug: 'design-recovery-objectives-and-site-recovery', title: 'Recovery Objectives and Site Recovery: RTO, RPO and Hybrid Workloads', objectives: ['3.1.1'] },
      { slug: 'design-compute-backup-and-recovery', title: 'Design Backup and Recovery for Compute', objectives: ['3.1.2'] },
      { slug: 'design-database-backup-and-recovery', title: 'Design Backup and Recovery for Databases', objectives: ['3.1.3'] },
      { slug: 'design-unstructured-data-backup', title: 'Design Backup and Recovery for Unstructured Data', objectives: ['3.1.4'] },
      { slug: 'design-compute-high-availability', title: 'Design High Availability for Compute', objectives: ['3.2.1'] },
      { slug: 'design-relational-data-high-availability', title: 'Design High Availability for Relational Data', objectives: ['3.2.2'] },
      { slug: 'design-nonrelational-data-high-availability', title: 'Design High Availability for Cosmos DB and Storage', objectives: ['3.2.3'] },
    ],
  },
  {
    slug: 'infrastructure-solutions',
    domain: 4,
    title: 'Design infrastructure solutions',
    shortTitle: 'Infrastructure',
    weight: '30–35%',
    weightMid: 32.5,
    summary:
      'Put the whole system together: VMs, containers, serverless and batch compute, messaging, events, API Management, caching, configuration and automated deployment, migrations with the Cloud Adoption Framework, and networks that connect, perform, stay private and balance load.',
    groups: [
      g('Design compute solutions', '4.1', [
        'Specify components of a compute solution based on workload requirements',
        'Recommend a virtual machine-based solution',
        'Recommend a container-based solution',
        'Recommend a serverless-based solution',
        'Recommend a compute solution for batch processing',
      ]),
      g('Design an application architecture', '4.2', [
        'Recommend a messaging architecture',
        'Recommend an event-driven architecture',
        'Recommend a solution for API integration',
        'Recommend a caching solution for applications',
        'Recommend an application configuration management solution',
        'Recommend an automated deployment solution for applications',
      ]),
      g('Design migrations', '4.3', [
        'Evaluate a migration solution that leverages the Microsoft Cloud Adoption Framework for Azure',
        'Evaluate on-premises servers, data, and applications for migration',
        'Recommend a solution for migrating workloads to infrastructure as a service (IaaS) and platform as a service (PaaS)',
        'Recommend a solution for migrating databases',
        'Recommend a solution for migrating unstructured data',
      ]),
      g('Design network solutions', '4.4', [
        'Recommend a connectivity solution that connects Azure resources to the internet',
        'Recommend a connectivity solution that connects Azure resources to on-premises networks',
        'Recommend a solution to optimize network performance',
        'Recommend a solution to optimize network security',
        'Recommend a load-balancing and routing solution',
      ]),
    ],
    topics: [
      { slug: 'choose-compute-components', title: 'Choose Compute Components from Workload Requirements', objectives: ['4.1.1'] },
      { slug: 'design-virtual-machine-solution', title: 'Design a Virtual Machine Solution', objectives: ['4.1.2'] },
      { slug: 'design-container-solution', title: 'Design a Container Solution: Container Apps, AKS or ACI', objectives: ['4.1.3'] },
      { slug: 'design-serverless-solution', title: 'Design a Serverless Solution: Functions and Logic Apps', objectives: ['4.1.4'] },
      { slug: 'design-batch-processing-solution', title: 'Design Batch Processing with Azure Batch', objectives: ['4.1.5'] },
      { slug: 'design-messaging-architecture', title: 'Design a Messaging Architecture: Service Bus and Storage Queues', objectives: ['4.2.1'] },
      { slug: 'design-event-driven-architecture', title: 'Design an Event-Driven Architecture: Event Grid and Event Hubs', objectives: ['4.2.2'] },
      { slug: 'design-api-integration', title: 'Design API Integration with API Management', objectives: ['4.2.3'] },
      { slug: 'design-caching-solution', title: 'Design a Caching Solution: Azure Managed Redis and CDN', objectives: ['4.2.4'] },
      { slug: 'design-application-configuration', title: 'Design Application Configuration Management', objectives: ['4.2.5'] },
      { slug: 'design-automated-deployment', title: 'Design Automated Deployment: Bicep, Pipelines and Slots', objectives: ['4.2.6'] },
      { slug: 'evaluate-migration-with-cloud-adoption-framework', title: 'Plan a Migration with the Cloud Adoption Framework', objectives: ['4.3.1'] },
      { slug: 'assess-workloads-for-migration', title: 'Assess Servers, Data and Apps with Azure Migrate', objectives: ['4.3.2'] },
      { slug: 'migrate-workloads-to-iaas-and-paas', title: 'Migrate Workloads to IaaS and PaaS', objectives: ['4.3.3'] },
      { slug: 'migrate-databases-to-azure', title: 'Migrate Databases to Azure', objectives: ['4.3.4'] },
      { slug: 'migrate-unstructured-data', title: 'Migrate Unstructured Data: AzCopy, Data Box and File Sync', objectives: ['4.3.5'] },
      { slug: 'design-internet-connectivity', title: 'Design Internet Connectivity: Public IPs, NAT Gateway and Egress', objectives: ['4.4.1'] },
      { slug: 'design-on-premises-connectivity', title: 'Design On-Premises Connectivity: VPN, ExpressRoute and Virtual WAN', objectives: ['4.4.2'] },
      { slug: 'optimize-network-performance', title: 'Optimize Network Performance', objectives: ['4.4.3'] },
      { slug: 'optimize-network-security', title: 'Optimize Network Security: Segmentation, Firewall and Private Link', objectives: ['4.4.4'] },
      { slug: 'design-load-balancing-and-routing', title: 'Choose Load Balancing and Routing: Front Door, App Gateway, Load Balancer', objectives: ['4.4.5'] },
    ],
  },
];
