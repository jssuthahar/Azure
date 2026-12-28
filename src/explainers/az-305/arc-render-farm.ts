import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-render-farm', lesson: 'design-batch-processing-solution',
  main: 'Ten thousand frames <em>before breakfast.</em>', sub: 'Pools, jobs, tasks, Spot nodes and autoscale.',
  summary: 'A studio must render 10,000 frames overnight. Azure Batch uses a pool of nodes, a job and many tasks. A few dedicated nodes and many Spot nodes keep cost low, a lost node\'s task runs again, and autoscale shrinks the pool to zero when the queue is empty.',
  nodes: { st: 'image|Film studio|10,000 frames|0,0', job: 'file|Job|a list of tasks|1,0', out: 'disk|Finished frames|in storage|2,0', q: 'layers|Task queue|10,000 waiting|1,1', d1: 'server|Dedicated node|always there|0,2', s1: 'bolt|Spot nodes|cheap, may vanish|1,2', s2: 'bolt|More Spot nodes|cheap, may vanish|2,2', as: 'scale|Autoscale formula|follows the queue|2,1', sm: 'clock|Small scheduled job|five minutes a day|0,1' },
  frames: ['Pool|0,2,2,2'],
  steps: [
    { title: 'Too much for one machine', key: 'one machine', desc: 'Each frame can be rendered on its own, so the work can be split.', status: '10,000 frames × 3 min', say: "A film studio has ten thousand frames to render by morning. One machine would need three weeks. But every frame is separate, so many machines can share the work.", on: 'st', warn: 'st' },
    { title: 'A job full of tasks', key: 'tasks', desc: 'One job, one task per frame.', status: 'job → 10,000 tasks', say: "In Azure Batch, you create one job and give it ten thousand tasks, one for each frame. They wait in line until a machine is free.", on: 'job q', send: ['st>job submit', 'job>q 10,000 tasks'] },
    { title: 'A pool to do the work', key: 'pool', desc: 'Nodes take the next task as soon as they are free.', status: 'pool: dedicated + Spot', say: "The machines form a pool. Keep a few dedicated nodes that are always there, and add lots of cheap Spot nodes. Each one takes a task, finishes it and takes the next.", on: 'd1 s1 s2 out', ok: 'out', send: ['q>s1 frame 1', 'q>s2 frame 2', 's2>out done!ok'] },
    { title: 'A Spot node vanishes', key: 'vanishes', desc: 'Its task goes back in the queue. Make tasks safe to run twice.', status: 'node lost → task runs again', say: "Azure takes back one of the Spot nodes in the middle of a frame. That's fine. The task goes back in line and runs again, as long as running it twice does no harm.", down: 's1', ok: 'd1', send: ['s1>q frame 812!bad', 'q>d1 try again!ok'], tag: { s1: 'taken back!bad' } },
    { title: 'Shrink to nothing', key: 'nothing', desc: 'An autoscale formula grows and shrinks the pool with the queue.', status: 'queue empty → 0 nodes', say: "By six o'clock the line is empty. The autoscale formula sees that and shrinks the pool to zero, so you stop paying while everybody has breakfast.", on: 'as', note: { q: 'empty' }, dim: 'd1 s1 s2', ok: 'out as', send: ['as>s2 go to zero!ok'] },
    { title: 'Small job? Smaller tool', key: 'Smaller tool', desc: 'Container Apps jobs or Functions suit little scheduled scripts.', status: 'small script → Container Apps job', say: "Don't build a render farm for a small nightly script. A Container Apps job or a timer function does that with far less to set up.", on: 'sm', hot: 'sm' },
  ],
  end: ['Split it, share it, shut it down', 'Pool, job, tasks. Spot for price, retries for safety, autoscale down to zero.'],
});
