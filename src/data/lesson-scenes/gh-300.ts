import type { SceneSpec } from '@msdevbuild/config/scenes';

/** GH-300: one scene per lesson (see az-900.ts for how they are shown). */
const CF = 'gh-300/copilot-features/';
const DA = 'gh-300/data-and-architecture/';
const DP = 'gh-300/developer-productivity/';
const PS = 'gh-300/privacy-and-safeguards/';
const PE = 'gh-300/prompt-engineering/';
const RA = 'gh-300/responsible-ai/';

export const GH300_SCENES: Record<string, SceneSpec> = {
  /* ------------------------------------------------- Copilot features */
  [`${CF}agent-mode-mcp-and-subagents`]: { template: 'flow', data: { steps: ['Plan', 'Edit files', 'Run tests', 'Fix and repeat'], item: 'task' }, caption: 'Agent mode plans, edits files, runs tools and keeps going until the task is done.' },
  [`${CF}audit-log-and-seats-api`]: { template: 'checklist', data: { title: 'Audit log', items: ['Seat added: ana', 'Policy changed', 'Seat removed: ben'] }, caption: 'The audit log records who changed Copilot seats and settings, and when.' },
  [`${CF}copilot-chat-commands-and-limits`]: { template: 'router', data: { hub: 'Copilot Chat', targets: ['/explain', '/tests', '/fix'], tags: ['What does it do?', 'Write tests', 'Fix the bug'] }, caption: 'Slash commands tell Chat exactly which job you want.' },
  [`${CF}copilot-cli-install-and-commands`]: { template: 'flow', data: { steps: ['Install', 'Sign in', 'Trust folder', 'Ask'], item: 'copilot' }, caption: 'Install the CLI, sign in, trust the folder, then ask in the terminal.' },
  [`${CF}copilot-cli-sessions-and-scripts`]: { template: 'compare', data: { a: { title: 'Interactive', note: 'Chat back and forth in a session.' }, b: { title: 'Programmatic', note: 'One prompt from a script with -p.' }, pick: 'none' }, caption: 'Chat interactively, or run one prompt from a script with the tools you allow.' },
  [`${CF}copilot-code-review`]: { template: 'flow', data: { steps: ['Open PR', 'Copilot reviews', 'Apply suggestions'], item: 'PR #42' }, caption: 'Copilot reviews a pull request and leaves comments and suggested changes.' },
  [`${CF}copilot-plans`]: { template: 'stack', data: { title: 'Copilot plans', layers: ['Enterprise', 'Business', 'Pro / Pro+', 'Free'] }, caption: 'Free and Pro for individuals; Business and Enterprise add organisation controls.' },
  [`${CF}custom-instructions-and-prompt-files`]: { template: 'store', data: { box: '.github/copilot-instructions.md', item: 'Use pytest', op: 'put' }, caption: 'Repository instructions tell Copilot your rules on every request.' },
  [`${CF}enable-copilot-in-the-ide`]: { template: 'flow', data: { steps: ['Install extension', 'Sign in to GitHub', 'Status icon ready'], item: 'VS Code' }, caption: 'Install the extension, sign in, and check the Copilot status icon.' },
  [`${CF}inline-suggestions-chat-and-modes`]: { template: 'compare', data: { a: { title: 'Inline suggestion', note: 'Grey text as you type. Tab to accept.' }, b: { title: 'Agent mode', note: 'Plans and edits many files for you.' }, pick: 'none' }, caption: 'From small inline suggestions to agent mode doing a whole task.' },
  [`${CF}organization-policies`]: { template: 'stack', data: { title: 'Who sets the rule', layers: ['Enterprise policy', 'Organization policy', 'Your settings'] }, caption: 'An enterprise policy overrides the organisation, which overrides the user.' },
  [`${CF}spaces-spark-and-pr-summaries`]: { template: 'flow', data: { steps: ['Pull request', 'Copilot summary', 'Reviewers read it'], item: 'PR' }, caption: 'Copilot writes a pull request summary so reviewers know what changed.' },

  /* --------------------------------------------- data and architecture */
  [`${DA}copilot-data-flow`]: { template: 'flow', data: { steps: ['Your editor', 'Copilot proxy', 'Model', 'Suggestion'], item: 'prompt' }, caption: 'A prompt goes through GitHub\'s proxy to the model, and the suggestion comes back.' },
  [`${DA}prompt-building-and-context`]: { template: 'stack', data: { title: 'Prompt built from', layers: ['Your question', 'Open file + cursor', 'Neighbouring tabs'] }, caption: 'Copilot fills a limited context window with the most useful nearby code.' },
  [`${DA}proxy-filtering-and-post-processing`]: { template: 'gate', data: { gate: 'Proxy filter', good: 'Clean suggestion', bad: 'Secret or toxic', target: 'Your editor' }, caption: 'The proxy filters prompts and suggestions before they reach you.' },
  [`${DA}suggestion-lifecycle-and-limits`]: { template: 'flow', data: { steps: ['You type', 'Ghost text', 'Tab to accept'], item: 'def add(' }, caption: 'Copilot reads context, shows ghost text, and you decide whether to accept.' },

  /* ------------------------------------------- developer productivity */
  [`${DP}generate-refactor-and-document`]: { template: 'flow', data: { steps: ['Messy function', 'Refactor', 'Add /doc comments'], item: 'code' }, caption: 'Ask Copilot to tidy code and write its documentation.' },
  [`${DP}sample-data-and-legacy-code`]: { template: 'flow', data: { steps: ['Old code', 'Tests first', 'Modernise'], item: 'COBOL' }, caption: 'Pin down behaviour with tests, then let Copilot help modernise the code.' },
  [`${DP}security-and-performance-fixes`]: { template: 'lever', data: { machine: 'Fix with Copilot', from: '"SELECT … " + name', to: 'Parameterised query' }, caption: 'Copilot can spot SQL injection and swap it for a parameterised query.' },
  [`${DP}unit-and-integration-tests`]: { template: 'checklist', data: { title: 'Tests for add()', items: ['Normal numbers', 'Zero', 'Negative numbers', 'Very large numbers'] }, caption: 'Ask for edge cases too, not only the happy path.' },

  /* ------------------------------------------ privacy and safeguards */
  [`${PS}content-exclusions`]: { template: 'gate', data: { gate: 'Content exclusion', good: 'src/app.py', bad: 'secrets/*.env', target: 'Copilot context' }, caption: 'Excluded files are never sent to Copilot as context.' },
  [`${PS}output-ownership-and-limits`]: { template: 'checklist', data: { title: 'You are responsible', items: ['Review the code', 'Test it', 'Check licences'] }, caption: 'You own what you accept from Copilot, so review and test it like your own.' },
  [`${PS}public-code-filter-and-references`]: { template: 'compare', data: { a: { title: 'Block', note: 'Hide suggestions that match public code.' }, b: { title: 'Allow + reference', note: 'Show them, with the source and licence.' }, pick: 'none' }, caption: 'Block matching suggestions, or allow them and see where they came from.' },
  [`${PS}troubleshoot-copilot`]: { template: 'checklist', data: { title: 'No suggestions?', items: ['Status icon on?', 'Seat assigned?', 'File excluded?', 'Check the logs'] }, caption: 'Check in order: status, seat, exclusions, then the logs.' },

  /* ---------------------------------------------- prompt engineering */
  [`${PE}prompt-engineering-and-chat-history`]: { template: 'checklist', data: { title: 'The 4 S\'s', items: ['Single task', 'Specific', 'Short', 'Surround with context'] }, caption: 'One clear, specific, short request with the right context gets better answers.' },
  [`${PE}prompt-structure-and-context`]: { template: 'stack', data: { title: 'A good prompt', layers: ['Goal', 'Context', 'Constraints', 'Example'] }, caption: 'Say the goal, give context, set constraints, and show an example.' },
  [`${PE}zero-shot-and-few-shot-prompting`]: { template: 'compare', data: { a: { title: 'Zero-shot', note: 'Just the request, no examples.' }, b: { title: 'Few-shot', note: 'Show 2-3 examples of the pattern.' }, pick: 'b', verdict: 'Examples = consistency' }, caption: 'Few-shot prompts show examples, so the answer follows your pattern.' },

  /* --------------------------------------------------- responsible AI */
  [`${RA}generative-ai-risks-and-limitations`]: { template: 'gate', data: { gate: 'You check it', good: 'Correct code', bad: 'Made-up API', target: 'Your repo' }, caption: 'Models can hallucinate, so check suggestions before you trust them.' },
  [`${RA}responsible-ai-principles`]: { template: 'checklist', data: { title: 'Responsible AI', items: ['Fair', 'Reliable and safe', 'Private and secure', 'Transparent, accountable'] }, caption: 'The responsible AI principles apply to AI coding tools too.' },
  [`${RA}validate-copilot-output`]: { template: 'flow', data: { steps: ['Read it', 'Test it', 'Scan it', 'Merge'], item: 'suggestion' }, caption: 'Read, test and scan Copilot\'s code before it reaches main.' },
};
