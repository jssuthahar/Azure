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
  [`${CF}agent-mode-mcp-and-subagents`]: { scene: 'gh300-a/gh300-agent-loop', caption: 'Agent mode plans, edits files, runs the tests and keeps fixing until they pass.' },
  [`${CF}audit-log-and-seats-api`]: { scene: 'gh300-a/gh300-seats-cards', caption: 'The audit log records who got a seat and when; the seats API manages them from scripts.' },
  [`${CF}copilot-chat-commands-and-limits`]: { scene: 'gh300-a/gh300-slash-commands', caption: 'Slash commands say which job you want: explain, write tests, or fix.' },
  [`${CF}copilot-cli-install-and-commands`]: { scene: 'gh300-a/gh300-cli-setup', caption: 'Install, sign in with a device code, trust the folder, then ask in plain words.' },
  [`${CF}copilot-cli-sessions-and-scripts`]: { scene: 'gh300-a/gh300-cli-modes', caption: 'A session is a conversation; -p runs one job from a script with only the tools you allow.' },
  [`${CF}copilot-code-review`]: { scene: 'gh300-a/gh300-review-notes', caption: 'Copilot leaves review comments with suggested changes you can apply in one click.' },
  [`${CF}copilot-plans`]: { scene: 'gh300-a/gh300-plans-gym', caption: 'Free, Pro and Pro+ for individuals; Business and Enterprise add company controls.' },
  [`${CF}custom-instructions-and-prompt-files`]: { scene: 'gh300-a/gh300-instructions-poster', caption: 'Repository instructions are a poster Copilot follows on every request.' },
  [`${CF}enable-copilot-in-the-ide`]: { scene: 'gh300-a/gh300-ide-setup', caption: 'Install the extension, sign in, and check the status bar icon.' },
  [`${CF}inline-suggestions-chat-and-modes`]: { scene: 'gh300-a/gh300-ghost-text', caption: 'Pause and Copilot suggests the rest in ghost text; Tab accepts it.' },
  [`${CF}organization-policies`]: { scene: 'gh300-a/gh300-policy-office', caption: 'An enterprise policy is enforced on every organisation below it.' },
  [`${CF}spaces-spark-and-pr-summaries`]: { scene: 'gh300-a/gh300-pr-summary', caption: 'Copilot writes the PR summary: what changed, where, and why.' },

  /* --------------------------------------------- data and architecture */
  [`${DA}copilot-data-flow`]: { scene: 'gh300-b/gh300-data-flow', caption: 'Only the prompt travels, through GitHub\'s proxy to the model and back as a suggestion.' },
  [`${DA}prompt-building-and-context`]: { scene: 'gh300-b/gh300-context-backpack', caption: 'A limited context window gets the most useful code: your file, near the cursor, open tabs.' },
  [`${DA}proxy-filtering-and-post-processing`]: { scene: 'gh300-b/gh300-proxy-filter', caption: 'The proxy filters prompts and suggestions: secrets and tricks are removed.' },
  [`${DA}suggestion-lifecycle-and-limits`]: { scene: 'gh300-b/gh300-suggestion-life', caption: 'You type, context is sent, ghost text appears, and you accept or ignore it.' },

  /* ------------------------------------------- developer productivity */
  [`${DP}generate-refactor-and-document`]: { scene: 'gh300-b/gh300-refactor-tidy', caption: 'Same behaviour, cleaner code, and /doc writes the documentation.' },
  [`${DP}sample-data-and-legacy-code`]: { scene: 'gh300-b/gh300-legacy-recipe', caption: 'Pin down the old behaviour with tests, then modernise until the same tests pass.' },
  [`${DP}security-and-performance-fixes`]: { scene: 'gh300-b/gh300-sql-fix', caption: 'Copilot spots SQL injection and swaps in a parameterised query.' },
  [`${DP}unit-and-integration-tests`]: { scene: 'gh300-b/gh300-edge-tests', caption: 'Ask for edge cases too; that is where the bugs hide.' },

  /* ------------------------------------------ privacy and safeguards */
  [`${PS}content-exclusions`]: { scene: 'gh300-b/gh300-exclusion-diary', caption: 'Excluded files are never sent to Copilot as context.' },
  [`${PS}output-ownership-and-limits`]: { scene: 'gh300-b/gh300-own-it', caption: 'You own what you accept: review, test and check it like your own work.' },
  [`${PS}public-code-filter-and-references`]: { scene: 'gh300-b/gh300-public-filter', caption: 'Block suggestions that match public code, or allow them with the source and licence shown.' },
  [`${PS}troubleshoot-copilot`]: { scene: 'gh300-b/gh300-torch-check', caption: 'Check in order: status, seat, exclusions, then the logs.' },

  /* ---------------------------------------------- prompt engineering */
  [`${PE}prompt-engineering-and-chat-history`]: { scene: 'gh300-b/gh300-chat-notebook', caption: 'History keeps follow-ups in context; keep each request single, specific and short.' },
  [`${PE}prompt-structure-and-context`]: { scene: 'gh300-b/gh300-prompt-drawing', caption: 'Say the goal, give context and constraints, and you get what you meant.' },
  [`${PE}zero-shot-and-few-shot-prompting`]: { scene: 'gh300-b/gh300-few-shot', caption: 'Examples in the prompt make the answer follow your style.' },

  /* --------------------------------------------------- responsible AI */
  [`${RA}generative-ai-risks-and-limitations`]: { scene: 'gh300-b/gh300-hallucination', caption: 'Models can invent things that sound right; check before you trust them.' },
  [`${RA}responsible-ai-principles`]: { scene: 'gh300-b/gh300-rai-principles', caption: 'Responsible AI principles apply to coding assistants too.' },
  [`${RA}validate-copilot-output`]: { scene: 'gh300-b/gh300-validate', caption: 'Read it, test it, scan it, then merge.' },
};
