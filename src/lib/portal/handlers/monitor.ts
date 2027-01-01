/** Special behaviour for Azure Monitor: who gets told, and whether a rule would fire. */
import { type Handler, type Result } from '../engine';

const no = (text: string, field: string): Result => ({ ok: false, title: 'Not allowed', text, data: { field } });
const MIN: Record<string, number> = { '1m': 1, '5m': 5, '15m': 15, '30m': 30, '1h': 60 };
/** A quiet VM, in percent. */
const IDLE = 5;

export const groupCheck: Handler = ({ params }) => { if (!params.email !== !params.emailName) return no('A receiver needs a name and an address.', params.email ? 'emailName' : 'email'); };
/** Azure shows a short name in messages. Without one, the start of the name is used here. */
export const groupCreate: Handler = ({ res }) => { if (!res.props.shortName) res.props.shortName = res.name.slice(0, 12); };
export const alertCheck: Handler = ({ params }) => { if (MIN[String(params.window)] < MIN[String(params.frequency)]) return no('The lookback period can\'t be shorter than the time between two checks.', 'window'); };

/** Puts a VM under load for a while and asks: does the rule fire, and who hears about it? */
export const simulate: Handler = ({ engine: e, res, params }) => {
  const cpu = Math.min(100, Math.max(0, Number(params.cpu) || 0)), mins = Math.max(0, Number(params.minutes) || 0), p = res.props, vm = e.find('virtual-machine', String(p.scope), res.group) ?? e.find('virtual-machine', String(p.scope));
  const quiet = (text: string, why: string): Result => ({ ok: false, title: 'No alert', text, data: { fires: false, notified: false, why } });
  if (!vm) return quiet(`The VM ${p.scope} doesn't exist any more.`, 'The rule watches something that is gone.');
  if (p.enabled !== true) return quiet('The rule is disabled.', 'A disabled rule checks nothing.');
  if (vm.state !== 'running') return quiet(`${vm.name} isn't running.`, 'A VM that is off reports no CPU, so there is nothing to compare.');
  const w = MIN[String(p.window)], busy = Math.min(mins, w), value = p.aggregation === 'max' ? (busy ? Math.max(cpu, IDLE) : IDLE) : p.aggregation === 'min' ? (busy >= w ? cpu : Math.min(cpu, IDLE)) : Math.round((cpu * busy + IDLE * (w - busy)) / w);
  const t = Number(p.threshold), hit = p.operator === '>' ? value > t : p.operator === '>=' ? value >= t : p.operator === '<' ? value < t : value <= t;
  const sum = `Over the last ${p.window}, the ${p.aggregation === 'avg' ? 'average' : p.aggregation === 'max' ? 'highest value' : 'lowest value'} is ${value}%. The rule asks for ${p.operator} ${t}%.`;
  if (!hit) return quiet(sum, busy < w && p.aggregation === 'avg' && cpu > t ? 'The peak is shorter than the lookback period, so the quiet minutes pull the average down.' : 'The condition isn\'t met.');
  const g = p.actionGroup ? e.find('action-group', String(p.actionGroup), res.group) ?? e.find('action-group', String(p.actionGroup)) : undefined, to = String(g?.props.email ?? '');
  return { ok: !!to, title: to ? 'Alert fired' : 'Alert fired, nobody told', text: sum, data: { fires: true, notified: !!to, severity: Number(p.severity), why: to ? `${g!.name} sends an email to ${to}. Here, nothing is really sent.` : g ? `${g.name} has no receiver.` : 'The rule has no action group, so it only shows in the portal.' } };
};
