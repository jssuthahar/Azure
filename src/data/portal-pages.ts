/**
 * Copy for the practice portal's search pages: one per service (/portal/<slug>/) and one per error
 * (/portal/errors/<code>/). Names, options, prices and labs come from src/data/portal/*.json, so they never
 * disagree with the simulator. Every command here is run by scripts/qa/portal-unit.ts: an error page's `cause`
 * must end in its error, and its `cure` must make the last command work.
 * One intent per page: practise or fix. "What is X" belongs to the lessons, so link to them.
 * `updated` feeds the sitemap (astro.config.mjs), so keep it on the line after `path`. Change it only when the page changes.
 */
export interface Faq { q: string; a: string }
export interface Source { t: string; u: string }
export interface ServicePage {
  path: string;
  updated: string;
  /** File name in src/data/portal/resources. */
  resource: string;
  title: string; description: string; h1: string; answer: string;
  /** Rows of the key facts table. The name rule is added from the JSON. */
  facts: [string, string][];
  steps: string[];
  cli: string[];
  faqs: Faq[];
  errors: string[];
}
export interface ErrorPage {
  path: string;
  updated: string;
  /** `short`: the meaning in a few words, for lists. */
  code: string; short: string; resource: string;
  title: string; description: string; answer: string;
  message: string;
  causes: string[];
  fix: string[];
  /** Commands run in the practice Cloud Shell. The last one of `cause` fails with this error. */
  cause: string[]; cure: string[];
  faqs: Faq[];
  labs: string[];
  sources: Source[];
}
export const PAGES_CHECKED = '1 January 2027';
const LEARN = 'https://learn.microsoft.com';
const SUB = '/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups';

