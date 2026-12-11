/* SmartQuestions – app bootstrap, router and global chrome */
window.SQ = window.SQ || {};
(function (SQ) {
  'use strict';
  const { esc, icon } = SQ.ui;
  const t = (...a) => SQ.t(...a);

  SQ.version = '1.2.0';

  const ROUTES = [
    [/^\/setup$/, 'setup', null],
    [/^\/$/, 'home', 'home'],
    [/^\/new$/, 'create', 'create'],
    [/^\/new\/(words)$/, 'create', 'create'],
    [/^\/settings$/, 'settings', 'settings'],
    [/^\/set\/([\w-]+)$/, 'set', 'home'],
    [/^\/set\/([\w-]+)\/(quiz|flashcards|words|practice|summary|chat|exam|pdf)$/, 'mode', 'home'],
  ];

  const NAV = [
    { key: 'home', href: '#/', icon: 'home' },
    { key: 'create', href: '#/new', icon: 'camera' },
    { key: 'settings', href: '#/settings', icon: 'settings' },
  ];

  let cleanup = null;
  let activeNav = null;

  function contrastText(hex) {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return L > 0.4 ? '#14141f' : '#ffffff';
  }

  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function applySettings() {
    const s = SQ.store.settings;
    const root = document.documentElement;
    root.lang = s.lang;
    root.dataset.theme = s.theme === 'auto' ? (darkQuery.matches ? 'dark' : 'light') : s.theme;
    root.dataset.font = s.fontSize;
    root.dataset.motion = s.animations ? 'on' : 'off';
    root.style.setProperty('--accent', s.accent);
    root.style.setProperty('--on-accent', contrastText(s.accent));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = root.dataset.theme === 'dark' ? '#14141f' : s.accent;
  }

  let activeSet = null;

  function navLinks(cls) {
    return NAV.map((n) => `<a href="${n.href}" data-nav="${n.key}" class="${activeNav === n.key ? 'active' : ''} ${n.key === 'create' ? cls : ''}" ${activeNav === n.key ? 'aria-current="page"' : ''}>${icon(n.icon)}<span>${esc(t('nav.' + n.key))}</span></a>`).join('');
  }

  function renderSidebar() {
    const side = document.getElementById('sidebar');
    if (!side) return;
    const recent = SQ.store.recentSets(6);
    const streak = SQ.store.streak();
    const other = SQ.store.settings.lang === 'sv' ? 'en' : 'sv';
    side.innerHTML = `
      <a href="#/" class="brand" aria-label="SmartQuestions"><img src="assets/logo.svg" alt="" width="38" height="38"><span>Smart<b>Questions</b></span></a>
      <a class="btn primary block" href="#/new">${icon('plus')} ${esc(t('home.newSet'))}</a>
      <nav class="side-nav" aria-label="${esc(t('nav.label'))}">${navLinks('')}</nav>
      ${recent.length ? `<div><div class="side-label">${esc(t('nav.recent'))}</div><div class="side-sets">${recent.map((s) => `
        <a class="side-set ${activeSet === s.id ? 'active' : ''}" href="#/set/${esc(s.id)}" style="--set:${SQ.ui.setColor(s)}"><span class="e">${esc(s.emoji || '📘')}</span><span>${esc(s.title)}</span></a>`).join('')}</div></div>` : ''}
      <div class="side-foot">
        <div class="side-streak">${icon('flame')}<div>${esc(streak.days ? t(streak.days === 1 ? 'home.streak1' : 'home.streak', { n: streak.days }) : t('nav.noStreak'))}<small>${esc(streak.today ? t('nav.doneToday') : t('nav.studyToday'))}</small></div></div>
        <button class="lang-toggle" type="button" data-lang-toggle title="${esc(t('nav.switchLang'))}">${icon('globe')} ${esc(SQ.i18n.langs.find((l) => l.code === other).name)}</button>
      </div>`;
  }

  function renderChrome() {
    const nav = document.getElementById('nav');
    nav.setAttribute('aria-label', t('nav.label'));
    nav.innerHTML = navLinks('cta');
    renderSidebar();
    const lt = document.getElementById('langToggle');
    const other = SQ.store.settings.lang === 'sv' ? 'en' : 'sv';
    lt.textContent = other.toUpperCase();
    lt.title = t('nav.switchLang');
    lt.setAttribute('aria-label', t('nav.switchLang'));
    document.title = 'SmartQuestions';
    SQ.applyI18n(document);
  }

  function refreshChrome() {
    applySettings();
    renderChrome();
  }

  function route() {
    const [rawPath, rawQuery] = location.hash.replace(/^#/, '').split('?');
    const path = decodeURIComponent(rawPath) || '/';
    SQ.app.query = new URLSearchParams(rawQuery || '');
    if (!SQ.store.settings.setupDone && path !== '/setup') { location.replace('#/setup'); return; }
    if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }

    const main = document.getElementById('main');
    for (const [re, view, nav] of ROUTES) {
      const m = path.match(re);
      if (!m) continue;
      activeNav = nav;
      activeSet = /^\/set\//.test(path) ? m[1] : null;
      document.body.classList.toggle('no-nav', view === 'setup');
      renderChrome();
      main.classList.remove('enter');
      void main.offsetWidth;
      main.classList.add('enter');
      try {
        cleanup = SQ.views[view](main, ...m.slice(1)) || null;
      } catch (e) {
        console.error(e);
        main.innerHTML = `<section class="card empty"><h1>${esc(t('errors.generic'))}</h1><a class="btn primary" href="#/">${esc(t('nav.home'))}</a></section>`;
      }
      window.scrollTo(0, 0);
      main.focus({ preventScroll: true });
      return;
    }
    location.replace('#/');
  }

  function rerender() { route(); }

  SQ.app = { applySettings, refreshChrome, rerender, renderSidebar };

  // ---------- Boot ----------
  applySettings();
  darkQuery.addEventListener('change', () => { if (SQ.store.settings.theme === 'auto') applySettings(); });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-lang-toggle]')) return;
    SQ.store.saveSettings({ lang: SQ.store.settings.lang === 'sv' ? 'en' : 'sv' });
    applySettings();
    rerender();
  });

  window.addEventListener('hashchange', route);
  route();

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})(window.SQ);
