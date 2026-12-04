// Conformance tests. Vectors come from RFC 4648 section 10 and from the
// behavior described in ECMA-262 (Uint8Array.fromBase64, FromBase64, FromHex,
// Uint8Array.prototype.toBase64, setFromBase64, setFromHex), with cases
// modelled on the topics covered by test262 (test/built-ins/Uint8Array).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { impls, arr } from './impls.js';

// Set when the native methods come from JavaScriptCore, which deviates from
// the spec in a couple of setFromBase64 corner cases (see the README).
const JSC_NATIVE = typeof (/** @type {any} */ (globalThis).Bun) !== 'undefined' && 'native' in impls;

const enc = (s) => new TextEncoder().encode(s);

const RFC4648 = [
  ['', '', ''],
  ['f', 'Zg==', '66'],
  ['fo', 'Zm8=', '666f'],
  ['foo', 'Zm9v', '666f6f'],
  ['foob', 'Zm9vYg==', '666f6f62'],
  ['fooba', 'Zm9vYmE=', '666f6f6261'],
  ['foobar', 'Zm9vYmFy', '666f6f626172'],
];

/** A detached Uint8Array, when the runtime can detach buffers. */
function detached() {
  const buf = new ArrayBuffer(8);
  const view = new Uint8Array(buf);
  try {
    structuredClone(buf, { transfer: [buf] });
  } catch {
    return null;
  }
  return view;
}

