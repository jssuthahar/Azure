/**
 * AI-500 tools area: problem cards, exam-format items, games, comparisons and
 * service cards. Every item is ORIGINAL, written from the official skills
 * outline; none are real or recalled exam questions. Prices ($) are
 * illustrative and shown in the learner's currency. Facts checked on
 * Microsoft Learn, 9 Dec 2026.
 */
import type { ProblemSolution } from '../../../az-900/problem-solution';
import type { FormatItem } from '../../../az-900/exam-items';
import type { SortSet, Riddle } from '../../../az-900/games';
import type { Comparison } from '../../../az-900/compare';
import type { Service } from '../../../az-900/services';

const ps = (problem: string, solution: string, tool: string, pairs: [string, string, string][]): ProblemSolution => ({ problem, solution, tool, pairs: pairs.map(([icon, pain, fix]) => ({ icon, pain, fix })) });

export const PROBLEMS: Record<string, ProblemSolution> = {
  'function-calling-and-dynamic-tool-use': ps('The agent has 40 tools in every prompt, picks the wrong one, and once asked for a tool name nobody wrote.', 'Declare each tool with a strict schema, search a catalog for the few that fit, and run only what is on an allow-list.', 'Function calling with tool choice', [['🧩', 'Made-up arguments', 'A strict JSON schema with required parameters'], ['🔎', 'Forty definitions in every prompt', 'Dynamic tool use: search first, load a few'], ['🧱', 'A tool nobody declared', 'An allow-list in your dispatcher']]),
  'build-mcp-servers-and-clients': ps('Every team wrapped the same order API as a private tool for its own agent, and nobody controlled access.', 'Publish the tools once as an MCP server and let any MCP client discover them behind one gateway.', 'MCP servers on Functions, Logic Apps and API Management', [['⚡', 'Custom code as a tool', 'An Azure Functions MCP tool trigger'], ['🔗', 'A business workflow as a tool', 'A Logic Apps Standard MCP server (preview)'], ['🛡️', 'An existing REST API as a tool', 'API Management exposes it as an MCP server']]),
  'tool-errors-fallbacks-and-validation': ps('A warranty API timed out, the agent retried forever, and later it repeated a warranty date from 1970.', 'Wrap tools with timeouts, bounded retries and a breaker, add an honest fallback and validate results.', 'Tool resilience and validation', [['🔁', 'Temporary 503 errors', 'Bounded retries with backoff'], ['🔌', 'A service that stays down', 'A circuit breaker and a labelled fallback'], ['🧪', 'A 200 OK that holds nonsense', 'Schema and sanity validation']]),
  'agent2agent-and-mcp-integration': ps('A partner already runs its own shipping agent, and rebuilding its logic as tools would take months.', 'Call the partner agent over A2A, authenticate both sides and use MCP for plain tools.', 'A2A and MCP', [['📇', 'Finding the partner agent', 'Read its agent card'], ['🤝', 'Delegating a multi-step job', 'Send a task over A2A'], ['🔐', 'Anyone could call the agent', 'Authenticate the caller with its own identity']]),
  'agent-framework-langchain-and-langgraph': ps('One team built with LangGraph, another with Agent Framework, and operations can\'t compare their runs.', 'Keep each team\'s framework, host both on Foundry and trace them the same way.', 'Agent Framework, LangGraph and Foundry hosting', [['🧭', 'Fixed pipelines and patterns', 'Agent Framework workflows and builders'], ['🕸️', 'Draft, review, revise loops', 'A LangGraph graph with a cap on loops'], ['📈', 'Two ways to observe runs', 'OpenTelemetry tracing in Foundry']]),
  'hugging-face-transformers-for-agents': ps('Every review goes to the biggest model, and a labelling job costs more than the whole support team.', 'Give the planner agent a small Hugging Face specialist for the narrow job.', 'Hugging Face Transformers', [['🤗', 'Simple labelling at volume', 'A transformers text-classification pipeline'], ['📌', 'Weights change under you', 'Pin the model revision'], ['🛑', 'Unknown code in a model repo', 'Keep trust_remote_code off until reviewed']]),
  'agent-middleware-logging-auth-and-errors': ps('Logging, role checks and error handling were copied into every tool, and each copy behaved differently.', 'Put them in middleware around every agent run and tool call.', 'Agent Framework middleware', [['📝', 'Inconsistent logs', 'Logging middleware with masking'], ['⛔', 'Role checks in each tool', 'Authorization middleware that ends the chain'], ['💥', 'Stack traces shown to users', 'Exception middleware returning safe text']]),
};

