<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/banner-dark.svg">
    <img src="../assets/banner-light.svg" alt="hexowl: bytes em base64 e hex, do jeito que a especificação manda." width="880">
  </picture>
</p>

<p align="center">
  <a href="../README.md">English</a> &middot; <b>Português</b> &middot; <a href="README.es.md">Español</a> &middot; <a href="README.ja.md">日本語</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/hexowl"><img src="https://img.shields.io/npm/v/hexowl?color=0d9488&label=npm" alt="versão no npm"></a>
  <a href="https://bundlephobia.com/package/hexowl"><img src="https://img.shields.io/bundlephobia/minzip/hexowl?color=0d9488&label=size" alt="tamanho do pacote"></a>
  <a href="https://github.com/kwy404/hexowl/actions/workflows/ci.yml"><img src="https://github.com/kwy404/hexowl/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/license-MIT-0d9488" alt="licença MIT"></a>
</p>

O **hexowl** traz os métodos base64 e hex do `Uint8Array` do ES2026 (`toBase64`, `fromBase64`, `setFromBase64`, `toHex`, `fromHex`, `setFromHex`) para qualquer ambiente, com o comportamento exato que a especificação ECMAScript define: a mesma saída, os mesmos casos de `TypeError` e `SyntaxError`, as mesmas regras de espaço em branco e padding, as mesmas escritas parciais. Quando o ambiente já tem os métodos nativos, o hexowl chama esses métodos. Quando não tem, roda uma implementação rápida em JavaScript puro (e, no Node.js, entradas grandes passam pelo `Buffer` sempre que o resultado é comprovadamente idêntico). Cerca de 4 KiB com gzip, zero dependências, ESM e CommonJS, totalmente tipado.

