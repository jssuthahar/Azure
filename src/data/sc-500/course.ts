/**
 * SC-500 course details copy: the "understand before you start" page at /sc-500/.
 * Exam facts come from syllabus.ts; this file holds the course's own promise.
 */
import type { CourseInfo } from '../types';

export const COURSE: CourseInfo = {
  title: 'Microsoft SC-500: Cloud and AI Security Engineer Associate',
  subtitle: 'Secure Azure and the AI running on it: Entra ID, Key Vault, Azure Policy, storage, SQL and network security, VMs and containers, AI agents, Defender for Cloud and Microsoft Sentinel. No Azure account needed.',
  intro: [
    'SC-500 replaced AZ-500 in 2026 and earns the Microsoft Certified: Cloud and AI Security Engineer Associate certification. It is the security engineer\'s exam: who can get in, where the secrets live, which traffic is allowed, how servers and containers are hardened, how AI agents are kept in check, and how you see and respond to risk.',
    'This course follows the official skills outline topic by topic. Every lesson starts with a 30-second answer, then lets you try the idea in an Azure portal walkthrough, a 3D scene and a practice lab in a simulated Azure and Cloud Shell. You break things on purpose, safely, and a quiz closes each lesson.',
  ],
  audience: [
    { icon: '🛡️', title: 'Security engineers', text: 'You protect Azure today and want the certification that matches the job, AI workloads included.' },
    { icon: '🔁', title: 'AZ-500 learners', text: 'You were preparing for AZ-500 before it retired and want the new path with the same depth.' },
    { icon: '🛠️', title: 'Azure administrators', text: 'You hold AZ-104 or run Azure every day and want to move into security.' },
    { icon: '🤖', title: 'AI and platform teams', text: 'You ship Foundry agents or Copilot Studio bots and need to know how they get secured.' },
  ],
  outcomes: [
    'Give admin rights just in time with PIM and enforce sign-in rules with Conditional Access',
    'Roll out MFA and passwordless sign-in, and control app registrations, enterprise apps and OAuth consent',
    'Deploy Key Vault with RBAC and a firewall, and manage keys, secrets and certificates',
    'Enforce security with Azure Policy, Defender for Cloud standards, RBAC, custom roles, locks and Backup security features',
    'Lock down storage accounts and Azure SQL, and turn on Defender for Storage and Defender for Databases',
    'Control traffic with NSGs, ASGs, Virtual Network Manager, Azure Firewall, private endpoints and Private Link',
    'Secure AI: DSPM for AI, Copilot Studio protection, Entra Agent ID, AI Gateway, Defender for AI and Foundry guardrails',
    'Harden VMs with Trusted Launch, encryption, Bastion and JIT, and protect servers with Defender for Servers and Azure Arc',
    'Secure containers, App Service, Functions, Logic Apps, WAF and API Management',
    'Run Defender CSPM, connect AWS and GCP, and collect, retain and automate events in Microsoft Sentinel and Security Copilot',
  ],
  requirements: [
    'Hands-on Azure administration: VNets, VMs, storage and resource groups. Our AZ-104 course covers them free',
    'Good knowledge of Microsoft Entra ID: users, groups, roles and sign-in',
    'Some Microsoft 365 admin center experience helps for the AI and Purview topics',
    'No Azure subscription or credit card: every lab runs in a simulator in your browser',
  ],
  roadmap: [
    { title: 'Week 1: Identity and governance', text: 'PIM, Conditional Access, MFA and passwordless, app consent, managed identities, Key Vault, Azure Policy, Defender for Cloud standards, RBAC, locks and Backup security.' },
    { title: 'Week 2: Data and network', text: 'Storage and SQL security, Defender for Storage and Databases, NSGs and ASGs, Virtual Network Manager, VPN and Virtual WAN, Entra Private Access, Private Link, Azure Firewall and Network Watcher.' },
    { title: 'Week 3: Compute and AI', text: 'DSPM for AI, Copilot Studio protection, Entra Agent ID, AI Gateway, Defender for AI, Foundry guardrails, VM hardening, Defender for Servers, containers, App Service, WAF and API Management.' },
    { title: 'Week 4: Posture and security operations', text: 'Defender CSPM, workload protection plans, AWS and GCP, vulnerability management, EASM, Microsoft Sentinel collection, retention and automation, Purview Audit and Security Copilot.' },
    { title: 'Exam week: Mock exams and revision', text: 'Take full mock exams until you score 80% or more twice, read the cheat sheet and the exam day guide, then book.' },
  ],
  faq: [
    { q: 'What happened to AZ-500?', a: 'Microsoft retired AZ-500 on 31 August 2026. SC-500 replaces it with the Cloud and AI Security Engineer Associate certification, which keeps the Azure security core and adds AI workload security, Entra Agent ID and Security Copilot.' },
    { q: 'Is this SC-500 course free?', a: 'Yes. Every lesson, simulation, lab, quiz, mock exam and the practice certificate is free. Signing in is optional and only syncs your progress.' },
    { q: 'Do I need AZ-104 first?', a: 'No, there is no prerequisite. But SC-500 expects you to administer Azure comfortably, so if VNets, VMs and RBAC are new to you, start with our free AZ-104 course.' },
    { q: 'Do I need an Azure account?', a: 'No. The portal walkthroughs, 3D scenes and Cloud Shell are simulations in your browser, so there is no bill and no sign-up.' },
    { q: 'Are these real SC-500 exam questions?', a: 'No. Every question here is original and written to practise the skills in the official outline. We never publish real, recalled or leaked exam questions.' },
    { q: 'Is the practice certificate a Microsoft certification?', a: 'No. It is an MSDEVBUILD practice certificate that shows you passed our mock exam. To become Microsoft certified you sit SC-500 with Microsoft.' },
  ],
  hubs: {
    compare: 'SC-500 comparisons: NSG vs Azure Firewall, private endpoint vs service endpoint, PIM vs standing access, Key Vault RBAC vs access policies and more.',
    games: 'Learn SC-500 the fun way: sort security services, Who Am I riddles and a daily challenge, with XP.',
    servicesTitle: 'Azure and Microsoft Security Services Reference',
    services: 'Every SC-500 service in 60 seconds: Entra ID, PIM, Key Vault, Azure Policy, Defender for Cloud, Azure Firewall, Private Link, Sentinel, Security Copilot and more.',
    sandboxTitle: 'SC-500 Sandbox: Free Azure Security Simulator | MSDEVBUILD',
    whoAmI: 'Who Am I? Guess the Azure Security Service Game | MSDEVBUILD',
  },
  labs: {
    title: 'SC-500 Practice Labs: Free Azure Security Simulator | MSDEVBUILD',
    description: 'Free SC-500 hands-on labs: PIM, Conditional Access, Key Vault, Azure Policy, NSGs, Azure Firewall, private endpoints, JIT and Sentinel. No account.',
    h1: 'SC-500 Practice Labs',
    intro: 'A safe, simulated Azure portal and Cloud Shell in your browser. Activate a role in PIM, lock down Key Vault, deny public storage with Azure Policy, filter traffic with NSGs and Azure Firewall, and close a VM\'s ports with just-in-time access.',
    shell: [
      ['az keyvault update -n kv-sec-prod --public-network-access Disabled', '"publicNetworkAccess": "Disabled"'],
      ['az network watcher show-next-hop --vm web01 -g rg-sec --source-ip 10.0.1.4 --dest-ip 8.8.8.8', '"nextHopType": "VirtualAppliance"  "nextHopIpAddress": "10.0.0.4"'],
    ],
  },
};
