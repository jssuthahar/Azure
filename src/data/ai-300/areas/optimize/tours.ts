/**
 * AI-300 optimize area: guided walkthroughs of the new Azure portal (Azure AI
 * Search) and the Microsoft Foundry portal (ai.azure.com) for tuning a RAG app
 * and fine-tuning a model. Tour ids start mlo-optimize-. Screens are
 * simplified and numbers are teaching examples, not benchmarks. Education only.
 */
import { find, resOf, form, note, code, tbl, sel, txt, ro, pane, type Tour, type Step, type Screen, type Body, type Menu } from '../../tour-kit';

const GRP = 'rg-genaiops-prod';

/* ---------------- Foundry portal (chrome: 'foundry') ---------------- */
const FMENU: Menu = ['Overview', ['Discover', ['Model catalog', 'Foundry Tools']], ['Build', ['Agents', 'Models + endpoints', 'Knowledge', 'Fine-tuning', 'Evaluations']], ['Operate', ['Monitoring', 'Tracing', 'Admin']], ['Settings', ['Connected resources', 'Users']]];
/** A screen inside the Foundry project "policy-assistant" of resource "contoso-ai". */
const fp = (active: string, body?: Body[], cmds?: string[]): Screen => ({ s: 'res', title: 'policy-assistant', type: 'Foundry project · contoso-ai', i: 'foundry', menu: FMENU, active, body, cmds, crumbs: ['contoso-ai'] });
const F = (sc: Screen, t: string, say: string, extra: Partial<Step> = {}): Step => ({ sc, t, say, chrome: 'foundry', ...extra });

/* ---------------- Azure AI Search in the Azure portal ---------------- */
const SRCH_MENU: Menu = ['Overview', 'Access control (IAM)', ['Search management', ['Indexes', 'Indexers', 'Data sources', 'Skillsets']], ['Settings', ['Semantic ranker', 'Keys', 'Identity', 'Scale']], ['Monitoring', ['Metrics', 'Alerts', 'Logs']]];
const srch = resOf({ title: 'srch-policy-prod', type: 'Search service', i: 'model', menu: SRCH_MENU, crumbs: [GRP], ess: [['Resource group', GRP], ['Pricing tier', 'Standard'], ['Location', 'West Europe'], ['Semantic ranker', 'Standard']] });

const SPLIT = `{
  "@odata.type": "#Microsoft.Skills.Text.SplitSkill",
  "name": "split-policy-pages",
  "context": "/document",
  "textSplitMode": "pages",
  "maximumPageLength": 2000,
  "pageOverlapLength": 200,
  "inputs": [{ "name": "text", "source": "/document/content" }],
  "outputs": [{ "name": "textItems", "targetName": "pages" }]
}`;

const HYBRID = `{
  "search": "policy P-4471 excess for contractor damage",
  "vectorQueries": [{ "kind": "text", "text": "policy P-4471 excess for contractor damage", "fields": "contentVector", "k": 50 }],
  "queryType": "semantic",
  "semanticConfiguration": "policy-semantic",
  "top": 5
}`;

const SIMULATOR = `from azure.ai.evaluation.simulator import Simulator

simulator = Simulator(model_config=model_config)       # the teacher model, for example gpt-4.1
rows = await simulator(
    target=policy_assistant,                             # your app, called with each generated question
    text=chunk_text,                                     # a passage from a policy document
    num_queries=4,
    max_conversation_turns=1,
)
# then: drop near-duplicates, score each row with a judge model, mask personal data`;

