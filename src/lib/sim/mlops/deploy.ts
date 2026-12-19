/**
 * AI-300 "deploy" Cloud Shell commands (EDUCATION ONLY). Return null for
 * anything this area doesn't own (see the ownership list in ./index.ts).
 *
 * Paths claimed: az ml model, az ml online-endpoint, az ml online-deployment,
 * az ml batch-endpoint, az ml batch-deployment, az ml schedule. Shell: `cat`
 * and `python` only for files named deploy-*, and `curl` only when it posts
 * a deploy-* file.
 *
 * Nothing calls Azure or a model. Files are built in (see FILES); every state
 * change emits one `mlo.deploy.*` event the labs check. Numbers in the
 * reports (drift scores, latency, fairness gaps) are teaching examples, not
 * Azure defaults or limits.
 */
import type { World } from '../world';
import { SimError, SUB_ID, run, one, many, has, req, json, now, uuid, adm, lc, out, type AdminOut, type Parsed, type Handler, type Cmd } from '../admin/kit';

const WS = 'mlw-churn-prod';
const RG = 'rg-mlops-prod';
const BASE = `/subscriptions/${SUB_ID}/resourceGroups/${RG}/providers/Microsoft.MachineLearningServices/workspaces/${WS}`;
const EXTRA: Record<string, string> = { '-v': '--version', '-e': '--endpoint-name', '-w': '--workspace-name', '-l': '--lines' };

/* ------------------------------------------------------------------ */
/* built-in files                                                      */
/* ------------------------------------------------------------------ */
const FILES: Record<string, string> = {
  'deploy-mlmodel.txt': `# MLmodel (the file that makes this an MLflow model)
artifact_path: model
flavors:
  python_function:
    env: conda.yaml
    loader_module: mlflow.sklearn
    model_path: model.pkl
    predict_fn: predict
    python_version: 3.10.14
  sklearn:
    pickled_model: model.pkl
    sklearn_version: 1.3.2
mlflow_version: 2.17.0
signature:
  inputs: '[{"name": "tenure_months", "type": "long"}, {"name": "monthly_charges", "type": "double"}, {"name": "support_calls_30d", "type": "long"}, {"name": "contract_type", "type": "string"}]'
  outputs: '[{"type": "tensor", "tensor-spec": {"dtype": "int64", "shape": [-1]}}]'`,
  'deploy-model-v1.yml': `$schema: https://azuremlschemas.azureedge.net/latest/model.schema.json
name: churn-model
version: 1
type: mlflow_model
path: azureml://jobs/churn-train-0041/outputs/artifacts/paths/model/
description: Churn classifier, baseline trained on the 2025 snapshot
tags:
  stage: production`,
  'deploy-model-v2.yml': `$schema: https://azuremlschemas.azureedge.net/latest/model.schema.json
name: churn-model
version: 2
type: mlflow_model
path: ./churn-model-v2
description: Churn classifier trained on feature store features
tags:
  stage: candidate`,
  'deploy-model-v2-artifacts.txt': `churn-model-v2/
  MLmodel
  model.pkl
  conda.yaml
  python_env.yaml
  requirements.txt
  feature_retrieval_spec.yaml    <- must have exactly this name so the platform recognises it`,
  'deploy-feature-retrieval-spec.yaml': `# feature_retrieval_spec.yaml (simplified for teaching)
# Which features the model needs, and which feature store holds them.
feature_stores:
  - workspace: fs-churn
    features:
      - feature_set: customer_activity:1
        names: [tenure_months, support_calls_30d, monthly_charges]
      - feature_set: billing:2
        names: [late_payments_90d, contract_type]`,
  'deploy-endpoint.yml': `$schema: https://azuremlschemas.azureedge.net/latest/managedOnlineEndpoint.schema.json
name: churn-ep
auth_mode: key`,
  'deploy-blue.yml': `$schema: https://azuremlschemas.azureedge.net/latest/managedOnlineDeployment.schema.json
name: blue
endpoint_name: churn-ep
model: azureml:churn-model:1
environment: azureml:churn-env:2
code_configuration:
  code: ./src
  scoring_script: score.py
instance_type: Standard_DS3_v2
instance_count: 1
data_collector:
  collections:
    model_inputs:
      enabled: 'True'
    model_outputs:
      enabled: 'True'`,
  'deploy-green.yml': `$schema: https://azuremlschemas.azureedge.net/latest/managedOnlineDeployment.schema.json
name: green
endpoint_name: churn-ep
model: azureml:churn-model:2
environment: azureml:churn-env:2
code_configuration:
  code: ./src
  scoring_script: score.py
instance_type: Standard_DS3_v2
instance_count: 1
data_collector:
  collections:
    model_inputs:
      enabled: 'True'
    model_outputs:
      enabled: 'True'`,
  'deploy-green-bad.yml': `$schema: https://azuremlschemas.azureedge.net/latest/managedOnlineDeployment.schema.json
name: green
endpoint_name: churn-ep
model: azureml:churn-model:2
environment: azureml:churn-env:1      # the old environment: conda file has no xgboost
code_configuration:
  code: ./src
  scoring_script: score.py
instance_type: Standard_DS3_v2
instance_count: 1`,
  'deploy-sample.json': `{
  "input_data": {
    "columns": ["tenure_months", "monthly_charges", "support_calls_30d", "contract_type"],
    "data": [[4, 79.5, 3, "month-to-month"], [48, 42.0, 0, "two-year"]]
  }
}`,
  'deploy-sample-bad.json': `{
  "input_data": {
    "columns": ["monthly_charges", "support_calls_30d", "contract_type"],
    "data": [[79.5, 3, "month-to-month"]]
  }
}`,
  'deploy-batch-endpoint.yml': `$schema: https://azuremlschemas.azureedge.net/latest/batchEndpoint.schema.json
name: churn-batch
description: Nightly scoring of every customer`,
  'deploy-batch-deployment.yml': `$schema: https://azuremlschemas.azureedge.net/latest/modelBatchDeployment.schema.json
name: churn-batch-v1
endpoint_name: churn-batch
model: azureml:churn-model:1
compute: azureml:cpu-cluster
resources:
  instance_count: 2
settings:
  max_concurrency_per_instance: 2
  mini_batch_size: 10
  output_action: append_row
  output_file_name: predictions.csv
  retry_settings:
    max_retries: 3
    timeout: 300`,
  'deploy-monitor.yml': `$schema: http://azureml/sdk-2-0/Schedule.json
name: churn_model_monitoring
display_name: Churn model monitoring
description: Out-of-box monitoring, built-in signals and smart defaults
trigger:
  type: recurrence
  frequency: day
  interval: 1
  schedule:
    hours: 3
    minutes: 15
create_monitor:
  compute:
    instance_type: standard_e4s_v3
    runtime_version: "3.4"
  monitoring_target:
    ml_task: classification
    endpoint_deployment_id: azureml:churn-ep:blue
  alert_notification:
    emails:
      - mlops@contoso.com`,
  'deploy-monitor-advanced.yml': `$schema: http://azureml/sdk-2-0/Schedule.json
name: churn_monitor_advanced
display_name: Churn model monitoring, advanced
trigger:
  type: recurrence
  frequency: day
  interval: 1
create_monitor:
  compute:
    instance_type: standard_e4s_v3
    runtime_version: "3.4"
  monitoring_target:
    ml_task: classification
    endpoint_deployment_id: azureml:churn-ep:blue
  monitoring_signals:
    churn_data_drift:
      type: data_drift
      reference_data:
        input_data: { path: "azureml:churn-train-data:1", type: mltable }
        data_context: training
      alert_enabled: true
      metric_thresholds:
        numerical: { jensen_shannon_distance: 0.1 }
        categorical: { pearsons_chi_squared_test: 0.02 }
    churn_data_quality:
      type: data_quality
      alert_enabled: true
      metric_thresholds:
        numerical: { null_value_rate: 0.05 }
        categorical: { out_of_bounds_rate: 0.03 }
    churn_feature_attribution_drift:
      type: feature_attribution_drift
      reference_data:
        input_data: { path: "azureml:churn-train-data:1", type: mltable }
        data_context: training
      alert_enabled: true
      metric_thresholds:
        normalized_discounted_cumulative_gain: 0.9
  alert_notification:
    emails:
      - mlops@contoso.com`,
  'deploy-retrain-pipeline.yml': `$schema: https://azuremlschemas.azureedge.net/latest/pipelineJob.schema.json
type: pipeline
display_name: churn-retrain
settings:
  default_compute: azureml:cpu-cluster
jobs:
  prep:
    type: command
    component: azureml:churn-prep:3
  train:
    type: command
    component: azureml:churn-train:5
    inputs: { data: \${{parent.jobs.prep.outputs.clean}} }
  register:
    type: command
    component: azureml:register-if-better:2      # registers a new churn-model version only if it beats the current one
    inputs: { model: \${{parent.jobs.train.outputs.model}} }`,
  'deploy-retrain-schedule.yml': `$schema: https://azuremlschemas.azureedge.net/latest/schedule.schema.json
name: churn_retrain_weekly
display_name: Retrain churn model every Sunday
trigger:
  type: cron
  expression: "0 2 * * 0"
  time_zone: UTC
create_job: ./deploy-retrain-pipeline.yml`,
  'deploy-rai-pipeline.yml': `$schema: https://azuremlschemas.azureedge.net/latest/pipelineJob.schema.json
type: pipeline
display_name: churn-rai-dashboard
jobs:
  constructor:
    type: command
    component: azureml://registries/azureml/components/microsoft_azureml_rai_tabular_insight_constructor/versions/<version>
    inputs: { title: "churn-model:2", task_type: classification, model_info: "churn-model:2", target_column_name: churned }
  error_analysis:
    type: command
    component: azureml://registries/azureml/components/microsoft_azureml_rai_tabular_erroranalysis/versions/<version>
    inputs: { rai_insights_dashboard: \${{parent.jobs.constructor.outputs.rai_insights_dashboard}} }
  explanation:
    type: command
    component: azureml://registries/azureml/components/microsoft_azureml_rai_tabular_explanation/versions/<version>
    inputs: { rai_insights_dashboard: \${{parent.jobs.constructor.outputs.rai_insights_dashboard}} }
  gather:
    type: command
    component: azureml://registries/azureml/components/microsoft_azureml_rai_tabular_insight_gather/versions/<version>
    inputs: { constructor: \${{parent.jobs.constructor.outputs.rai_insights_dashboard}}, insight_1: \${{parent.jobs.error_analysis.outputs.error_analysis}}, insight_2: \${{parent.jobs.explanation.outputs.explanation}} }`,
};

