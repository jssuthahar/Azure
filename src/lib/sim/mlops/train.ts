/**
 * AI-300 "train" Cloud Shell commands (EDUCATION ONLY). Claims only:
 *   az ml job create | show | list | stream | cancel
 *   mlflow experiments search | mlflow runs list | mlflow runs describe
 *   cat / python for the train-* files below
 * Everything else returns null so the other areas and exams keep working.
 *
 * Nothing calls Azure. Job specs are fixed files (command, sweep, AutoML,
 * distributed and pipeline). A job is Running until `az ml job stream` lets it
 * finish, and `--set key=value` overrides a field the way the real CLI does.
 * Metrics are computed from the parameters so the same inputs always give the
 * same numbers. Each state change emits one `mlo.train.*` event for the labs.
 * Compute sizes, trial counts and the scores are teaching examples.
 */
import type { World } from '../world';
import { SimError, run, one, req, json, adm, parse, table, type AdminOut, type Parsed, type Handler, type Cmd } from '../admin/kit';

/* ------------------------------------------------------------------ */
/* files the learner can read                                           */
/* ------------------------------------------------------------------ */
const FILES: Record<string, string> = {
  'train-churn.py': `# train-churn.py: train the churn classifier (education only)
import argparse
import mlflow
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.metrics import roc_auc_score, f1_score
from sklearn.model_selection import train_test_split

parser = argparse.ArgumentParser()
parser.add_argument("--training-data", default="./data")
parser.add_argument("--n-estimators", type=int, default=100)
parser.add_argument("--learning-rate", type=float, default=0.1)
parser.add_argument("--max-depth", type=int, default=6)
args = parser.parse_args()

mlflow.autolog()                      # parameters, the model and a few metrics, automatically
df = pd.read_csv(f"{args.training_data}/churn.csv")
X, y = df.drop(columns="churned"), df["churned"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

model = GradientBoostingClassifier(
    n_estimators=args.n_estimators, learning_rate=args.learning_rate, max_depth=args.max_depth)
model.fit(X_train, y_train)

auc = roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])
mlflow.log_metric("auc", auc)         # the metric the team compares and sweeps on
mlflow.log_metric("f1", f1_score(y_test, model.predict(X_test)))`,
  'train-churn-job.yml': `# train-churn-job.yml: a command job for the training script
$schema: https://azuremlschemas.azureedge.net/latest/commandJob.schema.json
display_name: churn-train
experiment_name: churn-training
description: Train the churn classifier from a script
code: ./src
command: >-
  python train-churn.py
  --training-data \${{inputs.training_data}}
  --n-estimators \${{inputs.n_estimators}}
  --learning-rate \${{inputs.learning_rate}}
  --max-depth \${{inputs.max_depth}}
inputs:
  training_data:
    type: uri_folder
    path: azureml:churn-training-data@latest
  n_estimators: 100
  learning_rate: 0.1
  max_depth: 6
environment: azureml:churn-sklearn-env@latest
compute: azureml:cpu-cluster`,
  'train-automl-churn.yml': `# train-automl-churn.yml: let automated ML try algorithms for us
$schema: https://azuremlschemas.azureedge.net/latest/autoMLJob.schema.json
type: automl
display_name: churn-automl
experiment_name: churn-automl
compute: azureml:cpu-cluster
task: classification
primary_metric: AUC_weighted
target_column_name: churned
training_data:
  type: mltable
  path: azureml:churn-training-mltable@latest
n_cross_validations: 5
limits:
  max_trials: 8
  max_concurrent_trials: 2
  timeout_minutes: 60
  trial_timeout_minutes: 15
  enable_early_termination: true
featurization:
  mode: auto
training:
  enable_vote_ensemble: true
  enable_stack_ensemble: true`,
  'train-sweep-churn.yml': `# train-sweep-churn.yml: a sweep job that tunes the training script
$schema: https://azuremlschemas.azureedge.net/latest/sweepJob.schema.json
type: sweep
display_name: churn-sweep
experiment_name: churn-sweep
trial:
  code: ./src
  command: >-
    python train-churn.py
    --training-data \${{inputs.training_data}}
    --learning-rate \${{search_space.learning_rate}}
    --max-depth \${{search_space.max_depth}}
  environment: azureml:churn-sklearn-env@latest
inputs:
  training_data:
    type: uri_folder
    path: azureml:churn-training-data@latest
compute: azureml:cpu-cluster
sampling_algorithm: random
search_space:
  learning_rate:
    type: choice
    values: [0.3, 0.1, 0.05, 0.01]
  max_depth:
    type: choice
    values: [3, 5, 7]
objective:
  goal: maximize
  primary_metric: auc
limits:
  max_total_trials: 8
  max_concurrent_trials: 2
  timeout: 7200
early_termination:
  type: bandit
  slack_factor: 0.05
  evaluation_interval: 1
  delay_evaluation: 2`,
  'train-distributed-job.yml': `# train-distributed-job.yml: PyTorch distributed training on a GPU cluster
$schema: https://azuremlschemas.azureedge.net/latest/commandJob.schema.json
display_name: churn-nn-distributed
experiment_name: churn-distributed
code: ./src
command: python train-churn-nn.py --epochs 20 --batch-size 256 --checkpoint-dir \${{outputs.checkpoints}}
environment: azureml:churn-pytorch-gpu-env@latest
compute: azureml:gpu-cluster
resources:
  instance_count: 2
distribution:
  type: pytorch
  process_count_per_instance: 4
outputs:
  checkpoints:
    type: uri_folder`,
  'train-pipeline-churn.yml': `# train-pipeline-churn.yml: prepare, train and evaluate as one pipeline job
$schema: https://azuremlschemas.azureedge.net/latest/pipelineJob.schema.json
type: pipeline
display_name: churn-training-pipeline
experiment_name: churn-pipeline
inputs:
  raw_data:
    type: uri_folder
    path: azureml:churn-raw@latest
  n_estimators: 100
outputs:
  trained_model:
    type: mlflow_model
settings:
  default_compute: azureml:cpu-cluster
  continue_on_step_failure: false
jobs:
  prep:
    type: command
    component: azureml:churn-prep@latest
    inputs:
      raw_data: \${{parent.inputs.raw_data}}
    outputs:
      clean_data:
  train:
    type: command
    component: azureml:churn-train@latest
    inputs:
      training_data: \${{parent.jobs.prep.outputs.clean_data}}
      n_estimators: \${{parent.inputs.n_estimators}}
    outputs:
      model_output: \${{parent.outputs.trained_model}}
  evaluate:
    type: command
    component: azureml:churn-evaluate@latest
    inputs:
      model: \${{parent.jobs.train.outputs.model_output}}
      test_data: \${{parent.jobs.prep.outputs.clean_data}}`,
  'train-compare.py': `# train-compare.py: compare the runs of one experiment (education only)
import sys
import mlflow

experiment = sys.argv[sys.argv.index("--experiment") + 1] if "--experiment" in sys.argv else "churn-training"
metric = sys.argv[sys.argv.index("--metric") + 1] if "--metric" in sys.argv else "auc"

# MLflow inside Azure Machine Learning is already pointed at the workspace
runs = mlflow.search_runs(experiment_names=[experiment], order_by=[f"metrics.{metric} DESC"])
print(runs[["run_id", "params.n_estimators", "params.learning_rate", "params.max_depth", f"metrics.{metric}"]])`,
  'train-leaderboard.py': `# train-leaderboard.py: rank the trials of a sweep or an AutoML job (education only)
import sys
import mlflow

job = sys.argv[sys.argv.index("--job") + 1]
# the trials of a sweep or AutoML job are child runs of the parent job
children = mlflow.search_runs(search_all_experiments=True, filter_string=f"tags.mlflow.parentRunId = '{job}'")
print(children.sort_values("metrics.auc", ascending=False).head(10))`,
  'train-world-size.py': `# train-world-size.py: how many processes does a distributed job start? (education only)
import sys

nodes = int(sys.argv[sys.argv.index("--nodes") + 1])       # resources.instance_count
gpus = int(sys.argv[sys.argv.index("--gpus") + 1])         # process_count_per_instance
world_size = nodes * gpus
for node in range(nodes):
    for local_rank in range(gpus):
        print(f"node {node} gpu {local_rank} -> RANK={node * gpus + local_rank} LOCAL_RANK={local_rank} WORLD_SIZE={world_size}")`,
};
const SCRIPTS = ['train-churn.py', 'train-compare.py', 'train-leaderboard.py', 'train-world-size.py'];

