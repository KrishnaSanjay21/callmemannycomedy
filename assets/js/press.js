// Press kit behaviour: Copy buttons, and clip links kept in step with clips.js.
// No embeds here; the three links go out to the platforms.
import { CLIPS, pageUrl } from './clips.js';

for (const a of document.querySelectorAll('a[data-clip]')) {
  const clip = CLIPS.find((c) => c.label === a.dataset.clip);
  if (clip) a.href = pageUrl(clip);
}

const status = document.querySelector('[data-copy-status]');

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  // Fallback for http origins and old browsers.
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
  document.body.append(ta);
  ta.select();
  const ok = document.execCommand('copy');
  ta.remove();
  if (!ok) throw new Error('copy failed');
}

for (const btn of document.querySelectorAll('button[data-copy]')) {
  const label = btn.querySelector('[data-copy-label]');
  let timer = 0;
  btn.addEventListener('click', async () => {
    const src = document.querySelector(btn.dataset.copy);
    let msg = 'Copied';
    try { await copyText(src.textContent.replace(/\s+/g, ' ').trim()); } catch { msg = 'Press Ctrl+C'; }
    label.textContent = msg;
    btn.dataset.state = msg === 'Copied' ? 'done' : 'fail';
    if (status) status.textContent = msg === 'Copied' ? 'Bio copied to clipboard' : 'Copy failed, select the text instead';
    clearTimeout(timer);
    timer = setTimeout(() => { label.textContent = 'Copy'; delete btn.dataset.state; if (status) status.textContent = ''; }, 1500);
  });
}