const SCRIPTS: Record<string, string> = {
  'deploy-rai-scorecard.py': `# deploy-rai-scorecard.py: prints one section of the responsible AI dashboard for a registered model
# usage: python deploy-rai-scorecard.py [--model churn-model:2] [--section overview|error-analysis|fairness|interpretability|counterfactual|causal]`,
  'deploy-drift-report.py': `# deploy-drift-report.py: shows the latest run of a model monitor, signal by signal
# usage: python deploy-drift-report.py [--monitor churn_model_monitoring] [--signal data_drift|prediction_drift|data_quality|feature_attribution_drift|all]`,
  'deploy-endpoint-metrics.py': `# deploy-endpoint-metrics.py: Azure Monitor style metrics for the churn-ep endpoint, last hour
# usage: python deploy-endpoint-metrics.py [--deployment blue|green]`,
  'deploy-retrain-trigger.py': `# deploy-retrain-trigger.py: the decision rule behind the retraining trigger
# usage: python deploy-retrain-trigger.py --signal data_drift|data_quality|model_performance --value <number> [--consecutive <runs>]
# rules: drift above its threshold in 2 runs in a row, or accuracy under 0.82, starts retraining.
#        Data quality problems alert the data owner instead: retraining on broken data makes things worse.`,
};

/* ------------------------------------------------------------------ */
/* state                                                               */
/* ------------------------------------------------------------------ */
interface Model { name: string; version: string; type: string; path: string; spec: boolean; archived: boolean; tags: Record<string, string>; description: string }
interface Dep { name: string; model: string; env: string; instanceType: string; count: number; collector: boolean; failed: boolean; kind: 'online' | 'batch'; compute?: string; created: string }
interface Ep { name: string; kind: 'online' | 'batch'; local: boolean; auth: string; deps: Dep[]; traffic: Record<string, number>; mirror: Record<string, number>; defaultDep?: string; calls: number; jobs: number }
interface Sched { name: string; type: 'monitor' | 'job'; enabled: boolean; signals: string[]; endpoint?: string; deployment?: string; emails: string[]; trigger: string; pipeline?: string }
interface Store { models: Model[]; eps: Ep[]; scheds: Sched[] }
const store = (w: World): Store => { const a = adm(w); a.mlod ??= { models: [], eps: [], scheds: [] } as Store; return a.mlod; };
const find = (s: Store, name: string, kind: 'online' | 'batch', local = false) => s.eps.find((e) => e.name === name && e.kind === kind && e.local === local);
const view = (w: World, file: string) => w.emit('mlo.deploy.view', { file });
const E = (m: string, c: string) => new SimError(m, c);

const loadFile = (p: Parsed, kind: string): { name: string; file: string } => {
  const f = one(p, '--file');
  if (!f) throw E('the following arguments are required: --file/-f', 'MissingArgs');
  const file = f.replace(/^\.\//, '');
  if (!FILES[file]) throw E(`FileNotFoundError: [Errno 2] No such file or directory: '${f}'. Files in this practice shell: ${Object.keys(FILES).filter((x) => /\.(yml|json)$/.test(x)).join(', ')}`, 'FileNotFound');
  const ok: Record<string, RegExp> = {
    model: /^deploy-model-v\d\.yml$/, 'online-endpoint': /^deploy-endpoint\.yml$/, 'online-deployment': /^deploy-(blue|green|green-bad)\.yml$/,
    'batch-endpoint': /^deploy-batch-endpoint\.yml$/, 'batch-deployment': /^deploy-batch-deployment\.yml$/, schedule: /^deploy-(monitor|monitor-advanced|retrain-schedule)\.yml$/,
  };
  if (!ok[kind].test(file)) throw E(`ValidationError: '${file}' is not a valid ${kind} YAML for this command (check the $schema and fields).`, 'ValidationError');
  return { name: file, file };
};

/* ------------------------------------------------------------------ */
/* models                                                              */
/* ------------------------------------------------------------------ */
const modelJson = (m: Model) => ({
  id: `${BASE}/models/${m.name}/versions/${m.version}`, name: m.name, version: m.version, type: m.type, path: m.path, description: m.description || undefined, tags: m.tags, properties: m.spec ? { 'azureml.feature_retrieval_spec': 'packaged' } : {}, is_archived: m.archived,
  creation_context: { created_at: now(), created_by: 'learner@msdevbuild.com', created_by_type: 'User' },
});
const getModel = (s: Store, name: string, version: string) => s.models.find((m) => m.name === name && m.version === version);
const MODEL_TYPES = ['custom_model', 'mlflow_model', 'triton_model'];

const modelCreate = (p: Parsed, w: World): AdminOut => {
  const s = store(w);
  let name: string | undefined, version: string | undefined, type: string, path: string, desc: string, tags: Record<string, string>;
  if (has(p, '--file')) {
    const { file } = loadFile(p, 'model');
    const m = file === 'deploy-model-v1.yml' ? { v: '1', path: 'azureml://jobs/churn-train-0041/outputs/artifacts/paths/model/', d: 'Churn classifier, baseline trained on the 2025 snapshot', t: 'production' } : { v: '2', path: './churn-model-v2', d: 'Churn classifier trained on feature store features', t: 'candidate' };
    name = 'churn-model'; version = m.v; type = 'mlflow_model'; path = m.path; desc = m.d; tags = { stage: m.t };
    view(w, file);
  } else {
    req(p, [['--name', '-n'], ['--path', '']]);
    name = one(p, '--name'); version = one(p, '--version'); path = one(p, '--path')!; type = one(p, '--type') ?? 'custom_model'; desc = one(p, '--description') ?? ''; tags = {};
    if (!MODEL_TYPES.includes(type)) throw E(`Invalid model type '${type}'. Use one of: ${MODEL_TYPES.join(', ')}.`, 'InvalidArgument');
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,254}$/.test(name!)) throw E(`Model name '${name}' is invalid. Use letters, numbers, dashes, dots and underscores.`, 'InvalidName');
  if (!version) version = String(Math.max(0, ...s.models.filter((m) => m.name === name).map((m) => Number(m.version))) + 1);
  if (getModel(s, name!, version)) throw E(`Model ${name}:${version} already exists. Model versions are immutable: register a new version instead.`, 'UserError');
  const spec = /churn-model-v2|feature_retrieval/i.test(path);
  const m: Model = { name: name!, version, type, path, spec, archived: false, tags, description: desc };
  s.models.push(m);
  w.emit('mlo.deploy.model', { name: m.name, version, type, spec, mlflow: type === 'mlflow_model' });
  return { out: json(modelJson(m)) };
};
const needModel = (p: Parsed, w: World): Model => {
  req(p, [['--name', '-n']]);
  const s = store(w);
  const name = one(p, '--name')!;
  const version = one(p, '--version') ?? (one(p, '--label') === 'latest' ? String(Math.max(0, ...s.models.filter((m) => m.name === name).map((m) => Number(m.version)))) : undefined);
  if (!version) throw E('Either --version or --label is required.', 'MissingArgs');
  const m = getModel(s, name, version);
  if (!m) throw E(`Model ${name}:${version} was not found in workspace ${WS}.`, 'ResourceNotFound');
  return m;
};

