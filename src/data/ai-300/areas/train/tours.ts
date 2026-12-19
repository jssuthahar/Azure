/**
 * AI-300 train area: guided Azure Machine Learning walkthroughs for model
 * training: comparing MLflow runs, command jobs, automated ML, sweep jobs,
 * distributed training and pipelines. The studio (ml.azure.com) is drawn with
 * the Azure portal frame and a workspace menu; screens are simplified, and
 * names and numbers are illustrative. Tour ids start mlo-train-. Education only.
 */
import { find, list, resOf, form, note, code, tbl, sel, txt, ro, pane, RG, type Tour, type Step, type Menu } from '../../tour-kit';

const WS_MENU: Menu = ['Overview', ['Authoring', ['Notebooks', 'Automated ML', 'Designer']], ['Assets', ['Data', 'Jobs', 'Components', 'Pipelines', 'Environments', 'Models', 'Endpoints']], ['Manage', ['Compute', 'Monitoring']]];
const ws = resOf({ title: 'mlw-churn-prod', type: 'Azure Machine Learning workspace', i: 'model', menu: WS_MENU, ess: [['Resource group', RG], ['Location', 'West Europe'], ['Studio web URL', 'https://ml.azure.com'], ['MLflow tracking URI', 'azureml://westeurope.api.azureml.ms/mlflow/v1.0/…']], cmds: ['Launch studio'] });
const SEARCH = (): Step[] => find('Azure Machine Learning', 'Azure Machine Learning', 'model', 'The studio lives inside an **Azure Machine Learning workspace**. Click the search bar to find it.');
/** Home, search, the workspace list, then the studio. */
const OPEN = (): Step[] => [
  ...SEARCH(),
  { sc: list('Azure Machine Learning', 'model', ['Type', 'Resource group', 'Location'], [['mlw-churn-prod', 'Azure Machine Learning workspace', RG, 'West Europe']]), t: 'row:mlw-churn-prod', say: 'Open the workspace the churn team shares, **mlw-churn-prod**.' },
  { sc: ws('Overview'), t: 'cmd:Launch studio', say: 'The workspace page shows where it lives. **Launch studio** opens ml.azure.com, where you work with jobs, models and compute.' },
];

const JOBS_COLS = ['Display name', 'Experiment', 'Type', 'Status'];

