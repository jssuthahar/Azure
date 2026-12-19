/**
 * AI-300 "deploy" practice labs. Ids start mlo-deploy-. Every task is checked from
 * simulator events, and every `cli` hint completes its task when run as
 * written, in order, in a fresh simulator (scripts/qa/lab-check.ts). The
 * commands live in src/lib/sim/mlops/deploy.ts.
 */
import type { Sim } from '../engine';
import type { Lab } from '../labs';

const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const viewed = (s: Sim, file: string) => ev(s, 'mlo.deploy.view', (d) => d.file === file);
const rai = (s: Sim, section: string) => ev(s, 'mlo.deploy.rai', (d) => d.section === section);
const drift = (s: Sim, signal: string, breached?: boolean) => ev(s, 'mlo.deploy.drift', (d) => d.signal === signal && (breached === undefined || d.breached === breached));
const retrain = (s: Sim, decision: string, signal: string) => ev(s, 'mlo.deploy.retrain', (d) => d.decision === decision && d.signal === signal);

const MODELS = ['az ml model create -f deploy-model-v1.yml', 'az ml model create -f deploy-model-v2.yml'];
const BLUE = [...MODELS, 'az ml online-endpoint create -f deploy-endpoint.yml', 'az ml online-deployment create -f deploy-blue.yml --all-traffic'];
const GREEN = [...BLUE, 'az ml online-deployment create -f deploy-green.yml'];

