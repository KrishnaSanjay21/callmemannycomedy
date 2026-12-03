// Clips row + lightbox. Nothing third-party loads until a tap: the iframe is
// created on open and removed on close.
export const CLIPS = [
  { platform: 'youtube', id: 'NEWVUI_1ihg', label: 'Green Card Bachelor' },
  { platform: 'tiktok', id: '7204961602138017070', label: 'TikTok clip 1' },
  { platform: 'tiktok', id: '7304053011226168619', label: 'TikTok clip 2' },
  { platform: 'instagram', id: 'CpTLWF2rh2o', label: 'Instagram reel 1' },
  { platform: 'instagram', id: 'Cn5ADLtL-G-', label: 'Instagram reel 2' },
];

const NAMES = { youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram' };

export function embedUrl(c) {
  switch (c.platform) {
    case 'youtube': return `https://www.youtube-nocookie.com/embed/${c.id}`;
    case 'tiktok': return `https://www.tiktok.com/embed/v2/${c.id}`;
    case 'instagram': return `https://www.instagram.com/reel/${c.id}/embed/`;
  }
  throw new Error(`unknown platform ${c.platform}`);
}

export function pageUrl(c) {
  switch (c.platform) {
    case 'youtube': return `https://www.youtube.com/watch?v=${c.id}`;
    case 'tiktok': return `https://www.tiktok.com/@callme_manny/video/${c.id}`;
    case 'instagram': return `https://www.instagram.com/reel/${c.id}/`;
  }
  throw new Error(`unknown platform ${c.platform}`);
}

// Simple inline glyphs (currentColor), decorative.
const GLYPHS = {
  youtube: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M16.6 2h-3.1v13.3a2.7 2.7 0 1 1-2.7-2.7c.3 0 .5 0 .8.1V9.6a5.8 5.8 0 1 0 5 5.7V8.6a7.4 7.4 0 0 0 4.3 1.4V6.9A4.3 4.3 0 0 1 16.6 2Z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.2" cy="6.8" r="1.3" fill="currentColor"/></svg>',
};

function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

export function initClips(root = document) {
  const host = root.querySelector ? root.querySelector('[data-clips]') : root;
  if (!host) return;

  // The dialog lives at the end of body, outside the copy windows, so it is
  // neither faded nor tab-blocked by the flight.
  const dlg = el('dialog', 'lightbox');
  dlg.setAttribute('aria-label', 'Clip player');
  const frame = el('div', 'lightbox__frame');
  const bar = el('div', 'lightbox__bar');
  const out = el('a', 'lightbox__out');
  out.target = '_blank';
  out.rel = 'noopener';
  out.href = 'https://www.youtube.com/@CallmeManny'; // replaced with the clip's own page on open
  const close = el('button', 'lightbox__close',
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close clip');
  bar.append(out, close);
  dlg.append(frame, bar);
  document.body.append(dlg);

  let trigger = null;

  function open(clip, from) {
    trigger = from;
    const portrait = clip.platform !== 'youtube';
    dlg.dataset.shape = portrait ? 'portrait' : 'wide';
    dlg.setAttribute('aria-label', clip.label);
    const f = document.createElement('iframe');
    f.src = embedUrl(clip);
    f.title = `${clip.label} on ${NAMES[clip.platform]}`;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.replaceChildren(f);
    out.href = pageUrl(clip);
    out.textContent = `Open on ${NAMES[clip.platform]}`;
    out.setAttribute('aria-label', `Open ${clip.label} on ${NAMES[clip.platform]} (new tab)`);
    // The flight is scroll-driven: freeze it while the dialog is up.
    document.documentElement.classList.add('lightbox-open');
    dlg.showModal();
    close.focus();
  }

  dlg.addEventListener('close', () => {
    frame.replaceChildren();
    document.documentElement.classList.remove('lightbox-open');
    const t = trigger; trigger = null;
    if (t && t.isConnected) t.focus({ preventScroll: true });
  });
  close.addEventListener('click', () => dlg.close());
  // Click on the backdrop (the dialog box itself) dismisses.
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  // Wheel / touch on the backdrop must not drive the flight underneath.
  const stop = (e) => { if (!frame.contains(e.target)) e.preventDefault(); };
  dlg.addEventListener('wheel', stop, { passive: false });
  dlg.addEventListener('touchmove', stop, { passive: false });

  host.replaceChildren(...CLIPS.map((clip, i) => {
    const b = el('button', `clip clip--${clip.platform}`);
    b.type = 'button';
    b.style.setProperty('--tilt', `${[-2.5, 1.5, -1, 2.5, -1.5][i % 5]}deg`);
    b.innerHTML = `<span class="clip__glyph">${GLYPHS[clip.platform]}</span>`
      + `<span class="clip__play" aria-hidden="true"></span>`
      + `<span class="clip__label"></span>`;
    b.querySelector('.clip__label').textContent = clip.label;
    b.setAttribute('aria-label', `Play ${clip.label} (${NAMES[clip.platform]})`);
    b.addEventListener('click', () => open(clip, b));
    return b;
  }));
}
