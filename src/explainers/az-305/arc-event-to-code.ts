import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-event-to-code', lesson: 'design-serverless-solution',
  main: 'Code that shows up, <em>works and leaves.</em>', sub: 'Functions plans and Logic Apps types.',
  summary: 'An invoice arrives and triggers an Azure Function that runs and disappears. Flex Consumption scales to zero and joins a virtual network, Premium keeps instances warm, Dedicated reuses a plan. Logic Apps connects services without code, in a Consumption or Standard version.',
  nodes: { inv: 'file|Invoice arrives|any time of day|0,0', fn: 'bolt|Azure Function|a few lines of code|1,0', db: 'db|Database|in a private network|2,0', flex: 'scale|Flex Consumption|zero to many|0,1', pre: 'fire|Premium|always warm|1,1', ded: 'server|Dedicated|a plan you already pay|2,1', la: 'net|Logic Apps|steps, not code|0,2', cons: 'coin|Consumption|pay per action|1,2', std: 'layers|Standard|many workflows, VNet|2,2' },
  steps: [
    { title: 'Nothing is running', key: 'Nothing', desc: 'Serverless code waits for an event and costs nothing while idle.', status: 'trigger: new blob', say: "Right now, nothing is running and nothing is being paid for. Then an invoice lands in storage, and that event wakes up an Azure Function.", on: 'inv fn', hot: 'fn', send: ['inv>fn new file'] },
    { title: 'It works, then it goes', key: 'goes', desc: 'The function reads the file, saves the result and stops.', status: 'run: 2 seconds', say: "The function reads the invoice, saves the total and stops. If a hundred arrive together, a hundred copies can do the work side by side.", on: 'db', ok: 'db', send: ['inv>fn 100 files', 'fn>db totals!ok'] },
    { title: 'Start with Flex', key: 'Flex', desc: 'Flex Consumption scales to zero and can reach a virtual network.', status: 'Flex Consumption · Linux', say: "Where does it run? For a new app, start with Flex Consumption. It scales to zero, you pay for what you use, and it can reach a database in your private network.", on: 'flex', ok: 'flex', send: ['flex>fn runs here!ok'] },
    { title: 'When a cold start hurts', key: 'cold start', desc: 'Premium keeps instances ready and supports slots and Windows.', status: 'Premium · always ready', say: "If the first request can never wait, or you need deployment slots or Windows, choose Premium. It keeps instances warm, so you pay even when it's quiet.", on: 'pre', hot: 'pre', send: ['pre>fn already warm!ok'] },
    { title: 'Already have a plan?', key: 'a plan', desc: 'Dedicated runs functions on an App Service plan with spare room.', status: 'Dedicated · App Service plan', say: "And if you already pay for an App Service plan that has room to spare, run the function there. That's the Dedicated option.", on: 'ded', ok: 'ded', send: ['ded>fn spare room!ok'] },
    { title: 'No code? Draw it', key: 'Draw it', desc: 'Logic Apps connects services with ready-made steps.', status: 'Logic Apps: Consumption or Standard', say: "Not everything needs code. Logic Apps joins email, approvals and databases with ready-made steps. Consumption is one workflow, paid per action. Standard holds many, inside your network.", on: 'la cons std', hot: 'la', send: ['la>cons one workflow', 'la>std many!ok'] },
  ],
  end: ['Code: Functions. Steps: Logic Apps.', 'Flex Consumption first, Premium for warm starts or slots, Dedicated when a plan is already paid for.'],
});
