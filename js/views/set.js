/* SmartQuestions – study set overview */
window.SQ = window.SQ || {};
(function (SQ) {
  'use strict';
  const { esc, icon, md, toast } = SQ.ui;
  const t = (...a) => SQ.t(...a);
  SQ.views = SQ.views || {};

  function status(set, key) {
    switch (key) {
      case 'quiz': {
        if (!set.quiz) return t('set.notCreated');
        const last = set.stats.quiz[set.stats.quiz.length - 1];
        return t('set.nQuestions', { n: set.quiz.questions.length }) + (last ? ` · ${Math.round((last.score / last.total) * 100)}%` : '');
      }
      case 'flashcards': {
        if (!set.flashcards) return t('set.notCreated');
        const cards = set.flashcards.cards;
        return t('set.nCards', { n: cards.length, m: cards.filter((c) => (c.box || 1) >= 4).length });
      }
      case 'words': {
        if (!set.words || !set.words.pairs.length) return t('set.addWords');
        const p = set.words.pairs;
        return t('set.nWords', { n: p.length, m: p.filter((x) => (x.box || 1) >= 4).length });
      }
      case 'practice':
        return set.practice ? t('set.nExercises', { n: set.practice.exercises.length }) : t('set.notCreated');
      case 'summary':
        return set.summary ? t('set.ready') : t('set.notCreated');
      case 'chat':
        return set.chat.length ? t('set.nMessages', { n: set.chat.length }) : t('set.askAnything');
      default: return '';
    }
  }

  SQ.views.set = function (main, id) {
    const set = SQ.store.getSet(id);
    if (!set) { main.innerHTML = SQ.views.notFound(); return; }
    const a = set.analysis || {};
    const meta = [set.subject, set.level, SQ.ui.formatDate(set.createdAt)].filter(Boolean).join(' · ');

    main.innerHTML = `
      <a class="back" href="#/">${icon('arrowLeft')} ${esc(t('nav.home'))}</a>
      <header class="set-head">
        <div class="set-emoji xl">${esc(set.emoji || '📘')}</div>
        <div class="grow">
          <h1>${esc(set.title)}</h1>
          <p class="muted">${esc(meta)}${set.example ? ` · <span class="pill">${esc(t('set.example'))}</span>` : ''}</p>
        </div>
        <div class="row">
          <button class="btn icon-btn ghost" data-rename aria-label="${esc(t('set.rename'))}" title="${esc(t('set.rename'))}">${icon('pencil')}</button>
          <button class="btn icon-btn ghost danger-text" data-delete aria-label="${esc(t('set.delete'))}" title="${esc(t('set.delete'))}">${icon('trash')}</button>
        </div>
      </header>

      <div class="mode-grid">
        ${SQ.modes.list.map((m) => `
          <a class="mode-card" href="#/set/${esc(set.id)}/${m.key}" style="--mode:${m.color}">
            <span class="mode-icon">${icon(m.icon)}</span>
            <span class="mode-title">${esc(t('mode.' + m.key))}</span>
            <span class="mode-desc">${esc(t('mode.' + m.key + '.desc'))}</span>
            <span class="mode-status">${esc(status(set, m.key))}</span>
          </a>`).join('')}
      </div>

      <section class="card">
        <h2 class="h3">${icon('book')} ${esc(t('set.about'))}</h2>
        ${a.summary ? `<p>${esc(a.summary)}</p>` : ''}
        ${a.topics && a.topics.length ? `<div class="chips">${a.topics.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : ''}
        ${set.goal ? `<div class="goal">${icon('target')}<div><strong>${esc(t('set.yourGoal'))}</strong><p>${esc(set.goal)}</p></div></div>` : ''}
      </section>

      ${a.keyFacts && a.keyFacts.length ? `
        <details class="card" open>
          <summary>${icon('lightbulb')} ${esc(t('set.keyFacts'))}</summary>
          <ul class="facts">${a.keyFacts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
        </details>` : ''}

      ${a.exercises && a.exercises.length ? `
        <details class="card">
          <summary>${icon('pencil')} ${esc(t('set.bookExercises', { n: a.exercises.length }))}</summary>
          <ol class="ex-list">${a.exercises.map((e) => `
            <li>${e.label ? `<span class="pill">${esc(e.label)}</span> ` : ''}${SQ.ui.text(e.instruction)}
              ${e.answer ? `<details class="inline"><summary>${esc(t('set.showAnswer'))}</summary><p>${SQ.ui.text(e.answer)}</p></details>` : ''}</li>`).join('')}
          </ol>
          <a class="btn secondary" href="#/set/${esc(set.id)}/practice">${icon('pencil')} ${esc(t('set.practiseSimilar'))}</a>
        </details>` : ''}

      ${a.content ? `
        <details class="card">
          <summary>${icon('doc')} ${esc(t('set.extracted'))}</summary>
          <div class="prose">${md(a.content)}</div>
        </details>` : ''}

      ${set.thumbs.length ? `
        <section>
          <h2 class="h3">${icon('image')} ${esc(t('set.pages'))}</h2>
          <div class="page-strip">${set.thumbs.map((src, i) => SQ.ui.safeImg(src) ? `
            <button class="page-thumb" data-page="${i}" aria-label="${esc(t('create.page', { n: i + 1 }))}"><img src="${src}" alt="">
              <span>${esc(t('create.type.' + (set.pageTypes[i] || 'auto')))}</span></button>` : '').join('')}</div>
        </section>` : ''}
    `;

    main.querySelector('[data-rename]').addEventListener('click', async () => {
      const name = await SQ.ui.promptDialog(t('set.renamePrompt'), set.title);
      if (name) { set.title = name; SQ.store.saveSet(set); SQ.views.set(main, id); }
    });

    main.querySelector('[data-delete]').addEventListener('click', async () => {
      if (await SQ.ui.confirmDialog(t('set.deleteConfirm', { title: set.title }), { ok: t('set.delete'), danger: true })) {
        SQ.store.deleteSet(set.id);
        toast(t('set.deleted'), 'success');
        location.hash = '#/';
      }
    });

    main.querySelectorAll('[data-page]').forEach((b) => b.addEventListener('click', async () => {
      const i = +b.dataset.page;
      const full = await SQ.store.images.get(set.id);
      const src = (full && full[i] && full[i].dataUrl) || set.thumbs[i];
      if (SQ.ui.safeImg(src)) SQ.ui.lightbox(src);
    }));
  };

  SQ.views.notFound = () => `<section class="card empty">
      <h1>${esc(t('errors.notFound'))}</h1>
      <a class="btn primary" href="#/">${icon('home')} ${esc(t('nav.home'))}</a></section>`;
})(window.SQ);