const MODEL: Record<string, Cmd | Handler> = {
  'ml model create': { run: modelCreate, extra: EXTRA },
  'ml model list': { extra: EXTRA, run: (p, w) => {
    const s = store(w);
    const inc = has(p, '--include-archived');
    const rows = s.models.filter((m) => (!one(p, '--name') || m.name === one(p, '--name')) && (inc || !m.archived)).map((m) => ({ Name: m.name, Version: m.version, Type: m.type, Stage: m.tags.stage ?? '', Archived: m.archived ? 'yes' : '' }));
    w.emit('mlo.deploy.model.list', { name: one(p, '--name'), includeArchived: inc, count: rows.length });
    return out(p, rows.map((r) => ({ name: r.Name, version: r.Version, type: r.Type, tags: r.Stage ? { stage: r.Stage } : {}, is_archived: r.Archived === 'yes' })), rows, ['Name', 'Version', 'Type', 'Stage', 'Archived']);
  } },
  'ml model show': { extra: EXTRA, run: (p, w) => { const m = needModel(p, w); w.emit('mlo.deploy.model.show', { name: m.name, version: m.version }); return { out: json(modelJson(m)) }; } },
  'ml model update': { extra: EXTRA, run: (p, w) => {
    const m = needModel(p, w);
    const sets = many(p, '--set');
    if (!sets.length) throw E('Nothing to update. Try --set tags.stage=production or --set description="…".', 'MissingArgs');
    for (const kv of sets) {
      const i = kv.indexOf('=');
      const k = kv.slice(0, i), v = kv.slice(i + 1);
      if (i < 1) throw E(`Invalid --set value '${kv}'. Use key=value.`, 'InvalidArgument');
      if (k === 'description') m.description = v;
      else if (k.startsWith('tags.')) m.tags[k.slice(5)] = v;
      else throw E(`Only description and tags can be updated on a registered model (got '${k}').`, 'UserError');
    }
    w.emit('mlo.deploy.model.update', { name: m.name, version: m.version, tags: { ...m.tags } });
    return { out: json(modelJson(m)) };
  } },
  'ml model archive': { extra: EXTRA, run: (p, w) => {
    req(p, [['--name', '-n']]);
    const s = store(w);
    const hits = s.models.filter((m) => m.name === one(p, '--name') && (!one(p, '--version') || m.version === one(p, '--version')));
    if (!hits.length) throw E(`Model ${one(p, '--name')}${one(p, '--version') ? ':' + one(p, '--version') : ''} was not found.`, 'ResourceNotFound');
    hits.forEach((m) => (m.archived = true));
    w.emit('mlo.deploy.model.archive', { name: one(p, '--name'), versions: hits.map((m) => m.version), restore: false });
    return { out: '' };
  } },
  'ml model restore': { extra: EXTRA, run: (p, w) => {
    req(p, [['--name', '-n']]);
    const hits = store(w).models.filter((m) => m.name === one(p, '--name') && (!one(p, '--version') || m.version === one(p, '--version')));
    if (!hits.length) throw E(`Model ${one(p, '--name')} was not found.`, 'ResourceNotFound');
    hits.forEach((m) => (m.archived = false));
    w.emit('mlo.deploy.model.archive', { name: one(p, '--name'), versions: hits.map((m) => m.version), restore: true });
    return { out: '' };
  } },
};

/* ------------------------------------------------------------------ */
/* endpoints and deployments                                           */
/* ------------------------------------------------------------------ */
const uri = (e: Ep) => (e.local ? `http://localhost:49158/${e.kind === 'online' ? 'score' : ''}` : `https://${e.name}.westeurope.${e.kind === 'online' ? 'inference' : 'api'}.ml.azure.com/${e.kind === 'online' ? 'score' : 'jobs'}`);
const epJson = (e: Ep) => e.kind === 'online'
  ? { auth_mode: e.auth, id: e.local ? null : `${BASE}/onlineEndpoints/${e.name}`, location: e.local ? 'local' : 'westeurope', name: e.name, openapi_uri: e.local ? null : `https://${e.name}.westeurope.inference.ml.azure.com/swagger.json`, provisioning_state: 'Succeeded', public_network_access: 'Enabled', scoring_uri: uri(e), traffic: e.traffic, mirror_traffic: e.mirror, kind: 'Managed', type: 'online_endpoint' }
  : { auth_mode: 'aad_token', defaults: { deployment_name: e.defaultDep ?? null }, id: `${BASE}/batchEndpoints/${e.name}`, location: 'westeurope', name: e.name, provisioning_state: 'Succeeded', scoring_uri: uri(e), type: 'batch_endpoint' };
const depJson = (e: Ep, d: Dep) => e.kind === 'online'
  ? { name: d.name, endpoint_name: e.name, id: `${BASE}/onlineEndpoints/${e.name}/deployments/${d.name}`, model: `azureml:${d.model}`, environment: `azureml:${d.env}`, instance_type: d.instanceType, instance_count: d.count, provisioning_state: d.failed ? 'Failed' : 'Succeeded', data_collector: d.collector ? { collections: { model_inputs: { enabled: 'True' }, model_outputs: { enabled: 'True' } } } : null, type: 'managed' }
  : { name: d.name, endpoint_name: e.name, id: `${BASE}/batchEndpoints/${e.name}/deployments/${d.name}`, model: `azureml:${d.model}`, compute: d.compute, settings: { mini_batch_size: 10, output_action: 'append_row' }, provisioning_state: 'Succeeded', type: 'model' };
