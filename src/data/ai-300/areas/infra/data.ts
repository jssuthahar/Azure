/**
 * AI-300 infra area: problem cards, exam-format items, games, comparisons and
 * service cards. Every item is ORIGINAL, written from the official skills
 * outline; none are real or recalled exam questions. Prices are illustrative
 * and shown in the learner's currency.
 */
import type { ProblemSolution } from '../../../az-900/problem-solution';
import type { FormatItem } from '../../../az-900/exam-items';
import type { SortSet, Riddle } from '../../../az-900/games';
import type { Comparison } from '../../../az-900/compare';
import type { Service } from '../../../az-900/services';

const ps = (problem: string, solution: string, tool: string, pairs: [string, string, string][]): ProblemSolution => ({ problem, solution, tool, pairs: pairs.map(([icon, pain, fix]) => ({ icon, pain, fix })) });

export const PROBLEMS: Record<string, ProblemSolution> = {
  'azure-ml-workspaces-and-datastores': ps('Notebooks, models and data links were scattered across laptops, and a storage account key was pasted into three scripts.', 'Give the team one Azure Machine Learning workspace and connect storage through datastores that use identity-based access.', 'Azure Machine Learning workspace and datastores', [['🏠', 'Work scattered everywhere', 'One workspace for jobs, models and assets'], ['🔑', 'An account key in scripts', 'An identity-based datastore with no secret'], ['🔎', 'Nobody knows who read the data', 'Storage logs that name the person or identity']]),
  'azure-ml-compute-targets': ps('A GPU box ran all weekend after a demo, and training queued for hours because everyone shared one VM.', 'Use a cluster that scales between zero and a maximum for jobs, and a stopped-by-default compute instance for notebooks.', 'Compute clusters, compute instances and serverless compute', [['💸', 'Idle VM still billed', 'Cluster with a minimum of 0 nodes'], ['⏳', 'One shared VM, a queue of jobs', 'A cluster that scales out per job'], ['🏷️', 'GPU cost too high', 'Low-priority nodes for restartable jobs']]),
  'azure-ml-workspace-identity-and-access': ps('A new data scientist could delete the cluster, and a job could not read data because it had no identity.', 'Give people the smallest built-in role and give the workspace and compute managed identities with roles on storage.', 'Azure RBAC roles and managed identities', [['🧪', 'Everyone is Contributor', 'AzureML Data Scientist for experiments'], ['🛠️', 'Nobody owns the bill', 'AzureML Compute Operator for compute'], ['🆔', 'Keys in job code', 'Managed identity with a storage role']]),
  'azure-ml-data-assets-and-environments': ps('A retrained model could not be reproduced because the data folder was overwritten and the packages had changed.', 'Register versioned data assets and pin the packages in an environment, and ask for both by name and version.', 'Data assets and environments', [['📦', 'Data overwritten in place', 'A new data asset version each time'], ['🐳', '"Works on my machine"', 'An environment with a pinned image and conda file'], ['❓', 'Paths typed into code', 'azureml:churn-train:2 resolved by the workspace']]),
  'azure-ml-components-and-registries': ps('Two teams each kept their own copy of the data-prep step, and the copies drifted. The EU workspace could not see the US one.', 'Package the step as a component and publish it to a registry that replicates across regions.', 'Components and Azure Machine Learning registries', [['🧩', 'Copy-pasted pipeline code', 'One component with named inputs and outputs'], ['🌍', 'Assets stuck in one workspace', 'A registry shared across workspaces and regions'], ['🔖', 'Which version did we run?', 'Versioned components referenced by id']]),
  'deploy-azure-ml-with-bicep-and-cli': ps('Production was built by clicking, and nobody could rebuild it when the region had a problem.', 'Describe the workspace in Bicep, preview with what-if, deploy, and create what is inside with az ml and YAML.', 'Bicep, Azure CLI and the ml extension', [['🖱️', 'Portal-only setup', 'A Bicep file kept in Git'], ['🔍', 'Surprises on deploy', 'what-if before every create'], ['🔁', 'Dev and prod drift', 'The same files with different parameters']]),
  'azure-ml-github-actions-and-git': ps('The deployment pipeline broke on Monday because the service principal secret expired, and a 2 GB CSV landed in Git history.', 'Sign in from GitHub Actions with OIDC, protect production with an environment, and keep data and models out of Git.', 'GitHub Actions with OIDC, and Git', [['🔑', 'Expiring client secret', 'OIDC with a federated credential'], ['✋', 'Anyone can deploy to prod', 'An environment with required reviewers'], ['🌿', 'Large files in history', '.gitignore plus data and models as assets']]),
  'azure-ml-network-isolation': ps('The security review failed the workspace: it was open to the internet and jobs could call any host.', 'Turn public access off, add a private endpoint, and use a managed virtual network that allows only approved outbound traffic.', 'Private endpoints and managed virtual network isolation', [['🌐', 'Open to the internet', 'Public network access disabled'], ['🔒', 'Team still needs access', 'A private endpoint in your virtual network'], ['🚪', 'Jobs call any host', 'Approved outbound rules only']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'yesno', id: 'mlo-xi-yn-workspace', domain: 1, objective: '1.1.1', statements: [
    { text: 'A new Azure Machine Learning workspace is created together with a storage account, a key vault and Application Insights.', answer: true },
    { text: 'Every workspace needs a container registry to exist before it can be created.', answer: false },
    { text: 'The workspace is the top-level resource that holds jobs, models, data assets and endpoints.', answer: true },
  ], explanation: 'The workspace comes with **storage**, a **key vault** and **Application Insights**. The **container registry** is created later, when an environment image is first built. The workspace is where jobs, models, assets and endpoints are tracked.' },
  { kind: 'match', id: 'mlo-xi-match-datastore', domain: 1, objective: '1.1.2', question: 'Match each need to the storage type the datastore should point to.', itemsLabel: 'Storage types', items: ['Azure Blob Storage', 'Azure Data Lake Storage Gen2', 'Azure Files'], targets: [
    { text: 'Large analytics data organised in folders with a hierarchical namespace', answer: 1 },
    { text: 'A shared file share that tools mount like a network drive', answer: 2 },
    { text: 'General object storage for training files and model artifacts', answer: 0 },
  ], explanation: '**ADLS Gen2** adds a hierarchical namespace for analytics data. **Azure Files** is an SMB file share. **Blob** is general object storage and is what the default workspace datastore uses.' },
  { kind: 'dropdown', id: 'mlo-xi-dd-compute', domain: 1, objective: '1.1.3', question: 'Complete the statements about compute.', parts: [
    'To stop paying for a compute cluster while no jobs run, set its minimum number of nodes to ',
    { options: ['0', '1', 'its maximum', 'the number of data scientists'], answer: 0 },
    '. A personal notebook machine for one user is a ',
    { options: ['compute instance', 'compute cluster', 'registry', 'datastore'], answer: 0 },
    '.',
  ], explanation: 'A cluster with **0 minimum nodes** scales to nothing when idle. A **compute instance** is a single-user workstation, so stop it when you finish.' },
  { kind: 'match', id: 'mlo-xi-match-compute', domain: 1, objective: '1.1.3', question: 'Match each requirement to the compute option.', itemsLabel: 'Compute options', items: ['Compute instance', 'Compute cluster', 'Attached Kubernetes cluster', 'Serverless compute'], targets: [
    { text: 'Run a training job without creating or managing any compute resource first', answer: 3 },
    { text: 'Scale out to several nodes for a job and back to zero when idle', answer: 1 },
    { text: 'Run jobs on an AKS cluster that the platform team already operates', answer: 2 },
    { text: 'A single data scientist needs a Jupyter environment that is theirs', answer: 0 },
  ], explanation: '**Serverless** needs nothing created. A **cluster** scales out and back. **Attached Kubernetes** reuses a cluster you operate. A **compute instance** is a personal dev machine.' },
  { kind: 'yesno', id: 'mlo-xi-yn-access', domain: 1, objective: '1.1.4', statements: [
    { text: 'A user with the AzureML Data Scientist role can create and delete compute clusters.', answer: false },
    { text: 'A workspace managed identity can be given a role on a storage account so jobs read data without a key.', answer: true },
    { text: 'Workspace roles alone let a person read data through an identity-based datastore.', answer: false },
  ], explanation: '**Data Scientist** can run experiments but not manage compute or the workspace. A **managed identity** with a storage role removes the need for keys. Reading data through an **identity-based datastore** also needs a **Storage Blob Data** role on the storage account.' },
  { kind: 'dropdown', id: 'mlo-xi-dd-assets', domain: 1, objective: '1.2.1', question: 'Complete the statements about data assets.', parts: [
    'A data asset that points to a single CSV file has the type ',
    { options: ['uri_file', 'uri_folder', 'mltable', 'datastore'], answer: 0 },
    '. To correct data that an existing asset version points to, you create ',
    { options: ['a new version', 'a patch on the same version', 'a new datastore', 'a new workspace'], answer: 0 },
    '.',
  ], explanation: '`uri_file` is one file, `uri_folder` a folder and `mltable` tabular data with a schema. **Versions are immutable**, so a change is a new version.' },
  { kind: 'yesno', id: 'mlo-xi-yn-env', domain: 1, objective: '1.2.2', statements: [
    { text: 'A curated environment is maintained by Microsoft and can be used without building your own image.', answer: true },
    { text: 'A custom environment can be defined from a base Docker image plus a conda file.', answer: true },
    { text: 'Changing the packages in an environment version updates every job that already ran.', answer: false },
  ], explanation: '**Curated** environments are ready to use. A **custom** one uses a base image and a conda file. Versions are fixed, so a past job keeps the packages it ran with.' },
  { kind: 'order', id: 'mlo-xi-order-registry', domain: 1, objective: '1.2.4', question: 'A component must be shared with a workspace in another region. Which four actions should you perform in order?', actions: ['Create a registry that replicates to both regions', 'Publish the environment the component uses to the registry', 'Publish the component to the registry, referencing the registry environment', 'Reference the registry component from a job in the other workspace', 'Copy the YAML file to the other workspace by email'], answer: [0, 1, 2, 3], explanation: 'Create the **registry** with both regions, publish the **environment** first because registry assets can use only registry assets, publish the **component**, then **use** it. Emailing a file creates a copy nobody owns.' },
  { kind: 'dropdown', id: 'mlo-xi-dd-components', domain: 1, objective: '1.2.3', question: 'Complete the statements about components.', parts: [
    'A component is defined in a ',
    { options: ['YAML file', 'Docker image only', 'notebook output', 'role assignment'], answer: 0 },
    ' and declares named inputs, outputs, code, an environment and a command, so it can be reused as a step in a ',
    { options: ['pipeline', 'datastore', 'private endpoint', 'budget'], answer: 0 },
    '.',
  ], explanation: 'A **component** is a reusable step defined in **YAML**. Pipelines connect components by their inputs and outputs.' },
  { kind: 'yesno', id: 'mlo-xi-yn-bicep', domain: 1, objective: '1.3.2', statements: [
    { text: 'Running az deployment group what-if shows the changes a Bicep deployment would make without applying them.', answer: true },
    { text: 'A Bicep deployment in incremental mode deletes resources in the group that are not in the file.', answer: false },
    { text: 'Compute, datastores and components inside a workspace can be created with az ml and YAML files.', answer: true },
  ], explanation: '**what-if** previews. **Incremental** mode leaves other resources alone (complete mode is the one that deletes). The `az ml` commands with YAML create assets inside a workspace.' },
  { kind: 'match', id: 'mlo-xi-match-gh', domain: 1, objective: '1.3.1', question: 'Match each problem to the control that solves it.', itemsLabel: 'Controls', items: ['OIDC with a federated credential', 'An environment with required reviewers', 'A .gitignore for data and model files', 'A pull request with a what-if check'], targets: [
    { text: 'A pipeline secret expires every few months and sometimes leaks', answer: 0 },
    { text: 'Production deployments need a person to approve them', answer: 1 },
    { text: 'Large training files keep ending up in the repository history', answer: 2 },
    { text: 'Reviewers want to see what an infrastructure change will do', answer: 3 },
  ], explanation: '**OIDC** removes the stored secret. An **environment** can require reviewers. A **.gitignore** keeps data and models out of Git. A **what-if** check on the pull request shows the effect.' },
  { kind: 'yesno', id: 'mlo-xi-yn-network', domain: 1, objective: '1.3.4', statements: [
    { text: 'Disabling public network access makes the workspace endpoint unreachable from the internet.', answer: true },
    { text: 'A private endpoint gives the workspace a private IP address in your virtual network.', answer: true },
    { text: 'With allow only approved outbound, jobs can still reach any internet host.', answer: false },
  ], explanation: 'Public access **off** closes the inbound door. A **private endpoint** gives your network a way in. **Approved outbound** blocks hosts you have not allowed with a rule.' },
];

export const SORT: SortSet[] = [
  {
    id: 'mlo-infra-which-compute', title: 'Which compute fits?', icon: '🖥️', intro: 'Pick the Azure Machine Learning compute option for each need.', topic: 'azure-ml-compute-targets',
    buckets: ['Compute instance', 'Compute cluster', 'Serverless compute', 'Attached Kubernetes'],
    items: [
      { text: 'A data scientist explores data in a notebook all day', bucket: 0, why: 'A personal development workstation.' },
      { text: 'Training must scale to four nodes and back to zero', bucket: 1, why: 'A cluster scales between its minimum and maximum.' },
      { text: 'A nightly job on cheap nodes that can restart if reclaimed', bucket: 1, why: 'Low-priority nodes in a cluster fit restartable work.' },
      { text: 'A one-off job and nobody wants to create compute first', bucket: 2, why: 'Serverless: choose a size in the job.' },
      { text: 'The platform team already runs AKS for ML and wants to reuse it', bucket: 3, why: 'Attach the cluster; you operate it.' },
      { text: 'A teammate needs a machine that is only theirs and stops at night', bucket: 0, why: 'A compute instance with idle shutdown or a schedule.' },
    ],
  },
  {
    id: 'mlo-infra-which-asset', title: 'Which asset or tool?', icon: '🧰', intro: 'Pick the workspace feature that solves each problem.', topic: 'azure-ml-data-assets-and-environments',
    buckets: ['Data asset', 'Environment', 'Component', 'Registry'],
    items: [
      { text: 'Re-run last month\'s training on exactly the same rows', bucket: 0, why: 'An older data asset version is immutable.' },
      { text: 'Make sure every node uses scikit-learn 1.5.1', bucket: 1, why: 'The environment pins the packages.' },
      { text: 'Reuse the same data-prep step in three pipelines', bucket: 2, why: 'A component is a reusable pipeline step.' },
      { text: 'Share that step with a workspace in another region', bucket: 3, why: 'A registry replicates assets across regions.' },
      { text: 'Give a folder of images a name and version', bucket: 0, why: 'A uri_folder data asset.' },
      { text: 'Use a Microsoft-maintained image with common ML libraries', bucket: 1, why: 'A curated environment.' },
    ],
  },
];

export const RIDDLES: Riddle[] = [
  { answer: 'Azure Machine Learning workspace', topic: 'azure-ml-workspaces-and-datastores', clues: ['I am the top-level place for a team\'s machine learning work.', 'I arrive with a storage account, a key vault and Application Insights.', 'Jobs, models, data assets and endpoints all hang off me.'] },
  { answer: 'Datastore', topic: 'azure-ml-workspaces-and-datastores', clues: ['I am a saved connection, not the data itself.', 'I can point to Blob, ADLS Gen2 or Azure Files.', 'I can use your identity instead of a stored key.'] },
  { answer: 'Compute cluster', topic: 'azure-ml-compute-targets', clues: ['I grow when jobs arrive and shrink when they leave.', 'Set my minimum to zero and I cost nothing while idle.', 'Low-priority nodes can make me cheaper.'] },
  { answer: 'Registry', topic: 'azure-ml-components-and-registries', clues: ['I sit outside every workspace.', 'I copy my assets to the regions you list.', 'Teams use my components and environments from different workspaces.'] },
  { answer: 'Managed virtual network', topic: 'azure-ml-network-isolation', clues: ['Azure Machine Learning creates and runs me for the workspace.', 'In approved-outbound mode I block every host you did not allow.', 'I am where FQDN, private endpoint and service tag rules live.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'azure-ml-compute-options-compared',
    title: 'Azure Machine Learning Compute: Instance, Cluster, Serverless and Kubernetes',
    seoTitle: 'Azure ML Compute Instance vs Cluster vs Serverless | AI-300',
    description: 'When to use a compute instance, a compute cluster, serverless compute or attached Kubernetes in Azure Machine Learning: who it is for, how it scales and who runs it.',
    answer: 'A **compute instance** is one person\'s development machine. A **compute cluster** scales between a minimum and a maximum for jobs and can go to zero. **Serverless compute** needs nothing created: you choose a size in the job. **Kubernetes compute** is a cluster you attach and run yourself.',
    cols: ['Compute instance', 'Compute cluster', 'Serverless compute', 'Attached Kubernetes'],
    rows: [
      ['Made for', 'One user\'s notebooks and dev', 'Training and batch jobs', 'Jobs without any setup', 'Teams that already run AKS or Arc'],
      ['Scales', 'No (one VM)', 'Min to max nodes, can reach 0', 'Managed for you per job', 'Your cluster autoscaler'],
      ['Who manages the machines', 'Azure Machine Learning', 'Azure Machine Learning', 'Azure Machine Learning', 'You'],
      ['Cost control', 'Stop it or set idle shutdown', 'Minimum nodes 0, idle time, low priority', 'Pay while the job runs', 'Your cluster bill'],
      ['Typical use', 'Explore data in a notebook', 'Nightly retraining', 'A quick experiment', 'Shared platform cluster'],
    ],
    pick: [['Compute instance', 'a person needs a personal workstation'], ['Compute cluster', 'jobs should scale out and go back to zero'], ['Serverless compute', 'you want to run a job without creating anything'], ['Attached Kubernetes', 'the platform team already operates the cluster']],
    examTip: '"Scale to zero when idle" is a **cluster with minimum nodes 0**. "No compute to create or manage" is **serverless**. "Existing AKS cluster" is **attached Kubernetes**. "One user, notebooks" is a **compute instance**.',
    sim: { mode: 'mloinfra', start: 1, tour: 'mlo-infra-compute', intro: 'Run a job on each compute type.' },
    lessons: ['azure-ml-compute-targets'],
    faq: [['Can a compute instance scale out to many nodes?', 'No. It is a single VM for one user. Use a cluster for jobs that need several nodes.'], ['Does serverless compute need quota?', 'It still runs on VMs, so it uses quota for the size you ask for, but you don\'t create or manage a compute resource.']],
  },
  {
    slug: 'datastore-identity-vs-credential-access',
    title: 'Datastore Access: Identity-Based vs Credential-Based',
    seoTitle: 'Identity-Based vs Credential-Based Datastore | AI-300',
    description: 'How an Azure Machine Learning datastore reads storage: with the signed-in identity or with an account key or SAS token kept in the workspace key vault.',
    answer: 'An **identity-based** datastore reads storage as the person or the compute identity, so it needs a **Storage Blob Data** role and stores no secret. A **credential-based** datastore keeps an **account key, SAS token or service principal** in the workspace key vault and uses it for everyone.',
    cols: ['Identity-based', 'Credential-based'],
    rows: [
      ['Secret stored', 'None', 'Key or token in the workspace key vault'],
      ['Who storage sees', 'The person or identity that read the data', 'The shared credential'],
      ['What you must grant', 'A Storage Blob Data role on the storage account', 'Nothing per person; the secret does the work'],
      ['Rotation', 'Nothing to rotate', 'Keys and tokens need rotating'],
      ['Best for', 'Production and anything audited', 'Quick starts and sources that only offer keys'],
    ],
    pick: [['Identity-based', 'you want least privilege and an audit trail'], ['Credential-based', 'a source offers only keys or a short-lived SAS is acceptable']],
    examTip: '"No secret to store, audit who read the data" is **identity-based**. "403 on an identity-based datastore" means a **missing Storage Blob Data role**.',
    sim: { mode: 'mloinfra', start: 0, tour: 'mlo-infra-workspace', intro: 'Read through each kind of datastore.' },
    lessons: ['azure-ml-workspaces-and-datastores', 'azure-ml-workspace-identity-and-access'],
    faq: [['Where is a datastore key kept?', 'In the key vault that was created with the workspace. Treat access to that vault as access to the key.'], ['Can I switch a datastore later?', 'Yes. You can create the datastore again with different credentials settings; assets that reference it by name keep working.']],
  },
  {
    slug: 'azure-ml-workspace-vs-registry-assets',
    title: 'Workspace Assets vs Registry Assets in Azure Machine Learning',
    seoTitle: 'Workspace vs Registry Assets in Azure ML | AI-300',
    description: 'Where components, environments and models live: inside one workspace or in a registry shared across workspaces and regions, and the rules that follow.',
    answer: 'Assets created in a **workspace** belong to that workspace. A **registry** is separate from any workspace, **replicates** to the regions you choose and lets many workspaces use the same versions. **Registry assets can depend only on other registry assets.**',
    cols: ['Workspace', 'Registry'],
    rows: [
      ['Scope', 'One workspace', 'Any workspace with access'],
      ['Regions', 'The workspace\'s region', 'Replicated to the regions you list'],
      ['Has compute and jobs', 'Yes', 'No: it only stores assets'],
      ['Can use workspace assets', 'Yes', 'No: only other registry assets'],
      ['Typical use', 'Development and experiments', 'Approved, shared building blocks'],
    ],
    pick: [['Workspace', 'a team is developing and experimenting'], ['Registry', 'the same asset must run in dev, test and prod, or in several regions']],
    examTip: '"Share a component across workspaces or regions" is a **registry**. A registry component that fails because of its environment needs a **registry environment**.',
    sim: { mode: 'mloinfra', start: 4, tour: 'mlo-infra-registry', intro: 'Publish a component and use it from another workspace.' },
    lessons: ['azure-ml-components-and-registries'],
    faq: [['Do I need a registry for one workspace?', 'No. A registry pays off when more than one workspace, team or region needs the same assets.'], ['Can I run jobs in a registry?', 'No. A registry holds assets only. Jobs always run in a workspace.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'azure-ml-workspace', name: 'Azure Machine Learning workspace', cat: 'AI platform', icon: '🏠', model: 'ML platform', what: 'The top-level resource for machine learning work. It tracks jobs, models, data assets, environments, components and endpoints, and is created with a storage account, a key vault and Application Insights.', use: ['One shared home for a team\'s experiments and assets', 'Tracking runs with MLflow', 'Governing access with roles and managed identities'], avoid: ['A single quick prompt test that a Foundry playground covers'], feel: 3, price: 'The workspace itself has no charge; you pay for the compute, storage and other resources it uses (illustrative)', sim: { mode: 'mloinfra', start: 0, tour: 'mlo-infra-workspace', intro: 'Read through an identity-based datastore.' }, similar: ['azure-ml-registry', 'azure-ml-compute-cluster'], aws: 'Amazon SageMaker domain', lesson: 'azure-ml-workspaces-and-datastores' },
  { slug: 'azure-ml-compute-cluster', name: 'Azure Machine Learning compute cluster', cat: 'AI platform', icon: '🖥️', model: 'Autoscaling compute', what: 'A managed set of VMs that scales between a minimum and a maximum number of nodes for training and batch jobs, and scales to zero when idle. Low-priority nodes are cheaper and can be reclaimed.', use: ['Training and sweep jobs that need several nodes', 'Scheduled retraining', 'Cheaper runs on low-priority nodes'], avoid: ['Interactive notebook work (use a compute instance)'], feel: 2, price: 'Pay for the VMs while nodes run; none at zero nodes (illustrative)', sim: { mode: 'mloinfra', start: 1, tour: 'mlo-infra-compute', intro: 'Scale a cluster from zero.' }, similar: ['azure-ml-workspace'], aws: 'SageMaker training jobs', lesson: 'azure-ml-compute-targets', compare: 'azure-ml-compute-options-compared' },
  { slug: 'azure-ml-registry', name: 'Azure Machine Learning registry', cat: 'AI platform', icon: '🏛️', model: 'Shared asset store', what: 'A resource outside any workspace that stores components, environments, models and data for sharing. It replicates to the regions you pick, so workspaces in different regions use the same versions.', use: ['Sharing approved components across teams', 'Promoting assets from dev to prod workspaces', 'Multi-region training and deployment'], avoid: ['A single workspace with one team and no sharing'], feel: 2, price: 'No registry fee itself; you pay for the storage and replication of the assets (illustrative)', sim: { mode: 'mloinfra', start: 4, tour: 'mlo-infra-registry', intro: 'Publish and reuse a component.' }, similar: ['azure-ml-workspace'], aws: 'SageMaker Model Registry', lesson: 'azure-ml-components-and-registries', compare: 'azure-ml-workspace-vs-registry-assets' },
  { slug: 'azure-ml-managed-network', name: 'Azure Machine Learning managed virtual network', cat: 'Networking', icon: '🛡️', model: 'Managed isolation', what: 'A virtual network that Azure Machine Learning creates and manages for a workspace. It can allow internet outbound or only approved outbound traffic, with rules for FQDNs, private endpoints and service tags.', use: ['Blocking data exfiltration from jobs', 'Meeting a security review without running your own network', 'Compute with no public IP'], avoid: ['Cases that need your own custom virtual network design and firewall (use a customer-managed network)'], feel: 3, price: 'Outbound private endpoints and FQDN rules (which use a firewall) add cost (illustrative)', sim: { mode: 'mloinfra', start: 7, tour: 'mlo-infra-network', intro: 'Try an approved and an unknown outbound call.' }, similar: ['azure-ml-workspace'], aws: 'SageMaker VPC-only mode', lesson: 'azure-ml-network-isolation' },
];
