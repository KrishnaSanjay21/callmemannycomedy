// Page wiring. The engine (scrollcraft.js, loaded deferred before this module)
// drives the flight; everything bespoke lives in its own module.
import { initMap } from './map.js';
import { initCrowd } from './crowd.js';
import { initClips } from './clips.js';
import { flightGeometry, plateau } from './windows.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

initMap(document);
initClips(document);
// Before mount: the engine publishes the opening leg on its first read.
initCrowd(document.querySelector('[data-crowd]'));
// The engine sends every coarse pointer to the portrait (-m) legs, whatever
// the shape of the screen, so a landscape iPad or a rotated phone would get a
// 9:16 clip cropped to a strip. The set is chosen once, at mount, from the
// shape of the screen on arrival (a rotation later keeps it).
if (innerWidth > innerHeight) {
  document.querySelectorAll('#flight [data-sc-src-mobile]').forEach((v) => v.removeAttribute('data-sc-src-mobile'));
}
// Exposed for the verification harness (worldflight-assert reads __sc.clips).
window.__sc = window.ScrollCraft.mount(document);

// The spacer is sized once at mount; re-measure once the window and the fonts
// have settled (worldflight.md §7b).
function relayout() { dispatchEvent(new Event('resize')); }
addEventListener('load', relayout);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);

// Under reduced motion the flight is hidden and #fallback carries the story,
// so none of the overlay upkeep below has anything to do.
if (!reduce) initOverlay(document.querySelector('[data-sc-world-copy]'));

// Copy-layer upkeep the engine leaves to the page, once per frame:
//  - each scrim follows the strongest copy block that sits on it, so the frame
//    is only darkened where (and while) text is;
//  - a block that is not legible keeps its text in the accessibility tree
//    (screen readers read the whole story from any scroll position) but its
//    links and buttons leave the tab order, so Tab never lands on a control
//    the reader cannot see. If focus reaches one anyway (a screen reader's
//    focus mode), the flight scrolls to that block's window;
//  - `.slam` type lands from slightly oversize as its window opens.
function initOverlay(layer) {
  if (!layer) return;
  const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';
  const blocks = [...layer.querySelectorAll('[data-sc-copy]')].map((el) => ({
    el, scrim: el.dataset.scrim, slam: el.querySelector('.slam'), op: -1, hidden: null,
  }));
  // Controls mounted later (Task 6's clip row) are picked up on each change.
  function setTabbable(b, on) {
    b.el.querySelectorAll(FOCUSABLE).forEach((c) => {
      if (on) {
        if (c.dataset.tabWas !== undefined) {
          if (c.dataset.tabWas) c.setAttribute('tabindex', c.dataset.tabWas); else c.removeAttribute('tabindex');
          delete c.dataset.tabWas;
        }
      } else if (c.dataset.tabWas === undefined) {
        c.dataset.tabWas = c.getAttribute('tabindex') || '';
        c.setAttribute('tabindex', '-1');
      }
    });
  }

  // Where a block's window is fully open, in px of scroll.
  const flight = layer.closest('[data-sc-mode="worldflight"]');
  function plateauY(el) {
    const [a, b] = plateau(el.dataset.scWindow, flightGeometry(flight));
    return Math.round(((a + b) / 2) * innerHeight);
  }
  layer.addEventListener('focusin', (e) => {
    const b = blocks.find((x) => x.el.contains(e.target));
    if (b && (parseFloat(b.el.style.opacity) || 0) < 0.5) {
      scrollTo({ top: plateauY(b.el), behavior: 'instant' });
    }
  });
  const scrims = new Map([...layer.querySelectorAll('[data-scrim]:not([data-sc-copy])')].map((el) => [el.dataset.scrim, { el, op: -1 }]));

  // The copy's opacity only changes when the engine re-reads the scroll, so
  // the loop runs while the page moves and sleeps once a few frames pass with
  // nothing to update. Scroll, resize, a waypoint or focus wakes it.
  let raf = 0, still = 0, woke = 0;
  function frame() {
    raf = 0;
    let changed = false;
    const level = new Map();
    for (const b of blocks) {
      const op = parseFloat(b.el.style.opacity) || 0;
      if (b.scrim) level.set(b.scrim, Math.max(level.get(b.scrim) || 0, op));
      if (op === b.op) continue;
      changed = true;
      b.op = op;
      const hidden = op < 0.5;
      if (hidden !== b.hidden) { setTabbable(b, !hidden); b.hidden = hidden; }
      if (b.slam) b.slam.style.transform = `scale(${(1 + (1 - op) * 0.16).toFixed(4)})`;
    }
    for (const [key, s] of scrims) {
      const op = level.get(key) || 0;
      if (Math.abs(op - s.op) > 0.002) { s.el.style.opacity = op.toFixed(3); s.op = op; changed = true; }
    }
    still = changed ? 0 : still + 1;
    // Sleep only after a few quiet frames and a quiet 300ms: the engine reads
    // the scroll on its own frame, which on a busy device can land later.
    if (still < 4 || performance.now() - woke < 300) raf = requestAnimationFrame(frame);
  }
  function wake() { still = 0; woke = performance.now(); if (!raf) raf = requestAnimationFrame(frame); }
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake);
  addEventListener('load', wake);
  document.addEventListener('sc:waypoint', wake);
  layer.addEventListener('focusin', wake);
  wake();
}
