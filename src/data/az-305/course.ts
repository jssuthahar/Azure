/**
 * AZ-305 course details copy: the "understand before you start" page at /az-305/.
 * Exam facts come from syllabus.ts; this file holds the course's own promise.
 */
import type { CourseInfo } from '../types';

export const COURSE: CourseInfo = {
  title: 'Microsoft AZ-305: Azure Solutions Architect Expert',
  subtitle: 'Learn to design on Azure and defend the choice: identity, governance, monitoring, data stores, backup and high availability, compute, app architecture, migration and networks. No Azure account needed.',
  intro: [
    'AZ-305 (Designing Microsoft Azure Infrastructure Solutions) is the design exam. AZ-104 asks how to set something up. AZ-305 gives you a company, its limits and its budget, and asks what you would recommend. Pass it and hold AZ-104, and you earn Microsoft Certified: Azure Solutions Architect Expert.',
    'This course follows the official skills outline topic by topic. Every lesson starts with a 30-second answer, then lets you test the design in an Azure portal walkthrough, a 3D scene and a practice lab with a simulated Cloud Shell. After that you get the trade-offs, a business scenario and a quiz.',
  ],
  audience: [
    { icon: '🏗️', title: 'Azure administrators', text: 'You hold AZ-104 and want to move from running Azure to deciding how it should be built.' },
    { icon: '💻', title: 'Senior developers', text: 'You build on Azure and keep getting asked which database, queue or compute service to use.' },
    { icon: '🧭', title: 'New architects', text: 'You sit in design reviews and need reasons you can defend, not just product names.' },
    { icon: '🏢', title: 'On-premises engineers', text: 'You know servers, networks and backup well and are planning a move to Azure.' },
  ],
  outcomes: [
    'Choose a logging, log routing and monitoring design with Azure Monitor and Log Analytics',
    'Design sign-in and access for staff, partners, customers, apps and on-premises systems',
    'Lay out management groups, subscriptions, resource groups, tags, Azure Policy and identity governance',
    'Pick between Azure SQL Database, Managed Instance, SQL on VMs, Cosmos DB, Blob and Files, then the right tier',
    'Plan data integration and analysis for batch and streaming data',
    'Turn RTO and RPO into a backup, disaster recovery and high availability design',
    'Match a workload to VMs, containers, serverless or batch compute',
    'Design messaging, events, APIs, caching, configuration and automated deployment',
    'Assess and migrate servers, databases and files with the Cloud Adoption Framework and Azure Migrate',
    'Design internet and on-premises connectivity, network security, and load balancing',
  ],
  requirements: [
    'Azure administration at AZ-104 level. Microsoft needs that certification too before it awards the Expert one, and our AZ-104 course is free',
    'Working knowledge of networking, virtualization, identity, backup and databases',
    'Some exposure to development and DevOps helps with the application architecture topics',
    'No Azure subscription or credit card: every lab runs in a simulator in your browser',
  ],
  roadmap: [
    { title: 'Week 1: Identity, governance and monitoring', text: 'Log Analytics, log routing, Azure Monitor, authentication, partner and customer identities, RBAC, Key Vault, management groups, tags, Azure Policy and identity governance.' },
    { title: 'Week 2: Data storage', text: 'Relational stores and tiers, scaling and protection, Cosmos DB, Blob and Files, redundancy, data integration and analysis.' },
    { title: 'Week 3: Business continuity and compute', text: 'RTO and RPO, Site Recovery, backup for compute, databases and files, high availability, then VMs, containers, serverless and batch.' },
    { title: 'Week 4: Apps, migration and networks', text: 'Messaging, events, APIs, caching, configuration and deployment, Azure Migrate and the Cloud Adoption Framework, connectivity, network security and load balancing.' },
    { title: 'Exam week: Mock exams and revision', text: 'Take full mock exams until you score 80% or more twice, read the cheat sheet and the exam day guide, then book.' },
  ],
  faq: [
    { q: 'Do I need AZ-104 before AZ-305?', a: 'You can sit the exams in either order. But Microsoft awards the Azure Solutions Architect Expert certification only when you have passed AZ-305 and hold an active Azure Administrator Associate certification, which comes from AZ-104.' },
    { q: 'Is this AZ-305 course free?', a: 'Yes. Every lesson, simulation, lab, quiz, mock exam and the practice certificate is free. Signing in is optional and only syncs your progress.' },
    { q: 'How is AZ-305 different from AZ-104?', a: 'AZ-104 tests how to configure and run Azure. AZ-305 tests which design to recommend when requirements such as cost, recovery time and compliance pull in different directions.' },
    { q: 'Do I need an Azure account?', a: 'No. The portal walkthroughs, 3D scenes and Cloud Shell are simulations in your browser, so there is no bill and no sign-up.' },
    { q: 'Are these real AZ-305 exam questions?', a: 'No. Every question here is original and written to practise the skills in the official outline. We never publish real, recalled or leaked exam questions.' },
    { q: 'Is the practice certificate a Microsoft certification?', a: 'No. It is an MSDEVBUILD practice certificate that shows you passed our mock exam. To become Microsoft certified you sit AZ-305 with Microsoft.' },
  ],
  hubs: {
    compare: 'AZ-305 comparisons: SQL Database vs Managed Instance, Container Apps vs AKS, Service Bus vs Event Grid, VPN vs ExpressRoute and more.',
    games: 'Learn AZ-305 the fun way: sort design choices, Who Am I riddles and a daily challenge, with XP.',
    servicesTitle: 'Azure Services Reference for Solutions Architects',
    services: 'Every AZ-305 service in 60 seconds, with when to pick it and when not to: Azure SQL, Cosmos DB, Site Recovery, Container Apps, API Management, Front Door and more.',
    sandboxTitle: 'AZ-305 Sandbox: Free Azure Simulator | MSDEVBUILD',
    whoAmI: 'Who Am I? Guess the Azure Architect Service Game | MSDEVBUILD',
  },
  labs: {
    title: 'AZ-305 Practice Labs: Free Azure Design Labs | MSDEVBUILD',
    description: 'Free AZ-305 hands-on labs: governance, SQL tiers, storage redundancy, disaster recovery, containers, messaging, migration and networks. No account.',
    h1: 'AZ-305 Practice Labs',
    intro: 'A safe, simulated Azure portal and Cloud Shell in your browser. Build the design you would recommend, break it on purpose and see which requirement it fails.',
    shell: [
      ['az account management-group create -n mg-landing-zones', '"displayName": "mg-landing-zones"'],
      ['az network vnet-gateway list -g rg-hub -o table', 'vgw-hub  Vpn  VpnGw2AZ'],
    ],
  },
};
