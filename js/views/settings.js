/* SmartQuestions – settings & customisation */
window.SQ = window.SQ || {};
(function (SQ) {
  'use strict';
  const { esc, icon, toast } = SQ.ui;
  const t = (...a) => SQ.t(...a);
  SQ.views = SQ.views || {};

  const FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro'];

  SQ.views.settings = function (main) {
    const st = SQ.store.settings;

    function modelOptions() {
      const list = st.models && st.models.length ? st.models.map((m) => ({ id: m.id, label: m.label })) : FALLBACK_MODELS.map((id) => ({ id, label: id }));
      if (!list.some((m) => m.id === st.model)) list.unshift({ id: st.model, label: st.model });
      return list.map((m) => `<option value="${esc(m.id)}" ${m.id === st.model ? 'selected' : ''}>${esc(m.label)}${m.label !== m.id ? ` (${esc(m.id)})` : ''}</option>`).join('');
    }

    function render() {
      const demo = SQ.ai.isDemo();
      main.innerHTML = `
        <h1>${icon('settings')} ${esc(t('settings.title'))}</h1>

        <section class="card settings-section">
          <h2 class="h3">${icon('globe')} ${esc(t('settings.languageProfile'))}</h2>
          <div class="field"><span>${esc(t('settings.appLanguage'))}</span>
            ${SQ.ui.segmented('lang', SQ.i18n.langs.map((l) => ({ value: l.code, label: `${l.flag} ${l.name}` })), st.lang)}</div>
          <label class="field"><span>${esc(t('settings.contentLanguage'))}</span>
            <select data-set="contentLang">
              ${['auto', 'sv', 'en', 'book'].map((v) => `<option value="${v}" ${st.contentLang === v ? 'selected' : ''}>${esc(t('settings.contentLang.' + v))}</option>`).join('')}
            </select>
            <small class="muted">${esc(t('settings.contentLanguageHelp'))}</small></label>
          <label class="field"><span>${esc(t('settings.name'))}</span>
            <input data-set="name" maxlength="40" value="${esc(st.name)}" placeholder="${esc(t('settings.namePh'))}"></label>
        </section>

        <section class="card settings-section">
          <h2 class="h3">${icon('palette')} ${esc(t('settings.appearance'))}</h2>
          <div class="field"><span>${esc(t('settings.theme'))}</span>
            ${SQ.ui.segmented('theme', [{ value: 'auto', label: t('settings.themeAuto') }, { value: 'light', label: t('settings.themeLight') }, { value: 'dark', label: t('settings.themeDark') }], st.theme)}</div>
          <div class="field"><span>${esc(t('settings.accent'))}</span>${SQ.ui.accentPicker(st.accent)}</div>
          <div class="field"><span>${esc(t('settings.fontSize'))}</span>
            ${SQ.ui.segmented('fontSize', [{ value: 'sm', label: t('settings.fontSm') }, { value: 'md', label: t('settings.fontMd') }, { value: 'lg', label: t('settings.fontLg') }], st.fontSize)}</div>
          <label class="switch"><input type="checkbox" data-set="animations" ${st.animations ? 'checked' : ''}><span class="track"></span><span>${esc(t('settings.animations'))}</span></label>
        </section>

        <section class="card settings-section">
          <h2 class="h3">${icon('sparkle')} ${esc(t('settings.ai'))}</h2>
          <div class="status-line ${demo ? 'warn' : 'ok'}">${icon(demo ? 'info' : 'check')} ${esc(t(demo ? 'settings.statusDemo' : 'settings.statusOk'))}</div>
          <label class="field"><span>${esc(t('settings.apiKey'))}</span>
            <div class="input-group">
              <input type="password" data-key autocomplete="off" spellcheck="false" placeholder="AIza…" value="${esc(st.apiKey)}">
              <button type="button" class="btn icon-btn ghost" data-toggle-key aria-label="${esc(t('settings.showKey'))}">${icon('eye')}</button>
            </div>
            <small class="muted">${esc(t('settings.getKey'))} <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a></small>
          </label>
          <div class="row wrap">
            <button class="btn primary" data-save-key>${icon('check')} ${esc(t('settings.saveTest'))}</button>
            ${demo ? '' : `<button class="btn ghost danger-text" data-remove-key>${icon('trash')} ${esc(t('settings.removeKey'))}</button>`}
          </div>
          <p class="note">${icon('info')} <span>${esc(t('settings.keyPrivacy'))}</span></p>
          <label class="field"><span>${esc(t('settings.model'))}</span>
            <div class="input-group">
              <select data-set="model">${modelOptions()}</select>
              <button type="button" class="btn ghost" data-load-models ${demo ? 'disabled' : ''}>${icon('refresh')} ${esc(t('settings.loadModels'))}</button>
            </div>
            <small class="muted">${esc(t('settings.modelHelp'))}</small></label>
        </section>

        <section class="card settings-section">
          <h2 class="h3">${icon('graduation')} ${esc(t('settings.study'))}</h2>
          <div class="grid-2">
            <label class="field"><span>${esc(t('settings.defaultCount'))}</span>
              <select data-set="defaultCount">${[5, 10, 15, 20, 25, 30].map((n) => `<option ${n === st.defaultCount ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
            <div class="field"><span>${esc(t('settings.defaultDifficulty'))}</span>
              ${SQ.ui.segmented('difficulty', ['easy', 'medium', 'hard', 'mixed'].map((v) => ({ value: v, label: t('gen.diff.' + v) })), st.defaultDifficulty)}</div>
          </div>
          <div class="field"><span>${esc(t('settings.defaultStyle'))}</span>
            ${SQ.ui.segmented('style', ['book', 'mixed', 'creative'].map((v) => ({ value: v, label: t('gen.style.' + v) })), st.defaultStyle || 'mixed')}
            <small class="muted">${esc(t('gen.styleHelp'))}</small></div>
          ${SQ.words.canSpeak() ? `<div class="field"><span>${esc(t('settings.speechRate'))}</span>
            ${SQ.ui.segmented('speechRate', [{ value: '0.7', label: t('settings.speechSlow') }, { value: '0.9', label: t('settings.fontMd') }, { value: '1.1', label: t('settings.speechFast') }], String(st.speechRate || 0.9))}</div>` : ''}
        </section>

        <section class="card settings-section">
          <h2 class="h3">${icon('database')} ${esc(t('settings.data'))}</h2>
          <p class="muted small">${esc(t('settings.dataHelp'))}</p>
          <div class="row wrap">
            <button class="btn ghost" data-export>${icon('download')} ${esc(t('settings.export'))}</button>
            <label class="btn ghost">${icon('upload')} ${esc(t('settings.import'))}<input type="file" accept="application/json,.json" class="visually-hidden" data-import></label>
            <button class="btn ghost" data-example>${icon('sparkle')} ${esc(t('home.tryExample'))}</button>
            <button class="btn ghost" data-example-words>${icon('translate')} ${esc(t('home.tryWords'))}</button>
            <button class="btn ghost" data-setup>${icon('refresh')} ${esc(t('settings.rerunSetup'))}</button>
            <button class="btn ghost danger-text" data-reset>${icon('trash')} ${esc(t('settings.reset'))}</button>
          </div>
        </section>

        <section class="card settings-section about">
          <img src="assets/logo.svg" alt="" width="48" height="48">
          <div><strong>SmartQuestions</strong> <span class="muted small">v${esc(SQ.version)}</span>
            <p class="muted small">${esc(t('settings.about'))}</p></div>
        </section>`;
      bind();
    }

    const saved = () => toast(t('settings.saved'), 'success', 1600);

    function bind() {
      SQ.ui.bindSegmented(main, 'lang', (v) => { SQ.store.saveSettings({ lang: v }); SQ.app.refreshChrome(); render(); saved(); });
      SQ.ui.bindSegmented(main, 'theme', (v) => { SQ.store.saveSettings({ theme: v }); SQ.app.applySettings(); saved(); });
      SQ.ui.bindSegmented(main, 'fontSize', (v) => { SQ.store.saveSettings({ fontSize: v }); SQ.app.applySettings(); saved(); });
      SQ.ui.bindSegmented(main, 'difficulty', (v) => { SQ.store.saveSettings({ defaultDifficulty: v }); saved(); });
      SQ.ui.bindSegmented(main, 'style', (v) => { SQ.store.saveSettings({ defaultStyle: v }); saved(); });
      SQ.ui.bindSegmented(main, 'speechRate', (v) => { SQ.store.saveSettings({ speechRate: Number(v) }); SQ.words.speak(t('settings.speechTest'), SQ.store.settings.lang === 'sv' ? 'svenska' : 'english'); });
      SQ.ui.bindAccent(main, (v) => { SQ.store.saveSettings({ accent: v }); SQ.app.applySettings(); });

      main.querySelectorAll('[data-set]').forEach((el) => {
        const key = el.dataset.set;
        el.addEventListener('change', () => {
          let v = el.type === 'checkbox' ? el.checked : el.value;
          if (key === 'defaultCount') v = Number(v);
          if (key === 'name') v = String(v).trim();
          SQ.store.saveSettings({ [key]: v });
          if (key === 'animations') SQ.app.applySettings();
          saved();
        });
      });

      main.querySelector('[data-toggle-key]').addEventListener('click', (e) => {
        const input = main.querySelector('[data-key]');
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        e.currentTarget.innerHTML = icon(show ? 'eyeOff' : 'eye');
      });

      main.querySelector('[data-save-key]').addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        const key = main.querySelector('[data-key]').value.trim();
        if (!key) { toast(t('setup.keyMissing'), 'error'); return; }
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner"></span> ${esc(t('settings.testing'))}`;
        try {
          const models = await SQ.ai.listModels(key);
          SQ.store.saveSettings({ apiKey: key, models, model: SQ.ai.pickModel(models, st.model) });
          toast(t('settings.keyOk'), 'success');
          render();
        } catch (err) {
          toast(SQ.ai.errorMessage(err), 'error', 7000);
          btn.disabled = false;
          btn.innerHTML = `${icon('check')} ${esc(t('settings.saveTest'))}`;
        }
      });

      const rm = main.querySelector('[data-remove-key]');
      if (rm) rm.addEventListener('click', async () => {
        if (await SQ.ui.confirmDialog(t('settings.removeKeyConfirm'), { danger: true, ok: t('settings.removeKey') })) {
          SQ.store.saveSettings({ apiKey: '' });
          render();
        }
      });

      main.querySelector('[data-load-models]').addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        try {
          const models = await SQ.ai.listModels();
          SQ.store.saveSettings({ models, model: SQ.ai.pickModel(models, st.model) });
          toast(t('settings.modelsLoaded', { n: models.length }), 'success');
          render();
        } catch (err) {
          toast(SQ.ai.errorMessage(err), 'error', 7000);
          btn.disabled = false;
        }
      });

      main.querySelector('[data-export]').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(SQ.store.exportData(), null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `smartquestions-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      });

      main.querySelector('[data-import]').addEventListener('change', async (e) => {
        const file = e.target.files[0];
        e.target.value = '';
        if (!file) return;
        try {
          const n = SQ.store.importData(JSON.parse(await file.text()));
          toast(t('settings.imported', { n }), 'success');
        } catch {
          toast(t('settings.importError'), 'error');
        }
      });

      [['[data-example]', 'math'], ['[data-example-words]', 'words']].forEach(([sel, kind]) => main.querySelector(sel).addEventListener('click', () => {
        const set = SQ.demo.createExampleSet(kind);
        SQ.store.saveSet(set);
        location.hash = `#/set/${set.id}`;
      }));

      main.querySelector('[data-setup]').addEventListener('click', () => {
        SQ.store.saveSettings({ setupDone: false });
        location.hash = '#/setup';
      });

      main.querySelector('[data-reset]').addEventListener('click', async () => {
        if (await SQ.ui.confirmDialog(t('settings.resetConfirm'), { danger: true, ok: t('settings.reset') })) {
          SQ.store.clearAll();
          location.hash = '#/setup';
          location.reload();
        }
      });
    }

    render();
  };
})(window.SQ);
