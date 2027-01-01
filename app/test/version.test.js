const { test } = require('node:test');
const assert = require('node:assert/strict');
const V = require('../main/version-core');

test('version: compares x.y.z, ignores pre-releases, drafts and foreign links', () => {
  assert.equal(V.masNueva('0.1.5', '0.1.6'), true);
  assert.equal(V.masNueva('0.1.9', '0.1.10'), true);
  assert.equal(V.masNueva('0.2.0', '0.1.10'), false);
  assert.equal(V.masNueva('0.1.5', '0.1.5'), false);
  assert.equal(V.masNueva('0.1.5', '0.2.0-beta'), false);
  const rel = { tag_name: 'v0.1.6', html_url: V.URL_RELEASES + 'tag/v0.1.6', draft: false, prerelease: false };
  assert.deepEqual(V.nuevaDe('0.1.5', rel), { version: '0.1.6', url: V.URL_RELEASES + 'tag/v0.1.6' });
  assert.equal(V.nuevaDe('0.1.6', rel), null);
  assert.equal(V.nuevaDe('0.1.5', { ...rel, draft: true }), null);
  assert.equal(V.nuevaDe('0.1.5', { ...rel, html_url: 'https://evil.example/x' }).url, V.URL_RELEASES + 'latest');
  assert.equal(V.nuevaDe('0.1.5', null), null);
});

test('version: asks the releases of this repository, and nothing at all when turned off', async () => {
  const A = require('../main/ajustes');
  assert.equal(A.DEFECTO.buscarVersion, true);
  assert.equal(A.limpiar({ buscarVersion: false }).buscarVersion, false);
  assert.equal(V.URL_API, 'https://api.github.com/repos/vurix-research/paddock-linux/releases/latest');
  const pedidos = [];
  const traer = async (u) => { pedidos.push(u); return { ok: true, json: async () => ({ tag_name: 'v9.0.0' }) }; };
  let activo = false;
  assert.equal(await V.revisar({ activo: () => activo, traer, actual: '0.1.0' }), null);
  assert.deepEqual(pedidos, []);
  activo = true;
  assert.equal((await V.revisar({ activo: () => activo, traer, actual: '0.1.0' })).version, '9.0.0');
  assert.deepEqual(pedidos, [V.URL_API]);
});
