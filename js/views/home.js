/* SmartQuestions – home / library */
window.SQ = window.SQ || {};
(function (SQ) {
  'use strict';
  const { esc, icon } = SQ.ui;
  const t = (...a) => SQ.t(...a);
  SQ.views = SQ.views || {};

  function demoBanner() {
    return `<div class="banner">
      ${icon('info')}
      <div class="grow"><strong>${esc(t('demo.title'))}</strong><p>${esc(t('demo.text'))}</p></div>
      <a class="btn sm primary" href="#/settings">${icon('key')} ${esc(t('demo.addKey'))}</a>
    </div>`;
  }

  function setCard(s) {
    const last = s.stats.quiz[s.stats.quiz.length - 1];
    const pct = last ? Math.round((last.score / last.total) * 100) : null;
    const badges = [
      s.quiz && [icon('target'), s.quiz.questions.length],
      s.flashcards && [icon('cards'), s.flashcards.cards.length],
      s.words && s.words.pairs.length && [icon('translate'), s.words.pairs.length],
      s.practice && [icon('pencil'), s.practice.exercises.length],
      s.summary && [icon('doc'), '✓'],
    ].filter(Boolean);
    return `<a class="set-card" href="#/set/${esc(s.id)}">
      <div class="set-emoji">${esc(s.emoji || '📘')}</div>
      <div class="set-body">
        <h3>${esc(s.title)}</h3>
        <p class="muted small">${esc([s.subject, s.level].filter(Boolean).join(' · ') || SQ.ui.formatDate(s.createdAt))}</p>
        ${badges.length ? `<div class="mini-badges">${badges.map(([i, n]) => `<span>${i}${esc(n)}</span>`).join('')}</div>` : ''}
      </div>
      ${pct !== null ? `<div class="set-score ${pct >= 80 ? 'good' : pct >= 50 ? 'mid' : 'low'}" title="${esc(t('stats.last'))}">${pct}%</div>` : ''}
    </a>`;
  }

  function empty() {
    return `<section class="card empty">
      <img src="assets/logo.svg" alt="" class="empty-logo" width="80" height="80">
      <h2>${esc(t('home.emptyTitle'))}</h2>
      <p class="muted">${esc(t('home.emptyText'))}</p>
      <ol class="how">
        <li><span class="how-icon">${icon('camera')}</span><strong>${esc(t('home.how1'))}</strong><span class="muted small">${esc(t('home.how1d'))}</span></li>
        <li><span class="how-icon">${icon('sparkle')}</span><strong>${esc(t('home.how2'))}</strong><span class="muted small">${esc(t('home.how2d'))}</span></li>
        <li><span class="how-icon">${icon('trophy')}</span><strong>${esc(t('home.how3'))}</strong><span class="muted small">${esc(t('home.how3d'))}</span></li>
      </ol>
      <div class="row center wrap">
        <a class="btn primary lg" href="#/new">${icon('camera')} ${esc(t('home.newSet'))}</a>
        <button class="btn ghost lg" data-example>${icon('sparkle')} ${esc(t('home.tryExample'))}</button>
        <button class="btn ghost lg" data-example-words>${icon('translate')} ${esc(t('home.tryWords'))}</button>
      </div>
    </section>`;
  }

  SQ.views.home = function (main) {
    const st = SQ.store.settings;
    const sets = SQ.store.sets();
    const greet = st.name ? t('home.greetName', { name: st.name }) : t('home.greet');
    const streak = SQ.store.streak();

    main.innerHTML = `
      <section class="hero">
        <div>
          <h1>${esc(greet)} 👋</h1>
          <p class="muted">${esc(t('home.subtitle'))}</p>
          ${streak.days ? `<p class="streak ${streak.today ? 'done' : ''}">${icon('flame')} ${esc(t(streak.days === 1 ? 'home.streak1' : 'home.streak', { n: streak.days }))}${streak.today ? '' : ` · <span>${esc(t('home.streakKeep'))}</span>`}</p>` : ''}
        </div>
        ${sets.length ? `<a class="btn primary lg" href="#/new">${icon('camera')} ${esc(t('home.newSet'))}</a>` : ''}
      </section>
      ${SQ.ai.isDemo() ? demoBanner() : ''}
      ${sets.length
        ? `<div class="section-head"><h2>${esc(t('home.yourSets'))}</h2><span class="pill">${sets.length}</span></div>
           <div class="set-grid">${sets.map(setCard).join('')}</div>`
        : empty()}
    `;

    [['[data-example]', 'math'], ['[data-example-words]', 'words']].forEach(([sel, kind]) => {
      const b = main.querySelector(sel);
      if (b) b.addEventListener('click', () => {
        const set = SQ.demo.createExampleSet(kind);
        SQ.store.saveSet(set);
        location.hash = `#/set/${set.id}`;
      });
    });
  };
})(window.SQ);
