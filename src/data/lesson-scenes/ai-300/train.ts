import type { SceneSpec } from '@msdevbuild/config/scenes';

/** AI-300 train: stick-figure scenes keyed ai-300/ml-model-lifecycle-and-operations/<lesson slug>. See ../ai-500.ts for the templates in use. */
const M = 'ai-300/ml-model-lifecycle-and-operations/';

export const SCENES: Record<string, SceneSpec> = {
  [`${M}mlflow-experiment-tracking-and-job-comparison`]: { template: 'store', data: { box: 'Run history', item: 'auc = 0.914', op: 'both' }, caption: 'Every run writes its settings and scores into one shared notebook, so you can look them up and compare later.' },
  [`${M}notebooks-and-training-script-jobs`]: { template: 'lever', data: { machine: 'Repeatable', from: 'Notebook', to: 'Command job' }, caption: 'A notebook is a scratch pad for ideas. A job is the same idea written down so anyone can run it again.' },
  [`${M}automated-ml-in-azure-ml`]: { template: 'belt', data: { items: ['Logistic', 'LightGBM', 'Forest'], code: 'try(algo)', var: 'algo', out: 'score for {x}' }, caption: 'A conveyor belt of algorithms: each one gets tried, scored and ranked, so you pick from the top of the list.' },
  [`${M}hyperparameter-tuning-with-sweep-jobs`]: { template: 'compare', data: { a: { title: 'Grid', note: 'every combo' }, b: { title: 'Random', note: 'a sample' }, pick: 'b', verdict: 'Sample first' }, caption: 'Tasting every dish on the menu takes all night. Tasting a handful, then narrowing down, finds a good one faster.' },
  [`${M}distributed-training-for-deep-learning`]: { template: 'router', data: { hub: 'Training job', targets: ['GPU 1', 'GPU 2', 'GPU 3'], tags: ['batch 1', 'batch 2', 'batch 3'] }, caption: 'One big pile of homework, split between several friends who share their answers at the end.' },
  [`${M}azure-ml-training-pipelines`]: { template: 'flow', data: { steps: ['Prep', 'Train', 'Evaluate', 'Model'], item: 'churn data' }, caption: 'An assembly line: each station does one job, and a station that has nothing new to do gets skipped.' },
};
