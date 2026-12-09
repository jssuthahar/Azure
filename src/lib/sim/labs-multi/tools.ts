/**
 * AI-500 "tools" practice labs. Ids start mas-. Every task is checked from
 * simulator events, and every `cli` hint completes its task when run as
 * written, in order, in a fresh simulator (scripts/qa/lab-check.ts). The
 * commands and Python apps live in src/lib/sim/multiagent/tools.ts.
 */
import type { Sim } from '../engine';
import type { Lab } from '../labs';

const ev = (s: Sim, type: string, pred: (d: Record<string, any>) => boolean = () => true) => s.events.some((e) => e.type === type && pred(e.data));
const viewed = (s: Sim, file: string) => ev(s, 'mas.tools.view', (d) => d.file === file);
const piped = (s: Sim, ...pkgs: string[]) => ev(s, 'mas.tools.install', (d) => pkgs.every((p) => d.pkgs.includes(p)));
const failed = (s: Sim, file: string) => ev(s, 'mas.tools.run', (d) => d.file === file && !d.ok);

export const LABS: Lab[] = [
  /* ------------------------------------------------ function calling */
  {
    id: 'mas-tools-function-calling', title: 'Call a function tool, then search a tool catalog', icon: '🧩', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'Contoso\'s order agent needs live order data. Read the function tool, see when the model calls it, force it with a named tool choice, load tools from a big catalog on demand, and watch your dispatcher refuse a tool nobody declared.',
    learn: ['A function tool is a name, a description and a strict schema', 'The model asks and your code runs the function', 'Tool choice: auto, required, a named function or none', 'Dynamic tool use and an allow-list'],
    topics: ['function-calling-and-dynamic-tool-use'],
    tasks: [
      { text: 'Install **azure-ai-projects**, **azure-identity** and **jsonschema**.', cli: 'pip install "azure-ai-projects>=2.3.0" azure-identity jsonschema', check: (s) => piped(s, 'azure-ai-projects', 'azure-identity', 'jsonschema') },
      { text: 'Read **tool_belt.py** and find the schema, the allow-list and the tool choice.', cli: 'cat tool_belt.py', check: (s) => viewed(s, 'tool_belt.py') },
      { text: 'Ask where **ORD-1042** is with the default tool choice (**auto**). The model calls the function.', cli: 'python tool_belt.py "Where is ORD-1042?"', check: (s) => ev(s, 'mas.tools.call', (d) => d.called && d.tool === 'get_order_status' && d.choice === 'auto') },
      { text: 'Say thanks. With **auto** the model makes **no** tool call.', cli: 'python tool_belt.py "Thanks, that is all"', check: (s) => ev(s, 'mas.tools.call', (d) => !d.called && d.reason === 'no-tool-needed') },
      { text: 'Force a call with `--tool-choice named` but give **no order number**. A forced call can\'t invent a required argument.', cli: 'python tool_belt.py --tool-choice named "Where is my order?"', check: (s) => ev(s, 'mas.tools.call', (d) => d.choice === 'named' && !d.called && d.reason === 'missing-required') },
      { text: 'Search a catalog of 40 tools with `--catalog` so only the matching definitions are loaded.', cli: 'python tool_belt.py --catalog "Where is ORD-1042?"', check: (s) => ev(s, 'mas.tools.call', (d) => d.dynamic && d.called && d.loaded === 2) },
      { text: 'Simulate the model asking for an undeclared tool (`--inject-unknown`) and watch the dispatcher refuse it.', cli: 'python tool_belt.py --inject-unknown', check: (s) => ev(s, 'mas.tools.call', (d) => d.refused && d.tool === 'delete_all_orders') },
    ],
    wrap: 'A function tool is a name, a description and a JSON schema. The model never runs it: it returns the arguments, your code runs the function and sends the result back. Tool choice sets how much freedom the model has. With a big catalog, search first and load only the few definitions a task needs. Whatever the model asks for, your dispatcher runs only what is on the allow-list.',
  },

  /* ------------------------------------------------ MCP servers and clients */
  {
    id: 'mas-tools-mcp-servers', title: 'Build an MCP server on Functions and call it through a gateway', icon: '🔌', level: 'Intermediate', minutes: 12, start: 'shell',
    intro: 'The order tools live in a Function App. Read how a function becomes an MCP tool, connect an MCP client, list and call the tools, go through the API Management gateway and see what happens with no key.',
    learn: ['The MCP tool trigger and the Streamable HTTP endpoint', 'An MCP client: initialize, tools/list, tools/call', 'The mcp_extension key and gateway keys', 'Policies on the gateway: token validation and rate limits'],
    topics: ['build-mcp-servers-and-clients'],
    tasks: [
      { text: 'Install **azure-functions** and **mcp**.', cli: 'pip install azure-functions mcp', check: (s) => piped(s, 'azure-functions', 'mcp') },
      { text: 'Read **mcp_server.py**: each function with an **mcp_tool_trigger** is one tool.', cli: 'cat mcp_server.py', check: (s) => viewed(s, 'mcp_server.py') },
      { text: 'Start the server locally and note its **/runtime/webhooks/mcp** endpoint.', cli: 'python mcp_server.py', check: (s) => ev(s, 'mas.tools.server', (d) => d.host === 'functions' && d.tools === 2) },
      { text: 'Connect an MCP client to the Function App and **list** the tools.', cli: 'python mcp_client.py --server functions', check: (s) => ev(s, 'mas.tools.mcp', (d) => d.server === 'functions' && d.op === 'list' && d.ok) },
      { text: 'Call **get_order_status** on the Function App.', cli: 'python mcp_client.py --server functions --call get_order_status', check: (s) => ev(s, 'mas.tools.mcp', (d) => d.server === 'functions' && d.op === 'call' && d.tool === 'get_order_status') },
      { text: 'Read the gateway **policy.xml**, then call **create_return** through **API Management**.', cli: 'cat policy.xml && python mcp_client.py --server apim --call create_return', check: (s) => viewed(s, 'policy.xml') && ev(s, 'mas.tools.mcp', (d) => d.server === 'apim' && d.op === 'call' && d.tool === 'create_return') },
      { text: 'Connect to the gateway with **no key** (`--no-key`) and read the 401.', cli: 'python mcp_client.py --server apim --no-key', check: (s) => ev(s, 'mas.tools.mcp', (d) => d.server === 'apim' && d.op === 'unauthorized') && failed(s, 'mcp_client.py') },
    ],
    wrap: 'MCP gives agents one way to discover and call tools. An Azure Functions app serves tools from functions with the MCP tool trigger over Streamable HTTP, guarded by the mcp_extension key or built-in authentication. API Management can expose a REST API as an MCP server and apply the same policies, such as token validation and rate limits, to every tool. Logic Apps Standard workflows can be published as tools too (preview).',
  },

  /* ------------------------------------------------ errors, fallbacks, validation */
  {
    id: 'mas-tools-resilience', title: 'Make a flaky tool safe: retries, breaker, fallback and validation', icon: '🛟', level: 'Intermediate', minutes: 11, start: 'shell',
    intro: 'The warranty API is flaky and sometimes returns rubbish. Read the wrapper, watch a retry succeed, trip the circuit breaker and use a stale-but-labelled fallback, then see a validator stop a nonsense result and what happens without one.',
    learn: ['Timeouts and bounded retries with backoff', 'A circuit breaker and an honest fallback', 'Schema and sanity validation of tool results', 'What a model does with an unvalidated result'],
    topics: ['tool-errors-fallbacks-and-validation'],
    tasks: [
      { text: 'Read **resilient_tool.py**: the retry loop, the breaker, the fallback and the validator.', cli: 'cat resilient_tool.py', check: (s) => viewed(s, 'resilient_tool.py') },
      { text: 'Run the happy path. The result is validated and passed on.', cli: 'python resilient_tool.py', check: (s) => ev(s, 'mas.tools.resilience', (d) => d.ok && d.attempts === 1 && d.validated) },
      { text: 'Make the API fail **twice** (`--fail 2`). The third attempt succeeds.', cli: 'python resilient_tool.py --fail 2', check: (s) => ev(s, 'mas.tools.resilience', (d) => d.fail === 2 && d.ok && d.attempts === 3) },
      { text: 'Make it fail **five** times. The breaker opens and the cached **fallback** answers, labelled stale.', cli: 'python resilient_tool.py --fail 5', check: (s) => ev(s, 'mas.tools.resilience', (d) => d.breaker === 'open' && d.fallback && d.stale) },
      { text: 'Return a **bad result** (`--bad-result`). The validator rejects the 1970 date.', cli: 'python resilient_tool.py --bad-result', check: (s) => ev(s, 'mas.tools.resilience', (d) => d.bad && d.rejected) },
      { text: 'Turn validation off (`--no-validate`) and see the model repeat the nonsense.', cli: 'python resilient_tool.py --bad-result --no-validate', check: (s) => ev(s, 'mas.tools.resilience', (d) => d.bad && d.rejected === false) },
    ],
    wrap: 'Tools fail in two ways: they error, or they return something wrong. For errors, set a timeout, retry only transient failures a few times with backoff, open a circuit breaker so a sick service isn\'t hammered, and fall back to something that says it is stale. For wrong results, validate the schema and the sense of the data before the model sees it. A validator costs microseconds; a confident wrong answer costs trust.',
  },

  /* ------------------------------------------------ A2A */
  {
    id: 'mas-tools-a2a', title: 'Discover a partner agent with A2A', icon: '🤝', level: 'Intermediate', minutes: 10, start: 'shell',
    intro: 'Contoso needs delivery quotes from Fabrikam\'s own shipping agent. Read its agent card, send it a task, see it refuse a caller with no credential, and compare with a plain MCP tool call.',
    learn: ['An agent card at /.well-known/agent-card.json', 'Sending a task and the task states', 'Authenticating the caller', 'When MCP is the better fit than A2A'],
    topics: ['agent2agent-and-mcp-integration'],
    tasks: [
      { text: 'Install **a2a-sdk**, **mcp** and **httpx**.', cli: 'pip install a2a-sdk mcp httpx', check: (s) => piped(s, 'a2a-sdk', 'mcp') },
      { text: 'Read the partner\'s **agent-card.json**: skills and the security scheme.', cli: 'cat agent-card.json', check: (s) => viewed(s, 'agent-card.json') },
      { text: 'Fetch the card with **a2a_client.py**.', cli: 'python a2a_client.py', check: (s) => ev(s, 'mas.tools.a2a', (d) => d.op === 'card' && d.ok) },
      { text: 'Send a task with `--send` and read the task states.', cli: 'python a2a_client.py --send', check: (s) => ev(s, 'mas.tools.a2a', (d) => d.op === 'send' && d.ok) },
      { text: 'Send again with **no credential** (`--send --no-token`) and read the 401.', cli: 'python a2a_client.py --send --no-token', check: (s) => ev(s, 'mas.tools.a2a', (d) => d.op === 'send' && !d.ok && d.reason === 'unauthenticated') },
      { text: 'For a fixed-shape lookup, call an **MCP** tool instead.', cli: 'python mcp_client.py --server functions --call get_order_status', check: (s) => ev(s, 'mas.tools.mcp', (d) => d.op === 'call' && d.tool === 'get_order_status') },
    ],
    wrap: 'MCP connects an agent to tools and data: a fixed request and a fixed response. A2A connects an agent to another agent that reasons and may take several steps, owned by someone else. The partner publishes an agent card that says who it is, what skills it has and how to authenticate. Read the card before you connect, because its text can reach your model\'s context, and always give each caller its own identity.',
  },

  /* ------------------------------------------------ frameworks and Hugging Face */
  {
    id: 'mas-tools-frameworks-hf', title: 'Run Agent Framework and LangGraph, then add a Hugging Face specialist', icon: '🕸️', level: 'Intermediate', minutes: 14, start: 'shell',
    intro: 'The refund flow exists in two frameworks. Run both, let a review loop run away and cap it, then give the planner a small Hugging Face model for labelling and see why unreviewed remote code is blocked.',
    learn: ['An Agent Framework sequential pipeline', 'A LangGraph graph with a cycle', 'Your own iteration cap versus the recursion limit', 'A transformers pipeline as a specialist tool'],
    topics: ['agent-framework-langchain-and-langgraph', 'hugging-face-transformers-for-agents'],
    tasks: [
      { text: 'Install **agent-framework**, **langgraph**, **langchain-azure-ai** and **transformers**.', cli: 'pip install agent-framework langgraph langchain-azure-ai transformers', check: (s) => piped(s, 'agent-framework', 'langgraph', 'transformers') },
      { text: 'Read **graph_run.py**, then run the flow with **Agent Framework**.', cli: 'cat graph_run.py && python graph_run.py --framework agent-framework', check: (s) => viewed(s, 'graph_run.py') && ev(s, 'mas.tools.graph', (d) => d.framework === 'agent-framework' && d.ok) },
      { text: 'Run the same flow as a **LangGraph** graph. It loops once, then the reviewer approves.', cli: 'python graph_run.py --framework langgraph', check: (s) => ev(s, 'mas.tools.graph', (d) => d.framework === 'langgraph' && d.ok && d.loops === 2) },
      { text: 'Use a **strict reviewer** that never approves. Without a cap, the recursion limit stops it.', cli: 'python graph_run.py --framework langgraph --strict-reviewer', check: (s) => ev(s, 'mas.tools.graph', (d) => d.recursionError) },
      { text: 'Add your own cap with `--max-iterations 3`. It escalates to a person.', cli: 'python graph_run.py --framework langgraph --strict-reviewer --max-iterations 3', check: (s) => ev(s, 'mas.tools.graph', (d) => d.capped && d.loops === 3) },
      { text: 'Read **hf_specialist.py**, then label **reviews.csv** with the small model (`--mode specialist`).', cli: 'cat hf_specialist.py && cat reviews.csv && python hf_specialist.py --mode specialist', check: (s) => viewed(s, 'hf_specialist.py') && ev(s, 'mas.tools.hf', (d) => d.mode === 'specialist' && d.pinned) },
      { text: 'Compare with `--mode large`: same labels, far more cost and time.', cli: 'python hf_specialist.py --mode large', check: (s) => ev(s, 'mas.tools.hf', (d) => d.mode === 'large' && d.relativeCost === 100) },
      { text: 'Try `--trust-remote-code` on an unreviewed model and read the block.', cli: 'python hf_specialist.py --trust-remote-code', check: (s) => ev(s, 'mas.tools.hf', (d) => d.blocked) },
    ],
    wrap: 'Agent Framework and LangGraph both express control flow, as builders and workflows in one and as a graph with state and conditional edges in the other. Loops need a cap you own, because the recursion limit is only a safety net. A small Hugging Face model through the transformers library is a good specialist for one job such as labelling, and it costs a fraction of a large model. Pin the revision, read the model card and don\'t enable remote code for anything you haven\'t reviewed.',
  },

  /* ------------------------------------------------ middleware */
  {
    id: 'mas-tools-middleware', title: 'Wrap every call in logging, authorization and exception middleware', icon: '🧅', level: 'Intermediate', minutes: 9, start: 'shell',
    intro: 'Three teams were each writing their own logging and role checks inside tools. Read the middleware, run an allowed call, a denied call, a failing tool and a prompt that holds a card number, and watch each layer do its one job.',
    learn: ['Agent and function middleware with call_next', 'Stopping the chain with MiddlewareTermination', 'Catching tool errors and returning safe text', 'Masking secrets before logging'],
    topics: ['agent-middleware-logging-auth-and-errors'],
    tasks: [
      { text: 'Install **agent-framework**.', cli: 'pip install agent-framework', check: (s) => piped(s, 'agent-framework') },
      { text: 'Read **agent_middleware.py**. Note the order they are registered in.', cli: 'cat agent_middleware.py', check: (s) => viewed(s, 'agent_middleware.py') },
      { text: 'Run as **priya**, who has the refunds role. The call goes through all three layers.', cli: 'python agent_middleware.py --user priya', check: (s) => ev(s, 'mas.tools.mw', (d) => d.user === 'priya' && d.ran && !d.denied) },
      { text: 'Run as the **intern**. Authorization stops the chain and the tool never runs.', cli: 'python agent_middleware.py --user intern', check: (s) => ev(s, 'mas.tools.mw', (d) => d.user === 'intern' && d.denied && !d.ran) },
      { text: 'Make the tool fail (`--tool-fails`). The exception middleware returns safe text.', cli: 'python agent_middleware.py --user priya --tool-fails', check: (s) => ev(s, 'mas.tools.mw', (d) => d.errorHandled) },
      { text: 'Put a card number in the prompt (`--card-in-prompt`). The log masks it.', cli: 'python agent_middleware.py --user priya --card-in-prompt', check: (s) => ev(s, 'mas.tools.mw', (d) => d.masked) },
    ],
    wrap: 'Middleware wraps agent runs, tool calls and model calls so logging, authorization and exception handling live in one reusable place instead of in every tool. Each layer calls the next one with call_next, and a layer such as authorization can end the chain by raising MiddlewareTermination. The first registered layer is the outermost, so register logging first to record denials and errors too, and mask secrets before anything is written.',
  },
];
