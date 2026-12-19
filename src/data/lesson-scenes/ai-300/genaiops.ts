import type { SceneSpec } from '@msdevbuild/config/scenes';

/** AI-300 genaiops: stick-figure scenes keyed ai-300/genaiops-infrastructure/<lesson slug>. See ../ai-500.ts for the templates in use. */
const G = 'ai-300/genaiops-infrastructure/';

export const SCENES: Record<string, SceneSpec> = {
  [`${G}foundry-resources-and-project-environments`]: { template: 'stack', data: { title: 'Foundry resource', layers: ['Dev project', 'Test project', 'Prod project', 'Shared models'] }, caption: 'One building, three rooms: dev, test and prod each get their own room, and they share the same toolbox.' },
  [`${G}foundry-managed-identity-and-rbac`]: { template: 'gate', data: { gate: 'Role check', good: 'App identity', bad: 'Leaked key', target: 'Model' }, caption: 'The app shows its own badge and the role says what it may do. A key is a spare badge anyone can copy.' },
  [`${G}foundry-private-networking`]: { template: 'gate', data: { gate: 'Private door', good: 'Our app', bad: 'Internet caller', target: 'Foundry' }, caption: 'The front door to the internet is locked. Our app walks in through a private door inside our own network.' },
  [`${G}deploy-foundry-with-bicep-and-cli`]: { template: 'flow', data: { steps: ['Bicep file', 'what-if', 'Deploy', 'Same setup'], item: 'plan' }, caption: 'Write the plan once, check what it will do, then build it the same way every time.' },
  [`${G}foundation-model-deployment-options`]: { template: 'compare', data: { a: { title: 'Serverless', note: 'pay per token' }, b: { title: 'Managed compute', note: 'pay per hour' }, pick: 'a', verdict: 'Serverless unless you must host' }, caption: 'Taxi or your own car: a taxi bills the ride, your car bills every hour it sits in the garage.' },
  [`${G}foundation-model-versioning-and-ptu`]: { template: 'lever', data: { machine: 'Capacity', from: 'Pay per token', to: 'Reserved PTUs' }, caption: 'Steady crowd all day? Reserve seats. A few visitors now and then? Pay for what you use.' },
  [`${G}prompt-design-and-variants`]: { template: 'checklist', data: { title: 'A good prompt', items: ['Role', 'Rules', 'Output format', 'Context'] }, caption: 'Tell the model who it is, what it must not do, what shape the answer takes and what facts to use.' },
  [`${G}prompt-version-control-with-git`]: { template: 'flow', data: { steps: ['Branch', 'Pull request', 'Merge', 'Tag v1.3'], item: 'prompt' }, caption: 'A prompt change travels the same road as code: a safe branch, a review, a merge and a named release.' },
};
