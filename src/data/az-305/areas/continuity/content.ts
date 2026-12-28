import type { LessonSims } from '../../../az-900/lesson-sims';
import type { ProblemSolution } from '../../../az-900/problem-solution';
import type { FormatItem } from '../../../az-900/exam-items';
import type { SortSet, Riddle } from '../../../az-900/games';
import type { Comparison } from '../../../az-900/compare';
import type { Service } from '../../../az-900/services';

/** Lesson slug → 3D step + portal walkthrough. */
export const SIMS: Record<string, LessonSims> = {
  'design-recovery-objectives-and-site-recovery': { d3: { mode: 'arcrecover', start: 2, intro: 'Run a drill, then take the region down.' }, tour: { id: 'arc-recovery-site-recovery', intro: 'Put the vault in the target region, replicate, build a recovery plan and test it.' } },
  'design-compute-backup-and-recovery': { d3: { mode: 'arcrecover', start: 1, intro: 'Run a backup, lose the VM, then try ransomware.' }, tour: { id: 'arc-compute-backup', intro: 'Choose vault redundancy, then an hourly Enhanced policy.' } },
  'design-database-backup-and-recovery': { d3: { mode: 'arcrecover', start: 1, intro: 'Let ransomware hit and watch the point-in-time copy save the data.' }, tour: { id: 'arc-sql-backup-retention', intro: 'Set 35 days of restore points and 7 years of long-term copies.' } },
  'design-unstructured-data-backup': { d3: { mode: 'adminops', start: 6, intro: 'Protect blobs and disks, and see which vault takes them.' }, tour: { id: 'arc-blob-data-protection', intro: 'Stack soft delete, point-in-time restore and a vaulted copy.' } },
  'design-compute-high-availability': { d3: { mode: 'zones', start: 5, intro: 'Pin the app to one zone, fail it, then spread it.' }, tour: { id: 'arc-vmss-zones-ha', intro: 'Create a scale set across three zones with health repair and autoscale.' } },
  'design-relational-data-high-availability': { d3: { mode: 'arcrecover', start: 6, intro: 'Try a planned failover, then a forced one.' }, tour: { id: 'arc-sql-failover-group', intro: 'Turn on zone redundancy, then add a failover group.' } },
  'design-nonrelational-data-high-availability': { d3: { mode: 'arcrecover', start: 4, intro: 'Lose a region, then let a bug delete data in both.' }, tour: { id: 'arc-cosmos-storage-ha', intro: 'Turn on multi-region writes, then pick storage redundancy.' } },
};