const qv = (p: Parsed, v: any): AdminOut => {
  const qs = one(p, '--query');
  if (qs && /^[A-Za-z_][\w.]*$/.test(qs)) { let x = v; for (const k of qs.split('.')) x = x?.[k]; v = x ?? null; }
  if (lc(one(p, '--output')) === 'tsv' && (typeof v !== 'object' || v === null)) return { out: String(v ?? '') };
  return out(p, v);
};
const epName = (p: Parsed) => one(p, '--endpoint-name', '--endpoint');
const needEp = (p: Parsed, w: World, kind: 'online' | 'batch', key = '--name'): Ep => {
  const name = key === '--name' ? one(p, '--name') : epName(p);
  if (!name) throw E(`the following arguments are required: ${key === '--name' ? '--name/-n' : '--endpoint-name/-e'}`, 'MissingArgs');
  const e = find(store(w), name, kind, has(p, '--local'));
  if (!e) throw E(`The ${kind} endpoint '${name}'${has(p, '--local') ? ' (local)' : ''} was not found in workspace ${WS}. Create it with 'az ml ${kind}-endpoint create'.`, 'ResourceNotFound');
  return e;
};

const epCreate = (kind: 'online' | 'batch'): Cmd => ({ extra: EXTRA, run: (p, w) => {
  const s = store(w);
  let name: string, auth = 'key';
  if (has(p, '--file')) {
    const { file } = loadFile(p, `${kind}-endpoint`);
    name = file.includes('batch') ? 'churn-batch' : 'churn-ep';
    view(w, file);
  } else {
    req(p, [['--name', '-n']]);
    name = one(p, '--name')!; auth = one(p, '--auth-mode') ?? 'key';
    if (kind === 'online' && !['key', 'aml_token', 'aad_token'].includes(auth)) throw E(`Invalid --auth-mode '${auth}'. Use key, aml_token or aad_token.`, 'InvalidArgument');
  }
  if (has(p, '--name') && has(p, '--file')) name = one(p, '--name')!;
  if (!/^[a-z][a-z0-9-]{2,31}$/.test(name)) throw E(`Endpoint name '${name}' is invalid. Use 3-32 lowercase letters, numbers and dashes, starting with a letter.`, 'InvalidName');
  const local = has(p, '--local');
  let e = find(s, name, kind, local);
  if (!e) { e = { name, kind, local, auth, deps: [], traffic: {}, mirror: {}, calls: 0, jobs: 0 }; s.eps.push(e); }
  w.emit('mlo.deploy.endpoint', { name, kind, auth, local });
  return { out: json(epJson(e)) };
} });
const epDelete = (kind: 'online' | 'batch'): Cmd => ({ extra: EXTRA, run: (p, w) => {
  const e = needEp(p, w, kind);
  const s = store(w);
  s.eps = s.eps.filter((x) => x !== e);
  w.emit('mlo.deploy.endpoint.delete', { name: e.name, kind });
  return { out: '' };
} });
const epList = (kind: 'online' | 'batch'): Cmd => ({ extra: EXTRA, run: (p, w) => {
  const list = store(w).eps.filter((e) => e.kind === kind && e.local === has(p, '--local'));
  const rows = list.map((e) => ({ Name: e.name, Mode: kind === 'online' ? 'Managed' : 'Batch', Auth: e.auth, State: 'Succeeded', Traffic: kind === 'online' ? Object.entries(e.traffic).map(([k, v]) => `${k}=${v}`).join(' ') : '' }));
  return out(p, list.map(epJson), rows, ['Name', 'Mode', 'Auth', 'State', 'Traffic']);
} });

const parseTraffic = (txt: string): Record<string, number> => {
  const o: Record<string, number> = {};
  for (const part of txt.split(/[\s,]+/).filter(Boolean)) {
    const m = /^([\w-]+)=(\d+)$/.exec(part);
    if (!m) throw E(`Invalid traffic value '${part}'. Use deployment=percent, for example "blue=90 green=10".`, 'InvalidArgument');
    o[m[1]] = Number(m[2]);
  }
  return o;
};

const ONLINE_EP: Record<string, Cmd | Handler> = {
  'ml online-endpoint create': epCreate('online'),
  'ml online-endpoint list': epList('online'),
  'ml online-endpoint delete': epDelete('online'),
  'ml online-endpoint show': { extra: EXTRA, run: (p, w) => qv(p, epJson(needEp(p, w, 'online'))) },
  'ml online-endpoint get-credentials': { extra: EXTRA, run: (p, w) => {
    const e = needEp(p, w, 'online');
    if (e.auth !== 'key') throw E(`Endpoint '${e.name}' uses ${e.auth} authentication: get a token with 'az account get-access-token' instead of keys.`, 'UserError');
    w.emit('mlo.deploy.credentials', { name: e.name });
    return qv(p, { primaryKey: 'Kx7q…f3Zb(simulated)', secondaryKey: 'T2mA…9uRc(simulated)' });
  } },
  'ml online-endpoint update': { extra: EXTRA, run: (p, w) => {
    const e = needEp(p, w, 'online');
    const t = one(p, '--traffic'), m = one(p, '--mirror-traffic');
    if (t === undefined && m === undefined) throw E('Nothing to update. Use --traffic "blue=90 green=10" or --mirror-traffic "green=10".', 'MissingArgs');
    const names = e.deps.map((d) => d.name);
    const chk = (o: Record<string, number>) => { for (const k of Object.keys(o)) if (!names.includes(k)) throw E(`Deployment '${k}' does not exist on endpoint '${e.name}'. Existing deployments: ${names.join(', ') || '(none)'}.`, 'ResourceNotFound'); };
    let traffic = e.traffic, mirror = e.mirror;
    if (m !== undefined) {
      const mm = parseTraffic(m); chk(mm);
      if (Object.keys(mm).length > 1) throw E('Traffic can be mirrored to only one deployment at a time.', 'UserError');
      for (const [k, v] of Object.entries(mm)) {
        if (v > 50) throw E(`Mirror traffic of ${v}% is above the 50% maximum.`, 'UserError');
        if (v > 0 && (e.traffic[k] ?? 0) > 0) throw E(`Deployment '${k}' already receives live traffic. A deployment can receive live traffic or mirrored traffic, not both.`, 'UserError');
      }
      mirror = Object.fromEntries(Object.entries(mm).filter(([, v]) => v > 0));
    }
    if (t !== undefined) {
      const tt = parseTraffic(t); chk(tt);
      const sum = Object.values(tt).reduce((a, b) => a + b, 0);
      if (sum !== 0 && sum !== 100) throw E(`Total traffic of deployments should be 0 or 100, but it is ${sum}. Example: --traffic "blue=90 green=10".`, 'UserError');
      for (const [k, v] of Object.entries(tt)) if (v > 0 && (mirror[k] ?? 0) > 0) throw E(`Deployment '${k}' is receiving mirrored traffic. Set --mirror-traffic "${k}=0" first: a deployment can receive live traffic or mirrored traffic, not both.`, 'UserError');
      traffic = Object.fromEntries(Object.entries(tt).filter(([, v]) => v > 0));
    }
    e.traffic = traffic; e.mirror = mirror;
    w.emit('mlo.deploy.traffic', { endpoint: e.name, traffic: { ...traffic }, mirror: { ...mirror }, blue: traffic.blue ?? 0, green: traffic.green ?? 0 });
    return { out: json(epJson(e)) };
  } },
  'ml online-endpoint invoke': { extra: EXTRA, run: (p, w) => invoke(p, w, one(p, '--request-file') ?? '', one(p, '--deployment-name', '--deployment'), has(p, '--local')) },
};

