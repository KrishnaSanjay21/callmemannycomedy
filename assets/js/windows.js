// The flight's copy windows, read the way the engine reads them
// (scrollcraft.js, worldflight: "hero" | "finale" | "from to [in [out]]"), so
// the map and the overlay can find where a block is fully on screen. Every
// position returned is t, in viewport-heights of scroll from the flight's top.

export function flightGeometry(flight) {
  let run = 0;
  const segs = [...flight.querySelectorAll('[data-sc-segment]')].map((el) => {
    const w = Math.max(parseFloat(el.dataset.scW) || 1.3, 0.1); // the engine's default and floor
    const s = { c0: run, c1: run + w, w };
    run += w;
    return s;
  });
  const seam = parseFloat(flight.dataset.scSeam);
  return { segs, total: Math.max(run, 0.001), seam: isNaN(seam) || seam <= 0 ? 0.12 : Math.min(Math.max(seam, 0.02), 0.4) };
}

// [start, end] of the block's plateau (opacity 1), in t.
export function plateau(spec, geo) {
  const { segs, total } = geo;
  const first = segs[0], last = segs[segs.length - 1];
  let from, to, rIn = 0.3, rOut = 0.3;
  spec = (spec || '').trim();
  if (spec === 'hero') { from = 0; to = first ? (0.62 * first.w) / total : 0.3; rIn = 0; rOut = 0.65; }
  else if (spec === 'finale') { from = last ? (last.c0 + 0.4 * last.w) / total : 0.7; to = 1; rIn = 0.55; rOut = 0; }
  else {
    const n = spec.split(/\s+/).map(parseFloat);
    from = isNaN(n[0]) ? 0 : n[0];
    to = n.length > 1 && !isNaN(n[1]) ? n[1] : from + 0.18;
    if (n.length > 2 && !isNaN(n[2])) rIn = n[2];
    if (n.length > 3 && !isNaN(n[3])) rOut = n[3];
  }
  if (to <= from) to = from + 0.05;
  const win = to - from;
  return [(from + win * rIn) * total, (to - win * rOut) * total];
}

// Where a jump to leg i lands: inside the plateau of the leg's first copy
// block (data-map-leg="i"), and inside the stretch where that leg's footage is
// fully faded in, so the reader arrives on the leg's own picture and words.
export function legTarget(flight, i) {
  const geo = flightGeometry(flight);
  const seg = geo.segs[i];
  if (!seg) return 0;
  if (i === 0) return 0;
  const lo = seg.c0 + geo.seam / 2;
  const hi = i < geo.segs.length - 1 ? seg.c1 - geo.seam / 2 : geo.total;
  const block = flight.querySelector(`[data-sc-copy][data-map-leg="${i}"]`);
  if (!block) return (lo + hi) / 2;
  const [a, b] = plateau(block.dataset.scWindow, geo);
  const s = Math.max(a, lo), e = Math.min(b, hi);
  return s <= e ? (s + e) / 2 : (a + b) / 2;
}
