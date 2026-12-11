/* SmartQuestions – home dashboard / library */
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

  function masteryBar(m) {
    if (m === null) return `<div class="mastery muted small">${esc(t('home.notStarted'))}</div>`;
    return `<div class="mastery" title="${esc(t('home.mastery'))}"><div class="bar"><i style="width:${m}%"></i></div><span>${m}%</span></div>`;
  }

  function badges(s) {
    return [
      s.quiz && [icon('target'), s.quiz.questions.length],
      s.flashcards && [icon('cards'), s.flashcards.cards.length],
      s.words && s.words.pairs.length && [icon('translate'), s.words.pairs.length],
      s.practice && [icon('pencil'), s.practice.exercises.length],
      s.summary && [icon('doc'), '✓'],
    ].filter(Boolean);
  }

  function setCard(s) {
    const b = badges(s);
    const search = [s.title, s.subject, s.level, ...((s.analysis && s.analysis.topics) || [])].join(' ').toLowerCase();
    return `<a class="set-card" href="#/set/${esc(s.id)}" style="--set:${SQ.ui.setColor(s)}" data-search="${esc(search)}">
      <div class="set-card-top">
        <span class="set-emoji">${esc(s.emoji || '📘')}</span>
        ${s.pinned ? `<span class="pin-flag" title="${esc(t('set.pinned'))}">${icon('pin')}</span>` : ''}
      </div>
      <h3>${esc(s.title)}</h3>
      <p class="muted small">${esc([s.subject, s.level].filter(Boolean).join(' · ') || SQ.ui.formatDate(s.createdAt))}</p>
      ${b.length ? `<div class="mini-badges">${b.map(([i, n]) => `<span>${i}${esc(n)}</span>`).join('')}</div>` : ''}
      ${masteryBar(SQ.store.mastery(s))}
    </a>`;
  }

  function statTiles() {
    const tot = SQ.store.totals();
    const streak = SQ.store.streak();
    const tiles = [
      ['flame', streak.days, t('home.statStreak'), '#E8590C'],
      ['book', tot.sets, t('home.statSets'), '#7C5CFF'],
      ['check', tot.correct, t('home.statCorrect'), '#00A884'],
      ['graduation', tot.learned, t('home.statLearned'), '#0984E3'],
    ];
    return `<div class="stat-tiles">${tiles.map(([ic, v, l, c]) => `
      <div class="stat-tile" style="--c:${c}"><span class="stat-icon">${icon(ic)}</span><div><strong>${esc(v)}</strong><span>${esc(l)}</span></div></div>`).join('')}</div>`;
  }

  /** Last 12 weeks of activity as a GitHub-style grid (Monday first). */
  function heatmap() {
    const act = SQ.store.activity();
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const start = new Date(today);
    start.setDate(start.getDate() - 7 * 11 - ((today.getDay() + 6) % 7));
    const cells = [];
    let total = 0, activeDays = 0;
    for (const d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
      const key = d.toLocaleDateString('sv-SE');
      const n = act[key] || 0;
      total += n;
      if (n) activeDays++;
      const lvl = n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 6 ? 3 : 4;
      const label = `${d.toLocaleDateString(SQ.store.settings.lang === 'sv' ? 'sv-SE' : 'en-GB', { day: 'numeric', month: 'short' })}: ${t('home.nRounds', { n })}`;
      cells.push(`<i class="l${lvl}${key === today.toLocaleDateString('sv-SE') ? ' today' : ''}" title="${esc(label)}"></i>`);
    }
    const days = t('home.weekdays').split('|');
    return `<section class="card heat-card">
      <div class="section-head tight"><h2 class="h3">${icon('chart')} ${esc(t('home.activity'))}</h2>
        <span class="muted small">${esc(t('home.activitySummary', { n: total, d: activeDays }))}</span></div>
      <div class="heat-wrap">
        <div class="heat-days small muted">${days.map((d, i) => `<span>${i % 2 === 0 ? esc(d) : ''}</span>`).join('')}</div>
        <div class="heatmap" role="img" aria-label="${esc(t('home.activity'))}">${cells.join('')}</div>
      </div>
      <div class="heat-legend small muted">${esc(t('home.less'))}<i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i>${esc(t('home.more'))}</div>
    </section>`;
  }

  function continueCard(s) {
    const modes = [
      s.words && s.words.pairs.length && ['words', 'translate'],
      s.quiz && ['quiz', 'target'],
      s.flashcards && ['flashcards', 'cards'],
      s.practice && ['practice', 'pencil'],
    ].filter(Boolean).slice(0, 3);
    if (!modes.length) modes.push(['quiz', 'target']);
    const m = SQ.store.mastery(s);
    return `<section class="card continue" style="--set:${SQ.ui.setColor(s)}">
      <div class="side-label">${esc(t('home.continue'))}</div>
      <a class="continue-head" href="#/set/${esc(s.id)}">
        <span class="set-emoji">${esc(s.emoji || '📘')}</span>
        <div class="grow"><h3>${esc(s.title)}</h3><p class="muted small">${esc(t('home.lastStudied', { date: SQ.ui.formatDate(s.updatedAt || s.createdAt) }))}</p></div>
        ${m !== null ? `<div class="ring sm" style="--p:${m}"><span>${m}%</span></div>` : ''}
      </a>
      <div class="row wrap">${modes.map(([k, ic], i) => `<a class="btn ${i === 0 ? 'primary' : 'ghost'} sm" href="#/set/${esc(s.id)}/${k}">${icon(ic)} ${esc(t('mode.' + k))}</a>`).join('')}
        <a class="btn ghost sm" href="#/set/${esc(s.id)}/pdf">${icon('pdf')} ${esc(t('mode.pdf'))}</a></div>
    </section>`;
  }

  function empty() {
    return `<section class="card empty">
      <ol class="how">
        <li><span class="how-icon">${icon('camera')}</span><strong>${esc(t('home.how1'))}</strong><span class="muted small">${esc(t('home.how1d'))}</span></li>
        <li><span class="how-icon">${icon('sparkle')}</span><strong>${esc(t('home.how2'))}</strong><span class="muted small">${esc(t('home.how2d'))}</span></li>
        <li><span class="how-icon">${icon('trophy')}</span><strong>${esc(t('home.how3'))}</strong><span class="muted small">${esc(t('home.how3d'))}</span></li>
      </ol>
      <h2>${esc(t('home.emptyTitle'))}</h2>
      <p class="muted">${esc(t('home.emptyText'))}</p>
      <div class="row center wrap">
        <button class="btn primary lg" data-example>${icon('sparkle')} ${esc(t('home.tryExample'))}</button>
        <button class="btn ghost lg" data-example-words>${icon('translate')} ${esc(t('home.tryWords'))}</button>
      </div>
    </section>`;
  }

  SQ.views.home = function (main) {
    const st = SQ.store.settings;
    const sets = SQ.store.sets();
    const greet = st.name ? t('home.greetName', { name: st.name }) : t('home.greet');
    const streak = SQ.store.streak();
    const recent = SQ.store.recentSets(1)[0];

    main.innerHTML = `
      <section class="welcome">
        <div class="welcome-text">
          <h1>${esc(greet)} 👋</h1>
          <p>${esc(t('home.subtitle'))}</p>
          ${streak.days ? `<p class="streak-chip">${icon('flame')} ${esc(t(streak.days === 1 ? 'home.streak1' : 'home.streak', { n: streak.days }))}${streak.today ? ' ✓' : ` · ${esc(t('home.streakKeep'))}`}</p>` : ''}
          <div class="row wrap">
            <a class="btn light lg" href="#/new">${icon('camera')} ${esc(t('home.photoBook'))}</a>
            <a class="btn glass lg" href="#/new/words">${icon('translate')} ${esc(t('home.pasteWords'))}</a>
          </div>
        </div>
        <img class="welcome-art" src="assets/logo.svg" alt="" width="150" height="150">
      </section>
      ${SQ.ai.isDemo() ? demoBanner() : ''}
      ${sets.length ? `
        ${statTiles()}
        <div class="dash-grid">
          ${recent ? continueCard(recent) : ''}
          ${heatmap()}
        </div>
        <div class="section-head">
          <h2>${esc(t('home.yourSets'))} <span class="pill">${sets.length}</span></h2>
          ${sets.length > 3 ? `<label class="search">${icon('search')}<input type="search" data-search-input placeholder="${esc(t('home.search'))}" aria-label="${esc(t('home.search'))}"></label>` : ''}
        </div>
        <div class="set-grid" data-set-grid>${sets.map(setCard).join('')}
          <a class="set-card add" href="#/new">${icon('plus')}<span>${esc(t('home.newSet'))}</span></a>
        </div>
        <p class="muted center" data-no-match hidden>${esc(t('home.noMatch'))}</p>`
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

    const search = main.querySelector('[data-search-input]');
    if (search) search.addEventListener('input', () => {
      const q = search.value.trim().toLowerCase();
      let shown = 0;
      main.querySelectorAll('[data-set-grid] .set-card[data-search]').forEach((c) => {
        const hit = !q || q.split(/\s+/).every((w) => c.dataset.search.includes(w));
        c.hidden = !hit;
        if (hit) shown++;
      });
      main.querySelector('.set-card.add').hidden = !!q;
      main.querySelector('[data-no-match]').hidden = shown > 0;
    });
  };
})(window.SQ);