/* ------------------------------------------------------------------ */
/* job specs (fresh copy per create, then --set overrides)             */
/* ------------------------------------------------------------------ */
type Spec = Record<string, any>;
const SPECS: Record<string, () => Spec> = {
  'train-churn-job.yml': () => ({ type: 'command', display_name: 'churn-train', experiment_name: 'churn-training', compute: 'azureml:cpu-cluster', environment: 'azureml:churn-sklearn-env@latest', inputs: { training_data: { type: 'uri_folder', path: 'azureml:churn-training-data@latest' }, n_estimators: 100, learning_rate: 0.1, max_depth: 6 } }),
  'train-automl-churn.yml': () => ({ type: 'automl', display_name: 'churn-automl', experiment_name: 'churn-automl', compute: 'azureml:cpu-cluster', task: 'classification', primary_metric: 'AUC_weighted', target_column_name: 'churned', training_data: { type: 'mltable', path: 'azureml:churn-training-mltable@latest' }, n_cross_validations: 5, limits: { max_trials: 8, max_concurrent_trials: 2, timeout_minutes: 60, enable_early_termination: true }, training: { enable_vote_ensemble: true, enable_stack_ensemble: true } }),
  'train-sweep-churn.yml': () => ({ type: 'sweep', display_name: 'churn-sweep', experiment_name: 'churn-sweep', compute: 'azureml:cpu-cluster', sampling_algorithm: 'random', search_space: { learning_rate: { type: 'choice', values: [0.3, 0.1, 0.05, 0.01] }, max_depth: { type: 'choice', values: [3, 5, 7] } }, objective: { goal: 'maximize', primary_metric: 'auc' }, limits: { max_total_trials: 8, max_concurrent_trials: 2, timeout: 7200 }, early_termination: { type: 'bandit', slack_factor: 0.05, evaluation_interval: 1, delay_evaluation: 2 } }),
  'train-distributed-job.yml': () => ({ type: 'command', display_name: 'churn-nn-distributed', experiment_name: 'churn-distributed', compute: 'azureml:gpu-cluster', environment: 'azureml:churn-pytorch-gpu-env@latest', resources: { instance_count: 2 }, distribution: { type: 'pytorch', process_count_per_instance: 4 } }),
  'train-pipeline-churn.yml': () => ({ type: 'pipeline', display_name: 'churn-training-pipeline', experiment_name: 'churn-pipeline', inputs: { raw_data: { type: 'uri_folder', path: 'azureml:churn-raw@latest' }, n_estimators: 100 }, settings: { default_compute: 'azureml:cpu-cluster', continue_on_step_failure: false }, jobs: { prep: { component: 'azureml:churn-prep@latest' }, train: { component: 'azureml:churn-train@latest' }, evaluate: { component: 'azureml:churn-evaluate@latest' } } }),
};