export const TOURS: Record<string, Tour> = {
  /* ------------------------------------------------ 1. MLflow */
  'mlo-train-mlflow': {
    title: 'Compare jobs in an experiment',
    steps: [
      ...OPEN(),
      { sc: ws('Jobs', [note('Every job is logged to an **experiment** through MLflow. Filter to **churn-training** and tick the four jobs you want to compare.', 'info'), tbl(JOBS_COLS, [['churn-gbm-001', 'churn-training', 'Command', 'Completed'], ['churn-gbm-002', 'churn-training', 'Command', 'Completed'], ['churn-gbm-003', 'churn-training', 'Command', 'Completed'], ['churn-gbm-004', 'churn-training', 'Command', 'Completed']], 'Jobs · experiment: churn-training')], ['Refresh', 'Compare']), t: 'cmd:Compare', say: 'Under **Assets ➜ Jobs**, the experiment lists its runs. Select jobs and choose **Compare** to put their metrics and parameters side by side.' },
      { sc: ws('Jobs', [{ b: 'chart', title: 'auc by job', data: [0.83, 0.871, 0.893, 0.914], unit: '', color: '#0f6cbd' }, tbl(['Job', 'n_estimators', 'learning_rate', 'max_depth', 'auc', 'f1'], [['churn-gbm-001', '100', '0.3', '3', '0.830', '0.682'], ['churn-gbm-002', '100', '0.1', '6', '0.871', '0.723'], ['churn-gbm-003', '200', '0.1', '5', '0.893', '0.745'], ['churn-gbm-004', '300', '0.05', '5', '0.914', '0.766']], 'Compare · metrics and parameters')]), t: 'row:churn-gbm-004', say: 'The chart works because every run logged a metric with the **same name**, `auc`. The best run is **churn-gbm-004**, with 300 trees and a learning rate of 0.05.' },
      { sc: ws('Jobs', [form([{ h: 'Job · churn-gbm-004', f: [ro('Experiment', 'churn-training'), ro('Run ID', 'churn-gbm-004'), ro('Logged by', 'mlflow.autolog() and mlflow.log_metric("auc")'), ro('Model', 'MLflow model, ready to register')] }])]), t: 'f:Logged by', say: 'Open one job to see what was logged: **parameters**, **metrics**, the saved **model** and the code snapshot. Outside Azure you would read the same data with `mlflow.search_runs`.' },
    ],
  },

  /* ------------------------------------------------ 2. notebook to command job */
  'mlo-train-script-job': {
    title: 'Run a training script as a command job',
    steps: [
      ...OPEN(),
      { sc: ws('Notebooks', [note('A notebook runs on your **compute instance**, **ci-churn-dev**, so a cell can use the workspace\'s data and MLflow tracking right away. It is the place to explore, not the place to schedule.', 'info'), code('import mlflow\nfrom sklearn.ensemble import GradientBoostingClassifier\n\n# quick experiment, one cell at a time\nmodel = GradientBoostingClassifier(n_estimators=200).fit(X_train, y_train)\nprint(roc_auc_score(y_test, model.predict_proba(X_test)[:, 1]))', 'Notebooks · explore-churn.ipynb')], ['New notebook']), t: 'menu:Jobs', say: 'Start in **Authoring ➜ Notebooks** to explore. When an idea is worth keeping, move it into a script such as `train-churn.py` and run it as a **job**. Open **Jobs**.' },
      { sc: ws('Jobs', undefined, ['+ New job']), t: 'cmd:+ New job', say: 'A **command job** runs a script on a compute cluster. Choose **+ New job** and **Command job**.' },
      { sc: ws('Jobs'), t: 'btn:Create', say: 'Fill in the job the same way the YAML file would: the **code**, the **command**, the **inputs**, the **environment** and the **compute**.', pane: pane('Create job · Command job', [{ h: 'Basic settings', f: [txt('Job name *', 'churn-train-001'), txt('Experiment name *', 'churn-training')] }, { h: 'Code and command', f: [txt('Code', './src'), txt('Command', 'python train-churn.py --training-data ${{inputs.training_data}} --n-estimators ${{inputs.n_estimators}}')] }, { h: 'Inputs', f: [sel('training_data', 'churn-training-data (uri_folder, latest)'), txt('n_estimators', '100')] }, { h: 'Environment and compute', f: [sel('Environment', 'churn-sklearn-env (custom, latest)'), sel('Compute', 'cpu-cluster (compute cluster)')] }], ['Create', 'Cancel']) },
      { sc: ws('Jobs', [tbl(JOBS_COLS, [['churn-train-001', 'churn-training', 'Command', 'Running'], ['churn-gbm-004', 'churn-training', 'Command', 'Completed']], 'Jobs'), note('The cluster scaled up from 0 nodes to run the job and scales back down when it ends.', 'info')], ['Refresh']), t: 'row:churn-train-001', shell: ['$ az ml job create -f train-churn-job.yml --name churn-train-001', '{ "name": "churn-train-001", "status": "Starting", "type": "command" }'], say: 'The same job from the CLI is one line: `az ml job create -f train-churn-job.yml`. The job appears in the list as it starts. Open it.' },
      { sc: ws('Jobs', [form([{ h: 'churn-train-001 · Completed', f: [ro('Compute', 'cpu-cluster'), ro('Environment', 'churn-sklearn-env:3'), ro('Code snapshot', 'train-churn.py (saved with the job)'), ro('Metrics', 'auc 0.871 · f1 0.723')] }])]), t: 'f:Metrics', say: 'The job page records everything needed to **repeat** the run: the code snapshot, the environment and the inputs. A notebook cell records none of that.' },
    ],
  },

  /* ------------------------------------------------ 3. automated ML */
  'mlo-train-automl': {
    title: 'Create an automated ML classification job',
    steps: [
      ...OPEN(),
      { sc: ws('Automated ML', [note('Automated ML tries many algorithms and preprocessing steps on your data and ranks the models for you.', 'info'), tbl(['Job', 'Task', 'Status'], [], 'Automated ML jobs')], ['+ New Automated ML job']), t: 'cmd:+ New Automated ML job', say: 'Open **Authoring ➜ Automated ML** and choose **+ New Automated ML job**.' },
      { sc: ws('Automated ML'), t: 'btn:Next', say: 'Pick the **training data** and the **task type**. AutoML reads data from an **MLTable** data asset, and **Classification** predicts a category such as churned or not.', pane: pane('New Automated ML job · Task type and data', [{ h: 'Task type and data', f: [sel('Select task type', 'Classification', 'Others: Regression, Time series forecasting, Image, Natural language'), sel('Select data asset', 'churn-training-mltable (MLTable, latest)'), txt('Job name', 'churn-automl-001')] }], ['Next', 'Cancel']) },
      { sc: ws('Automated ML'), t: 'btn:Next', say: 'Name the **target column** and the **primary metric**. Leave **Explain best model** on so you get feature importance, and set **limits** so the job can\'t run forever.', pane: pane('Task settings', [{ h: 'Task settings', f: [sel('Target column *', 'churned'), sel('Primary metric', 'AUC weighted'), ['Explain best model', 'On', 'tg']] }, { h: 'Limits', f: [txt('Max trials', '8'), txt('Max concurrent trials', '2'), txt('Experiment timeout (minutes)', '60'), ['Enable early termination', 'On', 'tg']] }, { h: 'Validation and test', f: [sel('Validation type', 'k-fold cross validation'), txt('Number of cross validations', '5')] }], ['Next', 'Cancel']) },
      { sc: ws('Automated ML'), t: 'btn:Submit training job', say: 'Choose the **compute cluster** and submit. The cluster scales out so two trials can run at once.', pane: pane('Compute', [{ h: 'Compute', f: [sel('Select compute type', 'Compute cluster'), sel('Compute cluster', 'cpu-cluster (Standard_DS3_v2, 0 to 4 nodes)')] }], ['Submit training job', 'Back']) },
      { sc: ws('Automated ML', [tbl(['Algorithm', 'AUC weighted', 'Explained'], [['VotingEnsemble', '0.913', 'Yes'], ['StackEnsemble', '0.910', 'Yes'], ['LightGBM', '0.907', 'Yes'], ['XGBoostClassifier', '0.904', 'Yes'], ['RandomForest', '0.889', 'Yes'], ['LogisticRegression', '0.842', 'Yes']], 'churn-automl-001 · Models')]), t: 'row:VotingEnsemble', say: 'The job finishes with a ranked list. The ensembles are built from the best single models and usually sit at the top. Open the best one to see its **explanation** and **register** it.' },
    ],
  },

  /* ------------------------------------------------ 4. sweep */
  'mlo-train-sweep': {
    title: 'Define and read a sweep job',
    steps: [
      ...OPEN(),
      { sc: ws('Jobs', [note('A sweep job is a command job wrapped in a **search space**. Define it in YAML and submit it with the CLI.', 'info'), code('type: sweep\nsampling_algorithm: random\nsearch_space:\n  learning_rate:\n    type: choice\n    values: [0.3, 0.1, 0.05, 0.01]\n  max_depth:\n    type: choice\n    values: [3, 5, 7]\nobjective:\n  goal: maximize\n  primary_metric: auc\nlimits:\n  max_total_trials: 8\n  max_concurrent_trials: 2\nearly_termination:\n  type: bandit\n  slack_factor: 0.05', 'train-sweep-churn.yml (extract)')], ['Refresh']), t: 'menu:Jobs', shell: ['$ az ml job create -f train-sweep-churn.yml --name churn-sweep-random', '{ "name": "churn-sweep-random", "type": "sweep", "status": "Starting" }'], say: 'Three choices matter: the **search space**, the **sampling algorithm** (grid, random or Bayesian) and the **objective**, which names the metric to maximize. Submit it with `az ml job create`.' },
      { sc: ws('Jobs', [tbl(['Job', 'Type', 'Status', 'Best auc'], [['churn-sweep-random', 'Sweep', 'Completed', '0.901']], 'Jobs · experiment: churn-sweep')]), t: 'row:churn-sweep-random', say: 'A sweep appears as one **parent job** with a child job per trial. Open it.' },
      { sc: ws('Jobs', [{ b: 'chart', title: 'auc per trial', data: [0.859, 0.854, 0.877, 0.859, 0.883, 0.83, 0.901, 0.835], unit: '', color: '#0f6cbd' }, tbl(['Trial', 'learning_rate', 'max_depth', 'auc', 'Status'], [['churn-sweep-random_7', '0.05', '5', '0.901', 'Completed'], ['churn-sweep-random_5', '0.1', '5', '0.883', 'Completed'], ['churn-sweep-random_6', '0.3', '3', '0.830', 'Canceled'], ['churn-sweep-random_8', '0.01', '7', '0.835', 'Canceled']], 'Trials')]), t: 'row:churn-sweep-random_7', say: 'The trials chart shows the metric for every trial. Two trials were **canceled** by the **Bandit** policy because they lagged behind the best so far. Trial 7 is the winner.' },
      { sc: ws('Jobs', [form([{ h: 'Rules to remember', f: [ro('Bayesian sampling', 'No early termination policy'), ro('Grid sampling', 'Discrete values only (choice)'), ro('Primary metric', 'Must match the name the script logs with MLflow')] }])]), t: 'f:Primary metric', say: 'Two rules cause most failures. **Bayesian** sampling can\'t be combined with an early termination policy, and the **primary metric** must match a name the script logs, or the job fails.' },
    ],
  },

  /* ------------------------------------------------ 5. distributed */
  'mlo-train-distributed': {
    title: 'Set up distributed training on a GPU cluster',
    steps: [
      ...OPEN(),
      { sc: ws('Compute', [tbl(['Name', 'Type', 'VM size', 'Nodes (min / max)'], [['cpu-cluster', 'Compute cluster', 'Standard_DS3_v2', '0 / 4'], ['gpu-cluster', 'Compute cluster', 'Standard_NC96ads_A100_v4', '0 / 2'], ['ci-churn-dev', 'Compute instance', 'Standard_DS3_v2', '1 / 1']], 'Compute')]), t: 'row:gpu-cluster', say: 'Distributed training needs GPUs and a cluster with enough nodes. **gpu-cluster** scales from 0 to 2 nodes, and each node has 4 GPUs. Check your **GPU quota** before you plan the job.' },
      { sc: ws('Jobs', [code('resources:\n  instance_count: 2            # nodes\ndistribution:\n  type: pytorch                # or tensorflow, mpi\n  process_count_per_instance: 4  # one process per GPU\ncompute: azureml:gpu-cluster', 'train-distributed-job.yml (extract)'), note('World size = 2 nodes x 4 processes = **8**. Azure Machine Learning sets RANK, LOCAL_RANK and WORLD_SIZE for every process.', 'info')], ['+ New job']), t: 'cmd:+ New job', say: 'A distributed job is a command job with a **distribution** section. Set `instance_count` for the nodes and `process_count_per_instance` for the GPUs on each node.' },
      { sc: ws('Jobs'), t: 'btn:Create', say: 'In the studio, the same settings live under **Distribution** in the job form.', pane: pane('Create job · Command job', [{ h: 'Compute', f: [sel('Compute', 'gpu-cluster (compute cluster)'), txt('Instance count', '2')] }, { h: 'Distribution', f: [sel('Distribution type', 'PyTorch'), txt('Process count per node', '4')] }, { h: 'Environment', f: [sel('Environment', 'churn-pytorch-gpu-env (custom, latest)')] }], ['Create', 'Cancel']) },
      { sc: ws('Jobs', [tbl(JOBS_COLS, [['churn-nn-001', 'churn-distributed', 'Command', 'Completed']], 'Jobs'), form([{ h: 'churn-nn-001', f: [ro('Distribution', 'PyTorch, 2 nodes x 4 processes'), ro('Training time', 'about 67 minutes (single process: 480)'), ro('Checkpoints', 'outputs/checkpoints at epochs 10 and 20')] }])]), t: 'row:churn-nn-001', shell: ['$ az ml job create -f train-distributed-job.yml --name churn-nn-001', '{ "name": "churn-nn-001", "status": "Starting" }'], say: 'Eight processes share the work, and training takes about an hour instead of eight. The **checkpoints** in the job outputs let you resume if a node is preempted.' },
    ],
  },

  /* ------------------------------------------------ 6. pipeline */
  'mlo-train-pipeline': {
    title: 'Submit a training pipeline and read the graph',
    steps: [
      ...OPEN(),
      { sc: ws('Components', [tbl(['Component', 'Version', 'Description'], [['churn-prep', '3', 'Clean the raw data'], ['churn-train', '2', 'Train and log the model'], ['churn-evaluate', '2', 'Score the model on test data']], 'Components')]), t: 'menu:Pipelines', say: 'A pipeline is built from **components**, reusable versioned steps with declared inputs and outputs. These three already exist in the workspace. Open **Pipelines**.' },
      { sc: ws('Pipelines', [{ b: 'tree', nodes: [{ n: 'churn-training-pipeline (pipeline job)', d: 0, i: 'deploy' }, { n: 'prep · churn-prep:3  → clean_data', d: 1, i: 'plan' }, { n: 'train · churn-train:2  (training_data = prep.clean_data)', d: 1, i: 'plan' }, { n: 'evaluate · churn-evaluate:2  (model = train.model_output)', d: 1, i: 'plan' }] }], ['+ New pipeline']), t: 'row:train · churn-train:2  (training_data = prep.clean_data)', say: 'The graph shows the data flow. The **train** step reads `prep.clean_data`, and **evaluate** reads the model that train produced. One step\'s output is the next step\'s input.' },
      { sc: ws('Jobs', [code('settings:\n  default_compute: azureml:cpu-cluster\n  continue_on_step_failure: false\ninputs:\n  n_estimators: 100\njobs:\n  prep:     { component: azureml:churn-prep@latest }\n  train:    { component: azureml:churn-train@latest }\n  evaluate: { component: azureml:churn-evaluate@latest }', 'train-pipeline-churn.yml (extract)')], ['Refresh']), t: 'menu:Jobs', shell: ['$ az ml job create -f train-pipeline-churn.yml --name churn-pipeline-001', '{ "name": "churn-pipeline-001", "type": "pipeline", "status": "Starting" }'], say: 'Submit the whole pipeline as **one job**. `default_compute` sets where steps run, and `continue_on_step_failure: false` stops later steps if one fails.' },
      { sc: ws('Jobs', [tbl(['Step', 'Status', 'Note'], [['prep', 'Reused', 'Same code and inputs as churn-pipeline-001'], ['train', 'Completed', 'n_estimators changed to 300'], ['evaluate', 'Completed', 'Input model changed']], 'churn-pipeline-002 · steps')]), t: 'row:prep', say: 'Run it again with `n_estimators` set to 300. Azure Machine Learning sees that **prep** has the same code and inputs, so it **reuses** the earlier result and only runs train and evaluate.' },
    ],
  },
};
