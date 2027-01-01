/** Special behaviour for Azure SQL: sign-in, firewall rules, serverless limits and a connection test. */
import { type Handler, type Result } from '../engine';
import { ipNum } from '../net';

const no = (text: string, field: string): Result => ({ ok: false, title: 'Not allowed', text, data: { field } });
const num = (ip: string) => ipNum(ip) ?? -1;
/** Made-up places from address ranges reserved for examples. */
const FROM: Record<string, { ip: string; name: string }> = { office: { ip: '203.0.113.25', name: 'The office computer' }, home: { ip: '198.51.100.7', name: 'The home computer' }, azure: { ip: '', name: 'The app in Azure' } };

export const check: Handler = ({ params }) => { if (params.adOnly !== true) return no('This simulator offers Microsoft Entra sign-in only, so that you never type a password here.', 'adOnly'); };
export const databaseGuard: Handler = ({ params }) => {
  const d = Number(params.autoPause);
  if (params.size === 'GP_S_Gen5_1' && d !== -1 && (d < 15 || d > 10080)) return no('Auto-pause takes 15 to 10080 minutes, or -1 to turn it off.', 'autoPause');
};
export const ruleGuard: Handler = ({ params }) => {
  for (const k of ['start', 'end']) if (ipNum(String(params[k])) === null) return no(`'${params[k]}' isn't an IP address, such as 203.0.113.25.`, k);
  if (num(String(params.start)) > num(String(params.end))) return no('The start address must not be higher than the end address.', 'end');
};
export const connect: Handler = ({ res, params }) => {
  const from = FROM[String(params.from)] ?? FROM.office, db = String(params.database ?? ''), who = String(params.who ?? '');
  const bad = (code: string | undefined, text: string, why: string): Result => ({ ok: false, title: code ? `Error ${code}` : 'No connection', text, code, data: { why, connected: false, rulesLeft: res.children.filter((c) => c.def === 'firewall-rule').length } });
  if (res.props.publicNetwork !== true) return bad('47073', `${res.name} doesn't accept connections over the public network.`, 'Public network access is off, so only private links work. Firewall rules have no effect.');
  const rules = res.children.filter((c) => c.def === 'firewall-rule'), zero = (c: { props: Record<string, unknown> }) => c.props.start === '0.0.0.0' && c.props.end === '0.0.0.0';
  const rule = rules.find((c) => (from.ip ? !zero(c) && num(String(c.props.start)) <= num(from.ip) && num(from.ip) <= num(String(c.props.end)) : zero(c)));
  if (!rule) return bad('40615', `Cannot connect to ${res.name}.`, from.ip ? `${from.name} has the address ${from.ip}, and no firewall rule covers it.` : 'Azure services need the rule 0.0.0.0 to 0.0.0.0, which stands for "Allow Azure services".');
  if (who !== res.props.admin) return bad('18456', `Login failed for user '${who}'.`, `The firewall let you in, but only the Entra admin ${res.props.admin} can sign in here.`);
  if (!res.children.some((c) => c.def === 'database' && c.name === db)) return bad(undefined, db ? `There is no database named '${db}'.` : `${res.name} has no database yet.`, 'The server answers, but it holds no data by itself. Add a database.');
  return { ok: true, title: 'Connected', text: `${who} is signed in to ${db}.`, data: { connected: true, rule: rule.name, why: `The rule ${rule.name} lets ${from.ip ? from.ip : 'Azure services'} in, and the account may sign in.` } };
};
/** For labs: minutes until a serverless database pauses. */
export const pausesAfter: Handler = ({ res, params }) => { const d = res.children.find((c) => c.def === 'database' && c.name === params.database), on = d?.props.size === 'GP_S_Gen5_1' && Number(d.props.autoPause) > 0; return { ok: on, title: '', text: '', data: { minutes: on ? Number(d!.props.autoPause) : 0 } }; };