/* ------------------------------------------------------------------ */
/* helpers                                                              */
/* ------------------------------------------------------------------ */
const SUB = '00000000-0000-0000-0000-000000000000';
const RG = 'rg-mlops-prod';
const WS = 'mlw-churn-prod';
const wsid = `/subscriptions/${SUB}/resourceGroups/${RG}/providers/Microsoft.MachineLearningServices/workspaces/${WS}`;
const r3 = (n: number) => Math.round(n * 1000) / 1000;
/** Teaching formula: how well a gradient boosting model scores for these settings. */
const auc = (n: number, lr: number, d: number) => r3(0.915 - 0.018 * Math.abs(Math.log2(lr / 0.05)) - 0.012 * Math.abs(d - 5) - 0.05 * Math.exp(-n / 80));
const f1 = (a: number) => r3(a - 0.148);
const num = (v: unknown, dflt: number) => (typeof v === 'number' && !Number.isNaN(v) ? v : dflt);
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

interface Job { name: string; kind: 'command' | 'sweep' | 'automl' | 'distributed' | 'pipeline'; file: string; spec: Spec; status: 'Running' | 'Completed' | 'Canceled' | 'Failed'; steps?: { name: string; status: string }[]; note?: string }
interface Store { jobs: Job[]; n: number; done: Set<string> }
const store = (w: World): Store => { const a = adm(w); a.mlotrain ??= { jobs: [], n: 0, done: new Set<string>() } as Store; return a.mlotrain; };
const NAMES = ['amber_kite', 'calm_otter', 'keen_panda', 'swift_heron', 'brave_lemur', 'quiet_falcon', 'bright_ibex', 'gentle_stoat'];
const studio = (name: string) => `https://ml.azure.com/runs/${name}?wsid=${wsid}`;
const kindOf = (spec: Spec): Job['kind'] => (spec.type === 'sweep' ? 'sweep' : spec.type === 'automl' ? 'automl' : spec.type === 'pipeline' ? 'pipeline' : spec.distribution ? 'distributed' : 'command');

function setPath(obj: Spec, path: string, raw: string) {
  const keys = path.split('.');
  let cur = obj;
  for (const k of keys.slice(0, -1)) { if (typeof cur[k] !== 'object' || cur[k] === null) cur[k] = {}; cur = cur[k]; }
  const last = keys[keys.length - 1];
  if (/^(null|none)$/i.test(raw)) { delete cur[last]; return; }
  cur[last] = /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : /^true$/i.test(raw) ? true : /^false$/i.test(raw) ? false : raw;
}

/* ---- plans: what each kind of job does when it runs ---- */
interface Trial { name: string; lr: number; depth: number; auc: number; state: 'Completed' | 'Canceled' }
const LRS_RANDOM = [5, 1, 6, 10, 4, 0, 7, 11];
const LRS_BAYES = [4, 11, 7, 6, 8, 3, 10, 1];
function sweepPlan(job: Job): { trials: Trial[]; best?: Trial } {
  const sp = job.spec;
  const lrs: number[] = sp.search_space?.learning_rate?.values ?? [0.1];
  const ds: number[] = sp.search_space?.max_depth?.values ?? [5];
  const all: [number, number][] = [];
  lrs.forEach((l) => ds.forEach((d) => all.push([l, d])));
  const pick = sp.sampling_algorithm === 'grid' ? all.map((_, i) => i) : (sp.sampling_algorithm === 'bayesian' ? LRS_BAYES : LRS_RANDOM).filter((i) => i < all.length);
  const cap = num(sp.limits?.max_total_trials, 8);
  const trials: Trial[] = [];
  const et = sp.early_termination;
  for (const idx of pick.slice(0, cap)) {
    const [lr, depth] = all[idx];
    const a = auc(100, lr, depth);
    const prev = trials.filter((t) => t.state === 'Completed').map((t) => t.auc);
    let state: Trial['state'] = 'Completed';
    if (et && trials.length >= 2 && prev.length) {
      const best = Math.max(...prev);
      const sorted = [...prev].sort((x, y) => x - y);
      if (et.type === 'bandit' && a < best / (1 + num(et.slack_factor, 0.1))) state = 'Canceled';
      if (et.type === 'median_stopping' && a < sorted[Math.floor(sorted.length / 2)]) state = 'Canceled';
      if (et.type === 'truncation_selection' && a < sorted[Math.floor((sorted.length * num(et.truncation_percentage, 20)) / 100)]) state = 'Canceled';
    }
    trials.push({ name: `${job.name}_${trials.length + 1}`, lr, depth, auc: a, state });
  }
  const done = trials.filter((t) => t.state === 'Completed');
  const bestT = done.length ? done.reduce((b, t) => (t.auc > b.auc ? t : b)) : undefined;
  return { trials, best: bestT };
}

const AUTOML_ORDER: [string, number][] = [['LogisticRegression', 0.842], ['SGD', 0.831], ['RandomForest', 0.889], ['ExtremeRandomTrees', 0.886], ['LightGBM', 0.907], ['XGBoostClassifier', 0.904], ['GradientBoosting', 0.883], ['DecisionTree', 0.791]];
function automlPlan(job: Job): { trials: { name: string; algo: string; score: number }[] } {
  const sp = job.spec;
  const cap = Math.min(num(sp.limits?.max_trials, 8), AUTOML_ORDER.length);
  const base = AUTOML_ORDER.slice(0, cap).map(([algo, s]) => ({ algo, s }));
  const best = Math.max(...base.map((b) => b.s));
  const rows = [...base];
  if (sp.training?.enable_vote_ensemble !== false && base.length >= 2) rows.push({ algo: 'VotingEnsemble', s: r3(best + 0.006) });
  if (sp.training?.enable_stack_ensemble !== false && base.length >= 2) rows.push({ algo: 'StackEnsemble', s: r3(best + 0.003) });
  return { trials: rows.map((r, i) => ({ name: `${job.name}_${i + 1}`, algo: r.algo, score: r.s })) };
}

function distPlan(job: Job) {
  const nodes = num(job.spec.resources?.instance_count, 1);
  const procs = num(job.spec.distribution?.process_count_per_instance, 1);
  const world = nodes * procs;
  const minutes = world === 1 ? 480 : Math.round(480 / (world * 0.9));
  return { nodes, procs, world, minutes };
}

