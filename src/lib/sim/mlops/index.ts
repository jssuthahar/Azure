/**
 * AI-300 MLOps and GenAIOps commands for the simulated Cloud Shell. cli.ts
 * asks these modules first; each returns null for anything it doesn't handle.
 *
 * Who owns which commands (no two areas may claim the same path):
 *   infra    az ml workspace|datastore|compute|data|environment|component|registry, az deployment group (ML Bicep), gh/git for ML repos
 *   train    az ml job (command, sweep, automl, pipeline, distributed), mlflow …, python train*.py
 *   deploy   az ml model, az ml online-endpoint|online-deployment|batch-endpoint|batch-deployment, az ml schedule (monitors)
 *   genaiops az cognitiveservices …, az ml (Foundry hub/project) connection, foundry-infra Bicep, prompt files in git
 *   quality  python evaluate*.py, az monitor app-insights (GenAI traces), evaluation and token/cost reports
 *   optimize python rag_*.py / search tuning, fine-tuning jobs and synthetic data scripts
 */
import type { World } from '../world';
import type { AdminOut } from '../admin/kit';
import * as infra from './infra';
import * as train from './train';
import * as deploy from './deploy';
import * as genaiops from './genaiops';
import * as quality from './quality';
import * as optimize from './optimize';

const AREAS = [infra, train, deploy, genaiops, quality, optimize];
export function az(tokens: string[], w: World): AdminOut | null {
  for (const a of AREAS) { const r = a.az(tokens, w); if (r) return r; }
  return null;
}
export function shell(tokens: string[], w: World): AdminOut | null {
  for (const a of AREAS) { const r = a.shell(tokens, w); if (r) return r; }
  return null;
}
export const COMPLETIONS = AREAS.flatMap((a) => a.COMPLETIONS);
