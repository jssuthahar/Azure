/**
 * AI-300 "train" practice labs. Ids start mlo-train-. Every task is checked from
 * simulator events, and every `cli` hint completes its task when run as
 * written, in order, in a fresh simulator (scripts/qa/lab-check.ts). The
 * commands live in src/lib/sim/mlops/train.ts.
 */
import type { Sim } from '../engine';
import type { Lab } from '../labs';

const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const viewed = (s: Sim, file: string) => ev(s, 'py.view', (d) => d.file === file);
const made = (s: Sim, kind: string, name: string, pred: (d: Record<string, any>) => boolean = () => true) => ev(s, 'mlo.train.job', (d) => d.kind === kind && d.name === name && pred(d));
const done = (s: Sim, name: string, pred: (d: Record<string, any>) => boolean = () => true) => ev(s, 'mlo.train.done', (d) => d.name === name && pred(d));
const SCOPE = '-g rg-mlops-prod -w mlw-churn-prod';

export const LABS: Lab[] = [
  /* ------------------------------------------------ MLflow tracking */
  {
    id: 'mlo-train-compare-runs', title: 'Compare churn training runs with MLflow', icon: '📊', level: 'Beginner', minutes: 8, start: 'shell',
    intro: 'The Contoso churn team has trained four models in the experiment churn-training. Read the script that logs the metrics, look at the experiment with MLflow, then compare the runs and pick the best one.',
    learn: ['Where autolog and log_metric appear in a training script', 'Experiments and runs in the MLflow tracking server', 'Sorting runs by a metric', 'Reading the parameters and metrics of one run'],
    topics: ['mlflow-experiment-tracking-and-job-comparison'],
    tasks: [
      { text: 'Read **train-churn.py** and find the lines that log to MLflow.', cli: 'cat train-churn.py', check: (s) => viewed(s, 'train-churn.py') },
      { text: 'List the experiments in the workspace.', cli: 'mlflow experiments search', check: (s) => ev(s, 'mlo.train.mlflow', (d) => d.cmd === 'experiments search') },
      { text: 'List the runs of experiment **1** (churn-training).', cli: 'mlflow runs list --experiment-id 1', check: (s) => ev(s, 'mlo.train.mlflow', (d) => d.cmd === 'runs list' && d.experiment === 'churn-training' && d.count === 4) },
      { text: 'Compare the runs by **auc** and find the best one.', cli: 'python train-compare.py --metric auc', check: (s) => ev(s, 'mlo.train.compare', (d) => d.metric === 'auc' && d.best === 'churn-gbm-004') },
      { text: 'Describe the best run to see its parameters and metrics.', cli: 'mlflow runs describe --run-id churn-gbm-004', check: (s) => ev(s, 'mlo.train.mlflow', (d) => d.cmd === 'runs describe' && d.run === 'churn-gbm-004') },
      { text: 'Compare the same runs by **f1**. Does the same run win?', cli: 'python train-compare.py --metric f1', check: (s) => ev(s, 'mlo.train.compare', (d) => d.metric === 'f1' && d.best === 'churn-gbm-004') },
    ],
    wrap: 'Every run in the workspace is logged to an experiment through MLflow. autolog captures parameters and common metrics, and mlflow.log_metric stores the number your team judges by. Because every run uses the same metric name, you can sort and compare jobs in the studio or with mlflow.search_runs.',
  },

  /* ------------------------------------------------ notebook to job */
  {
    id: 'mlo-train-script-job', title: 'Turn a notebook experiment into a command job', icon: '🚀', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'You tried a training idea in a notebook terminal. Now submit the same script as a command job on cpu-cluster, follow it to the end, and rerun it with a different input so the two runs can be compared.',
    learn: ['The difference between a notebook run and a job', 'The parts of a command job file', 'Streaming a job and reading its status', 'Overriding an input with --set'],
    topics: ['notebooks-and-training-script-jobs'],
    tasks: [
      { text: 'Read the job file **train-churn-job.yml**: code, command, inputs, environment and compute.', cli: 'cat train-churn-job.yml', check: (s) => viewed(s, 'train-churn-job.yml') },
      { text: 'Run the script directly, the way you would in a notebook terminal. Notice what is **not** recorded.', cli: 'python train-churn.py --n-estimators 200', check: (s) => ev(s, 'mlo.train.script', (d) => d.n === 200 && d.submitted === false) },
      { text: 'Submit the script as a command job named **churn-train-001**.', cli: `az ml job create -f train-churn-job.yml --name churn-train-001 ${SCOPE}`, check: (s) => made(s, 'command', 'churn-train-001') },
      { text: 'Stream the job until it finishes.', cli: 'az ml job stream -n churn-train-001', check: (s) => done(s, 'churn-train-001', (d) => d.status === 'Completed') },
      { text: 'Submit it again as **churn-train-002**, overriding the input n_estimators with 300.', cli: `az ml job create -f train-churn-job.yml --name churn-train-002 --set inputs.n_estimators=300 ${SCOPE}`, check: (s) => made(s, 'command', 'churn-train-002', (d) => d.overrides === 1) },
      { text: 'Finish the second job, then compare all the runs in the experiment.', cli: 'az ml job stream -n churn-train-002 && python train-compare.py', check: (s) => done(s, 'churn-train-002') && ev(s, 'mlo.train.compare', (d) => d.count === 6) },
    ],
    wrap: 'A notebook run is good for exploring, but it records no environment, compute or inputs. A command job packages the script with its code, command, inputs, environment and compute, so anyone can repeat it, and --set changes an input without editing the file. Both jobs land in the same experiment, which is what makes them comparable.',
  },

  /* ------------------------------------------------ automated ML */
  {
    id: 'mlo-train-automl', title: 'Run an automated ML classification job', icon: '🤖', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Contoso wants a quick baseline for churn without choosing an algorithm by hand. Read the AutoML job file, run it, read the leaderboard, then see what happens with the wrong data type and with a tight trial limit.',
    learn: ['Task, primary metric, target column and limits in an AutoML job', 'Why AutoML needs an MLTable', 'Reading a leaderboard of algorithms', 'Capping trials to control time and cost'],
    topics: ['automated-ml-in-azure-ml'],
    tasks: [
      { text: 'Read **train-automl-churn.yml**: the task, primary metric, target column and limits.', cli: 'cat train-automl-churn.yml', check: (s) => viewed(s, 'train-automl-churn.yml') },
      { text: 'Submit the AutoML job as **churn-automl-001**.', cli: `az ml job create -f train-automl-churn.yml --name churn-automl-001 ${SCOPE}`, check: (s) => made(s, 'automl', 'churn-automl-001') },
      { text: 'Stream the job to the end.', cli: 'az ml job stream -n churn-automl-001', check: (s) => done(s, 'churn-automl-001', (d) => d.status === 'Completed' && d.trials === 10) },
      { text: 'Read the leaderboard. Which model won?', cli: 'python train-leaderboard.py --job churn-automl-001', check: (s) => ev(s, 'mlo.train.leaderboard', (d) => d.job === 'churn-automl-001' && d.bestAlgo === 'VotingEnsemble') },
      { text: 'Point the job at a plain folder instead of an MLTable. It should be rejected.', cli: `az ml job create -f train-automl-churn.yml --name churn-automl-bad --set training_data.type=uri_folder ${SCOPE}`, check: (s) => ev(s, 'mlo.train.rejected', (d) => d.kind === 'automl') },
      { text: 'Run a smaller job with **limits.max_trials=4** and read its leaderboard.', cli: 'az ml job create -f train-automl-churn.yml --name churn-automl-small --set limits.max_trials=4 && az ml job stream -n churn-automl-small && python train-leaderboard.py --job churn-automl-small', check: (s) => ev(s, 'mlo.train.leaderboard', (d) => d.job === 'churn-automl-small' && d.trials === 6) },
    ],
    wrap: 'An AutoML job needs a task, a primary metric, a target column, an MLTable as training data and limits. It tries algorithm and preprocessing combinations, adds ensembles at the end, and returns a ranked list with the best model. Limits such as max_trials keep time and cost under control.',
  },

  /* ------------------------------------------------ sweep */
  {
    id: 'mlo-train-sweep', title: 'Tune a churn model with a sweep job', icon: '🎛️', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'The churn model has two hyperparameters worth tuning: learning rate and tree depth. Read the sweep job, run it with random sampling and a Bandit policy, find out why Bayesian sampling is refused, and see what a wrong metric name does.',
    learn: ['Search space, sampling algorithm and objective in a sweep job', 'What a Bandit early termination policy stops', 'Why Bayesian sampling takes no early termination policy', 'Why the primary metric name must match what the trial logs'],
    topics: ['hyperparameter-tuning-with-sweep-jobs'],
    tasks: [
      { text: 'Read **train-sweep-churn.yml**: the search space, sampling algorithm, objective and limits.', cli: 'cat train-sweep-churn.yml', check: (s) => viewed(s, 'train-sweep-churn.yml') },
      { text: 'Submit the sweep as **churn-sweep-random**.', cli: `az ml job create -f train-sweep-churn.yml --name churn-sweep-random ${SCOPE}`, check: (s) => made(s, 'sweep', 'churn-sweep-random', (d) => d.sampling === 'random' && d.early === 'bandit') },
      { text: 'Stream it, then read the trial leaderboard. How many trials did the Bandit policy stop?', cli: 'az ml job stream -n churn-sweep-random && python train-leaderboard.py --job churn-sweep-random', check: (s) => ev(s, 'mlo.train.leaderboard', (d) => d.job === 'churn-sweep-random' && d.canceled === 2 && d.best === 0.901) },
      { text: 'Switch to **bayesian** sampling but keep the early termination policy. It should be rejected.', cli: `az ml job create -f train-sweep-churn.yml --name churn-sweep-bayes --set sampling_algorithm=bayesian ${SCOPE}`, check: (s) => ev(s, 'mlo.train.rejected', (d) => d.kind === 'sweep') },
      { text: 'Try again with Bayesian sampling and **no** early termination, then read the leaderboard.', cli: 'az ml job create -f train-sweep-churn.yml --name churn-sweep-bayes --set sampling_algorithm=bayesian early_termination=null && az ml job stream -n churn-sweep-bayes && python train-leaderboard.py --job churn-sweep-bayes', check: (s) => ev(s, 'mlo.train.leaderboard', (d) => d.job === 'churn-sweep-bayes' && d.sampling === 'bayesian' && d.canceled === 0) },
      { text: 'Set the objective to a metric the script never logs (**accuracy**) and watch the job fail.', cli: 'az ml job create -f train-sweep-churn.yml --name churn-sweep-oops --set objective.primary_metric=accuracy && az ml job stream -n churn-sweep-oops', check: (s) => done(s, 'churn-sweep-oops', (d) => d.status === 'Failed' && d.reason === 'metric-not-logged') },
    ],
    wrap: 'A sweep job runs a trial script across a search space with grid, random or Bayesian sampling and an objective that names a primary metric. A Bandit policy stops trials that fall behind, Bayesian sampling cannot be combined with an early termination policy, and the primary metric must match a name the trial logs with MLflow.',
  },

  /* ------------------------------------------------ distributed */
  {
    id: 'mlo-train-distributed', title: 'Configure distributed PyTorch training', icon: '🖧', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'The churn team now has a neural network that takes eight hours on one GPU. Work out the world size, submit a PyTorch distributed job on gpu-cluster, then see what a single-process configuration looks like and cancel it.',
    learn: ['instance_count and process_count_per_instance', 'World size and the RANK, LOCAL_RANK and WORLD_SIZE variables', 'Reading the training time of a distributed job', 'Canceling a running job'],
    topics: ['distributed-training-for-deep-learning'],
    tasks: [
      { text: 'Read **train-distributed-job.yml** and find the `resources` and `distribution` sections.', cli: 'cat train-distributed-job.yml', check: (s) => viewed(s, 'train-distributed-job.yml') },
      { text: 'Work out the world size for 2 nodes with 4 GPUs each.', cli: 'python train-world-size.py --nodes 2 --gpus 4', check: (s) => ev(s, 'mlo.train.world', (d) => d.nodes === 2 && d.gpus === 4 && d.world === 8) },
      { text: 'Submit the distributed job as **churn-nn-001**.', cli: `az ml job create -f train-distributed-job.yml --name churn-nn-001 ${SCOPE}`, check: (s) => made(s, 'distributed', 'churn-nn-001', (d) => d.world === 8) },
      { text: 'Stream it and read how long training took compared with one process.', cli: 'az ml job stream -n churn-nn-001', check: (s) => done(s, 'churn-nn-001', (d) => d.status === 'Completed' && d.minutes === 67) },
      { text: 'Submit a job with **1 node and 1 process** and read the warning.', cli: `az ml job create -f train-distributed-job.yml --name churn-nn-single --set resources.instance_count=1 distribution.process_count_per_instance=1 ${SCOPE}`, check: (s) => made(s, 'distributed', 'churn-nn-single', (d) => d.world === 1) },
      { text: 'Cancel that job while it is still running.', cli: 'az ml job cancel -n churn-nn-single', check: (s) => ev(s, 'mlo.train.cancel', (d) => d.name === 'churn-nn-single') },
    ],
    wrap: 'A distributed job is a command job with a distribution (pytorch, tensorflow or mpi), an instance_count and a process_count_per_instance. The world size is nodes times processes, and Azure Machine Learning sets RANK, LOCAL_RANK and WORLD_SIZE for each process. One node with one process is not distributed at all.',
  },

  /* ------------------------------------------------ pipeline */
  {
    id: 'mlo-train-pipeline', title: 'Run a training pipeline and reuse a step', icon: '🧩', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'The churn pipeline connects three components: prep, train and evaluate. Submit it, change one input and see which step is reused, then break the train step on purpose to watch the failure stop the rest.',
    learn: ['How a pipeline job connects component inputs and outputs', 'Step reuse when code and inputs are unchanged', 'Pipeline-level inputs and settings', 'What happens to later steps when one fails'],
    topics: ['azure-ml-training-pipelines'],
    tasks: [
      { text: 'Read **train-pipeline-churn.yml** and follow how `prep` feeds `train`, and `train` feeds `evaluate`.', cli: 'cat train-pipeline-churn.yml', check: (s) => viewed(s, 'train-pipeline-churn.yml') },
      { text: 'Submit the pipeline as **churn-pipeline-001**.', cli: `az ml job create -f train-pipeline-churn.yml --name churn-pipeline-001 ${SCOPE}`, check: (s) => made(s, 'pipeline', 'churn-pipeline-001') },
      { text: 'Stream it. Every step runs the first time.', cli: 'az ml job stream -n churn-pipeline-001', check: (s) => done(s, 'churn-pipeline-001', (d) => d.status === 'Completed' && d.reused.length === 0) },
      { text: 'Submit again as **churn-pipeline-002** with the pipeline input n_estimators set to 300.', cli: `az ml job create -f train-pipeline-churn.yml --name churn-pipeline-002 --set inputs.n_estimators=300 ${SCOPE}`, check: (s) => made(s, 'pipeline', 'churn-pipeline-002', (d) => d.overrides === 1) },
      { text: 'Stream it. Which step was reused?', cli: 'az ml job stream -n churn-pipeline-002', check: (s) => done(s, 'churn-pipeline-002', (d) => d.reused.length === 1 && d.reused[0] === 'prep') },
      { text: 'Set n_estimators to **0** so the train step fails, and see what happens to evaluate.', cli: 'az ml job create -f train-pipeline-churn.yml --name churn-pipeline-bad --set inputs.n_estimators=0 && az ml job stream -n churn-pipeline-bad', check: (s) => done(s, 'churn-pipeline-bad', (d) => d.status === 'Failed' && d.failed === true) },
    ],
    wrap: 'A pipeline job connects components: one step\'s output is the next step\'s input. When a step\'s code and inputs are unchanged, Azure Machine Learning reuses its earlier result, so a rerun only does the work that changed. If a step fails, the steps that depend on it do not start unless the pipeline is set to continue on step failure.',
  },
];