export const ITEMS: FormatItem[] = [
  { kind: 'yesno', id: 'mas-xt-yn-function-calling', domain: 2, objective: '2.3.1', statements: [
    { text: 'When a model requests a function tool, the platform runs the function on your behalf.', answer: false },
    { text: 'A named tool choice forces the model to request that specific function.', answer: true },
    { text: 'A dispatcher should run any tool name the model returns, as long as the arguments are valid JSON.', answer: false },
  ], explanation: 'The model only **requests** a call. Your code runs the function and returns the result. A **named tool choice** forces that request, but the dispatcher must still run only tools that are on its allow-list.' },
  { kind: 'dropdown', id: 'mas-xt-dd-mcp-hosts', domain: 2, objective: '2.3.2', question: 'Complete each statement about hosting MCP servers on Azure.', parts: [
    'To expose a custom Python function as an MCP tool in a Function App, use the ',
    { options: ['MCP tool trigger', 'Timer trigger', 'Blob trigger', 'Event Grid trigger'], answer: 0 },
    '. To expose operations of an existing REST API as MCP tools without changing the API, use ',
    { options: ['API Management', 'Azure Front Door', 'Azure Load Balancer', 'Azure Bastion'], answer: 0 },
    '.',
  ], explanation: 'Azure Functions publishes functions with the **MCP tool trigger** as tools. **API Management** can expose a managed REST API as an **MCP server**, and the policies you set apply to every tool in it.' },
  { kind: 'match', id: 'mas-xt-match-tool-failures', domain: 2, objective: '2.3.3', question: 'Match each tool problem to the control that addresses it.', itemsLabel: 'Controls', items: ['Bounded retries with backoff', 'Circuit breaker', 'Result validation', 'Fallback to cached data'], targets: [
    { text: 'A service returns HTTP 503 for a few seconds during a restart', answer: 0 },
    { text: 'A service has failed ten calls in a row and further calls only add delay', answer: 1 },
    { text: 'A call returns HTTP 200 with a warranty end date before the purchase date', answer: 2 },
    { text: 'A dependency is down and a slightly stale answer is acceptable if it is labelled', answer: 3 },
  ], explanation: '**Retries** handle brief transient errors. A **circuit breaker** stops calling a service that keeps failing. **Validation** catches a successful call that returns wrong data. A **fallback** supplies a labelled stand-in when the tool is unavailable.' },
  { kind: 'yesno', id: 'mas-xt-yn-a2a', domain: 2, objective: '2.4.5', statements: [
    { text: 'An A2A agent card describes the agent\'s skills and how callers authenticate.', answer: true },
    { text: 'A fixed lookup that takes one input and returns one value is a better fit for A2A than for MCP.', answer: false },
    { text: 'Descriptions in a partner\'s agent card can reach your model\'s context and should be reviewed before you connect.', answer: true },
  ], explanation: 'The **agent card** (published at /.well-known/agent-card.json) lists skills and security schemes, and its text can influence your agent, so review it. A **fixed lookup** is a tool, which MCP fits better. A2A suits delegating work to another agent that reasons.' },
  { kind: 'order', id: 'mas-xt-order-a2a-connect', domain: 2, objective: '2.4.5', question: 'You must let a Foundry agent call a partner\'s A2A agent. Which four actions should you perform in sequence?', actions: ['Review the partner\'s agent card and the authentication it requires', 'Create an Agent2Agent connection in the Foundry project with the partner endpoint and credential', 'Add the A2A tool to the agent', 'Test a delegated request and read the trace', 'Grant the partner agent the Owner role on your subscription'], answer: [0, 1, 2, 3], explanation: 'Review the **card**, create the **connection**, add the **tool**, then **test and trace**. Giving a partner Owner on your subscription is never part of this and breaks least privilege.' },
  { kind: 'dropdown', id: 'mas-xt-dd-frameworks', domain: 2, objective: '2.4.6', question: 'Complete each statement about orchestration frameworks.', parts: [
    'A flow with conditional edges and a cycle of draft, review and revise maps naturally to a ',
    { options: ['LangGraph graph', 'Blob lifecycle rule', 'Virtual network peering', 'Azure Policy initiative'], answer: 0 },
    '. To prevent a loop that never ends, you should ',
    { options: ['add your own iteration cap to the state', 'raise the recursion limit as high as possible', 'remove the reviewer', 'disable tracing'], answer: 0 },
    '.',
  ], explanation: 'LangGraph models flows as **graphs** with state, conditional edges and cycles. The recursion limit is a safety net; a **cap you own** lets you choose what happens when it is reached.' },
  { kind: 'yesno', id: 'mas-xt-yn-hugging-face', domain: 2, objective: '2.4.7', statements: [
    { text: 'A small text-classification model from Hugging Face can be a suitable tool for labelling large volumes of reviews.', answer: true },
    { text: 'Setting trust_remote_code to True is safe for any model repository because the Hub reviews all code.', answer: false },
    { text: 'Pinning a model revision helps ensure the weights don\'t change unexpectedly.', answer: true },
  ], explanation: 'A **specialist model** suits a narrow, high-volume task. **trust_remote_code** runs code from the repository, so review it first. **Pinning a revision** makes deployments repeatable.' },
  { kind: 'match', id: 'mas-xt-match-middleware', domain: 2, objective: '2.4.8', question: 'Match each requirement to the middleware that implements it.', itemsLabel: 'Middleware', items: ['Logging middleware', 'Authorization middleware', 'Exception middleware'], targets: [
    { text: 'Record who invoked which tool and the outcome, with card numbers masked', answer: 0 },
    { text: 'Stop a call to issue_refund when the caller lacks the refunds role', answer: 1 },
    { text: 'Return a safe message instead of a stack trace when a tool times out', answer: 2 },
  ], explanation: '**Logging** records the call with secrets masked. **Authorization** ends the chain before the tool runs. **Exception handling** catches failures on the way back and returns safe text.' },
];