const ONLINE_DEP: Record<string, Cmd | Handler> = {
  'ml online-deployment create': { extra: EXTRA, run: (p, w) => depCreate(p, w, 'online') },
  'ml online-deployment update': { extra: EXTRA, run: (p, w) => depCreate(p, w, 'online') },
  'ml online-deployment list': { extra: EXTRA, run: (p, w) => { const e = needEp(p, w, 'online', '--endpoint-name'); return out(p, e.deps.map((d) => depJson(e, d)), e.deps.map((d) => ({ Name: d.name, Model: d.model, State: d.failed ? 'Failed' : 'Succeeded', Instances: d.count, Traffic: e.traffic[d.name] ?? 0 })), ['Name', 'Model', 'State', 'Instances', 'Traffic']); } },
  'ml online-deployment show': { extra: EXTRA, run: (p, w) => { const { e, d } = needDep(p, w, 'online'); return qv(p, depJson(e, d)); } },
  'ml online-deployment delete': { extra: EXTRA, run: (p, w) => {
    const { e, d } = needDep(p, w, 'online');
    if ((e.traffic[d.name] ?? 0) > 0) throw E(`Deployment '${d.name}' still receives ${e.traffic[d.name]}% of the traffic. Move its traffic to another deployment before deleting it.`, 'UserError');
    e.deps = e.deps.filter((x) => x !== d); delete e.mirror[d.name];
    w.emit('mlo.deploy.deployment.delete', { endpoint: e.name, deployment: d.name });
    return { out: '' };
  } },
  'ml online-deployment get-logs': { extra: EXTRA, run: (p, w) => {
    const { e, d } = needDep(p, w, 'online');
    const container = one(p, '--container') ?? 'inference-server';
    const n = Math.min(Number(one(p, '--lines') ?? 5000) || 5000, 5000);
    if (!['inference-server', 'storage-initializer'].includes(container)) throw E(`Invalid --container '${container}'. Use inference-server or storage-initializer.`, 'InvalidArgument');
    const [mname, mver] = d.model.split(':');
    const lines = container === 'storage-initializer'
      ? [`Downloading model ${mname}:${mver} to /var/azureml-app/azureml-models/${mname}/${mver}`, 'Model download complete (3 files).']
      : d.failed
        ? ['2026-12-18 09:12:03,844 I [1] azureml_inference_server_http.server.user_script - Found user script at /var/azureml-app/score.py', 'Traceback (most recent call last):', '  File "/var/azureml-app/score.py", line 3, in <module>', '    import xgboost', "ModuleNotFoundError: No module named 'xgboost'", '2026-12-18 09:12:04,102 E [1] gunicorn.error - Worker failed to boot.', 'Container exited with code 3: the scoring script failed during import.']
        : ['2026-12-18 09:12:01,310 I [1] gunicorn.error - Starting gunicorn 20.1.0', '2026-12-18 09:12:03,844 I [1] azureml_inference_server_http.server.user_script - Found user script at /var/azureml-app/score.py', `Initializing model ${mname}:${mver} ...`, 'init() completed in 1.8 s', '2026-12-18 09:12:05,020 I [1] gunicorn.error - Listening at: http://0.0.0.0:31311', ...Array.from({ length: Math.min(e.calls, 3) }, (_, i) => `POST /score 200 ${31 + i * 4} ms`), ...(e.calls ? [] : ['(no scoring requests yet)'])];
    w.emit('mlo.deploy.logs', { endpoint: e.name, deployment: d.name, container, failed: d.failed, local: e.local });
    return { out: lines.slice(-n).join('\n') };
  } },
};
function needDep(p: Parsed, w: World, kind: 'online' | 'batch') {
  const e = needEp(p, w, kind, '--endpoint-name');
  const name = one(p, '--name');
  if (!name) throw E('the following arguments are required: --name/-n', 'MissingArgs');
  const d = e.deps.find((x) => x.name === name);
  if (!d) throw E(`Deployment '${name}' was not found on endpoint '${e.name}'. Existing: ${e.deps.map((x) => x.name).join(', ') || '(none)'}.`, 'ResourceNotFound');
  return { e, d };
}

function depCreate(p: Parsed, w: World, kind: 'online' | 'batch'): AdminOut {
  const s = store(w);
  const { file } = loadFile(p, `${kind}-deployment`);
  const epn = epName(p) ?? (file.includes('batch') ? 'churn-batch' : 'churn-ep');
  const e = find(s, epn, kind, has(p, '--local'));
  if (!e) throw E(`The ${kind} endpoint '${epn}'${has(p, '--local') ? ' (local)' : ''} does not exist. Create the endpoint first.`, 'ResourceNotFound');
  view(w, file);
  let d: Dep;
  if (kind === 'online') {
    const green = file.startsWith('deploy-green');
    d = { name: green ? 'green' : 'blue', model: green ? 'churn-model:2' : 'churn-model:1', env: file === 'deploy-green-bad.yml' ? 'churn-env:1' : 'churn-env:2', instanceType: 'Standard_DS3_v2', count: 1, collector: file !== 'deploy-green-bad.yml', failed: false, kind, created: now() };
    if (one(p, '--name') && one(p, '--name') !== d.name) throw E(`--name '${one(p, '--name')}' does not match the name in ${file} ('${d.name}').`, 'UserError');
  } else d = { name: 'churn-batch-v1', model: 'churn-model:1', env: '', instanceType: '', count: 2, collector: false, failed: false, kind, compute: 'azureml:cpu-cluster', created: now() };
  const [mn, mv] = d.model.split(':');
  const m = getModel(s, mn, mv);
  if (!m) throw E(`Model ${d.model} was not found in workspace ${WS}. Register it first with 'az ml model create'.`, 'ResourceNotFound');
  if (m.archived && kind === 'online') w.emit('mlo.deploy.note', { archivedModelUsed: d.model });
  const failed = file === 'deploy-green-bad.yml';
  d.failed = failed;
  e.deps = e.deps.filter((x) => x.name !== d.name).concat(d);
  if (kind === 'online') {
    if (!failed && has(p, '--all-traffic')) { e.traffic = { [d.name]: 100 }; e.mirror = {}; }
    if (failed) delete e.traffic[d.name];
  } else if (has(p, '--set-default') || !e.defaultDep) e.defaultDep = d.name;
  w.emit('mlo.deploy.deployment', { endpoint: e.name, deployment: d.name, kind, model: d.model, env: d.env, failed, local: e.local, collector: d.collector, allTraffic: has(p, '--all-traffic'), setDefault: has(p, '--set-default'), traffic: e.traffic[d.name] ?? 0 });
  if (failed) throw E(`User container has crashed or terminated. The scoring script failed to start. Run 'az ml online-deployment get-logs --name ${d.name} --endpoint-name ${e.name}' to read the container logs.`, 'ResourceNotReady');
  return { out: json(depJson(e, d)) };
}

