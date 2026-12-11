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
      case 'exam': {
        const last = set.stats.exam[set.stats.exam.length - 1];
        return last ? t('set.lastGrade', { grade: last.grade || '–', pct: Math.round((last.score / last.total) * 100) }) : t('set.examReady');
      }
      case 'pdf':
        return t('set.pdfStatus');
      default: return '';
    }
  }

  SQ.views.set = function (main, id) {
    const set = SQ.store.getSet(id);
    if (!set) { main.innerHTML = SQ.views.notFound(); return; }
    const a = set.analysis || {};
    const meta = [set.subject, set.level, SQ.ui.formatDate(set.createdAt)].filter(Boolean).join(' · ');

    const mastery = SQ.store.mastery(set);
    const color = SQ.ui.setColor(set);
    const actBtn = (attr, ic, label, cls = '') => `<button class="btn ghost sm ${cls}" ${attr} title="${esc(label)}">${icon(ic)}<span>${esc(label)}</span></button>`;

    main.innerHTML = `
      <a class="back" href="#/">${icon('arrowLeft')} ${esc(t('nav.home'))}</a>
      <header class="set-hero" style="--set:${color}">
        <button class="set-emoji xl" data-customize title="${esc(t('set.customize'))}" aria-label="${esc(t('set.customize'))}">${esc(set.emoji || '📘')}</button>
        <div class="grow">
          <h1>${esc(set.title)}</h1>
          <p>${esc(meta)}${set.example ? ` · <span class="pill">${esc(t('set.example'))}</span>` : ''}</p>
          ${a.topics && a.topics.length ? `<div class="chips">${a.topics.slice(0, 6).map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : ''}
        </div>
        <div class="hero-ring">
          <div class="ring" style="--p:${mastery || 0}"><span>${mastery === null ? '–' : mastery + '%'}</span></div>
          <small>${esc(t('home.mastery'))}</small>
        </div>
      </header>
      <div class="set-actions">
        ${actBtn('data-pin', 'pin', t(set.pinned ? 'set.unpin' : 'set.pin'), set.pinned ? 'on' : '')}
        ${actBtn('data-customize', 'palette', t('set.customize'))}
        ${actBtn('data-rename', 'pencil', t('set.rename'))}
        <a class="btn ghost sm" href="#/set/${esc(set.id)}/pdf">${icon('printer')}<span>${esc(t('set.makePdf'))}</span></a>
        ${actBtn('data-share', 'share', t('set.export'))}
        ${actBtn('data-delete', 'trash', t('set.delete'), 'danger-text')}
      </div>

      <div class="mode-grid">
        ${SQ.modes.list.map((m) => `
          <a class="mode-card" href="#/set/${esc(set.id)}/${m.key}" style="--mode:${m.color}">
            <span class="mode-icon">${icon(m.icon)}</span>
            <span class="mode-title">${esc(t('mode.' + m.key))}</span>
            <span class="mode-desc">${esc(t('mode.' + m.key + '.desc'))}</span>
            <span class="mode-status">${esc(status(set, m.key))}</span>
          </a>`).join('')}
      </div>

      <section class="card notes-card">
        <div class="section-head tight"><h2 class="h3">${icon('pencil')} ${esc(t('set.notes'))}</h2><span class="muted small" data-notes-state></span></div>
        <textarea data-notes rows="3" maxlength="5000" placeholder="${esc(t('set.notesPh'))}">${esc(set.notes)}</textarea>
      </section>

      <section class="card">
        <h2 class="h3">${icon('book')} ${esc(t('set.about'))}</h2>
        ${a.summary ? `<p>${esc(a.summary)}</p>` : ''}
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

    main.querySelectorAll('[data-customize]').forEach((b) => b.addEventListener('click', async () => {
      if (await SQ.ui.customizeDialog(set)) { SQ.store.saveSet(set); SQ.app.renderSidebar(); SQ.views.set(main, id); }
    }));

    main.querySelector('[data-pin]').addEventListener('click', () => {
      set.pinned = !set.pinned;
      SQ.store.saveSet(set);
      toast(t(set.pinned ? 'set.pinnedToast' : 'set.unpinnedToast'), 'success');
      SQ.views.set(main, id);
    });

    main.querySelector('[data-share]').addEventListener('click', () => {
      const data = { app: 'smartquestions', version: 1, exportedAt: new Date().toISOString(), sets: [set] };
      SQ.ui.download(`${SQ.ui.slug(set.title)}.smartquestions.json`, JSON.stringify(data, null, 2));
      toast(t('set.exported'), 'success');
    });

    const notes = main.querySelector('[data-notes]');
    const notesState = main.querySelector('[data-notes-state]');
    let notesTimer = null;
    const saveNotes = () => { notesTimer = null; set.notes = notes.value; SQ.store.saveSet(set); notesState.textContent = t('set.saved'); };
    notes.addEventListener('input', () => {
      notesState.textContent = '…';
      clearTimeout(notesTimer);
      notesTimer = setTimeout(saveNotes, 500);
    });

    main.querySelector('[data-rename]').addEventListener('click', async () => {
      const name = await SQ.ui.promptDialog(t('set.renamePrompt'), set.title);
      if (name) { set.title = name; SQ.store.saveSet(set); SQ.app.renderSidebar(); SQ.views.set(main, id); }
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

    return () => { if (notesTimer) { clearTimeout(notesTimer); saveNotes(); } };
  };

  SQ.views.notFound = () => `<section class="card empty">
      <h1>${esc(t('errors.notFound'))}</h1>
      <a class="btn primary" href="#/">${icon('home')} ${esc(t('nav.home'))}</a></section>`;
})(window.SQ);
