// Runtime independent smoke test (used for Deno in CI): no test runner, only
// the public API, the pure code and, when present, the native methods.
import * as h from '../src/index.js';
import * as pure from '../src/pure.js';

function check(cond, msg) {
  if (!cond) throw new Error('smoke test failed: ' + msg);
}
const bytes = new Uint8Array([102, 111, 111, 98, 97, 114, 255]);
for (const m of [h, { toBase64: pure.toBase64Pure, fromBase64: pure.fromBase64Pure, toHex: pure.toHexPure, fromHex: pure.fromHexPure, setFromBase64: pure.setFromBase64Pure }]) {
  check(m.toBase64(bytes) === 'Zm9vYmFy/w==', 'toBase64');
  check(m.toBase64(bytes, { alphabet: 'base64url', omitPadding: true }) === 'Zm9vYmFy_w', 'base64url');
  check(m.toHex(bytes) === '666f6f626172ff', 'toHex');
  check(m.fromBase64(' Zm9v YmFy /w== ').join() === bytes.join(), 'fromBase64');
  check(m.fromHex('666F6F626172FF').join() === bytes.join(), 'fromHex');
  let threw = '';
  try {
    m.fromBase64('Zm9vYh==', { lastChunkHandling: 'strict' });
  } catch (e) {
    threw = e.name;
  }
  check(threw === 'SyntaxError', 'strict extra bits');
  const r = m.setFromBase64(new Uint8Array(4), 'Zm9vYmFy');
  check(r.read === 4 && r.written === 3, 'setFromBase64');
}
console.log('smoke ok, nativeSupport =', h.nativeSupport);
