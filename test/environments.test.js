// Loads fresh copies of the entry point in other environments: without
// Buffer (as in browsers), and with the methods present on Uint8Array (as in
// engines that ship them), checking that each path is wired correctly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Imports a fresh copy of the entry point (copied outside the project so the
 * coverage report of src stays about the copy loaded by the other tests).
 */
async function freshCopy() {
  const dir = mkdtempSync(join(tmpdir(), 'hexowl-'));
  for (const f of ['index.js', 'pure.js']) copyFileSync(new URL('../src/' + f, import.meta.url), join(dir, f));
  // Older Node versions do not detect ESM syntax, so mark the copy as a module.
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}
');
  return import(pathToFileURL(join(dir, 'index.js')).href);
}

const g = /** @type {any} */ (globalThis);

test('without Buffer, the pure path is used', async () => {
  const saved = g.Buffer;
  delete g.Buffer;
  let m;
  try {
    m = await freshCopy();
  } finally {
    g.Buffer = saved;
  }
  const big = new Uint8Array(1000).map((_, i) => i);
  const b64 = m.toBase64(big);
  assert.equal(b64, saved.from(big).toString('base64'));
  assert.deepEqual(Array.from(m.fromBase64(b64)), Array.from(big));
  assert.deepEqual(Array.from(m.fromHex(m.toHex(big))), Array.from(big));
  assert.throws(() => m.fromHex('zz'.repeat(500)), SyntaxError);
});

test('install() adds spec shaped methods only when missing', async () => {
  const U8 = /** @type {any} */ (Uint8Array);
  const { install, nativeSupport } = await import('../src/index.js');
  const had = typeof U8.prototype.toBase64 === 'function';
  const added = install();
  if (nativeSupport) {
    assert.deepEqual(added, []);
    return;
  }
  if (!had) assert.ok(added.includes('toBase64'));
  assert.deepEqual(install(), [], 'second call adds nothing');

  const expected = { toBase64: 0, toHex: 0, setFromBase64: 1, setFromHex: 1 };
  for (const [name, length] of Object.entries(expected)) {
    const d = Object.getOwnPropertyDescriptor(U8.prototype, name);
    assert.equal(typeof d.value, 'function');
    assert.equal(d.writable && d.configurable && !d.enumerable, true);
    assert.equal(d.value.length, length);
    assert.equal(d.value.name, name);
    assert.equal('prototype' in d.value, false);
    assert.throws(() => new d.value(), TypeError);
  }
  for (const [name, length] of Object.entries({ fromBase64: 1, fromHex: 1 })) {
    const d = Object.getOwnPropertyDescriptor(U8, name);
    assert.equal(d.value.length, length);
    assert.equal(d.enumerable, false);
  }

  assert.equal(new Uint8Array([1, 2, 3]).toBase64(), 'AQID');
  assert.equal(new Uint8Array([255]).toBase64({ alphabet: 'base64url', omitPadding: true }), '_w');
  assert.equal(new Uint8Array([171]).toHex(), 'ab');
  assert.deepEqual(Array.from(U8.fromBase64('AQID')), [1, 2, 3]);
  assert.deepEqual(Array.from(U8.fromHex('abcd')), [171, 205]);
  assert.deepEqual(new Uint8Array(2).setFromHex('abcd'), { read: 4, written: 2 });
  assert.deepEqual(new Uint8Array(2).setFromBase64('AQI='), { read: 4, written: 2 });
  assert.throws(() => U8.prototype.toBase64.call(new Int8Array(1)), TypeError);

  // A fresh copy of the module now sees "native" methods and delegates.
  const m = await freshCopy();
  assert.equal(m.nativeSupport, true);
  assert.equal(m.toBase64(new Uint8Array([1, 2, 3])), 'AQID');
  assert.equal(m.toHex(new Uint8Array([1, 2, 3])), '010203');
  assert.deepEqual(Array.from(m.fromBase64('AQID', { lastChunkHandling: 'strict' })), [1, 2, 3]);
  assert.deepEqual(Array.from(m.fromHex('0102')), [1, 2]);
  assert.deepEqual(m.setFromBase64(new Uint8Array(3), 'AQID'), { read: 4, written: 3 });
  assert.deepEqual(m.setFromHex(new Uint8Array(1), '01'), { read: 2, written: 1 });
  assert.deepEqual(m.install(), []);
});
