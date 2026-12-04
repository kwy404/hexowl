<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/banner-dark.svg">
    <img src="../assets/banner-light.svg" alt="hexowl: bytes a base64 y hex, tal como dice la especificación." width="880">
  </picture>
</p>

<p align="center">
  <a href="../README.md">English</a> &middot; <a href="README.pt.md">Português</a> &middot; <b>Español</b> &middot; <a href="README.ja.md">日本語</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/hexowl"><img src="https://img.shields.io/npm/v/hexowl?color=0d9488&label=npm" alt="versión en npm"></a>
  <a href="https://bundlephobia.com/package/hexowl"><img src="https://img.shields.io/bundlephobia/minzip/hexowl?color=0d9488&label=size" alt="tamaño del paquete"></a>
  <a href="https://github.com/kwy404/hexowl/actions/workflows/ci.yml"><img src="https://github.com/kwy404/hexowl/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/license-MIT-0d9488" alt="licencia MIT"></a>
</p>

**hexowl** te da los métodos base64 y hex de `Uint8Array` de ES2026 (`toBase64`, `fromBase64`, `setFromBase64`, `toHex`, `fromHex`, `setFromHex`) en cualquier entorno, con el comportamiento exacto que define la especificación ECMAScript: la misma salida, los mismos casos de `TypeError` y `SyntaxError`, las mismas reglas de espacios en blanco y relleno, las mismas escrituras parciales. Si el entorno ya tiene los métodos nativos, hexowl los llama. Si no, se ejecuta una implementación rápida en JavaScript puro (y en Node.js, las entradas grandes pasan por `Buffer` siempre que el resultado sea demostrablemente idéntico). Unos 4 KiB con gzip, cero dependencias, ESM y CommonJS, totalmente tipado.

