/**
 * AI-300 "infra" practice labs. Ids start mlo-infra-. Every task is checked from
 * simulator events, and every `cli` hint completes its task when run as
 * written, in order, in a fresh simulator (scripts/qa/lab-check.ts). The
 * commands live in src/lib/sim/mlops/infra.ts.
 */
import type { Sim } from '../engine';
import type { Lab } from '../labs';

const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const viewed = (s: Sim, file: string) => ev(s, 'py.view', (d) => d.file === file);

const RG = 'rg-mlops-prod';
const WS = 'mlw-churn-prod';
const T = `-w ${WS} -g ${RG}`;
const MK_RG = `az group create -n ${RG} -l westeurope`;
const MK_WS = `az ml workspace create -n ${WS} -g ${RG} -l westeurope`;
const IMG = 'mcr.microsoft.com/azureml/openmpi4.1.0-ubuntu20.04';
const MK_DS = `az ml datastore create -f infra-datastore-blob.yml ${T}`;

export const LABS: Lab[] = [
  /* ------------------------------------------------ lesson 1 */
  {
    id: 'mlo-infra-workspace-datastores', title: 'Create a workspace and connect its datastores', icon: '🏠', level: 'Beginner', minutes: 12, start: 'shell',
    intro: 'The Contoso churn-prediction team needs a home for its machine learning work. Create the resource group and the Azure Machine Learning workspace, then connect three datastores: two with identity-based access and one with an account key. Finish by checking who can actually read through each one.',
    learn: ['What a workspace creates with it: storage, key vault and Application Insights', 'Blob, ADLS Gen2 and Azure Files datastores', 'Identity-based versus credential-based access', 'Why the key lives in the workspace key vault'],
    topics: ['azure-ml-workspaces-and-datastores'],
    tasks: [
      { text: `Create the resource group **${RG}** in West Europe.`, cli: MK_RG, check: (s) => !!s.rg(RG) },
      { text: `Create the workspace **${WS}**.`, cli: MK_WS, check: (s) => ev(s, 'mlo.infra.workspace', (d) => d.name === WS && d.rg === RG) },
      { text: 'Show the workspace and find its **storage account**, **key vault** and **Application Insights**.', cli: `az ml workspace show -n ${WS} -g ${RG}`, check: (s) => ev(s, 'mlo.infra.ws.show', (d) => d.name === WS) },
      { text: 'Read **infra-datastore-blob.yml**, then create the identity-based Blob datastore **churn_blob**.', cli: `cat infra-datastore-blob.yml && ${MK_DS}`, check: (s) => viewed(s, 'infra-datastore-blob.yml') && ev(s, 'mlo.infra.datastore', (d) => d.name === 'churn_blob' && d.mode === 'identity') },
      { text: 'Create **churn_adls** (ADLS Gen2, identity-based) and **churn_files** (Azure Files, account key).', cli: `az ml datastore create -f infra-datastore-adls.yml ${T} && az ml datastore create -f infra-datastore-files.yml ${T}`, check: (s) => ev(s, 'mlo.infra.datastore', (d) => d.name === 'churn_adls' && d.mode === 'identity') && ev(s, 'mlo.infra.datastore', (d) => d.name === 'churn_files' && d.mode === 'credential') },
      { text: 'List the datastores. Besides yours, two defaults came with the workspace.', cli: `az ml datastore list ${T} -o table`, check: (s) => ev(s, 'mlo.infra.datastore.list', (d) => d.count >= 5) },
      { text: 'Check how **churn_files** and **churn_blob** are read. Which one tells you who read the data?', cli: 'python infra_datastore_check.py --datastore churn_files && python infra_datastore_check.py --datastore churn_blob', check: (s) => ev(s, 'mlo.infra.dscheck', (d) => d.datastore === 'churn_files' && d.mode === 'credential') && ev(s, 'mlo.infra.dscheck', (d) => d.datastore === 'churn_blob' && d.mode === 'identity' && d.ok) },
    ],
    wrap: 'A workspace is the top-level place for jobs, models, data assets and endpoints, and it comes with a storage account, a key vault and Application Insights (a container registry is created when it is first needed). A datastore is a saved connection to storage: Blob, ADLS Gen2 or Azure Files. Identity-based access has no secret to leak and storage logs show who read the data. Credential-based access keeps a key in the workspace key vault and everyone shares it.',
  },

  /* ------------------------------------------------ lesson 2 */
  {
    id: 'mlo-infra-compute', title: 'Create clusters, instances and attached compute', icon: '🖥️', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'The team needs a cheap CPU cluster for training, a GPU option inside its quota, a compute instance for notebooks and a link to the AKS cluster the platform team already runs. Create each one, then change the cluster size.',
    learn: ['A compute cluster that scales to zero', 'Dedicated versus low-priority nodes and quota', 'Compute instances: start, stop, one user', 'Attaching Kubernetes compute you manage yourself'],
    topics: ['azure-ml-compute-targets'],
    setup: [MK_RG, MK_WS],
    tasks: [
      { text: 'Create the cluster **cpu-cluster** (Standard_DS3_v2) with **0** minimum and **4** maximum nodes.', cli: `az ml compute create -n cpu-cluster --type amlcompute --size Standard_DS3_v2 --min-instances 0 --max-instances 4 --idle-time-before-scale-down 120 ${T}`, check: (s) => ev(s, 'mlo.infra.compute', (d) => d.name === 'cpu-cluster' && d.min === 0 && d.max === 4) },
      { text: 'Ask for a **dedicated** GPU cluster (Standard_NC6s_v3) and read why it is refused.', cli: `az ml compute create -n gpu-cluster --type amlcompute --size Standard_NC6s_v3 --min-instances 0 --max-instances 2 ${T}`, check: (s) => ev(s, 'mlo.infra.compute.blocked', (d) => d.name === 'gpu-cluster' && d.reason === 'quota') },
      { text: 'Create the same GPU cluster as **gpu-spot** on **low-priority** nodes, which fit the quota.', cli: `az ml compute create -n gpu-spot --type amlcompute --size Standard_NC6s_v3 --min-instances 0 --max-instances 2 --tier low_priority ${T}`, check: (s) => ev(s, 'mlo.infra.compute', (d) => d.name === 'gpu-spot' && d.tier === 'low_priority') },
      { text: 'Create the compute instance **ci-meera**, then **stop** it to stop paying for it.', cli: `az ml compute create -n ci-meera --type computeinstance --size Standard_DS3_v2 ${T} && az ml compute stop -n ci-meera ${T}`, check: (s) => ev(s, 'mlo.infra.compute', (d) => d.name === 'ci-meera' && d.type === 'computeinstance') && ev(s, 'mlo.infra.compute.state', (d) => d.name === 'ci-meera' && d.state === 'Stopped') },
      { text: 'Raise the maximum of **cpu-cluster** to **8** nodes and keep the minimum at **0**.', cli: `az ml compute update -n cpu-cluster --max-instances 8 ${T}`, check: (s) => ev(s, 'mlo.infra.compute.update', (d) => d.name === 'cpu-cluster' && d.max === 8 && d.min === 0) },
      { text: 'Read **infra-compute-aks.yml** and attach the existing AKS cluster as **aks-ml-prod**.', cli: `cat infra-compute-aks.yml && az ml compute attach -f infra-compute-aks.yml ${T}`, check: (s) => viewed(s, 'infra-compute-aks.yml') && ev(s, 'mlo.infra.compute', (d) => d.name === 'aks-ml-prod' && d.type === 'kubernetes' && d.attached) },
    ],
    wrap: 'A compute cluster is created with a minimum of zero nodes, so you pay only while jobs run, and it grows up to its maximum. Low-priority nodes are cheaper but can be taken back, and each VM family has its own quota. A compute instance is a personal workstation for one user: stop it when you are done. Kubernetes compute is attached, not created: you run the cluster, Azure Machine Learning schedules work on it. Serverless compute needs nothing created at all.',
  },

  /* ------------------------------------------------ lesson 3 */
  {
    id: 'mlo-infra-access', title: 'Give people and compute the access they need', icon: '🪪', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Ravi joins as a data scientist and Priya looks after compute. Check what they can do, grant the built-in roles, give a cluster its own identity and fix an identity-based datastore that says 403.',
    learn: ['Built-in roles: Data Scientist, Compute Operator, Reader', 'Roles at workspace, resource group and storage scope', 'Managed identities on the workspace and on compute', 'Storage Blob Data roles for identity-based datastores'],
    topics: ['azure-ml-workspace-identity-and-access'],
    setup: [MK_RG, MK_WS, MK_DS],
    tasks: [
      { text: 'List who has access today and look at the workspace\'s **system-assigned identity**.', cli: `python infra_rbac.py list && az ml workspace show -n ${WS} -g ${RG}`, check: (s) => ev(s, 'mlo.infra.rbac.list') && ev(s, 'mlo.infra.ws.show') },
      { text: 'Check whether **ravi@contoso.com** can submit a job. He has no role yet.', cli: 'python infra_rbac.py check --user ravi@contoso.com --action "submit job"', check: (s) => ev(s, 'mlo.infra.rbac.check', (d) => d.user === 'ravi@contoso.com' && d.action === 'submit job' && !d.allowed) },
      { text: 'Give Ravi **AzureML Data Scientist** on the workspace.', cli: 'python infra_rbac.py assign --user ravi@contoso.com --role "AzureML Data Scientist" --scope workspace', check: (s) => ev(s, 'mlo.infra.rbac.assign', (d) => d.user === 'ravi@contoso.com' && d.role === 'AzureML Data Scientist' && d.scope === 'workspace') },
      { text: 'Check Ravi again: he should submit jobs but not create compute.', cli: 'python infra_rbac.py check --user ravi@contoso.com --action "submit job" && python infra_rbac.py check --user ravi@contoso.com --action "create compute"', check: (s) => ev(s, 'mlo.infra.rbac.check', (d) => d.user === 'ravi@contoso.com' && d.action === 'submit job' && d.allowed) && ev(s, 'mlo.infra.rbac.check', (d) => d.user === 'ravi@contoso.com' && d.action === 'create compute' && !d.allowed) },
      { text: 'Give **priya@contoso.com** only **AzureML Compute Operator**, and confirm she can create compute.', cli: 'python infra_rbac.py assign --user priya@contoso.com --role "AzureML Compute Operator" --scope workspace && python infra_rbac.py check --user priya@contoso.com --action "create compute"', check: (s) => ev(s, 'mlo.infra.rbac.assign', (d) => d.user === 'priya@contoso.com') && ev(s, 'mlo.infra.rbac.check', (d) => d.user === 'priya@contoso.com' && d.action === 'create compute' && d.allowed) },
      { text: 'Create **cpu-cluster** with a **system-assigned** identity so jobs reach storage without keys.', cli: `az ml compute create -n cpu-cluster --type amlcompute --size Standard_DS3_v2 --min-instances 0 --max-instances 4 --identity-type SystemAssigned ${T}`, check: (s) => ev(s, 'mlo.infra.compute', (d) => d.name === 'cpu-cluster' && d.identity === 'systemassigned') },
      { text: 'Read **churn_blob** as Ravi (403), grant **Storage Blob Data Reader** on the storage account, and read again.', cli: 'python infra_datastore_check.py --datastore churn_blob --as ravi@contoso.com && python infra_rbac.py assign --user ravi@contoso.com --role "Storage Blob Data Reader" --scope storage && python infra_datastore_check.py --datastore churn_blob --as ravi@contoso.com', check: (s) => ev(s, 'mlo.infra.dscheck', (d) => d.user === 'ravi@contoso.com' && !d.ok) && ev(s, 'mlo.infra.dscheck', (d) => d.user === 'ravi@contoso.com' && d.ok) },
    ],
    wrap: 'Give people the smallest built-in role that fits: Data Scientist can run experiments but cannot create compute or change the workspace, Compute Operator manages compute only, Reader looks. Workspace roles do not open the data. With an identity-based datastore the person needs a Storage Blob Data role on the storage account. Give the workspace and its compute managed identities so jobs read data without keys.',
  },

  /* ------------------------------------------------ lesson 4 */
  {
    id: 'mlo-infra-assets', title: 'Version data assets and build an environment', icon: '📦', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Training data changes every month and the Python packages must stay the same. Register versioned data assets over the churn datastore, see why a version can\'t be changed, then create an environment from a base image and a conda file.',
    learn: ['uri_file, uri_folder and mltable data assets', 'Versions are immutable: add a new one', 'Pointing assets at datastore paths', 'An environment as a Docker image plus a conda file'],
    topics: ['azure-ml-data-assets-and-environments'],
    setup: [MK_RG, MK_WS, MK_DS],
    tasks: [
      { text: 'Register **churn-train** version **1** as a uri_folder over the November folder.', cli: `az ml data create -n churn-train --version 1 --type uri_folder --path azureml://datastores/churn_blob/paths/train/2026-11/ ${T}`, check: (s) => ev(s, 'mlo.infra.data', (d) => d.name === 'churn-train' && d.version === '1' && d.type === 'uri_folder') },
      { text: 'December data arrived. Register **version 2** over the new folder.', cli: `az ml data create -n churn-train --version 2 --type uri_folder --path azureml://datastores/churn_blob/paths/train/2026-12/ ${T}`, check: (s) => ev(s, 'mlo.infra.data', (d) => d.name === 'churn-train' && d.version === '2') },
      { text: 'Try to repoint **version 1** at the December folder, and read why it fails.', cli: `az ml data create -n churn-train --version 1 --type uri_folder --path azureml://datastores/churn_blob/paths/train/2026-12/ ${T}`, check: (s) => ev(s, 'mlo.infra.data.conflict', (d) => d.name === 'churn-train' && d.version === '1') },
      { text: 'Register **churn-features** as an **mltable** and **churn-labels** as a **uri_file** (a single CSV).', cli: `az ml data create -n churn-features --version 1 --type mltable --path azureml://datastores/churn_blob/paths/features/ ${T} && az ml data create -n churn-labels --version 1 --type uri_file --path azureml://datastores/churn_blob/paths/labels/labels.csv ${T}`, check: (s) => ev(s, 'mlo.infra.data', (d) => d.name === 'churn-features' && d.type === 'mltable') && ev(s, 'mlo.infra.data', (d) => d.name === 'churn-labels' && d.type === 'uri_file') },
      { text: 'Read **infra-conda.yml**, then create the environment **churn-train-env** from a base image and that file.', cli: `cat infra-conda.yml && az ml environment create -n churn-train-env --version 1 --image ${IMG} --conda-file infra-conda.yml ${T}`, check: (s) => viewed(s, 'infra-conda.yml') && ev(s, 'mlo.infra.env', (d) => d.name === 'churn-train-env' && d.conda) },
      { text: 'List the data assets and the environments in the workspace.', cli: `az ml data list ${T} -o table && az ml environment list ${T} -o table`, check: (s) => ev(s, 'mlo.infra.data.list', (d) => d.count >= 3) && ev(s, 'mlo.infra.env.list') },
    ],
    wrap: 'A data asset is a name, a version and a path, so a job can ask for churn-train:2 instead of a storage URL. Use uri_file for one file, uri_folder for a folder and mltable for tabular data with a schema. Versions can\'t be edited: a new month is a new version, and an old job can still be reproduced. An environment pins the base image and the Python packages, so a job runs the same everywhere. Use a curated environment when it fits and build your own when you need a package it lacks.',
  },

  /* ------------------------------------------------ lesson 5 */
  {
    id: 'mlo-infra-components-registry', title: 'Publish a component to a registry and share it', icon: '🏛️', level: 'Intermediate', minutes: 15, start: 'shell',
    intro: 'The dev workspace holds a data-prep component the prod workspace can\'t see. Prove that, create a registry that replicates to two regions, and publish the environment and the component into it so any workspace can use them.',
    learn: ['A component as a reusable pipeline step defined in YAML', 'Why assets in one workspace are invisible to another', 'A registry replicated across regions', 'Registry assets must use registry environments'],
    topics: ['azure-ml-components-and-registries'],
    setup: [MK_RG, `az ml workspace create -n mlw-churn-dev -g ${RG} -l westeurope`, MK_WS, `az ml environment create -n churn-train-env --version 1 --image ${IMG} --conda-file infra-conda.yml -w mlw-churn-dev -g ${RG}`],
    tasks: [
      { text: 'Create the component from **infra-component-prep.yml** in the **dev** workspace.', cli: `cat infra-component-prep.yml && az ml component create -f infra-component-prep.yml -w mlw-churn-dev -g ${RG}`, check: (s) => viewed(s, 'infra-component-prep.yml') && ev(s, 'mlo.infra.component', (d) => d.scope === 'ws:mlw-churn-dev' && d.name === 'prep_churn_data') },
      { text: 'Look for the same component in the **prod** workspace. It isn\'t there.', cli: `az ml component show -n prep_churn_data -v 1 ${T}`, check: (s) => ev(s, 'mlo.infra.lookup', (d) => d.kind === 'component' && d.scope === 'ws:mlw-churn-prod' && !d.found) },
      { text: 'Create the registry **reg-contoso-ml** from **infra-registry.yml**. It replicates to two regions.', cli: `cat infra-registry.yml && az ml registry create -f infra-registry.yml -g ${RG}`, check: (s) => ev(s, 'mlo.infra.registry', (d) => d.name === 'reg-contoso-ml' && d.regions === 2) },
      { text: 'Publish the same component to the registry. It is refused because it uses a workspace environment.', cli: 'az ml component create -f infra-component-prep.yml --registry-name reg-contoso-ml', check: (s) => ev(s, 'mlo.infra.registry.blocked', (d) => d.reason === 'workspace-env') },
      { text: 'Publish the environment to the registry first, then the component that points at it (**infra-component-prep-registry.yml**).', cli: `az ml environment create -n churn-train-env --version 1 --image ${IMG} --conda-file infra-conda.yml --registry-name reg-contoso-ml && az ml component create -f infra-component-prep-registry.yml --registry-name reg-contoso-ml`, check: (s) => ev(s, 'mlo.infra.env', (d) => d.scope === 'reg:reg-contoso-ml') && ev(s, 'mlo.infra.component', (d) => d.scope === 'reg:reg-contoso-ml' && d.name === 'prep_churn_data') },
      { text: 'Read the component from the registry. No workspace name is needed.', cli: 'az ml component show -n prep_churn_data -v 1 --registry-name reg-contoso-ml && az ml component list --registry-name reg-contoso-ml', check: (s) => ev(s, 'mlo.infra.lookup', (d) => d.kind === 'component' && d.scope === 'reg:reg-contoso-ml' && d.found) },
    ],
    wrap: 'A component is a reusable step with named inputs and outputs, a command, code and an environment, written in YAML so it can be reviewed and versioned. Assets live in the workspace that created them. A registry sits outside any workspace and replicates to the regions you list, so dev, test and prod workspaces, even in other regions, use the same component versions. An asset in a registry can only depend on other assets in a registry.',
  },

  /* ------------------------------------------------ lesson 6 */
  {
    id: 'mlo-infra-bicep-deploy', title: 'Deploy a workspace with Bicep, then fill it with the CLI', icon: '📄', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Stop clicking in the portal. Read the Bicep file, preview it with what-if, deploy the workspace, add compute and a datastore with the CLI, and then run the deployment again with a changed setting to see it update in place.',
    learn: ['What a workspace Bicep file contains', 'What-if before create', 'Incremental deployments and repeat runs', 'Bicep for the workspace, YAML and az ml for what is inside it'],
    topics: ['deploy-azure-ml-with-bicep-and-cli'],
    setup: [MK_RG],
    tasks: [
      { text: 'Read **infra-ml-workspace.bicep**. Find the parameters and the five resources.', cli: 'cat infra-ml-workspace.bicep', check: (s) => viewed(s, 'infra-ml-workspace.bicep') },
      { text: 'Preview the deployment with **what-if**.', cli: `az deployment group what-if -g ${RG} -f infra-ml-workspace.bicep -p workspaceName=${WS}`, check: (s) => ev(s, 'mlo.infra.deploy', (d) => d.whatIf && d.changes === 5) },
      { text: 'Deploy it.', cli: `az deployment group create -g ${RG} -f infra-ml-workspace.bicep -p workspaceName=${WS}`, check: (s) => ev(s, 'mlo.infra.workspace', (d) => d.name === WS && d.via === 'bicep') },
      { text: 'Confirm the workspace the template made.', cli: `az ml workspace show -n ${WS} -g ${RG}`, check: (s) => ev(s, 'mlo.infra.ws.show', (d) => d.name === WS && d.via === 'bicep') },
      { text: 'Add **cpu-cluster** and the **churn_blob** datastore with the CLI.', cli: `az ml compute create -n cpu-cluster --type amlcompute --size Standard_DS3_v2 --min-instances 0 --max-instances 4 ${T} && ${MK_DS}`, check: (s) => ev(s, 'mlo.infra.compute', (d) => d.name === 'cpu-cluster') && ev(s, 'mlo.infra.datastore', (d) => d.name === 'churn_blob') },
      { text: 'Run the deployment again with **publicNetworkAccess=Disabled**. One setting changes, nothing is rebuilt.', cli: `az deployment group create -g ${RG} -f infra-ml-workspace.bicep -p workspaceName=${WS} publicNetworkAccess=Disabled`, check: (s) => ev(s, 'mlo.infra.deploy', (d) => !d.whatIf && d.existed && d.changes === 1 && d.pna === 'Disabled') },
    ],
    wrap: 'Bicep describes the Azure resources: the workspace with its storage account, key vault, Application Insights and identity. Run what-if first to see what will change, then create. The deployment is incremental, so running it again changes only what differs. The Bicep file makes the workspace and the az ml commands with YAML files make what lives inside it: compute, datastores, environments and components. Keep both in Git so dev and prod are built from the same files.',
  },

  /* ------------------------------------------------ lesson 7 */
  {
    id: 'mlo-infra-github-git', title: 'Deploy through GitHub Actions with no stored secret', icon: '🐙', level: 'Intermediate', minutes: 16, start: 'shell',
    intro: 'Move the deployment into the churn-mlops repository. Audit the repo, lint the workflow, set the identity values Azure login needs, open a pull request and let the merge deploy the workspace.',
    learn: ['OIDC login from GitHub Actions to Azure', 'Repository secrets, environments and approvals', 'What belongs in Git and what does not', 'Branch, commit, pull request, merge'],
    topics: ['azure-ml-github-actions-and-git'],
    setup: [MK_RG],
    tasks: [
      { text: `Create the private repository **${'churn-mlops'}** on GitHub.`, cli: 'gh repo create churn-mlops --private', check: (s) => ev(s, 'mlo.infra.gh.repo', (d) => d.name === 'churn-mlops') },
      { text: 'Audit the repo **before** and **after** the Git hygiene fixes.', cli: 'python infra_repo_check.py --repo before && python infra_repo_check.py --repo after', check: (s) => ev(s, 'mlo.infra.repocheck', (d) => d.repo === 'before' && d.missing === 5) && ev(s, 'mlo.infra.repocheck', (d) => d.repo === 'after' && d.passed) },
      { text: 'Lint the first-draft workflow, then the OIDC one.', cli: 'python infra_workflow_check.py infra-deploy-ml-v1.yml && python infra_workflow_check.py infra-deploy-ml.yml', check: (s) => ev(s, 'mlo.infra.wfcheck', (d) => d.file === 'infra-deploy-ml-v1.yml' && d.findings === 5) && ev(s, 'mlo.infra.wfcheck', (d) => d.file === 'infra-deploy-ml.yml' && d.passed) },
      { text: 'Set the three identifiers Azure login needs as repository secrets. None of them is a password.', cli: 'gh secret set AZURE_CLIENT_ID --body 3a6e0c5e-1d10-4b7a-9a01-5f0b7d1c2e44 --repo churn-mlops && gh secret set AZURE_TENANT_ID --body 11111111-2222-4333-8444-555555555555 --repo churn-mlops && gh secret set AZURE_SUBSCRIPTION_ID --body 00000000-0000-0000-0000-00000000a900 --repo churn-mlops', check: (s) => ['AZURE_CLIENT_ID', 'AZURE_TENANT_ID', 'AZURE_SUBSCRIPTION_ID'].every((n) => ev(s, 'mlo.infra.gh.secret', (d) => d.name === n)) },
      { text: 'Create a branch, commit the Bicep file and the workflow, and push.', cli: 'git -C churn-mlops checkout -b add-ml-workspace && git -C churn-mlops add . && git -C churn-mlops commit -m "Add ML workspace deployment" && git -C churn-mlops push -u origin add-ml-workspace', check: (s) => ev(s, 'mlo.infra.git.commit', (d) => d.branch === 'add-ml-workspace') && ev(s, 'mlo.infra.git.push', (d) => d.branch === 'add-ml-workspace') },
      { text: 'Open a pull request and merge it. The merge to main starts the workflow.', cli: 'gh pr create --repo churn-mlops --title "Add ML workspace deployment" --body "Deploys mlw-churn-prod with Bicep" && gh pr merge 1 --repo churn-mlops --squash', check: (s) => ev(s, 'mlo.infra.gh.pr', (d) => d.n === 1) && ev(s, 'mlo.infra.gh.merge') && ev(s, 'mlo.infra.gh.run', (d) => d.conclusion === 'success') },
      { text: 'Look at the workflow runs and confirm the workspace exists.', cli: `gh run list --repo churn-mlops && az ml workspace show -n ${WS} -g ${RG}`, check: (s) => ev(s, 'mlo.infra.gh.runlist', (d) => d.count >= 1) && ev(s, 'mlo.infra.ws.show', (d) => d.name === WS && d.via === 'github-actions') },
    ],
    wrap: 'A workflow can sign in to Azure with OpenID Connect: the job asks GitHub for a short-lived token, Azure trusts it through a federated credential on a managed identity or app registration, and no password is stored. The client id, tenant id and subscription id are identifiers, not secrets. Put production behind an environment with required reviewers, trigger on main and the infra path, and deploy through pull requests. Keep code, YAML and Bicep in Git. Keep data and models out of Git: Azure Machine Learning tracks them as assets.',
  },

  /* ------------------------------------------------ lesson 8 */
  {
    id: 'mlo-infra-network', title: 'Lock a workspace down: private in, approved out', icon: '🔒', level: 'Intermediate', minutes: 15, start: 'shell',
    intro: 'The security team says the churn workspace must not be reachable from the internet and jobs must not call arbitrary hosts. Turn off public access, build a workspace with a managed virtual network, add the outbound rules it needs and run the posture check.',
    learn: ['Inbound: public network access and private endpoints', 'Managed virtual network isolation modes', 'Outbound rules: FQDN, private endpoint, service tag', 'Compute without a public IP'],
    topics: ['azure-ml-network-isolation'],
    setup: [MK_RG, MK_WS],
    tasks: [
      { text: 'Check the posture of the open workspace **mlw-churn-prod**.', cli: 'python infra_network_check.py --workspace mlw-churn-prod', check: (s) => ev(s, 'mlo.infra.netcheck', (d) => d.workspace === WS && d.public === 'Enabled' && !d.passed) },
      { text: 'Turn off **public network access** on it.', cli: `az ml workspace update -n ${WS} -g ${RG} --public-network-access Disabled`, check: (s) => ev(s, 'mlo.infra.ws.update', (d) => d.name === WS && d.pna === 'Disabled') },
      { text: 'Read **infra-workspace-managed-vnet.yml** and create **mlw-churn-iso** from it.', cli: `cat infra-workspace-managed-vnet.yml && az ml workspace create -f infra-workspace-managed-vnet.yml -g ${RG}`, check: (s) => viewed(s, 'infra-workspace-managed-vnet.yml') && ev(s, 'mlo.infra.workspace', (d) => d.name === 'mlw-churn-iso' && d.isolation === 'allow_only_approved_outbound' && d.pna === 'Disabled') },
      { text: 'Provision the managed network.', cli: `az ml workspace provision-network -n mlw-churn-iso -g ${RG}`, check: (s) => ev(s, 'mlo.infra.network.provision', (d) => d.name === 'mlw-churn-iso') },
      { text: 'Add a **private endpoint** outbound rule so jobs can reach the Contoso SQL server.', cli: `az ml workspace outbound-rule set --rule allow-sql --type private_endpoint --service-resource-id /subscriptions/00000000-0000-0000-0000-00000000a900/resourceGroups/rg-data/providers/Microsoft.Sql/servers/sql-contoso --subresource-target sqlServer -w mlw-churn-iso -g ${RG}`, check: (s) => ev(s, 'mlo.infra.network.rule', (d) => d.ws === 'mlw-churn-iso' && d.rule === 'allow-sql' && d.type === 'private_endpoint') },
      { text: 'Create a cluster in the isolated workspace with **no public IP**.', cli: `az ml compute create -n cpu-cluster --type amlcompute --size Standard_DS3_v2 --min-instances 0 --max-instances 4 --enable-node-public-ip false -w mlw-churn-iso -g ${RG}`, check: (s) => ev(s, 'mlo.infra.compute', (d) => d.ws === 'mlw-churn-iso' && d.publicIp === false) },
      { text: 'Run the posture check on **mlw-churn-iso**.', cli: 'python infra_network_check.py --workspace mlw-churn-iso', check: (s) => ev(s, 'mlo.infra.netcheck', (d) => d.workspace === 'mlw-churn-iso' && d.passed) },
    ],
    wrap: 'Network isolation has two directions. Inbound: turn off public network access and reach the workspace through a private endpoint in your own virtual network. Outbound: a managed virtual network can allow internet outbound or, stricter, allow only approved outbound, where you add rules for the FQDNs, private endpoints and service tags that jobs need. Compute joins the managed network automatically, but you turn off its public IP yourself. Choose the mode by what the data needs, and expect to add a rule when a job fails to reach a package index or a database.',
  },
];
