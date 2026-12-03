// The signature move: the crowd. A plane of audience silhouettes, seen from
// behind, sits at the bottom of the frame for the whole flight and reacts to
// how the reader scrolls: steady scrolling gets small nods, a fast flick sets
// off a laugh wave (heads bouncing, "HA" bursts), and at the peak ("I want to
// entertain the world.") the room goes dead still.

const PEAK = 'The World';
const NOD_BELOW = 0.4;   // px/ms
const ROAR_FROM = 1.6;   // px/ms

/** The crowd's mood for a smoothed scroll velocity (px/ms) on a given leg. */
export function moodFor(velocityPxPerMs, legLabel) {
  if (legLabel === PEAK) return 'still';
  const v = Math.abs(velocityPxPerMs) || 0;
  if (v < NOD_BELOW) return 'nod';
  if (v >= ROAR_FROM) return 'roar';
  return 'nod';
}

// ---------------------------------------------------------------- drawing --
const VB_W = 1600;
const VB_H = 160;
const SVG_NS = 'http://www.w3.org/2000/svg';

// Deterministic, so the room is the same on every visit.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => +n.toFixed(1);
const ellipse = (cx, cy, rx, ry) =>
  `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(2 * rx)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-2 * rx)} 0Z`;

// One person from behind, centred on x = 0 with the seat line at y = 0
// (positive y runs down, off the bottom of the frame). Returns one path per
// part; drawn as separate fills they union whatever their winding.
function person(r, hair) {
  const sw = 118 + r() * 46;            // shoulder width
  const sh = 56 + r() * 14;             // shoulder height above the seat line
  const hr = 23 + r() * 6;              // head radius
  const nw = 9 + r() * 4;               // half neck width
  const lean = (r() - 0.5) * 10;        // head sits a little off centre
  const hx = lean;
  const hy = -(sh + 10 + hr);
  const slope = 0.86 + r() * 0.12;      // how square the shoulders are
  const parts = [];
  // shoulders and back
  parts.push(
    `M${f(-sw / 2)} 60L${f(-sw / 2)} ${f(-sh * 0.42)}` +
    `C${f(-sw / 2)} ${f(-sh * slope)} ${f(-sw * 0.3)} ${f(-sh)} ${f(-nw * 2)} ${f(-sh)}` +
    `L${f(nw * 2)} ${f(-sh)}` +
    `C${f(sw * 0.3)} ${f(-sh)} ${f(sw / 2)} ${f(-sh * slope)} ${f(sw / 2)} ${f(-sh * 0.42)}` +
    `L${f(sw / 2)} 60Z`,
  );
  // neck
  parts.push(`M${f(hx - nw)} ${f(-sh + 4)}L${f(hx - nw)} ${f(hy)}L${f(hx + nw)} ${f(hy)}L${f(hx + nw)} ${f(-sh + 4)}Z`);
  // head
  parts.push(ellipse(hx, hy, hr * 0.86, hr));
  // ears: a small notch either side sells "head" over "ball"
  parts.push(ellipse(hx - hr * 0.84, hy + hr * 0.12, hr * 0.16, hr * 0.26));
  parts.push(ellipse(hx + hr * 0.84, hy + hr * 0.12, hr * 0.16, hr * 0.26));
  const top = hy - hr;
  switch (hair) {
    case 'afro':
      parts.push(ellipse(hx, hy - hr * 0.22, hr * 1.22, hr * 1.08));
      break;
    case 'puffs':
      parts.push(ellipse(hx - hr * 0.62, top + hr * 0.18, hr * 0.48, hr * 0.44));
      parts.push(ellipse(hx + hr * 0.62, top + hr * 0.18, hr * 0.48, hr * 0.44));
      break;
    case 'bun':
      parts.push(ellipse(hx + hr * 0.1, top - hr * 0.08, hr * 0.42, hr * 0.36));
      break;
    case 'hightop':
      parts.push(`M${f(hx - hr * 0.8)} ${f(hy - hr * 0.3)}L${f(hx - hr * 0.74)} ${f(top - hr * 0.5)}` +
        `Q${f(hx)} ${f(top - hr * 0.62)} ${f(hx + hr * 0.74)} ${f(top - hr * 0.5)}L${f(hx + hr * 0.8)} ${f(hy - hr * 0.3)}Z`);
      break;
    case 'cap': {
      // a cap worn forward: the dome, and the brim's edge poking out one side
      const s = r() < 0.5 ? -1 : 1;
      parts.push(ellipse(hx, hy - hr * 0.3, hr * 0.94, hr * 0.78));
      parts.push(`M${f(hx + s * hr * 0.5)} ${f(hy - hr * 0.22)}L${f(hx + s * hr * 1.42)} ${f(hy - hr * 0.08)}` +
        `L${f(hx + s * hr * 1.38)} ${f(hy + hr * 0.06)}L${f(hx + s * hr * 0.5)} ${f(hy + hr * 0.02)}Z`);
      break;
    }
    case 'beanie':
      parts.push(ellipse(hx, hy - hr * 0.34, hr * 0.92, hr * 0.86));
      parts.push(ellipse(hx, top - hr * 0.3, hr * 0.2, hr * 0.2));
      break;
    case 'long':
      parts.push(`M${f(hx - hr * 0.92)} ${f(hy)}Q${f(hx - hr * 1.05)} ${f(-sh + 6)} ${f(hx - hr * 1.3)} ${f(-sh + 14)}` +
        `L${f(hx + hr * 1.3)} ${f(-sh + 14)}Q${f(hx + hr * 1.05)} ${f(-sh + 6)} ${f(hx + hr * 0.92)} ${f(hy)}Z`);
      break;
    case 'locs':
      for (let i = -3; i <= 3; i++) {
        const x = hx + i * hr * 0.3;
        parts.push(`M${f(x - hr * 0.13)} ${f(hy - hr * 0.6)}L${f(x - hr * 0.1)} ${f(-sh + 8 + Math.abs(i) * 3)}` +
          `L${f(x + hr * 0.1)} ${f(-sh + 8 + Math.abs(i) * 3)}L${f(x + hr * 0.13)} ${f(hy - hr * 0.6)}Z`);
      }
      parts.push(ellipse(hx, hy - hr * 0.1, hr * 0.98, hr * 1.04));
      break;
    default: // close crop: a touch wider at the crown
      parts.push(ellipse(hx, hy - hr * 0.08, hr * 0.9, hr * 0.98));
  }
  return parts;
}

