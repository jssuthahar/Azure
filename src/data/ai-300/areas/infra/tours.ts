/**
 * AI-300 infra area: guided walkthroughs of the Azure portal and Azure
 * Machine Learning studio (ml.azure.com) for the MLOps infrastructure
 * lessons: workspace and datastores, compute, access, data assets and
 * environments, registries, Bicep deployments, GitHub and network isolation.
 * Screens are simplified and the studio is drawn inside the portal frame.
 * Tour ids start mlo-infra-. Education only.
 */
import { find, list, wizard, proj, summary, resOf, form, note, code, tbl, sel, txt, ro, pane, done, wiz, RG, type Tour, type Step, type Screen, type Body, type Menu } from '../../tour-kit';

/* ---------------- the workspace in the Azure portal ---------------- */
const WS_MENU: Menu = ['Overview', 'Activity log', 'Access control (IAM)', 'Tags', ['Settings', ['Networking', 'Identity', 'Properties', 'Locks']], ['Monitoring', ['Alerts', 'Metrics']]];
const ws = resOf({ title: 'mlw-churn-prod', type: 'Azure Machine Learning workspace', i: 'model', menu: WS_MENU, cmds: ['Launch studio', 'Delete'], ess: [['Resource group', RG], ['Location', 'West Europe'], ['Storage account', 'stmlwchurnprod7c2e'], ['Key vault', 'kvmlwchurnprod7c2e'], ['Application Insights', 'appi-mlw-churn-prod'], ['Container registry', 'None (created when needed)']] });

/* ---------------- Azure Machine Learning studio (ml.azure.com) ---------------- */
const SMENU: Menu = ['Home', ['Authoring', ['Notebooks', 'Automated ML', 'Designer']], ['Assets', ['Data', 'Jobs', 'Components', 'Pipelines', 'Environments', 'Models', 'Endpoints']], ['Manage', ['Compute', 'Monitoring', 'Data Labeling', 'Connections']]];
const studio = (active: string, body?: Body[], cmds?: string[]): Screen => ({ s: 'res', title: 'mlw-churn-prod', type: 'Azure Machine Learning studio · ml.azure.com', i: 'model', menu: SMENU, active, body, cmds, crumbs: ['churn-prediction'] });

const WS_TABS = ['Basics', 'Networking', 'Encryption', 'Identity', 'Tags', 'Review + create'];
const REG_TABS = ['Basics', 'Tags', 'Review + create'];
const rg = resOf({ title: RG, type: 'Resource group', i: 'rg', menu: ['Overview', 'Activity log', 'Access control (IAM)', 'Tags', ['Settings', ['Deployments', 'Policies', 'Locks']]], ess: [['Subscription', 'Contoso Production'], ['Location', 'West Europe']], crumbs: [] });

