/** Special behaviour for storage accounts. Named in storage-account.json as "storage.<name>". */
import { PortalError, type Handler } from '../engine';

/** Dummy keys only: readable text that can't be mistaken for a real secret. */
const keyText = (account: string, key: string, version = 1) => `PRACTICE-ONLY-${account}-${key}-v${version}`;

export const listKeys: Handler = ({ res }) => ({
  ok: true, title: 'Access keys', text: 'Dummy values. Never paste a real key into a practice site.',
  rows: ['key1', 'key2'].map((k) => ({ keyName: k, permissions: 'FULL', value: keyText(res.name, k, res.meta[k]) })),
});
export const rotateKey: Handler = ({ res, params }) => {
  const k = String(params.key);
  res.meta[k] = (res.meta[k] ?? 1) + 1;
  return { ok: true, title: `Rotated ${k}`, text: `Apps still using the old ${k} now lose access.`, rows: [{ keyName: k, permissions: 'FULL', value: keyText(res.name, k, res.meta[k]) }] };
};
/** A container can't be public while the account disallows it. */
export const containerGuard: Handler = ({ res, params }) => {
  if (params.access !== 'off' && !res.props.allowBlobAnonymous) return { ok: false, title: 'Not allowed', text: 'Public access is not permitted on this storage account.', code: 'PublicAccessNotPermitted' };
};
/**
 * Opens a blob URL like a signed-out visitor in a browser. A browser sends no x-ms-version
 * header, so Azure answers 409 when the account disallows anonymous access and 404 when only
 * the container is private (Learn: anonymous-read-access-prevent, "Responses to anonymous requests").
 */
export const openUrl: Handler = ({ engine, params }) => {
  const m = /^https:\/\/([a-z0-9]+)\.blob\.core\.windows\.net\/([^/]+)\/(.+)$/.exec(String(params.url ?? '').trim());
  if (!m) throw new PortalError('Use a blob URL: https://<account>.blob.core.windows.net/<container>/<blob>', undefined, 'url');
  const [, account, container, blob] = m;
  const fail = (status: number, code: string, text: string, why: string) => ({ ok: false, title: status ? `${status} ${code}` : code, text, code, data: { status, why } });
  const res = engine.find('storage-account', account);
  if (!res) return fail(0, 'Could not resolve host', `${account}.blob.core.windows.net`, 'No storage account has this name.');
  if (res.props.publicNetwork === 'Disabled') return fail(403, 'AuthorizationFailure', 'This request is not authorized to perform this operation.', 'Public network access is disabled on the account.');
  if (!res.props.allowBlobAnonymous) return fail(409, 'PublicAccessNotPermitted', 'Public access is not permitted on this storage account.', 'The account doesn\'t allow anonymous access.');
  const c = engine.child(res, [container]);
  if (!c || c.props.access === 'off') return fail(404, 'ResourceNotFound', 'The specified resource does not exist.', c ? 'The container is private. Azure hides that and says "not found".' : 'The container doesn\'t exist.');
  if (!engine.child(res, [container, decodeURIComponent(blob)])) return fail(404, 'BlobNotFound', 'The specified blob does not exist.', 'The container is public, but this blob isn\'t in it.');
  return { ok: true, title: '200 OK', text: `${blob} opened.`, data: { status: 200, why: 'The account and the container both allow anonymous reads.', file: decodeURIComponent(blob) } };
};
