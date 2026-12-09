/**
 * AI-500 "tools" Cloud Shell commands (EDUCATION ONLY). cli.ts asks these
 * modules before every other exam's. This module returns null for anything it
 * doesn't own and adds no az verbs, so other exams' labs keep working.
 *
 * What it adds:
 * - cat for the tool-ecosystem scripts and sample files below
 * - pip install, only when at least one package is this area's (mcp,
 *   a2a-sdk, langgraph, langchain-azure-ai, agent-framework, transformers,
 *   azure-functions) and the rest are common base packages
 * - python <script> for: function calling (tool_belt.py), an MCP client
 *   (mcp_client.py) and server (mcp_server.py), a resilient tool wrapper
 *   (resilient_tool.py), an A2A client (a2a_client.py), a graph runner
 *   (graph_run.py), a Hugging Face specialist (hf_specialist.py) and an
 *   agent middleware pipeline (agent_middleware.py)
 *
 * Nothing calls a real model, server or agent: answers come from simple rules
 * so the labs can check what the learner did. Every state change emits one
 * `mas.tools.*` event. API names follow Microsoft Learn and the vendors' docs
 * (checked 9 Dec 2026): the Azure Functions MCP extension (mcp_tool_trigger,
 * /runtime/webhooks/mcp, mcp_extension key), API Management MCP servers,
 * Logic Apps Standard MCP servers (preview), Foundry A2A tool, Agent
 * Framework middleware (@agent_middleware, @function_middleware,
 * MiddlewareTermination), langchain-azure-ai and LangGraph recursion_limit.
 */
import type { World } from '../world';
import { SimError, type AdminOut } from '../admin/kit';

/* ------------------------------------------------------------------ */
/* sample files and scripts                                            */
/* ------------------------------------------------------------------ */
const FILES: Record<string, string> = {
  'mcp.json': `{
  "servers": {
    "orders-functions": {
      "type": "http",
      "url": "https://func-tools-prod.azurewebsites.net/runtime/webhooks/mcp",
      "headers": { "x-functions-key": "\${input:mcp-extension-key}" }
    },
    "orders-apim": {
      "type": "http",
      "url": "https://apim-contoso-tools.azure-api.net/orders-mcp/mcp",
      "headers": { "Ocp-Apim-Subscription-Key": "\${input:apim-key}" }
    }
  }
}`,
  'agent-card.json': `{
  "name": "Fabrikam shipping agent",
  "description": "Quotes and books parcel delivery in India.",
  "url": "https://agents.fabrikam-logistics.example/a2a",
  "version": "1.0.0",
  "capabilities": { "streaming": true },
  "skills": [
    { "id": "quote", "name": "Get a delivery quote", "description": "Price and date for a parcel between two PIN codes." }
  ],
  "securitySchemes": { "apiKey": { "type": "apiKey", "in": "header", "name": "x-api-key" } }
}`,
  'policy.xml': `<policies>
  <inbound>
    <base />
    <validate-azure-ad-token tenant-id="contoso.onmicrosoft.com">
      <client-application-ids><application-id>00000000-0000-0000-0000-000000000000</application-id></client-application-ids>
    </validate-azure-ad-token>
    <rate-limit-by-key calls="5" renewal-period="30" counter-key="@(context.Request.IpAddress)" />
  </inbound>
</policies>
<!-- Don't read context.Response.Body in an MCP policy: it buffers the response and breaks streaming. -->`,
  'reviews.csv': `id,review
1,"The kettle arrived broken and support was slow"
2,"Great mixer, grinds chutney in a minute"
3,"Delivery was on time but the box was torn"
4,"Terrible. The laptop stopped working in a week"
5,"Happy with the price and the warranty"
6,"Okay product, nothing special"`,
};

