/**
 * AI-300 deploy area: guided walkthroughs of Azure Machine Learning studio for
 * registering models, the responsible AI dashboard, endpoints, rollout and
 * model monitoring. The studio is drawn with the portal's resource layout:
 * screens are simplified, numbers are illustrative and some monitoring
 * features are in preview at the time of writing. Education only.
 */
import { find, wiz, resOf, form, note, code, tbl, sel, txt, ro, pane, RG, type Tour, type Step, type Screen, type Body, type Menu } from '../../tour-kit';

const SMENU: Menu = ['Home', ['Authoring', ['Notebooks', 'Automated ML', 'Designer']], ['Assets', ['Data', 'Jobs', 'Components', 'Pipelines', 'Environments', 'Models', 'Endpoints']], ['Manage', ['Compute', 'Monitoring', 'Data labeling', 'Linked services']]];
/** A page of Azure Machine Learning studio for workspace mlw-churn-prod. */
const st = (active: string, body?: Body[], cmds?: string[]): Screen => ({ s: 'res', title: 'mlw-churn-prod', type: 'Azure Machine Learning studio', i: 'model', menu: SMENU, active, body, cmds, crumbs: [RG] });

const WS_MENU: Menu = ['Overview', 'Access control (IAM)', 'Tags', ['Settings', ['Networking', 'Properties']], ['Monitoring', ['Alerts', 'Metrics', 'Diagnostic settings', 'Logs']]];
const ws = resOf({ title: 'mlw-churn-prod', type: 'Azure Machine Learning workspace', i: 'model', menu: WS_MENU, ess: [['Resource group', RG], ['Location', 'West Europe'], ['Storage account', 'stchurnprod'], ['Application Insights', 'appi-churn-prod']], cmds: ['Launch studio', 'Delete'] });
const MODEL_MENU: Menu = ['Details', 'Artifacts', 'Responsible AI', 'Endpoints'];
const model = (v: string, active: string, body?: Body[], cmds?: string[]): Screen => ({ s: 'res', title: `churn-model (version ${v})`, type: 'Model', i: 'model', menu: MODEL_MENU, active, body, cmds, crumbs: [RG, 'mlw-churn-prod'] });
const EP_MENU: Menu = ['Details', 'Deployment logs', 'Test', 'Consume', ['Monitoring', ['Metrics', 'Alerts']]];
const ep = (active: string, body?: Body[], cmds?: string[]): Screen => ({ s: 'res', title: 'churn-ep', type: 'Online endpoint', i: 'model', menu: EP_MENU, active, body, cmds, crumbs: [RG, 'mlw-churn-prod'] });
const OPEN = (say: string): Step[] => [...find('machine learning', 'Azure Machine Learning', 'model', say), { sc: ws('Overview'), t: 'cmd:Launch studio', say: 'Open the workspace **mlw-churn-prod**, then **Launch studio**. The studio (ml.azure.com) is where models, endpoints and monitors live.' }];