function pipelinePlan(job: Job, w: World): { steps: { name: string; status: string }[]; failed: boolean } {
  const s = store(w);
  const sp = job.spec;
  const n = num(sp.inputs?.n_estimators, 100);
  const prepKey = `prep:${JSON.stringify(sp.inputs?.raw_data)}:${JSON.stringify(sp.jobs?.prep)}`;
  const trainKey = `${prepKey}|train:${n}:${JSON.stringify(sp.jobs?.train)}`;
  const evalKey = `${trainKey}|eval:${JSON.stringify(sp.jobs?.evaluate)}`;
  if (n < 1) return { steps: [{ name: 'prep', status: s.done.has(prepKey) ? 'Reused' : 'Completed' }, { name: 'train', status: 'Failed' }, { name: 'evaluate', status: 'NotStarted' }], failed: true };
  return { steps: [{ name: 'prep', status: s.done.has(prepKey) ? 'Reused' : 'Completed' }, { name: 'train', status: s.done.has(trainKey) ? 'Reused' : 'Completed' }, { name: 'evaluate', status: s.done.has(evalKey) ? 'Reused' : 'Completed' }], failed: false };
}
function pipelineKeys(job: Job) {
  const sp = job.spec;
  const n = num(sp.inputs?.n_estimators, 100);
  const prepKey = `prep:${JSON.stringify(sp.inputs?.raw_data)}:${JSON.stringify(sp.jobs?.prep)}`;
  const trainKey = `${prepKey}|train:${n}:${JSON.stringify(sp.jobs?.train)}`;
  return [prepKey, trainKey, `${trainKey}|eval:${JSON.stringify(sp.jobs?.evaluate)}`];
}

const sweepMetricMissing = (job: Job) => !['auc', 'f1'].includes(String(job.spec.objective?.primary_metric));

/* ------------------------------------------------------------------ */
/* az ml job                                                            */
/* ------------------------------------------------------------------ */
const flagList = (p: Parsed, n: string) => p.flags[n] ?? [];

function jobJson(j: Job, status: string) {
  const sp = j.spec;
  const o: Record<string, unknown> = {
    display_name: sp.display_name ?? j.name,
    experiment_name: sp.experiment_name ?? 'Default',
    id: `azureml:/subscriptions/${SUB}/resourceGroups/${RG}/providers/Microsoft.MachineLearningServices/workspaces/${WS}/jobs/${j.name}`,
    name: j.name,
    resourceGroup: RG,
    status,
    type: j.kind === 'distributed' ? 'command' : j.kind,
    services: { Studio: { endpoint: studio(j.name), type: 'Studio' } },
  };
  if (sp.compute) o.compute = sp.compute;
  if (j.kind === 'sweep') Object.assign(o, { sampling_algorithm: sp.sampling_algorithm, objective: sp.objective, limits: sp.limits, early_termination: sp.early_termination ?? null });
  if (j.kind === 'automl') Object.assign(o, { task_type: sp.task, primary_metric: sp.primary_metric, target_column_name: sp.target_column_name, limits: sp.limits });
  if (j.kind === 'distributed') Object.assign(o, { resources: sp.resources, distribution: sp.distribution });
  if (j.kind === 'pipeline' && j.steps) o.jobs = Object.fromEntries(j.steps.map((s) => [s.name, { status: s.status }]));
  return o;
}

function validate(file: string, spec: Spec, kind: Job['kind']): { warn: string[] } {
  const warn: string[] = [];
  const bad = (m: string, code = 'ValidationError'): never => { throw new SimError(m, code); };
  if (kind === 'sweep') {
    const sa = spec.sampling_algorithm;
    if (!['random', 'grid', 'bayesian'].includes(sa)) bad(`sampling_algorithm '${sa}' is not valid. Use random, grid or bayesian.`);
    if (sa === 'bayesian' && spec.early_termination) bad(`Bayesian sampling does not support an early termination policy. Remove early_termination, or use random or grid sampling.`);
    const t = spec.early_termination?.type;
    if (t && !['bandit', 'median_stopping', 'truncation_selection'].includes(t)) bad(`early_termination type '${t}' is not valid. Use bandit, median_stopping or truncation_selection.`);
    if (sa === 'grid' && Object.values<any>(spec.search_space ?? {}).some((s) => !['choice', 'randint', 'qloguniform'].includes(s.type) && /uniform|normal/.test(s.type))) bad('Grid sampling supports discrete hyperparameters only (choice, randint). Use random sampling for continuous ranges.');
    if (!spec.objective?.primary_metric) bad(`objective.primary_metric is required: the metric each trial logs with MLflow.`);
    if (!['maximize', 'minimize'].includes(spec.objective?.goal)) bad(`objective.goal must be maximize or minimize.`);
  }
  if (kind === 'automl') {
    const tasks = ['classification', 'regression', 'forecasting', 'image_classification', 'image_object_detection', 'image_instance_segmentation', 'text_classification', 'text_ner'];
    if (!tasks.includes(spec.task)) bad(`task '${spec.task}' is not valid. Use ${tasks.join(', ')}.`);
    if (spec.training_data?.type !== 'mltable') bad(`AutoML training_data must be an MLTable (type: mltable). Got '${spec.training_data?.type ?? 'nothing'}'.`);
    if (!spec.target_column_name) bad(`target_column_name is required for ${spec.task}: the column the model predicts.`);
    if (spec.task === 'forecasting' && !(spec.forecasting?.time_column_name && spec.forecasting?.forecast_horizon)) bad(`A forecasting job needs forecasting.time_column_name and forecasting.forecast_horizon.`);
  }
  if (kind === 'distributed') {
    const d = spec.distribution?.type;
    if (!['pytorch', 'tensorflow', 'mpi'].includes(d)) bad(`distribution type '${d}' is not valid. Use pytorch, tensorflow or mpi.`);
    const nodes = num(spec.resources?.instance_count, 1);
    const procs = num(spec.distribution?.process_count_per_instance, 1);
    if (nodes === 1 && procs === 1) warn.push('Warning: instance_count 1 and process_count_per_instance 1 give a world size of 1. Nothing is distributed.');
    if (spec.compute === 'azureml:gpu-cluster' && procs > 4) warn.push(`Warning: ${procs} processes per node but Standard_NC96ads_A100_v4 has 4 GPUs. Use one process per GPU.`);
    if (spec.compute === 'azureml:gpu-cluster' && nodes > 2) warn.push(`Warning: gpu-cluster allows at most 2 nodes. The job will wait in Queued until the cluster maximum is raised.`);
  }
  if (kind === 'pipeline' && !spec.jobs) bad(`A pipeline job needs a jobs section with at least one step.`);
  void file;
  return { warn };
}

