import type { SceneSpec } from '@msdevbuild/config/scenes';

/**
 * AI-300 deploy: stick-figure scenes keyed ai-300/ml-model-lifecycle-and-operations/<lesson slug>.
 * They use the shared templates (see ../ai-500.ts) filled with each lesson's own words. Labels stay 1 to 4 words.
 */
const ML = 'ai-300/ml-model-lifecycle-and-operations/';

export const SCENES: Record<string, SceneSpec> = {
  [`${ML}register-mlflow-models-with-feature-specs`]: { template: 'stack', data: { title: 'Model folder', layers: ['MLmodel file', 'Model + env', 'Feature spec', 'Version 2'] }, caption: 'A registered model is a labelled box: the model, its recipe for inputs, the list of features it needs and a version number.' },
  [`${ML}responsible-ai-dashboard-and-model-lifecycle`]: { template: 'checklist', data: { title: 'Before release', items: ['Error analysis', 'Fairness check', 'Explain a case', 'Tag and archive'] }, caption: 'Check where the model fails, who it treats differently and why, then record the decision and retire the old version.' },
  [`${ML}managed-online-and-batch-endpoints`]: { template: 'router', data: { hub: 'Model', targets: ['Online endpoint', 'Batch endpoint', 'Notebook'], tags: ['one answer now', 'millions overnight', 'one-off'] }, caption: 'Same model, two doors: a quick answer for each customer, or a big pile scored overnight.' },
  [`${ML}test-and-troubleshoot-ml-endpoints`]: { template: 'flow', data: { steps: ['Deploy fails', 'Read logs', 'Fix package', 'Test by name'], item: 'green' }, caption: 'When a deployment fails, read the logs, fix the cause, and test it by name before anyone depends on it.' },
  [`${ML}safe-rollout-and-rollback-for-ml-endpoints`]: { template: 'lever', data: { machine: 'Traffic to green', from: '0% (mirror 10%)', to: '100% promoted' }, caption: 'Turn the dial slowly. Watch a copy first, then a few customers, and turn it back if anything looks wrong.' },
  [`${ML}ml-data-drift-and-model-monitoring`]: { template: 'compare', data: { a: { title: 'Training data', note: 'what it learned' }, b: { title: 'Today\'s data', note: 'what it sees' }, pick: 'both', verdict: 'Watch the gap' }, caption: 'A model learned from yesterday. The monitor keeps comparing today\'s requests with what it learned from.' },
  [`${ML}retraining-triggers-and-alerts`]: { template: 'gate', data: { gate: 'Trigger rule', good: 'Drift twice', bad: 'One noisy day', target: 'Retrain' }, caption: 'Only a lasting problem should wake the retraining pipeline. A one-day blip just sends a message.' },
};
