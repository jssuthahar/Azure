/**
 * AI-500 tools area: guided walkthroughs of the Foundry portal and the new
 * Azure portal for agent tools: function tools, MCP servers on Azure
 * Functions and API Management, Logic Apps MCP servers (preview), the A2A
 * connection, framework hosting, Hugging Face deployments and tracing of
 * middleware. Blade and field names follow Microsoft Learn (checked 9 Dec
 * 2026); screens are simplified. Education only; nothing here talks to Azure.
 */
import { find, list, resOf, form, note, code, tbl, sel, txt, ro, pane, RG, type Tour, type Step, type Screen, type Body, type Menu } from '../../tour-kit';

/* ---------------- Foundry portal (chrome: 'foundry') ---------------- */
const FMENU: Menu = ['Overview', ['Discover', ['Model catalog', 'Tools']], ['Build', ['Agents', 'Models + endpoints', 'Knowledge', 'Evaluations']], ['Operate', ['Monitoring', 'Tracing', 'Quota']], ['Settings', ['Connected resources', 'Users']]];
const fp = (active: string, body?: Body[], cmds?: string[]): Screen => ({ s: 'res', title: 'ops-agents', type: 'Foundry project · contoso-ai', i: 'foundry', menu: FMENU, active, body, cmds, crumbs: ['contoso-ai'] });
const F = (sc: Screen, t: string, say: string, extra: Partial<Step> = {}): Step => ({ sc, t, say, chrome: 'foundry', ...extra });

/* ---------------- Azure portal resources ---------------- */
const FN_MENU: Menu = ['Overview', 'Activity log', 'Access control (IAM)', ['Functions', ['Functions', 'App keys']], ['Settings', ['Environment variables', 'Authentication', 'Identity']], ['Monitoring', ['Application Insights', 'Logs']]];
const fn = resOf({ title: 'func-tools-prod', type: 'Function App', i: 'func', menu: FN_MENU, ess: [['Resource group', RG], ['Location', 'Central India'], ['Runtime stack', 'Python 3.12'], ['Hosting plan', 'Flex Consumption'], ['URL', 'https://func-tools-prod.azurewebsites.net']] });
const APIM_MENU: Menu = ['Overview', 'Activity log', 'Access control (IAM)', ['APIs', ['APIs', 'MCP Servers', 'Products', 'Subscriptions']], ['Monitoring', ['Application Insights', 'Logs']]];
const apim = resOf({ title: 'apim-contoso-tools', type: 'API Management service', i: 'agw', menu: APIM_MENU, ess: [['Resource group', RG], ['Tier', 'Standard v2'], ['Gateway URL', 'https://apim-contoso-tools.azure-api.net']] });
const LA_MENU: Menu = ['Overview', 'Activity log', 'Access control (IAM)', ['Workflows', ['Workflows', 'Connections']], ['Agents', ['MCP servers']], ['Settings', ['Authentication', 'Identity']], ['Monitoring', ['Application Insights', 'Logs']]];
const la = resOf({ title: 'logic-ops-standard', type: 'Logic app (Standard)', i: 'plan', menu: LA_MENU, ess: [['Resource group', RG], ['Location', 'Central India'], ['Plan', 'Workflow Service Plan WS1']] });
const MON_MENU: Menu = ['Overview', 'Activity log', ['Investigate', ['Transaction search', 'Application map']], ['Monitoring', ['Logs', 'Alerts']]];
const appi = resOf({ title: 'appi-agents', type: 'Application Insights', i: 'appi', menu: MON_MENU, ess: [['Resource group', RG], ['Location', 'Central India']] });