const AZ: Record<string, Cmd | Handler> = {
  'ml job create': (p: Parsed, w: World) => {
    req(p, [['--file', '-f']]);
    const file = (one(p, '--file') ?? '').replace(/^\.\//, '');
    const make = SPECS[file];
    if (!make) throw new SimError(`Cannot find the job file '${file}'. Job files here: ${Object.keys(SPECS).join(', ')}`, 'FileNotFound');
    const spec = make();
    for (const kv of flagList(p, '--set')) {
      const i = kv.indexOf('=');
      if (i < 1) throw new SimError(`--set needs key=value, got '${kv}'.`, 'InvalidArgument');
      setPath(spec, kv.slice(0, i), kv.slice(i + 1));
    }
    const kind = kindOf(spec);
    const s = store(w);
    const name = one(p, '--name') ?? NAMES[s.n % NAMES.length] + '_' + String(s.n + 1).padStart(2, '0');
    if (s.jobs.some((j) => j.name === name)) throw new SimError(`A job named '${name}' already exists in experiment '${spec.experiment_name}'. Job names must be unique.`, 'Conflict');
    let warn: string[] = [];
    try {
      warn = validate(file, spec, kind).warn;
    } catch (e) {
      if (e instanceof SimError) { w.emit('mlo.train.rejected', { file, kind, reason: e.message.split('.')[0] }); }
      throw e;
    }
    s.n++;
    const job: Job = { name, kind, file, spec, status: 'Running' };
    if (kind === 'pipeline') job.steps = pipelinePlan(job, w).steps.map((x) => ({ name: x.name, status: 'Running' }));
    s.jobs.push(job);
    w.emit('mlo.train.job', { name, kind, file, experiment: spec.experiment_name, compute: spec.compute ?? spec.settings?.default_compute, sampling: spec.sampling_algorithm, early: spec.early_termination?.type, world: kind === 'distributed' ? distPlan(job).world : undefined, overrides: flagList(p, '--set').length });
    return { out: [...warn, json(jobJson(job, 'Starting'))].join('\n') };
  },
  'ml job show': (p: Parsed, w: World) => {
    req(p, [['--name', '-n']]);
    const j = findJob(w, one(p, '--name')!);
    w.emit('mlo.train.show', { name: j.name, kind: j.kind, status: j.status });
    return { out: json(jobJson(j, j.status)) };
  },
  'ml job list': (p: Parsed, w: World) => {
    const rows = [
      { Name: 'churn-gbm-001', Experiment: 'churn-training', Type: 'command', Status: 'Completed' },
      { Name: 'churn-gbm-002', Experiment: 'churn-training', Type: 'command', Status: 'Completed' },
      { Name: 'churn-gbm-003', Experiment: 'churn-training', Type: 'command', Status: 'Completed' },
      { Name: 'churn-gbm-004', Experiment: 'churn-training', Type: 'command', Status: 'Completed' },
      ...store(w).jobs.map((j) => ({ Name: j.name, Experiment: j.spec.experiment_name ?? 'Default', Type: j.kind === 'distributed' ? 'command' : j.kind, Status: j.status })),
    ];
    w.emit('mlo.train.list', { count: rows.length });
    const o = (one(p, '--output', '-o') ?? '').toLowerCase();
    if (o === 'table') return { out: table(rows, ['Name', 'Experiment', 'Type', 'Status']) };
    return { out: json(rows.map((r) => ({ name: r.Name, experiment_name: r.Experiment, type: r.Type, status: r.Status }))) };
  },
  'ml job stream': (p: Parsed, w: World) => {
    req(p, [['--name', '-n']]);
    const j = findJob(w, one(p, '--name')!);
    const out = [`RunId: ${j.name}`, `Web View: ${studio(j.name)}`, '', 'Streaming azureml-logs/70_driver_log.txt', '========================================'];
    if (j.status !== 'Running') {
      out.push(`The job already ended with status ${j.status}.`);
      w.emit('mlo.train.stream', { name: j.name, kind: j.kind, status: j.status, already: true });
      return { out: out.join('\n') };
    }
    finish(j, w, out);
    out.push('', 'Execution Summary', '=================', `RunId: ${j.name}`, `Status: ${j.status}`);
    w.emit('mlo.train.stream', { name: j.name, kind: j.kind, status: j.status, already: false });
    return (j.status as string) === 'Failed' ? { out: out.join('\n'), error: j.note } : { out: out.join('\n') };
  },
  'ml job cancel': (p: Parsed, w: World) => {
    req(p, [['--name', '-n']]);
    const j = findJob(w, one(p, '--name')!);
    if (j.status !== 'Running') throw new SimError(`The job '${j.name}' is already ${j.status} and can't be canceled.`, 'InvalidState');
    j.status = 'Canceled';
    if (j.steps) j.steps = j.steps.map((s) => ({ name: s.name, status: 'Canceled' }));
    w.emit('mlo.train.cancel', { name: j.name, kind: j.kind });
    return { out: json({ name: j.name, status: 'CancelRequested' }) };
  },
};
export function az(tokens: string[], w: World): AdminOut | null {
  return run(AZ, tokens, w);
}

function findJob(w: World, name: string): Job {
  const j = store(w).jobs.find((x) => x.name === name);
  if (!j) throw new SimError(`The job '${name}' was not found in workspace '${WS}'. List jobs with: az ml job list -o table`, 'ResourceNotFound');
  return j;
}

/** Run a job to the end and write its log lines. */
function finish(j: Job, w: World, out: string[]) {
  const t = '[2026-12-18 09:' + '12' + ']';
  const detail: Record<string, unknown> = { name: j.name, kind: j.kind };
  if (j.kind === 'command') {
    const sp = j.spec.inputs ?? {};
    const a = auc(num(sp.n_estimators, 100), num(sp.learning_rate, 0.1), num(sp.max_depth, 6));
    out.push(`${t} Loading training data from azureml:churn-training-data@latest: 7,043 rows, 21 columns`, `${t} Training GradientBoostingClassifier(n_estimators=${num(sp.n_estimators, 100)}, learning_rate=${num(sp.learning_rate, 0.1)}, max_depth=${num(sp.max_depth, 6)})`, `${t} mlflow.log_metric auc=${a} f1=${f1(a)}`, `${t} Model logged to outputs as an MLflow model`);
    j.status = 'Completed';
    detail.auc = a;
  } else if (j.kind === 'sweep') {
    if (sweepMetricMissing(j)) {
      j.status = 'Failed';
      j.note = `UserError: the primary metric '${j.spec.objective?.primary_metric}' was never logged by the trial. Trials must call mlflow.log_metric with this exact name (this script logs auc and f1).`;
      out.push(`${t} Trial 1 finished without logging '${j.spec.objective?.primary_metric}'`, j.note);
      detail.reason = 'metric-not-logged';
    } else {
      const { trials, best } = sweepPlan(j);
      for (const tr of trials) out.push(`${t} ${tr.name}  learning_rate=${tr.lr} max_depth=${tr.depth}  ${tr.state === 'Completed' ? `auc=${tr.auc}` : `auc=${tr.auc}  stopped by the ${j.spec.early_termination?.type} policy`}`);
      out.push(`${t} Best trial: ${best?.name} auc=${best?.auc}`);
      j.status = 'Completed';
      Object.assign(detail, { trials: trials.length, canceled: trials.filter((x) => x.state === 'Canceled').length, best: best?.auc, sampling: j.spec.sampling_algorithm });
    }
  } else if (j.kind === 'automl') {
    const { trials } = automlPlan(j);
    for (const tr of trials) out.push(`${t} ${tr.name}  ${tr.algo.padEnd(20)} ${j.spec.primary_metric}=${tr.score}`);
    const best = trials.reduce((b, x) => (x.score > b.score ? x : b));
    out.push(`${t} Best model: ${best.algo} (${best.score}). Featurization applied: imputation, encoding, scaling.`);
    j.status = 'Completed';
    Object.assign(detail, { trials: trials.length, best: best.score, bestAlgo: best.algo });
  } else if (j.kind === 'distributed') {
    const d = distPlan(j);
    out.push(`${t} Distribution: ${j.spec.distribution.type}, ${d.nodes} node(s) x ${d.procs} process(es) = world size ${d.world}`);
    for (let r = 0; r < Math.min(d.world, 3); r++) out.push(`${t} rank ${r} of ${d.world}: epoch 1 loss=0.4${9 - r}`);
    if (d.world > 3) out.push(`${t} … ${d.world - 3} more ranks reporting`);
    out.push(`${t} Checkpoint saved to outputs/checkpoints at epoch 10 and 20`, `${t} Training time: about ${d.minutes} minutes (single process: 480)`);
    j.status = 'Completed';
    Object.assign(detail, { world: d.world, nodes: d.nodes, procs: d.procs, minutes: d.minutes });
  } else {
    const plan = pipelinePlan(j, w);
    j.steps = plan.steps;
    for (const s of plan.steps) out.push(`${t} step ${s.name.padEnd(9)} ${s.status}${s.status === 'Failed' ? ' (n_estimators must be at least 1)' : ''}`);
    if (plan.failed) { j.status = 'Failed'; j.note = 'UserError: step train failed, so evaluate did not start (continue_on_step_failure is false).'; out.push(j.note); }
    else { j.status = 'Completed'; for (const k of pipelineKeys(j)) store(w).done.add(k); }
    Object.assign(detail, { steps: plan.steps.map((s) => `${s.name}:${s.status}`), reused: plan.steps.filter((s) => s.status === 'Reused').map((s) => s.name), failed: plan.failed });
  }
  w.emit('mlo.train.done', { ...detail, status: j.status });
}

/* ------------------------------------------------------------------ */
/* MLflow tracking: experiments and runs                                 */
/* ------------------------------------------------------------------ */
interface RunRec { id: string; exp: string; params: Record<string, string | number>; metrics: Record<string, number>; status: string; parent?: string }
const SEEDS: RunRec[] = [[100, 0.3, 3], [100, 0.1, 6], [200, 0.1, 5], [300, 0.05, 5]].map(([n, lr, d], i) => {
  const a = auc(n, lr, d);
  return { id: `churn-gbm-00${i + 1}`, exp: 'churn-training', params: { n_estimators: n, learning_rate: lr, max_depth: d }, metrics: { auc: a, f1: f1(a) }, status: 'FINISHED' };
});
const BASE_EXPS = ['Default', 'churn-training', 'churn-sweep', 'churn-automl', 'churn-distributed', 'churn-pipeline'];

function allRuns(w: World): RunRec[] {
  const out = [...SEEDS];
  for (const j of store(w).jobs) {
    const exp = j.spec.experiment_name ?? 'Default';
    const done = j.status === 'Completed';
    const st = done ? 'FINISHED' : j.status === 'Running' ? 'RUNNING' : j.status === 'Canceled' ? 'KILLED' : 'FAILED';
    if (j.kind === 'command') {
      const sp = j.spec.inputs ?? {};
      const n = num(sp.n_estimators, 100), lr = num(sp.learning_rate, 0.1), d = num(sp.max_depth, 6);
      out.push({ id: j.name, exp, params: { n_estimators: n, learning_rate: lr, max_depth: d }, metrics: done ? { auc: auc(n, lr, d), f1: f1(auc(n, lr, d)) } : {}, status: st });
    } else if (j.kind === 'sweep' && done) {
      for (const t of sweepPlan(j).trials) out.push({ id: t.name, exp, params: { n_estimators: 100, learning_rate: t.lr, max_depth: t.depth }, metrics: { auc: t.auc, f1: f1(t.auc) }, status: t.state === 'Completed' ? 'FINISHED' : 'KILLED', parent: j.name });
    } else if (j.kind === 'automl' && done) {
      for (const t of automlPlan(j).trials) out.push({ id: t.name, exp, params: { algorithm: t.algo }, metrics: { AUC_weighted: t.score }, status: 'FINISHED', parent: j.name });
    } else if (j.kind === 'distributed') {
      const d = distPlan(j);
      out.push({ id: j.name, exp, params: { instance_count: d.nodes, process_count_per_instance: d.procs, world_size: d.world }, metrics: done ? { val_auc: 0.921, train_minutes: d.minutes } : {}, status: st });
    } else if (j.kind === 'pipeline') {
      const n = num(j.spec.inputs?.n_estimators, 100);
      out.push({ id: `${j.name}_train`, exp, params: { n_estimators: n, learning_rate: 0.1, max_depth: 6 }, metrics: done ? { auc: auc(n, 0.1, 6), f1: f1(auc(n, 0.1, 6)) } : {}, status: st, parent: j.name });
    } else out.push({ id: j.name, exp, params: {}, metrics: {}, status: st });
  }
  return out;
}
function expNames(w: World): string[] {
  const names = [...BASE_EXPS];
  for (const j of store(w).jobs) { const e = j.spec.experiment_name; if (e && !names.includes(e)) names.push(e); }
  return names;
}

function mlflowCmd(rest: string[], w: World): AdminOut {
  const p = parse(rest);
  const sub = p.words.slice(0, 2).join(' ');
  const names = expNames(w);
  if (sub === 'experiments search') {
    w.emit('mlo.train.mlflow', { cmd: 'experiments search', count: names.length });
    const rows = names.map((n, i) => ({ 'Experiment Id': String(i), Name: n, 'Artifact Location': `azureml://experiments/${n}` }));
    return { out: table(rows, ['Experiment Id', 'Name', 'Artifact Location']) };
  }
  if (sub === 'runs list') {
    const id = one(p, '--experiment-id');
    if (id === undefined) return { error: 'Error: Missing option \'--experiment-id\'.' };
    const exp = names[Number(id)];
    if (!exp) return { error: `Error: Experiment with id '${id}' does not exist. Find ids with: mlflow experiments search` };
    const runs = allRuns(w).filter((r) => r.exp === exp);
    w.emit('mlo.train.mlflow', { cmd: 'runs list', experiment: exp, count: runs.length });
    if (!runs.length) return { out: `(no runs in experiment ${exp} yet)` };
    return { out: table(runs.map((r) => ({ Date: '2026-12-18 09:1' + (r.id.length % 10), Name: r.id, ID: r.id, Status: r.status })), ['Date', 'Name', 'ID', 'Status']) };
  }
  if (sub === 'runs describe') {
    const id = one(p, '--run-id');
    if (!id) return { error: 'Error: Missing option \'--run-id\'.' };
    const r = allRuns(w).find((x) => x.id === id);
    if (!r) return { error: `mlflow.exceptions.MlflowException: Run '${id}' not found` };
    w.emit('mlo.train.mlflow', { cmd: 'runs describe', run: id, experiment: r.exp });
    return { out: json({ info: { run_id: r.id, experiment_id: String(expNames(w).indexOf(r.exp)), status: r.status }, data: { metrics: r.metrics, params: Object.fromEntries(Object.entries(r.params).map(([k, v]) => [k, String(v)])), tags: { 'mlflow.runName': r.id, ...(r.parent ? { 'mlflow.parentRunId': r.parent } : {}) } } }) };
  }
  return { error: 'Usage: mlflow experiments search | mlflow runs list --experiment-id <id> | mlflow runs describe --run-id <run>' };
}

/* ------------------------------------------------------------------ */
/* python scripts                                                       */
/* ------------------------------------------------------------------ */
const flag = (argv: string[], name: string) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };

