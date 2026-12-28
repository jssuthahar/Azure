import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-vm-fleet', lesson: 'design-virtual-machine-solution',
  main: 'Not one big server. <em>A fleet.</em>', sub: 'Sizes, scale sets, zones and three ways to pay less.',
  summary: 'A single oversized VM is replaced by a Flexible scale set over three zones. Size families match the workload, a load balancer spreads requests, and reservations, savings plans and Spot cut the cost. Dedicated Host is only for single-customer hardware.',
  nodes: { job: 'file|The workload|what does it need?|0,0', fam: 'cpu|Size family|D, E, F, L or N|1,0', ss: 'scale|Flexible scale set|grows and heals|2,0', z1: 'server|VM|zone 1|0,1', z2: 'server|VM|zone 2|1,1', z3: 'server|VM|zone 3|2,1', res: 'coin|Reservation|steady work|0,2', spot: 'bolt|Spot VMs|can be taken back|1,2', host: 'lock|Dedicated Host|your own hardware|2,2' },
  frames: ['One region|0,1,2,1'],
  steps: [
    { title: 'Read the workload', key: 'workload', desc: 'Memory, processor, disk or graphics?', status: 'what runs out first?', say: "Before you pick a size, ask what this workload runs out of first. Is it memory, processor, disk or graphics power?", on: 'job', hot: 'job' },
    { title: 'Letters tell you a lot', key: 'Letters', desc: 'D general, E memory, F compute, L storage, N GPU.', status: 'D · E · F · L · N', say: "Size families have letters. D is for general work, E has more memory for databases, F is for compute, L for fast storage, and N comes with a GPU.", on: 'fam', hot: 'fam', send: ['job>fam lots of memory', 'fam>job choose E!ok'] },
    { title: 'Three small beat one big', key: 'Three small', desc: 'A Flexible scale set spreads machines over zones.', status: 'Flexible orchestration · 3 zones', say: "Don't buy one giant machine. Put a few smaller ones in a scale set with Flexible orchestration, across three zones. Losing one is no longer a disaster.", on: 'ss z1 z2 z3', ok: 'z1 z2 z3', send: ['fam>ss use this size!ok'] },
    { title: 'Pay less for steady work', key: 'steady work', desc: 'Reservations or savings plans for machines that always run.', status: 'reservation or savings plan', say: "Some machines run day and night. Commit to one or three years with a reservation or a savings plan, and the price drops a lot.", on: 'res', ok: 'res', send: ['res>z1 always on!ok'] },
    { title: 'Pay even less, with a catch', key: 'a catch', desc: 'Spot capacity is cheap, but Azure can take it back.', status: 'Spot · 30 seconds of notice', say: "Spot machines are cheaper still, but Azure can take them back with about thirty seconds of notice. They're good for work you can restart, and never for the checkout.", on: 'spot', warn: 'spot', send: ['spot>z2 batch work!warn'], tag: { spot: 'can vanish!warn' } },
    { title: 'Only if a rule says so', key: 'a rule', desc: 'Azure Dedicated Host gives you a physical server of your own.', status: 'Azure Dedicated Host', say: "One last option. If a rule or a licence says that nobody else may share the hardware, use Azure Dedicated Host. If nothing says so, skip it.", on: 'host', hot: 'host', tag: { host: 'rare!warn' } },
  ],
  end: ['Right letter, several machines, fair price', 'Flexible scale set across zones, reservations for steady work, Spot for work you can restart.'],
});