for (const [name, h] of Object.entries(impls)) {
  describe(name, () => {
    test('RFC 4648 section 10 vectors', () => {
      for (const [plain, b64, hex] of RFC4648) {
        assert.equal(h.toBase64(enc(plain)), b64);
        assert.equal(h.toBase64(enc(plain), { omitPadding: true }), b64.replace(/=+$/, ''));
        assert.equal(h.toHex(enc(plain)), hex);
        assert.deepEqual(arr(h.fromBase64(b64)), arr(enc(plain)));
        assert.deepEqual(arr(h.fromBase64(b64, { lastChunkHandling: 'strict' })), arr(enc(plain)));
        assert.deepEqual(arr(h.fromHex(hex)), arr(enc(plain)));
        assert.deepEqual(arr(h.fromHex(hex.toUpperCase())), arr(enc(plain)));
      }
    });

    test('toBase64: alphabets and padding', () => {
      const bytes = new Uint8Array([251, 255, 191]);
      assert.equal(h.toBase64(bytes), '+/+/');
      assert.equal(h.toBase64(bytes, { alphabet: 'base64' }), '+/+/');
      assert.equal(h.toBase64(bytes, { alphabet: 'base64url' }), '-_-_');
      assert.equal(h.toBase64(new Uint8Array([255]), { alphabet: 'base64url' }), '_w==');
      assert.equal(h.toBase64(new Uint8Array([255]), { alphabet: 'base64url', omitPadding: true }), '_w');
      assert.equal(h.toBase64(new Uint8Array([255, 255]), { omitPadding: 1 }), '//8');
      assert.equal(h.toBase64(new Uint8Array([255, 255]), { omitPadding: '' }), '//8=');
      assert.equal(h.toBase64(new Uint8Array([1]), () => {}), 'AQ==');
    });

    test('toBase64 and toHex: only real Uint8Arrays', () => {
      for (const bad of [
        undefined,
        null,
        [1, 2],
        'AQ==',
        new Uint8ClampedArray(1),
        new Int8Array(1),
        new Uint16Array(1),
        new ArrayBuffer(1),
        new DataView(new ArrayBuffer(1)),
        { length: 0 },
        new Proxy(new Uint8Array(1), {}),
      ]) {
        assert.throws(() => h.toBase64(bad), TypeError);
        assert.throws(() => h.toHex(bad), TypeError);
      }
      class Sub extends Uint8Array {}
      assert.equal(h.toBase64(new Sub([1, 2, 3])), 'AQID');
      assert.equal(h.toHex(new Sub([1, 2, 3])), '010203');
      // Views respect their offset and length.
      const view = new Uint8Array([0, 1, 2, 3, 4]).subarray(1, 4);
      assert.equal(h.toBase64(view), 'AQID');
      assert.equal(h.toHex(view), '010203');
    });

    test('toBase64: option validation and read order', () => {
      const b = new Uint8Array([1]);
      assert.throws(() => h.toBase64(b, null), TypeError);
      assert.throws(() => h.toBase64(b, 'base64'), TypeError);
      assert.throws(() => h.toBase64(b, 1), TypeError);
      assert.throws(() => h.toBase64(b, { alphabet: 'BASE64' }), TypeError);
      assert.throws(() => h.toBase64(b, { alphabet: 'other' }), TypeError);
      assert.throws(() => h.toBase64(b, { alphabet: new String('base64') }), TypeError);
      assert.throws(() => h.toBase64(b, { alphabet: null }), TypeError);
      const log = [];
      const opts = {
        get alphabet() {
          log.push('alphabet');
          return 'base64url';
        },
        get omitPadding() {
          log.push('omitPadding');
          return true;
        },
      };
      assert.equal(h.toBase64(b, opts), 'AQ');
      assert.deepEqual(log, ['alphabet', 'omitPadding']);
      // An invalid alphabet throws before omitPadding is read.
      log.length = 0;
      const bad = {
        get alphabet() {
          log.push('alphabet');
          return 'nope';
        },
        get omitPadding() {
          log.push('omitPadding');
          return true;
        },
      };
      assert.throws(() => h.toBase64(b, bad), TypeError);
      assert.deepEqual(log, ['alphabet']);
      // Options inherited from the prototype chain are honored.
      assert.equal(h.toBase64(b, Object.create({ omitPadding: true })), 'AQ');
    });

    test('detached buffers are a TypeError, checked after the options', (t) => {
      const d = detached();
      if (!d) return t.skip('cannot detach buffers here');
      assert.throws(() => h.toBase64(d), TypeError);
      assert.throws(() => h.toHex(d), TypeError);
      assert.throws(() => h.setFromBase64(d, ''), TypeError);
      assert.throws(() => h.setFromHex(d, ''), TypeError);
      // A buffer detached by an option getter is caught too.
      const buf = new ArrayBuffer(3);
      const target = new Uint8Array(buf);
      const opts = {
        get omitPadding() {
          structuredClone(buf, { transfer: [buf] });
          return false;
        },
      };
      assert.throws(() => h.toBase64(target, opts), TypeError);
      // Empty but attached arrays are fine.
      assert.equal(h.toBase64(new Uint8Array(0)), '');
      assert.equal(h.toHex(new Uint8Array(0)), '');
    });

    test('out of bounds views on resizable buffers are a TypeError', (t) => {
      let buf;
      try {
        buf = new ArrayBuffer(4, { maxByteLength: 8 });
      } catch {
        return t.skip('no resizable ArrayBuffer');
      }
      if (typeof buf.resize !== 'function') return t.skip('no resizable ArrayBuffer');
      const fixed = new Uint8Array(buf, 2, 2);
      const tracking = new Uint8Array(buf);
      buf.resize(3);
      assert.throws(() => h.toBase64(fixed), TypeError);
      assert.throws(() => h.toHex(fixed), TypeError);
      assert.throws(() => h.setFromHex(fixed, ''), TypeError);
      assert.equal(h.toHex(tracking), '000000');
      buf.resize(0);
      assert.equal(h.toHex(tracking), '');
    });

    test('fromBase64: whitespace is skipped anywhere', () => {
      assert.deepEqual(arr(h.fromBase64(' Z m 9 v\tY\nm\fF\ry ')), arr(enc('foobar')));
      assert.deepEqual(arr(h.fromBase64('Zg = = ')), [102]);
      assert.deepEqual(arr(h.fromBase64('  ')), []);
      // Only ASCII whitespace: no-break space and vertical tab are errors.
      assert.throws(() => h.fromBase64('Zm9v\u00a0'), SyntaxError);
      assert.throws(() => h.fromBase64('Zm9v\u000b'), SyntaxError);
      assert.throws(() => h.fromBase64('Zm9v\u2028'), SyntaxError);
    });

    test('fromBase64: invalid characters are a SyntaxError', () => {
      for (const s of ['Zm9v!', 'Zm9v.', '\u0100AAA', 'AA\u{1F600}', 'Zm\u0000v', 'Zm9-', 'Zm9_']) {
        assert.throws(() => h.fromBase64(s), SyntaxError, JSON.stringify(s));
      }
      assert.deepEqual(arr(h.fromBase64('-_-_', { alphabet: 'base64url' })), [251, 255, 191]);
      assert.throws(() => h.fromBase64('+/+/', { alphabet: 'base64url' }), SyntaxError);
      assert.throws(() => h.fromBase64('-_-_', { alphabet: 'base64' }), SyntaxError);
    });

    test('fromBase64: lastChunkHandling', () => {
      const cases = [
        // input, loose, strict, stop-before-partial ('E' is a SyntaxError)
        ['ZXhhZg', [101, 120, 97, 102], 'E', [101, 120, 97]],
        ['ZXhhZg==', [101, 120, 97, 102], [101, 120, 97, 102], [101, 120, 97, 102]],
        ['ZXhhZh==', [101, 120, 97, 102], 'E', [101, 120, 97, 102]],
        ['ZXhhZmE', [101, 120, 97, 102, 97], 'E', [101, 120, 97]],
        ['ZXhhZmF=', [101, 120, 97, 102, 97], 'E', [101, 120, 97, 102, 97]],
        ['ZXhhZg=', 'E', 'E', [101, 120, 97]],
        ['ZXhhZg =', 'E', 'E', [101, 120, 97]],
        ['ZXhhZ', 'E', 'E', [101, 120, 97]],
        ['ZXhhZg==x', 'E', 'E', 'E'],
        ['ZXhhZg==Zg==', 'E', 'E', 'E'],
        ['ZXhhZmE==', 'E', 'E', 'E'],
        ['ZXhh=', 'E', 'E', 'E'],
        ['ZXhhZ=', 'E', 'E', 'E'],
        ['ZXhhZ==', 'E', 'E', 'E'],
        ['ZXhhZg===', 'E', 'E', 'E'],
        ['=', 'E', 'E', 'E'],
        ['==', 'E', 'E', 'E'],
        ['', [], [], []],
      ];
      for (const [input, ...expected] of cases) {
        ['loose', 'strict', 'stop-before-partial'].forEach((mode, i) => {
          const msg = `${JSON.stringify(input)} ${mode}`;
          if (expected[i] === 'E') {
            assert.throws(() => h.fromBase64(input, { lastChunkHandling: mode }), SyntaxError, msg);
          } else {
            assert.deepEqual(arr(h.fromBase64(input, { lastChunkHandling: mode })), expected[i], msg);
          }
        });
      }
    });

    test('fromBase64: argument and option validation', () => {
      for (const bad of [undefined, null, 1, new String('Zg=='), { toString: () => 'Zg==' }, ['Zg==']]) {
        assert.throws(() => h.fromBase64(bad), TypeError);
      }
      assert.throws(() => h.fromBase64('Zg==', null), TypeError);
      assert.throws(() => h.fromBase64('Zg==', 'strict'), TypeError);
      assert.throws(() => h.fromBase64('Zg==', { alphabet: 'url' }), TypeError);
      assert.throws(() => h.fromBase64('Zg==', { lastChunkHandling: 'Strict' }), TypeError);
      assert.throws(() => h.fromBase64('Zg==', { lastChunkHandling: null }), TypeError);
      // Type errors win over syntax errors because options are read first.
      assert.throws(() => h.fromBase64('!!', { lastChunkHandling: 'x' }), TypeError);
      const log = [];
      const opts = {
        get alphabet() {
          log.push('alphabet');
          return undefined;
        },
        get lastChunkHandling() {
          log.push('lastChunkHandling');
          return undefined;
        },
      };
      h.fromBase64('', opts);
      assert.deepEqual(log, ['alphabet', 'lastChunkHandling']);
    });

    test('fromBase64 and fromHex return a plain, exactly sized Uint8Array', () => {
      for (const u of [h.fromBase64('Zm9vYg=='), h.fromBase64(' Zm 9v '), h.fromHex('abcd'), h.fromBase64('QUJD'.repeat(300))]) {
        assert.equal(Object.getPrototypeOf(u), Uint8Array.prototype);
        assert.equal(u.buffer.byteLength, u.length);
        assert.equal(u.byteOffset, 0);
      }
    });

    test('setFromBase64: fills the target and reports read and written', () => {
      const t = new Uint8Array(8);
      const r = h.setFromBase64(t, 'Zm9vYmFy');
      assert.deepEqual(r, { read: 8, written: 6 });
      assert.deepEqual(Object.keys(r), ['read', 'written']);
      assert.equal(Object.getPrototypeOf(r), Object.prototype);
      assert.deepEqual(arr(t), [102, 111, 111, 98, 97, 114, 0, 0]);

      // Stops as soon as the target is full, without looking further.
      const small = new Uint8Array(3);
      assert.deepEqual(h.setFromBase64(small, 'Zm9vYmFy'), { read: 4, written: 3 });
      // JavaScriptCore (Bun 1.3) throws or reads further in these cases when
      // the target is exactly full; the spec stops right after the chunk.
      if (!(JSC_NATIVE && name !== 'pure')) {
        assert.deepEqual(h.setFromBase64(new Uint8Array(3), 'Zm9v!!!'), { read: 4, written: 3 });
        assert.deepEqual(h.setFromBase64(new Uint8Array(3), 'Zm9v  '), { read: 4, written: 3 });
        assert.deepEqual(h.setFromBase64(new Uint8Array(3), 'Zm9vYm!'), { read: 4, written: 3 });
        assert.deepEqual(h.setFromBase64(new Uint8Array(3), 'Zm9vY', { lastChunkHandling: 'strict' }), { read: 4, written: 3 });
      }

      assert.deepEqual(h.setFromBase64(new Uint8Array(3), ' Zm9v'), { read: 5, written: 3 });

      // A chunk that does not fit is not started.
      assert.deepEqual(h.setFromBase64(new Uint8Array(4), 'Zm9vYmFy'), { read: 4, written: 3 });
      assert.deepEqual(h.setFromBase64(new Uint8Array(5), 'Zm9vYmFy'), { read: 4, written: 3 });
      assert.deepEqual(h.setFromBase64(new Uint8Array(1), 'Zm9v'), { read: 0, written: 0 });
      assert.deepEqual(h.setFromBase64(new Uint8Array(2), 'Zm9v'), { read: 0, written: 0 });
      // ...but a padded chunk that fits is decoded.
      assert.deepEqual(h.setFromBase64(new Uint8Array(1), 'Zg=='), { read: 4, written: 1 });
      assert.deepEqual(h.setFromBase64(new Uint8Array(2), 'Zm8='), { read: 4, written: 2 });
      assert.deepEqual(h.setFromBase64(new Uint8Array(1), 'Zg'), { read: 2, written: 1 });

      // An empty target reads nothing, whatever the input (JavaScriptCore
      // validates the input anyway).
      if (!(JSC_NATIVE && name !== 'pure')) {
        assert.deepEqual(h.setFromBase64(new Uint8Array(0), '!!!'), { read: 0, written: 0 });
        assert.deepEqual(h.setFromBase64(new Uint8Array(0), '='), { read: 0, written: 0 });
      }
    });

    test('setFromBase64: stop-before-partial for streaming', () => {
      const t = new Uint8Array(10);
      const opts = { lastChunkHandling: 'stop-before-partial' };
      assert.deepEqual(h.setFromBase64(t, 'Zm9vYmE', opts), { read: 4, written: 3 });
      assert.deepEqual(h.setFromBase64(t, 'Zm9vYg=', opts), { read: 4, written: 3 });
      assert.deepEqual(h.setFromBase64(t, 'Zm9vYg==', opts), { read: 8, written: 4 });
      assert.deepEqual(h.setFromBase64(t, 'Zm9vY', opts), { read: 4, written: 3 });
    });

    test('setFromBase64: bytes before an error are written', () => {
      const t = new Uint8Array(9);
      assert.throws(() => h.setFromBase64(t, 'Zm9vYmFy!AAA'), SyntaxError);
      assert.deepEqual(arr(t), [102, 111, 111, 98, 97, 114, 0, 0, 0]);
      const s = new Uint8Array(9);
      assert.throws(() => h.setFromBase64(s, 'Zm9vYmF', { lastChunkHandling: 'strict' }), SyntaxError);
      assert.deepEqual(arr(s), [102, 111, 111, 0, 0, 0, 0, 0, 0]);
      const u = new Uint8Array(9);
      assert.throws(() => h.setFromBase64(u, 'Zm9vYh==', { lastChunkHandling: 'strict' }), SyntaxError);
      assert.deepEqual(arr(u), [102, 111, 111, 0, 0, 0, 0, 0, 0]);
    });

    test('setFromBase64: writes only inside the view', () => {
      const backing = new Uint8Array(6).fill(9);
      const view = backing.subarray(2, 4);
      assert.deepEqual(h.setFromBase64(view, 'AQID'), { read: 0, written: 0 });
      assert.deepEqual(h.setFromBase64(view, 'AQI='), { read: 4, written: 2 });
      assert.deepEqual(arr(backing), [9, 9, 1, 2, 9, 9]);
    });

    test('setFromBase64: argument validation order', () => {
      assert.throws(() => h.setFromBase64([], 'Zg=='), TypeError);
      assert.throws(() => h.setFromBase64(new Uint16Array(2), 'Zg=='), TypeError);
      assert.throws(() => h.setFromBase64(new Uint8Array(2), 1), TypeError);
      assert.throws(() => h.setFromBase64(new Uint8Array(2), 'Zg==', 'x'), TypeError);
      assert.throws(() => h.setFromBase64(new Uint8Array(2), 'Zg==', { alphabet: 'x' }), TypeError);
      let read = false;
      const opts = {
        get alphabet() {
          read = true;
          return 'base64';
        },
      };
      assert.throws(() => h.setFromBase64(new Uint8Array(2), null, opts), TypeError);
      assert.equal(read, false, 'string is checked before options');
      assert.throws(() => h.setFromBase64({}, null, opts), TypeError);
      assert.equal(read, false, 'target is checked first');
    });

    test('fromHex', () => {
      assert.deepEqual(arr(h.fromHex('')), []);
      assert.deepEqual(arr(h.fromHex('00ff7F80')), [0, 255, 127, 128]);
      for (const bad of ['0', 'abc', '0g', 'g0', ' 00', '00 ', '0x00', '\u0661\u0661', '\u0130\u0130', '\u0161\u0161']) {
        assert.throws(() => h.fromHex(bad), SyntaxError, JSON.stringify(bad));
      }
      for (const bad of [undefined, null, 255, new String('ff'), ['ff']]) {
        assert.throws(() => h.fromHex(bad), TypeError);
      }
    });

    test('setFromHex', () => {
      const t = new Uint8Array(4);
      assert.deepEqual(h.setFromHex(t, 'aabb'), { read: 4, written: 2 });
      assert.deepEqual(arr(t), [0xaa, 0xbb, 0, 0]);
      assert.deepEqual(h.setFromHex(new Uint8Array(2), 'aabbccdd'), { read: 4, written: 2 });
      // Stops when full, even if the rest is invalid...
      assert.deepEqual(h.setFromHex(new Uint8Array(1), 'aazz'), { read: 2, written: 1 });
      assert.deepEqual(h.setFromHex(new Uint8Array(0), 'zz'), { read: 0, written: 0 });
      // ...but an odd length is always an error, with nothing written.
      const odd = new Uint8Array(2);
      assert.throws(() => h.setFromHex(odd, 'aab'), SyntaxError);
      assert.throws(() => h.setFromHex(new Uint8Array(0), 'a'), SyntaxError);
      assert.deepEqual(arr(odd), [0, 0]);
      // Bytes before a bad pair are written.
      const part = new Uint8Array(3);
      assert.throws(() => h.setFromHex(part, 'aabbzz'), SyntaxError);
      assert.deepEqual(arr(part), [0xaa, 0xbb, 0]);
      assert.throws(() => h.setFromHex([], 'aa'), TypeError);
      assert.throws(() => h.setFromHex(new Uint8Array(1), 0xaa), TypeError);
    });
  });
}