export const SORT: SortSet[] = [
  {
    id: 'mas-tools-which-control', title: 'Which control fixes this tool problem?', icon: '🛟', intro: 'Pick the control for each tool failure.', topic: 'tool-errors-fallbacks-and-validation',
    buckets: ['Retry with backoff', 'Circuit breaker', 'Fallback', 'Result validation'],
    items: [
      { text: 'A call fails with 429 Too Many Requests for two seconds', bucket: 0, why: 'A short, transient error is worth a few spaced retries.' },
      { text: 'A network timeout happens once in a hundred calls', bucket: 0, why: 'Occasional timeouts are the classic retry case.' },
      { text: 'A backend has failed every call for a minute and requests pile up', bucket: 1, why: 'The breaker stops calls so the service can recover and users don\'t wait.' },
      { text: 'Skip calling a service that is known to be down for 30 seconds', bucket: 1, why: 'That is an open circuit.' },
      { text: 'Serve the last known price, marked as cached, when the price API is down', bucket: 2, why: 'A labelled stand-in keeps the agent useful.' },
      { text: 'Hand the case to a person when the tool can\'t answer', bucket: 2, why: 'Escalation is a fallback too.' },
      { text: 'A tool returns HTTP 200 with a negative quantity', bucket: 3, why: 'Sanity checks catch data that is well-formed but wrong.' },
      { text: 'A tool response is missing a required field', bucket: 3, why: 'Schema validation catches the wrong shape.' },
    ],
  },
  {
    id: 'mas-tools-which-integration', title: 'Function, MCP, A2A or middleware?', icon: '🔌', intro: 'Pick the mechanism that fits each requirement.', topic: 'agent2agent-and-mcp-integration',
    buckets: ['Function tool', 'MCP server', 'A2A', 'Middleware'],
    items: [
      { text: 'One private function that only this agent will ever call', bucket: 0, why: 'A function tool in your own code is the simplest fit.' },
      { text: 'Your code must decide what runs when the model requests a tool', bucket: 0, why: 'With function calling your code runs the function.' },
      { text: 'Five different agents and IDEs should reuse the same order tools', bucket: 1, why: 'MCP is a standard way to publish tools to many clients.' },
      { text: 'Expose operations of an existing REST API as tools behind a gateway', bucket: 1, why: 'API Management can publish them as an MCP server.' },
      { text: 'Delegate a multi-step quote to a partner company\'s own agent', bucket: 2, why: 'A2A connects agents that reason on their own.' },
      { text: 'Discover a remote agent\'s skills from /.well-known/agent-card.json', bucket: 2, why: 'The agent card is part of A2A.' },
      { text: 'Check the caller\'s role before any tool in the solution runs', bucket: 3, why: 'Cross-cutting checks belong in middleware.' },
      { text: 'Mask secrets in every log line for every agent', bucket: 3, why: 'One logging layer beats a copy in each tool.' },
    ],
  },
];