[Site e playground ao vivo](https://kwy404.github.io/hexowl/pt/)

## Instalação

```sh
npm install hexowl
```

## Começo rápido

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

CommonJS também funciona:

```js
const { toBase64, fromHex } = require('hexowl');
```

Ou adicione os métodos ao próprio `Uint8Array`, só onde estiverem faltando (faça isso em aplicações, não em bibliotecas):

```js
import { install } from 'hexowl';

install();
new Uint8Array([1, 2, 3]).toBase64(); // 'AQID'
Uint8Array.fromHex('c0ffee'); // Uint8Array(3) [192, 255, 238]
```

## API

Cada função se comporta como o método nativo de mesmo nome. "Nativo" aqui significa `Uint8Array.prototype.toBase64` e companhia, como especificados no ECMA-262 (ES2026).

### `toBase64(bytes, options?)`

Codifica um `Uint8Array` em base64.

- `bytes`: um `Uint8Array` (subclasses como `Buffer` servem, outros typed arrays não).
- `options.alphabet`: `'base64'` (padrão, `+` e `/`) ou `'base64url'` (`-` e `_`).
- `options.omitPadding`: `true` para omitir os `=` do final. O padrão é `false`.
- Retorna uma `string`.
- Lança `TypeError` se `bytes` não for um `Uint8Array`, se `options` não for um objeto nem `undefined`, se `alphabet` não for uma das duas strings, ou se o buffer estiver desanexado (detached) ou a view estiver fora dos limites.

### `fromBase64(string, options?)`

Decodifica base64 para um novo `Uint8Array`.

- `string`: precisa ser uma string (sem coerção).
- `options.alphabet`: `'base64'` (padrão) ou `'base64url'`. Caracteres do outro alfabeto são erro.
- `options.lastChunkHandling`: o que fazer com um último bloco de menos de 4 caracteres:
  - `'loose'` (padrão): decodifica, padding opcional, bits extras ignorados. Um único caractere sobrando continua sendo erro.
  - `'strict'`: exige padding correto e bits de padding zerados.
  - `'stop-before-partial'`: ignora o bloco incompleto (útil para streaming).
- Retorna um `Uint8Array` com um `ArrayBuffer` próprio, do tamanho exato.
- Lança `TypeError` para algo que não é string ou para opções inválidas, e `SyntaxError` para entrada inválida.

### `setFromBase64(target, string, options?)`

Decodifica base64 para um `Uint8Array` existente, escrevendo a partir do índice 0 e parando quando ele enche. Mesmas opções de `fromBase64`.

- Retorna `{ read, written }`: caracteres consumidos e bytes escritos. Com `read` você continua de onde parou: guarde `string.slice(read)` para a próxima chamada.
- Um bloco que não caberia nem é iniciado, então `read` sempre termina no limite de um bloco.
- Em caso de `SyntaxError`, os bytes decodificados antes do bloco inválido já estão escritos em `target`.
- Lança `TypeError` para `target`, string ou opções inválidos, ou para um destino desanexado.

### `toHex(bytes)`

Codifica um `Uint8Array` em hex minúsculo. Retorna uma `string`. Lança `TypeError` como `toBase64`.

### `fromHex(string)`

Decodifica hex (maiúsculo ou minúsculo, sem espaços, comprimento par) para um novo `Uint8Array`. Lança `TypeError` para algo que não é string e `SyntaxError` para comprimento ímpar ou caractere que não seja hex.

### `setFromHex(target, string)`

Decodifica hex para um `Uint8Array` existente, parando quando ele enche. Retorna `{ read, written }`. Os bytes anteriores a um par inválido são escritos antes de o `SyntaxError` ser lançado. Comprimento ímpar é sempre `SyntaxError`, mesmo com destino vazio.

### `install()`

Define `Uint8Array.fromBase64`, `Uint8Array.fromHex` e `Uint8Array.prototype.toBase64`, `toHex`, `setFromBase64`, `setFromHex`, cada um só se estiver faltando, como métodos não enumeráveis com `name` e `length` corretos. Retorna os nomes adicionados, por exemplo `['toBase64', 'fromBase64', ...]`, ou `[]`.

### `nativeSupport`

`true` quando o ambiente tem os seis métodos nativos; nesse caso todas as funções acima delegam a eles.

### Tipos

O `index.d.ts` vem no pacote e exporta `Base64Alphabet`, `LastChunkHandling`, `ToBase64Options`, `FromBase64Options` e `SetFromResult`. O `install()` não estende o tipo global `Uint8Array`; o TypeScript 5.9 em diante já declara esses métodos em `lib.esnext`.

## Notas de comportamento e referências da especificação

O hexowl implementa estas partes do ECMA-262 (originalmente a proposta do TC39 [Uint8Array to/from base64](https://github.com/tc39/proposal-arraybuffer-base64), hoje no ES2026): `Uint8Array.prototype.toBase64`, `Uint8Array.prototype.toHex`, `Uint8Array.fromBase64`, `Uint8Array.fromHex`, `Uint8Array.prototype.setFromBase64`, `Uint8Array.prototype.setFromHex` e as operações abstratas `FromBase64`, `FromHex`, `DecodeBase64Chunk`, `SkipAsciiWhitespace`, `GetOptionsObject` e `ValidateUint8Array`.

- **Ordem das verificações.** Primeiro é validado o receptor ou destino, depois a string, depois as opções são lidas na ordem da especificação (`alphabet`, depois `omitPadding` ou `lastChunkHandling`) e, por fim, verifica-se se o buffer foi desanexado. Um getter que desanexa o buffer é detectado.
- **Espaços em branco.** Só espaços ASCII são ignorados em base64: U+0009, U+000A, U+000C, U+000D e U+0020. Em hex, nenhum.
- **Padding.** `=` só é válido depois de 2 ou 3 caracteres de um bloco, e depois dele só pode vir espaço em branco. `'AA='` (um `=` onde são necessários dois) é erro, exceto em `stop-before-partial`, que para antes dele.
- **Bits extras.** No modo `'strict'`, os bits não usados do último bloco precisam ser zero (`'SGk='` passa, `'SGl='` não). Os outros modos os ignoram.
- **Destino cheio.** `setFromBase64` para assim que o destino enche e não olha o resto da entrada. Um destino vazio não lê nada, então até uma entrada inválida retorna `{ read: 0, written: 0 }`.
- **Erros mantêm resultados parciais.** `setFromBase64` e `setFromHex` escrevem os bytes de todo bloco completo antes do erro.
- **As mensagens de erro** são do próprio hexowl; os tipos de erro seguem a especificação.

## Benchmarks

`npm run bench` (veja [bench/bench.mjs](../bench/bench.mjs)). Mediana de 5 execuções, MB/s de bytes brutos, quanto maior melhor. AMD Ryzen 7 7800X3D, Windows 10, 2026-12-04. Os concorrentes foram instalados numa pasta temporária, nunca neste pacote.

**Node.js 24.16.0** (sem métodos nativos: o hexowl usa o próprio código, e o Buffer para entradas de 256 bytes ou mais):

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

**Bun 1.3.14** (com métodos nativos: o hexowl delega a eles):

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

Hex no Bun: hexowl e nativo ficam a menos de 1 por cento um do outro (cerca de 1350 MB/s para codificar e 3700 MB/s para decodificar com 1 KiB).

O que os números dizem, com honestidade:

- No Node.js, o `Buffer` puro ainda é mais rápido que o hexowl para decodificar. O Buffer não valida nada; o hexowl só confia na saída do Buffer depois de conferir que ela codifica de volta exatamente para a entrada, e essa conferência custa tempo.
- Com entradas de 32 bytes, o custo fixo das chamadas domina para todo mundo, e o Buffer ganha no Node.js.
- O decodificador em JavaScript puro é um pouco mais lento que o base64-js, que não valida a entrada (veja abaixo).
- Onde existem métodos nativos, o hexowl não acrescenta custo mensurável.

## Tamanho

`npm run size` junta a entrada ESM (`src/index.js` e `src/pure.js`), remove comentários e indentação e comprime com gzip nível 9: **4.0 KiB** (4108 bytes; 15.8 KiB sem comentários, 27.6 KiB brutos com comentários). Nenhum minificador é usado, então um bundler com minificação entrega ainda menos. Funções não usadas são eliminadas por tree shaking.

## Compatibilidade

| Ambiente | O que o hexowl usa |
| --- | --- |
| Node.js 18, 20, 22, 24 | JavaScript puro, Buffer para entradas grandes |
| Bun 1.3 | métodos nativos |
| Deno 2.x (versões recentes) | métodos nativos |
| Navegadores com os métodos (Chrome 140, Firefox 133, Safari 18.2) | métodos nativos |
| Outros navegadores | JavaScript puro |

O hexowl precisa de ES2020 e typed arrays. Buffers desanexados e redimensionáveis são tratados onde o ambiente oferece suporte. A CI roda os testes no Node.js 18 a 24 (Linux, e também Windows e macOS no 24), no Bun com os métodos nativos e um teste rápido no Deno.

Uma observação sobre o JavaScriptCore: o `setFromBase64` nativo do Bun 1.3.14 (e portanto, provavelmente, do Safari) foge da especificação quando o destino enche exatamente. Ele lança erro quando há caracteres inválidos depois do último bloco que cabe, valida a entrada mesmo com destino vazio e conta espaços finais em `read`. A implementação própria do hexowl segue a especificação; onde o motor tem métodos nativos, o hexowl os chama e você recebe o comportamento do motor. A suíte de testes documenta esses casos.

## Por que não X?

Os fatos abaixo foram conferidos com base64-js 1.5.1 e js-base64 3.9.8 instalados do npm.

- **`Buffer`**: só existe no Node.js (bundlers precisam de polyfill) e é permissivo: `Buffer.from('Zm9v!!!!', 'base64')` descarta os caracteres inválidos em silêncio, aceita os dois alfabetos e, ao decodificar hex, trunca caracteres fora do Latin-1 para bytes (`Buffer.from('\u0161\u0161', 'hex')` dá `<aa>`). O hexowl usa o Buffer internamente só como acelerador, depois de provar que o resultado é o mesmo.
- **`atob` / `btoa`**: trabalham com strings binárias em vez de bytes, exigem um laço de conversão dos dois lados e não têm base64url, hex nem streaming.
- **base64-js**: exige que o comprimento da entrada seja múltiplo de 4 (`'Zg'` lança erro), mas decodifica caracteres inválidos como bits zero em vez de falhar (`'Zm9v!!!!'` dá 6 bytes). Não gera base64url nem hex.
- **js-base64**: descarta caracteres inválidos em silêncio (`'Zm9v!!!!'` vira `foo`), aceita os dois alfabetos na mesma string e não tem hex. Em compensação, oferece vários utilitários de string que o hexowl não tem.
- **Escrever o seu**: a especificação tem uma dúzia de casos extremos (padding depois de espaços, o limite do `stop-before-partial`, escritas parciais antes de erros, bits extras). Os testes do hexowl cobrem todos eles.

O objetivo do hexowl é estreito: se comportar exatamente como os métodos padrão, para que você possa removê-lo no dia em que todos os ambientes que você suporta os tiverem.

## Dúvidas frequentes

**É mesmo idêntico aos métodos nativos?** Ele segue o texto da especificação. A suíte de testes compara com os métodos nativos do motor em execução (na CI: Bun) usando 40.000 entradas aleatórias por método, e com o Buffer para entradas válidas. Durante o desenvolvimento também foi comparado com a implementação do V8 (Node.js 24 com `--js-base-64`, que tem `fromBase64`, `fromHex`, `toBase64` e `toHex`) em 800.000 casos aleatórios, sem nenhuma diferença. As únicas diferenças encontradas são os desvios do JavaScriptCore descritos acima.

**Por que as mensagens de erro são diferentes das nativas?** Os motores também escrevem mensagens diferentes entre si. Só os tipos de erro são especificados, e esses batem.

**Posso forçar a implementação pura?** Não pela API pública. As funções escolhem os métodos nativos quando existem de propósito, para que o seu código se comporte igual com ou sem o hexowl.

**Como decodifico um stream?** Chame `setFromBase64(target, pending, { lastChunkHandling: 'stop-before-partial' })`, guarde `pending.slice(read)` e decodifique o resto final com `fromBase64`.

**O `install()` muda algo no Bun, no Deno ou em navegadores novos?** Não, lá ele retorna `[]`.

## Site

O [site](https://kwy404.github.io/hexowl/pt/) é gerado a partir de `site/` com `npm run site`, com a biblioteca real embutida. Ele é feito com [Monsoon](https://github.com/kwy404/monsoon) (CSS), [Voodoo.js](https://github.com/kwy404/Voodoo.js) (ilhas interativas) e [glyphfox](https://github.com/kwy404/glyphfox) (ícones), e está disponível em inglês, português, espanhol e japonês.

## Desenvolvimento

```sh
npm test            # builds dist/ and runs all tests (node:test)
npm run coverage    # 100% lines and functions in src/
npm run bench
npm run size
npm run site
```

Veja [CONTRIBUTING.md](../CONTRIBUTING.md) e [SECURITY.md](../SECURITY.md).

## Licença

[MIT](../LICENSE). Feito por Alexandre Kohler ([GitHub](https://github.com/kwy404)).