/* online invoke (shared with curl) */
function invoke(p: Parsed | null, w: World, reqFile: string, depName: string | undefined, local: boolean, epNameOverride?: string): AdminOut {
  const s = store(w);
  const name = epNameOverride ?? (p ? one(p, '--name') : undefined);
  if (!name) throw E('the following arguments are required: --name/-n', 'MissingArgs');
  if (!reqFile) throw E('the following arguments are required: --request-file', 'MissingArgs');
  const rf = reqFile.replace(/^\.\//, '');
  if (!/^deploy-sample(-bad)?\.json$/.test(rf)) throw E(`FileNotFoundError: [Errno 2] No such file or directory: '${reqFile}'. Request files here: deploy-sample.json, deploy-sample-bad.json`, 'FileNotFound');
  const e = find(s, name, 'online', local);
  if (!e) throw E(`The online endpoint '${name}' was not found in workspace ${WS}.`, 'ResourceNotFound');
  e.calls++;
  const live = Object.entries(e.traffic).filter(([, v]) => v > 0);
  let target: Dep | undefined;
  if (depName) {
    target = e.deps.find((d) => d.name === depName);
    if (!target) throw E(`Deployment '${depName}' was not found on endpoint '${e.name}'.`, 'ResourceNotFound');
  } else {
    if (!live.length) throw E(`No deployment on '${e.name}' receives traffic yet, so the endpoint can't answer. Route traffic with --all-traffic or 'az ml online-endpoint update --traffic'.`, 'UserError');
    const x = (e.calls * 37) % 100;
    let acc = 0;
    for (const [k, v] of live) { acc += v; if (x < acc) { target = e.deps.find((d) => d.name === k); break; } }
    target ??= e.deps.find((d) => d.name === live[live.length - 1][0]);
  }
  const mirrored = depName ? [] : Object.entries(e.mirror).filter(([k, v]) => v > 0 && e.deps.some((d) => d.name === k)).map(([k]) => k);
  const bad = rf === 'deploy-sample-bad.json';
  w.emit('mlo.deploy.invoke', { endpoint: e.name, deployment: target?.name, mirrored, ok: !bad, status: bad ? 424 : 200, local, byName: !!depName, file: rf });
  if (bad) throw E(`424 Failed Dependency from deployment '${target?.name}'. The model container returned HTTP 500: "Missing columns: tenure_months" (response headers ms-azureml-model-error-statuscode: 500, ms-azureml-model-error-reason: ...). The request reached the model, and the model rejected it.`, 'ModelError');
  const rows = rf === 'deploy-sample.json' ? 2 : 1;
  const preds = rows === 2 ? '[1, 0]' : '[1]';
  return { out: `${preds}\n(simulated: served by deployment '${target?.name}'${mirrored.length ? `; a copy was mirrored to '${mirrored.join(', ')}' and its answer was discarded` : ''})` };
}

/* ------------------------------------------------------------------ */
/* batch                                                               */
/* ------------------------------------------------------------------ */
const BATCH: Record<string, Cmd | Handler> = {
  'ml batch-endpoint create': epCreate('batch'),
  'ml batch-endpoint list': epList('batch'),
  'ml batch-endpoint delete': epDelete('batch'),
  'ml batch-endpoint show': { extra: EXTRA, run: (p, w) => qv(p, epJson(needEp(p, w, 'batch'))) },
  'ml batch-endpoint invoke': { extra: EXTRA, run: (p, w) => {
    const e = needEp(p, w, 'batch');
    const input = one(p, '--input');
    if (!input) throw E('the following arguments are required: --input', 'MissingArgs');
    const dep = one(p, '--deployment-name') ?? e.defaultDep;
    if (!dep || !e.deps.some((d) => d.name === dep)) throw E(`Batch endpoint '${e.name}' has no default deployment. Create one with 'az ml batch-deployment create ... --set-default'.`, 'UserError');
    e.jobs++;
    const job = `batchjob-${String(e.jobs).padStart(4, '0')}-${uuid().slice(0, 8)}`;
    w.emit('mlo.deploy.batch.invoke', { endpoint: e.name, deployment: dep, input, job });
    return qv(p, { name: job, display_name: job, experiment_name: e.name, status: 'Starting', type: 'pipeline', services: { Studio: { endpoint: `https://ml.azure.com/runs/${job}?wsid=${BASE}` } }, properties: { deployment: dep, input, output: 'azureml://datastores/workspaceblobstore/paths/batch/predictions.csv' } });
  } },
  'ml batch-deployment create': { extra: EXTRA, run: (p, w) => depCreate(p, w, 'batch') },
  'ml batch-deployment list': { extra: EXTRA, run: (p, w) => { const e = needEp(p, w, 'batch', '--endpoint-name'); return out(p, e.deps.map((d) => depJson(e, d)), e.deps.map((d) => ({ Name: d.name, Model: d.model, Default: e.defaultDep === d.name ? 'yes' : '' })), ['Name', 'Model', 'Default']); } },
  'ml batch-deployment show': { extra: EXTRA, run: (p, w) => { const { e, d } = needDep(p, w, 'batch'); return qv(p, depJson(e, d)); } },
  'ml batch-deployment delete': { extra: EXTRA, run: (p, w) => { const { e, d } = needDep(p, w, 'batch'); e.deps = e.deps.filter((x) => x !== d); if (e.defaultDep === d.name) e.defaultDep = undefined; w.emit('mlo.deploy.deployment.delete', { endpoint: e.name, deployment: d.name }); return { out: '' }; } },
};

/* ------------------------------------------------------------------ */
/* schedules: model monitors and retraining jobs                       */
/* ------------------------------------------------------------------ */
const schedJson = (c: Sched) => c.type === 'monitor'
  ? { name: c.name, id: `${BASE}/schedules/${c.name}`, is_enabled: c.enabled, trigger: { type: 'recurrence', frequency: 'day', interval: 1 }, create_monitor: { monitoring_target: { ml_task: 'classification', endpoint_deployment_id: `azureml:${c.endpoint}:${c.deployment}` }, monitoring_signals: c.signals, alert_notification: { emails: c.emails } }, provisioning_state: 'Succeeded' }
  : { name: c.name, id: `${BASE}/schedules/${c.name}`, is_enabled: c.enabled, trigger: { type: 'cron', expression: '0 2 * * 0', time_zone: 'UTC' }, create_job: c.pipeline, provisioning_state: 'Succeeded' };
const needSched = (p: Parsed, w: World): Sched => {
  req(p, [['--name', '-n']]);
  const c = store(w).scheds.find((x) => x.name === one(p, '--name'));
  if (!c) throw E(`Schedule '${one(p, '--name')}' was not found in workspace ${WS}.`, 'ResourceNotFound');
  return c;
};
const SCHED: Record<string, Cmd | Handler> = {
  'ml schedule create': { extra: EXTRA, run: (p, w) => {
    const s = store(w);
    const { file } = loadFile(p, 'schedule');
    view(w, file);
    let c: Sched;
    if (file === 'deploy-retrain-schedule.yml') c = { name: 'churn_retrain_weekly', type: 'job', enabled: true, signals: [], emails: [], trigger: 'cron', pipeline: './deploy-retrain-pipeline.yml' };
    else {
      const adv = file === 'deploy-monitor-advanced.yml';
      const ep = find(s, 'churn-ep', 'online');
      const dep = ep?.deps.find((d) => d.name === 'blue');
      if (!ep || !dep) throw E("The monitoring target 'azureml:churn-ep:blue' does not exist. Deploy blue to churn-ep first.", 'ResourceNotFound');
      if (!dep.collector) throw E("Deployment 'churn-ep:blue' collects no production data. Turn on data_collector (model_inputs and model_outputs) in the deployment YAML so the monitor has data to read.", 'UserError');
      c = { name: adv ? 'churn_monitor_advanced' : 'churn_model_monitoring', type: 'monitor', enabled: true, signals: adv ? ['data_drift', 'data_quality', 'feature_attribution_drift'] : ['data_drift', 'prediction_drift', 'data_quality'], endpoint: 'churn-ep', deployment: 'blue', emails: ['mlops@contoso.com'], trigger: 'recurrence' };
    }
    s.scheds = s.scheds.filter((x) => x.name !== c.name).concat(c);
    w.emit('mlo.deploy.schedule', { name: c.name, type: c.type, signals: c.signals, emails: c.emails.length, trigger: c.trigger, enabled: true });
    return { out: json(schedJson(c)) };
  } },
  'ml schedule list': { extra: EXTRA, run: (p, w) => { const l = store(w).scheds; return out(p, l.map(schedJson), l.map((c) => ({ Name: c.name, Type: c.type === 'monitor' ? 'Model monitor' : 'Job schedule', Trigger: c.trigger, Enabled: c.enabled ? 'yes' : 'no' })), ['Name', 'Type', 'Trigger', 'Enabled']); } },
  'ml schedule show': { extra: EXTRA, run: (p, w) => { const c = needSched(p, w); w.emit('mlo.deploy.schedule.show', { name: c.name }); return { out: json(schedJson(c)) }; } },
  'ml schedule enable': { extra: EXTRA, run: (p, w) => { const c = needSched(p, w); c.enabled = true; w.emit('mlo.deploy.schedule.state', { name: c.name, enabled: true }); return { out: json(schedJson(c)) }; } },
  'ml schedule disable': { extra: EXTRA, run: (p, w) => { const c = needSched(p, w); c.enabled = false; w.emit('mlo.deploy.schedule.state', { name: c.name, enabled: false }); return { out: json(schedJson(c)) }; } },
  'ml schedule delete': { extra: EXTRA, run: (p, w) => { const c = needSched(p, w); const s = store(w); s.scheds = s.scheds.filter((x) => x !== c); w.emit('mlo.deploy.schedule.delete', { name: c.name }); return { out: '' }; } },
};

const AZ: Record<string, Cmd | Handler> = { ...MODEL, ...ONLINE_EP, ...ONLINE_DEP, ...BATCH, ...SCHED };
export function az(tokens: string[], w: World): AdminOut | null {
  return run(AZ, tokens, w);
}

/* ------------------------------------------------------------------ */
/* the python reports                                                  */
/* ------------------------------------------------------------------ */
const flag = (argv: string[], name: string) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const pad = (rows: string[][]) => { const wd = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length))); return rows.map((r) => r.map((c, i) => c.padEnd(wd[i])).join('  ')).join('\n'); };

