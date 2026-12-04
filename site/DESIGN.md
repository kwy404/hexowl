# hexowl site: art direction

**Night observatory.** The page is an astronomer's atlas of bytes. Dark mode is
the observatory at night; light mode is the same atlas printed on daylight
paper.

## Type
- Display: Cormorant Garamond (600, 700, italic). Atlas plate titles, numerals.
- Text and instrument labels: Chakra Petch (400, 500, 600). Engraved dial feel.
- Code and readouts: Martian Mono (400, 600).
- Japanese falls back to a Mincho serif for display and a gothic for text.

## Palette
- Night: deep space navy (#050a1c), panels #0a1330, star white #e9ecf8,
  brass #d4ae5b for instruments and rules, teal #45d9c8 for live signals.
- Daylight atlas: parchment #f2ead7, navy ink #17213f, dark brass #7a5718,
  deep teal #0b6e64. Stars become ink dots, the graticule turns sepia.
- No gradients as backgrounds: a star field and a printed graticule instead.

## Grid
- Every section is an atlas plate: Roman numeral, label, title and a
  decorative right ascension and declination line, on a ruled header.
- Content sits on a 12 column grid with a wide left reading column and a
  right column for charts. Rules are thin brass lines, corners carry
  registration ticks instead of rounded cards.

## Hero concept
An astrolabe: the 64 characters of the base64 alphabet sit on a zodiac ring.
The eyepiece in the middle is a text field. Typing encodes the text with the
real hexowl code; every output character lights up on the ring and a
constellation line is drawn through them in order. The owl stands at a brass
telescope next to the ring and follows the pointer.

## Motion
Slow: the ring's alidade sweeps once a minute, stars twinkle, a meteor crosses
now and then, constellation lines draw themselves. Everything stops under
prefers-reduced-motion.

## Signature interactions
1. The zodiac ring encoder in the hero.
2. The star catalog: hovering or focusing a feature entry lights its star on
   the catalog chart beside the list.
3. The byte constellation in the playground: every byte becomes a star on a
   16 by 16 hex lattice (row is the high nibble, column the low nibble), joined
   in order, so different inputs draw different constellations.

## Illustration style
Engraved instrument plates: thin ink linework, flat navy and brass fills,
hex hatching on the owl's chest, lens rings for eyes. Drawn by hand in SVG
(site/illus.mjs), colors from --i-* tokens so both themes have their own
tones.
