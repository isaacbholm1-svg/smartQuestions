/* SmartQuestions – first-run setup wizard */
window.SQ = window.SQ || {};
(function (SQ) {
  'use strict';
  const { esc, icon, toast } = SQ.ui;
  const t = (...a) => SQ.t(...a);
  SQ.views = SQ.views || {};

  SQ.views.setup = function (main) {
    const st = SQ.store.settings;
    let step = 0;

    const themeOptions = () => [
      { value: 'auto', label: t('settings.themeAuto') },
      { value: 'light', label: t('settings.themeLight') },
      { value: 'dark', label: t('settings.themeDark') },
    ];

    const steps = [
      () => `
        <div class="setup-hero">
          <img src="assets/logo.svg" alt="" class="setup-logo" width="96" height="96">
          <h1>${esc(t('setup.welcome'))}</h1>
          <p class="muted">${esc(t('setup.tagline'))}</p>
        </div>
        <ul class="feature-list">
          <li>${icon('camera')}<span>${esc(t('setup.feat1'))}</span></li>
          <li>${icon('target')}<span>${esc(t('setup.feat2'))}</span></li>
          <li>${icon('pencil')}<span>${esc(t('setup.feat3'))}</span></li>
        </ul>
        <h2 class="h3">${icon('globe')} ${esc(t('setup.chooseLang'))}</h2>
        <div class="lang-choices">
          ${SQ.i18n.langs.map((l) => `<button type="button" class="choice ${st.lang === l.code ? 'selected' : ''}" data-lang="${l.code}" aria-pressed="${st.lang === l.code}"><span class="flag">${l.flag}</span>${esc(l.name)}</button>`).join('')}
        </div>
        <div class="row end"><button class="btn primary" data-next>${esc(t('common.next'))} ${icon('arrowRight')}</button></div>`,

      () => `
        <h1 class="h2">${icon('key')} ${esc(t('setup.keyTitle'))}</h1>
        <p>${esc(t('setup.keyIntro'))}</p>
        <ol class="steps-list">
          <li>${esc(t('setup.keyStep1'))} <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a></li>
          <li>${esc(t('setup.keyStep2'))}</li>
          <li>${esc(t('setup.keyStep3'))}</li>
        </ol>
        <label class="field">
          <span>${esc(t('settings.apiKey'))}</span>
          <div class="input-group">
            <input type="password" id="apiKey" autocomplete="off" spellcheck="false" placeholder="AIza…" value="${esc(st.apiKey)}">
            <button type="button" class="btn icon-btn ghost" data-toggle-key aria-label="${esc(t('settings.showKey'))}">${icon('eye')}</button>
          </div>
        </label>
        <p class="note">${icon('info')} <span>${esc(t('settings.keyPrivacy'))}</span></p>
        <div class="row between wrap">
          <button class="btn ghost" data-back>${icon('arrowLeft')} ${esc(t('common.back'))}</button>
          <div class="row wrap">
            <button class="btn ghost" data-demo>${esc(t('setup.skipDemo'))}</button>
            <button class="btn primary" data-test>${icon('check')} ${esc(t('setup.testKey'))}</button>
          </div>
        </div>`,

      () => `
        <h1 class="h2">${icon('palette')} ${esc(t('setup.styleTitle'))}</h1>
        <p class="muted">${esc(t('setup.styleIntro'))}</p>
        <label class="field"><span>${esc(t('settings.name'))}</span>
          <input id="name" maxlength="40" value="${esc(st.name)}" placeholder="${esc(t('settings.namePh'))}" autocomplete="given-name"></label>
        <div class="field"><span>${esc(t('settings.theme'))}</span>${SQ.ui.segmented('theme', themeOptions(), st.theme)}</div>
        <div class="field"><span>${esc(t('settings.accent'))}</span>${SQ.ui.accentPicker(st.accent)}</div>
        <div class="row between">
          <button class="btn ghost" data-back>${icon('arrowLeft')} ${esc(t('common.back'))}</button>
          <button class="btn primary lg" data-finish>${icon('sparkle')} ${esc(t('setup.finish'))}</button>
        </div>`,
    ];

    function render() {
      main.innerHTML = `<section class="card setup">
        <div class="dots" aria-label="${esc(t('setup.stepOf', { n: step + 1, total: steps.length }))}">
          ${steps.map((_, i) => `<span class="${i <= step ? 'on' : ''}"></span>`).join('')}
        </div>
        ${steps[step]()}
      </section>`;
      bind();
    }

    const on = (sel, fn) => { const el = main.querySelector(sel); if (el) el.addEventListener('click', fn); };
    const go = (n) => { step = n; render(); window.scrollTo(0, 0); };

    function bind() {
      on('[data-next]', () => go(step + 1));
      on('[data-back]', () => go(step - 1));

      main.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
        SQ.store.saveSettings({ lang: b.dataset.lang });
        SQ.app.refreshChrome();
        render();
      }));

      on('[data-toggle-key]', (e) => {
        const input = main.querySelector('#apiKey');
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        e.currentTarget.innerHTML = icon(show ? 'eyeOff' : 'eye');
      });

      on('[data-demo]', () => { SQ.store.saveSettings({ apiKey: '' }); go(2); });

      on('[data-test]', async (e) => {
        const btn = e.currentTarget;
        const key = main.querySelector('#apiKey').value.trim();
        if (!key) { toast(t('setup.keyMissing'), 'error'); return; }
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner"></span> ${esc(t('settings.testing'))}`;
        try {
          const models = await SQ.ai.listModels(key);
          SQ.store.saveSettings({ apiKey: key, models, model: SQ.ai.pickModel(models, st.model) });
          toast(t('settings.keyOk'), 'success');
          go(2);
        } catch (err) {
          toast(SQ.ai.errorMessage(err), 'error', 6000);
          btn.disabled = false;
          btn.innerHTML = `${icon('check')} ${esc(t('setup.testKey'))}`;
        }
      });

      const name = main.querySelector('#name');
      if (name) name.addEventListener('input', () => SQ.store.saveSettings({ name: name.value.trim() }));
      SQ.ui.bindSegmented(main, 'theme', (v) => { SQ.store.saveSettings({ theme: v }); SQ.app.applySettings(); });
      SQ.ui.bindAccent(main, (v) => { SQ.store.saveSettings({ accent: v }); SQ.app.applySettings(); });

      on('[data-finish]', () => {
        SQ.store.saveSettings({ setupDone: true });
        toast(t('setup.done'), 'success');
        location.hash = '#/';
      });
    }

    render();
  };
})(window.SQ);