export const TOURS: Record<string, Tour> = {
  'mlo-optimize-chunking': {
    title: 'Set chunk size and overlap in a skillset',
    steps: [
      ...find('ai search', 'Azure AI Search', 'model', 'Chunking happens while the index is built. Search for **Azure AI Search** and open the Contoso search service.'),
      { sc: srch('Skillsets', [tbl(['Name', 'Skills', 'Output'], [['policy-chunking', 'Text Split, Azure OpenAI Embedding', 'idx-policy (one row per chunk)']], 'Skillsets')], ['+ Add skillset']), t: 'row:policy-chunking', say: 'A **skillset** is the enrichment pipeline. The **Text Split** skill cuts each document into chunks and the **embedding** skill turns each chunk into a vector.' },
      { sc: srch('Skillsets', [code(SPLIT, 'Text Split skill · policy-chunking'), note('`maximumPageLength` is the **chunk size** and `pageOverlapLength` is the **overlap**. Here 2,000 characters is roughly 500 tokens, with 10% overlap. Smaller chunks give sharper matches, and overlap saves a sentence that crosses the edge.', 'info')]), t: 'menu:Indexes', say: 'These two numbers are the knobs from the lesson: **chunk size** and **overlap**. Change one, rebuild, and score the result on your eval set.' },
      { sc: srch('Indexes', [tbl(['Index', 'Documents', 'Vector index size'], [['idx-policy', '412,380', '8.1 GB']], 'Indexes'), note('A new chunking setup means **re-running the indexer**. Old chunks stay until the index is rebuilt. Keep the old index and switch with an **alias** once the new one scores better.', 'warn')]), t: 'row:idx-policy', say: 'Changing the chunk size changes every row in the index. Build a **new index**, score it, and only then point the app at it.' },
    ],
  },

  'mlo-optimize-embeddings': {
    title: 'Deploy an embedding model and match its dimensions',
    steps: [
      F(fp('Models + endpoints', [tbl(['Deployment', 'Model', 'Type', 'Tokens per minute'], [['gpt-4.1-mini', 'gpt-4.1-mini', 'Global Standard', '200K'], ['embed-small', 'text-embedding-3-small', 'Standard', '350K']], 'Model deployments')], ['+ Deploy model']), 'cmd:+ Deploy model', 'Embeddings run on their own **deployment**. Open **Build ➜ Models + endpoints** and deploy a second embedding model so you can compare it with the current one.'),
      F(fp('Models + endpoints'), 'btn:Deploy', 'Pick **text-embedding-3-large**. The same app can call both deployments, so you can score the two on the same eval set before you switch.', { pane: pane('Deploy model · text-embedding-3-large', [{ f: [txt('Deployment name *', 'embed-large'), sel('Deployment type', 'Standard'), txt('Tokens per minute rate limit', '350K'), ro('Default vector size', '3,072 dimensions')] }], ['Deploy', 'Cancel']) }),
      { sc: srch('Indexes', [form([{ h: 'Field · contentVector', f: [ro('Type', 'Collection(Edm.Single)'), txt('Dimensions *', '1024', 'Must equal the size of the vectors your code asks the model for'), sel('Vector profile', 'policy-hnsw (HNSW, cosine)')] }], 'Save'), note('text-embedding-3 models can return **shorter vectors** (here 1,024 instead of 3,072). The index field must match, and every chunk and every query must use the **same model and size**.', 'warn')]), t: 'btn:Save', say: 'In the Azure portal, the index field has to match the model. A smaller **dimensions** value cuts storage and speeds search, at a small cost in recall. Switching models means **re-embedding** every chunk.' },
    ],
  },

  'mlo-optimize-hybrid': {
    title: 'Run a hybrid query with the semantic ranker',
    steps: [
      ...find('ai search', 'Azure AI Search', 'model', 'Hybrid search is one request to an index. Search for **Azure AI Search** and open the service.'),
      { sc: srch('Indexes', [tbl(['Index', 'Documents', 'Vector index size'], [['idx-policy', '412,380', '8.1 GB']], 'Indexes')]), t: 'row:idx-policy', say: 'Open the index. **Search explorer** lets you send a query and read the scores.' },
      { sc: srch('Indexes', [form([{ h: 'Search explorer · idx-policy · JSON view', f: [txt('Request body', HYBRID.replace(/\s+/g, ' ')), sel('Query type', 'Semantic'), ro('Semantic configuration', 'policy-semantic')] }], 'Search'), note('One request carries a **text query** (keyword, BM25) and a **vector query**. The two result lists are merged with **Reciprocal Rank Fusion**. `queryType: semantic` then re-ranks the top results.', 'info')]), t: 'btn:Search', say: 'Put the **text**, the **vector query** and the **semantic** settings in one request. That is hybrid search plus the semantic ranker.' },
      { sc: srch('Indexes', [tbl(['Rank', 'Document', '@search.score (RRF)', '@search.rerankerScore'], [['1', 'policy-P-4471.pdf#p1', '0.033', '3.4'], ['2', 'liability-excess.pdf#p2', '0.031', '3.1'], ['3', 'medical-cover.pdf#p7', '0.029', '2.8']], 'Results')]), t: 'row:1', say: 'The RRF score comes from rank positions in both lists, not from raw scores. The **reranker score** (0 to 4) comes from the semantic ranker. A document that ranks well in either list rises.' },
    ],
  },

  'mlo-optimize-metrics-ab': {
    title: 'Compare two evaluation runs and read the guardrails',
    steps: [
      F(fp('Evaluations', [tbl(['Run', 'Retriever', 'Data', 'Status'], [['run-baseline', 'vector only · 2,000-token chunks', 'eval-set-200', 'Completed'], ['run-candidate', 'hybrid + semantic · 512-token chunks', 'eval-set-200', 'Completed']], 'Evaluation runs')], ['Compare']), 'cmd:Compare', 'Run both retrievers over the **same** question set, then select both runs and choose **Compare**. Different questions would make the numbers meaningless.'),
      F(fp('Evaluations', [tbl(['Metric', 'run-baseline', 'run-candidate', 'Change'], [['Retrieval (1 to 5)', '3.1', '4.0', '+0.9'], ['Groundedness (1 to 5)', '3.9', '4.3', '+0.4'], ['Relevance (1 to 5)', '4.0', '4.4', '+0.4'], ['Precision@5', '0.52', '0.66', '+0.14']], 'Compare runs')]), 'row:Retrieval (1 to 5)', 'Read the **retrieval** quality first, because bad retrieval caps everything after it. Precision, recall, MRR and NDCG tell you about ranking, and the AI-assisted scores tell you about the answer.'),
      F(fp('Monitoring', [{ b: 'cards', title: 'A/B test · candidate on 10% of sessions · 7 days', items: [{ t: 'Thumbs-up rate', v: '64% vs 61%', s: 'significant (z = 4.4)', c: 'ok' }, { t: 'p95 latency', v: '2.8 s vs 2.4 s', s: 'limit +25%', c: 'warn' }, { t: 'Tokens per answer', v: '1,500 vs 2,300', s: 'cheaper', c: 'ok' }] }]), 'card:p95 latency', 'Offline scores say "promising". The **A/B test** on live traffic says "proven", if it ran long enough. Watch the **guardrails** (latency and cost) next to the user signal.') ,
    ],
  },

  'mlo-optimize-finetune': {
    title: 'Create a fine-tuning job in Foundry',
    steps: [
      F(fp('Fine-tuning', [tbl(['Job', 'Base model', 'Method', 'Status'], [], 'Fine-tuning jobs')], ['+ Fine-tune model']), 'cmd:+ Fine-tune model', 'Open **Build ➜ Fine-tuning** and start a job. The first question is the **base model** and the **method**.'),
      F(fp('Fine-tuning'), 'btn:Next', 'Pick the method that matches the problem: **Supervised** for format and tone, **Direct preference optimization** for better-versus-worse answers, **Reinforcement** for tasks a grader can score.', { pane: pane('Fine-tune model · Base model', [{ f: [sel('Base model', 'gpt-4.1-mini'), sel('Customization method', 'Supervised', 'Other options: Direct preference optimization, Reinforcement (reasoning models)'), txt('Suffix', 'policy-sft')] }], ['Next', 'Cancel']) }),
      F(fp('Fine-tuning'), 'btn:Next', 'Add the **training** file and a **validation** file. Validation data is what shows you overfitting, so don\'t skip it.', { pane: pane('Fine-tune model · Data', [{ f: [sel('Training data', 'optimize-sft-train.jsonl (340 examples)'), sel('Validation data', 'optimize-sft-valid.jsonl (60 examples)')] }], ['Next', 'Back']) }),
      F(fp('Fine-tuning'), 'btn:Submit', 'The **hyperparameters** can stay on default first. Too many epochs on a small set makes the model memorise.', { pane: pane('Fine-tune model · Hyperparameters', [{ f: [txt('Number of epochs', '3'), txt('Batch size', 'Default'), txt('Learning rate multiplier', 'Default'), txt('Seed', 'Random')] }], ['Submit', 'Back']) }),
      F(fp('Fine-tuning', [tbl(['Metric', 'Value'], [['Status', 'Succeeded'], ['Training loss', '1.42 → 0.38'], ['Validation loss', '0.41 (flat, healthy)'], ['Trained tokens', '428,400']], 'ftjob-policy-sft')]), 'row:Validation loss', 'Read **validation loss** next to training loss. If training loss keeps falling while validation loss rises, the model is memorising. Use an earlier checkpoint.'),
    ],
  },

  'mlo-optimize-synthetic': {
    title: 'Generate, filter and use synthetic training data',
    steps: [
      F(fp('Evaluations', [code(SIMULATOR, 'generate-training-data.py (illustrative)'), note('A stronger **teacher model** writes questions from real policy passages. Each example stays **grounded** in its source chunk.', 'info')]), 'menu:Fine-tuning', 'The Azure AI Evaluation **simulator** can generate questions and conversations from your own text. Use it to build a first training set when real examples are scarce.'),
      F(fp('Fine-tuning', [tbl(['Dataset', 'Rows', 'How it was made', 'Status'], [['synth-policy-v1', '600', 'teacher gpt-4.1, unfiltered', 'Not used'], ['synth-policy-v2', '617', 'teacher + dedupe + judge score + PII masked + 30% real', 'Ready']], 'Datasets')]), 'row:synth-policy-v2', 'Version the datasets like code. **v2** removed duplicates and weak answers, masked personal data and mixed in real examples.'),
      F(fp('Fine-tuning', [form([{ h: 'Fine-tune model · Data', f: [sel('Training data', 'synth-policy-v2 (617 examples)'), sel('Validation data', 'real-policy-valid (60 real examples)', 'Real, human-checked, never generated')] }], 'Submit')]), 'btn:Submit', 'Train on the cleaned set, and **validate on real examples only**. Otherwise the score only tells you the student can copy the teacher.'),
    ],
  },

  'mlo-optimize-promote': {
    title: 'Deploy, monitor and promote a fine-tuned model',
    steps: [
      F(fp('Fine-tuning', [tbl(['Job', 'Base model', 'Method', 'Status'], [['ftjob-policy-sft-v3', 'gpt-4.1-mini', 'Supervised', 'Succeeded']], 'Fine-tuning jobs')]), 'row:ftjob-policy-sft-v3', 'Open the finished job. A fine-tuned model isn\'t usable until you **deploy** it.'),
      F(fp('Fine-tuning', [tbl(['Checkpoint', 'Epoch', 'Validation loss'], [['ckpt-1', '1', '0.52'], ['ckpt-2', '2', '0.43'], ['ckpt-3 (final)', '3', '0.41']], 'Checkpoints')], ['Deploy']), 'cmd:Deploy', 'Each epoch saves a **checkpoint**. If the last one overfit, you can deploy an earlier one. Compare every candidate with the **base model** on the same test set before it goes near production.'),
      F(fp('Fine-tuning'), 'btn:Deploy', 'Give the deployment a clear name and version. A fine-tuned deployment has an **hourly hosting charge** on top of token usage, so delete deployments you no longer need.', { pane: pane('Deploy fine-tuned model', [{ f: [txt('Deployment name *', 'contoso-policy-ft-v3'), sel('Deployment type', 'Standard'), txt('Tokens per minute rate limit', '100K')] }], ['Deploy', 'Cancel']) }),
      F(fp('Monitoring', [{ b: 'cards', title: 'contoso-policy-ft-v3 · last 7 days', items: [{ t: 'Groundedness', v: '3.7', s: 'alert below 4.0', c: 'bad' }, { t: 'Median latency', v: '1.2 s', s: 'base 1.9 s', c: 'ok' }, { t: 'Tokens per request', v: '900', s: 'base 2,400', c: 'ok' }] }, note('Groundedness has been under 4.0 for three days after the policy documents changed. Roll back to the previous model and refresh the training data.', 'warn')], ['New alert rule']), 'cmd:New alert rule', 'Watch quality **and** cost. When a score stays under its threshold, an **alert rule** with an action group starts the rollback instead of waiting for a person to notice.'),
    ],
  },
};