export const LABS: Lab[] = [
  /* ------------------------------------------------ register + feature spec */
  {
    id: 'mlo-deploy-register-models', title: 'Register an MLflow model with a feature retrieval spec', icon: '🗂️', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Contoso trained a churn model and wants it in the registry of workspace mlw-churn-prod. Read what makes a folder an MLflow model, register version 1, then register version 2 whose artifact folder carries a feature retrieval specification.',
    learn: ['What the MLmodel file and its signature contain', 'Registering a model from a job output or a folder', 'Why the spec must be named feature_retrieval_spec.yaml', 'Versions are immutable: a change is a new version'],
    topics: ['register-mlflow-models-with-feature-specs'],
    tasks: [
      { text: 'Read the **MLmodel** file of the trained model. Find the flavors and the signature.', cli: 'cat deploy-mlmodel.txt', check: (s) => viewed(s, 'deploy-mlmodel.txt') },
      { text: 'Register **version 1** of churn-model from the training job output.', cli: 'az ml model create -f deploy-model-v1.yml', check: (s) => ev(s, 'mlo.deploy.model', (d) => d.name === 'churn-model' && d.version === '1' && d.mlflow && !d.spec) },
      { text: 'Look inside the version 2 artifact folder. Which file carries the feature list?', cli: 'cat deploy-model-v2-artifacts.txt', check: (s) => viewed(s, 'deploy-model-v2-artifacts.txt') },
      { text: 'Register **version 2**, whose folder includes the feature retrieval spec.', cli: 'az ml model create -f deploy-model-v2.yml', check: (s) => ev(s, 'mlo.deploy.model', (d) => d.name === 'churn-model' && d.version === '2' && d.spec) },
      { text: 'List the versions of **churn-model** as a table.', cli: 'az ml model list --name churn-model -o table', check: (s) => ev(s, 'mlo.deploy.model.list', (d) => d.name === 'churn-model' && d.count === 2) },
    ],
    wrap: 'A registered MLflow model is a folder with an MLmodel file, the model itself, an environment and a signature. Registering turns it into a named, versioned asset. When the model was trained on feature store features, the feature retrieval spec travels in the same folder under the exact name feature_retrieval_spec.yaml, so training, batch inference and online scoring all look up the same features. Versions never change: a new model is a new version.',
  },

  /* ------------------------------------------------ responsible AI + lifecycle */
  {
    id: 'mlo-deploy-rai-lifecycle', title: 'Check a model with the responsible AI dashboard, then manage its lifecycle', icon: '⚖️', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Version 2 of churn-model is registered. Before it goes anywhere near production, read the responsible AI dashboard sections for it, tag it, and retire version 1 by archiving it.',
    learn: ['What the dashboard pipeline is built from', 'Error analysis, fairness, interpretability, counterfactuals and causal analysis', 'Tags as lifecycle stages', 'Archiving hides a version without deleting it'],
    topics: ['responsible-ai-dashboard-and-model-lifecycle'],
    setup: MODELS,
    tasks: [
      { text: 'Read the pipeline that builds the dashboard. Which two components are always required?', cli: 'cat deploy-rai-pipeline.yml', check: (s) => viewed(s, 'deploy-rai-pipeline.yml') },
      { text: 'Open the **error analysis** section for churn-model:2.', cli: 'python deploy-rai-scorecard.py --model churn-model:2 --section error-analysis', check: (s) => rai(s, 'error-analysis') },
      { text: 'Open the **fairness** section. Which group has a gap above the team\'s limit?', cli: 'python deploy-rai-scorecard.py --model churn-model:2 --section fairness', check: (s) => rai(s, 'fairness') },
      { text: 'Open the **counterfactual** section for one customer.', cli: 'python deploy-rai-scorecard.py --model churn-model:2 --section counterfactual', check: (s) => rai(s, 'counterfactual') },
      { text: 'Tag version 2 as **stage = production** once the review is done.', cli: 'az ml model update --name churn-model --version 2 --set tags.stage=production', check: (s) => ev(s, 'mlo.deploy.model.update', (d) => d.version === '2' && d.tags.stage === 'production') },
      { text: 'Archive **version 1**.', cli: 'az ml model archive --name churn-model --version 1', check: (s) => ev(s, 'mlo.deploy.model.archive', (d) => !d.restore && d.versions.includes('1')) },
      { text: 'List the versions including archived ones, so you can see version 1 is still there.', cli: 'az ml model list --name churn-model --include-archived -o table', check: (s) => ev(s, 'mlo.deploy.model.list', (d) => d.includeArchived && d.count === 2) },
    ],
    wrap: 'The responsible AI dashboard is built by a pipeline: a constructor component, one component per tool (error analysis, interpretability, counterfactuals, causal) and a gather component. Read it before deployment, not after: error analysis finds the cohorts that fail, the fairness view compares groups, and counterfactuals show what would change a decision. Lifecycle is tags for stages and archive for retirement. Archived versions are hidden from the default list but still resolve, so running deployments keep working.',
  },

  /* ------------------------------------------------ online + batch endpoints */
  {
    id: 'mlo-deploy-endpoints', title: 'Deploy churn-model to a managed online endpoint and a batch endpoint', icon: '🚀', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Contoso needs two ways to use the model: real-time answers for the call-centre app, and a nightly scoring job over every customer. Create a managed online endpoint with a blue deployment, then a batch endpoint with its own deployment.',
    learn: ['Endpoint (stable URL and auth) versus deployment (the model and compute behind it)', 'Routing all traffic to a first deployment', 'Why batch deployments have a default', 'Invoking a batch endpoint starts a job'],
    topics: ['managed-online-and-batch-endpoints'],
    setup: MODELS,
    tasks: [
      { text: 'Create the online endpoint **churn-ep**. It is only the front door so far.', cli: 'az ml online-endpoint create -f deploy-endpoint.yml', check: (s) => ev(s, 'mlo.deploy.endpoint', (d) => d.name === 'churn-ep' && d.kind === 'online') },
      { text: 'Create the **blue** deployment (model version 1) and send **all traffic** to it.', cli: 'az ml online-deployment create -f deploy-blue.yml --all-traffic', check: (s) => ev(s, 'mlo.deploy.deployment', (d) => d.deployment === 'blue' && d.kind === 'online' && !d.failed && d.traffic === 100) },
      { text: 'Send the sample request to the endpoint.', cli: 'az ml online-endpoint invoke --name churn-ep --request-file deploy-sample.json', check: (s) => ev(s, 'mlo.deploy.invoke', (d) => d.endpoint === 'churn-ep' && d.ok && d.deployment === 'blue') },
      { text: 'Create the batch endpoint **churn-batch**.', cli: 'az ml batch-endpoint create -f deploy-batch-endpoint.yml', check: (s) => ev(s, 'mlo.deploy.endpoint', (d) => d.name === 'churn-batch' && d.kind === 'batch') },
      { text: 'Create the batch deployment and make it the **default**.', cli: 'az ml batch-deployment create -f deploy-batch-deployment.yml --endpoint-name churn-batch --set-default', check: (s) => ev(s, 'mlo.deploy.deployment', (d) => d.kind === 'batch' && d.setDefault) },
      { text: 'Invoke the batch endpoint over a folder of customer files. This starts a job.', cli: 'az ml batch-endpoint invoke --name churn-batch --input azureml://datastores/workspaceblobstore/paths/customers/ --input-type uri_folder', check: (s) => ev(s, 'mlo.deploy.batch.invoke', (d) => d.endpoint === 'churn-batch') },
    ],
    wrap: 'An endpoint is a stable URL with authentication; a deployment is the model, environment and compute behind it. Managed online endpoints answer one request at a time in real time and the first deployment needs traffic routed to it. Batch endpoints take a folder or data asset, run a job on a compute cluster and write predictions to storage, so the default deployment decides which model scores the data.',
  },

  /* ------------------------------------------------ test + troubleshoot */
  {
    id: 'mlo-deploy-troubleshoot', title: 'Troubleshoot a failed deployment and a rejected request', icon: '🛠️', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'The blue deployment is live. A teammate tried to add green with an old environment and it failed. Read the container logs, redeploy with the fixed environment, then learn what a 424 from the model looks like.',
    learn: ['Reading ResourceNotReady and the container logs', 'The inference-server and storage-initializer containers', 'Testing one deployment by name', '424 means the request reached the model and the model rejected it'],
    topics: ['test-and-troubleshoot-ml-endpoints'],
    setup: BLUE,
    tasks: [
      { text: 'Deploy **green** with the file a teammate wrote (deploy-green-bad.yml). It will fail.', cli: 'az ml online-deployment create -f deploy-green-bad.yml', check: (s) => ev(s, 'mlo.deploy.deployment', (d) => d.deployment === 'green' && d.failed) },
      { text: 'Read the last 50 lines of the **green** container logs. Find the import error.', cli: 'az ml online-deployment get-logs --name green --endpoint-name churn-ep --lines 50', check: (s) => ev(s, 'mlo.deploy.logs', (d) => d.deployment === 'green' && d.failed && d.container === 'inference-server') },
      { text: 'Redeploy green with the fixed environment (deploy-green.yml).', cli: 'az ml online-deployment create -f deploy-green.yml', check: (s) => ev(s, 'mlo.deploy.deployment', (d) => d.deployment === 'green' && !d.failed && d.env === 'churn-env:2') },
      { text: 'Test **green** directly with the good sample request. It has no live traffic yet.', cli: 'az ml online-endpoint invoke --name churn-ep --deployment-name green --request-file deploy-sample.json', check: (s) => ev(s, 'mlo.deploy.invoke', (d) => d.deployment === 'green' && d.ok && d.byName) },
      { text: 'Now send the request with a missing column. Read the **424** and what it blames.', cli: 'az ml online-endpoint invoke --name churn-ep --deployment-name green --request-file deploy-sample-bad.json', check: (s) => ev(s, 'mlo.deploy.invoke', (d) => d.status === 424) },
      { text: 'Call the endpoint like a real client would, with curl, the scoring URI and the key.', cli: 'curl -X POST https://churn-ep.westeurope.inference.ml.azure.com/score -H "Authorization: Bearer Kx7q-simulated-key" -H "Content-Type: application/json" --data @deploy-sample.json', check: (s) => ev(s, 'mlo.deploy.curl', (d) => d.ok) },
    ],
    wrap: 'When a deployment fails to start, the error is usually ResourceNotReady and the answer is in the container logs: a missing package in the conda file, a bad path or an init() that crashes. Test a new deployment by name before it has traffic. A 424 means the request got through to the model container and the model returned an error, so look at the request first. A 401 is an authentication problem, a 5xx without a model error points to the scoring script or capacity.',
  },

  /* ------------------------------------------------ safe rollout */
  {
    id: 'mlo-deploy-rollout', title: 'Roll out green with mirroring, a canary and a rollback', icon: '🔀', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'Blue serves all customers with model version 1. Green runs version 2 with no traffic. Shadow-test green with mirrored traffic, canary 10% of live traffic, roll back, and finally promote green and retire blue.',
    learn: ['Mirrored traffic copies requests and discards the shadow answers', 'Live and mirrored traffic are exclusive per deployment', 'Traffic must add up to 100', 'Rollback is a traffic change, not a redeploy'],
    topics: ['safe-rollout-and-rollback-for-ml-endpoints'],
    setup: GREEN,
    tasks: [
      { text: 'Mirror **10%** of the traffic to green. Customers still get answers from blue only.', cli: 'az ml online-endpoint update --name churn-ep --mirror-traffic "green=10"', check: (s) => ev(s, 'mlo.deploy.traffic', (d) => d.mirror.green === 10 && d.blue === 100) },
      { text: 'Send a request to the endpoint without naming a deployment. A copy goes to green.', cli: 'az ml online-endpoint invoke --name churn-ep --request-file deploy-sample.json', check: (s) => ev(s, 'mlo.deploy.invoke', (d) => !d.byName && d.mirrored.includes('green')) },
      { text: 'Compare blue and green latency and error counts.', cli: 'python deploy-endpoint-metrics.py', check: (s) => ev(s, 'mlo.deploy.metrics', (d) => d.deployment === 'green' && d.mirrored === 10) },
      { text: 'Stop mirroring, then give green **10%** of live traffic as a canary.', cli: 'az ml online-endpoint update --name churn-ep --mirror-traffic "green=0" && az ml online-endpoint update --name churn-ep --traffic "blue=90 green=10"', check: (s) => ev(s, 'mlo.deploy.traffic', (d) => d.traffic.blue === 90 && d.traffic.green === 10) },
      { text: 'Pretend green misbehaved. **Roll back** by sending everything to blue.', cli: 'az ml online-endpoint update --name churn-ep --traffic "blue=100 green=0"', check: (s) => ev(s, 'mlo.deploy.traffic', (d) => d.traffic.blue === 100 && !d.traffic.green) },
      { text: 'Green is fixed. **Promote** it: send all live traffic to green.', cli: 'az ml online-endpoint update --name churn-ep --traffic "blue=0 green=100"', check: (s) => ev(s, 'mlo.deploy.traffic', (d) => d.traffic.green === 100 && !d.traffic.blue) },
      { text: 'Delete the old **blue** deployment to stop paying for it.', cli: 'az ml online-deployment delete --name blue --endpoint-name churn-ep --yes', check: (s) => ev(s, 'mlo.deploy.deployment.delete', (d) => d.deployment === 'blue') },
    ],
    wrap: 'Roll out in stages that can each be undone. Mirroring (shadow testing) sends a copy of live requests to the new deployment and throws its answers away, so you learn about latency and errors with zero customer risk. A canary gives the new deployment a small share of real answers. Because deployments stay in place, rollback is a one-line traffic change. Traffic has to add up to 100, mirrored traffic is capped at 50 percent, and a deployment takes live or mirrored traffic, not both.',
  },

  /* ------------------------------------------------ drift + monitoring */
  {
    id: 'mlo-deploy-monitor', title: 'Set up model monitoring and read a drift report', icon: '📡', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Blue has been serving customers for weeks. Create the built-in monitor for churn-ep, read what it flags, then upgrade to a monitor with your own thresholds and a feature attribution signal. Finish by checking the endpoint\'s performance metrics.',
    learn: ['Production data collection feeds the monitor', 'Data drift, prediction drift, data quality and feature attribution drift', 'Thresholds per metric and who gets the alert', 'Endpoint metrics are a different signal from model quality'],
    topics: ['ml-data-drift-and-model-monitoring'],
    setup: BLUE,
    tasks: [
      { text: 'Read the out-of-box monitor definition. Find the target deployment and the alert email.', cli: 'cat deploy-monitor.yml', check: (s) => viewed(s, 'deploy-monitor.yml') },
      { text: 'Create the monitor as a **schedule**.', cli: 'az ml schedule create -f deploy-monitor.yml', check: (s) => ev(s, 'mlo.deploy.schedule', (d) => d.type === 'monitor' && d.signals.includes('data_drift') && d.signals.includes('data_quality')) },
      { text: 'Read the **data drift** result of the latest run. Which feature drifted?', cli: 'python deploy-drift-report.py --signal data_drift', check: (s) => drift(s, 'data_drift', true) },
      { text: 'Read the **data quality** result. Is this one a drift problem or a pipeline problem?', cli: 'python deploy-drift-report.py --signal data_quality', check: (s) => drift(s, 'data_quality', true) },
      { text: 'Create the **advanced** monitor with your own thresholds and a feature attribution signal.', cli: 'az ml schedule create -f deploy-monitor-advanced.yml', check: (s) => ev(s, 'mlo.deploy.schedule', (d) => d.name === 'churn_monitor_advanced' && d.signals.includes('feature_attribution_drift')) },
      { text: 'Read the **feature attribution drift** result of the advanced monitor.', cli: 'python deploy-drift-report.py --monitor churn_monitor_advanced --signal feature_attribution_drift', check: (s) => drift(s, 'feature_attribution_drift', true) },
      { text: 'Check the endpoint\'s **performance metrics**: latency, errors, CPU and memory.', cli: 'python deploy-endpoint-metrics.py', check: (s) => ev(s, 'mlo.deploy.metrics', (d) => d.deployment === 'blue') },
    ],
    wrap: 'Model monitoring reads the production inputs and outputs that the deployment\'s data collector saves, and compares them with a reference: recent production data or the training data. Data drift watches the inputs, prediction drift the outputs, data quality the integrity of the inputs, and feature attribution drift whether the model leans on different features than in training. Each metric has a threshold, and a breach sends the alert. Latency, errors and CPU are separate endpoint metrics: a fast endpoint can still serve a drifting model.',
  },

  /* ------------------------------------------------ retraining triggers */
  {
    id: 'mlo-deploy-retrain', title: 'Turn drift into alerts and retraining', icon: '♻️', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'The monitor works. Now decide what happens when it fires. Schedule a weekly retraining pipeline as a safety net, then test the decision rule that separates "alert a person" from "start a retrain".',
    learn: ['A pipeline job on a cron schedule', 'Event Grid events from monitoring runs as the event-driven trigger', 'Why one drifting run should alert, not retrain', 'Why data quality problems alert the data owner'],
    topics: ['retraining-triggers-and-alerts'],
    setup: [...BLUE, 'az ml schedule create -f deploy-monitor.yml'],
    tasks: [
      { text: 'Read the retraining pipeline. What does the last step do before it registers a model?', cli: 'cat deploy-retrain-pipeline.yml', check: (s) => viewed(s, 'deploy-retrain-pipeline.yml') },
      { text: 'Create the weekly **retraining schedule**.', cli: 'az ml schedule create -f deploy-retrain-schedule.yml', check: (s) => ev(s, 'mlo.deploy.schedule', (d) => d.type === 'job' && d.trigger === 'cron') },
      { text: 'List the schedules. You now have a monitor and a retraining job side by side.', cli: 'az ml schedule list -o table', check: (s) => ev(s, 'cli', (d) => d.path === 'ml schedule list') && ev(s, 'mlo.deploy.schedule', (d) => d.type === 'job') },
      { text: 'Drift of **0.31** in **one** run. What does the rule decide?', cli: 'python deploy-retrain-trigger.py --signal data_drift --value 0.31 --consecutive 1', check: (s) => retrain(s, 'alert', 'data_drift') },
      { text: 'The same drift in **two runs in a row**. Now what?', cli: 'python deploy-retrain-trigger.py --signal data_drift --value 0.31 --consecutive 2', check: (s) => retrain(s, 'retrain', 'data_drift') },
      { text: 'A **data quality** breach (null rate 0.08). Should this retrain the model?', cli: 'python deploy-retrain-trigger.py --signal data_quality --value 0.08', check: (s) => retrain(s, 'alert', 'data_quality') },
      { text: 'Pause the weekly retraining while the data problem is fixed.', cli: 'az ml schedule disable --name churn_retrain_weekly', check: (s) => ev(s, 'mlo.deploy.schedule.state', (d) => d.name === 'churn_retrain_weekly' && !d.enabled) },
    ],
    wrap: 'Monitoring finds the problem; triggers decide the response. A cron schedule over a pipeline job is the simple safety net. The event-driven version listens to Event Grid for model monitoring runs that breached a threshold and starts the pipeline, or calls a GitHub Actions workflow. Good rules ask for persistence (drift in more than one run) before spending compute, send data quality problems to a person instead of retraining, and make the pipeline register a new version only when it beats the current one.',
  },
];