export const TOURS: Record<string, Tour> = {
  'mlo-infra-workspace': {
    title: 'Create a workspace and connect a datastore',
    steps: [
      ...find('machine learning', 'Azure Machine Learning', 'model', 'Everything in this course starts with a **workspace**. Search for **Azure Machine Learning**.'),
      { sc: list('Azure Machine Learning', 'model', ['Name', 'Resource group', 'Location'], []), t: 'cmd:+ Create', say: 'No workspaces yet. Click **+ Create**, then choose **New workspace**.' },
      ...wizard('Create a workspace', ['Azure Machine Learning'], WS_TABS, [
        { tab: 0, groups: [proj(), { h: 'Workspace details', f: [txt('Workspace name *', 'mlw-churn-prod'), sel('Region *', 'West Europe'), sel('Storage account *', '(new) stmlwchurnprod7c2e', 'Create new'), sel('Key vault *', '(new) kvmlwchurnprod7c2e', 'Create new'), sel('Application insights *', '(new) appi-mlw-churn-prod', 'Create new'), sel('Container registry', 'None', 'Created automatically when you first build an environment')] }], say: 'On **Basics**, name the workspace and pick the region. The wizard proposes a **storage account**, a **key vault** and **Application Insights**, because the workspace needs all three. The container registry stays *None* until something needs to build an image.', t: 'tab:Review + create' },
        { tab: 5, groups: summary([['Workspace name', 'mlw-churn-prod'], ['Region', 'West Europe'], ['Storage account', '(new) stmlwchurnprod7c2e'], ['Identity', 'System assigned'], ['Public network access', 'Enabled']]), say: 'The **Identity** tab already defaults to a **system-assigned managed identity**, and **Networking** defaults to public access. Review and **Create**.' },
      ]),
      done('microsoft.machinelearning-workspace', 'The deployment made the workspace and its three companions.'),
      { sc: ws('Overview'), t: 'cmd:Launch studio', say: 'The portal shows the **resource**: its storage, key vault and identity. The **studio** is where you work with jobs, data and models. Click **Launch studio**.' },
      { sc: studio('Data', [tbl(['Name', 'Type', 'Account', 'Auth'], [['workspaceblobstore', 'Azure Blob', 'stmlwchurnprod7c2e', 'Account key'], ['workspacefilestore', 'Azure File', 'stmlwchurnprod7c2e', 'Account key']], 'Datastores', ['+ Create'])]), t: 'cmd:+ Create', say: 'In the studio, **Data** has a **Datastores** tab. Two defaults came with the workspace. Click **+ Create** to connect the churn data.' },
      { sc: studio('Data'), t: 'btn:Create', say: 'Choose the storage account and container, and for **Authentication type** pick **identity-based**. That way there is no key to store, and people need a Storage Blob Data role to read the data.', pane: pane('Create datastore', [{ f: [txt('Datastore name *', 'churn_blob'), sel('Datastore type *', 'Azure Blob Storage'), sel('Storage account *', 'stchurnprod01'), sel('Blob container *', 'training-data'), sel('Authentication type', 'Identity-based (Microsoft Entra ID)', 'Other options: Account key, SAS token')] }], ['Create', 'Cancel']) },
    ],
  },

  'mlo-infra-compute': {
    title: 'Create a cluster that scales to zero and a compute instance',
    steps: [
      { sc: studio('Compute', [tbl(['Name', 'Type', 'State', 'Nodes'], [], 'Compute clusters', ['+ New'])]), t: 'cmd:+ New', say: 'Open **Manage ▸ Compute**. The tabs are **Compute instances**, **Compute clusters**, **Kubernetes clusters** and **Attached computes**. You can also submit jobs on **serverless** compute without creating anything here. Click **+ New** on the clusters tab.' },
      { sc: studio('Compute'), t: 'btn:Create', say: 'Pick the **tier** (dedicated or **low priority**), the VM size, and then the scale settings. **Minimum nodes 0** means the cluster costs nothing while idle. **Idle seconds before scale down** decides how soon it shrinks.', pane: pane('Create compute cluster', [{ h: 'Configure settings', f: [txt('Compute name *', 'cpu-cluster', '2-16 characters'), sel('Virtual machine tier', 'Dedicated', 'Low priority is cheaper and can be taken back'), sel('Virtual machine type', 'CPU'), sel('Virtual machine size', 'Standard_DS3_v2 (4 cores, 14 GB)'), txt('Minimum number of nodes', '0'), txt('Maximum number of nodes', '4'), txt('Idle seconds before scale down', '120')] }], ['Create', 'Cancel']) },
      { sc: studio('Compute', [tbl(['Name', 'Type', 'State', 'Nodes'], [['cpu-cluster', 'Compute cluster', 'Succeeded', '0 of 4 running']], 'Compute clusters', ['+ New'])]), t: 'cmd:+ New', say: 'The cluster exists and **0 nodes are running**. Nodes start when a job is queued. Now switch to **Compute instances** for your own notebook machine.' },
      { sc: studio('Compute'), t: 'btn:Create', say: 'A **compute instance** belongs to one user. Turn on **idle shutdown** so it stops itself, and add a **schedule** if the team works fixed hours.', pane: pane('Create compute instance', [{ f: [txt('Compute name *', 'ci-meera', '3-24 characters'), sel('Virtual machine type', 'CPU'), sel('Virtual machine size', 'Standard_DS3_v2'), ['Enable idle shutdown', 'On · after 60 minutes', 'tg']] }], ['Create', 'Cancel']) },
      { sc: studio('Compute', [tbl(['Name', 'Type', 'State'], [['ci-meera', 'Compute instance', 'Running'], ['aks-ml-prod', 'Kubernetes (attached)', 'Succeeded']], 'Compute instances and attached compute'), note('The AKS cluster is **attached**: your platform team runs it and pays for its nodes. Azure Machine Learning only schedules work on it.', 'info')]), t: 'row:aks-ml-prod', say: 'Attached **Kubernetes** compute shows up beside the instance. Compare who pays and who operates each type.' },
    ],
  },

  'mlo-infra-access': {
    title: 'Give a data scientist the right role',
    steps: [
      { sc: ws('Access control (IAM)', [tbl(['Name', 'Role', 'Scope'], [['Meera Rao', 'Owner', 'Resource group (inherited)']], 'Role assignments', ['+ Add'])]), t: 'cmd:+ Add', say: 'Open the workspace and go to **Access control (IAM)**. Only Meera has access today. Click **+ Add** and choose **Add role assignment**.' },
      { sc: ws('Access control (IAM)'), t: 'btn:Review + assign', say: 'Search for the role. **AzureML Data Scientist** can run experiments, create environments and submit jobs, but **can\'t create or delete compute or modify the workspace**.', pane: pane('Add role assignment', [{ f: [sel('Role', 'AzureML Data Scientist', 'Other built-in roles: AzureML Compute Operator, Reader, Contributor'), sel('Assign access to', 'User, group, or service principal'), sel('Members', 'Ravi Kumar (ravi@contoso.com)')] }], ['Review + assign', 'Cancel']) },
      { sc: ws('Access control (IAM)', [tbl(['Name', 'Role', 'Scope'], [['Meera Rao', 'Owner', 'Resource group (inherited)'], ['Ravi Kumar', 'AzureML Data Scientist', 'This resource']], 'Role assignments')]), t: 'menu:Identity', say: 'Ravi is in. Next, who does the **workspace** act as? Open **Settings ▸ Identity**.' },
      { sc: ws('Identity', [form([{ h: 'System assigned', f: [['Status', 'On', 'tg'], ro('Object (principal) ID', '91c4e0aa-7e22-4b10-8d3a-50c8f11c2e90')] }, { h: 'User assigned', p: 'Use a user-assigned identity when several resources must share one identity or when the identity must exist before the workspace.', f: [ro('Identities', 'None')] }], 'Save')]), t: 'btn:Save', say: 'The workspace has a **system-assigned managed identity**. Give that identity a role on the storage account and jobs read data with no key.' },
      { sc: ws('Access control (IAM)', [tbl(['Role', 'Who gets it', 'Why'], [['AzureML Data Scientist', 'People who run experiments', 'Everything except compute and workspace settings'], ['AzureML Compute Operator', 'Whoever watches cost', 'Create and manage compute only'], ['Storage Blob Data Reader', 'People and identities behind identity-based datastores', 'Read the data itself']], 'Pick the smallest role that fits')]), t: 'row:AzureML Compute Operator', say: 'A quick map. Workspace roles don\'t open the data: that takes a **Storage Blob Data** role on the storage account.' },
    ],
  },

  'mlo-infra-assets': {
    title: 'Register a data asset version and create an environment',
    steps: [
      { sc: studio('Data', [tbl(['Name', 'Latest version', 'Type'], [], 'Data assets', ['+ Create'])]), t: 'cmd:+ Create', say: 'Open **Assets ▸ Data**. On the **Data assets** tab, click **+ Create**.' },
      { sc: studio('Data'), t: 'btn:Create', say: 'Name the asset, choose the **type** (**File** is `uri_file`, **Folder** is `uri_folder`, **Table** is `mltable`), and point it at the datastore path.', pane: pane('Create data asset', [{ f: [txt('Name *', 'churn-train'), sel('Type *', 'Folder (uri_folder)', 'File = uri_file · Table = mltable'), sel('Data source', 'From Azure storage'), sel('Datastore', 'churn_blob'), txt('Path', 'train/2026-12/'), ro('Version', '2 (assigned automatically)')] }], ['Create', 'Cancel']) },
      { sc: studio('Data', [tbl(['Version', 'Path', 'Created'], [['2', 'azureml://datastores/churn_blob/paths/train/2026-12/', 'today'], ['1', 'azureml://datastores/churn_blob/paths/train/2026-11/', 'last month']], 'churn-train · versions'), note('Version 1 can\'t be edited. A new month is a new version, and a job from November can still be reproduced.', 'info')]), t: 'row:1', say: 'Each change is a **new version**. Old versions stay readable, which is how you reproduce an old model.' },
      { sc: studio('Environments', [tbl(['Name', 'Type', 'Version'], [['AzureML-sklearn-…', 'Curated', 'latest']], 'Environments', ['+ Create'])]), t: 'cmd:+ Create', say: '**Curated environments** are maintained by Microsoft. When you need your own packages, click **+ Create**.' },
      { sc: studio('Environments'), t: 'btn:Create', say: 'Start from a **base image** and add a **conda file** for the Python packages. The image is built in the workspace container registry the first time a job uses it.', pane: pane('Create environment', [{ f: [txt('Name *', 'churn-train-env'), sel('Environment source', 'Use existing docker image with optional conda file'), txt('Container registry image path', 'mcr.microsoft.com/azureml/openmpi4.1.0-ubuntu20.04'), ['Customize', 'infra-conda.yml (python 3.10, scikit-learn 1.5.1, mlflow 2.14.3)', 'c']] }], ['Create', 'Cancel']) },
    ],
  },

  'mlo-infra-registry': {
    title: 'Create a registry and share a component',
    steps: [
      ...find('azure machine learning registries', 'Azure Machine Learning registries', 'model', 'A registry is its own Azure resource, outside any workspace. Search for **Azure Machine Learning registries**.'),
      { sc: list('Azure Machine Learning registries', 'model', ['Name', 'Resource group', 'Regions'], []), t: 'cmd:+ Create', say: 'Click **+ Create**.' },
      ...wizard('Create registry', ['Azure Machine Learning registries'], REG_TABS, [
        { tab: 0, groups: [proj(), { h: 'Registry details', f: [txt('Registry name *', 'reg-contoso-ml'), sel('Primary region *', 'West Europe'), sel('Additional regions', 'East US', 'Assets are replicated to every region you list')] }], say: 'Name the registry and choose the **primary region**. Add **additional regions** so workspaces there read a local copy instead of crossing an ocean.', t: 'tab:Review + create' },
        { tab: 2, groups: summary([['Registry name', 'reg-contoso-ml'], ['Primary region', 'West Europe'], ['Replicated to', 'East US']]), say: 'Review and **Create**.' },
      ]),
      done('microsoft.machinelearning-registry', 'The registry is ready. It has no workspace, no compute and no jobs: it only stores shared assets.'),
      { sc: studio('Components', [tbl(['Name', 'Version', 'Source', 'Environment'], [['prep_churn_data', '1', 'Registry: reg-contoso-ml', 'registry environment churn-train-env:1'], ['train_churn_model', '3', 'Workspace: mlw-churn-dev', 'azureml:churn-train-env@latest']], 'Components')]), t: 'row:prep_churn_data', say: 'In the studio, **Components** lists workspace components and, after you pick the registry, the shared ones. The registry component depends on a **registry environment**, because an asset in a registry can use only other registry assets.' },
    ],
  },

  'mlo-infra-bicep': {
    title: 'Deploy a workspace from a Bicep file and see the result',
    steps: [
      { sc: { s: 'home' }, shell: ['$ az deployment group what-if -g rg-mlops-prod -f infra-ml-workspace.bicep -p workspaceName=mlw-churn-prod', 'Resource and property changes are indicated with these symbols:', '  + Create', '  + Microsoft.Storage/storageAccounts/st<uniqueString>', '  + Microsoft.KeyVault/vaults/kv<uniqueString>', '  + Microsoft.OperationalInsights/workspaces/log-mlw-churn-prod', '  + Microsoft.Insights/components/appi-mlw-churn-prod', '  + Microsoft.MachineLearningServices/workspaces/mlw-churn-prod', 'Resource changes: 5 to create.', '$ '], say: 'Open **Cloud Shell** (or your own terminal) and run **what-if** first. It lists what the file would create, change or leave alone, before anything happens.' },
      { sc: { s: 'home' }, shell: ['$ az deployment group create -g rg-mlops-prod -f infra-ml-workspace.bicep -p workspaceName=mlw-churn-prod', '{', '  "name": "infra-ml-workspace",', '  "properties": { "provisioningState": "Succeeded", "mode": "Incremental" }', '}', '$ '], say: 'Then **create**. The mode is **Incremental**: it adds and updates what the file describes and leaves other resources in the group alone.' },
      { sc: rg('Deployments', [tbl(['Deployment name', 'Status', 'Last modified', 'Duration'], [['infra-ml-workspace', 'Succeeded', 'just now', '1 min 52 s']], 'Deployments')]), t: 'row:infra-ml-workspace', say: 'In the portal, the resource group\'s **Deployments** blade records every run. Open the deployment to see each resource it made.' },
      { sc: rg('Deployments', [tbl(['Resource', 'Type', 'Status'], [['mlw-churn-prod', 'Azure Machine Learning workspace', 'OK'], ['appi-mlw-churn-prod', 'Application Insights', 'OK'], ['log-mlw-churn-prod', 'Log Analytics workspace', 'OK'], ['kv…', 'Key vault', 'OK'], ['st…', 'Storage account', 'OK']], 'infra-ml-workspace · resources'), note('Same file, different parameter file: the identical workspace in dev, test and prod.', 'ok')]), t: 'row:mlw-churn-prod', say: 'Five resources from one file. Add compute, datastores and components next with **`az ml`** and their YAML files, and keep both in Git.' },
      { sc: { s: 'home' }, shell: ['$ az ml compute create -n cpu-cluster --type amlcompute --size Standard_DS3_v2 --min-instances 0 --max-instances 4 -w mlw-churn-prod -g rg-mlops-prod', '{ "name": "cpu-cluster", "provisioning_state": "Succeeded" }', '$ az ml datastore create -f infra-datastore-blob.yml -w mlw-churn-prod -g rg-mlops-prod', '{ "name": "churn_blob", "credentials": { "type": "none (uses your Microsoft Entra identity)" } }', '$ '], say: 'Bicep makes the workspace. The **`az ml`** commands create what lives inside it. Both are text files you can review in a pull request.' },
    ],
  },

  'mlo-infra-github': {
    title: 'Review the pull request and trust GitHub with OIDC',
    steps: [
      { sc: { s: 'pr', n: 7, title: 'Add ML workspace deployment', state: 'Open', branch: 'add-ml-workspace', by: 'meera-rao', body: 'Adds infra/main.bicep and the deploy workflow. Uses OIDC, no stored secret.', items: [{ by: 'github-actions', bot: true, t: 'Checks: what-if passed, 5 resources to create, 0 to delete.' }, { by: 'priya-ops', t: 'Looks right. Merge deploys to production after the environment approval.' }], reviewers: ['priya-ops (approved)'], btns: ['Merge pull request'] }, chrome: 'github', t: 'btn:Merge pull request', say: 'Infrastructure changes arrive as a **pull request**: a person reads the Bicep diff, and a check runs **what-if** so the reviewer sees the effect. Merging to **main** starts the deployment.' },
      { sc: { s: 'pr', n: 7, title: 'Add ML workspace deployment', state: 'Merged', branch: 'add-ml-workspace', by: 'meera-rao', items: [{ by: 'github-actions', bot: true, t: 'Deploy ML infrastructure: waiting for approval on environment **production**.' }], reviewers: ['priya-ops (approved)'] }, chrome: 'github', say: 'The job targets the **production environment**, which has **required reviewers**. Nothing reaches production until someone approves.' },
      { sc: { s: 'home' }, shell: ['$ az identity federated-credential create --name github-main --identity-name id-github-deploy -g rg-mlops-prod --issuer https://token.actions.githubusercontent.com --subject repo:contoso/churn-mlops:environment:production --audiences api://AzureADTokenExchange', '{ "name": "github-main", "subject": "repo:contoso/churn-mlops:environment:production" }', '$ '], say: 'On the Azure side, a **federated credential** on a managed identity says: *trust tokens from GitHub for this repository and this environment*. Nothing secret is created.' },
      { sc: resOf({ title: 'id-github-deploy', type: 'Managed Identity', i: 'entra', menu: ['Overview', 'Access control (IAM)', ['Settings', ['Federated credentials', 'Azure role assignments']]] })('Azure role assignments', [tbl(['Role', 'Scope'], [['Contributor', 'rg-mlops-prod']], 'Azure role assignments'), note('Least privilege: the pipeline can change **one resource group**, not the subscription.', 'ok')]), t: 'row:Contributor', say: 'Give that identity a role on **only the resource group** it deploys to. A leaked token then can\'t reach anything else.' },
    ],
  },

  'mlo-infra-network': {
    title: 'Turn off public access and choose a managed network mode',
    steps: [
      { sc: ws('Networking', [form([{ h: 'Public access', f: [['Public network access', 'Enabled from all networks', 's'], ro('Private endpoint connections', '0')] }], 'Save'), note('Anyone on the internet can reach the endpoint (they still have to sign in). Fine for learning, not for churn data.', 'warn')]), t: 'btn:Save', say: 'Open **Settings ▸ Networking** on the workspace. Public access is **Enabled from all networks**. Switch it to **Disabled** and the endpoint disappears from the internet.' },
      { sc: ws('Networking', [form([{ h: 'Private endpoint connections', f: [['Name', 'pe-mlw-churn-prod', 'i'], ['Virtual network', 'vnet-hub / snet-ml', 'i'], ['Private DNS zone', 'privatelink.api.azureml.ms', 'i']] }]), note('Your team now reaches the workspace through **private IP addresses** inside the virtual network, over VPN or ExpressRoute.', 'ok')]), say: 'A **private endpoint** gives the workspace a private IP in your virtual network, with a **private DNS zone** so the name resolves to it.' },
      ...wizard('Create a workspace', ['Azure Machine Learning'], WS_TABS, [
        { tab: 1, groups: [{ h: 'Network isolation', f: [['Isolation mode', 'Private with Approved Outbound', 's', 'Other options: Public, Private with Internet Outbound'], sel('Workspace inbound access', 'Add private endpoint'), sel('Outbound access rules', 'Add user-defined rule (pypi.org)')] }], say: 'On a new workspace, **Networking** offers the **managed virtual network** modes. **Private with Approved Outbound** blocks everything except rules you add.', t: 'tab:Review + create' },
        { tab: 5, groups: summary([['Workspace name', 'mlw-churn-iso'], ['Network isolation', 'Private with Approved Outbound'], ['Outbound rule', 'pypi.org (FQDN)'], ['Public network access', 'Disabled']]), say: 'Review and **Create**. The managed network is created and managed by Azure Machine Learning; you only list what is allowed out.' },
      ]),
      { sc: studio('Compute', [tbl(['Outbound rule', 'Type', 'Destination', 'Status'], [['allow-pypi', 'FQDN', 'pypi.org', 'Active'], ['allow-sql', 'Private endpoint', 'sql-contoso (sqlServer)', 'Active']], 'Workspace outbound access'), note('The compute here was created with **No Public IP** turned on. A job that calls a host with no rule is blocked.', 'info')]), t: 'row:allow-sql', say: 'Each **outbound rule** is a **FQDN**, a **private endpoint** or a **service tag**. When a job can\'t reach a package index or a database, the fix is a rule, not a looser mode.' },
    ],
  },
};
void code; void wiz; void txt; void ro; void form;
export type { Step };