export const RIDDLES: Riddle[] = [
  { answer: 'Circuit breaker', topic: 'tool-errors-fallbacks-and-validation', clues: ['I stop calls to a service that keeps failing.', 'After a pause I let one test call through.', 'My name comes from a box in your electrical panel.'] },
  { answer: 'Agent card', topic: 'agent2agent-and-mcp-integration', clues: ['I am a JSON file at a well-known path.', 'I list an agent\'s skills and how to authenticate.', 'Read me before you let my agent into your context.'] },
  { answer: 'MCP tool trigger', topic: 'build-mcp-servers-and-clients', clues: ['I turn an Azure Function into a tool.', 'Clients reach me at /runtime/webhooks/mcp.', 'My name, description and properties tell the model when to call me.'] },
  { answer: 'MiddlewareTermination', topic: 'agent-middleware-logging-auth-and-errors', clues: ['I am raised inside a middleware layer.', 'The rest of the chain never runs after me.', 'Authorization uses me to keep a tool from running.'] },
  { answer: 'Recursion limit', topic: 'agent-framework-langchain-and-langgraph', clues: ['I stop a graph that never reaches an end.', 'I am a safety net, not a design.', 'An iteration counter in your own state does my job better.'] },
];

export const COMPARE: Comparison[] = [
  {
    slug: 'function-calling-vs-mcp-vs-a2a',
    title: 'Function Calling vs MCP vs A2A for Agent Integrations',
    seoTitle: 'Function Calling vs MCP vs A2A Compared | AI-500',
    description: 'Function tools, MCP servers and A2A agents compared: who runs the work, how it is discovered, how it is secured and when each is the right integration.',
    answer: 'Use a **function tool** when your own code runs the work for one agent. Use an **MCP server** when many agents or clients should discover and reuse the same tools. Use **A2A** when the work belongs to **another agent** that reasons and may take several steps.',
    cols: ['Function tool', 'MCP server', 'A2A agent'],
    rows: [
      ['Who runs the work', 'Your app, after the model asks', 'The MCP server', 'The remote agent'],
      ['Discovery', 'You declare the schema in code', 'tools/list from the server', 'Agent card at /.well-known/agent-card.json'],
      ['Shape of the work', 'One call, you control it', 'One call, fixed input and output', 'A task with states, may take many steps'],
      ['Reuse', 'One app', 'Many agents and clients', 'Any A2A-capable agent'],
      ['Securing it', 'Your own code and allow-list', 'Keys, tokens, gateway policies', 'The caller\'s identity and the agent\'s auth scheme'],
    ],
    pick: [['Function tool', 'one agent needs a private capability your code can run'], ['MCP server', 'several agents should share one governed set of tools'], ['A2A', 'a partner or another team already runs the agent']],
    examTip: '“The agent must delegate a multi-step job to a partner\'s agent” = **A2A**. “Publish tools once for many clients” = **MCP**. “The app runs the code when the model asks” = **function calling**.',
    sim: { mode: 'mastools', start: 3, tour: 'mas-tools-a2a-connect', intro: 'Read the agent card and send a task.' },
    lessons: ['function-calling-and-dynamic-tool-use', 'build-mcp-servers-and-clients', 'agent2agent-and-mcp-integration'],
    faq: [['Can an A2A agent also call MCP tools?', 'Yes. An agent can use MCP tools internally and still be reachable to other agents over A2A.'], ['Is MCP only for tools?', 'MCP servers can publish tools, resources and prompts. API Management currently exposes tools from managed REST APIs.']],
  },
  {
    slug: 'mcp-hosts-functions-logic-apps-api-management',
    title: 'Hosting MCP Servers: Azure Functions vs Logic Apps vs API Management',
    seoTitle: 'MCP Server Hosting on Azure Compared | AI-500',
    description: 'Compare Azure Functions, Logic Apps Standard and API Management as MCP hosts: what becomes a tool, how you secure it and when to pick each.',
    answer: 'Pick **Azure Functions** to write custom code as tools, **Logic Apps (Standard)** to publish existing workflows and connectors as tools (preview), and **API Management** to expose and govern an **existing REST API** or MCP server with gateway policies.',
    cols: ['Azure Functions', 'Logic Apps (Standard)', 'API Management'],
    rows: [
      ['What becomes a tool', 'A function with the MCP tool trigger', 'A workflow with a Request trigger and a Response action', 'An operation of a managed REST API'],
      ['You write', 'Code', 'A workflow or connector actions', 'Mostly configuration and policies'],
      ['Securing it', 'mcp_extension key or built-in authentication', 'Microsoft Entra ID (OAuth) or an API key', 'Subscription keys, token validation and rate limits'],
      ['Status', 'Extension supports tool, resource and prompt triggers', 'Preview', 'MCP tools from managed REST APIs'],
      ['Best when', 'The logic is new and custom', 'The logic is an integration you already automate', 'A governed API already exists'],
    ],
    pick: [['Azure Functions', 'you are writing new tool logic in code'], ['Logic Apps', 'a workflow with connectors already does the job'], ['API Management', 'you need one gateway with auth, limits and monitoring']],
    examTip: '“Reuse an existing REST API as agent tools with throttling and token validation” = **API Management**. “Custom Python tool code” = **Functions**. “Existing Office 365 or SaaS connector actions as tools” = **Logic Apps**.',
    sim: { mode: 'mastools', start: 1, tour: 'mas-tools-mcp-host', intro: 'Call a tool through Functions and through the gateway.' },
    lessons: ['build-mcp-servers-and-clients'],
    faq: [['Can I combine them?', 'Yes. A common design puts Functions or Logic Apps behind API Management so one gateway governs every tool.'], ['Is the Logic Apps MCP feature generally available?', 'It is a preview feature as of 9 December 2026, so check the status before you plan a production dependency.']],
  },
  {
    slug: 'agent-framework-vs-langgraph',
    title: 'Microsoft Agent Framework vs LangGraph',
    seoTitle: 'Microsoft Agent Framework vs LangGraph | AI-500',
    description: 'Agent Framework workflows and orchestrations compared with LangGraph graphs: control flow style, loops, hosting on Foundry and when to choose each.',
    answer: '**Agent Framework** gives you agents, workflows and ready-made orchestration builders (sequential, concurrent, handoff, group chat, Magentic). **LangGraph** gives you a state graph with conditional edges and cycles. Both can be hosted and traced on Foundry, so choose by the **shape of the flow** and the **skills of the team**.',
    cols: ['Microsoft Agent Framework', 'LangGraph (with LangChain)'],
    rows: [
      ['Core idea', 'Agents and workflows, with orchestration builders', 'A graph of nodes over shared state'],
      ['Languages', 'Python and .NET', 'Python (and JavaScript)'],
      ['Loops', 'Group chat and workflows with edges', 'Conditional edges and cycles'],
      ['Extension points', 'Agent, function and chat middleware', 'Nodes, edges, checkpointers'],
      ['On Foundry', 'Foundry chat client, hosting', 'langchain-azure-ai, hosting extra'],
    ],
    pick: [['Agent Framework', 'you want ready patterns, .NET support or Microsoft-first tooling'], ['LangGraph', 'the flow is a graph with cycles and your team already uses LangChain']],
    examTip: 'The exam tests the **idea**, not the syntax: “a draft, review, revise cycle with state” points to a **graph**; “a fixed pipeline of agents” points to **sequential orchestration**. Whatever the framework, **cap the loops**.',
    sim: { mode: 'mastools', start: 4, tour: 'mas-tools-frameworks-host', intro: 'Run both and let a loop run away.' },
    lessons: ['agent-framework-langchain-and-langgraph'],
    faq: [['Must I pick only one?', 'No. Solutions can mix frameworks, and Foundry hosting plus OpenTelemetry gives one view of both.'], ['Does Foundry require Agent Framework?', 'No. Foundry Agent Service hosts agents built with several frameworks.']],
  },
];