[Web y playground en vivo](https://kwy404.github.io/hexowl/es/)

## Instalación

```sh
npm install hexowl
```

## Inicio rápido

```js
import { toBase64, fromBase64, toHex, fromHex } from 'hexowl';

const bytes = new TextEncoder().encode('Hello, owl!');

toBase64(bytes); // 'SGVsbG8sIG93bCE='
toBase64(bytes, { alphabet: 'base64url', omitPadding: true }); // 'SGVsbG8sIG93bCE'
toHex(bytes); // '48656c6c6f2c206f776c21'

fromBase64('SGVsbG8sIG93bCE='); // Uint8Array(11) [72, 101, ...]
fromBase64(' SGVs bG8s\nIG93bCE= '); // whitespace is skipped, same bytes
fromHex('cafe'); // Uint8Array(2) [202, 254]

fromBase64('SGl=', { lastChunkHandling: 'strict' }); // throws SyntaxError (non zero padding bits)
fromBase64('SGVs!G8='); // throws SyntaxError (invalid character)
```

CommonJS también funciona:

```js
const { toBase64, fromHex } = require('hexowl');
```

O añade los métodos al propio `Uint8Array`, solo donde falten (hazlo en aplicaciones, no en librerías):

```js
import { install } from 'hexowl';

install();
new Uint8Array([1, 2, 3]).toBase64(); // 'AQID'
Uint8Array.fromHex('c0ffee'); // Uint8Array(3) [192, 255, 238]
```

## API

Cada función se comporta como el método nativo del mismo nombre. "Nativo" significa aquí `Uint8Array.prototype.toBase64` y compañía, tal como los especifica ECMA-262 (ES2026).

### `toBase64(bytes, options?)`

Codifica un `Uint8Array` en base64.

- `bytes`: un `Uint8Array` (las subclases como `Buffer` valen, otros typed arrays no).
- `options.alphabet`: `'base64'` (por defecto, `+` y `/`) o `'base64url'` (`-` y `_`).
- `options.omitPadding`: `true` para omitir los `=` finales. Por defecto, `false`.
- Devuelve un `string`.
- Lanza `TypeError` si `bytes` no es un `Uint8Array`, si `options` no es un objeto ni `undefined`, si `alphabet` no es una de las dos cadenas, o si el buffer está separado (detached) o la vista se sale de los límites.

### `fromBase64(string, options?)`

Decodifica base64 en un `Uint8Array` nuevo.

- `string`: tiene que ser una cadena (sin coerción).
- `options.alphabet`: `'base64'` (por defecto) o `'base64url'`. Los caracteres del otro alfabeto son un error.
- `options.lastChunkHandling`: qué hacer con un último bloque de menos de 4 caracteres:
  - `'loose'` (por defecto): lo decodifica, relleno opcional, bits extra ignorados. Un único carácter sobrante sigue siendo un error.
  - `'strict'`: exige el relleno correcto y bits de relleno a cero.
  - `'stop-before-partial'`: ignora el bloque incompleto (útil para streaming).
- Devuelve un `Uint8Array` con su propio `ArrayBuffer` de tamaño exacto.
- Lanza `TypeError` si no recibe una cadena o las opciones no son válidas, y `SyntaxError` si la entrada no es válida.

### `setFromBase64(target, string, options?)`

Decodifica base64 en un `Uint8Array` existente, escribiendo desde el índice 0 y parando cuando se llena. Mismas opciones que `fromBase64`.

- Devuelve `{ read, written }`: caracteres consumidos y bytes escritos. Con `read` puedes continuar: guarda `string.slice(read)` para la siguiente llamada.
- Un bloque que no cabría ni siquiera se empieza, así que `read` siempre termina en el límite de un bloque.
- Ante un `SyntaxError`, los bytes decodificados antes del bloque erróneo ya están escritos en `target`.
- Lanza `TypeError` si `target`, la cadena o las opciones no son válidos, o si el destino está separado.

### `toHex(bytes)`

Codifica un `Uint8Array` en hex en minúsculas. Devuelve un `string`. Lanza `TypeError` igual que `toBase64`.

### `fromHex(string)`

Decodifica hex (mayúsculas o minúsculas, sin espacios, longitud par) en un `Uint8Array` nuevo. Lanza `TypeError` si no recibe una cadena y `SyntaxError` si la longitud es impar o hay un carácter que no es hex.

### `setFromHex(target, string)`

Decodifica hex en un `Uint8Array` existente, parando cuando se llena. Devuelve `{ read, written }`. Los bytes anteriores a un par no válido se escriben antes de lanzar el `SyntaxError`. Una longitud impar siempre es un `SyntaxError`, incluso con un destino vacío.

### `install()`

Define `Uint8Array.fromBase64`, `Uint8Array.fromHex` y `Uint8Array.prototype.toBase64`, `toHex`, `setFromBase64`, `setFromHex`, cada uno solo si falta, como métodos no enumerables con el `name` y el `length` correctos. Devuelve los nombres que añadió, por ejemplo `['toBase64', 'fromBase64', ...]`, o `[]`.

### `nativeSupport`

`true` cuando el entorno tiene los seis métodos nativos; en ese caso todas las funciones anteriores delegan en ellos.

### Tipos

`index.d.ts` viene con el paquete y exporta `Base64Alphabet`, `LastChunkHandling`, `ToBase64Options`, `FromBase64Options` y `SetFromResult`. `install()` no amplía el tipo global `Uint8Array`; TypeScript 5.9 y posteriores ya declaran estos métodos en `lib.esnext`.

## Notas de comportamiento y referencias a la especificación

hexowl implementa estas partes de ECMA-262 (originalmente la propuesta del TC39 [Uint8Array to/from base64](https://github.com/tc39/proposal-arraybuffer-base64), hoy en ES2026): `Uint8Array.prototype.toBase64`, `Uint8Array.prototype.toHex`, `Uint8Array.fromBase64`, `Uint8Array.fromHex`, `Uint8Array.prototype.setFromBase64`, `Uint8Array.prototype.setFromHex` y las operaciones abstractas `FromBase64`, `FromHex`, `DecodeBase64Chunk`, `SkipAsciiWhitespace`, `GetOptionsObject` y `ValidateUint8Array`.

- **Orden de las comprobaciones.** Primero se valida el receptor o destino, luego la cadena, después se leen las opciones en el orden de la especificación (`alphabet`, luego `omitPadding` o `lastChunkHandling`) y por último se comprueba si el buffer está separado. Se detecta incluso un getter que separa el buffer.
- **Espacios en blanco.** En base64 solo se ignoran los espacios ASCII: U+0009, U+000A, U+000C, U+000D y U+0020. En hex, ninguno.
- **Relleno.** `=` solo es válido después de 2 o 3 caracteres de un bloque, y tras él solo puede haber espacios. `'AA='` (un `=` donde hacen falta dos) es un error, salvo con `stop-before-partial`, que se detiene antes.
- **Bits extra.** En modo `'strict'`, los bits sin usar del último bloque deben ser cero (`'SGk='` vale, `'SGl='` no). Los demás modos los ignoran.
- **Destino lleno.** `setFromBase64` se detiene en cuanto el destino se llena y no mira el resto de la entrada. Un destino vacío no lee nada, así que incluso una entrada no válida devuelve `{ read: 0, written: 0 }`.
- **Los errores conservan resultados parciales.** `setFromBase64` y `setFromHex` escriben los bytes de cada bloque completo antes del error.
- **Los mensajes de error** son propios de hexowl; los tipos de error coinciden con la especificación.

## Benchmarks

`npm run bench` (ver [bench/bench.mjs](../bench/bench.mjs)). Mediana de 5 ejecuciones, MB/s de bytes sin procesar, más es mejor. AMD Ryzen 7 7800X3D, Windows 10, 2026-12-04. Los competidores se instalaron en una carpeta temporal, nunca en este paquete.

**Node.js 24.16.0** (sin métodos nativos: hexowl usa su propio código, y Buffer para entradas de 256 bytes o más):

| base64 encode | 32 B | 1 KiB | 1 MiB |
| --- | ---: | ---: | ---: |
| hexowl | 240 | 5400 | 4785 |
| hexowl (pure JS) | 191 | 263 | 649 |
| Buffer | 378 | 6065 | 4709 |
| base64-js 1.5.1 | 82 | 119 | 109 |
| js-base64 3.9.8 | 161 | 304 | 268 |

| base64 decode | 32 B | 1 KiB | 1 MiB |
| --- | ---: | ---: | ---: |
| hexowl | 306 | 1082 | 1425 |
| hexowl (pure JS) | 312 | 428 | 480 |
| Buffer | 332 | 3395 | 5580 |
| base64-js 1.5.1 | 350 | 544 | 522 |
| js-base64 3.9.8 | 126 | 323 | 151 |

| hex encode | 32 B | 1 KiB | 1 MiB |
| --- | ---: | ---: | ---: |
| hexowl | 221 | 3207 | 3152 |
| hexowl (pure JS) | 221 | 283 | 485 |
| Buffer | 360 | 3428 | 2647 |

| hex decode | 32 B | 1 KiB | 1 MiB |
| --- | ---: | ---: | ---: |
| hexowl | 274 | 773 | 693 |
| hexowl (pure JS) | 267 | 297 | 306 |
| Buffer | 314 | 1623 | 1764 |

**Bun 1.3.14** (con métodos nativos: hexowl delega en ellos):

| base64 encode | 32 B | 1 KiB | 1 MiB |
| --- | ---: | ---: | ---: |
| hexowl | 1051 | 7220 | 14562 |
| native | 1111 | 6996 | 15353 |
| hexowl (pure JS) | 235 | 367 | 1038 |
| Buffer | 245 | 3429 | 11387 |
| base64-js 1.5.1 | 49 | 58 | 59 |
| js-base64 3.9.8 | 629 | 5861 | 13651 |

| base64 decode | 32 B | 1 KiB | 1 MiB |
| --- | ---: | ---: | ---: |
| hexowl | 451 | 3725 | 12130 |
| native | 452 | 3814 | 11218 |
| hexowl (pure JS) | 390 | 783 | 873 |
| Buffer | 185 | 4161 | 13610 |
| base64-js 1.5.1 | 519 | 820 | 890 |
| js-base64 3.9.8 | 176 | 643 | 389 |

Hex en Bun: hexowl y el nativo quedan a menos de un 1 por ciento entre sí (unos 1350 MB/s al codificar y 3700 MB/s al decodificar con 1 KiB).

Lo que dicen los números, con honestidad:

- En Node.js, `Buffer` a secas sigue siendo más rápido que hexowl al decodificar. Buffer no valida nada; hexowl solo se fía de la salida de Buffer tras comprobar que vuelve a codificarse exactamente en la entrada, y esa comprobación cuesta tiempo.
- Con entradas de 32 bytes, el coste fijo de cada llamada domina para todos, y Buffer gana en Node.js.
- El decodificador en JavaScript puro es algo más lento que base64-js, que no valida su entrada (ver más abajo).
- Donde hay métodos nativos, hexowl no añade un coste medible.

## Tamaño

`npm run size` une la entrada ESM (`src/index.js` y `src/pure.js`), quita comentarios y sangría y la comprime con gzip nivel 9: **4.0 KiB** (4108 bytes; 15.8 KiB sin comentarios, 27.6 KiB en bruto con comentarios). No se usa ningún minificador, así que un bundler que minifique entregará menos. Las funciones que no uses se eliminan con tree shaking.

## Compatibilidad

| Entorno | Qué usa hexowl |
| --- | --- |
| Node.js 18, 20, 22, 24 | JavaScript puro, Buffer para entradas grandes |
| Bun 1.3 | métodos nativos |
| Deno 2.x (versiones recientes) | métodos nativos |
| Navegadores con los métodos (Chrome 140, Firefox 133, Safari 18.2) | métodos nativos |
| Otros navegadores | JavaScript puro |

hexowl necesita ES2020 y typed arrays. Los buffers separados y redimensionables se gestionan donde el entorno los admite. La CI ejecuta las pruebas en Node.js 18 a 24 (Linux, y también Windows y macOS en el 24), en Bun con los métodos nativos y una prueba rápida en Deno.

Una nota sobre JavaScriptCore: el `setFromBase64` nativo de Bun 1.3.14 (y por tanto, probablemente, de Safari) se aparta de la especificación cuando el destino se llena justo. Lanza un error si hay caracteres no válidos tras el último bloque que cabe, valida la entrada incluso con un destino vacío y cuenta los espacios finales en `read`. La implementación propia de hexowl sigue la especificación; donde el motor tiene métodos nativos, hexowl los llama y obtienes el comportamiento del motor. Las pruebas documentan estos casos.

## ¿Por qué no X?

Los datos de abajo se comprobaron con base64-js 1.5.1 y js-base64 3.9.8 instalados desde npm.

- **`Buffer`**: solo existe en Node.js (los bundlers necesitan un polyfill) y es permisivo: `Buffer.from('Zm9v!!!!', 'base64')` descarta en silencio los caracteres inválidos, acepta los dos alfabetos y, al decodificar hex, trunca a bytes los caracteres fuera de Latin-1 (`Buffer.from('\u0161\u0161', 'hex')` da `<aa>`). hexowl usa Buffer internamente solo como acelerador, después de demostrar que el resultado es el mismo.
- **`atob` / `btoa`**: trabajan con cadenas binarias en lugar de bytes, necesitan un bucle de conversión en ambos sentidos y no tienen base64url, hex ni streaming.
- **base64-js**: exige que la longitud de la entrada sea múltiplo de 4 (`'Zg'` lanza un error), pero decodifica los caracteres inválidos como bits a cero en lugar de fallar (`'Zm9v!!!!'` da 6 bytes). No genera base64url ni hex.
- **js-base64**: descarta en silencio los caracteres inválidos (`'Zm9v!!!!'` se decodifica como `foo`), acepta los dos alfabetos en la misma cadena y no tiene hex. A cambio, ofrece muchas utilidades de cadenas que hexowl no tiene.
- **Escribir el tuyo**: la especificación tiene una docena de casos límite (relleno tras espacios, el límite de `stop-before-partial`, escrituras parciales antes de errores, bits extra). Las pruebas de hexowl los cubren todos.

El objetivo de hexowl es concreto: comportarse exactamente como los métodos estándar, para que puedas quitarlo el día en que todos los entornos que soportas los tengan.

## Preguntas frecuentes

**¿De verdad es idéntico a los métodos nativos?** Sigue el texto de la especificación. Las pruebas lo comparan con los métodos nativos del motor en ejecución (en la CI: Bun) con 40.000 entradas aleatorias por método, y con Buffer para entradas válidas. Durante el desarrollo también se comparó con la implementación de V8 (Node.js 24 con `--js-base-64`, que tiene `fromBase64`, `fromHex`, `toBase64` y `toHex`) en 800.000 casos aleatorios, sin ninguna diferencia. Las únicas diferencias encontradas son las desviaciones de JavaScriptCore descritas arriba.

**¿Por qué los mensajes de error son distintos de los nativos?** Los motores también los redactan de forma distinta entre sí. Solo los tipos de error están especificados, y esos coinciden.

**¿Puedo forzar la implementación pura?** No desde la API pública. Las funciones eligen los métodos nativos cuando existen a propósito, para que tu código se comporte igual con o sin hexowl.

**¿Cómo decodifico un stream?** Llama a `setFromBase64(target, pending, { lastChunkHandling: 'stop-before-partial' })`, guarda `pending.slice(read)` y decodifica el resto final con `fromBase64`.

**¿`install()` cambia algo en Bun, Deno o navegadores nuevos?** No, ahí devuelve `[]`.

## Web

La [web](https://kwy404.github.io/hexowl/es/) se genera a partir de `site/` con `npm run site`, con la librería real incrustada. Está hecha con [Monsoon](https://github.com/kwy404/monsoon) (CSS), [Voodoo.js](https://github.com/kwy404/Voodoo.js) (islas interactivas) y [glyphfox](https://github.com/kwy404/glyphfox) (iconos), y está disponible en inglés, portugués, español y japonés.

## Desarrollo

```sh
npm test            # builds dist/ and runs all tests (node:test)
npm run coverage    # 100% lines and functions in src/
npm run bench
npm run size
npm run site
```

Consulta [CONTRIBUTING.md](../CONTRIBUTING.md) y [SECURITY.md](../SECURITY.md).

## Licencia

[MIT](../LICENSE). Hecho por Alexandre Kohler ([GitHub](https://github.com/kwy404)).
