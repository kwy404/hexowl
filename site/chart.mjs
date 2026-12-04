// Horizontal bar chart of the benchmark numbers, as an inline SVG string.
// Used at build time (no-JS fallback) and in the page (interactive island).
const SIZES = ['32 B', '1 KiB', '1 MiB'];
const OPS = ['base64 encode', 'base64 decode', 'hex encode', 'hex decode'];

/**
 * @param {{ runs: { runtime: string, ops: Record<string, Record<string, number | string>[]> }[] }} data
 * @param {number | string} rt index of the run
 * @param {number | string} op index in OPS
 * @param {number | string} size index in SIZES
 */
export function benchSvg(data, rt, op, size) {
  const run = data.runs[+rt];
  const rows = run.ops[OPS[+op]] || [];
  const key = SIZES[+size];
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const max = Math.max(...rows.map((r) => +r[key]), 1);
  const W = 720;
  const L = 190;
  const R = 80;
  const H = 34;
  const height = rows.length * H + 8;
  let out = `<svg viewBox="0 0 ${W} ${height}" role="img" aria-label="${esc(run.runtime + ', ' + OPS[+op] + ', ' + key)}">`;
  out += '<defs><linearGradient id="barGrad" x1="0" x2="1"><stop offset="0" stop-color="#45d9c8"/><stop offset="1" stop-color="#d4ae5b"/></linearGradient></defs>';
  rows.forEach((r, i) => {
    const y = i * H + 4;
    const v = +r[key];
    const w = Math.max(2, ((W - L - R) * v) / max);
    const us = String(r.name).startsWith('hexowl') && !String(r.name).includes('pure');
    out += `<text class="bar-label" x="0" y="${y + 19}">${esc(r.name)}</text>`;
    out += `<rect class="bar-bg" x="${L}" y="${y + 4}" width="${W - L - R}" height="20" rx="1"/>`;
    out += `<rect class="bar${us ? ' us' : ''}" x="${L}" y="${y + 4}" width="${w.toFixed(1)}" height="20" rx="1"><title>${esc(r.name)}: ${v} MB/s</title></rect>`;
    out += `<text class="bar-value" x="${(L + w + 8).toFixed(1)}" y="${y + 19}">${v}</text>`;
  });
  return out + '</svg>';
}

export const BENCH_SIZES = SIZES;
export const BENCH_OPS = OPS;