const ps = (problem: string, solution: string, tool: string, pairs: [string, string, string][]): ProblemSolution => ({ problem, solution, tool, pairs: pairs.map(([icon, pain, fix]) => ({ icon, pain, fix })) });
export const PROBLEMS: Record<string, ProblemSolution> = {
  'design-recovery-objectives-and-site-recovery': ps('A shop has a nightly backup and assumes that is disaster recovery. The region fails and nobody knows how long the site will be down.', 'Agree RTO and RPO per workload, then replicate the VMs that need minutes with Site Recovery and rehearse the failover.', 'Azure Site Recovery', [['⏱️', 'No agreed downtime limit', 'RTO and RPO written down per tier'], ['🌪️', 'Region outage, no second site', 'VM replication to another region'], ['📋', 'Failover steps live in one head', 'A recovery plan with tested order']]),
  'design-compute-backup-and-recovery': ps('A developer deletes a VM disk on Friday and the only copy is a snapshot taken last month.', 'Back up VMs to a Recovery Services vault with a policy that matches the RPO, and protect the vault itself.', 'Azure Backup', [['🗑️', 'Deleted or corrupted VM', 'Restore from a recovery point'], ['🕓', 'Daily copy is too old', 'Enhanced policy every 4 hours'], ['🦠', 'Attacker deletes backups', 'Soft delete and immutable vault']]),
  'design-database-backup-and-recovery': ps('A bad script updated every row, and the auditor also wants seven years of copies.', 'Use point-in-time restore for mistakes and long-term retention for compliance.', 'Azure SQL automated backups and LTR', [['✏️', 'Wrong data written', 'Point-in-time restore to a new database'], ['📚', 'Seven-year rule', 'Long-term retention up to 10 years'], ['🌍', 'Region lost', 'Geo-redundant backup storage']]),
  'design-unstructured-data-backup': ps('A cleanup job deleted thousands of blobs, and the storage account has no protection switched on.', 'Layer soft delete, versioning and point-in-time restore, then keep a vaulted copy in a Backup vault.', 'Blob data protection and Azure Backup', [['🧹', 'Bulk delete by a script', 'Point-in-time restore'], ['📄', 'One file overwritten', 'Versioning'], ['🏚️', 'Account deleted', 'Vaulted backup elsewhere']]),
  'design-compute-high-availability': ps('All web servers sit in one datacenter, and a cooling failure takes the site down.', 'Spread instances across availability zones behind a load balancer, with health checks that replace broken ones.', 'Zone-redundant Virtual Machine Scale Sets', [['🏢', 'One datacenter', 'Three availability zones'], ['💔', 'Broken instance stays in rotation', 'Health probes and automatic repairs'], ['📈', 'Traffic spikes', 'Autoscale rules']]),
  'design-relational-data-high-availability': ps('The orders database has one copy in one datacenter, and a region outage would stop every sale.', 'Turn on zone redundancy for zone failures and add a failover group for region failures.', 'Azure SQL zone redundancy and failover groups', [['⚡', 'Zone failure', 'Zone-redundant database'], ['🌍', 'Region failure', 'Failover group to another region'], ['🔌', 'Apps need new connection strings', 'One listener name that follows the primary']]),
  'design-nonrelational-data-high-availability': ps('Carts in Cosmos DB and images in blob storage both live in one region only.', 'Add regions to Cosmos DB, pick a consistency level and choose storage redundancy that matches the read and write needs.', 'Cosmos DB global distribution and storage redundancy', [['🛒', 'Writes stop if the region fails', 'Multi-region or automatic failover'], ['🖼️', 'Images unreadable in an outage', 'RA-GZRS read access'], ['🧩', 'Strong consistency demanded everywhere', 'Pick the level the app really needs']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'match', id: 'arc-bc-match-recovery', domain: 3, objective: '3.1.1', question: 'Match each requirement to the most cost-effective approach that meets it. Each approach may be used once, more than once, or not at all.', itemsLabel: 'Approaches', items: ['Azure Backup', 'Azure Site Recovery', 'Active-active deployment in two regions', 'Availability set'], targets: [
    { text: 'Restore a VM to last week after ransomware, with an RTO of 8 hours', answer: 0 },
    { text: 'Recover VMs in another region with an RTO of 1 hour and an RPO of 15 minutes', answer: 1 },
    { text: 'Keep a web app answering users with no failover delay when a region is lost', answer: 2 },
    { text: 'Protect two VMs from a single server rack failure in one datacenter', answer: 3 },
  ], explanation: '**Backup** gives history, **Site Recovery** replicates VMs for region recovery, **active-active** removes the failover step, and an **availability set** separates racks.' },
  { kind: 'yesno', id: 'arc-bc-yn-sitevault', domain: 3, objective: '3.1.1', statements: [
    { text: 'For Azure-to-Azure replication, the Recovery Services vault should be in a region other than the source region.', answer: true },
    { text: 'A Site Recovery test failover stops replication of the production VM.', answer: false },
    { text: 'Site Recovery can replicate on-premises VMware VMs, Hyper-V VMs and physical servers to Azure.', answer: true },
  ], explanation: 'The vault belongs outside the source region. A **test failover** runs in an isolated network while replication continues. On-premises VMware, Hyper-V and physical servers are supported.' },
  { kind: 'order', id: 'arc-bc-order-failover', domain: 3, objective: '3.1.1', question: 'A region is down and a workload is replicated with Azure Site Recovery. Arrange the actions in order.', actions: ['Run the failover', 'Verify the application in the target region', 'Commit the failover', 'Re-protect the VMs'], answer: [0, 1, 2, 3], explanation: 'Fail over, check the application, **commit** to make the choice final, then **re-protect** so that changes replicate back.' },
  { kind: 'yesno', id: 'arc-bc-yn-vault', domain: 3, objective: '3.1.2', statements: [
    { text: 'An Azure VM must be backed up to a Recovery Services vault in the same region as the VM.', answer: true },
    { text: 'The storage redundancy of a Recovery Services vault can be changed freely after items are protected.', answer: false },
    { text: 'An Enhanced policy can back up an Azure VM several times a day.', answer: true },
  ], explanation: 'The vault and VM share a region. Set redundancy **before** protecting items. The **Enhanced** policy supports hourly schedules.' },
  { kind: 'dropdown', id: 'arc-bc-dd-sqlretention', domain: 3, objective: '3.1.3', question: 'Complete the statement about Azure SQL Database backups.', parts: ['Point-in-time restore can be kept for up to ', { options: ['7 days', '35 days', '90 days'], answer: 1 }, ' and long-term retention for up to ', { options: ['3 years', '7 years', '10 years'], answer: 2 }, '. A restore creates ', { options: ['a new database', 'a change in the existing database'], answer: 0 }, '.'], explanation: 'PITR reaches **1 to 35 days** (7 by default), **LTR** up to **10 years**, and every restore produces a **new database**.' },
  { kind: 'match', id: 'arc-bc-match-blob', domain: 3, objective: '3.1.4', question: 'Match each requirement to the protection to use. Each protection may be used once, more than once, or not at all.', itemsLabel: 'Protections', items: ['Blob soft delete', 'Point-in-time restore for blobs', 'Vaulted backup in a Backup vault', 'Azure Files share snapshot'], targets: [
    { text: 'Recover a single blob deleted yesterday', answer: 0 },
    { text: 'Roll a container back to 9 a.m. after a script overwrote thousands of blobs', answer: 1 },
    { text: 'Keep a copy that survives deletion of the whole storage account', answer: 2 },
    { text: 'Get back a file in a file share as it was last night', answer: 3 },
  ], explanation: '**Soft delete** recovers deleted blobs, **point-in-time restore** rewinds block blobs, a **vaulted** backup is a separate copy, and **share snapshots** protect Azure Files.' },
  { kind: 'dropdown', id: 'arc-bc-dd-zones', domain: 3, objective: '3.2.1', question: 'Complete the statement about virtual machine availability.', parts: ['Two or more VMs in an availability set have a connectivity SLA of ', { options: ['99.9%', '99.95%', '99.99%'], answer: 1 }, ', and two or more VMs spread across availability zones have ', { options: ['99.95%', '99.99%', '100%'], answer: 1 }, '.'], explanation: 'An **availability set** protects against rack and update events (99.95%). **Zones** protect against datacenter loss (99.99%).' },
  { kind: 'yesno', id: 'arc-bc-yn-sqlha', domain: 3, objective: '3.2.2', statements: [
    { text: 'Basic and Standard service tiers in the DTU model support zone redundancy.', answer: false },
    { text: 'A failover group keeps the same listener name after a geo-failover.', answer: true },
    { text: 'A forced geo-failover can lose transactions that were not replicated.', answer: true },
  ], explanation: 'Zone redundancy needs General Purpose, Business Critical, Premium or Hyperscale. The **listener** follows the primary, and replication is **asynchronous**.' },
  { kind: 'yesno', id: 'arc-bc-yn-nosql', domain: 3, objective: '3.2.3', statements: [
    { text: 'A Cosmos DB account with multi-region writes can use strong consistency.', answer: false },
    { text: 'RA-GZRS allows reads from the secondary region while the primary is unavailable.', answer: true },
    { text: 'After an unplanned customer-managed storage failover, the account is locally redundant in the new primary region.', answer: true },
  ], explanation: 'Strong consistency isn\'t offered with **multiple write regions**. **RA-** options read the secondary. An **unplanned** failover leaves **LRS** until geo-redundancy is turned on again.' },
];

export const SORT: SortSet[] = [
  { id: 'arc-bc-sort-protect', title: 'Backup, replica or high availability?', icon: '🛟', intro: 'Sort each need by the kind of protection that answers it.', topic: 'design-recovery-objectives-and-site-recovery', buckets: ['Backup (history)', 'Disaster recovery (other region)', 'High availability (same region)'], items: [
    { text: 'Undo a bad delete from three weeks ago', bucket: 0, why: 'Only a point in the past helps.' },
    { text: 'Keep 7 years of database copies', bucket: 0, why: 'Long-term retention is a backup feature.' },
    { text: 'Keep running if the whole region is lost', bucket: 1, why: 'Needs a copy in another region.' },
    { text: 'Replicate VMs so they can start in West US 2', bucket: 1, why: 'Azure Site Recovery does this.' },
    { text: 'Survive one datacenter losing power', bucket: 2, why: 'Availability zones cover it.' },
    { text: 'Replace a failed server automatically', bucket: 2, why: 'Scale set health and repairs.' },
  ] },
  { id: 'arc-bc-sort-vault', title: 'Which vault?', icon: '🗄️', intro: 'Send each workload to the vault that protects it.', topic: 'design-unstructured-data-backup', buckets: ['Recovery Services vault', 'Backup vault'], items: [
    { text: 'Azure virtual machines', bucket: 0, why: 'VM backup lives in Recovery Services vaults.' },
    { text: 'SQL Server running in an Azure VM', bucket: 0, why: 'A Recovery Services vault workload.' },
    { text: 'Azure file shares', bucket: 0, why: 'Azure Files backup uses a Recovery Services vault.' },
    { text: 'Azure Blob storage', bucket: 1, why: 'Blob backup uses a Backup vault.' },
    { text: 'Azure managed disks', bucket: 1, why: 'Disk backup uses a Backup vault.' },
    { text: 'Azure Database for PostgreSQL flexible server', bucket: 1, why: 'Long-term backup uses a Backup vault.' },
  ] },
];

export const RIDDLES: Riddle[] = [
  { answer: 'Recovery Point Objective (RPO)', topic: 'design-recovery-objectives-and-site-recovery', clues: ['I am a number the business agrees to.', 'I am about data, not about downtime.', 'I say how much recent work you can afford to lose.'] },
  { answer: 'Azure Site Recovery', topic: 'design-recovery-objectives-and-site-recovery', clues: ['I copy your servers somewhere far away.', 'I can rehearse without touching production.', 'My failover is followed by commit and re-protect.'] },
  { answer: 'Recovery Services vault', topic: 'design-compute-backup-and-recovery', clues: ['I live in one region.', 'VMs, SQL in VMs and file shares keep their recovery points in me.', 'Site Recovery also calls me home.'] },
  { answer: 'Long-term retention (LTR)', topic: 'design-database-backup-and-recovery', clues: ['Auditors love me.', 'I copy weekly full backups somewhere else.', 'I can keep them for ten years.'] },
  { answer: 'Availability zone', topic: 'design-compute-high-availability', clues: ['I have my own power and cooling.', 'My neighbours are in the same region.', 'Spread across me and your VM SLA rises to 99.99%.'] },
  { answer: 'Failover group', topic: 'design-relational-data-high-availability', clues: ['I pair servers in two regions.', 'My listener name does not change.', 'I fail over many databases together.'] },
  { answer: 'Multi-region writes', topic: 'design-nonrelational-data-high-availability', clues: ['I let every Cosmos DB region accept changes.', 'You have to decide what happens when two of them disagree.', 'I refuse to share a room with strong consistency.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'backup-vs-replication-vs-high-availability',
    title: 'Backup vs Replication vs High Availability',
    seoTitle: 'Backup vs Replication vs High Availability | AZ-305',
    description: 'Compare backup, disaster recovery replication and high availability on Azure: what each protects against, RTO, RPO, cost and when you need all three.',
    answer: '**Backup** keeps history so you can go back before a mistake or attack. **Replication** (such as Site Recovery) keeps a current copy in another region so you can recover from a lost site. **High availability** keeps the service running through smaller failures, usually inside one region. Most real designs need all three.',
    cols: ['Backup', 'Replication (DR)', 'High availability'],
    rows: [
      ['Protects against', 'Deletion, corruption, ransomware', 'Loss of a region or site', 'Server, rack or zone failure'],
      ['Typical RTO', 'Hours', 'Minutes to an hour', 'Seconds or none'],
      ['Data you may lose', 'Since the last recovery point', 'Minutes or less', 'Usually none inside a zone-redundant design'],
      ['Copies bad data too', 'No, you pick an older point', 'Yes', 'Yes'],
      ['Azure example', 'Azure Backup', 'Azure Site Recovery', 'Availability zones'],
    ],
    pick: [['Backup', 'you must be able to go back in time or keep records for years.'], ['Replication', 'the business can not wait for a restore after a regional outage.'], ['High availability', 'a single failed server or datacenter must not be noticed.']],
    examTip: '"Recover a deleted item" is **backup**. "Region is unavailable" is **disaster recovery**. "Datacenter failure with no data loss" is **zone redundancy**.',
    sim: { mode: 'arcrecover', start: 4, intro: 'Delete data in one region and watch the other copy it.' },
    lessons: ['design-recovery-objectives-and-site-recovery', 'design-compute-backup-and-recovery', 'design-compute-high-availability'],
    faq: [['Does replication replace backup?', 'No. Replication copies deletions and corruption to the second site, so you still need recovery points.']],
  },
  {
    slug: 'failover-group-vs-active-geo-replication',
    title: 'Failover Group vs Active Geo-Replication',
    seoTitle: 'SQL Failover Group vs Active Geo-Replication | AZ-305',
    description: 'Azure SQL failover groups vs active geo-replication: listener names, group failover, secondary counts, Managed Instance support and which to recommend.',
    answer: 'Both copy an Azure SQL database asynchronously to another region. **Failover groups** move one or many databases together and give the app **listener names** that do not change. **Active geo-replication** works per database, allows up to **four** readable secondaries and needs the app to switch connection strings.',
    cols: ['Failover group', 'Active geo-replication'],
    rows: [
      ['Unit of failover', 'A group of databases', 'One database'],
      ['Connection string after failover', 'Unchanged listener', 'Must point at the new server'],
      ['Secondaries', 'One (more in preview)', 'Up to four'],
      ['Automatic option', 'Microsoft managed policy', 'None, you start it'],
      ['Azure SQL Managed Instance', '✅', '❌'],
    ],
    pick: [['Failover group', 'the app needs a stable name, several databases move together, or you use Managed Instance.'], ['Active geo-replication', 'you need extra readable copies in several regions for a single database.']],
    examTip: '"Connection strings must not change after failover" = **failover group**.',
    sim: { mode: 'arcrecover', start: 6, intro: 'Fail over and watch the listener move.' },
    lessons: ['design-relational-data-high-availability', 'design-database-backup-and-recovery'],
    faq: [['Is data lost during failover?', 'A planned failover synchronises first and loses nothing. A forced failover can lose transactions that had not replicated.']],
  },
  {
    slug: 'site-recovery-vs-warm-standby-vs-active-active',
    title: 'Site Recovery vs Warm Standby vs Active-Active',
    seoTitle: 'Site Recovery vs Warm Standby vs Active-Active | AZ-305',
    description: 'Choose a multi-region design: Site Recovery, warm standby or active-active, compared by recovery time, data loss, running cost and application changes.',
    answer: 'Pick by RTO and budget. **Site Recovery** creates VMs at failover, so it costs little and recovers in minutes to an hour. **Warm standby** keeps a small copy running and recovers in minutes. **Active-active** serves from both regions, recovers almost instantly and costs the most.',
    cols: ['Site Recovery', 'Warm standby', 'Active-active'],
    rows: [
      ['Compute running in region 2', 'No', 'A small copy', 'Full'],
      ['Typical RTO', 'Under an hour', 'Minutes', 'Near zero'],
      ['Application changes', 'Few', 'Some', 'Significant (data writes in both)'],
      ['Running cost', 'Low', 'Medium', 'High'],
      ['Works for', 'VMs and servers', 'PaaS and IaaS apps', 'Apps built for it'],
    ],
    pick: [['Site Recovery', 'VM workloads with an RTO of up to about an hour and a tight budget.'], ['Warm standby', 'minutes matter and you can pay for idle capacity.'], ['Active-active', 'downtime is unacceptable and the app can write in two regions.']],
    examTip: '"Minimize cost while meeting the RTO" means the **cheapest** design that still meets it, not the fastest one.',
    sim: { mode: 'arcrecover', start: 7, intro: 'Pick each tier and watch the bill and the RTO.' },
    lessons: ['design-recovery-objectives-and-site-recovery', 'design-compute-high-availability'],
    faq: [['Can Site Recovery protect PaaS services?', 'No. It replicates VMs and servers. PaaS services have their own replication features.']],
  },
  {
    slug: 'zone-redundancy-vs-geo-redundancy-design',
    title: 'Zone Redundancy vs Geo-Redundancy',
    seoTitle: 'Zone Redundancy vs Geo-Redundancy | AZ-305',
    description: 'Zone redundancy or geo-redundancy: what each survives, latency, data loss, cost and how to combine them for storage, SQL and Cosmos DB designs.',
    answer: '**Zone redundancy** keeps copies in separate datacenters inside one region and usually writes to them synchronously, so a zone failure loses nothing. **Geo-redundancy** adds a copy far away, written asynchronously, so a region outage can be survived with some possible data loss. Critical data often needs both.',
    cols: ['Zone redundancy', 'Geo-redundancy'],
    rows: [
      ['Survives', 'A datacenter or zone failure', 'A region outage'],
      ['Replication', 'Synchronous', 'Asynchronous'],
      ['Possible data loss', 'None for committed data', 'Recent writes'],
      ['Write latency', 'Very small increase', 'No increase for the primary'],
      ['Storage example', 'ZRS', 'GRS, or GZRS with both'],
    ],
    pick: [['Zone redundancy', 'the requirement is no data loss inside one region or data residency in one region.'], ['Geo-redundancy', 'the requirement mentions a region outage.']],
    examTip: '"Must remain available if a **datacenter** fails" = zones. "If a **region** fails" = a second region.',
    sim: { mode: 'redundancy', start: 3, intro: 'Flood a zone, then lose a region.' },
    lessons: ['design-nonrelational-data-high-availability', 'design-relational-data-high-availability'],
    faq: [['Can data stay in one country with geo-redundancy?', 'It depends on the paired region. Check the pair before promising residency.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'azure-site-recovery', name: 'Azure Site Recovery', cat: 'Migration & Hybrid', icon: '♻️', model: 'Disaster recovery (replication)', what: 'Replicates Azure VMs, VMware VMs, Hyper-V VMs and physical servers and orchestrates failover to another site or region.', use: ['Region recovery for VM workloads', 'On-premises to Azure disaster recovery', 'Drills with test failover'], avoid: ['Undoing deleted data (use Azure Backup)', 'PaaS databases (use their own replication)'], feel: 2, price: '≈ $25 per protected instance per month, plus storage (illustrative).', sim: { mode: 'arcrecover', start: 2, intro: 'Fail over a region.' }, similar: ['azure-backup'], aws: 'Elastic Disaster Recovery', lesson: 'design-recovery-objectives-and-site-recovery', compare: 'site-recovery-vs-warm-standby-vs-active-active' },
  { slug: 'azure-backup', name: 'Azure Backup', cat: 'Management & Governance', icon: '🛟', model: 'Backup service', what: 'Takes and keeps recovery points for VMs, databases in VMs, file shares, blobs, disks and more, stored in a vault.', use: ['Restore after deletion or ransomware', 'Long retention for compliance'], avoid: ['RPOs of seconds or instant failover'], feel: 2, price: 'Per protected instance plus backup storage, for example ≈ $10 per VM per month (illustrative).', sim: { mode: 'arcrecover', start: 1, intro: 'Back up and restore.' }, similar: ['recovery-services-vault', 'backup-vault'], aws: 'AWS Backup', lesson: 'design-compute-backup-and-recovery', compare: 'backup-vs-replication-vs-high-availability' },
  { slug: 'recovery-services-vault', name: 'Recovery Services vault', cat: 'Management & Governance', icon: '🗄️', model: 'Backup and DR vault', what: 'Regional store for VM, SQL Server in VM, SAP HANA and Azure Files backups, and the home of Site Recovery settings.', use: ['VM and file share backup', 'Site Recovery'], avoid: ['Blob or managed disk backup (use a Backup vault)'], feel: 2, price: 'No charge for the vault itself; protected instances and storage are billed.', similar: ['backup-vault', 'azure-backup'], aws: 'Backup vault', lesson: 'design-compute-backup-and-recovery' },
  { slug: 'backup-vault', name: 'Backup vault', cat: 'Management & Governance', icon: '🗃️', model: 'Backup vault for newer workloads', what: 'Stores backups for newer data sources such as blobs, managed disks, PostgreSQL flexible servers and AKS.', use: ['Offsite blob backup', 'Disk and PostgreSQL protection'], avoid: ['Azure VM backup (use a Recovery Services vault)'], feel: 2, price: 'No charge for the vault itself; backup storage is billed by use.', similar: ['recovery-services-vault', 'azure-backup'], aws: 'Backup vault', lesson: 'design-unstructured-data-backup' },
  { slug: 'sql-failover-groups', name: 'Azure SQL failover groups', cat: 'Databases', icon: '🔀', model: 'Geo-failover', what: 'Replicates one or more databases to a server in another region and gives one listener name that follows the primary.', use: ['Region recovery for Azure SQL Database and Managed Instance', 'Stable connection strings'], avoid: ['Undoing bad writes (use point-in-time restore)'], feel: 3, price: 'You pay for the secondary database compute and storage.', sim: { mode: 'arcrecover', start: 6, intro: 'Fail over a database.' }, similar: ['sql-long-term-retention'], aws: 'Aurora Global Database', lesson: 'design-relational-data-high-availability', compare: 'failover-group-vs-active-geo-replication' },
  { slug: 'sql-long-term-retention', name: 'Azure SQL long-term retention', cat: 'Databases', icon: '📚', model: 'Compliance backup', what: 'Copies full database backups to separate storage on weekly, monthly and yearly rules for up to 10 years.', use: ['Audit and legal retention', 'Keeping copies after a server is deleted'], avoid: ['Restoring to an exact minute (use point-in-time restore)'], feel: 1, price: 'Backup storage per GB per month.', similar: ['azure-backup'], aws: 'Automated snapshot retention', lesson: 'design-database-backup-and-recovery' },
  { slug: 'blob-point-in-time-restore', name: 'Point-in-time restore for blobs', cat: 'Storage', icon: '⏪', model: 'Data protection', what: 'Rewinds block blobs in containers to an earlier moment using versioning, change feed and soft delete.', use: ['Recovering from bulk overwrite or delete'], avoid: ['Surviving account deletion (add vaulted backup)', 'Data Lake Storage accounts'], feel: 2, price: 'Charged for stored versions and the data processed in a restore.', similar: ['backup-vault'], aws: 'S3 Versioning', lesson: 'design-unstructured-data-backup' },
  { slug: 'availability-zones', name: 'Availability zones', cat: 'Compute', icon: '🏢', model: 'Datacenter isolation', what: 'Physically separate datacenters in one region with independent power, cooling and networking.', use: ['Surviving a datacenter failure with low latency'], avoid: ['Surviving a whole region outage'], feel: 1, price: 'No charge for zones; inter-zone traffic and extra instances can cost.', sim: { mode: 'zones', start: 3, intro: 'Fail a zone.' }, similar: ['availability-sets'], aws: 'Availability Zones', lesson: 'design-compute-high-availability' },
  { slug: 'availability-sets', name: 'Availability sets', cat: 'Compute', icon: '🧱', model: 'Rack isolation', what: 'Spreads VMs across fault domains and update domains inside one datacenter.', use: ['Regions without zones', 'Legacy apps that must sit close together'], avoid: ['Datacenter level protection'], feel: 1, price: 'Free; you pay for the VMs.', sim: { mode: 'zones', start: 6, intro: 'Fail one rack.' }, similar: ['availability-zones'], aws: 'Placement groups (partition)', lesson: 'design-compute-high-availability' },
];