const RAI: Record<string, string[]> = {
  overview: ['Model overview, churn-model (illustrative numbers)', 'accuracy 0.86   recall 0.71   precision 0.74   AUC 0.91', 'Dataset: 48,200 customers, 18% churned.', 'Sections: error-analysis, fairness, interpretability, counterfactual, causal'],
  'error-analysis': ['Error analysis: where does the model fail?', 'overall error rate               14.0%', 'cohort: contract = month-to-month AND tenure < 6 months', '  error rate                      31.4%   (6,310 customers, 2.2x the overall rate)', 'cohort: contract = two-year', '  error rate                       5.1%', 'Next step: collect more data for new month-to-month customers, or train a model for that cohort.'],
  fairness: ['Fairness assessment, sensitive feature: age_band (metric: selection rate)', pad([['age_band', 'selection rate', 'recall'], ['18-30', '0.31', '0.74'], ['31-50', '0.22', '0.71'], ['51+', '0.14', '0.62']]), 'Demographic parity difference: 0.17 (your team set a limit of 0.10)  ->  FLAGGED', 'Next step: review features that proxy for age, rebalance the data or add a threshold per group, then re-run.'],
  interpretability: ['Interpretability: top features by importance (global)', pad([['feature', 'importance'], ['contract_type', '0.34'], ['tenure_months', '0.27'], ['support_calls_30d', '0.19'], ['monthly_charges', '0.14']]), 'Local view, customer 8841: contract_type=month-to-month pushes the prediction towards churn by +0.21.'],
  counterfactual: ['Counterfactual what-if, customer 8841', 'Prediction: churn (p = 0.81)', 'Smallest change that flips it: contract_type month-to-month -> one-year, support_calls_30d 3 -> 1', 'New prediction: stay (p = 0.38)'],
  causal: ['Causal analysis: effect of a 10% discount offer on churn', 'average treatment effect: -4.2 percentage points   (95% interval -5.1 to -3.3)', 'Heterogeneous effect: largest for customers under 12 months tenure (-7.9 points).', 'Use it to decide who gets the offer, not only who is likely to leave.'],
};
const RAI_SECTIONS = Object.keys(RAI);

const SIGNALS = ['data_drift', 'prediction_drift', 'data_quality', 'feature_attribution_drift'];
const DRIFT: Record<string, { head: string[]; rows: string[][]; breach: string[]; thr: string }> = {
  data_drift: { thr: 'Jensen-Shannon distance 0.10 (numerical), Pearson chi-squared 0.02 (categorical)', head: ['feature', 'metric', 'value', 'threshold', 'status'], rows: [['tenure_months', 'jensen_shannon_distance', '0.04', '0.10', 'ok'], ['monthly_charges', 'jensen_shannon_distance', '0.21', '0.10', 'DRIFT'], ['support_calls_30d', 'jensen_shannon_distance', '0.07', '0.10', 'ok'], ['contract_type', 'pearsons_chi_squared_test', '0.31', '0.02', 'ok (p-value above threshold)']], breach: ['monthly_charges'] },
  prediction_drift: { thr: 'Jensen-Shannon distance 0.10', head: ['output', 'metric', 'value', 'threshold', 'status'], rows: [['churn_probability', 'jensen_shannon_distance', '0.06', '0.10', 'ok']], breach: [] },
  data_quality: { thr: 'null value rate 0.05, out-of-bounds rate 0.03', head: ['feature', 'metric', 'value', 'threshold', 'status'], rows: [['tenure_months', 'null_value_rate', '0.08', '0.05', 'BREACH'], ['monthly_charges', 'out_of_bounds_rate', '0.01', '0.03', 'ok'], ['contract_type', 'data_type_error_rate', '0.00', '0.03', 'ok']], breach: ['tenure_months'] },
  feature_attribution_drift: { thr: 'normalized discounted cumulative gain 0.90', head: ['signal', 'metric', 'value', 'threshold', 'status'], rows: [['feature importance ranking', 'normalized_discounted_cumulative_gain', '0.84', '0.90', 'DRIFT']], breach: ['feature importance ranking'] },
};

