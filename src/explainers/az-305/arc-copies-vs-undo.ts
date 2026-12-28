import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-copies-vs-undo', lesson: 'design-data-durability-and-protection',
  main: 'Copies are not <em>an undo button.</em>', sub: 'Redundancy, soft delete, immutability and locks.',
  summary: 'Redundant copies protect against broken disks, zones and regions, but a deletion is copied everywhere too. Soft delete and versioning undo mistakes, immutability stops deliberate changes, and a resource lock protects the account itself.',
  nodes: { f: 'file|contract.pdf|the original|0,1', a: 'disk|Copy, zone 1|same region|1,0', b: 'disk|Copy, zone 2|same region|1,1', g: 'globe|Copy, far region|asynchronous|1,2', bin: 'clock|Soft delete|kept 14 days|2,0', im: 'lock|Immutable|nobody can change it|2,1', lk: 'key|Resource lock|on the account|2,2', per: 'user|Someone|oops, or worse|0,0' },
  steps: [
    { title: 'A disk breaks', key: 'disk breaks', desc: 'Storage always keeps at least three copies.', status: 'LRS · ZRS', say: "Contract dot PDF is stored in Azure. A disk breaks, or a whole zone loses power, and you don't even notice. Other copies are ready.", on: 'f a b', down: 'a', ok: 'b', send: ['f>b still here!ok'] },
    { title: 'A region goes dark', key: 'region', desc: 'GRS and GZRS keep more copies in a second region.', status: 'GRS · GZRS', say: "If you must survive the loss of a region, pay for geo-redundancy. The copy travels a little behind, so the last few minutes may be missing.", on: 'g', down: 'a b', ok: 'g', send: ['f>g copy, later!ok'] },
    { title: 'Now somebody deletes it', key: 'deletes', desc: 'The deletion is copied to every place as well.', status: 'delete → every copy', say: "Now somebody deletes the file by mistake. Azure does what it was told and deletes it everywhere. Six copies, and all six are gone.", on: 'per', down: 'f a b g', send: ['per>f delete!bad', 'f>b delete!bad', 'f>g delete!bad'] },
    { title: 'This is the undo button', key: 'undo', desc: 'Soft delete and versioning keep what was removed or overwritten.', status: 'soft delete + versioning', say: "That's what soft delete and versioning are for. The file waits in a bin for the days you chose, and one click brings it back.", on: 'bin', ok: 'bin f', send: ['bin>f restored!ok'], tag: { bin: '14 days!ok' } },
    { title: 'What if it\'s on purpose?', key: 'on purpose', desc: 'Time-based retention or a legal hold blocks change and deletion.', status: 'immutable · write once, read many', say: "A dishonest insider could empty the bin too. Immutable storage refuses every change and every delete until the time is up, whoever is asking.", on: 'im', hot: 'im', send: ['per>f delete!bad', 'im>f refused!ok'], tag: { f: 'protected!ok' } },
    { title: 'And protect the account', key: 'account', desc: 'A delete lock stops someone removing the whole account.', status: 'CanNotDelete lock', say: "Finally, put a delete lock on the storage account, so nobody removes the building with the files inside. Each layer covers a different accident.", on: 'lk', ok: 'bin im lk', send: ['lk>f account stays!ok'] },
  ],
  end: ['Four accidents, four answers', 'Hardware: redundancy. Mistakes: soft delete. Intent: immutability. The account: a lock.'],
});
