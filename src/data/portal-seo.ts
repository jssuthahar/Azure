/**
 * Answers to what people search for about practising Azure (Google suggestions, 1 Jan 2027): "practice azure for free",
 * "azure sandbox for learning", "azure free account without credit card", "az-104 labs free", "azure portal simulator",
 * "microsoft learn sandboxes are no longer available". Used by /portal/, the home FAQ and llms-full.txt.
 * Facts about Microsoft's offers come from SOURCES. Re-read them before you change PORTAL_VERIFIED.
 */
export const PORTAL_VERIFIED = '1 January 2027';
export const SOURCES = [
  { t: 'Microsoft Learn training FAQ', u: 'https://learn.microsoft.com/en-us/training/support/faq' },
  { t: 'Azure free account', u: 'https://azure.microsoft.com/en-us/pricing/purchase-options/azure-account' },
  { t: 'Azure for Students', u: 'https://azure.microsoft.com/en-us/free/students' },
  { t: 'Key Vault roles', u: 'https://learn.microsoft.com/en-us/azure/key-vault/general/rbac-guide' },
  { t: 'App Service plans', u: 'https://learn.microsoft.com/en-us/azure/app-service/app-service-plan-manage' },
  { t: 'VM states and billing', u: 'https://learn.microsoft.com/en-us/azure/virtual-machines/states-billing' },
  { t: 'Resource locks', u: 'https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/lock-resources' },
];
export const PORTAL_ANSWER = 'You can practice Azure for free, with no credit card, in a simulated Azure portal that runs in your browser. Create virtual machines, web apps, storage accounts, key vaults and load balancers, type Azure CLI commands, and do labs that check your work. Nothing is created in Azure, so there is no bill.';
/** Ways to practise: name, card needed, cost, best for. */
export const WAYS: [string, string, string, string][] = [
  ['MSDEVBUILD practice portal (simulator)', 'No card, no account', 'Free, with no time limit', 'First steps, exam labs, and breaking things safely'],
  ['Azure free account', 'Credit or debit card, not prepaid', '$200 credit for 30 days, then free monthly amounts of some services', 'Building in real Azure'],
  ['Azure for Students', 'No card, but you must be an eligible student', 'Free while you stay eligible; renew every year', 'Full-time university students'],
  ['Microsoft Learn sandbox', 'Not applicable', 'No longer available', 'Learn exercises now need your own subscription'],
];
export const STEPS: [string, string][] = [
  ['Start with a guided lab', 'Each step says what to do and checks the result. "Show me" points to the right button.'],
  ['Do it again in Cloud Shell', 'Type the Azure CLI command for the same job. Both ways change the same resources.'],
  ['Fix something broken', 'Break-fix labs start with a fault, such as a website its own firewall rules block.'],
  ['Take a timed exam lab', 'No hints and a clock. You get a score at the end.'],
];
/** "Take it to real Azure": for searches such as "generate bicep file from azure portal" and "bicep template for vm and storage account". */
export const REAL_VERIFIED = '2 January 2027';
export const REAL_SOURCES = [
  { t: 'Preview changes with what-if', u: 'https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/deploy-what-if' },
  { t: 'Deploy Bicep files with the Azure CLI', u: 'https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/deploy-cli' },
  { t: 'Create and manage budgets', u: 'https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/tutorial-acm-create-budgets' },
];
export const REAL_ANSWER = 'Build a design in the practice portal, then download it as Bicep files for your own Azure subscription. It works for a resource group, storage account, virtual network, network security group and Linux virtual machine. This site never connects to Azure: you run the files yourself.';
export const REAL_STEPS: [string, string][] = [
  ['Build it here first', 'Create the resources in the practice portal, by form or by Azure CLI command. It costs nothing.'],
  ['Choose Take it to real Azure', 'See what goes with you, what is left out, and what could cost money or open a port.'],
  ['Download the ZIP', 'You get Bicep files, a deploy script, a clean-up script and a README. There are no passwords or private keys in it.'],
  ['Preview, deploy, clean up', 'The deploy script shows a what-if preview before it creates anything. Run the clean-up script when you finish.'],
];
export const PORTAL_FAQ = [
  { q: 'How can I practice Azure for free?', a: 'Use a simulator first, then real Azure. The MSDEVBUILD practice portal is free, needs no account and runs in your browser. When you want real resources, the Azure free account gives $200 credit for 30 days but asks for a credit or debit card.' },
  { q: 'Can I use Azure without a credit card?', a: 'For real Azure, mostly no: the free account needs a credit card or a non-prepaid debit card to check who you are. Azure for Students needs no card if you are eligible. A simulator such as this practice portal needs neither a card nor an account.' },
  { q: 'Is the Microsoft Learn sandbox still available?', a: 'No. Microsoft’s training FAQ says sandboxes are no longer available, and that you need an Azure subscription to complete the exercises in its training modules.' },
  { q: 'What is an Azure portal simulator?', a: 'It is a practice copy of how a cloud portal works. You fill in forms, get errors and see costs as you would in Azure, but everything stays in your browser. This one is made by MSDEVBUILD and is not affiliated with Microsoft.' },
  { q: 'Are there free labs for AZ-900 and AZ-104?', a: 'Yes. The practice portal has free labs for storage accounts, virtual machines, network security groups, App Service, Key Vault and Load Balancer, in four kinds: guided, challenge, break-fix and exam. Each lab names the exams it helps with, and each course here has more labs of its own.' },
  { q: 'Can I practice Azure CLI commands online?', a: 'Yes. The practice portal has its own Cloud Shell that accepts common az commands for the resources it supports. If a command is not supported, it says so and never pretends it worked.' },
  { q: 'Why am I still charged for a stopped Azure VM?', a: 'A VM that is only shut down stays allocated, so its compute is still billed. Stop it from the portal, or run az vm deallocate, and compute charges end. Disks and some networking still cost money.' },
  { q: 'Why do I get Forbidden on a Key Vault secret when I am the Owner?', a: 'Owner lets you manage the vault, not read what is inside it. When the vault uses Azure role-based access control, give yourself Key Vault Secrets Officer to add secrets, or Key Vault Secrets User to only read them. A new role can take a few minutes to work.' },
  { q: 'Do I still pay for a stopped App Service app?', a: 'Yes. You pay for the App Service plan, not for the app, so a stopped app saves nothing. Delete the plan, or move it to the Free tier, to end the charge.' },
  { q: 'What does the ScopeLocked error mean?', a: 'A lock on the resource, its resource group or its subscription blocks the change. A Delete lock stops deletes. A Read-only lock stops deletes and updates. Remove the lock, then try again.' },
  { q: 'Do I need to sign in to use the practice portal?', a: 'No. Every resource and lab works without an account. After five minutes the portal asks once a day if you want to sign in with Google, and you can choose Not now. Signing in is free and keeps your XP and finished labs on all your devices.' },
  { q: 'Can I generate a Bicep file without writing code?', a: 'Yes. Create the resources with the forms in the practice portal, then choose Take it to real Azure. You can read the Bicep on screen or download it as a ZIP. It covers a resource group, storage account, virtual network, network security group and Linux VM.' },
  { q: 'Does deploying the Bicep files cost money?', a: 'It can. The practice portal is free, but real Azure resources are billed to your subscription, and prices shown in the portal are only samples. Check the Azure pricing calculator first, and delete the resource group when you finish.' },
  { q: 'Does an Azure budget alert stop spending?', a: 'No. Microsoft says resources aren’t affected and consumption isn’t stopped when a budget threshold is passed. You get a notification. To end the charges, delete the resources you no longer need.' },
  { q: 'Is a simulator enough to pass an Azure exam?', a: 'Not by itself. It builds the habit of where things are and why they fail. Add the lessons, practice questions and some time in real Azure before an associate exam such as AZ-104.' },
];