const RUN: Record<string, (argv: string[], w: World) => string> = {
  'deploy-rai-scorecard.py': (argv, w) => {
    const model = flag(argv, '--model') ?? 'churn-model:2';
    const [n, v] = model.split(':');
    const m = getModel(store(w), n, v ?? '');
    if (!m) throw E(`LookupError: model '${model}' is not registered. Register it first with 'az ml model create'.`, 'Python');
    const sec = flag(argv, '--section') ?? 'overview';
    if (!RAI_SECTIONS.includes(sec)) throw E(`ValueError: unknown section '${sec}'. Use ${RAI_SECTIONS.join(', ')}.`, 'Python');
    w.emit('mlo.deploy.rai', { model, section: sec, flagged: sec === 'fairness' || sec === 'error-analysis' });
    return [`Responsible AI dashboard for ${model}`, ...RAI[sec]].join('\n');
  },
  'deploy-drift-report.py': (argv, w) => {
    const s = store(w);
    const mon = s.scheds.find((c) => c.type === 'monitor' && (!flag(argv, '--monitor') || c.name === flag(argv, '--monitor')));
    if (!mon) throw E("LookupError: no model monitor found. Create one with 'az ml schedule create -f deploy-monitor.yml'.", 'Python');
    const sig = flag(argv, '--signal') ?? 'all';
    if (sig !== 'all' && !SIGNALS.includes(sig)) throw E(`ValueError: unknown signal '${sig}'. Use ${SIGNALS.join(', ')} or all.`, 'Python');
    const pick = sig === 'all' ? mon.signals : [sig];
    const lines = [`Monitor ${mon.name} · target azureml:${mon.endpoint}:${mon.deployment} · last run 03:15 UTC · reference: recent past production data`];
    const breached: string[] = [];
    for (const sg of pick) {
      if (!mon.signals.includes(sg)) { lines.push(`\n${sg}: not configured on this monitor.`); continue; }
      const d = DRIFT[sg];
      lines.push(`\n${sg} (thresholds: ${d.thr})`, pad([d.head, ...d.rows]));
      if (d.breach.length) breached.push(sg);
      w.emit('mlo.deploy.drift', { monitor: mon.name, signal: sg, breached: d.breach.length > 0, features: d.breach });
    }
    lines.push(breached.length ? `\nThreshold breached in: ${breached.join(', ')}. ${mon.emails.length} alert email${mon.emails.length === 1 ? '' : 's'} sent to ${mon.emails.join(', ')}.` : '\nNo thresholds breached.');
    return lines.join('\n');
  },
  'deploy-endpoint-metrics.py': (argv, w) => {
    const e = find(store(w), 'churn-ep', 'online');
    if (!e || !e.deps.length) throw E("LookupError: endpoint 'churn-ep' has no deployments yet.", 'Python');
    const only = flag(argv, '--deployment');
    if (only && !e.deps.some((d) => d.name === only)) throw E(`LookupError: deployment '${only}' does not exist on churn-ep.`, 'Python');
    const total = 1180;
    const rows: string[][] = [['deployment', 'requests/min', 'share', 'latency p50', 'p90', 'p99', '5xx', 'CPU', 'memory']];
    for (const d of e.deps.filter((x) => !only || x.name === only)) {
      const live = e.traffic[d.name] ?? 0, mir = e.mirror[d.name] ?? 0;
      const g = d.name === 'green';
      const share = live ? `${live}% live` : mir ? `${mir}% mirrored` : '0%';
      rows.push([d.name, String(Math.round((total * (live || mir)) / 100)), share, `${g ? 44 : 38} ms`, `${g ? 83 : 71} ms`, `${g ? 142 : 118} ms`, d.failed ? 'n/a' : '0', `${g ? 41 : 34}%`, `${g ? 47 : 41}%`]);
      w.emit('mlo.deploy.metrics', { deployment: d.name, live, mirrored: mir });
    }
    return ['Endpoint churn-ep, last hour (Azure Monitor style, illustrative numbers)', pad(rows), '', 'Look at: latency percentiles, 4xx and 5xx counts, CPU and memory. A deployment on mirrored traffic is tested with real requests but its answers never reach clients.'].join('\n');
  },
  'deploy-retrain-trigger.py': (argv, w) => {
    const sig = flag(argv, '--signal'), val = Number(flag(argv, '--value'));
    if (!sig || Number.isNaN(val)) throw E('UsageError: --signal and --value are required. Example: --signal data_drift --value 0.31 --consecutive 2', 'Python');
    if (!['data_drift', 'data_quality', 'model_performance'].includes(sig)) throw E(`ValueError: unknown signal '${sig}'. Use data_drift, data_quality or model_performance.`, 'Python');
    const runs = Number(flag(argv, '--consecutive') ?? 1);
    let decision: 'retrain' | 'alert' | 'ignore', why: string;
    if (sig === 'data_quality') { decision = val > 0.05 ? 'alert' : 'ignore'; why = val > 0.05 ? 'Data quality problem: alert the data owner. Retraining on broken data would bake the problem into the model.' : 'Within the quality threshold: nothing to do.'; }
    else if (sig === 'model_performance') { decision = val < 0.82 ? 'retrain' : 'ignore'; why = val < 0.82 ? 'Accuracy fell under the 0.82 floor: start the retraining pipeline.' : 'Accuracy is above the floor: nothing to do.'; }
    else if (val <= 0.2) { decision = 'ignore'; why = 'Drift is under the 0.20 trigger threshold.'; }
    else if (runs < 2) { decision = 'alert'; why = 'Drift is over 0.20 but only in 1 run. Send an alert and wait for the next run: one noisy day should not start a retrain.'; }
    else { decision = 'retrain'; why = `Drift stayed over 0.20 for ${runs} runs in a row.`; }
    w.emit('mlo.deploy.retrain', { signal: sig, value: val, consecutive: runs, decision });
    const act = decision === 'retrain' ? ['Event Grid: Run status changed (threshold breached) -> handler', 'Handler starts: az ml schedule / pipeline job "churn-retrain" (or a GitHub Actions workflow_dispatch)', 'New churn-model version is registered only if it beats the current one.'] : decision === 'alert' ? ['Azure Monitor action group: email + Teams message to mlops@contoso.com'] : [];
    return [`signal ${sig} = ${val}${sig === 'data_drift' ? ` over ${runs} run${runs === 1 ? '' : 's'}` : ''}`, `decision: ${decision.toUpperCase()}`, why, ...act].join('\n');
  },
};

/* ------------------------------------------------------------------ */
/* shell                                                               */
/* ------------------------------------------------------------------ */
export function shell(tokens: string[], w: World): AdminOut | null {
  const c = tokens[0]?.toLowerCase();
  const rest = tokens.slice(1);
  if (c === 'cat' && rest[0]) {
    const f = rest[0].replace(/^\.\//, '');
    if (FILES[f] ?? SCRIPTS[f]) { view(w, f); return { out: FILES[f] ?? SCRIPTS[f] }; }
    return null;
  }
  if ((c === 'python' || c === 'python3') && rest[0] && RUN[rest[0]]) {
    const file = rest[0];
    try {
      const o = RUN[file](rest.slice(1), w);
      w.emit('mlo.deploy.py', { file, ok: true });
      return { out: o };
    } catch (e) {
      if (e instanceof SimError) return { error: `Traceback (most recent call last):\n  File "/home/learner/${file}", line 12, in <module>\n${e.message}` };
      throw e;
    }
  }
  if (c === 'curl') {
    const body = rest.find((t) => /^@deploy-/.test(t));
    if (!body) return null;
    const url = rest.find((t) => /^https?:\/\//.test(t)) ?? '';
    const m = /^https?:\/\/([a-z0-9-]+)\.[a-z]+\.inference\.ml\.azure\.com\/score/.exec(url) ?? /^http:\/\/localhost:\d+\/score/.exec(url);
    if (!m) return { error: `curl: (6) Could not resolve host or path: ${url || '(no URL)'}. Get the scoring URI with: az ml online-endpoint show -n churn-ep --query scoring_uri -o tsv` };
    const auth = rest.some((t) => /^authorization:\s*bearer\s+\S+/i.test(t));
    const local = url.startsWith('http://localhost');
    if (!auth && !local) { w.emit('mlo.deploy.curl', { ok: false, status: 401 }); return { out: '{"error":"Unauthorized: missing or invalid key. Send -H \\"Authorization: Bearer <key>\\"."}\nHTTP 401' }; }
    try {
      const r = invoke(null, w, body.slice(1), undefined, local, local ? 'churn-ep' : m[1]);
      w.emit('mlo.deploy.curl', { ok: true, status: 200 });
      return r;
    } catch (e) {
      if (e instanceof SimError) { w.emit('mlo.deploy.curl', { ok: false, status: e.code === 'ModelError' ? 424 : 404 }); return { error: e.message }; }
      throw e;
    }
  }
  return null;
}

export const COMPLETIONS: string[] = [
  'az ml model create', 'az ml model list', 'az ml model show', 'az ml model update', 'az ml model archive', 'az ml model restore',
  'az ml online-endpoint create', 'az ml online-endpoint list', 'az ml online-endpoint show', 'az ml online-endpoint update', 'az ml online-endpoint delete', 'az ml online-endpoint invoke', 'az ml online-endpoint get-credentials',
  'az ml online-deployment create', 'az ml online-deployment update', 'az ml online-deployment list', 'az ml online-deployment show', 'az ml online-deployment delete', 'az ml online-deployment get-logs',
  'az ml batch-endpoint create', 'az ml batch-endpoint list', 'az ml batch-endpoint show', 'az ml batch-endpoint invoke', 'az ml batch-endpoint delete',
  'az ml batch-deployment create', 'az ml batch-deployment list', 'az ml batch-deployment show', 'az ml batch-deployment delete',
  'az ml schedule create', 'az ml schedule list', 'az ml schedule show', 'az ml schedule enable', 'az ml schedule disable', 'az ml schedule delete',
  ...Object.keys(RUN).map((s) => `python ${s}`), ...Object.keys(FILES).map((s) => `cat ${s}`),
];
void uuid;