const RUN: Record<string, (argv: string[], w: World) => string> = {
  'train-churn.py': (argv, w) => {
    const n = Number(flag(argv, '--n-estimators') ?? 100), lr = Number(flag(argv, '--learning-rate') ?? 0.1), d = Number(flag(argv, '--max-depth') ?? 6);
    if ([n, lr, d].some((x) => Number.isNaN(x))) throw new SimError('train-churn.py: error: argument value must be a number', 'Python');
    const a = auc(n, lr, d);
    w.emit('mlo.train.script', { file: 'train-churn.py', n, lr, d, auc: a, submitted: false });
    return [`Ran in this terminal on compute instance ci-churn-dev (not a job).`, `Training GradientBoostingClassifier(n_estimators=${n}, learning_rate=${lr}, max_depth=${d})`, `auc=${a}  f1=${f1(a)}`, `Nothing was submitted: no job, no recorded environment, no compute cluster. To make the run repeatable, submit it with az ml job create.`].join('\n');
  },
  'train-compare.py': (argv, w) => {
    const experiment = flag(argv, '--experiment') ?? 'churn-training';
    const metric = flag(argv, '--metric') ?? 'auc';
    if (!expNames(w).includes(experiment)) throw new SimError(`mlflow.exceptions.MlflowException: No experiment named '${experiment}'. Names: ${expNames(w).join(', ')}`, 'Python');
    const runs = allRuns(w).filter((r) => r.exp === experiment && r.status === 'FINISHED');
    if (!runs.length) throw new SimError(`ValueError: experiment '${experiment}' has no finished runs yet. Stream your jobs to the end first.`, 'Python');
    if (!runs.some((r) => metric in r.metrics)) throw new SimError(`KeyError: 'metrics.${metric}'. Metrics logged here: ${[...new Set(runs.flatMap((r) => Object.keys(r.metrics)))].join(', ')}`, 'Python');
    const sorted = runs.filter((r) => metric in r.metrics).sort((a, b) => b.metrics[metric] - a.metrics[metric]);
    const keys = [...new Set(sorted.flatMap((r) => Object.keys(r.params)))];
    const rows = sorted.map((r) => ({ run_id: r.id, ...Object.fromEntries(keys.map((k) => [k, r.params[k] ?? ''])), [metric]: r.metrics[metric] }));
    const best = sorted[0];
    w.emit('mlo.train.compare', { experiment, metric, best: best.id, bestValue: best.metrics[metric], count: sorted.length });
    return [`Experiment ${experiment}, sorted by metrics.${metric} descending`, table(rows, ['run_id', ...keys, metric]), '', `Best run: ${best.id} (${metric} ${best.metrics[metric]})`].join('\n');
  },
  'train-leaderboard.py': (argv, w) => {
    const name = flag(argv, '--job');
    if (!name) throw new SimError('usage: python train-leaderboard.py --job <sweep or AutoML job name>', 'Python');
    const j = findJob(w, name);
    if (j.kind !== 'sweep' && j.kind !== 'automl') throw new SimError(`ValueError: '${name}' is a ${j.kind} job. Only sweep and AutoML jobs have child trials.`, 'Python');
    if (j.status !== 'Completed') throw new SimError(`ValueError: '${name}' is ${j.status}. Stream the job to the end first: az ml job stream -n ${name}`, 'Python');
    if (j.kind === 'sweep') {
      const { trials, best } = sweepPlan(j);
      const rows = [...trials].sort((a, b) => b.auc - a.auc).map((t) => ({ trial: t.name, learning_rate: t.lr, max_depth: t.depth, auc: t.auc, state: t.state }));
      w.emit('mlo.train.leaderboard', { job: name, kind: 'sweep', best: best?.auc, trials: trials.length, canceled: trials.filter((t) => t.state === 'Canceled').length, sampling: j.spec.sampling_algorithm });
      return [table(rows, ['trial', 'learning_rate', 'max_depth', 'auc', 'state']), '', `Best trial: ${best?.name} (auc ${best?.auc})`].join('\n');
    }
    const { trials } = automlPlan(j);
    const ranked = [...trials].sort((a, b) => b.score - a.score);
    w.emit('mlo.train.leaderboard', { job: name, kind: 'automl', best: ranked[0].score, bestAlgo: ranked[0].algo, trials: trials.length });
    return [table(ranked.map((t, i) => ({ rank: i + 1, trial: t.name, algorithm: t.algo, [j.spec.primary_metric]: t.score })), ['rank', 'trial', 'algorithm', j.spec.primary_metric]), '', `Best model: ${ranked[0].algo} (${j.spec.primary_metric} ${ranked[0].score}). Open it in the studio to see the feature importance.`].join('\n');
  },
  'train-world-size.py': (argv, w) => {
    const nodes = Number(flag(argv, '--nodes')), gpus = Number(flag(argv, '--gpus'));
    if (!Number.isInteger(nodes) || !Number.isInteger(gpus) || nodes < 1 || gpus < 1) throw new SimError('usage: python train-world-size.py --nodes <instance_count> --gpus <process_count_per_instance>', 'Python');
    const world = nodes * gpus;
    const lines: string[] = [];
    for (let n = 0; n < nodes; n++) for (let g = 0; g < gpus; g++) lines.push(`node ${n} gpu ${g} -> RANK=${n * gpus + g} LOCAL_RANK=${g} WORLD_SIZE=${world}`);
    w.emit('mlo.train.world', { nodes, gpus, world });
    return [...lines, '', `World size ${world}: Azure Machine Learning sets MASTER_ADDR, MASTER_PORT, RANK, LOCAL_RANK and WORLD_SIZE for every process.`].join('\n');
  },
};

