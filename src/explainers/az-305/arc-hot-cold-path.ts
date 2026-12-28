import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-hot-cold-path', lesson: 'design-data-analysis',
  main: 'One reading, <em>two journeys.</em>', sub: 'Streaming on the hot path, analysis on the cold path.',
  summary: 'A freezer sensor sends readings to Event Hubs. On the hot path, Stream Analytics spots a rising temperature within seconds and sends an alert. On the cold path the same data is kept in a lake, processed by Fabric or Databricks and shown in Power BI.',
  nodes: { sen: 'snow|Freezer sensor|-18 °C|0,1', eh: 'bolt|Event Hubs|takes in the stream|1,1', asa: 'eye|Stream Analytics|watches live|1,0', al: 'warn|Shop manager|gets an alert|2,0', lake: 'layers|Data lake|keeps everything|1,2', fab: 'brain|Fabric|nightly work|2,2', dbx: 'code|Databricks|Spark teams|0,2', pbi: 'meter|Power BI|reports|2,1' },
  steps: [
    { title: 'Readings pour in', key: 'pour in', desc: 'Event Hubs takes in millions of small events.', status: 'ingest: Event Hubs', say: "Every freezer in every shop reports its temperature, all day. Event Hubs is the front door that takes in that stream without falling over.", on: 'sen eh', hot: 'eh', send: ['sen>eh -18 °C'] },
    { title: 'Hot path: right now', key: 'Hot path', desc: 'Stream Analytics runs a query over events as they arrive.', status: 'hot path · seconds', say: "One freezer starts to warm up. This can't wait for a nightly report, so Stream Analytics watches the events as they arrive. That's the hot path.", on: 'asa', note: { sen: '-4 °C and rising' }, warn: 'sen', hot: 'asa', send: ['sen>eh -4 °C!warn', 'eh>asa live!warn'] },
    { title: 'Seconds later, a phone rings', key: 'Seconds', desc: 'The query compares the last few minutes, not a single reading.', status: '5-minute window > -8 °C', say: "The query looks at a five minute window, so one odd reading won't wake anyone. This one is real, so the manager gets an alert and saves the stock.", on: 'al', ok: 'al', send: ['asa>al freezer 7!ok'] },
    { title: 'Cold path: think later', key: 'Cold path', desc: 'The same events are also stored raw.', status: 'cold path · keep it all', say: "At the same time, the same readings are stored in a data lake. Nobody needs them this minute. That's the cold path, for questions you haven't thought of yet.", on: 'lake', hot: 'lake', send: ['eh>lake same events'] },
    { title: 'Night shift: do the maths', key: 'maths', desc: 'Microsoft Fabric for one platform, Azure Databricks for Spark teams.', status: 'Fabric or Databricks', say: "Overnight, Microsoft Fabric cleans and combines it all. If your team already lives in Spark notebooks, Azure Databricks is just as good a choice.", on: 'fab dbx', hot: 'fab', send: ['lake>fab a year of data', 'lake>dbx or Spark'] },
    { title: 'Morning: a clear picture', key: 'clear picture', desc: 'Power BI shows results from the lakehouse or warehouse.', status: 'report: Power BI', say: "In the morning, Power BI shows which freezer model fails most often. The hot path saved today's stock, and the cold path stops it happening again.", on: 'pbi', ok: 'pbi', send: ['fab>pbi results!ok'] },
  ],
  end: ['Seconds or overnight?', 'Hot path: Event Hubs and Stream Analytics. Cold path: a lake with Fabric or Databricks, then Power BI.'],
});