export const SERVICE_PAGES: ServicePage[] = [
  {
    path: '/portal/storage-account/',
    updated: '2027-01-01',
    resource: 'storage-account',
    title: 'Practice Azure Storage Accounts Free: Create and Fix',
    description: 'Create an Azure storage account, upload a blob and fix a broken image link in a free practice portal. Portal steps, Azure CLI commands and labs.',
    h1: 'Practice with an Azure storage account',
    answer: 'To practice with an Azure storage account, create one in the free practice portal: pick a resource group, a unique name of 3 to 24 lowercase letters and numbers, and a redundancy option. Then add a container, upload a blob and open its address. It all runs in your browser, so nothing is billed.',
    facts: [['Name must be unique in', 'All of Azure, because the name becomes a web address'], ['Main choices', 'Redundancy (LRS, ZRS, GRS and others), default access tier, anonymous access, public network access'], ['What you pay for', 'Data stored, operations and data transfer. Redundancy and tier change the price'], ['Safe default', 'Anonymous access to containers is off']],
    steps: ['Open the practice portal and choose Storage account, then Create.', 'Pick a resource group, or make a new one, and type a name such as stweb0142.', 'Leave redundancy on LRS for a test. Choose ZRS if the data must survive the loss of one zone.', 'Select Review + create, then Create.', 'Open the account, add a container under Containers and upload a file.'],
    cli: ['az group create -n rg-web -l centralindia', 'az storage account create -n stweb0142 -g rg-web --sku Standard_LRS', 'az storage container create --account-name stweb0142 -n images', 'az storage blob upload --account-name stweb0142 -c images -n logo.png -f logo.png'],
    faqs: [
      { q: 'Why is my storage account name not accepted?', a: 'It breaks the naming rule or someone already has it. Use 3 to 24 lowercase letters and numbers, with no hyphens or capitals. If the name is taken, add a few numbers.' },
      { q: 'Why does my blob URL say the resource was not found?', a: 'The container is private, the container is missing, or the name is wrong. Azure gives the same answer for a private container and a missing one, so that strangers learn nothing. Check the access level first.' },
      { q: 'Does a delete lock protect the files in a storage account?', a: 'No. A lock protects the account itself. Someone with data access can still delete a blob. Use soft delete or versioning to get files back.' },
    ],
    errors: ['StorageAccountAlreadyTaken', 'AccountNameInvalid', 'PublicAccessNotPermitted', 'ScopeLocked'],
  },
  {
    path: '/portal/virtual-machine/',
    updated: '2027-01-01',
    resource: 'virtual-machine',
    title: 'Practice Azure Virtual Machines Free: Create and Stop',
    description: 'Create an Azure virtual machine, open a port, resize it and stop its compute bill in a free practice portal. Steps, Azure CLI commands and labs.',
    h1: 'Practice with an Azure virtual machine',
    answer: 'To practice with an Azure virtual machine, create one in the free practice portal: choose an image, a size and a network, then open the port you need. Stop it and watch the sample cost. A VM must be deallocated, not only shut down, before its compute charge ends. No real VM is started.',
    facts: [['Name must be unique in', 'Its resource group'], ['Main choices', 'Image, size, OS disk type, network, public IP address, what is deleted with the VM'], ['What you pay for', 'Compute while the VM is allocated, plus disks and public IP addresses'], ['Created with it', 'A network interface, an OS disk and, if you ask, a network, an address and a security group']],
    steps: ['Open the practice portal and choose Virtual machine, then Create.', 'Pick a resource group, a name such as vm-web, an image and a small size.', 'On Networking, keep the new virtual network and public IP address.', 'Select Review + create, then Create, and look at everything that came with the VM.', 'Choose Stop when you finish. The status must say Stopped (deallocated).'],
    cli: ['az group create -n rg-web -l centralindia', 'az vm create -n vm-web -g rg-web --image Ubuntu2404 --size Standard_B2ls_v2 --generate-ssh-keys', 'az network nsg rule create -g rg-web --nsg-name vm-webNSG -n allow-http --priority 310 --destination-port-ranges 80', 'az vm deallocate -n vm-web -g rg-web'],
    faqs: [
      { q: 'Do I still pay for a stopped Azure VM?', a: 'You do if it only says Stopped. Shutting down inside the VM keeps the hardware reserved, so compute is still billed. Stop it from the portal or run az vm deallocate. Disks are billed either way.' },
      { q: 'What is left behind when I delete a VM?', a: 'It depends on the delete option of each part. The disk, network interface and public IP address can stay, and an unused disk still costs money. Look through the resource group after you delete a VM.' },
      { q: 'Why can I not open the website on my VM?', a: 'Check three things in order: the VM is running, a network security group rule allows the port, and a web server is listening on it. A new VM has no open web port unless you asked for one.' },
    ],
    errors: ['InUseSubnetCannotBeDeleted', 'ResourceGroupNotFound', 'ScopeLocked'],
  },
  {
    path: '/portal/network-security-group/',
    updated: '2027-01-01',
    resource: 'network-security-group',
    title: 'Practice Azure NSG Rules Free: Priority, Allow, Deny',
    description: 'Write Azure network security group rules and test which one wins in a free practice portal. Priority order, Azure CLI commands, labs and common faults.',
    h1: 'Practice with network security group rules',
    answer: 'To practice network security group rules, create a group in the free practice portal, add an allow rule for port 443, attach the group to a subnet and test a connection. Azure reads rules from the lowest priority number up and stops at the first match, so order decides the result.',
    facts: [['Name must be unique in', 'Its resource group'], ['Main choices', 'Direction, priority (100 to 4096), source, destination port, protocol, allow or deny'], ['What you pay for', 'Nothing. Network security groups are free'], ['Attach it to', 'A subnet, a network interface, or both']],
    steps: ['Open the practice portal and choose Network security group, then Create.', 'Open the group and add an inbound rule: port 443, TCP, Allow, priority 100.', 'Open your virtual network, choose the subnet and set its network security group.', 'Use the connection test on the group to try port 443, then port 22.', 'Read which rule decided each answer.'],
    cli: ['az group create -n rg-site -l centralindia', 'az network vnet create -n vnet-site -g rg-site --subnet-name web', 'az network nsg create -n nsg-web -g rg-site', 'az network nsg rule create -g rg-site --nsg-name nsg-web -n allow-https --priority 100 --destination-port-ranges 443 --protocol Tcp', 'az network vnet subnet update -g rg-site --vnet-name vnet-site -n web --network-security-group nsg-web'],
    faqs: [
      { q: 'Which NSG rule wins when two rules match?', a: 'The one with the lower priority number. Azure stops at the first match and never reads the rest, even if a later rule is more exact.' },
      { q: 'What happens with NSGs on both the subnet and the network interface?', a: 'Traffic has to pass both. Inbound traffic meets the subnet’s group first, then the one on the network interface. If either denies it, it is blocked.' },
      { q: 'What does an NSG block before I add any rules?', a: 'Inbound traffic from the internet is blocked. Traffic inside the virtual network, traffic from the Azure load balancer and outbound traffic to the internet are allowed by the default rules.' },
    ],
    errors: ['InUseNetworkSecurityGroupCannotBeDeleted', 'InUseSubnetCannotBeDeleted'],
  },
  {
    path: '/portal/key-vault/',
    updated: '2027-01-01',
    resource: 'key-vault',
    title: 'Practice Azure Key Vault Free: Secrets, Roles, Access',
    description: 'Create an Azure key vault, store a secret and fix an access denied error in a free practice portal. Roles explained, Azure CLI commands and labs.',
    h1: 'Practice with Azure Key Vault',
    answer: 'To practice with Azure Key Vault, create a vault in the free practice portal, try to add a secret, and see it refused. Owner manages the vault but cannot open what is inside. Give yourself Key Vault Secrets Officer and try again. Use made-up values only, never a real password.',
    facts: [['Name must be unique in', 'All of Azure, because the name becomes a web address'], ['Main choices', 'Pricing tier, days to keep deleted vaults, purge protection'], ['What you pay for', 'Operations on secrets. Protected keys and certificates cost extra'], ['Roles to know', 'Key Vault Secrets Officer adds and changes secrets. Key Vault Secrets User only reads them']],
    steps: ['Open the practice portal and choose Key vault, then Create.', 'Pick a resource group and a name such as kv-shop-0142.', 'Open Secrets and try to add one. You get Forbidden, and that is correct.', 'Under Access control (IAM), give yourself Key Vault Secrets Officer.', 'Go back to Secrets and add a made-up value.'],
    cli: ['az group create -n rg-secrets -l centralindia', 'az keyvault create -n kv-shop-0142 -g rg-secrets', `az role assignment create --assignee you@practice.example --role "Key Vault Secrets Officer" --scope ${SUB}/rg-secrets/providers/Microsoft.KeyVault/vaults/kv-shop-0142`, 'az keyvault secret set --vault-name kv-shop-0142 -n db-password --value Practice-Only-Blue-42'],
    faqs: [
      { q: 'Why can the owner of a key vault not read its secrets?', a: 'Managing the vault and reading its contents are separate permissions when the vault uses Azure role-based access control. Owner covers the first. A Key Vault role, such as Key Vault Secrets User, covers the second.' },
      { q: 'How does an app read a secret without storing a password?', a: 'Turn on the app’s managed identity, give that identity Key Vault Secrets User on the vault, and point the app setting at the secret with a Key Vault reference.' },
      { q: 'Can I get a deleted key vault back?', a: 'Yes, while it is soft-deleted. Soft delete is always on and keeps the vault for 7 to 90 days. With purge protection on, nobody can erase it early.' },
    ],
    errors: ['ForbiddenByRbac', 'ScopeLocked'],
  },
  {
    path: '/portal/app-service/',
    updated: '2027-01-01',
    resource: 'web-app',
    title: 'Practice Azure App Service Free: Web Apps and Slots',
    description: 'Create an Azure web app, deploy a sample site, swap slots and fix a missing setting in a free practice portal. Steps, Azure CLI commands and labs.',
    h1: 'Practice with Azure App Service',
    answer: 'To practice with Azure App Service, create a web app in the free practice portal, choose a plan and a runtime, then deploy the sample package and open the address. The plan is what you pay for, not the app. Move to Standard or higher to practice deployment slots.',
    facts: [['Name must be unique in', 'All of Azure, because the name becomes a web address'], ['Main choices', 'App Service plan, runtime, HTTPS only, managed identity'], ['What you pay for', 'The App Service plan, even while its apps are stopped'], ['Slots need', 'Standard tier or higher. Basic and Free have none']],
    steps: ['Open the practice portal and choose Web app, then Create.', 'Pick a resource group and a name, then let it make a new Basic plan.', 'Choose a runtime, then select Review + create and Create.', 'Deploy the sample package and open the site.', 'Add an app setting under Environment variables. The app restarts to read it.'],
    cli: ['az group create -n rg-hello -l centralindia', 'az appservice plan create -n plan-hello -g rg-hello --sku B1 --is-linux', 'az webapp create -n app-hello-0142 -g rg-hello --plan plan-hello --runtime NODE:24-lts', 'az webapp deploy -n app-hello-0142 -g rg-hello --src-path hello-v1.zip --type zip'],
    faqs: [
      { q: 'Do I still pay when my App Service app is stopped?', a: 'Yes. The charge belongs to the plan. Delete the plan or move it to the Free tier to end it. Several apps can share one plan.' },
      { q: 'Why does my web app show error 500 after I deploy it?', a: 'The code started and then failed, often because an app setting is missing or misspelled. Compare the setting names with the names your code reads, letter by letter.' },
      { q: 'What is a deployment slot for?', a: 'It is a second copy of the app with its own address. Deploy the new version there, test it, then swap. If something goes wrong, swap again to go back.' },
    ],
    errors: ['ForbiddenByRbac', 'ResourceGroupNotFound'],
  },
  {
    path: '/portal/load-balancer/',
    updated: '2027-01-01',
    resource: 'load-balancer',
    title: 'Practice Azure Load Balancer Free: Probes and Rules',
    description: 'Build an Azure load balancer with a pool, health probe and rule, then fix a failing probe in a free practice portal. Steps, CLI commands and labs.',
    h1: 'Practice with Azure Load Balancer',
    answer: 'To practice with Azure Load Balancer, build its four parts in the free practice portal: a frontend address, a backend pool, a health probe and a rule that joins them. Then stop one server and see who still gets an answer. Guided labs give you two running web servers to start with.',
    facts: [['Name must be unique in', 'Its resource group'], ['Main choices', 'Frontend address, backend pool, probe port and path, rule ports'], ['What you pay for', 'The rules and the data processed. The VMs and the public IP address are billed separately'], ['SKU', 'Standard. Basic was retired on 30 September 2025']],
    steps: ['Open the practice portal and choose Load balancer, then Create.', 'Keep the new public IP address and name the backend pool.', 'Add your servers to the pool.', 'Add a health probe on the port your servers listen on.', 'Add a rule that joins the frontend, pool and probe, then open the address.'],
    cli: ['az group create -n rg-shop -l centralindia', 'az network lb create -n lb-shop -g rg-shop --sku Standard --public-ip-address ip-shop --frontend-ip-name frontend --backend-pool-name pool-web', 'az network lb probe create -g rg-shop --lb-name lb-shop -n probe-web --protocol Http --port 80 --path /', 'az network lb rule create -g rg-shop --lb-name lb-shop -n rule-web --protocol Tcp --frontend-port 80 --backend-port 80 --backend-pool-name pool-web --probe-name probe-web'],
    faqs: [
      { q: 'Why does my load balancer not answer when the servers are running?', a: 'The health probe is probably failing. Check that its port and path are ones your servers answer, and that the network security group lets the AzureLoadBalancer tag in. A server that fails the probe gets no new visitors.' },
      { q: 'What happens without a health probe?', a: 'The load balancer can keep sending visitors to a server that is down, so some of them get no answer. Add a probe to the rule to stop that.' },
      { q: 'Does a load balancer need its servers to have public addresses?', a: 'No. The load balancer has the public address. The servers need only private addresses in the same virtual network.' },
    ],
    errors: ['InUseSubnetCannotBeDeleted', 'InUseNetworkSecurityGroupCannotBeDeleted'],
  },
];

