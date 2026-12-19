/**
 * AI-300 train area: problem cards, exam-format items, games, comparisons and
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
  'mlflow-experiment-tracking-and-job-comparison': ps('Four people trained the churn model this week. Nobody can say which settings gave the best score, because the numbers were printed to a console and lost.', 'Log parameters and metrics to MLflow from every run, under the same metric names, then compare the jobs in the studio.', 'MLflow tracking in Azure Machine Learning', [['🖨️', 'Scores only printed to the console', 'mlflow.log_metric with one name per metric'], ['🤷', 'No record of which parameters were used', 'autolog saves the parameters with the run'], ['📊', 'Runs compared by hand in a spreadsheet', 'Select jobs and use Compare, or mlflow.search_runs']]),
  'notebooks-and-training-script-jobs': ps('A data scientist re-runs a notebook every Friday by hand. It works on her compute instance, and nobody else can repeat it.', 'Move the training code into a script and submit it as a command job with a recorded environment, inputs and compute.', 'Notebooks, training scripts and command jobs', [['📓', 'Work lives in notebook cells', 'A training script in the repo'], ['🧪', 'The environment is whatever is installed', 'A registered environment named in the job'], ['🔁', 'No way to rerun with another input', 'az ml job create with --set']]),
  'automated-ml-in-azure-ml': ps('The team needs a churn baseline by Friday and hasn\'t decided which algorithm to use.', 'Run an automated ML job with a task, a primary metric, MLTable data and limits, then read the ranked models.', 'Automated ML in Azure Machine Learning', [['🧰', 'Trying algorithms one by one', 'AutoML tries many and ranks them'], ['⏱️', 'A search that could run all week', 'Limits: max trials, timeout, early termination'], ['💡', 'A black-box best model', 'Explain best model gives feature importance']]),
  'hyperparameter-tuning-with-sweep-jobs': ps('The learning rate and tree depth were guessed once and never tuned, and a grid over everything would cost too much compute.', 'Run a sweep job with a search space, a sampling algorithm, an objective and an early termination policy.', 'Sweep jobs with sampling and early termination', [['🎲', 'Settings picked by hand', 'A search space with random or Bayesian sampling'], ['💸', 'Weak trials run to the end', 'A Bandit or median stopping policy'], ['🏷️', 'The sweep fails on a metric name', 'Match the primary metric to what MLflow logs']]),
  'distributed-training-for-deep-learning': ps('A neural network takes eight hours on one GPU, so the team can only try one idea a day.', 'Add a PyTorch distribution to the command job, with one process per GPU across several nodes, and save checkpoints.', 'Distributed command jobs on GPU clusters', [['🐢', 'One GPU is the bottleneck', 'instance_count and process_count_per_instance'], ['💥', 'A preempted node loses the whole run', 'Checkpoints in the job outputs'], ['🧮', 'Unsure how many processes will start', 'World size = nodes x processes']]),
  'azure-ml-training-pipelines': ps('Data prep, training and evaluation live in one long script. Changing a model setting reruns the slow prep step too.', 'Split the work into components and connect them in a pipeline job so unchanged steps are reused.', 'Pipeline jobs built from components', [['🧱', 'One long script does everything', 'Reusable components for each step'], ['♻️', 'Prep reruns on every change', 'Step reuse when code and inputs are the same'], ['🧩', 'Other teams copy and paste the code', 'Versioned components shared through the workspace']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'yesno', id: 'mlo-xt-yn-mlflow', domain: 2, objective: '2.1.1', statements: [
    { text: 'An Azure Machine Learning workspace can act as an MLflow tracking server, so jobs log to it with the MLflow API.', answer: true },
    { text: 'A value that the training script only prints to the console is stored on the run and can be compared later.', answer: false },
    { text: 'mlflow.autolog() can record parameters, common metrics and the trained model without a separate call for each.', answer: true },
  ], explanation: 'The workspace is **MLflow-compatible**, so MLflow calls from a job log to its experiment. A printed value is gone when the job ends, so log it with **mlflow.log_metric**. **autolog** captures parameters, common metrics and the model automatically.' },
  { kind: 'dropdown', id: 'mlo-xt-dd-compare', domain: 2, objective: '2.1.8', question: 'Complete the statements about comparing the performance of jobs.', parts: [
    'To find the best of several runs in code, call ',
    { options: ['mlflow.search_runs with a sort on a metric', 'az ml job cancel', 'az ml compute list', 'mlflow.set_tracking_uri with the job name'], answer: 0 },
    '. For the comparison to be meaningful, every run must log its metric with ',
    { options: ['the same metric name', 'a different name per developer', 'a name that starts with the job id', 'no name, only a value'], answer: 0 },
    '.',
  ], explanation: '**mlflow.search_runs** returns runs as a table you can sort by a metric. The runs only line up when they all log the metric under the **same name**.' },
  { kind: 'yesno', id: 'mlo-xt-yn-script', domain: 2, objective: '2.1.5', statements: [
    { text: 'A command job records the code snapshot, the environment and the inputs used for the run.', answer: true },
    { text: 'Running a cell in a notebook on a compute instance creates a job in the experiment automatically.', answer: false },
    { text: 'The --set argument of az ml job create overrides a value from the YAML file for that submission.', answer: true },
  ], explanation: 'A **command job** packages code, command, inputs, environment and compute. A notebook cell isn\'t a job. **--set** lets you override a value without editing the file.' },
  { kind: 'order', id: 'mlo-xt-order-script', domain: 2, objective: '2.1.3', question: 'A data scientist has a working idea in a notebook and wants it repeatable. Which four actions should you perform in order?', actions: ['Move the training code into a script with arguments', 'Write a command job file that names the code, command, inputs, environment and compute', 'Submit the job with az ml job create', 'Stream the job and compare its metrics with earlier runs', 'Email the notebook to a colleague'], answer: [0, 1, 2, 3], explanation: 'Turn the idea into a **script**, describe the **job**, **submit** it, then **check the result** against earlier runs. Emailing the notebook doesn\'t make it repeatable.' },
  { kind: 'match', id: 'mlo-xt-match-automl', domain: 2, objective: '2.1.2', question: 'Match each automated ML setting to what it controls.', itemsLabel: 'Settings', items: ['Primary metric', 'Target column', 'Max trials', 'Training data type'], targets: [
    { text: 'The score AutoML uses to rank the models', answer: 0 },
    { text: 'The column the model learns to predict', answer: 1 },
    { text: 'The cap on how many models are tried', answer: 2 },
    { text: 'The input must be an MLTable', answer: 3 },
  ], explanation: 'The **primary metric** ranks models, the **target column** is the label, **max trials** caps the search, and AutoML reads its training data as an **MLTable**.' },
  { kind: 'yesno', id: 'mlo-xt-yn-sweep', domain: 2, objective: '2.1.4', statements: [
    { text: 'Bayesian sampling in a sweep job can be combined with a Bandit early termination policy.', answer: false },
    { text: 'The primary metric in a sweep objective must match a metric name the trial logs with MLflow.', answer: true },
    { text: 'Grid sampling is a good fit for a continuous range such as a learning rate between 0.001 and 0.1.', answer: false },
  ], explanation: 'Bayesian sampling **doesn\'t support** an early termination policy. The objective\'s **primary metric** must match what the trial logs. **Grid** works with discrete values, so a continuous range needs random sampling.' },
  { kind: 'match', id: 'mlo-xt-match-sweep', domain: 2, objective: '2.1.4', question: 'Match each need to the sweep job feature that meets it.', itemsLabel: 'Features', items: ['Grid sampling', 'Random sampling', 'Bayesian sampling', 'Bandit policy'], targets: [
    { text: 'Try every combination of a few discrete values', answer: 0 },
    { text: 'Explore a continuous range cheaply with a trial limit', answer: 1 },
    { text: 'Pick each new trial using the results of earlier ones', answer: 2 },
    { text: 'Stop trials that fall behind the best one by a set margin', answer: 3 },
  ], explanation: '**Grid** is exhaustive, **random** is a cheap first pass over ranges, **Bayesian** learns from earlier trials, and **Bandit** is an early termination policy that ends lagging trials.' },
  { kind: 'dropdown', id: 'mlo-xt-dd-distributed', domain: 2, objective: '2.1.6', question: 'Complete the statements about distributed training in Azure Machine Learning.', parts: [
    'A job with instance_count 2 and process_count_per_instance 4 has a world size of ',
    { options: ['8', '2', '4', '6'], answer: 0 },
    '. To let a job resume after a low-priority node is preempted, the training script should write ',
    { options: ['checkpoints to the job outputs', 'metrics to the console', 'a second copy of the data', 'logs to a notebook'], answer: 0 },
    '.',
  ], explanation: 'World size is **nodes x processes per node**, so 2 x 4 = 8. **Checkpoints** saved to the outputs let a restarted job continue from the last saved epoch.' },
  { kind: 'yesno', id: 'mlo-xt-yn-pipeline', domain: 2, objective: '2.1.7', statements: [
    { text: 'A pipeline step can reuse an earlier result when its code and inputs haven\'t changed.', answer: true },
    { text: 'In a pipeline job, a step\'s output can be connected to another step\'s input.', answer: true },
    { text: 'With continue_on_step_failure set to false, steps that depend on a failed step still run.', answer: false },
  ], explanation: 'Unchanged steps are **reused**. Outputs feed later inputs, which is how components connect. With **continue_on_step_failure: false**, dependent steps don\'t run after a failure.' },
  { kind: 'order', id: 'mlo-xt-order-pipeline', domain: 2, objective: '2.1.7', question: 'You are turning a long training script into a pipeline. Which four actions should you perform in order?', actions: ['Split the script into prep, train and evaluate components', 'Define each component\'s inputs and outputs', 'Write a pipeline job that connects the outputs to the next inputs', 'Submit the pipeline and rerun it with a changed input to confirm unchanged steps are reused', 'Merge everything back into one command'], answer: [0, 1, 2, 3], explanation: 'Split the work, **declare the interfaces**, **connect** the steps, then **submit and test reuse**. Merging back into one command removes the benefit.' },
];

export const SORT: SortSet[] = [
  {
    id: 'mlo-train-which-job-type', title: 'Which job type fits?', icon: '🚀', intro: 'Pick the Azure Machine Learning job type for each training need.', topic: 'azure-ml-training-pipelines',
    buckets: ['Command job', 'Sweep job', 'AutoML job', 'Pipeline job'],
    items: [
      { text: 'Run one training script on a cluster with a recorded environment', bucket: 0, why: 'A command job runs a script and records code, inputs and environment.' },
      { text: 'Train a PyTorch model across 2 nodes with 4 GPUs each', bucket: 0, why: 'Distributed training is a command job with a distribution section.' },
      { text: 'Try 8 learning-rate and depth combinations and keep the best', bucket: 1, why: 'A sweep job runs the trial script over a search space.' },
      { text: 'Stop weak trials early to save compute', bucket: 1, why: 'Early termination is a sweep job setting.' },
      { text: 'Get a ranked list of algorithms without choosing one', bucket: 2, why: 'AutoML tries algorithms and ranks the models.' },
      { text: 'Forecast demand from a time column and a horizon', bucket: 2, why: 'Forecasting is an AutoML task type.' },
      { text: 'Prepare data, train and evaluate as connected steps', bucket: 3, why: 'A pipeline job connects components.' },
      { text: 'Skip the slow prep step when its inputs haven\'t changed', bucket: 3, why: 'Pipelines reuse unchanged steps.' },
    ],
  },
  {
    id: 'mlo-train-which-tuning-setting', title: 'Which tuning setting?', icon: '🎛️', intro: 'Pick the sweep job setting that fits each situation.', topic: 'hyperparameter-tuning-with-sweep-jobs',
    buckets: ['Grid sampling', 'Random sampling', 'Bayesian sampling', 'Early termination'],
    items: [
      { text: 'Three discrete depths and four learning rates, all must be tried', bucket: 0, why: 'Grid tries every combination of discrete values.' },
      { text: 'A continuous learning rate range and a fixed trial budget', bucket: 1, why: 'Random sampling handles continuous ranges.' },
      { text: 'A quick first pass before narrowing the range', bucket: 1, why: 'Random sampling is a cheap exploration step.' },
      { text: 'Each new trial should learn from the earlier results', bucket: 2, why: 'Bayesian sampling uses previous trials.' },
      { text: 'A Bandit policy with a slack factor', bucket: 3, why: 'Bandit is an early termination policy.' },
      { text: 'Median stopping to end trials below the median', bucket: 3, why: 'Median stopping is an early termination policy.' },
      { text: 'Truncation selection to drop the worst percentage of trials', bucket: 3, why: 'Truncation selection is an early termination policy.' },
    ],
  },
];

export const RIDDLES: Riddle[] = [
  { answer: 'autolog', topic: 'mlflow-experiment-tracking-and-job-comparison', clues: ['One line at the top of a script switches me on.', 'I save parameters, common metrics and the model for you.', 'I\'m an MLflow feature, and I still can\'t pick your team\'s favourite metric.'] },
  { answer: 'MLTable', topic: 'automated-ml-in-azure-ml', clues: ['I\'m a data asset type that describes how to load tabular data.', 'An AutoML job refuses to start without me as its training data.', 'I\'m defined by a small file that lists the paths and the loading steps.'] },
  { answer: 'Bandit policy', topic: 'hyperparameter-tuning-with-sweep-jobs', clues: ['I live in a sweep job.', 'I compare each trial with the best one so far, using a slack factor.', 'Bayesian sampling can\'t be used with me.'] },
  { answer: 'World size', topic: 'distributed-training-for-deep-learning', clues: ['I\'m the total number of processes in a distributed job.', 'Take the node count and multiply by the processes per node.', 'Every process gets a RANK between 0 and me minus one.'] },
  { answer: 'Component reuse', topic: 'azure-ml-training-pipelines', clues: ['I save time when a pipeline runs a second time.', 'I only happen when a step\'s code and inputs are unchanged.', 'The prep step is my favourite candidate.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'azure-ml-job-types-compared',
    title: 'Command, Sweep, AutoML and Pipeline Jobs in Azure Machine Learning',
    seoTitle: 'Azure ML Job Types Compared | AI-300',
    description: 'When to use a command job, a sweep job, an automated ML job or a pipeline job in Azure Machine Learning: what you provide, what you get and what each costs.',
    answer: 'Use a **command job** to run one training script. Use a **sweep job** to tune hyperparameters of that script. Use an **AutoML job** when you want Azure to try the algorithms for you. Use a **pipeline job** to connect reusable steps such as prep, train and evaluate.',
    cols: ['Command job', 'Sweep job', 'AutoML job', 'Pipeline job'],
    rows: [
      ['You provide', 'A script, environment, compute', 'A trial script and a search space', 'MLTable data, task and metric', 'Components and their connections'],
      ['Azure Machine Learning decides', 'Nothing about the model', 'Which trials to run next (random or Bayesian)', 'Algorithms and preprocessing', 'Which steps can be reused'],
      ['Output', 'One run with metrics', 'A parent job and trial runs', 'A ranked list of models', 'A graph of step runs'],
      ['Cost shape', 'One run on the cluster', 'Many runs, capped by max trials', 'Many trials, capped by limits', 'Only the steps that changed'],
      ['Typical use', 'Distributed or single training', 'Tune learning rate and depth', 'A fast baseline model', 'A repeatable training workflow'],
    ],
    pick: [['Command job', 'you already have a training script'], ['Sweep job', 'the script has settings worth tuning'], ['AutoML job', 'you want a baseline without choosing an algorithm'], ['Pipeline job', 'the work has several steps that should be reused']],
    examTip: '"Run my script with a recorded environment" points to a **command job**. "Search over learning rates" points to a **sweep job**. "Try algorithms for me" points to **AutoML**. "Skip unchanged steps" points to a **pipeline job**.',
    sim: { mode: 'mlotrain', start: 1, tour: 'mlo-train-script-job', intro: 'Submit the script as a command job.' },
    lessons: ['notebooks-and-training-script-jobs', 'automated-ml-in-azure-ml', 'hyperparameter-tuning-with-sweep-jobs', 'azure-ml-training-pipelines'],
    faq: [['Can a sweep job run a distributed trial?', 'Yes. The trial is a command, so it can carry a distribution and several nodes.'], ['Do I need a pipeline to track runs?', 'No. Any job logs to an experiment. A pipeline is for connecting and reusing steps.']],
  },
  {
    slug: 'grid-vs-random-vs-bayesian-sampling',
    title: 'Grid vs Random vs Bayesian Sampling in a Sweep Job',
    seoTitle: 'Grid vs Random vs Bayesian Sampling | AI-300',
    description: 'The three sampling algorithms of an Azure ML sweep job compared: which hyperparameter types they take, how many trials they need and early termination.',
    answer: '**Grid** tries every combination of discrete values. **Random** picks combinations at random and works with continuous ranges. **Bayesian** uses earlier trial results to choose the next trial, and it can\'t be combined with an early termination policy.',
    cols: ['Grid', 'Random', 'Bayesian'],
    rows: [
      ['Hyperparameter types', 'Discrete values only (choice)', 'Discrete and continuous', 'choice, uniform and quniform'],
      ['How it picks trials', 'Every combination', 'At random, within the limit', 'Guided by earlier results'],
      ['Number of trials', 'Product of all the value counts', 'Set by max_total_trials', 'Set by max_total_trials'],
      ['Early termination', 'Supported', 'Supported', 'Not supported'],
      ['Best for', 'A small, discrete search', 'A cheap first pass over ranges', 'Expensive trials with a small budget'],
    ],
    pick: [['Grid', 'a few discrete values and you must check them all'], ['Random', 'ranges are continuous or you want a quick first pass'], ['Bayesian', 'each trial is costly and you want to spend them wisely']],
    examTip: '"Continuous range" rules out **grid**. "No early termination policy allowed" points to **Bayesian**. "Try every combination" points to **grid**.',
    sim: { mode: 'mlotrain', start: 3, tour: 'mlo-train-sweep', intro: 'Compare the three sampling algorithms.' },
    lessons: ['hyperparameter-tuning-with-sweep-jobs'],
    faq: [['Which sampling should I start with?', 'Random sampling with a trial limit is a common first pass. Narrow the ranges, then try Bayesian or grid on the promising area.'], ['Does the primary metric matter for sampling?', 'Yes. Every sampling algorithm and every early termination policy judges trials by the metric named in the objective.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'mlflow-tracking-in-azure-ml', name: 'MLflow tracking in Azure Machine Learning', cat: 'AI platform', icon: '📊', model: 'Experiment tracking', what: 'An Azure Machine Learning workspace works as an MLflow tracking server. Jobs log parameters, metrics and models to an experiment through the MLflow API, and you compare the runs in the studio or in code.', use: ['Recording parameters and metrics for every run', 'Comparing jobs to find the best model', 'Keeping the same tracking code in a notebook, a script and a job'], avoid: ['Scores that only exist in console output'], feel: 1, price: 'No separate charge for tracking; you pay for the workspace storage and compute that runs the jobs (illustrative)', sim: { mode: 'mlotrain', start: 0, tour: 'mlo-train-mlflow', intro: 'Log a metric and compare four runs.' }, similar: ['azure-ml-sweep-jobs'], aws: 'SageMaker Experiments', lesson: 'mlflow-experiment-tracking-and-job-comparison' },
  { slug: 'azure-ml-automated-ml', name: 'Automated ML', cat: 'AI platform', icon: '🤖', model: 'Managed model search', what: 'A job type that tries many algorithms and preprocessing steps for classification, regression, forecasting, computer vision and language tasks, then returns a ranked list and the best model with an explanation.', use: ['A fast baseline before hand-built models', 'Teams without deep algorithm expertise', 'Forecasting and tabular prediction'], avoid: ['A custom architecture such as a hand-built deep network'], feel: 2, price: 'No extra charge for the feature; you pay for the compute cluster time the trials use (illustrative)', sim: { mode: 'mlotrain', start: 2, tour: 'mlo-train-automl', intro: 'Run AutoML and read the ranked models.' }, similar: ['azure-ml-sweep-jobs'], aws: 'SageMaker Autopilot', lesson: 'automated-ml-in-azure-ml' },
  { slug: 'azure-ml-sweep-jobs', name: 'Sweep jobs', cat: 'AI platform', icon: '🎛️', model: 'Hyperparameter tuning', what: 'A job type that runs your trial script many times over a search space, using grid, random or Bayesian sampling, an objective metric and an optional early termination policy.', use: ['Tuning learning rate, depth and similar settings', 'Stopping weak trials early to save compute', 'Choosing the best configuration by a logged metric'], avoid: ['Settings that have only one sensible value'], feel: 2, price: 'No extra charge; you pay for the compute of every trial (illustrative)', sim: { mode: 'mlotrain', start: 3, tour: 'mlo-train-sweep', intro: 'Try the sampling algorithms.' }, similar: ['azure-ml-automated-ml', 'azure-ml-pipeline-jobs'], aws: 'SageMaker Automatic Model Tuning', lesson: 'hyperparameter-tuning-with-sweep-jobs', compare: 'grid-vs-random-vs-bayesian-sampling' },
  { slug: 'azure-ml-pipeline-jobs', name: 'Pipeline jobs', cat: 'AI platform', icon: '🧩', model: 'ML workflow', what: 'A job that connects components, such as data prep, training and evaluation, so each step\'s output feeds the next step\'s input. Unchanged steps are reused on a rerun.', use: ['Repeatable training workflows', 'Sharing steps between teams as components', 'Reruns that skip unchanged work'], avoid: ['A single short script with no separate stages'], feel: 2, price: 'No extra charge; you pay for the compute of the steps that run (illustrative)', sim: { mode: 'mlotrain', start: 5, tour: 'mlo-train-pipeline', intro: 'Rerun the pipeline and see a step reused.' }, similar: ['azure-ml-sweep-jobs'], aws: 'SageMaker Pipelines', lesson: 'azure-ml-training-pipelines', compare: 'azure-ml-job-types-compared' },
];