export const TOURS: Record<string, Tour> = {
  'mlo-deploy-register': {
    title: 'Register churn-model and read its feature spec',
    steps: [
      ...OPEN('Models are registered in the workspace. Search for **Azure Machine Learning**.'),
      { sc: st('Models', [tbl(['Name', 'Version', 'Type', 'Created'], [], 'Models')], ['+ Register']), t: 'cmd:+ Register', say: 'Open **Models** under Assets. It is empty. Choose **Register** and pick **From a job output**, because training already produced the model.' },
      { sc: st('Models'), t: 'btn:Register', say: 'Name it **churn-model** and set the type to **MLflow**. Then Azure keeps the signature and no scoring script is needed to deploy it.', pane: pane('Register model · From a job output', [{ f: [ro('Job', 'churn-train-0041'), ro('Model output path', 'outputs/artifacts/paths/model/'), txt('Name *', 'churn-model'), sel('Model type', 'MLflow'), txt('Version', '1 (auto)'), txt('Description', 'Churn classifier, baseline trained on the 2025 snapshot')] }], ['Register', 'Cancel']) },
      { sc: st('Models', [tbl(['Name', 'Version', 'Type', 'Created'], [['churn-model', '2', 'MLflow', 'today'], ['churn-model', '1', 'MLflow', 'today']], 'Models')]), t: 'row:churn-model', say: 'Version 2 was registered the same way from a folder that includes a **feature retrieval specification**. Open it.' },
      { sc: model('2', 'Artifacts', [{ b: 'tree', nodes: [{ n: 'churn-model-v2', d: 0, i: 'container' }, { n: 'MLmodel', d: 1, i: 'doc', tag: 'flavors + signature' }, { n: 'model.pkl', d: 1, i: 'doc' }, { n: 'conda.yaml', d: 1, i: 'doc' }, { n: 'feature_retrieval_spec.yaml', d: 1, i: 'doc', tag: 'exact name' }] }]), t: 'row:feature_retrieval_spec.yaml', say: 'The spec sits **inside the model folder** and must be named exactly **feature_retrieval_spec.yaml**. It lists the feature sets the model needs, so batch inference can fetch the same features.' },
      { sc: model('2', 'Details', [form([{ h: 'Properties', f: [ro('Name', 'churn-model'), ro('Version', '2'), ro('Type', 'MLflow'), ro('Tags', 'stage = candidate'), ro('Feature retrieval spec', 'Found in artifacts')] }])], ['Archive']), t: 'cmd:Archive', say: 'Versions are **immutable**. To change a model you register version 3. The **Archive** command is how you retire an old one.' },
    ],
  },

  'mlo-deploy-rai-lifecycle': {
    title: 'Review churn-model:2 with the responsible AI dashboard, then manage it',
    steps: [
      ...OPEN('Check the model before release. Search for **Azure Machine Learning**.'),
      { sc: st('Models', [tbl(['Name', 'Version', 'Type', 'Stage'], [['churn-model', '2', 'MLflow', 'candidate'], ['churn-model', '1', 'MLflow', 'production']], 'Models')]), t: 'row:churn-model', say: 'Open **Models** and select **churn-model** version 2, the candidate.' },
      { sc: model('2', 'Responsible AI', [tbl(['Dashboard', 'Tools included', 'Status'], [['churn-rai-v2', 'Error analysis, interpretability, fairness, counterfactuals', 'Completed']], 'Responsible AI dashboards'), note('A dashboard is built by a **pipeline**: a constructor component, one component per tool, then a gather component.', 'info')], ['+ Create dashboard']), t: 'row:churn-rai-v2', say: 'The **Responsible AI** tab lists dashboards for this model. Yours finished. Open it.' },
      { sc: model('2', 'Responsible AI', [tbl(['Section', 'What it tells you', 'Finding'], [['Error analysis', 'Which cohorts fail most', 'Month-to-month, tenure under 6 months: 31% errors vs 14%'], ['Model overview and fairness', 'Group metrics and gaps', 'Selection rate gap by age band: 0.17 (limit 0.10)'], ['Interpretability', 'Top features', 'contract_type, tenure_months, support_calls_30d'], ['Counterfactuals', 'Smallest change that flips a prediction', 'Customer 8841 stays with a one-year contract']], 'churn-rai-v2')]), t: 'row:Model overview and fairness', say: 'Read each section for a decision. **Error analysis** finds weak cohorts. **Fairness** found a gap above the team\'s limit, so someone investigates before release. The numbers here are illustrative.' },
      { sc: model('2', 'Details', [form([{ h: 'Tags', f: [txt('stage', 'candidate'), txt('rai-review', 'pending')] }], 'Save')]), t: 'btn:Save', say: 'After the review, record the decision in **tags**: set the stage and the review result. Tags are how most teams mark lifecycle stages.' },
      { sc: model('1', 'Details', [form([{ h: 'Properties', f: [ro('Name', 'churn-model'), ro('Version', '1'), ro('Tags', 'stage = production')] }])], ['Archive']), t: 'cmd:Archive', say: 'Version 1 is replaced, so **archive** it. It disappears from the default list but keeps working for anything that still references it.' },
    ],
  },

  'mlo-deploy-endpoints': {
    title: 'Create an online endpoint with a deployment and a batch endpoint',
    steps: [
      ...OPEN('Models become useful behind an endpoint. Search for **Azure Machine Learning**.'),
      { sc: st('Endpoints', [tbl(['Name', 'Type', 'Auth', 'Traffic'], [], 'Real-time endpoints')], ['+ Create']), t: 'cmd:+ Create', say: 'Under **Endpoints**, create a **real-time endpoint**. The endpoint is the stable URL and the authentication. Models go in deployments.' },
      { sc: st('Endpoints'), t: 'btn:Next', say: 'Pick the model **churn-model:1**. Because it is an MLflow model, no scoring script or environment is needed. Name the endpoint and use **key** authentication.', pane: pane('Create endpoint · Managed online', [{ f: [txt('Endpoint name *', 'churn-ep', 'Unique in the Azure region'), sel('Compute type', 'Managed'), sel('Authentication type', 'Key-based'), sel('Model', 'churn-model:1')] }], ['Next', 'Back']) },
      { sc: st('Endpoints'), t: 'btn:Create', say: 'Name the deployment **blue**, choose the VM size and instance count, and turn on **data collection**. You\'ll want it for monitoring later. Send **100%** of traffic to blue.', pane: pane('Deployment · blue', [{ f: [txt('Deployment name *', 'blue'), sel('Virtual machine', 'Standard_DS3_v2'), txt('Instance count', '1'), sel('Inferencing data collection', 'Enabled'), txt('Traffic allocation', 'blue 100%')] }], ['Create', 'Back']) },
      { sc: ep('Test', [form([{ h: 'Test', f: [txt('Input', '{"input_data": {"columns": [...], "data": [[4, 79.5, 3, "month-to-month"]]}}'), ro('Response', '[1]  ·  served by blue')] }], 'Test')]), t: 'btn:Test', say: 'The **Test** tab sends one request through the endpoint. Real clients use the **scoring URI** and the key from **Consume**.' },
      { sc: st('Endpoints', [tbl(['Name', 'Type', 'Auth', 'Traffic'], [['churn-ep', 'Online · managed', 'Key', 'blue 100%']], 'Real-time endpoints'), note('Now the second path. For nightly scoring, switch to **Batch endpoints** and create **churn-batch**. Its deployment sets the compute cluster, mini-batch size and output action, and the endpoint\'s **default** deployment is the one that runs.', 'info')], ['+ Create']), t: 'row:churn-ep', say: 'Online endpoints answer one request in milliseconds. **Batch endpoints** score a whole folder on a cluster and write a predictions file. Pick the one that matches how the answer is used.' },
    ],
  },

  'mlo-deploy-troubleshoot': {
    title: 'Read deployment logs and test the endpoint',
    steps: [
      ...OPEN('A deployment failed. Search for **Azure Machine Learning**.'),
      { sc: st('Endpoints', [tbl(['Name', 'Type', 'Deployments', 'State'], [['churn-ep', 'Online · managed', 'blue (ok), green (Failed)', 'Succeeded']], 'Real-time endpoints')]), t: 'row:churn-ep', say: 'The endpoint is fine and **blue** still serves. The new **green** deployment shows **Failed**. Open the endpoint.' },
      { sc: ep('Deployment logs', [{ b: 'note', tone: 'bad', text: 'green · ResourceNotReady: User container has crashed or terminated.' }, code("Found user script at /var/azureml-app/score.py\nTraceback (most recent call last):\n  File \"/var/azureml-app/score.py\", line 3, in <module>\n    import xgboost\nModuleNotFoundError: No module named 'xgboost'", 'Container: inference-server · green')]), t: 'menu:Deployment logs', say: '**Deployment logs** show the containers. The error name says what failed, the log says why: the environment\'s conda file has no **xgboost**. The CLI equivalent is `get-logs`.' },
      { sc: ep('Details', [tbl(['Deployment', 'Model', 'Environment', 'State'], [['blue', 'churn-model:1', 'churn-env:2', 'Succeeded'], ['green', 'churn-model:2', 'churn-env:1', 'Failed']], 'Deployments'), note('The fix is a deployment that points to **churn-env:2**. You can also reproduce the problem on your own machine first with a **local endpoint**, which runs the same container image.', 'info')], ['Edit']), t: 'row:green', say: 'Compare the deployments. Green uses the **old environment**. Redeploy it with the fixed environment.' },
      { sc: ep('Test', [form([{ h: 'Test deployment', f: [sel('Deployment', 'green'), txt('Input', '{"input_data": {"columns": ["monthly_charges", "support_calls_30d", "contract_type"], "data": [[79.5, 3, "month-to-month"]]}}'), ro('Response', '424 · model returned 500: Missing columns: tenure_months')] }], 'Test')]), t: 'btn:Test', say: 'Test **green by name**, before it has traffic. This request leaves out a column. A **424** means it reached the model and the **model** rejected it, so fix the request, not the platform.' },
      { sc: ep('Consume', [form([{ h: 'Basic consumption info', f: [ro('REST endpoint', 'https://churn-ep.westeurope.inference.ml.azure.com/score'), ro('Authentication type', 'Key-based'), ro('Primary key', '••••••••••••  [show]')] }]), code('curl -X POST https://churn-ep.westeurope.inference.ml.azure.com/score \\\n  -H "Authorization: Bearer <key>" \\\n  -H "Content-Type: application/json" \\\n  --data @deploy-sample.json', 'Example client call')]), t: 'menu:Consume', say: 'Real clients send the key as a bearer token. A **401** means the key is missing or wrong, which is separate from model errors.' },
    ],
  },

  'mlo-deploy-rollout': {
    title: 'Mirror, canary and roll back with traffic settings',
    steps: [
      ...OPEN('Roll out version 2 safely. Search for **Azure Machine Learning**.'),
      { sc: st('Endpoints', [tbl(['Name', 'Type', 'Deployments', 'Traffic'], [['churn-ep', 'Online · managed', 'blue, green', 'blue 100%']], 'Real-time endpoints')]), t: 'row:churn-ep', say: 'Both deployments exist. **Blue** (model v1) serves everyone. **Green** (model v2) has no traffic. Open the endpoint.' },
      { sc: ep('Details', [tbl(['Deployment', 'Model', 'Live traffic', 'Mirrored traffic'], [['blue', 'churn-model:1', '100%', '0%'], ['green', 'churn-model:2', '0%', '0%']], 'Deployments')], ['Update traffic']), t: 'cmd:Update traffic', say: 'Start with **mirroring**: a copy of live requests goes to green, and customers only see blue\'s answers.' },
      { sc: ep('Details'), t: 'btn:Update', say: 'Mirror **10%** to green. The cap is **50%**, and a deployment can take live or mirrored traffic, not both.', pane: pane('Update traffic', [{ h: 'Live traffic', f: [txt('blue', '100'), txt('green', '0')] }, { h: 'Mirrored traffic', f: [txt('green (shadow)', '10')] }], ['Update', 'Cancel']) },
      { sc: ep('Metrics', [tbl(['Deployment', 'Requests/min', 'Latency p50', 'p99', '5xx'], [['blue', '1,180 (live)', '38 ms', '118 ms', '0'], ['green', '118 (mirrored)', '44 ms', '142 ms', '0']], 'Last hour (illustrative)'), note('Green handles the same requests with a similar profile and no errors, so it earns a canary.', 'ok')]), t: 'row:green', say: 'Read the metrics. Latency is similar and there are no errors, so green earns a **canary**.' },
      { sc: ep('Details'), t: 'btn:Update', say: 'Clear the mirror, then give green **10%** of live traffic. The live numbers must add up to **100**.', pane: pane('Update traffic', [{ h: 'Live traffic', f: [txt('blue', '90'), txt('green', '10')] }, { h: 'Mirrored traffic', f: [txt('green (shadow)', '0')] }], ['Update', 'Cancel']) },
      { sc: ep('Details', [note('If green misbehaves: set **blue 100, green 0**. Nothing is redeployed. When green is healthy: set **blue 0, green 100**, then delete blue.', 'warn'), tbl(['Deployment', 'Live traffic'], [['blue', '90%'], ['green', '10%']], 'Traffic now')]), t: 'row:green', say: 'Rollback and promotion are both **traffic edits**. That is why you keep the old deployment until the new one has proved itself.' },
    ],
  },

  'mlo-deploy-monitor': {
    title: 'Create a model monitor and read a drift signal',
    steps: [
      ...OPEN('Monitoring lives in the workspace. Search for **Azure Machine Learning**.'),
      { sc: st('Monitoring', [tbl(['Monitor', 'Target', 'Signals', 'Status'], [], 'Model monitors')], ['+ Add']), t: 'cmd:+ Add', say: 'Open **Monitoring** and add a monitor. It needs a deployment that **collects production data**.' },
      { sc: st('Monitoring'), t: 'btn:Create', say: 'Pick **churn-ep : blue**, keep the built-in signals and smart defaults, and enter who gets the alert email.', pane: pane('Create monitor', [{ h: 'Basic settings', f: [txt('Monitor name *', 'churn_model_monitoring'), sel('Model deployment', 'churn-ep : blue'), sel('Model task', 'Classification'), sel('Compute', 'Serverless Spark · standard_e4s_v3')] }, { h: 'Signals', f: [['Data drift', 'On', 'tg'], ['Prediction drift', 'On', 'tg'], ['Data quality', 'On', 'tg']] }, { h: 'Notifications', f: [txt('Email', 'mlops@contoso.com'), sel('Schedule', 'Daily at 03:15')] }], ['Create', 'Cancel']) },
      { sc: st('Monitoring', [tbl(['Monitor', 'Target', 'Signals', 'Status'], [['churn_model_monitoring', 'churn-ep : blue', 'Data drift, Prediction drift, Data quality', 'Threshold breached']], 'Model monitors')]), t: 'row:churn_model_monitoring', say: 'A day later the monitor shows **Threshold breached** and sends an alert email. Open it.' },
      { sc: st('Monitoring', [tbl(['Signal', 'Metric', 'Result', 'Threshold', 'Status'], [['Data drift', 'monthly_charges · Jensen-Shannon distance', '0.21', '0.10', 'Breached'], ['Data drift', 'support_calls_30d', '0.07', '0.10', 'OK'], ['Prediction drift', 'churn_probability', '0.06', '0.10', 'OK'], ['Data quality', 'tenure_months · null value rate', '0.08', '0.05', 'Breached']], 'Latest run (illustrative)')]), t: 'row:Data drift', say: 'Each signal has its own metric and threshold. **Monthly charges** drifted from the reference. **Tenure** has too many nulls, which points to a data feed problem, not a model problem.' },
      { sc: ep('Metrics', [{ b: 'chart', title: 'Request latency p99 (ms)', data: [121, 119, 118, 122, 120, 118, 119], unit: 'ms' }, note('Endpoint metrics tell you the **service** is healthy. They can\'t tell you the **model** is still right: that is what the monitor is for.', 'info')]), t: 'menu:Metrics', say: 'The endpoint\'s **Metrics** page is a different view: latency, requests, errors, CPU and memory. Watch both.' },
    ],
  },

  'mlo-deploy-retrain': {
    title: 'Schedule retraining and alert a person when drift appears',
    steps: [
      ...OPEN('Act on the monitor. Search for **Azure Machine Learning**.'),
      { sc: st('Pipelines', [tbl(['Pipeline job', 'Status', 'Compute'], [['churn-retrain', 'Completed', 'cpu-cluster']], 'Pipeline jobs')], ['Schedule']), t: 'cmd:Schedule', say: 'Take the **retraining pipeline** (prep, train, register-if-better) and put it on a **schedule**.' },
      { sc: st('Pipelines'), t: 'btn:Create', say: 'A **cron** trigger runs it every Sunday at 02:00 UTC. This is the safety net: it runs whether or not anything drifted.', pane: pane('Create schedule', [{ f: [txt('Schedule name *', 'churn_retrain_weekly'), sel('Trigger type', 'Cron'), txt('Cron expression', '0 2 * * 0'), sel('Time zone', 'UTC'), sel('Job', 'churn-retrain')] }], ['Create', 'Cancel']) },
      { sc: wiz('Create event subscription', ['Event Grid', 'Event subscriptions'], ['Basic', 'Filters', 'Additional features'], 1, [{ h: 'Event types', f: [sel('Filter to event types', 'Run status changed')] }, { h: 'Advanced filters', f: [txt('Key', 'data.RunTags.azureml_modelmonitor_threshold_breached'), sel('Operator', 'String contains'), txt('Value', 'has failed due to one or more features violating metric thresholds')] }]), t: 'tab:Additional features', say: 'The event-driven trigger is an Event Grid subscription on the workspace, filtered to **Run status changed** and to the model monitor\'s threshold-breached tag. The filter makes only real threshold breaches reach your handler. Pick **Run status changed**, not the old *dataset drift detected* event, which belongs to the retired data drift v1.' },
      { sc: wiz('Create event subscription', ['Event Grid', 'Event subscriptions'], ['Basic', 'Filters', 'Additional features'], 0, [{ h: 'Endpoint details', f: [sel('Endpoint type', 'Azure Function'), txt('Endpoint', 'func-start-retrain'), sel('Name', 'sub-churn-monitor')] }]), t: 'btn:Next', say: 'The handler can be an Azure Function, Logic App, Event Hubs or a workflow that calls GitHub Actions. Its job is to **decide**: start the pipeline, or only alert.' },
      { sc: st('Monitoring', [note('Rule used here: drift above its threshold in **2 runs in a row**, or accuracy under the floor, starts retraining. A **data quality** breach alerts the data owner instead.', 'info'), tbl(['Signal', 'Run 1', 'Run 2', 'Decision'], [['Data drift · monthly_charges', '0.21', '0.24', 'Retrain'], ['Data quality · tenure_months', '0.08', '0.08', 'Alert the data owner']], 'Trigger decisions (illustrative)')]), t: 'row:Data drift · monthly_charges', say: 'Good triggers ask for **persistence**, and keep a person in the loop for data problems. The new model is registered **only if it beats** the current one.' },
    ],
  },
};

