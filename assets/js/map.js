// The route map: seven waypoint buttons that follow the flight and jump it.
// The engine publishes the current leg on `sc:waypoint`; it draws no rail.
import { legTarget } from './windows.js';

export function initMap(root) {
  const nav = root.querySelector('nav.map');
  const flight = root.querySelector('[data-sc-mode="worldflight"]');
  if (!nav || !flight) return;
  const buttons = [...nav.querySelectorAll('button[data-leg]')];

  const mark = (index) => {
    buttons.forEach((b) => b.setAttribute('aria-current', String(+b.dataset.leg === index)));
  };

  // Listen before the engine mounts: its first read publishes leg 0 (or the
  // restored leg after a reload) synchronously.
  root.addEventListener('sc:waypoint', (e) => mark(e.detail.index));

  nav.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-leg]');
    if (!b) return;
    // Land where the leg's first copy block is fully up and the leg's footage
    // has fully crossfaded in (windows.js), not at the leg's first frame:
    // most legs open their copy part way in.
    scrollTo({ top: Math.round(legTarget(flight, +b.dataset.leg) * innerHeight), behavior: 'instant' });
  });
}