const SCRIPTS: Record<string, string> = {
  'tool_belt.py': `# tool_belt.py: function calling with an allow-list, a tool choice and a searchable catalog
# pip install "azure-ai-projects>=2.3.0" azure-identity jsonschema
import os, sys, json
from jsonschema import validate
from azure.identity import DefaultAzureCredential
from azure.ai.projects import AIProjectClient

project = AIProjectClient(endpoint=os.environ["FOUNDRY_PROJECT_ENDPOINT"], credential=DefaultAzureCredential())
openai = project.get_openai_client()

GET_ORDER_STATUS = {
    "type": "function", "name": "get_order_status", "strict": True,
    "description": "Look up the delivery status of one Contoso order. Call it when the customer gives an order number.",
    "parameters": {"type": "object", "properties": {"order_id": {"type": "string", "description": "For example ORD-1042"}},
                   "required": ["order_id"], "additionalProperties": False},
}
ALLOWED_TOOLS = {"get_order_status": lookup_order}          # what the dispatcher will actually run

# --tool-choice auto | required | named | none
tool_choice = {"auto": "auto", "required": "required", "none": "none",
               "named": {"type": "function", "name": "get_order_status"}}[CHOICE]

# --catalog: don't send 40 definitions every turn. Search first, then load only the few that match.
tools = [GET_ORDER_STATUS] if not USE_CATALOG else catalog.search(question, top=2)

r = openai.responses.create(model=os.environ.get("MODEL_DEPLOYMENT", "gpt-4.1-mini"),
                            input=question, tools=tools, tool_choice=tool_choice)
for item in r.output:
    if item.type == "function_call":                          # the model ASKS; your code decides and runs
        fn = ALLOWED_TOOLS.get(item.name)
        if fn is None:
            result = {"error": f"unknown tool {item.name}"}   # refuse anything you didn't declare
        else:
            args = json.loads(item.arguments)
            validate(args, GET_ORDER_STATUS["parameters"])        # never trust model-written arguments
            result = fn(**args)
        r = openai.responses.create(model=r.model, previous_response_id=r.id,
            input=[{"type": "function_call_output", "call_id": item.call_id, "output": json.dumps(result)}])
print(r.output_text)`,
  'mcp_server.py': `# mcp_server.py: two tools on Azure Functions with the MCP tool trigger (Python v2 model)
# pip install azure-functions   (host.json needs the extension bundle [4.0.0, 5.0.0))
import json, logging
import azure.functions as func

app = func.FunctionApp()

ORDER_PROPS = json.dumps([{"propertyName": "order_id", "propertyType": "string", "description": "For example ORD-1042"}])

@app.mcp_tool_trigger(arg_name="context", tool_name="get_order_status",
                      description="Look up the delivery status of one Contoso order.",
                      tool_properties=ORDER_PROPS)
def get_order_status(context) -> str:
    order_id = json.loads(context)["arguments"]["order_id"]
    logging.info("get_order_status %s", order_id)
    return json.dumps({"order_id": order_id, "status": "shipped", "arrives": "Friday"})

@app.mcp_tool_trigger(arg_name="context", tool_name="create_return",
                      description="Start a return for one delivered order.",
                      tool_properties=ORDER_PROPS)
def create_return(context) -> str:
    return json.dumps({"return_id": "RET-7731", "label": "emailed"})

# Streamable HTTP endpoint: /runtime/webhooks/mcp   (the mcp_extension system key goes in x-functions-key)`,
  'mcp_client.py': `# mcp_client.py: an MCP client that lists and calls tools on a remote server
# pip install mcp
import asyncio, os, sys
from mcp import ClientSession
from mcp.client.streamable_http import streamablehttp_client

SERVERS = {
    "functions": ("https://func-tools-prod.azurewebsites.net/runtime/webhooks/mcp", "x-functions-key"),
    "apim":      ("https://apim-contoso-tools.azure-api.net/orders-mcp/mcp", "Ocp-Apim-Subscription-Key"),
}
url, header = SERVERS[SERVER]
headers = {header: os.environ["MCP_KEY"]} if USE_KEY else {}

async def main():
    async with streamablehttp_client(url, headers=headers) as (read, write, _):
        async with ClientSession(read, write) as session:
            await session.initialize()
            tools = await session.list_tools()                    # tools/list: names, descriptions, input schemas
            for t in tools.tools:
                print(t.name, "-", t.description)
            if CALL:
                result = await session.call_tool(CALL, arguments={"order_id": "ORD-1042"})   # tools/call
                print(result.content[0].text)

asyncio.run(main())`,
  'resilient_tool.py': `# resilient_tool.py: wrap a flaky tool with a timeout, bounded retries, a circuit breaker, a fallback and a validator
import time, json
from datetime import date

MAX_ATTEMPTS = 3
BACKOFF = [1, 2]            # seconds between tries; stop after MAX_ATTEMPTS
TIMEOUT_S = 5
BREAKER_THRESHOLD = 3       # consecutive failures before the circuit opens

def call_with_retries(fn):
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            return fn(timeout=TIMEOUT_S)                       # always set a timeout
        except TransientError:                                 # 429, 503, timeouts: worth retrying
            if attempt == MAX_ATTEMPTS:
                raise
            time.sleep(BACKOFF[attempt - 1])
        # a 400 or 404 is NOT transient: let it propagate, retrying won't help

def validate(result, purchase: date):
    schema_ok = set(result) >= {"warranty_end", "status"}      # shape
    end = date.fromisoformat(result["warranty_end"])
    sane = end > purchase                                      # sanity: can't end before it was bought
    return schema_ok and sane

try:
    result = breaker.call(lambda: call_with_retries(check_warranty))
    if not validate(result, purchase):
        raise ToolResultRejected("warranty_end is before the purchase date")
except (CircuitOpen, TransientError):
    result = cache.get("warranty", stale_ok=True) | {"stale": True}    # a fallback that says it is stale
print(json.dumps(result))`,
  'a2a_client.py': `# a2a_client.py: discover a partner agent from its agent card, then send it a task over A2A
# pip install a2a-sdk httpx     (class names follow the a2a-sdk Python package; check your installed version)
import asyncio, os, uuid
import httpx
from a2a.client import A2ACardResolver, ClientConfig, ClientFactory
from a2a.types import Message, Part, Role, TextPart

BASE = "https://agents.fabrikam-logistics.example"

async def main():
    headers = {"x-api-key": os.environ["PARTNER_KEY"]} if USE_TOKEN else {}
    async with httpx.AsyncClient(headers=headers) as http:
        card = await A2ACardResolver(httpx_client=http, base_url=BASE).get_agent_card()   # /.well-known/agent-card.json
        print(card.name, [s.name for s in card.skills])
        if SEND:
            client = ClientFactory(ClientConfig(httpx_client=http)).create(card)
            msg = Message(role=Role.user, message_id=uuid.uuid4().hex,
                          parts=[Part(root=TextPart(text="Quote: 3 kettles to Pune by Friday"))])
            async for event in client.send_message(msg):          # task states: submitted, working, completed
                print(event)

asyncio.run(main())`,
  'graph_run.py': `# graph_run.py: the same refund flow as a Microsoft Agent Framework pipeline or a LangGraph graph
# pip install agent-framework langgraph langchain-azure-ai
import sys

if FRAMEWORK == "agent-framework":
    from agent_framework import Agent
    from agent_framework.foundry import FoundryChatClient
    from agent_framework.orchestrations import SequentialBuilder
    client = FoundryChatClient(project_endpoint=ENDPOINT, model="support-chat", credential=cred)
    workflow = SequentialBuilder(participants=[client.as_agent(name="classify", instructions="..."),
                                               client.as_agent(name="draft", instructions="..."),
                                               client.as_agent(name="review", instructions="Say APPROVED or list fixes.")]).build()
    asyncio.run(workflow.run("Refund request for ORD-1042"))
else:
    from typing import TypedDict
    from langgraph.graph import StateGraph, START, END

    class State(TypedDict):
        draft: str
        approved: bool
        loops: int                                             # our own cap lives in the state

    def review(state):  return {"approved": reviewer(state["draft"]), "loops": state["loops"] + 1}
    def route(state):   return END if state["approved"] or state["loops"] >= MAX_ITERATIONS else "revise"

    g = StateGraph(State)
    g.add_node("draft", draft); g.add_node("review", review); g.add_node("revise", revise)
    g.add_edge(START, "draft"); g.add_edge("draft", "review")
    g.add_conditional_edges("review", route, {"revise": "revise", END: END})   # a cycle
    g.add_edge("revise", "review")
    graph = g.compile()
    graph.invoke({"draft": "", "approved": False, "loops": 0}, {"recursion_limit": 25})   # a safety net, not a plan`,
  'hf_specialist.py': `# hf_specialist.py: a small Hugging Face model as a specialist tool for an agent
# pip install transformers torch
from transformers import pipeline

MODEL = "cardiffnlp/twitter-roberta-base-sentiment-latest"
REVISION = "3216a57f2a0d9c45a2e6c20157c20c49fb4bf9c7"      # pin a revision so the weights can't change under you

classifier = pipeline("text-classification", model=MODEL, revision=REVISION,
                      trust_remote_code=False)              # keep this False unless you have read the repo's code

def label_reviews(texts: list[str]) -> list[dict]:
    """The tool the planner agent calls: one job, fast and cheap."""
    return classifier(texts, batch_size=32, truncation=True)

for row, out in zip(rows, label_reviews([r["review"] for r in rows])):
    print(row["id"], out["label"], round(out["score"], 2))`,
  'agent_middleware.py': `# agent_middleware.py: logging, authorization and exception middleware around an agent
# pip install agent-framework
from typing import Awaitable, Callable
from agent_framework import AgentContext, FunctionInvocationContext, MiddlewareTermination, agent_middleware, function_middleware

@agent_middleware
async def logging_mw(context: AgentContext, call_next: Callable[[], Awaitable[None]]) -> None:
    log.info("run start user=%s", context.metadata.get("user"))          # who, not what: mask secrets and personal data
    await call_next()
    log.info("run end")

@function_middleware
async def authz_mw(context: FunctionInvocationContext, call_next: Callable[[], Awaitable[None]]) -> None:
    if context.function.name in PRIVILEGED and "refunds" not in roles_of(context):
        log.warning("denied %s", context.function.name)
        context.result = "Not allowed for your role."
        raise MiddlewareTermination(result=context.result)              # stop the chain: the tool never runs
    await call_next()

@function_middleware
async def errors_mw(context: FunctionInvocationContext, call_next: Callable[[], Awaitable[None]]) -> None:
    try:
        await call_next()
    except Exception:
        log.exception("tool failed: %s", context.function.name)         # full detail for you
        context.result = "I couldn't reach that system. A person will follow up."   # safe text for the user

agent = Agent(client=client, name="refund-agent", tools=[issue_refund],
              middleware=[logging_mw, authz_mw, errors_mw])             # order matters: first registered is outermost`,
};

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */
const PKGS = ['jsonschema', 'mcp', 'a2a-sdk', 'langgraph', 'langchain-azure-ai', 'langchain', 'agent-framework', 'transformers', 'torch', 'azure-functions'];
const BASE_PKGS = ['azure-ai-projects', 'azure-identity', 'openai', 'httpx', 'python-dotenv'];
const MODULE: Record<string, string> = { 'a2a-sdk': 'a2a', 'agent-framework': 'agent_framework', 'langchain-azure-ai': 'langchain_azure_ai', 'azure-ai-projects': 'azure.ai.projects', 'azure-functions': 'azure.functions', 'azure-identity': 'azure.identity' };
const installed = (w: World): string[] => ((w as any).masToolsPip ??= []);
function need(w: World, pkgs: string[]) {
  const miss = pkgs.filter((p) => !installed(w).includes(p));
  if (miss.length) throw new SimError(`ModuleNotFoundError: No module named '${MODULE[miss[0]] ?? miss[0].replace(/-/g, '_')}'\nInstall it: pip install ${miss.join(' ')}`, 'Python');
}
const VALUED = ['--tool-choice', '--server', '--call', '--fail', '--framework', '--max-iterations', '--mode', '--user'];
const flag = (argv: string[], name: string) => { const i = argv.indexOf(name); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : undefined; };
const has = (argv: string[], name: string) => argv.includes(name);
const free = (argv: string[]) => { const out: string[] = []; for (let i = 0; i < argv.length; i++) { if (argv[i].startsWith('--')) { if (VALUED.includes(argv[i]) && argv[i + 1] && !argv[i + 1].startsWith('--')) i++; continue; } out.push(argv[i]); } return out; };
const bad = (msg: string) => new SimError(msg, 'Python');
const ev = (w: World, name: string, data: Record<string, unknown>) => w.emit(`mas.tools.${name}`, data);