export const TOURS: Record<string, Tour> = {
  /* 1: function calling */
  'mas-tools-fn-calling': {
    title: 'Give an agent a function tool and choose how it is used',
    steps: [
      F(fp('Agents', [tbl(['Agent', 'Model', 'Tools', 'Version'], [['order-agent', 'gpt-4.1-mini', '2', '3'], ['returns-agent', 'gpt-4.1-mini', '1', '1']], 'Agents')], ['+ New agent']), 'row:order-agent', 'Open **Build, Agents** and select the agent. Everything you change here becomes a new **version** of the agent.'),
      F(fp('Agents', [form([{ h: 'Setup', f: [ro('Agent', 'order-agent'), ro('Model', 'gpt-4.1-mini')] }]), tbl(['Tool', 'Type', 'Status'], [['file_search', 'File search', 'On']], 'Tools', ['+ Add tool'])]), 'cmd:+ Add tool', 'The **Tools** list shows what the agent can reach. It has file search only. Add the function that reads live order data with **+ Add tool**.'),
      F(fp('Agents'), 'card:Function', 'Pick the kind of tool. A **function** is code **you** run: the model only asks for it. **MCP**, **A2A** and **OpenAPI** tools point at a service that runs the tool for you.', { pane: pane('Add tool', [], ['Cancel'], [{ b: 'cards', items: [{ t: 'Function', v: '🧩', s: 'You declare it, your app runs it' }, { t: 'MCP server', v: '🔌', s: 'A remote server publishes the tools' }, { t: 'Agent2Agent (A2A)', v: '🤝', s: 'Another agent does the work' }, { t: 'OpenAPI tool', v: '📜', s: 'Call a REST API from its spec' }] }]) }),
      F(fp('Agents'), 'btn:Add', 'Name it, describe **when** to call it, and give a **strict JSON schema**. A required `order_id` makes the model ask the customer instead of inventing one.', { pane: pane('Define function', [{ f: [txt('Name *', 'get_order_status', 'Letters, digits and underscores'), txt('Description *', 'Look up the delivery status of one Contoso order. Call it when the customer gives an order number.'), ['Strict schema', 'On', 'tg'], ro('Parameters', '{ order_id: string (required) }')] }], ['Add', 'Cancel']) }),
      F(fp('Agents', [note('Your code receives the request, runs the function and sends the result back. The platform never runs your function for you.'), code('# how the model may use the tools\ntool_choice="auto"        # the model decides (default)\ntool_choice="required"    # it must call some tool\ntool_choice={"type": "function", "name": "get_order_status"}   # this one\ntool_choice="none"        # never call a tool', 'Tool choice (Responses API)')]), 'menu:Tracing', 'Decide how much freedom the model has with **tool choice**. **auto** suits most agents, **required** or a **named function** forces a call, and **none** switches tools off for one turn.'),
      F(fp('Agents'), 'menu:Tracing', 'Test it. The agent asks for **get_order_status** with the order number, your code returns the status and the agent answers from it.', { pane: { title: 'Agent playground · order-agent', chat: [{ q: 'Where is ORD-1042?', a: 'Calling **get_order_status** with `order_id: "ORD-1042"` ... It shipped yesterday and arrives Friday.' }, { q: 'Thanks!', a: 'You\'re welcome. (No tool call was needed.)' }] } }),
    ],
  },

  /* 2: MCP servers on Functions and API Management */
  'mas-tools-mcp-host': {
    title: 'Host MCP tools on a Function App, then govern them in API Management',
    steps: [
      ...find('function app', 'Function App', 'func', 'In the Azure portal, search for **Function App**. The Azure Functions MCP extension turns functions into tools of a remote MCP server.'),
      { sc: list('Function App', 'func', ['Kind', 'Resource group', 'Location'], [['func-tools-prod', 'Function App', RG, 'Central India']]), t: 'row:func-tools-prod', say: 'Open the app that hosts your tools. A **Flex Consumption** or other Functions plan works.' },
      { sc: fn('Functions', [tbl(['Name', 'Trigger', 'Status'], [['get_order_status', 'MCP Tool trigger', 'Enabled'], ['create_return', 'MCP Tool trigger', 'Enabled']], 'Functions', ['+ Create', 'Refresh'])]), t: 'menu:App keys', say: 'Each function with an **MCP tool trigger** is one **tool**. The tool name, description and properties come from the trigger, and the model reads them to decide when to call it.' },
      { sc: fn('App keys', [tbl(['Name', 'Value', 'Type'], [['mcp_extension', '••••••••••••', 'System key']], 'System keys', ['+ New system key']), note('MCP endpoint (Streamable HTTP): `https://func-tools-prod.azurewebsites.net/runtime/webhooks/mcp`. Clients send the key in the `x-functions-key` header, or you protect the app with built-in authentication.')]), t: 'row:mcp_extension', say: 'In Azure the extension needs the **mcp_extension** system key. Clients send it in `x-functions-key`. Keys are a start; for production, add **identity-based authorization** on top.' },
      ...find('api management', 'API Management services', 'agw', 'Now put a gateway in front. Search for **API Management services**.'),
      { sc: apim('MCP Servers', [tbl(['Name', 'Server URL', 'Tools'], [], 'MCP Servers', ['+ Create MCP server', 'Refresh'])]), t: 'cmd:+ Create MCP server', say: 'Under **APIs**, open **MCP Servers** and select **+ Create MCP server**. API Management can expose a managed REST API as an MCP server, or front an **existing** MCP server.' },
      { sc: apim('MCP Servers'), t: 'btn:Create', say: 'Choose **Expose an API as an MCP server**, pick the API and tick only the **operations** that should become tools. Each operation becomes one tool, and you can change the list later.', pane: pane('Create MCP server', [{ h: 'Backend MCP server', f: [sel('API *', 'Orders API'), ro('API operations *', 'GET /orders/{id} · POST /returns')] }, { h: 'New MCP server', f: [txt('Display name *', 'Orders tools'), txt('Name *', 'orders-mcp'), txt('Description', 'Order status and returns for support agents'), sel('Products', 'Agent tools (key required)')] }], ['Create', 'Cancel']) },
      { sc: apim('MCP Servers', [tbl(['Name', 'Server URL', 'Tools'], [['orders-mcp', 'https://apim-contoso-tools.azure-api.net/orders-mcp/mcp', '2']], 'MCP Servers', ['+ Create MCP server'])]), t: 'row:orders-mcp', say: 'The list shows the **Server URL**. That is the address an MCP client such as a Foundry agent or Visual Studio Code connects to.' },
      { sc: apim('MCP Servers', [code('<inbound>\n    <validate-azure-ad-token tenant-id="contoso.onmicrosoft.com">\n        <client-application-ids>\n            <application-id>00000000-0000-0000-0000-000000000000</application-id>\n        </client-application-ids>\n    </validate-azure-ad-token>\n    <rate-limit-by-key calls="5" renewal-period="30" counter-key="@(context.Request.IpAddress)" />\n</inbound>', 'MCP server policies (simplified)'), note('Don\'t read `context.Response.Body` in an MCP policy. It buffers the response and breaks MCP streaming.', 'warn')]), t: 'menu:Products', say: 'In the server\'s **Policies**, authenticate callers and rate limit them. These policies cover every tool in the server, so one place governs the whole tool belt.' },
    ],
  },

  /* 3: Logic Apps MCP server and error handling */
  'mas-tools-mcp-logicapps': {
    title: 'Publish a Logic Apps workflow as a tool and return clean errors',
    steps: [
      ...find('logic apps', 'Logic apps', 'plan', 'Search for **Logic apps** and open a **Standard** logic app. Standard workflows can be published as MCP tools (preview).'),
      { sc: la('Workflows', [tbl(['Workflow', 'Trigger', 'Status'], [['check-warranty', 'When an HTTP request is received', 'Enabled'], ['send-claim-email', 'When an HTTP request is received', 'Enabled']], 'Workflows')]), t: 'menu:MCP servers', say: 'A workflow qualifies as a tool when it starts with **When an HTTP request is received** and ends with a **Response** action. Then open **Agents, MCP servers**.' },
      { sc: la('MCP servers', [note('Preview feature. Create an MCP server from existing workflows or from connector actions.'), tbl(['Name', 'Tools', 'Authentication'], [], 'Servers', ['+ Create'])]), t: 'cmd:+ Create', say: 'Start a new **MCP server**. One logic app can host several logical servers, each a group of related workflows.' },
      { sc: la('MCP servers'), t: 'btn:Create', say: 'Give it a name (letters and numbers only) and a **description** that tells an agent when to use it. Then choose the workflows that become tools.', pane: pane('Create an MCP server', [{ h: 'MCP server details', f: [txt('Name *', 'warrantytools'), txt('Description', 'Check warranty status and send a claim email')] }, { h: 'Workflows', f: [['check-warranty', 'On', 'tg'], ['send-claim-email', 'On', 'tg']] }], ['Create', 'Cancel']) },
      { sc: la('Authentication', [form([{ h: 'Authentication', f: [['Identity provider', 'Microsoft', 's'], txt('App registration', 'app-warranty-mcp'), sel('Client application requirement', 'Allow requests from specific client applications'), sel('Unauthenticated requests', 'HTTP 401 Unauthorized')] }], 'Save')]), t: 'btn:Save', say: 'Secure the server with **Microsoft Entra ID** through the logic app\'s **Authentication** page, or use an **API key**. An agent that can\'t authenticate gets a 401 and never reaches the workflow.' },
      { sc: la('Workflows', [tbl(['Action', 'Runs after', 'Result'], [['Call warranty API', 'Trigger', 'Succeeded'], ['Response 200', 'Call warranty API', 'Succeeded'], ['Response 502 (error message)', 'Call warranty API', 'Failed, TimedOut']], 'check-warranty · actions'), note('Use **Run after** on a second Response action so a failed call returns a short, safe error message to the agent instead of a raw failure.')]), t: 'row:Response 502 (error message)', say: 'Error handling lives in the workflow. A second **Response** action that **runs after** the call fails or times out returns a clear message, so the agent can retry or switch to a fallback.' },
    ],
  },

  /* 4: A2A connection */
  'mas-tools-a2a-connect': {
    title: 'Connect a Foundry agent to a partner agent over A2A',
    steps: [
      F(fp('Tools', [tbl(['Tool', 'Type', 'Source'], [['Azure AI Search', 'Knowledge', 'Catalog'], ['Orders MCP', 'MCP server', 'Custom']], 'Connected tools', ['Connect tool'])]), 'cmd:Connect tool', 'Open **Tools** in the Foundry (new) portal and select **Connect tool**. The project keeps every tool connection in one place.'),
      F(fp('Tools'), 'card:Agent2Agent (A2A)', 'Switch to the **Custom** tab and choose **Agent2Agent (A2A)**, then **Create**. A2A is the open protocol agents use to talk to other agents.', { pane: pane('Connect tool', [], ['Create', 'Cancel'], [{ b: 'cards', title: 'Custom', items: [{ t: 'Model Context Protocol (MCP)', v: '🔌', s: 'Tools and data' }, { t: 'Agent2Agent (A2A)', v: '🤝', s: 'Another agent' }, { t: 'OpenAPI', v: '📜', s: 'A REST API' }] }]) }),
      F(fp('Tools'), 'btn:Create', 'Enter a **Name** and the partner\'s **A2A Agent Endpoint**, then choose how the call authenticates. Foundry reads the partner\'s **agent card** from `/.well-known/agent-card.json`.', { pane: pane('Agent2Agent (A2A)', [{ f: [txt('Name *', 'partner-shipping'), txt('A2A Agent Endpoint *', 'https://agents.fabrikam-logistics.example/a2a'), sel('Authentication', 'Key-based'), txt('Credential name', 'x-api-key'), txt('Secret value', '••••••••')] }], ['Create', 'Cancel']) }),
      F(fp('Tools', [note('Before you connect, read the partner\'s agent card. Its descriptions and skills can reach the model\'s context and shape how your agent delegates.', 'warn'), code('{\n  "name": "Fabrikam shipping agent",\n  "url": "https://agents.fabrikam-logistics.example/a2a",\n  "skills": [{ "id": "quote", "name": "Get a delivery quote" }],\n  "securitySchemes": { "apiKey": { "type": "apiKey", "in": "header", "name": "x-api-key" } }\n}', 'Agent card (simplified)')]), 'menu:Agents', 'The **agent card** says who the agent is, what skills it offers and how to authenticate. It is how one agent discovers another without a hard-coded contract.'),
      F(fp('Agents', [form([{ h: 'Tools', f: [ro('Connected tool', 'partner-shipping (A2A)'), ro('Connected tool', 'Orders MCP (MCP server)')] }], 'Save')]), 'btn:Save', 'Add the A2A connection to your agent as a tool. Use the generally available **a2a** tool type for new work; the older **a2a_preview** type is still preview.'),
      F(fp('Agents'), 'menu:Tracing', 'Ask for a delivery quote. Your agent delegates to the partner agent, receives its answer and replies to the user, and the call shows up in the trace.', { pane: { title: 'Agent playground · order-agent', chat: [{ q: 'How much to ship 3 kettles to Pune by Friday?', a: 'I asked the partner shipping agent over **A2A**: Express delivery to Pune by Friday is available for the quoted rate.' }] } }),
    ],
  },

  /* 5: frameworks hosted on Foundry */
  'mas-tools-frameworks-host': {
    title: 'See agents from different frameworks side by side in Foundry',
    steps: [
      F(fp('Agents', [tbl(['Agent', 'Kind', 'Built with', 'Version'], [['order-agent', 'Prompt agent', 'Foundry portal', '3'], ['refund-workflow', 'Hosted agent', 'Microsoft Agent Framework', '2'], ['claims-graph', 'Hosted agent', 'LangGraph', '1']], 'Agents', ['+ New agent'])]), 'row:claims-graph', 'The **Agents** list holds agents whatever tool built them. A prompt agent is defined in Foundry. A **hosted agent** is your own code, built with Agent Framework or LangGraph, running on the platform.'),
      F(fp('Agents', [form([{ h: 'claims-graph', f: [ro('Framework', 'LangGraph (langchain-azure-ai)'), ro('Model deployment', 'gpt-4.1-mini'), ro('Entry point', 'claims_graph.py'), ro('Identity', 'Managed identity (system assigned)')] }]), note('Install `langchain-azure-ai[hosting]` to host a LangGraph agent on Foundry Agent Service.')]), 'menu:Tracing', 'Hosting gives the graph a managed identity, versioning and the same tracing as every other agent. **LangGraph** and **Agent Framework** are two ways to write the control flow.'),
      F(fp('Tracing', [tbl(['Trace', 'Agent', 'Duration', 'Tokens'], [['tr-8841', 'claims-graph', '4.2 s', '3,120'], ['tr-8840', 'refund-workflow', '2.7 s', '1,940']], 'Traces')]), 'row:tr-8841', 'Open **Tracing**. Both frameworks emit OpenTelemetry spans, so you compare them on one screen.'),
      F(fp('Tracing', [{ b: 'tree', nodes: [{ n: 'invoke_agent claims-graph', d: 0, i: 'agent', tag: '4.2 s' }, { n: 'node: classify', d: 1, i: 'model', tag: '0.6 s' }, { n: 'node: lookup_policy (tool)', d: 1, i: 'func', tag: '0.9 s' }, { n: 'node: draft_reply', d: 1, i: 'model', tag: '1.1 s' }, { n: 'node: review (loop 2 of 3)', d: 1, i: 'model', tag: '1.4 s' }] }]), 'row:node: review (loop 2 of 3)', 'Each graph **node** is a span. The review node ran twice. A **recursion limit** or a maximum number of iterations is what stops a loop like this from running forever.'),
    ],
  },

  /* 6: Hugging Face on managed compute */
  'mas-tools-hf-deploy': {
    title: 'Deploy a Hugging Face model as a specialist tool',
    steps: [
      F(fp('Model catalog', [form([{ h: 'Filters', f: [sel('Collection', 'Hugging Face'), sel('Inference task', 'Text classification'), sel('Deployment options', 'Managed compute')] }]), tbl(['Model', 'Task', 'Deployment', 'License'], [['cardiffnlp/twitter-roberta-base-sentiment-latest', 'Text classification', 'Managed compute', 'Check the model card'], ['distilbert/distilbert-base-uncased-finetuned-sst-2-english', 'Text classification', 'Managed compute', 'Check the model card']], 'Models')]), 'row:cardiffnlp/twitter-roberta-base-sentiment-latest', 'In the **Model catalog**, filter the **Hugging Face** collection by task. Pick a small model that does one job, here sentiment labels.'),
      F(fp('Model catalog', [{ b: 'cards', title: 'cardiffnlp/twitter-roberta-base-sentiment-latest', items: [{ t: 'Task', v: 'Text classification' }, { t: 'Runs on', v: 'Managed compute', s: 'A VM you choose' }, { t: 'Library', v: 'transformers' }, { t: 'Before use', v: 'Read the card', s: 'License, data, limits' }] }], ['Deploy', 'Compare']), 'cmd:Deploy', 'Read the **model card** first: license, training data and known limits. Then select **Deploy**.'),
      F(fp('Model catalog'), 'btn:Deploy', 'A Hugging Face model runs on **managed compute**, so you choose the **virtual machine** and the **instance count**. You pay for those VMs while the deployment exists.', { pane: pane('Deploy model', [{ f: [txt('Deployment name *', 'sentiment-roberta', 'Your code calls this name'), sel('Virtual machine *', 'Standard_NC4as_T4_v3'), txt('Instance count *', '1'), sel('Endpoint authentication', 'Microsoft Entra ID')] }], ['Deploy', 'Cancel']) }),
      F(fp('Models + endpoints', [tbl(['Deployment', 'Model', 'Type', 'State'], [['sentiment-roberta', 'twitter-roberta-base-sentiment-latest', 'Managed compute', 'Succeeded'], ['gpt-4.1-mini', 'gpt-4.1-mini', 'Global Standard', 'Succeeded']], 'Deployments')]), 'row:sentiment-roberta', 'The deployment appears next to your language model deployments. A planner agent can call it as a **tool** for 50,000 labels, and keep the large model for the hard replies.'),
      F(fp('Models + endpoints', [code('# local alternative: run the same model in your own code\nfrom transformers import pipeline\nclf = pipeline("text-classification", model="cardiffnlp/twitter-roberta-base-sentiment-latest")\nclf("The kettle arrived broken")   # -> [{"label": "negative", "score": 0.97}]', 'transformers pipeline'), note('Pin a model **revision** and don\'t switch on `trust_remote_code` for a model you haven\'t reviewed.', 'warn')]), 'menu:Tracing', 'You can also load a model with the **transformers** library inside your own tool. Pin the revision and review any code a model repository asks to run.'),
    ],
  },

  /* 7: middleware and traces */
  'mas-tools-middleware-trace': {
    title: 'Read what logging, authorization and exception middleware recorded',
    steps: [
      ...find('application insights', 'Application Insights', 'appi', 'Agent middleware writes its logs and spans to **Application Insights**. Search for it in the Azure portal.'),
      { sc: list('Application Insights', 'appi', ['Kind', 'Resource group', 'Location'], [['appi-agents', 'Application Insights', RG, 'Central India']]), t: 'row:appi-agents', say: 'Open the resource your agents send telemetry to.' },
      { sc: appi('Transaction search', [tbl(['Time', 'Name', 'Result', 'Duration'], [['10:02:11', 'mw.logging request', 'ok', '1.9 s'], ['10:02:40', 'mw.authz refund_tool', 'denied', '12 ms'], ['10:03:05', 'mw.errors get_order_status', 'handled', '3.1 s']], 'Events', ['Refresh'])]), t: 'row:10:02:40', say: 'In **Transaction search** each middleware leaves its own event. The authorization event says **denied** after 12 ms, so the tool never ran.' },
      { sc: appi('Logs', [code('traces\n| where message startswith "mw."\n| extend step = tostring(customDimensions.middleware)\n| summarize calls = count(), denied = countif(customDimensions.outcome == "denied") by step\n| order by calls desc', 'Logs (KQL)'), tbl(['step', 'calls', 'denied'], [['logging', '412', '0'], ['authz', '412', '9'], ['errors', '412', '0']], 'Results')]), t: 'row:authz', say: 'Because every middleware logs the same fields, one **KQL** query counts calls and denials by step. A rising denied count is a signal to look at.' },
      { sc: appi('Alerts', [tbl(['Alert rule', 'Condition', 'Severity'], [['agent-errors-high', 'handled tool errors > 20 in 15 min', 'Sev 2'], ['authz-denials-spike', 'denied > 25 in 15 min', 'Sev 3']], 'Alert rules', ['+ Create'])]), t: 'cmd:+ Create', say: 'Alert on what the middleware reports: handled tool errors and spikes in denials. Never log secrets or whole prompts there; log **who**, **which tool** and **the outcome**.' },
    ],
  },
};
