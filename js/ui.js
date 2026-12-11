/* SmartQuestions – shared UI helpers (escaping, icons, toasts, dialogs, images, effects) */
window.SQ = window.SQ || {};
(function (SQ) {
  'use strict';

  const t = (...a) => SQ.t(...a);

  // ---------- Escaping & light formatting ----------
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

  /** Escaped text with line breaks kept. */
  const text = (s) => esc(s).replace(/\r?\n/g, '<br>');

  function inline(s) {
    return s
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
  }

  /** Very small, safe markdown renderer: escapes everything first. */
  function md(src) {
    const lines = esc(src).split(/\r?\n/);
    let html = '';
    let list = null;
    const close = () => { if (list) { html += `</${list}>`; list = null; } };
    for (const raw of lines) {
      const line = raw.trimEnd();
      let m;
      if ((m = line.match(/^\s*[-*•]\s+(.*)$/))) {
        if (list !== 'ul') { close(); html += '<ul>'; list = 'ul'; }
        html += `<li>${inline(m[1])}</li>`;
      } else if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) {
        if (list !== 'ol') { close(); html += '<ol>'; list = 'ol'; }
        html += `<li>${inline(m[1])}</li>`;
      } else if ((m = line.match(/^#{1,6}\s+(.*)$/))) {
        close(); html += `<h4>${inline(m[1])}</h4>`;
      } else if (!line.trim()) {
        close();
      } else {
        close(); html += `<p>${inline(line)}</p>`;
      }
    }
    close();
    return html;
  }

  // ---------- Icons (inline SVG, stroke style) ----------
  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    arrowRight: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    refresh: '<path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    cards: '<rect x="3" y="7" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
    pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8M10 9H8"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    sparkle: '<path d="M12 3l1.9 5.6 5.6 1.9-5.6 1.9L12 18l-1.9-5.6-5.6-1.9 5.6-1.9z"/><path d="M19 3v4M17 5h4"/>',
    lightbulb: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    palette: '<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.7 1.7-1.7H16c3.1 0 5.6-2.5 5.6-5.6C22 6 17.5 2 12 2z"/>',
    shuffle: '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/>',
    send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
    printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    play: '<path d="M6 4l14 8-14 8z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    flip: '<path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    volume: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    puzzle: '<path d="M4 7h3a2 2 0 1 1 4 0h3v3a2 2 0 1 1 0 4v3h-3a2 2 0 1 0-4 0H4v-3a2 2 0 1 0 0-4z"/><path d="M18 4h2v2M20 18v2h-2"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    translate: '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    graduation: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
    pin: '<path d="M9 4h6l-1 5 4 4H6l4-4-1-5z"/><path d="M12 13v8"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    pdf: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    share: '<path d="M12 3v12"/><path d="m7 8 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
    chevUp: '<path d="m6 15 6-6 6 6"/>',
    chevDown: '<path d="m6 9 6 6 6-6"/>',
    exam: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="m9 12 2 2 4-4"/><path d="M9 17h6"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    grip: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
  };
  const icon = (name, cls = '') =>
    `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

  // ---------- Misc helpers ----------
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];

  function formatDate(ts) {
    try {
      return new Date(ts).toLocaleDateString(SQ.store.settings.lang === 'sv' ? 'sv-SE' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch { return ''; }
  }

  const safeImg = (src) => (typeof src === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(src) ? src : '');

  // ---------- Toasts ----------
  function toast(msg, type = 'info', ms = 3400) {
    const host = document.getElementById('toasts');
    if (!host) return;
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = `${icon(type === 'error' ? 'info' : type === 'success' ? 'check' : 'sparkle')}<span></span>`;
    el.querySelector('span').textContent = msg;
    host.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, ms);
  }

  // ---------- Dialogs ----------
  function confirmDialog(message, { ok, cancel, danger } = {}) {
    return new Promise((resolve) => {
      const d = document.createElement('dialog');
      d.className = 'dialog';
      d.innerHTML = `<form method="dialog">
        <p>${esc(message)}</p>
        <div class="row end">
          <button value="cancel" class="btn ghost">${esc(cancel || t('common.cancel'))}</button>
          <button value="ok" class="btn ${danger ? 'danger' : 'primary'}">${esc(ok || t('common.ok'))}</button>
        </div></form>`;
      document.body.appendChild(d);
      d.addEventListener('close', () => { resolve(d.returnValue === 'ok'); d.remove(); });
      d.showModal();
    });
  }

  function promptDialog(message, value = '') {
    return new Promise((resolve) => {
      const d = document.createElement('dialog');
      d.className = 'dialog';
      d.innerHTML = `<form method="dialog">
        <label class="field"><span>${esc(message)}</span><input name="v" value="${esc(value)}" maxlength="120"></label>
        <div class="row end">
          <button value="cancel" class="btn ghost" formnovalidate>${esc(t('common.cancel'))}</button>
          <button value="ok" class="btn primary">${esc(t('common.save'))}</button>
        </div></form>`;
      document.body.appendChild(d);
      const input = d.querySelector('input');
      d.addEventListener('close', () => { resolve(d.returnValue === 'ok' ? input.value.trim() : null); d.remove(); });
      d.showModal();
      input.select();
    });
  }

  function lightbox(src) {
    const d = document.createElement('dialog');
    d.className = 'dialog lightbox';
    d.innerHTML = `<form method="dialog"><img src="${esc(src)}" alt=""><button class="btn icon-btn lightbox-close" aria-label="${esc(t('common.close'))}">${icon('x')}</button></form>`;
    document.body.appendChild(d);
    d.addEventListener('close', () => d.remove());
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    d.showModal();
  }

  // ---------- Busy overlay ----------
  function busy(messages = []) {
    const ctrl = new AbortController();
    const el = document.createElement('div');
    el.className = 'busy';
    el.setAttribute('role', 'alertdialog');
    el.setAttribute('aria-busy', 'true');
    el.innerHTML = `<div class="busy-card">
        <div class="loader"><img src="assets/logo.svg" alt=""></div>
        <p data-msg aria-live="polite">${esc(messages[0] || '')}</p>
        <div class="busy-bar"><span></span></div>
        <button class="btn ghost sm" data-cancel>${esc(t('common.cancel'))}</button>
      </div>`;
    document.body.appendChild(el);
    let i = 0;
    const timer = setInterval(() => {
      if (messages.length > 1 && i < messages.length - 1) {
        i++;
        el.querySelector('[data-msg]').textContent = messages[i];
      }
    }, 3500);
    el.querySelector('[data-cancel]').addEventListener('click', () => ctrl.abort());
    el.querySelector('[data-cancel]').focus();
    return { signal: ctrl.signal, close() { clearInterval(timer); el.remove(); } };
  }

  // ---------- Images ----------
  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { resolve(img); setTimeout(() => URL.revokeObjectURL(url), 0); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
      img.src = url;
    });
  }

  function drawScaled(img, maxDim, quality) {
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return c.toDataURL('image/jpeg', quality);
  }

  /** Returns a compressed full image (for the AI) and a small thumbnail (for display). */
  async function processImage(file) {
    const img = await loadImage(file);
    const dataUrl = drawScaled(img, 1600, 0.85);
    const thumb = drawScaled(img, 320, 0.7);
    return { dataUrl, thumb, mime: 'image/jpeg', base64: dataUrl.split(',')[1] };
  }

  // ---------- Controls shared by setup + settings ----------
  const ACCENTS = ['#6C5CE7', '#0984E3', '#00A884', '#E17055', '#E84393', '#D63031', '#00838F', '#F39C12'];

  function segmented(name, options, current) {
    return `<div class="segmented" role="radiogroup" data-seg="${esc(name)}">${options
      .map((o) => `<button type="button" role="radio" aria-checked="${o.value === current}" data-value="${esc(o.value)}">${esc(o.label)}</button>`)
      .join('')}</div>`;
  }

  function bindSegmented(root, name, onChange) {
    root.querySelectorAll(`[data-seg="${name}"] [data-value]`).forEach((b) =>
      b.addEventListener('click', () => {
        b.parentElement.querySelectorAll('[data-value]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
        onChange(b.dataset.value);
      })
    );
  }

  const segValue = (root, name, fallback) =>
    root.querySelector(`[data-seg="${name}"] [aria-checked="true"]`)?.dataset.value ?? fallback;

  function accentPicker(current) {
    const cur = String(current || '').toLowerCase();
    return `<div class="swatches">${ACCENTS.map(
      (c) => `<button type="button" class="swatch ${c.toLowerCase() === cur ? 'selected' : ''}" style="--c:${c}" data-accent="${c}" aria-label="${c}"></button>`
    ).join('')}<label class="swatch custom ${ACCENTS.some((c) => c.toLowerCase() === cur) ? '' : 'selected'}" title="${esc(t('settings.customColor'))}">
      <input type="color" value="${esc(current)}" data-accent-custom aria-label="${esc(t('settings.customColor'))}">${icon('palette')}</label></div>`;
  }

  function bindAccent(root, onChange) {
    const all = () => root.querySelectorAll('.swatch');
    root.querySelectorAll('[data-accent]').forEach((b) =>
      b.addEventListener('click', () => {
        all().forEach((x) => x.classList.toggle('selected', x === b));
        onChange(b.dataset.accent);
      })
    );
    const custom = root.querySelector('[data-accent-custom]');
    if (custom) custom.addEventListener('input', () => {
      all().forEach((x) => x.classList.toggle('selected', x === custom.parentElement));
      onChange(custom.value);
    });
  }

  function progressBar(value, total) {
    const pct = total ? Math.round((value / total) * 100) : 0;
    return `<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${value}"><span style="width:${pct}%"></span></div>`;
  }

  // ---------- Confetti ----------
  function confetti() {
    if (!SQ.store.settings.animations || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas');
    c.className = 'confetti';
    document.body.appendChild(c);
    const ctx = c.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const W = innerWidth, H = innerHeight;
    c.width = W * dpr; c.height = H * dpr;
    ctx.scale(dpr, dpr);
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#6C5CE7';
    const colors = [accent, '#FFC542', '#3DD598', '#FF6B6B', '#4FC3F7'];
    const parts = Array.from({ length: 150 }, () => ({
      x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35,
      vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 13 - 4,
      s: Math.random() * 7 + 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
      c: colors[Math.floor(Math.random() * colors.length)],
    }));
    const start = performance.now();
    (function frame(now) {
      const el = now - start;
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.globalAlpha = Math.max(0, 1 - el / 2800);
        ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      }
      if (el < 2800) requestAnimationFrame(frame); else c.remove();
    })(start);
  }

  // ---------- Study set colours, customise dialog, downloads ----------
  const SET_COLORS = ['#7C5CFF', '#0984E3', '#00A884', '#F7931E', '#E84393', '#E8590C', '#00838F', '#D63031', '#6D4C41', '#2D3436'];
  const SET_EMOJIS = ['📘', '📗', '📕', '📙', '🧮', '🔬', '🧪', '🌍', '🏛️', '🗣️', '🇬🇧', '🇸🇪', '🇪🇸', '🇩🇪', '🇫🇷', '🎨', '🎵', '💻', '⚽', '🧠', '📐', '🌱', '⚡', '🦠'];

  function setColor(set) {
    if (set && set.color && /^#[0-9a-f]{6}$/i.test(set.color)) return set.color;
    let h = 0;
    for (const ch of String((set && set.id) || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return SET_COLORS[h % SET_COLORS.length];
  }

  /** Let the user pick an emoji and a colour for a study set. Resolves true when saved. */
  function customizeDialog(set) {
    return new Promise((resolve) => {
      const d = document.createElement('dialog');
      d.className = 'dialog customize';
      const cur = setColor(set).toLowerCase();
      d.innerHTML = `<form method="dialog">
        <h2 class="h3">${icon('palette')} ${esc(t('set.customize'))}</h2>
        <label class="field"><span>${esc(t('set.emoji'))}</span>
          <div class="emoji-grid">${SET_EMOJIS.map((e) => `<button type="button" class="emoji-pick ${e === set.emoji ? 'selected' : ''}" data-emoji="${e}">${e}</button>`).join('')}</div>
          <input data-emoji-input maxlength="4" value="${esc(set.emoji || '📘')}" aria-label="${esc(t('set.emoji'))}" class="emoji-input"></label>
        <div class="field"><span>${esc(t('set.color'))}</span>
          <div class="swatches">${SET_COLORS.map((c) => `<button type="button" class="swatch ${c.toLowerCase() === cur ? 'selected' : ''}" style="--c:${c}" data-color="${c}" aria-label="${c}"></button>`).join('')}</div></div>
        <div class="row end">
          <button value="cancel" class="btn ghost">${esc(t('common.cancel'))}</button>
          <button value="ok" class="btn primary">${esc(t('common.save'))}</button>
        </div></form>`;
      let color = cur;
      const input = d.querySelector('[data-emoji-input]');
      d.querySelectorAll('[data-emoji]').forEach((b) => b.addEventListener('click', () => {
        d.querySelectorAll('[data-emoji]').forEach((x) => x.classList.toggle('selected', x === b));
        input.value = b.dataset.emoji;
      }));
      d.querySelectorAll('[data-color]').forEach((b) => b.addEventListener('click', () => {
        d.querySelectorAll('[data-color]').forEach((x) => x.classList.toggle('selected', x === b));
        color = b.dataset.color;
      }));
      document.body.appendChild(d);
      d.addEventListener('close', () => {
        const ok = d.returnValue === 'ok';
        if (ok) {
          set.emoji = input.value.trim().slice(0, 4) || '📘';
          set.color = color;
        }
        resolve(ok);
        d.remove();
      });
      d.showModal();
    });
  }

  function download(filename, content, type = 'application/json') {
    const blob = content instanceof Blob ? content : new Blob([content], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  const slug = (s) => String(s || 'smartquestions').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'smartquestions';

  SQ.ui = {
    SET_COLORS, setColor, customizeDialog, download, slug,
    esc, text, md, icon, uid, shuffle, pickRandom, formatDate, safeImg,
    toast, confirmDialog, promptDialog, lightbox, busy, processImage,
    ACCENTS, segmented, bindSegmented, segValue, accentPicker, bindAccent, progressBar, confetti,
  };
})(window.SQ);
