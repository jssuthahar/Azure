/**
 * AI-300 deploy area: problem cards, exam-format items, games, comparisons and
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
  'register-mlflow-models-with-feature-specs': ps('The model file sat in a storage folder named final_v3, and nobody knew which features it needed at scoring time.', 'Register the MLflow model so it has a name and a version, and ship the feature retrieval spec inside the same folder.', 'Model registry, MLflow format and the feature retrieval specification', [['🏷️', '"final_v3" in a folder', 'A registered model with numbered versions'], ['🧾', 'No record of the input columns', 'An MLflow signature in the MLmodel file'], ['🧬', 'Scoring code that guesses the features', 'feature_retrieval_spec.yaml inside the model folder']]),
  'responsible-ai-dashboard-and-model-lifecycle': ps('The model scored well overall, then failed badly for one group of customers after release.', 'Review error analysis, fairness and explanations before release, then manage versions with tags and archive.', 'Responsible AI dashboard, tags and model archive', [['🔍', 'One average accuracy hides weak groups', 'Error analysis by cohort'], ['⚖️', 'Nobody compared groups', 'A fairness check with a team limit'], ['🗄️', 'Old versions clutter the list', 'Archive: hidden, not deleted']]),
  'managed-online-and-batch-endpoints': ps('The app needs an answer in 100 ms, and a nightly job needs two million scores. One setup can\'t do both well.', 'Use a managed online endpoint for real time and a batch endpoint for large scheduled scoring.', 'Managed online endpoints and batch endpoints', [['⚡', 'Answers must be instant', 'Online endpoint with a deployment'], ['🌙', 'Millions of rows overnight', 'Batch endpoint on a compute cluster'], ['🔑', 'Everyone shares a storage path', 'A URL with key or token authentication']]),
  'test-and-troubleshoot-ml-endpoints': ps('A new deployment failed with "ResourceNotReady" and nobody knew why.', 'Read the container logs, reproduce locally and test the deployment by name before it takes traffic.', 'get-logs, local endpoints and status codes', [['📜', 'Only an error name, no cause', 'Container logs for the inference server'], ['💻', 'Slow cloud retries', 'A local endpoint on your machine'], ['🔢', 'Every failure looks the same', 'Read the status code: 401, 424, 429, 5xx']]),
  'safe-rollout-and-rollback-for-ml-endpoints': ps('A new model went to everyone at once and wrong predictions reached customers before anyone noticed.', 'Deploy beside the old one, mirror traffic, canary a small share, and roll back with a traffic change.', 'Blue/green deployments, mirrored traffic and traffic split', [['🪞', 'Real behaviour is unknown', 'Mirror a share of live requests'], ['🐤', 'All or nothing release', 'A 10% canary on live traffic'], ['↩️', 'Rollback means a redeploy', 'Set blue to 100 and green to 0']]),
  'ml-data-drift-and-model-monitoring': ps('The endpoint was fast and error-free, but the model got quietly worse as customers changed.', 'Collect production data and run a model monitor with signals, thresholds and alerts.', 'Azure Machine Learning model monitoring', [['📥', 'No record of real inputs', 'Data collector on the deployment'], ['📉', 'Customers no longer look like training', 'Data drift against a reference'], ['🧹', 'A broken feed sends nulls', 'A data quality signal']]),
  'retraining-triggers-and-alerts': ps('The drift alert arrived on Friday night, nobody saw it, and the model stayed wrong for a week.', 'Decide in advance: schedule retraining, react to Event Grid events, and send some signals to a person.', 'Schedules, Event Grid and Azure Monitor alerts', [['⏰', 'Retraining depends on someone remembering', 'A cron schedule on a pipeline'], ['📨', 'Drift is detected but nothing happens', 'An Event Grid event that starts the pipeline'], ['🌪️', 'One noisy day retrains the model', 'Require the breach in more than one run']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'yesno', id: 'mlo-xd-yn-register', domain: 2, objective: '2.2.1', statements: [
    { text: 'A feature retrieval specification packaged with a model should be named feature_retrieval_spec.yaml so the platform recognises it.', answer: true },
    { text: 'Registering a model with the same name and version again replaces the earlier artifact.', answer: false },
    { text: 'The signature in an MLflow model\'s MLmodel file describes its expected inputs and outputs.', answer: true },
  ], explanation: 'The specification is recognised by its **exact name**. Registered versions are **immutable**, so a changed model becomes a new version. The **signature** records the input and output schema.' },
  { kind: 'dropdown', id: 'mlo-xd-dd-register', domain: 2, objective: '2.2.2', question: 'Complete the statements about registering an MLflow model.', parts: [
    'A model that was produced by a training job is best registered from the ',
    { options: ['job output', 'compute instance disk', 'public GitHub URL', 'Key Vault secret'], answer: 0 },
    '. When the model type is set to MLflow, a deployment can run it without a ',
    { options: ['scoring script', 'registered version', 'resource group', 'workspace'], answer: 0 },
    '.',
  ], explanation: 'Registering from the **job output** keeps lineage to the run that produced it. An **MLflow** model carries its signature and environment, so **no-code deployment** needs no scoring script.' },
  { kind: 'match', id: 'mlo-xd-match-rai', domain: 2, objective: '2.2.3', question: 'Match each question to the responsible AI dashboard tool that answers it.', itemsLabel: 'Tools', items: ['Error analysis', 'Fairness assessment', 'Counterfactual analysis', 'Causal analysis'], targets: [
    { text: 'Which group of customers does the model get wrong most often?', answer: 0 },
    { text: 'Does the model select one age band much more often than another?', answer: 1 },
    { text: 'What is the smallest change that would flip one customer\'s prediction?', answer: 2 },
    { text: 'What effect would a discount have on churn, based on historical data?', answer: 3 },
  ], explanation: '**Error analysis** locates failing cohorts, **fairness** compares groups on a metric, **counterfactuals** show minimal changes that alter a decision, and **causal analysis** estimates the effect of a treatment.' },
  { kind: 'yesno', id: 'mlo-xd-yn-lifecycle', domain: 2, objective: '2.2.4', statements: [
    { text: 'Archiving a model version hides it from default list queries but does not delete it.', answer: true },
    { text: 'Tags can be used to mark which version is in production.', answer: true },
    { text: 'Archiving a version immediately stops deployments that already use it.', answer: false },
  ], explanation: '**Archive** hides a version from the default list while it can still be referenced. **Tags** are a simple way to record stages. Existing deployments are **not** stopped by archiving.' },
  { kind: 'match', id: 'mlo-xd-match-endpoints', domain: 2, objective: '2.3.1', question: 'Match each requirement to the deployment option that fits it best.', itemsLabel: 'Options', items: ['Managed online endpoint', 'Batch endpoint', 'Neither: keep scoring in the notebook'], targets: [
    { text: 'A web app needs a prediction within 100 ms of each customer click', answer: 0 },
    { text: 'Every night, score two million customer records stored as files and write the results to storage', answer: 1 },
    { text: 'A one-off analysis for a single meeting that nobody will repeat', answer: 2 },
  ], explanation: '**Online endpoints** serve low-latency requests. **Batch endpoints** run a job over large inputs and write outputs to storage. A one-off analysis does not need a production endpoint.' },
  { kind: 'order', id: 'mlo-xd-order-troubleshoot', domain: 2, objective: '2.3.2', question: 'A new online deployment shows a failed state. Which four actions should you perform, in order?', actions: ['Read the deployment container logs', 'Identify the cause, such as a missing package in the environment', 'Fix the environment or scoring script and redeploy', 'Test the deployment by name with a sample request before routing traffic to it', 'Route all production traffic to the deployment immediately'], answer: [0, 1, 2, 3], explanation: 'Start with the **logs**, find the **cause**, fix and redeploy, then **test by name**. Routing production traffic before testing defeats the point of a staged release.' },
  { kind: 'yesno', id: 'mlo-xd-yn-rollout', domain: 2, objective: '2.3.3', statements: [
    { text: 'Mirrored traffic sends a copy of live requests to a deployment and returns that deployment\'s answers to the client.', answer: false },
    { text: 'Live traffic percentages across the deployments of an endpoint must total 100 (or 0).', answer: true },
    { text: 'Rolling back to the previous deployment can be done by changing the traffic split when the old deployment still exists.', answer: true },
  ], explanation: 'Mirrored responses are **discarded**, and clients only see the live deployment. Live traffic has to add up to **100**. While the old deployment is still there, **rollback is a traffic change**.' },
  { kind: 'dropdown', id: 'mlo-xd-dd-monitor', domain: 2, objective: '2.4.1', question: 'Complete the statements about model monitoring.', parts: [
    'A shift in the distribution of the values sent to a model is detected by the ',
    { options: ['data drift signal', 'data quality signal', 'endpoint latency metric', 'deployment capacity metric'], answer: 0 },
    '. A rising rate of null values in an input feature is detected by the ',
    { options: ['data quality signal', 'prediction drift signal', 'CPU utilization metric', 'traffic split'], answer: 0 },
    '.',
  ], explanation: '**Data drift** compares input distributions with a reference. **Data quality** checks null values, type errors and out-of-range values. Latency and CPU are endpoint health metrics, not model signals.' },
  { kind: 'yesno', id: 'mlo-xd-yn-monitor-perf', domain: 2, objective: '2.4.2', statements: [
    { text: 'A deployment must collect production inputs and outputs before a model monitor can compute drift for it.', answer: true },
    { text: 'Low request latency proves that the model\'s predictions are still accurate.', answer: false },
    { text: 'Model performance monitoring that compares predictions with ground truth needs the true outcomes to be collected.', answer: true },
  ], explanation: 'The monitor reads the data the **collector** saved. Latency measures the **service**, not prediction quality. Comparing with **ground truth** requires the real outcomes to be added later.' },
  { kind: 'order', id: 'mlo-xd-order-retrain', domain: 2, objective: '2.4.3', question: 'You want drift in a monitored model to start retraining. Which four actions should you perform, in order?', actions: ['Create a model monitor with a threshold for the drift signal', 'Create an Event Grid subscription for monitoring runs that breached a threshold', 'Point the subscription at a handler that starts the retraining pipeline', 'Make the pipeline register a new version only if it beats the current model', 'Disable the monitor to avoid noise'], answer: [0, 1, 2, 3], explanation: 'First the **monitor and threshold**, then the **event subscription**, then the **handler**, and finally a pipeline step that **gates** the registration. Disabling the monitor removes the trigger.' },
];

export const SORT: SortSet[] = [
  {
    id: 'mlo-deploy-which-rollout-move', title: 'Which rollout move is it?', icon: '🔀', intro: 'Pick the move that matches each situation on an endpoint with blue and green.', topic: 'safe-rollout-and-rollback-for-ml-endpoints',
    buckets: ['Mirror traffic', 'Canary (live split)', 'Rollback', 'Promote'],
    items: [
      { text: 'Test green with real requests while customers only see blue', bucket: 0, why: 'Mirrored copies are answered and discarded.' },
      { text: 'Measure green\'s latency with no customer risk', bucket: 0, why: 'Shadow testing collects metrics and logs only.' },
      { text: 'Let 10% of customers get answers from green', bucket: 1, why: 'A small live share is a canary.' },
      { text: 'Set blue=90 and green=10', bucket: 1, why: 'A live split that totals 100.' },
      { text: 'Green\'s error rate jumped, send everyone back to blue', bucket: 2, why: 'Rollback is a traffic change.' },
      { text: 'Set blue=100 and green=0', bucket: 2, why: 'The deployment stays, it just gets no traffic.' },
      { text: 'Green looks healthy, give it 100% of live traffic', bucket: 3, why: 'Promotion moves all live traffic.' },
      { text: 'Delete blue after green has run well for a week', bucket: 3, why: 'Retire the old deployment last, to stop paying for it.' },
    ],
  },
  {
    id: 'mlo-deploy-which-monitor-signal', title: 'Which monitoring signal fires?', icon: '📡', intro: 'Pick the signal that catches each problem in production.', topic: 'ml-data-drift-and-model-monitoring',
    buckets: ['Data drift', 'Prediction drift', 'Data quality', 'Feature attribution drift'],
    items: [
      { text: 'Average monthly charges rose after a price change', bucket: 0, why: 'The input distribution moved from the reference.' },
      { text: 'A new customer segment now dominates the requests', bucket: 0, why: 'Inputs no longer look like training data.' },
      { text: 'The model now predicts churn for 40% of customers instead of 18%', bucket: 1, why: 'The distribution of outputs moved.' },
      { text: 'The score histogram flattened compared with last month', bucket: 1, why: 'Output distribution change is prediction drift.' },
      { text: '8% of tenure values arrive empty', bucket: 2, why: 'A null value rate problem.' },
      { text: 'A text value appears in a numeric column', bucket: 2, why: 'A data type error rate problem.' },
      { text: 'The model now leans on support calls far more than at training time', bucket: 3, why: 'Feature importance ranking changed.' },
      { text: 'The ranking of top features differs from the training ranking', bucket: 3, why: 'Measured with normalized discounted cumulative gain.' },
    ],
  },
];

export const RIDDLES: Riddle[] = [
  { answer: 'Mirrored traffic', topic: 'safe-rollout-and-rollback-for-ml-endpoints', clues: ['I send copies of real requests to a new deployment.', 'My answers never reach the customer.', 'My cap is 50 percent, and shadow testing is my other name.'] },
  { answer: 'Feature retrieval specification', topic: 'register-mlflow-models-with-feature-specs', clues: ['I list the features a model needs.', 'I travel inside the model folder.', 'My file name has to be exact, ending in .yaml.'] },
  { answer: 'Data drift', topic: 'ml-data-drift-and-model-monitoring', clues: ['Nothing crashed, but the world changed.', 'I compare today\'s inputs with a reference.', 'A distance such as Jensen-Shannon measures me against a threshold.'] },
  { answer: 'Batch endpoint', topic: 'managed-online-and-batch-endpoints', clues: ['I take a folder and run a job on a cluster.', 'Nobody waits for one answer.', 'My output is a file of predictions, often written overnight.'] },
  { answer: 'Counterfactual', topic: 'responsible-ai-dashboard-and-model-lifecycle', clues: ['I ask "what would have to change?".', 'I find the nearest customer with a different prediction.', 'I live in the responsible AI dashboard.'] },
  { answer: 'Archive', topic: 'responsible-ai-dashboard-and-model-lifecycle', clues: ['I hide a model version from the default list.', 'I don\'t delete anything.', 'Restore undoes me.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'online-vs-batch-endpoints',
    title: 'Managed Online vs Batch Endpoints in Azure Machine Learning',
    seoTitle: 'Online vs Batch Endpoints in Azure ML | AI-300',
    description: 'When to deploy a model to a managed online endpoint and when to use a batch endpoint: latency, input, compute, output and cost shape.',
    answer: 'Use a **managed online endpoint** when a caller needs an answer for each request in real time. Use a **batch endpoint** when you score large amounts of data on a schedule and can wait. Online endpoints keep compute running to answer quickly. Batch endpoints start a job on a cluster, write predictions to storage and release the compute afterwards.',
    cols: ['Managed online endpoint', 'Batch endpoint'],
    rows: [
      ['Typical caller', 'An app or service, one request at a time', 'A schedule or a person starting a job'],
      ['Latency', 'Milliseconds to seconds', 'Minutes to hours'],
      ['Input', 'A JSON request body', 'A folder, file or data asset'],
      ['Output', 'The response to the caller', 'A file such as predictions.csv in storage'],
      ['Compute', 'Managed instances that stay running', 'A compute cluster that scales up for the job'],
      ['Rollout', 'Blue/green with traffic split and mirroring', 'A default deployment you switch'],
      ['Cost shape', 'Pay while instances run', 'Pay while the job runs'],
    ],
    pick: [['Managed online endpoint', 'a person or app is waiting for the result'], ['Batch endpoint', 'you score a lot of data on a schedule and write results to storage']],
    examTip: '"Real-time, low latency, per request" points to an **online endpoint**. "Large volume, scheduled, results in storage" points to a **batch endpoint**.',
    sim: { mode: 'mlodeploy', start: 2, tour: 'mlo-deploy-endpoints', intro: 'Call a live endpoint and run the nightly batch.' },
    lessons: ['managed-online-and-batch-endpoints'],
    faq: [['Can one model use both?', 'Yes. Register the model once and deploy it to an online endpoint for the app and to a batch endpoint for scheduled scoring.'], ['Do I need a scoring script?', 'Not for an MLflow model. Other model types need a scoring script with init and run functions.']],
  },
  {
    slug: 'mirror-vs-canary-vs-rollback',
    title: 'Mirrored Traffic vs Canary vs Rollback on an ML Endpoint',
    seoTitle: 'Mirror vs Canary vs Rollback for ML Endpoints | AI-300',
    description: 'Three safe-rollout moves on a managed online endpoint compared by who sees the result, the risk, the limits and when to use each.',
    answer: '**Mirrored traffic** copies a share of live requests to a new deployment and discards its answers, so customers are never affected. A **canary** gives the new deployment a small share of live answers. A **rollback** sends all traffic back to the previous deployment, which takes one traffic change when that deployment still exists.',
    cols: ['Mirrored traffic', 'Canary (live split)', 'Rollback'],
    rows: [
      ['Customers see answers from', 'The old deployment only', 'Old and new, in proportion', 'The old deployment only'],
      ['Customer risk', 'None', 'A small share', 'None'],
      ['Command idea', '--mirror-traffic "green=10"', '--traffic "blue=90 green=10"', '--traffic "blue=100 green=0"'],
      ['Limit', 'Up to 50%, one deployment', 'Must total 100', 'Needs the old deployment to still exist'],
      ['Tells you', 'Latency and errors under real load', 'Real prediction quality and business impact', 'Nothing: it is the escape hatch'],
      ['Use it', 'First, before any live exposure', 'Second, after mirroring looks fine', 'Whenever the canary misbehaves'],
    ],
    pick: [['Mirrored traffic', 'you want evidence with no customer risk'], ['Canary', 'you need real answers from the new model on a small scale'], ['Rollback', 'something went wrong and you need the old model back now']],
    examTip: '"Test with production requests without affecting customers" points to **mirrored traffic**. "Gradually expose" points to a **canary**. "Return to the known good version" points to a **traffic change back to the old deployment**.',
    sim: { mode: 'mlodeploy', start: 4, tour: 'mlo-deploy-rollout', intro: 'Mirror, canary, roll back and promote.' },
    lessons: ['safe-rollout-and-rollback-for-ml-endpoints'],
    faq: [['Can green be mirrored and live at once?', 'No. A deployment receives live traffic or mirrored traffic, not both.'], ['Does mirroring cost extra?', 'The shadow deployment runs and bills like any deployment, and mirrored requests use endpoint bandwidth, which is why the share is capped.']],
  },
  {
    slug: 'model-monitoring-signals-compared',
    title: 'Model Monitoring Signals: Drift, Quality and Performance',
    seoTitle: 'Model Monitoring Signals in Azure ML | AI-300',
    description: 'Data drift, prediction drift, data quality, feature attribution drift and model performance compared by what each watches, its metrics and what it needs.',
    answer: '**Data drift** watches the inputs, **prediction drift** the outputs, **data quality** the integrity of the inputs, **feature attribution drift** the importance of features, and **model performance** compares predictions with ground truth. The first three are built in and work from collected production data. Feature attribution drift and model performance need training data or true outcomes.',
    cols: ['Data drift', 'Prediction drift', 'Data quality', 'Feature attribution drift', 'Model performance'],
    rows: [
      ['Watches', 'Input distributions', 'Output distribution', 'Nulls, types, ranges', 'Feature importance ranking', 'Accuracy, precision, recall or error'],
      ['Example metric', 'Jensen-Shannon distance', 'Jensen-Shannon distance', 'Null value rate', 'Normalized discounted cumulative gain', 'Accuracy'],
      ['Needs', 'Collected inputs and a reference', 'Collected outputs and a reference', 'Collected inputs and a reference', 'Inputs, outputs and training data', 'Outputs and ground truth'],
      ['Usual cause', 'The world changed', 'Inputs or model changed', 'A broken upstream feed', 'The model now relies on other features', 'The model got worse'],
      ['Response', 'Investigate, maybe retrain', 'Investigate first', 'Fix the data, tell its owner', 'Investigate, maybe retrain', 'Retrain'],
    ],
    pick: [['Data drift', 'customers or prices changed'], ['Data quality', 'a feed started sending bad values'], ['Prediction drift', 'the answers changed and you can\'t see ground truth yet'], ['Model performance', 'you can collect true outcomes later']],
    examTip: '"Distribution of inputs changed" points to **data drift**. "Null or out-of-range values" points to **data quality**. "Compare predictions with true labels" points to **model performance** and needs ground truth.',
    sim: { mode: 'mlodeploy', start: 5, tour: 'mlo-deploy-monitor', intro: 'Watch drift and a quality problem appear.' },
    lessons: ['ml-data-drift-and-model-monitoring', 'retraining-triggers-and-alerts'],
    faq: [['What do I need before I can monitor a deployment?', 'Turn on data collection for model inputs and outputs on the deployment, so there is production data to read.'], ['Is every signal generally available?', 'Some signals, such as feature attribution drift and model performance, were in preview when this was written. Check Microsoft Learn for the current status.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'ml-model-registry', name: 'Azure Machine Learning model registry', cat: 'AI platform', icon: '🗂️', model: 'Versioned model store', what: 'Where a workspace keeps registered models: a name, numbered versions, tags, the MLflow files and optionally the feature retrieval specification. Registries can also share models across workspaces and regions.', use: ['Tracking which model version is deployed', 'Tags for stages such as candidate and production', 'Archiving retired versions without deleting them'], avoid: ['Using it as a general file store'], feel: 1, price: 'No separate charge for the registry; you pay for the storage the artifacts use (illustrative)', sim: { mode: 'mlodeploy', start: 0, tour: 'mlo-deploy-register', intro: 'Register a model with a feature spec.' }, similar: ['managed-online-endpoints', 'batch-endpoints'], aws: 'SageMaker Model Registry', lesson: 'register-mlflow-models-with-feature-specs' },
  { slug: 'responsible-ai-dashboard', name: 'Responsible AI dashboard', cat: 'AI platform', icon: '⚖️', model: 'Model assessment', what: 'One interface for error analysis, model overview and fairness, interpretability, counterfactuals and causal analysis, built by a pipeline of components. A PDF scorecard shares the results with compliance stakeholders.', use: ['Finding weak cohorts before release', 'Comparing a metric across groups', 'Explaining one decision to a business owner'], avoid: ['Treating a green dashboard as proof a model is fair in every context'], feel: 2, price: 'Runs as a pipeline job, so you pay for the compute it uses (illustrative)', sim: { mode: 'mlodeploy', start: 1, tour: 'mlo-deploy-rai-lifecycle', intro: 'Read error analysis and fairness.' }, similar: ['ml-model-registry', 'ml-model-monitoring'], aws: 'SageMaker Clarify', lesson: 'responsible-ai-dashboard-and-model-lifecycle' },
  { slug: 'managed-online-endpoints', name: 'Managed online endpoints', cat: 'AI platform', icon: '🚪', model: 'Real-time inference', what: 'A stable HTTPS URL with key or token authentication in front of one or more deployments. Azure runs the compute, supports blue/green traffic split and mirroring, and integrates with Azure Monitor.', use: ['Real-time predictions for an app', 'Safe rollout of a new model version', 'Autoscaling through Azure Monitor autoscale'], avoid: ['Overnight scoring of millions of rows (use a batch endpoint)'], feel: 3, price: 'You pay for the instances behind the deployments while they run, per hour (illustrative)', sim: { mode: 'mlodeploy', start: 2, tour: 'mlo-deploy-endpoints', intro: 'Create an endpoint with a blue deployment.' }, similar: ['batch-endpoints', 'ml-model-registry'], aws: 'SageMaker real-time endpoints', lesson: 'managed-online-and-batch-endpoints', compare: 'online-vs-batch-endpoints' },
  { slug: 'batch-endpoints', name: 'Batch endpoints', cat: 'AI platform', icon: '🌙', model: 'Scheduled bulk scoring', what: 'An endpoint you invoke with a folder or data asset. It starts a job on a compute cluster that scores the files in mini-batches and writes the predictions to storage.', use: ['Nightly or weekly scoring of whole tables', 'Large inputs where latency doesn\'t matter', 'Scoring with the model\'s feature retrieval specification'], avoid: ['Anything a person is waiting for'], feel: 2, price: 'You pay for the cluster nodes only while the job runs (illustrative)', sim: { mode: 'mlodeploy', start: 2, tour: 'mlo-deploy-endpoints', intro: 'Run the nightly batch job.' }, similar: ['managed-online-endpoints'], aws: 'SageMaker Batch Transform', lesson: 'managed-online-and-batch-endpoints', compare: 'online-vs-batch-endpoints' },
  { slug: 'ml-model-monitoring', name: 'Azure Machine Learning model monitoring', cat: 'AI platform', icon: '📡', model: 'Production model health', what: 'Scheduled monitors that compare production inputs and outputs with a reference using signals such as data drift, prediction drift, data quality and feature attribution drift. Breaches send email alerts and raise Event Grid events.', use: ['Catching drift before customers notice', 'Alerting the data owner about quality problems', 'Triggering retraining with Event Grid'], avoid: ['Using endpoint latency charts as a stand-in for model quality'], feel: 3, price: 'Monitors run as scheduled Spark jobs, so you pay for that compute plus the stored production data (illustrative)', sim: { mode: 'mlodeploy', start: 5, tour: 'mlo-deploy-monitor', intro: 'Create a monitor and read a drift report.' }, similar: ['managed-online-endpoints', 'responsible-ai-dashboard'], aws: 'SageMaker Model Monitor', lesson: 'ml-data-drift-and-model-monitoring', compare: 'model-monitoring-signals-compared' },
];