export const SERVICES: Service[] = [
  { slug: 'azure-functions-mcp-extension', name: 'Azure Functions MCP extension', cat: 'AI tools', icon: '⚡', model: 'Serverless MCP host', what: 'Turns functions into tools of a remote MCP server with the MCP tool trigger (and resource and prompt triggers). Serves Streamable HTTP at /runtime/webhooks/mcp and uses the mcp_extension system key unless you add identity-based authorization.', use: ['Custom tool code in Python, C#, Java, JavaScript or TypeScript', 'Tools that need triggers and bindings to storage or queues', 'Remote MCP servers that scale with demand'], avoid: ['Exposing an existing REST API unchanged (API Management does that with less code)', 'PowerShell apps, which the extension doesn\'t support'], feel: 2, price: 'No extra fee for the extension; you pay for the Functions plan and the storage it uses (illustrative)', sim: { mode: 'mastools', start: 1, tour: 'mas-tools-mcp-host', intro: 'List and call the Functions tools.' }, similar: ['azure-api-management-mcp-servers', 'logic-apps-mcp-servers'], aws: 'AWS Lambda behind a gateway', lesson: 'build-mcp-servers-and-clients', compare: 'mcp-hosts-functions-logic-apps-api-management' },
  { slug: 'azure-api-management-mcp-servers', name: 'API Management MCP servers', cat: 'Integration', icon: '🛡️', model: 'Gateway', what: 'Expose operations of a managed REST API as MCP tools, or front an existing MCP server, and govern them with the same policies as any API: key or token validation, rate limits and monitoring.', use: ['Reusing a governed REST API as agent tools', 'One gateway for authentication and throttling of every tool', 'Fronting MCP servers hosted elsewhere'], avoid: ['Brand-new custom logic that has no API yet (write it in Functions)', 'Needing MCP resources or prompts from a managed REST API (tools only today)'], feel: 3, price: 'Billed by API Management tier and units; MCP servers are available in several tiers, so check the tier you plan to use (illustrative only)', sim: { mode: 'mastools', start: 1, tour: 'mas-tools-mcp-host', intro: 'Call a tool through the gateway, then drop the key.' }, similar: ['azure-functions-mcp-extension', 'logic-apps-mcp-servers'], aws: 'Amazon API Gateway', lesson: 'build-mcp-servers-and-clients', compare: 'mcp-hosts-functions-logic-apps-api-management' },
  { slug: 'logic-apps-mcp-servers', name: 'Logic Apps MCP servers (preview)', cat: 'Integration', icon: '🔗', model: 'Workflow as tool', what: 'Publish Azure Logic Apps Standard workflows that start with an HTTP request trigger and end with a Response action as MCP tools, grouped into logical servers and secured with Microsoft Entra ID or an API key. Preview feature.', use: ['Turning existing connector-based automations into agent tools', 'Several logical MCP servers in one logic app', 'Returning clean errors with Run after'], avoid: ['Production designs that can\'t accept preview terms', 'Hot paths that need very low latency'], feel: 2, price: 'You pay for the Standard plan and the workflow runs (illustrative)', sim: { mode: 'mastools', start: 2, tour: 'mas-tools-mcp-logicapps', intro: 'Publish a workflow and return a clean error.' }, similar: ['azure-functions-mcp-extension', 'azure-api-management-mcp-servers'], aws: 'AWS Step Functions', lesson: 'tool-errors-fallbacks-and-validation', compare: 'mcp-hosts-functions-logic-apps-api-management' },
  { slug: 'a2a-agent-to-agent-protocol', name: 'Agent2Agent (A2A) protocol', cat: 'AI tools', icon: '🤝', model: 'Open protocol', what: 'An open protocol for one agent to discover another from its agent card and send it tasks. Foundry Agent Service connects to remote A2A endpoints with the generally available a2a tool type (the older a2a_preview type is preview).', use: ['Delegating multi-step work to a partner\'s agent', 'Calling a Foundry agent exposed as an A2A endpoint', 'Linking agents built with different frameworks'], avoid: ['A fixed lookup that one MCP tool can answer', 'Calling an agent you haven\'t authenticated or reviewed'], feel: 2, price: 'The protocol is free; you pay for the models and services on both sides (illustrative)', sim: { mode: 'mastools', start: 3, tour: 'mas-tools-a2a-connect', intro: 'Read the card and send a task.' }, similar: ['azure-functions-mcp-extension'], aws: 'Amazon Bedrock AgentCore Runtime (A2A)', lesson: 'agent2agent-and-mcp-integration', compare: 'function-calling-vs-mcp-vs-a2a' },
];