export const ERROR_PAGES: ErrorPage[] = [
  {
    path: '/portal/errors/scopelocked/',
    updated: '2027-01-01',
    code: 'ScopeLocked', short: 'A lock blocks your change.', resource: 'resource-group',
    title: 'ScopeLocked Error in Azure: Cause and Fix',
    description: 'ScopeLocked means a lock blocks your change. See how to find the lock on a resource, group or subscription, remove it safely and practice the fix free.',
    answer: 'ScopeLocked means a management lock blocks the change you asked for. The lock can sit on the resource, its resource group or its subscription. A Delete lock stops deletes. A Read-only lock stops deletes and updates. Find where the lock is set, remove it there, then try again.',
    message: 'The scope \'…\' cannot perform delete operation because following scope(s) are locked: \'…\'. Please remove the lock and try again.',
    causes: ['There is a lock on the resource itself.', 'The resource group or the subscription has a lock, and everything inside inherits it.', 'A Read-only lock also stops actions that look like reading, such as listing storage account keys.'],
    fix: ['Read the message. It names the scope that holds the lock.', 'Open that scope, not only the resource, and choose Locks.', 'Ask why the lock is there before you remove it.', 'Delete the lock, make your change, then put the lock back.'],
    cause: ['az group create -n rg-web -l centralindia', 'az storage account create -n stweb0142 -g rg-web', 'az lock create -n keep -t CanNotDelete -g rg-web', 'az storage account delete -n stweb0142 -g rg-web --yes'],
    cure: ['az lock list -g rg-web', 'az lock delete -n keep -g rg-web'],
    faqs: [
      { q: 'I am the Owner. Why does a lock still stop me?', a: 'Locks apply to everyone, whatever their role. Being Owner lets you remove the lock, but not ignore it.' },
      { q: 'Who can remove a lock in Azure?', a: 'Anyone with access to Microsoft.Authorization/locks actions. Owner and User Access Administrator have it. Contributor does not.' },
      { q: 'Does a lock stop people deleting files in a storage account?', a: 'No. Locks cover management actions on the account. Blobs are data, so a person with data access can still delete them.' },
    ],
    labs: ['portal-storage-cheaper-backups'],
    sources: [{ t: 'Lock your Azure resources', u: `${LEARN}/azure/azure-resource-manager/management/lock-resources` }, { t: 'Resource locks block a VM move', u: `${LEARN}/troubleshoot/azure/virtual-machines/windows/move-resources-resource-locks-blocking-move` }],
  },
  {
    path: '/portal/errors/forbiddenbyrbac/',
    updated: '2027-01-01',
    code: 'ForbiddenByRbac', short: 'You have no Key Vault role for that secret.', resource: 'key-vault',
    title: 'ForbiddenByRbac in Azure Key Vault: How to Fix It',
    description: 'ForbiddenByRbac means you have no Key Vault role for that secret, even as Owner. See which role to add, how long it takes and practice the fix free.',
    answer: 'ForbiddenByRbac means Azure knows who you are, but you have no Key Vault role that allows this action. Owner and Contributor manage the vault and cannot open its secrets. Add Key Vault Secrets Officer to change secrets, or Key Vault Secrets User to read them, then wait a few minutes.',
    message: 'Caller is not authorized to perform action on resource. If role assignments, deny assignments or role definitions changed recently, please observe propagation time.',
    causes: ['You have Owner or Contributor, but no Key Vault data role.', 'You have Key Vault Reader, which shows names and settings but not secret values.', 'The role is on another vault, or belongs to another identity.', 'The role was added a moment ago and has not reached the vault yet.'],
    fix: ['Find out who is calling: you, or the app’s managed identity.', 'Open the vault and choose Access control (IAM).', 'Add Key Vault Secrets User to read secrets, or Key Vault Secrets Officer to add and change them.', 'Wait up to five minutes, then try again.'],
    cause: ['az group create -n rg-secrets -l centralindia', 'az keyvault create -n kv-shop-0142 -g rg-secrets', 'az keyvault secret set --vault-name kv-shop-0142 -n db-password --value Practice-Only-Blue-42'],
    cure: [`az role assignment create --assignee you@practice.example --role "Key Vault Secrets Officer" --scope ${SUB}/rg-secrets/providers/Microsoft.KeyVault/vaults/kv-shop-0142`],
    faqs: [
      { q: 'Which role should an app get to read a secret?', a: 'Key Vault Secrets User, given to the app’s managed identity on that one vault. It can read values and change nothing.' },
      { q: 'Is ForbiddenByRbac the same as ForbiddenByFirewall?', a: 'No. ForbiddenByFirewall means the vault’s network rules don’t allow your address. A role won’t fix that. Add your address or network, or use a private endpoint.' },
      { q: 'How long does a new role take to work?', a: 'Microsoft’s Key Vault guide says to wait one to five minutes. A Forbidden answer straight after you add a role usually means it is too early.' },
    ],
    labs: ['portal-vault-store-password', 'portal-vault-access-denied', 'portal-vault-app-reads-secret'],
    sources: [{ t: 'Key Vault roles', u: `${LEARN}/azure/key-vault/general/rbac-guide` }, { t: 'Role conditions for secrets, with the error', u: `${LEARN}/azure/key-vault/general/howto-abac-conditions-powershell` }, { t: 'Key Vault error codes', u: `${LEARN}/azure/key-vault/general/common-error-codes` }],
  },
  {
    path: '/portal/errors/publicaccessnotpermitted/',
    updated: '2027-01-01',
    code: 'PublicAccessNotPermitted', short: 'The storage account blocks anonymous access.', resource: 'storage-account',
    title: 'PublicAccessNotPermitted in Azure Storage: Fix It',
    description: 'PublicAccessNotPermitted means the storage account blocks anonymous access. See the safer options, the two switches to check and practice the fix free.',
    answer: 'PublicAccessNotPermitted means someone asked for a blob without signing in, and the storage account does not allow anonymous access. For private files, sign in with Microsoft Entra ID or share a SAS link. Only if the file is meant for everyone, allow anonymous access on the account, then on the container.',
    message: 'Public access is not permitted on this storage account.',
    causes: ['The account’s setting for anonymous access is off. That is the safe default.', 'You tried to make a container public while the account blocks it.', 'A policy in your company keeps the setting off.'],
    fix: ['Decide whether the file should be public. If not, use Microsoft Entra ID or a SAS link and stop here.', 'If it should, open the storage account and go to Settings, Configuration, and turn on Allow enabling anonymous access on individual containers.', 'Open the container and set its access level to Blob, so files open but nobody can list them.', 'Open the blob’s URL again.'],
    cause: ['az group create -n rg-web -l centralindia', 'az storage account create -n stweb0142 -g rg-web --allow-blob-public-access false', 'az storage container create --account-name stweb0142 -n images', 'az storage container set-permission --account-name stweb0142 -n images --public-access blob'],
    cure: ['az storage account update -n stweb0142 -g rg-web --allow-blob-public-access true'],
    faqs: [
      { q: 'Is it safe to allow anonymous access on a storage account?', a: 'Only for files you would publish on a website. Microsoft recommends leaving it off. Keep public files in an account of their own.' },
      { q: 'Why do both the account and the container have a setting?', a: 'The account’s setting is the main switch. When it is off, no container can be public. When it is on, each container still starts private until you change it.' },
      { q: 'What is the difference between Blob and Container access?', a: 'With Blob, anyone with the URL can open a file. With Container, they can also list every file in it. Blob is the safer choice for a public image.' },
    ],
    labs: ['portal-storage-fix-image-404', 'portal-storage-publish-image'],
    sources: [{ t: 'Troubleshoot PublicAccessNotPermitted', u: `${LEARN}/troubleshoot/azure/azure-storage/blobs/authentication/storage-troubleshoot-publicaccessnotpermitted-error` }, { t: 'Anonymous read access for containers', u: `${LEARN}/azure/storage/blobs/anonymous-read-access-configure` }],
  },
  {
    path: '/portal/errors/storageaccountalreadytaken/',
    updated: '2027-01-01',
    code: 'StorageAccountAlreadyTaken', short: 'Someone already uses that storage name.', resource: 'storage-account',
    title: 'StorageAccountAlreadyTaken: Why and How to Fix It',
    description: 'StorageAccountAlreadyTaken means another Azure customer may already have that name. See how to pick a unique one, check it first and practice the fix free.',
    answer: 'StorageAccountAlreadyTaken means a storage account with that name already exists somewhere in Azure, perhaps in another company’s subscription. Names must be unique across all of Azure because each becomes a web address. Choose another name, for example by adding a few numbers, and create the account again.',
    message: 'The storage account named contoso is already taken.',
    causes: ['Someone else in Azure already uses the name.', 'You have the name in another subscription or resource group.', 'The account was deleted a short while ago, and you are creating it again from a different tenant and subscription.'],
    fix: ['Check the name with az storage account check-name before you build anything on it.', 'Add something of your own, such as a project code and a few numbers.', 'Keep it to 24 lowercase letters and numbers or fewer.', 'In Bicep, build the name with uniqueString(resourceGroup().id) so each environment gets its own.'],
    cause: ['az group create -n rg-web -l centralindia', 'az storage account create -n contoso -g rg-web'],
    cure: [],
    faqs: [
      { q: 'Can I find out who owns a storage account name?', a: 'No. Azure only says whether the name is free. If you think it is yours, search all your subscriptions first.' },
      { q: 'Can I rename a storage account?', a: 'No. Create a new account with the name you want, copy the data across, then delete the old one.' },
      { q: 'Which other Azure names must be unique everywhere?', a: 'Names that become web addresses, such as key vaults and App Service apps. Virtual machines and networks only need a unique name in their resource group.' },
    ],
    labs: ['portal-storage-publish-image', 'portal-storage-cheaper-backups'],
    sources: [{ t: 'Resolve errors for storage account names', u: `${LEARN}/azure/azure-resource-manager/troubleshooting/error-storage-account-name` }, { t: 'Common deployment errors', u: `${LEARN}/azure/azure-resource-manager/troubleshooting/common-deployment-errors` }],
  },
  {
    path: '/portal/errors/accountnameinvalid/',
    updated: '2027-01-01',
    code: 'AccountNameInvalid', short: 'The storage name breaks the naming rule.', resource: 'storage-account',
    title: 'AccountNameInvalid: Azure Storage Name Rules',
    description: 'AccountNameInvalid means a storage account name breaks the rules: 3 to 24 characters, lowercase letters and numbers only. See examples and practice free.',
    answer: 'AccountNameInvalid means the storage account name breaks the naming rule. It must have 3 to 24 characters and use only lowercase letters and numbers. Capitals, hyphens, underscores, dots and spaces are all refused. Change My-Storage to something like mystorage0142 and try again.',
    message: 'My-Storage is not a valid storage account name. Storage account name must be between 3 and 24 characters in length and use numbers and lower-case letters only.',
    causes: ['The name has a capital letter.', 'It contains a hyphen or an underscore, which most other Azure names allow.', 'It has fewer than 3 characters or more than 24.', 'A template joined a long prefix to a generated ending and went past 24.'],
    fix: ['Remove every character that is not a to z or 0 to 9.', 'Count what is left: 3 to 24.', 'In Bicep, keep your prefix to 11 characters, because uniqueString adds 13.', 'Use toLower() if part of the name comes from a parameter.'],
    cause: ['az group create -n rg-web -l centralindia', 'az storage account create -n My-Storage -g rg-web'],
    cure: [],
    faqs: [
      { q: 'Can a storage account name have a hyphen?', a: 'No. Only lowercase letters and numbers are allowed. That is why many teams start the name with st and add numbers, as in stweb0142.' },
      { q: 'Why are storage names stricter than other Azure names?', a: 'Each name becomes part of several web addresses, such as stweb0142.blob.core.windows.net. Simple characters keep those addresses valid.' },
      { q: 'Do containers follow the same rule?', a: 'Not quite. Container names also use lowercase letters and numbers, but they may include hyphens and can have 3 to 63 characters.' },
    ],
    labs: ['portal-storage-publish-image'],
    sources: [{ t: 'Resolve errors for storage account names', u: `${LEARN}/azure/azure-resource-manager/troubleshooting/error-storage-account-name` }, { t: 'Naming rules for Azure resources', u: `${LEARN}/azure/azure-resource-manager/management/resource-name-rules` }],
  },
  {
    path: '/portal/errors/resourcegroupnotfound/',
    updated: '2027-01-01',
    code: 'ResourceGroupNotFound', short: 'No such group in the subscription you are using.', resource: 'resource-group',
    title: 'ResourceGroupNotFound in Azure CLI: How to Fix It',
    description: 'ResourceGroupNotFound means the group does not exist in the subscription you are using. Check the name and subscription, then practice the fix free.',
    answer: 'ResourceGroupNotFound means Azure cannot find that resource group in the subscription you are working in. The name is misspelled, the group was never created or was deleted, or your command line points to another subscription. Run az group list to see what is there, then correct the name or switch subscription.',
    message: 'Resource group \'rg-web\' could not be found.',
    causes: ['There is a typing mistake in the name.', 'The group has not been created yet. A deployment does not create it for you.', 'The Azure CLI is using a different subscription from the one you see in the portal.', 'The group was deleted.'],
    fix: ['Run az group list -o table and look for the name.', 'Run az account show to see which subscription is active.', 'If it is the wrong one, switch with az account set --subscription and the name or ID.', 'If the group does not exist, create it with az group create.'],
    cause: ['az storage account create -n stweb0142 -g rg-web'],
    cure: ['az group create -n rg-web -l centralindia'],
    faqs: [
      { q: 'I can see the group in the portal. Why can the CLI not find it?', a: 'The portal shows every subscription you filter for. The CLI works in one at a time. Run az account show, then az account set to change it.' },
      { q: 'Are resource group names case-sensitive?', a: 'No. rg-web and RG-Web are the same group, so capitals are not the cause.' },
      { q: 'Is ResourceNotFound the same error?', a: 'No. ResourceNotFound means the group is there, but the resource you named is not in it. Check the resource name and its group.' },
    ],
    labs: ['portal-storage-publish-image', 'portal-vm-first-web-server'],
    sources: [{ t: 'Common deployment errors', u: `${LEARN}/azure/azure-resource-manager/troubleshooting/common-deployment-errors` }, { t: 'Resolve errors for resource not found', u: `${LEARN}/azure/azure-resource-manager/troubleshooting/error-not-found` }],
  },
  {
    path: '/portal/errors/inusesubnetcannotbedeleted/',
    updated: '2027-01-01',
    code: 'InUseSubnetCannotBeDeleted', short: 'Something still has an address in the subnet.', resource: 'virtual-network',
    title: 'InUseSubnetCannotBeDeleted: Find What Is Using It',
    description: 'InUseSubnetCannotBeDeleted means something still has an address in the subnet. See how to find it, the order to delete things in and practice it free.',
    answer: 'InUseSubnetCannotBeDeleted means something still has an address in the subnet, most often a network interface left behind by a virtual machine. Private endpoints, load balancers and services linked to the subnet block it too. The message names what is in the way. Delete or move that first, then delete the subnet.',
    message: 'Subnet web is in use by …/networkInterfaces/vm-webVMNic/ipConfigurations/ipconfig1 and cannot be deleted. In order to delete the subnet, delete all the resources within the subnet.',
    causes: ['A VM still uses the subnet.', 'The VM is gone but its network interface stayed.', 'A private endpoint or an internal load balancer has an address there.', 'A service such as App Service or Container Instances is linked to the subnet.'],
    fix: ['Read the resource ID in the message. It names the blocker.', 'Delete VMs first, then their network interfaces.', 'Remove private endpoints, then services linked to the subnet.', 'Delete the subnet last. A service link can take a while to clear.'],
    cause: ['az group create -n rg-web -l centralindia', 'az network vnet create -n vnet-web -g rg-web --subnet-name web', 'az vm create -n vm-web -g rg-web --image Ubuntu2404 --vnet-name vnet-web --subnet web --generate-ssh-keys', 'az network vnet subnet delete -n web --vnet-name vnet-web -g rg-web'],
    cure: ['az vm delete -n vm-web -g rg-web --yes', 'az network nic delete -n vm-webVMNic -g rg-web'],
    faqs: [
      { q: 'I deleted the VM. Why is the subnet still in use?', a: 'The network interface can stay behind, and it is what holds the address. Look for it in the resource group and delete it.' },
      { q: 'Do service endpoints stop me deleting a subnet?', a: 'Not by themselves. Microsoft’s guide says a service endpoint alone does not block the delete. Look for network interfaces and private endpoints.' },
      { q: 'What does serviceAssociationLinks mean in the error?', a: 'An Azure service placed something in the subnet. Remove it in that service, for example by turning off the app’s network integration, and wait for the link to clear.' },
    ],
    labs: ['portal-vm-first-web-server', 'portal-nsg-allow-web'],
    sources: [{ t: 'Troubleshoot subnet deletion', u: `${LEARN}/troubleshoot/azure/virtual-network/virtual-network-troubleshoot-cannot-delete-modify-subnet` }, { t: 'Cannot delete a virtual network', u: `${LEARN}/troubleshoot/azure/virtual-network/virtual-network-troubleshoot-cannot-delete-vnet` }],
  },
  {
    path: '/portal/errors/inusenetworksecuritygroupcannotbedeleted/',
    updated: '2027-01-01',
    code: 'InUseNetworkSecurityGroupCannotBeDeleted', short: 'The group is still attached somewhere.', resource: 'network-security-group',
    title: 'InUseNetworkSecurityGroupCannotBeDeleted: The Fix',
    description: 'This error means the network security group is still attached to a subnet or network interface. See how to detach it, delete it and practice it free.',
    answer: 'InUseNetworkSecurityGroupCannotBeDeleted means the network security group is still attached to a subnet or a network interface. Azure will not remove rules that are protecting something. The message lists where it is used. Detach it from each place, or attach another group there, and then delete it.',
    message: 'Network security group nsg-web cannot be deleted because it is in use by the following resources: …/subnets/web. In order to delete the Network security group, remove the association with the resource(s).',
    causes: ['The group is attached to one or more subnets.', 'It is attached to a network interface, often one made with a VM.', 'The VM was deleted but its network interface stayed, with the group still attached.'],
    fix: ['Note every subnet and network interface in the message.', 'Decide what protects them next. Attach the replacement group if there is one.', 'Open each subnet and set its network security group to None, or dissociate it from the group’s Subnets page.', 'Do the same for network interfaces, then delete the group.'],
    cause: ['az group create -n rg-web -l centralindia', 'az network nsg create -n nsg-web -g rg-web', 'az network vnet create -n vnet-web -g rg-web --subnet-name web', 'az network vnet subnet update -g rg-web --vnet-name vnet-web -n web --network-security-group nsg-web', 'az network nsg delete -n nsg-web -g rg-web'],
    cure: ['az network vnet subnet update -g rg-web --vnet-name vnet-web -n web --network-security-group ""'],
    faqs: [
      { q: 'Is it safe to detach an NSG from a subnet?', a: 'Only if something else protects it. Without a group, nothing on that subnet filters traffic. Attach the new group first when you are replacing one.' },
      { q: 'How do I see where an NSG is used?', a: 'Open the group and look at its Subnets and Network interfaces pages. The command az network nsg show lists both as well.' },
      { q: 'Does deleting the rules help?', a: 'No. The block is about where the group is attached, not about what is in it. An empty group still can’t be deleted while it is attached.' },
    ],
    labs: ['portal-nsg-allow-web', 'portal-nsg-deny-beats-allow'],
    sources: [{ t: 'Create, change or delete an NSG', u: `${LEARN}/azure/virtual-network/manage-network-security-group` }, { t: 'Subnet or NSG in use and can’t be deleted', u: `${LEARN}/troubleshoot/azure/azure-kubernetes/create-upgrade-delete/cannot-delete-ip-subnet-nsg` }],
  },
];
export const errorPath = (code: string) => ERROR_PAGES.find((e) => e.code === code)?.path;
