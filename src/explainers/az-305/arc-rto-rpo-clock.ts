import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-rto-rpo-clock', lesson: 'design-recovery-objectives-and-site-recovery',
  main: 'Two clocks <em>start at the crash.</em>', sub: 'RPO looks back, RTO looks forward.',
  summary: 'At noon a datacenter fails. RPO measures back to the last good copy and RTO measures forward to when users work again. Azure Backup gives hours, Azure Site Recovery replicates VMs and gives minutes, and a running second deployment gives almost none.',
  nodes: { last: 'clock|Last good copy|11:45|0,0', boom: 'fire|Crash|12:00|1,0', back: 'check|Working again|14:00|2,0', bk: 'disk|Azure Backup|hours, low cost|0,2', asr: 'layers|Site Recovery|minutes, medium cost|1,2', aa: 'bolt|Second live copy|seconds, high cost|2,2', on: 'building|On-premises|VMware, Hyper-V|0,1', own: 'user|Business owner|names the numbers|1,1', dr: 'gear|Test failover|practise it|2,1' },
  steps: [
    { title: 'Twelve o\'clock', key: 'Twelve', desc: 'Everything stops. Two questions matter.', status: 'incident at 12:00', say: "At twelve o'clock, the datacenter goes dark. From this moment, two questions matter: how much did we lose, and how long until we're back?", on: 'boom', down: 'boom' },
    { title: 'RPO looks back', key: 'RPO', desc: 'The time between the last good copy and the crash.', status: 'RPO = 15 minutes of data', say: "Look back first. The last good copy was made at eleven forty five, so fifteen minutes of orders are gone. That's the recovery point: how much data you can lose.", on: 'last', warn: 'last', send: ['boom>last 15 min lost!warn'] },
    { title: 'RTO looks forward', key: 'RTO', desc: 'The time from the crash until people can work.', status: 'RTO = 2 hours down', say: "Now look forward. People can work again at two o'clock, so you were down for two hours. That's the recovery time: how long you can be down.", on: 'back', ok: 'back', send: ['boom>back 2 hours!warn'] },
    { title: 'The business sets them', key: 'business', desc: 'Ask what an hour of downtime and an hour of lost data cost.', status: 'numbers first, products second', say: "These numbers don't come from IT. Ask the business owner what an hour down really costs. Payroll may accept a day. The web shop may not accept five minutes.", on: 'own', hot: 'own', send: ['own>last RPO', 'own>back RTO'] },
    { title: 'Then buy just enough', key: 'just enough', desc: 'Backup, Site Recovery or a second live deployment.', status: 'hours · minutes · seconds', say: "Then pick the cheapest design that meets both. Hours is fine? Azure Backup. Minutes? Azure Site Recovery keeps copies in another region. Almost nothing? Run a second live copy.", on: 'bk asr aa', hot: 'asr', tag: { bk: 'low cost!ok', asr: 'medium!warn', aa: 'high cost!bad' } },
    { title: 'It covers on-premises too', key: 'on-premises', desc: 'Site Recovery can replicate on-premises servers to Azure. Test it regularly.', status: 'test failover · no impact', say: "Site Recovery also protects servers in your own building by copying them to Azure. And practise with a test failover, because a plan nobody has tried is only a hope.", on: 'on dr', ok: 'dr', send: ['on>asr replicate!ok', 'dr>asr rehearse!ok'] },
  ],
  end: ['Back is data, forward is time', 'RPO: how much you lose. RTO: how long you are down. Choose the cheapest design that meets both.'],
});