/* ------------------------------------------------------------------ */
/* the scripts                                                         */
/* ------------------------------------------------------------------ */
type Runner = (argv: string[], w: World) => string;
const RUN: Record<string, Runner> = {
  'tool_belt.py': (argv, w) => {
    need(w, ['azure-ai-projects', 'azure-identity', 'jsonschema']);
    const q = free(argv).join(' ') || 'Where is ORD-1042?';
    const choice = flag(argv, '--tool-choice') ?? 'auto';
    if (!['auto', 'required', 'named', 'none'].includes(choice)) throw bad(`ValueError: tool_choice '${choice}' isn't valid. Use auto, required, named or none.`);
    const id = q.match(/ORD-\d+/i)?.[0]?.toUpperCase();
    const lines = [`tool_choice = ${choice}${has(argv, '--catalog') ? ' · dynamic: catalog search' : ''}`, `question: ${q}`];
    if (has(argv, '--inject-unknown')) {
      lines.push('model requested: delete_all_orders({})', "dispatcher: 'delete_all_orders' is not in ALLOWED_TOOLS -> refused, error returned to the model", 'answer: I can only look up an order. I can\'t do that.');
      ev(w, 'call', { tool: 'delete_all_orders', refused: true, choice });
      return lines.join('\n');
    }
    if (choice === 'none') {
      lines.push('model requested: (no tool call, tool_choice is none)', 'answer: Your order is on its way.');
      ev(w, 'call', { tool: '', called: false, choice });
      return lines.join('\n');
    }
    const needsTool = choice === 'named' || choice === 'required' || !!id;
    if (!needsTool) {
      lines.push('model requested: (no tool call)', 'answer: You\'re welcome! Anything else?');
      ev(w, 'call', { tool: '', called: false, choice, reason: 'no-tool-needed' });
      return lines.join('\n');
    }
    if (!id) {
      lines.push('model requested: get_order_status(?) but order_id is required and the message has none', 'answer: What\'s your order number?');
      ev(w, 'call', { tool: 'get_order_status', called: false, choice, reason: 'missing-required' });
      return lines.join('\n');
    }
    if (has(argv, '--catalog')) {
      lines.push(`catalog: 40 tools, searched for "${q}"`, 'loaded 2 definitions: get_order_status, get_delivery_slot (the other 38 stay out of the prompt)');
    }
    lines.push(`model requested: get_order_status({"order_id": "${id}"})`, `dispatcher: get_order_status is allowed -> ran your function -> {"status": "shipped", "arrives": "Friday"}`, `answer: ${id} shipped yesterday and arrives Friday.`);
    ev(w, 'call', { tool: 'get_order_status', called: true, choice, dynamic: has(argv, '--catalog'), catalog: 40, loaded: has(argv, '--catalog') ? 2 : 1 });
    return lines.join('\n');
  },

  'mcp_server.py': (_argv, w) => {
    need(w, ['azure-functions']);
    ev(w, 'server', { host: 'functions', tools: 2 });
    return 'Functions host started (simulated)\n  get_order_status: mcpToolTrigger (tool)\n  create_return: mcpToolTrigger (tool)\nMCP endpoint: http://localhost:7071/runtime/webhooks/mcp (Streamable HTTP)';
  },

  'mcp_client.py': (argv, w) => {
    need(w, ['mcp']);
    const server = flag(argv, '--server') ?? 'functions';
    if (!['functions', 'apim'].includes(server)) throw bad(`KeyError: '${server}'. Servers: functions, apim.`);
    const url = server === 'functions' ? 'https://func-tools-prod.azurewebsites.net/runtime/webhooks/mcp' : 'https://apim-contoso-tools.azure-api.net/orders-mcp/mcp';
    const header = server === 'functions' ? 'x-functions-key' : 'Ocp-Apim-Subscription-Key';
    if (has(argv, '--no-key')) {
      ev(w, 'mcp', { server, op: 'unauthorized', ok: false });
      throw bad(`httpx.HTTPStatusError: Client error '401 Unauthorized' for url '${url}'\nThe server wants the ${header} header (${server === 'functions' ? 'the mcp_extension system key' : 'an API Management subscription key or a validated token'}).`);
    }
    const tools = [['get_order_status', 'Look up the delivery status of one Contoso order.'], ['create_return', 'Start a return for one delivered order.']];
    const lines = [`connected: ${url}`, `auth: ${header} sent`, `server tools (${tools.length}):`, ...tools.map(([n, d]) => `  ${n} - ${d}`)];
    const call = flag(argv, '--call');
    if (call) {
      if (!tools.some(([n]) => n === call)) throw bad(`mcp.shared.exceptions.McpError: Unknown tool: ${call}`);
      lines.push(`tools/call ${call} {"order_id": "ORD-1042"}`, call === 'get_order_status' ? '{"order_id": "ORD-1042", "status": "shipped", "arrives": "Friday"}' : '{"return_id": "RET-7731", "label": "emailed"}');
      if (server === 'apim') lines.push('gateway: token validated, rate limit 5 calls per 30 s (4 left)');
      ev(w, 'mcp', { server, op: 'call', tool: call, ok: true });
    } else {
      ev(w, 'mcp', { server, op: 'list', tools: tools.length, ok: true });
    }
    return lines.join('\n');
  },

  'resilient_tool.py': (argv, w) => {
    const fail = Number(flag(argv, '--fail') ?? 0);
    const badResult = has(argv, '--bad-result');
    const validate = !has(argv, '--no-validate');
    const lines: string[] = [];
    if (fail > 0) {
      const attempts = Math.min(fail + 1, 3);
      for (let i = 1; i <= Math.min(fail, 3); i++) lines.push(`attempt ${i}: 503 Service Unavailable (transient)${i < 3 ? ` -> wait ${i} s` : ''}`);
      if (fail >= 3) {
        lines.push('3 attempts used up. Circuit breaker: OPEN (calls skipped for 30 s)', 'fallback: cached answer {"warranty_end": "2027-08-14", "stale": true}', 'answer: Last known: covered until 14 Aug 2027 (cached, may be out of date).');
        ev(w, 'resilience', { fail, attempts: 3, ok: false, breaker: 'open', fallback: true, stale: true });
      } else {
        lines.push(`attempt ${attempts}: 200 OK {"warranty_end": "2027-08-14", "status": "active"}`, 'validator: schema ok, date after purchase -> passed', 'answer: Covered until 14 Aug 2027.');
        ev(w, 'resilience', { fail, attempts, ok: true, breaker: 'closed', fallback: false, validated: true });
      }
      return lines.join('\n');
    }
    if (badResult) {
      lines.push('attempt 1: 200 OK {"warranty_end": "1970-01-01", "status": "active"}');
      if (validate) {
        lines.push('validator: warranty_end 1970-01-01 is before the purchase date 2025-08-14 -> REJECTED (not sent to the model)', 'answer: I couldn\'t confirm the warranty. A person will check.');
        ev(w, 'resilience', { fail: 0, attempts: 1, bad: true, rejected: true, validated: true });
      } else {
        lines.push('validator: skipped (--no-validate)', 'answer: Your warranty ended in 1970.   <- the model repeated a nonsense value');
        ev(w, 'resilience', { fail: 0, attempts: 1, bad: true, rejected: false, validated: false });
      }
      return lines.join('\n');
    }
    lines.push('attempt 1: 200 OK {"warranty_end": "2027-08-14", "status": "active"}', 'validator: schema ok, date after purchase -> passed', 'answer: Covered until 14 Aug 2027.');
    ev(w, 'resilience', { fail: 0, attempts: 1, ok: true, validated: true });
    return lines.join('\n');
  },

  'a2a_client.py': (argv, w) => {
    need(w, ['a2a-sdk', 'httpx']);
    const send = has(argv, '--send');
    const lines = ['GET https://agents.fabrikam-logistics.example/.well-known/agent-card.json -> 200', 'card: Fabrikam shipping agent · skills: [Get a delivery quote] · auth: apiKey (x-api-key)'];
    if (!send) { ev(w, 'a2a', { op: 'card', skills: 1, ok: true }); return lines.join('\n'); }
    if (has(argv, '--no-token')) {
      ev(w, 'a2a', { op: 'send', ok: false, reason: 'unauthenticated' });
      throw bad('a2a.client.errors.A2AClientHTTPError: HTTP Error 401: the partner agent requires an x-api-key header.\nGive the caller its own credential (a key, or a Microsoft Entra token for a Foundry agent) and the least role it needs.');
    }
    lines.push('send_message: "Quote: 3 kettles to Pune by Friday"', 'task state: submitted -> working -> completed', 'artifact: Express delivery to Pune by Friday is available. Quote ready.');
    ev(w, 'a2a', { op: 'send', ok: true });
    return lines.join('\n');
  },

  'graph_run.py': (argv, w) => {
    const fw = flag(argv, '--framework') ?? 'langgraph';
    if (!['agent-framework', 'langgraph'].includes(fw)) throw bad(`ValueError: --framework must be agent-framework or langgraph, not ${fw}.`);
    need(w, [fw === 'agent-framework' ? 'agent-framework' : 'langgraph']);
    if (fw === 'agent-framework') {
      ev(w, 'graph', { framework: fw, ok: true, loops: 0 });
      return 'SequentialBuilder: classify -> draft -> review\n[classify] refund request, order ORD-1042\n[draft] Your refund of ₹1,200 is approved...\n[review] APPROVED\nworkflow completed in 3 steps';
    }
    const cap = flag(argv, '--max-iterations');
    const strict = has(argv, '--strict-reviewer');
    if (!strict) {
      ev(w, 'graph', { framework: fw, ok: true, loops: 2, strict: false });
      return 'graph: START -> draft -> review -> revise -> review -> END\nloop 1: review says "add the refund amount"\nloop 2: review says APPROVED\ncompleted after 2 review passes';
    }
    if (cap) {
      const n = Math.max(1, Number(cap) || 3);
      ev(w, 'graph', { framework: fw, ok: true, strict: true, capped: true, loops: n });
      return `graph: draft -> review -> revise ... (reviewer never approves)\nloop ${n}: iteration cap reached (MAX_ITERATIONS=${n}) -> END\nescalated to a person with the last draft attached`;
    }
    ev(w, 'graph', { framework: fw, ok: false, strict: true, capped: false, recursionError: true });
    throw bad('langgraph.errors.GraphRecursionError: Recursion limit of 25 reached without hitting a stop condition.\nAdd a cap of your own (loops in the state) so you decide what happens when review never approves.');
  },

  'hf_specialist.py': (argv, w) => {
    need(w, ['transformers']);
    if (has(argv, '--trust-remote-code')) {
      ev(w, 'hf', { blocked: true });
      throw bad("ValueError: Loading 'acme/custom-sentiment' needs trust_remote_code=True, which runs code from the model repo.\nPolicy: only reviewed models with a pinned revision may run. Review the repo, pin the revision, then add it to the allow-list.");
    }
    const mode = flag(argv, '--mode') ?? 'specialist';
    if (!['specialist', 'large'].includes(mode)) throw bad(`ValueError: --mode must be specialist or large, not ${mode}.`);
    const labels = [['1', 'negative', 0.97], ['2', 'positive', 0.95], ['3', 'neutral', 0.61], ['4', 'negative', 0.98], ['5', 'positive', 0.92], ['6', 'neutral', 0.7]] as const;
    const rows = labels.map(([id, l, s]) => `${id} ${l} ${s}`);
    if (mode === 'specialist') {
      ev(w, 'hf', { mode, labels: labels.length, pinned: true, relativeCost: 3 });
      return ['model: cardiffnlp/twitter-roberta-base-sentiment-latest @ pinned revision, trust_remote_code=False', ...rows, 'labelled 6 reviews in 0.4 s · relative cost: 3 (large model = 100, illustrative)'].join('\n');
    }
    ev(w, 'hf', { mode, labels: labels.length, relativeCost: 100 });
    return ['model: large chat model via the agent (no specialist)', ...rows, 'labelled 6 reviews in 9.8 s · relative cost: 100 (illustrative)'].join('\n');
  },

  'agent_middleware.py': (argv, w) => {
    need(w, ['agent-framework']);
    const user = flag(argv, '--user') ?? 'priya';
    if (!['priya', 'intern'].includes(user)) throw bad(`KeyError: '${user}'. Users: priya (support, refunds role), intern (no refunds role).`);
    const lines = ['[logging] run start user=' + user + ' tool=issue_refund'];
    if (has(argv, '--card-in-prompt')) lines.push('[logging] prompt: "refund to card 4111 1111 1111 1111" -> logged as "refund to card ****" (masked)');
    if (user === 'intern') {
      lines.push('[authz] issue_refund needs role "refunds": DENIED', '[authz] MiddlewareTermination raised: the tool never ran', '[logging] run end outcome=denied', 'reply: Not allowed for your role.');
      ev(w, 'mw', { user, denied: true, ran: false });
      return lines.join('\n');
    }
    lines.push('[authz] role "refunds" present: allowed');
    if (has(argv, '--tool-fails')) {
      lines.push('[tool] issue_refund raised TimeoutError', '[errors] caught, logged with details, returned a safe message', '[logging] run end outcome=handled-error', 'reply: I couldn\'t reach that system. A person will follow up.');
      ev(w, 'mw', { user, denied: false, ran: true, errorHandled: true, masked: has(argv, '--card-in-prompt') });
      return lines.join('\n');
    }
    lines.push('[tool] issue_refund ₹1,200 -> queued', '[logging] run end outcome=ok', 'reply: Refund of ₹1,200 queued.');
    ev(w, 'mw', { user, denied: false, ran: true, errorHandled: false, masked: has(argv, '--card-in-prompt') });
    return lines.join('\n');
  },
};