const HAIR = ['crop', 'afro', 'cap', 'crop', 'bun', 'hightop', 'long', 'crop', 'beanie', 'puffs', 'locs', 'crop'];

// Three rows. The row nearest the stage is smallest and highest in frame; the
// row in front of the reader is biggest and runs off the bottom edge.
const ROWS = [
  { n: 9, scale: 0.68, base: VB_H - 50, jitter: 0.3 },
  { n: 7, scale: 0.92, base: VB_H - 14, jitter: 0.25 },
  { n: 6, scale: 1.22, base: VB_H + 34, jitter: 0.2 },
];

function buildSvg(root) {
  const r = rng(0x4d414e4e); // "MANN"
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'crowd__room');
  svg.setAttribute('viewBox', `0 0 ${VB_W} ${VB_H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('aria-hidden', 'true');
  // Rim light: the stage lights catch the tops of heads and shoulders only.
  svg.innerHTML =
    '<defs><linearGradient id="crowd-rim" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" style="stop-color:var(--sc-accent);stop-opacity:0.35"/>' +
    '<stop offset="0.16" style="stop-color:var(--sc-accent);stop-opacity:0.3"/>' +
    '<stop offset="0.42" style="stop-color:var(--sc-accent);stop-opacity:0"/>' +
    '</linearGradient></defs>';
  const heads = [];
  let h = 0;
  ROWS.forEach((row, ri) => {
    const gap = VB_W / row.n;
    const offset = ri % 2 ? gap * 0.5 : gap * 0.2;
    for (let i = 0; i < row.n; i++) {
      const x = offset + i * gap + (r() - 0.5) * gap * row.jitter;
      const hair = HAIR[(h * 5 + ri * 3 + i) % HAIR.length];
      const p = person(r, hair);
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('transform', `translate(${f(x)} ${f(row.base)}) scale(${row.scale})`);
      const body = document.createElementNS(SVG_NS, 'g');
      body.setAttribute('class', 'crowd__head');
      // Stroke underneath, fill on top: only the outer half of the stroke
      // survives, so the rim sits on the silhouette's edge and never on the
      // seams between head, neck and shoulders.
      body.innerHTML = `<path class="crowd__rim" d="${p.join('')}"/>` +
        p.map((d) => `<path class="crowd__fill" d="${d}"/>`).join('');
      g.appendChild(body);
      svg.appendChild(g);
      heads.push({
        el: body,
        row: ri,
        scale: row.scale,
        x,
        phase: r() * Math.PI * 2,
        rate: 0.85 + r() * 0.5,         // nod speed, per head
        amp: 6 + r() * 8,               // roar bounce, 6-14px
        delay: x / VB_W * 0.55 + r() * 0.12, // the wave travels across the room
        tilt: (r() - 0.5) * 6,
        y: 0,
        rot: 0,
      });
      h++;
    }
  });
  root.appendChild(svg);
  return { svg, heads };
}

// ----------------------------------------------------------------- motion --
const SMOOTH_MS = 120;      // velocity smoothing
const BURST_MS = 900;       // a burst's whole life
const BURST_GAP_MS = 250;   // at most one new burst per this
const BURST_MAX = 3;        // alive at once

/** Mount the crowd into `el` and wire it to the scroll. */
export function initCrowd(el) {
  if (!el) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { svg, heads } = buildSvg(el);
  // Under reduced motion the room is drawn and never moves.
  if (reduce) return;

  let label = '';
  // Bubbling from the engine. Registered before ScrollCraft.mount, whose first
  // read publishes the opening leg synchronously.
  document.addEventListener('sc:waypoint', (e) => {
    label = e.detail && e.detail.label;
    if (label === PEAK) clearBursts(); // the room goes quiet at once
    wake();
  });

  // Screen px per SVG unit. `slice` scales by whichever axis needs more, so
  // on a wide box it is the width, not the height, that sets it.
  let pxPerUnit = 1;
  // Bounce heights below are in screen px for the 1440x900 room (0.9 px per
  // unit); a smaller room (a phone's) bounces proportionally less, so a
  // laughing head stays inside the crowd box.
  let ampScale = 1;
  const measure = () => {
    const b = svg.getBoundingClientRect();
    pxPerUnit = Math.max(b.width / VB_W, b.height / VB_H) || 1;
    ampScale = Math.min(1, pxPerUnit / 0.9);
  };
  addEventListener('resize', measure);
  measure();

  let raf = 0;
  let lastT = 0;
  let lastY = scrollY;
  let v = 0;                // smoothed velocity, px/ms
  let nod = 0;              // nod envelope, 0-1
  let roar = 0;             // roar envelope, 0-1
  let roarFrames = 0;       // consecutive frames in 'roar'
  let lastBurst = -Infinity;
  const bursts = new Set();
  let clock = 0;            // animation time, advances only while awake

  function clearBursts() {
    for (const b of bursts) { clearTimeout(b.timer); b.el.remove(); }
    bursts.clear();
  }

  function spawn(now) {
    // Someone near the middle of the frame, so a phone's crop shows it too.
    const box = el.getBoundingClientRect();
    const seen = heads.filter((hd) => {
      const r = hd.el.getBoundingClientRect();
      return hd.row > 0 && r.left > box.left + box.width * 0.06 && r.right < box.right - box.width * 0.06;
    });
    // ...and not one already laughing, so two bursts never stack.
    const free = seen.filter((hd) => ![...bursts].some((b) => Math.abs(b.x - hd.x) < VB_W * 0.12));
    if (!free.length) return;
    const hd = free[Math.floor(Math.random() * free.length)];
    const r = hd.el.getBoundingClientRect();
    const span = document.createElement('span');
    span.className = 'ha';
    span.textContent = 'HA';
    span.style.left = `${((r.left + r.right) / 2 - box.left).toFixed(1)}px`;
    span.style.top = `${(r.top - box.top).toFixed(1)}px`;
    span.style.setProperty('--ha-rot', `${(Math.random() * 24 - 12).toFixed(1)}deg`);
    span.style.setProperty('--ha-s', (0.8 + Math.random() * 0.45).toFixed(2));
    el.appendChild(span);
    const b = { el: span, timer: 0, x: hd.x };
    b.timer = setTimeout(() => { span.remove(); bursts.delete(b); wake(); }, BURST_MS);
    bursts.add(b);
    lastBurst = now;
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(Math.max(now - (lastT || now - 16), 1), 100);
    lastT = now;
    clock += dt / 1000;
    const y = scrollY;
    // A jump (a flick, a map click) lands in one frame; the smoothing turns
    // its distance into a burst of speed. Capped so a long jump is no louder.
    const raw = Math.max(-60, Math.min(60, (y - lastY) / dt));
    lastY = y;
    v += (raw - v) * (1 - Math.exp(-dt / SMOOTH_MS));

    const mood = moodFor(v, label);
    const moving = Math.abs(v) > 0.02;
    // A roar must hold for two frames, so a flick that lands on the peak (the
    // engine names the new leg a frame later) never sets off a laugh.
    roarFrames = mood === 'roar' ? roarFrames + 1 : 0;

    const nodTo = mood === 'still' ? 0 : (moving ? 1 : 0);
    const roarTo = mood === 'roar' ? 1 : 0;
    const k = (ms) => 1 - Math.exp(-dt / ms);
    nod += (nodTo - nod) * k(mood === 'still' ? 90 : nodTo > nod ? 160 : 520);
    roar += (roarTo - roar) * k(mood === 'still' ? 90 : roarTo > roar ? 70 : 650);

    if (roarFrames >= 2 && bursts.size < BURST_MAX && now - lastBurst >= BURST_GAP_MS) spawn(now);

    for (const hd of heads) {
      // nod: a 0-3px offset sine; roar: a 6-14px bounce, staggered across the room
      const nodY = 1.5 * (1 - Math.cos(clock * Math.PI * 2 * hd.rate + hd.phase)) * nod;
      const hop = Math.abs(Math.sin((clock * 2.4 - hd.delay) * Math.PI));
      const roarY = hd.amp * hop * roar;
      const ypx = (nodY + roarY) * ampScale;
      const rot = hd.tilt * roar * hop;
      if (Math.abs(ypx - hd.y) < 0.05 && Math.abs(rot - hd.rot) < 0.05) continue;
      hd.y = ypx; hd.rot = rot;
      hd.el.style.transform = `translateY(${(-ypx / (pxPerUnit * hd.scale)).toFixed(2)}px) rotate(${rot.toFixed(2)}deg)`;
    }

    // Idle: nothing moving, nobody laughing. The next scroll wakes it.
    if (Math.abs(v) < 0.005 && nod < 0.02 && roar < 0.03 && !bursts.size) {
      v = 0; nod = 0; roar = 0; roarFrames = 0; lastT = 0;
      for (const hd of heads) if (hd.y || hd.rot) { hd.y = 0; hd.rot = 0; hd.el.style.transform = ''; }
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  function wake() { if (!raf) raf = requestAnimationFrame(frame); }
  addEventListener('scroll', wake, { passive: true });
}