/* ------------------------------------------------------------------ */
/* shell: mlflow, cat and python                                        */
/* ------------------------------------------------------------------ */
export function shell(tokens: string[], w: World): AdminOut | null {
  const c = tokens[0]?.toLowerCase();
  const rest = tokens.slice(1);
  if (c === 'mlflow') return mlflowCmd(rest, w);
  if (c === 'cat' && rest[0] && FILES[rest[0]]) {
    w.emit('py.view', { file: rest[0] });
    return { out: FILES[rest[0]] };
  }
  if ((c === 'python' || c === 'python3') && rest[0] && SCRIPTS.includes(rest[0])) {
    const file = rest[0];
    const argv = rest.slice(1);
    try {
      const out = RUN[file](argv, w);
      w.emit('py.run', { file, ok: true, args: argv });
      return { out };
    } catch (e) {
      if (e instanceof SimError) {
        w.emit('py.run', { file, ok: false, args: argv, error: e.message.split('\n')[0] });
        return { error: `Traceback (most recent call last):\n  File "/home/learner/${file}", line 9, in <module>\n${e.message}` };
      }
      throw e;
    }
  }
  return null;
}

export const COMPLETIONS: string[] = [
  'az ml job create', 'az ml job show', 'az ml job list', 'az ml job stream', 'az ml job cancel',
  'mlflow experiments search', 'mlflow runs list', 'mlflow runs describe',
  ...SCRIPTS.map((s) => `python ${s}`), ...Object.keys(FILES).map((s) => `cat ${s}`),
];