/* ------------------------------------------------------------------ */
/* wiring                                                              */
/* ------------------------------------------------------------------ */
function python(file: string, argv: string[], w: World): AdminOut {
  const emit = (ok: boolean, extra: Record<string, unknown> = {}) => ev(w, 'run', { file, ok, ...extra });
  try {
    const out = RUN[file](argv, w);
    emit(true);
    return { out };
  } catch (e) {
    if (e instanceof SimError) {
      emit(false, { error: e.message.split('\n')[0] });
      return { error: `Traceback (most recent call last):\n  File "/home/learner/${file}", line 12, in <module>\n${e.message}` };
    }
    throw e;
  }
}

export function az(_tokens: string[], _w: World): AdminOut | null { return null; }

export function shell(tokens: string[], w: World): AdminOut | null {
  const c = tokens[0]?.toLowerCase();
  const rest = tokens.slice(1);
  if (c === 'cat' && rest[0] && (SCRIPTS[rest[0]] || FILES[rest[0]])) {
    ev(w, 'view', { file: rest[0] });
    return { out: SCRIPTS[rest[0]] ?? FILES[rest[0]] };
  }
  if ((c === 'pip' || c === 'pip3') && rest[0] === 'install') {
    const pkgs = rest.slice(1).map((p) => p.replace(/^["']|["']$/g, '').replace(/[<>=[].*$/, '').toLowerCase()).filter((p) => p && !p.startsWith('-'));
    if (!pkgs.some((p) => PKGS.includes(p))) return null;
    if (pkgs.some((p) => !PKGS.includes(p) && !BASE_PKGS.includes(p))) return null;
    (w as any).masToolsPip = [...new Set([...installed(w), ...pkgs])];
    ev(w, 'install', { pkgs });
    return { out: `${pkgs.map((p) => `Collecting ${p}\n  Downloading ${p}-1.0.0-py3-none-any.whl`).join('\n')}\nSuccessfully installed ${pkgs.join(' ')}` };
  }
  if ((c === 'python' || c === 'python3') && rest[0] && RUN[rest[0]]) return python(rest[0], rest.slice(1), w);
  return null;
}

export const COMPLETIONS: string[] = [
  ...Object.keys(RUN).map((s) => `python ${s}`), ...Object.keys(SCRIPTS).map((s) => `cat ${s}`), ...Object.keys(FILES).map((s) => `cat ${s}`),
];
