import type { SceneSpec } from '@msdevbuild/config/scenes';

/** AI-300 infra: stick-figure scenes keyed ai-300/mlops-infrastructure/<lesson slug>. See ../ai-500.ts for the templates in use. */
const M = 'ai-300/mlops-infrastructure/';

export const SCENES: Record<string, SceneSpec> = {
  [`${M}azure-ml-workspaces-and-datastores`]: { template: 'router', data: { hub: 'Workspace', targets: ['Blob', 'Data Lake', 'File share'], tags: ['train data', 'raw events', 'reports'] }, caption: 'The workspace is the team\u2019s home. Datastores are the labelled doors to the storage next door.' },
  [`${M}azure-ml-compute-targets`]: { template: 'lever', data: { machine: 'Cluster nodes', from: '0 nodes', to: '4 nodes' }, caption: 'A cluster grows when a job arrives and shrinks back to zero, so nobody pays for an empty room.' },
  [`${M}azure-ml-workspace-identity-and-access`]: { template: 'gate', data: { gate: 'Role check', good: 'Data Scientist', bad: 'New cluster', target: 'Workspace' }, caption: 'A data scientist can run experiments. Creating compute needs a different badge.' },
  [`${M}azure-ml-data-assets-and-environments`]: { template: 'stack', data: { title: 'A reproducible run', layers: ['Data asset v2', 'Environment v1', 'Code', 'Job'] }, caption: 'Pin the data, the packages and the code, and any run can be repeated later.' },
  [`${M}azure-ml-components-and-registries`]: { template: 'router', data: { hub: 'Registry', targets: ['Dev workspace', 'Prod workspace', 'EU workspace'], tags: ['component', 'component', 'component'] }, caption: 'Publish a component once and every workspace, in any region, pulls the same version.' },
  [`${M}deploy-azure-ml-with-bicep-and-cli`]: { template: 'flow', data: { steps: ['Bicep file', 'what-if', 'Deploy', 'az ml YAML'], item: 'workspace' }, caption: 'Write it, preview it, deploy it, then fill it. The same files rebuild the setup anywhere.' },
  [`${M}azure-ml-github-actions-and-git`]: { template: 'flow', data: { steps: ['Pull request', 'Review', 'OIDC login', 'Deploy'], item: 'change' }, caption: 'A change is reviewed, then GitHub proves who it is with a short-lived token. No password is saved.' },
  [`${M}azure-ml-network-isolation`]: { template: 'gate', data: { gate: 'Private endpoint', good: 'Team on VPN', bad: 'Internet scanner', target: 'Workspace' }, caption: 'Public access is off. Only people inside the private network get through the door.' },
};
