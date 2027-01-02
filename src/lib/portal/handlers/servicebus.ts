/** Special behaviour for Service Bus: tiers, copies for subscriptions, and dead letters. */
import { eq, type Handler, type Result } from '../engine';

const no = (text: string, field: string): Result => ({ ok: false, title: 'Not allowed', text, data: { field } });
const missing = (kind: string, name: unknown): Result => ({ ok: false, title: 'Not found', text: `There is no ${kind} '${name ?? ''}'.`, data: { why: `Look at the list of ${kind}s in this namespace.` } });

export const check: Handler = ({ res, params }) => {
  if (params.sku === 'Basic' && res.children.some((c) => c.def === 'topic')) return no('This namespace has topics, and Basic has only queues. Delete the topics first.', 'sku');
};
/** Topics hold subscriptions, so only queues have a delivery count of their own. */
export const entityGuard: Handler = ({ res, params }) => {
  if (params.maxDelivery === undefined && res.props.sku === 'Basic') return no('The Basic tier has no topics. Change the namespace to Standard first.', 'name');
};
export const publish: Handler = ({ res, params }) => {
  const t = res.children.find((c) => c.def === 'topic' && eq(c.name, String(params.topic ?? ''))); if (!t) return missing('topic', params.topic);
  const l = t.children.map((c) => c.name).sort();
  return l.length
    ? { ok: true, title: `${l.length} ${l.length === 1 ? 'copy' : 'copies'} delivered`, text: `Sent once to ${t.name}. Received by: ${l.join(', ')}.`, data: { copies: l.length, who: l.join(','), why: 'Each subscription has its own copy, so one slow team never holds up another.' } }
    : { ok: false, title: 'Nobody got it', text: `${t.name} has no subscription, so the message is gone.`, data: { copies: 0, who: '', why: 'A topic keeps nothing itself. Add a subscription for each app that should listen.' } };
};
/** The app fails until try number `tries`. */
export const process: Handler = ({ res, params }) => {
  const q = res.children.find((c) => c.def === 'queue' && eq(c.name, String(params.queue ?? ''))); if (!q) return missing('queue', params.queue);
  const tries = Math.max(1, Number(params.tries) || 1), max = Number(q.props.maxDelivery), ok = tries <= max;
  return ok
    ? { ok, title: 'Message processed', text: `It worked on try ${tries} of ${max}.`, data: { deadLetter: false, why: 'After each failure, Service Bus handed the message out again.' } }
    : { ok, title: 'Moved to the dead-letter queue', text: `The message failed ${max} time${max === 1 ? '' : 's'} and was set aside. Reason: MaxDeliveryCountExceeded.`, data: { deadLetter: true, why: `The app needs ${tries} tries and the queue allows ${max}. Messages in the dead-letter queue stay there until someone reads them.` } };
};
