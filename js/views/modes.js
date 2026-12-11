/* SmartQuestions – study modes: quiz, flashcards, practice (interactive exercises), summary, chat */
window.SQ = window.SQ || {};
(function (SQ) {
  'use strict';
  const { esc, icon, md, toast } = SQ.ui;
  const t = (...a) => SQ.t(...a);
  SQ.views = SQ.views || {};

  SQ.modes = {
    list: [
      { key: 'quiz', icon: 'target', color: '#7C5CFF' },
      { key: 'flashcards', icon: 'cards', color: '#F7931E' },
      { key: 'words', icon: 'translate', color: '#E8590C' },
      { key: 'practice', icon: 'pencil', color: '#00A884' },
      { key: 'summary', icon: 'doc', color: '#0984E3' },
      { key: 'chat', icon: 'chat', color: '#E84393' },
      { key: 'exam', icon: 'exam', color: '#D63031' },
      { key: 'pdf', icon: 'pdf', color: '#2D3436' },
    ],
  };

  SQ.views.mode = function (main, id, mode) {
    const set = SQ.store.getSet(id);
    if (!set) { main.innerHTML = SQ.views.notFound(); return; }
    return SQ.modes[mode](main, set);
  };

  // ---------- Shared pieces ----------
  function shell(set, key) {
    const m = SQ.modes.list.find((x) => x.key === key);
    return `<a class="back" href="#/set/${esc(set.id)}">${icon('arrowLeft')} ${esc(set.title)}</a>
      <div class="mode-head" style="--mode:${m.color}">
        <span class="mode-icon">${icon(m.icon)}</span>
        <div><h1>${esc(t('mode.' + key))}</h1><p class="muted small">${esc(t('mode.' + key + '.desc'))}</p></div>
      </div>
      <div data-body></div>`;
  }

  const DIFFS = () => ['easy', 'medium', 'hard', 'mixed'].map((v) => ({ value: v, label: t('gen.diff.' + v) }));
  const STYLES = () => ['book', 'mixed', 'creative'].map((v) => ({ value: v, label: t('gen.style.' + v) }));

  function optionsPanel({ count = true, difficulty = true, style = true, existing = false, defaultCount } = {}) {
    const s = SQ.store.settings;
    const dc = defaultCount || s.defaultCount;
    const counts = [5, 10, 15, 20, 25, 30];
    if (!counts.includes(dc)) counts.push(dc);
    return `<section class="card gen-panel">
      <h2 class="h3">${icon('sparkle')} ${esc(t(existing ? 'gen.newTitle' : 'gen.title'))}</h2>
      <p class="muted small">${esc(t(SQ.ai.isDemo() ? 'gen.demoNote' : 'gen.help'))}</p>
      ${count || difficulty ? `<div class="grid-2">
        ${count ? `<label class="field"><span>${esc(t('gen.count'))}</span><select data-opt="count">${counts.sort((a, b) => a - b).map((n) => `<option ${n === dc ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
        ${difficulty ? `<div class="field"><span>${esc(t('gen.difficulty'))}</span>${SQ.ui.segmented('difficulty', DIFFS(), s.defaultDifficulty)}</div>` : ''}
      </div>` : ''}
      ${style ? `<div class="field"><span>${esc(t('gen.style'))}</span>${SQ.ui.segmented('style', STYLES(), s.defaultStyle || 'mixed')}
        <small class="muted">${esc(t('gen.styleHelp'))}</small></div>` : ''}
      <label class="field"><span>${esc(t('gen.focus'))} <em>${esc(t('common.optional'))}</em></span>
        <input data-opt="focus" maxlength="300" placeholder="${esc(t('gen.focusPh'))}"></label>
      <div class="row end">
        ${existing ? `<button class="btn ghost" data-cancel-gen>${esc(t('common.cancel'))}</button>` : ''}
        <button class="btn primary" data-generate>${icon('sparkle')} ${esc(t('gen.create'))}</button>
      </div>
    </section>`;
  }

  function readOptions(root) {
    const s = SQ.store.settings;
    return {
      count: Number(root.querySelector('[data-opt="count"]')?.value) || s.defaultCount,
      difficulty: SQ.ui.segValue(root, 'difficulty', s.defaultDifficulty),
      style: SQ.ui.segValue(root, 'style', s.defaultStyle || 'mixed'),
      focus: root.querySelector('[data-opt="focus"]')?.value.trim() || '',
    };
  }

  async function runGenerate(set, key, opts) {
    const b = SQ.ui.busy([t('busy.' + key), t('busy.thinking'), t('busy.almost')]);
    try {
      let images = null;
      if (key === 'practice' && !SQ.ai.isDemo() && set.imageCount) {
        const all = (await SQ.store.images.get(set.id)) || [];
        images = all.filter((im) => im.type !== 'info').slice(0, 6);
      }
      const avoid = [...(set.seen[key] || []), ...itemTexts(key, set[key])];
      const result = await SQ.ai[key](set, { ...opts, avoid: [...new Set(avoid)] }, images, b.signal);
      SQ.store.remember(set, key, itemTexts(key, set[key]));
      set[key] = { ...result, generatedAt: Date.now(), options: opts };
      SQ.store.saveSet(set);
      toast(t('gen.done'), 'success');
      return true;
    } catch (e) {
      if (e.name !== 'AbortError') toast(SQ.ai.errorMessage(e), 'error', 7000);
      return false;
    } finally {
      b.close();
    }
  }

  /** The question texts of generated content, used to avoid repeats next time. */
  function itemTexts(key, data) {
    if (!data) return [];
    if (key === 'quiz') return (data.questions || []).map((q) => q.question);
    if (key === 'flashcards') return (data.cards || []).map((c) => c.front);
    if (key === 'practice') return (data.exercises || []).map((e) => e.prompt);
    return [];
  }

  /** Invent a fresh batch with the same settings as last time and start right away. */
  async function keepGoing(set, key, startFn) {
    const s = SQ.store.settings;
    const opts = { count: s.defaultCount, difficulty: s.defaultDifficulty, style: s.defaultStyle || 'mixed', focus: '', ...((set[key] && set[key].options) || {}) };
    if (await runGenerate(set, key, opts)) startFn();
  }

  function bindGenerator(main, set, key, { onDone, onCancel, existing }) {
    const body = main.querySelector('[data-body]');
    const panelOpts = key === 'summary' ? { count: false, difficulty: false, style: false } : key === 'flashcards' ? { difficulty: false } : {};
    body.innerHTML = optionsPanel({ existing, ...panelOpts });
    SQ.ui.bindSegmented(body, 'difficulty', () => {});
    SQ.ui.bindSegmented(body, 'style', () => {});
    const cancel = body.querySelector('[data-cancel-gen]');
    if (cancel) cancel.addEventListener('click', onCancel);
    body.querySelector('[data-generate]').addEventListener('click', async () => {
      if (await runGenerate(set, key, readOptions(body))) onDone();
    });
  }

  function resultCard(score, total, extra = '') {
    const pct = total ? Math.round((score / total) * 100) : 0;
    const msg = pct >= 90 ? 'result.excellent' : pct >= 70 ? 'result.good' : pct >= 50 ? 'result.ok' : 'result.keepGoing';
    if (pct >= 80) SQ.ui.confetti();
    return `<section class="card result">
      <div class="ring" style="--p:${pct}"><span>${pct}%</span></div>
      <h2>${esc(t(msg))}</h2>
      <p class="muted">${esc(t('result.score', { score, total }))}</p>${extra}
    </section>`;
  }

  function introCard(stats, buttons) {
    return `<section class="card intro">
      <div class="intro-stats">${stats.map(([v, l]) => `<div><strong>${esc(v)}</strong><span>${esc(l)}</span></div>`).join('')}</div>
      <div class="row center wrap">${buttons}</div>
    </section>`;
  }

  const isTyping = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
  const praise = () => SQ.ui.pickRandom(t('quiz.praise').split('|'));

  function useKeys(handler) {
    const fn = (e) => { if (!e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('dialog[open], .busy')) handler(e); };
    document.addEventListener('keydown', fn);
    return () => document.removeEventListener('keydown', fn);
  }

  SQ.modes.helpers = { shell, resultCard, introCard, useKeys, isTyping, praise, optionsPanel, readOptions, runGenerate, itemTexts };

  // =====================================================================
  // QUIZ
  // =====================================================================
  SQ.modes.quiz = function (main, set) {
    main.innerHTML = shell(set, 'quiz');
    const body = main.querySelector('[data-body]');
    let S = null;

    function intro() {
      S = null;
      if (!set.quiz || !set.quiz.questions.length) return bindGenerator(main, set, 'quiz', { onDone: intro });
      const hist = set.stats.quiz;
      const pcts = hist.map((h) => Math.round((h.score / h.total) * 100));
      body.innerHTML = introCard(
        [[set.quiz.questions.length, t('quiz.questions')], [pcts.length ? pcts[pcts.length - 1] + '%' : '–', t('stats.last')], [pcts.length ? Math.max(...pcts) + '%' : '–', t('stats.best')]],
        `<button class="btn primary lg" data-start>${icon('play')} ${esc(t('common.start'))}</button>
         <button class="btn ghost" data-regen>${icon('refresh')} ${esc(t('gen.newQuestions'))}</button>`
      );
      body.querySelector('[data-start]').addEventListener('click', start);
      body.querySelector('[data-regen]').addEventListener('click', () => bindGenerator(main, set, 'quiz', { onDone: intro, onCancel: intro, existing: true }));
    }

    function shuffleOptions(q) {
      const order = SQ.ui.shuffle(q.options.map((_, i) => i));
      return { ...q, options: order.map((i) => q.options[i]), correctIndex: order.indexOf(q.correctIndex) };
    }

    function start() {
      S = { qs: SQ.ui.shuffle(set.quiz.questions).map(shuffleOptions), i: 0, score: 0, wrong: [], answered: false };
      question();
    }

    function question() {
      const q = S.qs[S.i];
      S.answered = false;
      body.innerHTML = `<section class="card runner">
        ${SQ.ui.progressBar(S.i, S.qs.length)}
        <div class="runner-meta"><span>${esc(t('quiz.qOf', { n: S.i + 1, total: S.qs.length }))}</span><span>${icon('trophy')} ${S.score}</span></div>
        <h2 class="question">${SQ.ui.text(q.question)}</h2>
        <div class="options">${q.options.map((o, i) => `
          <button class="option" data-i="${i}"><span class="opt-letter">${'ABCDEFGH'[i]}</span><span>${SQ.ui.text(o)}</span></button>`).join('')}
        </div>
        <div class="feedback" data-feedback hidden></div>
        <div class="row end"><button class="btn primary" data-next hidden>${esc(t(S.i + 1 < S.qs.length ? 'common.next' : 'quiz.seeResult'))} ${icon('arrowRight')}</button></div>
      </section>`;
      body.querySelectorAll('.option').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.i)));
      body.querySelector('[data-next]').addEventListener('click', next);
    }

    function answer(i) {
      if (S.answered) return;
      S.answered = true;
      const q = S.qs[S.i];
      const ok = i === q.correctIndex;
      if (ok) S.score++; else S.wrong.push({ q, chosen: i });
      body.querySelectorAll('.option').forEach((b, j) => {
        b.disabled = true;
        if (j === q.correctIndex) b.classList.add('correct');
        else if (j === i) b.classList.add('wrong');
      });
      const fb = body.querySelector('[data-feedback]');
      fb.hidden = false;
      fb.className = 'feedback ' + (ok ? 'ok' : 'bad');
      fb.innerHTML = `<strong>${icon(ok ? 'check' : 'x')} ${esc(ok ? praise() : t('quiz.incorrect'))}</strong>${q.explanation ? `<p>${SQ.ui.text(q.explanation)}</p>` : ''}`;
      const n = body.querySelector('[data-next]');
      n.hidden = false;
      n.focus();
    }

    function next() {
      S.i++;
      if (S.i < S.qs.length) question(); else result();
    }

    function result() {
      const total = S.qs.length;
      set.stats.quiz.push({ at: Date.now(), score: S.score, total });
      set.stats.quiz = set.stats.quiz.slice(-30);
      SQ.store.saveSet(set);
      SQ.store.recordActivity();
      body.innerHTML = resultCard(S.score, total) +
        (S.wrong.length ? `<section class="card"><h2 class="h3">${esc(t('quiz.review'))}</h2><ol class="review">${S.wrong.map(({ q, chosen }) => `
          <li><p class="q">${SQ.ui.text(q.question)}</p>
            <p class="bad-text">${icon('x')} ${SQ.ui.text(q.options[chosen])}</p>
            <p class="ok-text">${icon('check')} ${SQ.ui.text(q.options[q.correctIndex])}</p>
            ${q.explanation ? `<p class="muted small">${SQ.ui.text(q.explanation)}</p>` : ''}</li>`).join('')}</ol></section>` : '') +
        `<div class="row center wrap">
          <button class="btn primary" data-more>${icon('sparkle')} ${esc(t('gen.keepGoing'))}</button>
          <button class="btn ghost" data-again>${icon('refresh')} ${esc(t('common.tryAgain'))}</button>
          <button class="btn ghost" data-regen>${icon('sliders')} ${esc(t('gen.newQuestions'))}</button>
          <a class="btn ghost" href="#/set/${esc(set.id)}">${icon('arrowLeft')} ${esc(t('common.backToSet'))}</a>
        </div>`;
      S = null;
      body.querySelector('[data-more]').addEventListener('click', () => keepGoing(set, 'quiz', start));
      body.querySelector('[data-again]').addEventListener('click', start);
      body.querySelector('[data-regen]').addEventListener('click', () => bindGenerator(main, set, 'quiz', { onDone: intro, onCancel: intro, existing: true }));
    }

    const off = useKeys((e) => {
      if (!S || isTyping(e)) return;
      const k = e.key.toLowerCase();
      const idx = '123456'.indexOf(k) >= 0 ? '123456'.indexOf(k) : 'abcdef'.indexOf(k);
      if (!S.answered && idx >= 0 && idx < S.qs[S.i].options.length) { e.preventDefault(); answer(idx); }
      else if (S.answered && e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); next(); }
    });

    intro();
    return off;
  };

  // =====================================================================
  // FLASHCARDS
  // =====================================================================
  SQ.modes.flashcards = function (main, set) {
    main.innerHTML = shell(set, 'flashcards');
    const body = main.querySelector('[data-body]');
    let S = null;

    function intro() {
      S = null;
      if (!set.flashcards || !set.flashcards.cards.length) return bindGenerator(main, set, 'flashcards', { onDone: intro });
      const cards = set.flashcards.cards;
      const mastered = cards.filter((c) => (c.box || 1) >= 4).length;
      const hard = cards.filter((c) => (c.box || 1) <= 2).length;
      body.innerHTML = introCard(
        [[cards.length, t('fc.cards')], [mastered, t('fc.mastered')], [hard, t('fc.toPractise')]],
        `<button class="btn primary lg" data-all>${icon('play')} ${esc(t('fc.studyAll'))}</button>
         <button class="btn secondary" data-hard ${hard ? '' : 'disabled'}>${icon('target')} ${esc(t('fc.studyHard'))}</button>
         <button class="btn ghost" data-list>${icon('list')} ${esc(t('fc.showAll'))}</button>
         <button class="btn ghost" data-regen>${icon('refresh')} ${esc(t('gen.newCards'))}</button>`
      ) + '<div data-listview></div>';
      body.querySelector('[data-all]').addEventListener('click', () => start(false));
      body.querySelector('[data-hard]').addEventListener('click', () => start(true));
      body.querySelector('[data-regen]').addEventListener('click', () => bindGenerator(main, set, 'flashcards', { onDone: intro, onCancel: intro, existing: true }));
      body.querySelector('[data-list]').addEventListener('click', (e) => {
        const lv = body.querySelector('[data-listview]');
        const open = !lv.innerHTML;
        lv.innerHTML = open ? `<section class="card"><table class="card-table"><thead><tr><th>${esc(t('fc.question'))}</th><th>${esc(t('fc.answer'))}</th><th>${esc(t('fc.level'))}</th></tr></thead><tbody>
          ${cards.map((c) => `<tr><td>${SQ.ui.text(c.front)}</td><td>${SQ.ui.text(c.back)}</td><td><span class="box-dots" title="${c.box || 1}/5">${'●'.repeat(c.box || 1)}${'○'.repeat(5 - (c.box || 1))}</span></td></tr>`).join('')}
          </tbody></table></section>` : '';
        e.currentTarget.setAttribute('aria-expanded', String(open));
      });
    }

    function start(onlyHard) {
      const deck = SQ.ui.shuffle(set.flashcards.cards.filter((c) => !onlyHard || (c.box || 1) <= 2));
      S = { queue: deck, total: deck.length, known: 0, again: 0, flipped: false };
      card();
    }

    function card() {
      if (!S.queue.length) return done();
      const c = S.queue[0];
      S.flipped = false;
      body.innerHTML = `<section class="fc-wrap">
        ${SQ.ui.progressBar(S.known, S.total)}
        <div class="runner-meta"><span>${esc(t('fc.progress', { known: S.known, total: S.total }))}</span><span>${esc(t('fc.left', { n: S.queue.length }))}</span></div>
        <div class="flashcard" tabindex="0" role="button" aria-label="${esc(t('fc.flip'))}" data-card>
          <div class="fc-inner">
            <div class="fc-face fc-front"><span class="fc-label">${esc(t('fc.question'))}</span><div class="fc-text">${SQ.ui.text(c.front)}</div></div>
            <div class="fc-face fc-back"><span class="fc-label">${esc(t('fc.answer'))}</span><div class="fc-text">${SQ.ui.text(c.back)}</div></div>
          </div>
        </div>
        <div class="fc-under">
          ${c.hint ? `<button class="btn ghost sm" data-hint>${icon('lightbulb')} ${esc(t('common.hint'))}</button><p class="hint" data-hint-text hidden>${SQ.ui.text(c.hint)}</p>` : ''}
          <p class="muted small" data-tap>${icon('flip')} ${esc(t('fc.tapToFlip'))}</p>
        </div>
        <div class="fc-actions" data-actions hidden>
          <button class="btn bad lg" data-again>${icon('x')} ${esc(t('fc.again'))}</button>
          <button class="btn good lg" data-know>${icon('check')} ${esc(t('fc.know'))}</button>
        </div>
        <p class="center muted small keys-hint">${esc(t('fc.keys'))}</p>
      </section>`;
      const el = body.querySelector('[data-card]');
      el.addEventListener('click', flip);
      const h = body.querySelector('[data-hint]');
      if (h) h.addEventListener('click', () => { body.querySelector('[data-hint-text]').hidden = false; h.remove(); });
      body.querySelector('[data-again]').addEventListener('click', () => grade(false));
      body.querySelector('[data-know]').addEventListener('click', () => grade(true));
      el.focus({ preventScroll: true });
    }

    function flip() {
      S.flipped = !S.flipped;
      body.querySelector('[data-card]').classList.toggle('flipped', S.flipped);
      if (S.flipped) {
        body.querySelector('[data-actions]').hidden = false;
        const tap = body.querySelector('[data-tap]');
        if (tap) tap.hidden = true;
      }
    }

    function grade(know) {
      const c = S.queue.shift();
      if (know) { c.box = Math.min(5, (c.box || 1) + 1); S.known++; }
      else { c.box = 1; S.again++; S.queue.splice(Math.min(S.queue.length, 3), 0, c); }
      set.stats.flashcards.reviewed = (set.stats.flashcards.reviewed || 0) + 1;
      SQ.store.saveSet(set);
      card();
    }

    function done() {
      SQ.store.recordActivity();
      const perfect = S.again === 0;
      if (perfect) SQ.ui.confetti();
      body.innerHTML = `<section class="card result">
          <div class="result-emoji">${perfect ? '🏆' : '💪'}</div>
          <h2>${esc(t(perfect ? 'fc.donePerfect' : 'fc.done'))}</h2>
          <p class="muted">${esc(t('fc.doneText', { total: S.total, again: S.again }))}</p>
        </section>
        <div class="row center wrap">
          <button class="btn primary" data-restart>${icon('refresh')} ${esc(t('fc.studyAgain'))}</button>
          <a class="btn ghost" href="#/set/${esc(set.id)}">${icon('arrowLeft')} ${esc(t('common.backToSet'))}</a>
        </div>`;
      S = null;
      body.querySelector('[data-restart]').addEventListener('click', intro);
    }

    const off = useKeys((e) => {
      if (!S || isTyping(e)) return;
      if (e.key === ' ' || (e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON')) { e.preventDefault(); flip(); }
      else if (S.flipped && (e.key === 'ArrowRight' || e.key === '2')) { e.preventDefault(); grade(true); }
      else if (S.flipped && (e.key === 'ArrowLeft' || e.key === '1')) { e.preventDefault(); grade(false); }
    });

    intro();
    return off;
  };

  // =====================================================================
  // PRACTICE – interactive exercises modelled on the book's "uppgifter"
  // =====================================================================
  SQ.modes.practice = function (main, set) {
    main.innerHTML = shell(set, 'practice');
    const body = main.querySelector('[data-body]');
    let S = null;
    let alive = true;

    function intro() {
      S = null;
      if (!set.practice || !set.practice.exercises.length) return bindGenerator(main, set, 'practice', { onDone: intro });
      const bookEx = (set.analysis.exercises || []).length;
      const hist = set.stats.practice;
      const last = hist[hist.length - 1];
      body.innerHTML = introCard(
        [[set.practice.exercises.length, t('practice.exercises')], [bookEx, t('practice.fromBook')], [last ? Math.round((last.score / last.total) * 100) + '%' : '–', t('stats.last')]],
        `<button class="btn primary lg" data-start>${icon('play')} ${esc(t('common.start'))}</button>
         <button class="btn ghost" data-regen>${icon('refresh')} ${esc(t('gen.newExercises'))}</button>`
      ) + `<p class="muted small center">${esc(t(bookEx ? 'practice.basedOnBook' : 'practice.noBookEx'))}</p>`;
      body.querySelector('[data-start]').addEventListener('click', start);
      body.querySelector('[data-regen]').addEventListener('click', () => bindGenerator(main, set, 'practice', { onDone: intro, onCancel: intro, existing: true }));
    }

    function start() {
      S = { list: set.practice.exercises.slice(), i: 0, score: 0, results: [] };
      exercise();
    }

    const cur = () => S.list[S.i];

    function answerInput(ex) {
      switch (ex.type) {
        case 'multiple_choice':
          return `<div class="options">${ex.options.map((o, i) => `<button class="option" data-choice="${i}"><span class="opt-letter">${'ABCDEFGH'[i]}</span><span>${SQ.ui.text(o)}</span></button>`).join('')}</div>`;
        case 'true_false':
          return `<div class="options two">
            <button class="option" data-choice="true"><span class="opt-letter">${icon('check')}</span><span>${esc(t('practice.true'))}</span></button>
            <button class="option" data-choice="false"><span class="opt-letter">${icon('x')}</span><span>${esc(t('practice.false'))}</span></button></div>`;
        case 'numeric':
          return `<div class="answer-row"><div class="input-group">
              <input data-answer inputmode="decimal" autocomplete="off" placeholder="${esc(t('practice.yourAnswer'))}" aria-label="${esc(t('practice.yourAnswer'))}">
              ${ex.unit ? `<span class="unit">${esc(ex.unit)}</span>` : ''}</div></div>`;
        case 'open':
          return `<textarea data-answer rows="4" placeholder="${esc(t('practice.explainHere'))}" aria-label="${esc(t('practice.yourAnswer'))}"></textarea>`;
        case 'fill_blank':
          return '';
        default:
          return `<input data-answer autocomplete="off" placeholder="${esc(t('practice.yourAnswer'))}" aria-label="${esc(t('practice.yourAnswer'))}">`;
      }
    }

    function promptHtml(ex) {
      if (ex.type === 'fill_blank') {
        let used = false;
        const html = esc(ex.prompt).replace(/_{2,}/, () => { used = true; return `<input class="blank" data-answer autocomplete="off" aria-label="${esc(t('practice.yourAnswer'))}">`; }).replace(/\r?\n/g, '<br>');
        return `<h2 class="question">${html}</h2>${used ? '' : '<input data-answer>'}`;
      }
      return `<h2 class="question">${SQ.ui.text(ex.prompt)}</h2>`;
    }

    function exercise() {
      const ex = cur();
      S.checked = false;
      S.firstTry = true;
      const choice = ex.type === 'multiple_choice' || ex.type === 'true_false';
      body.innerHTML = `<section class="card runner">
        ${SQ.ui.progressBar(S.i, S.list.length)}
        <div class="runner-meta">
          <span>${esc(t('practice.exOf', { n: S.i + 1, total: S.list.length }))}</span>
          ${ex.basedOn ? `<span class="pill" title="${esc(t('practice.basedOnTitle'))}">${icon('book')} ${esc(t('practice.basedOn', { label: ex.basedOn }))}</span>` : ''}
          <span>${icon('trophy')} ${S.score}</span>
        </div>
        ${promptHtml(ex)}
        <form data-form class="answer-form" autocomplete="off">${answerInput(ex)}
          <div class="row between wrap">
            <div class="row">${ex.hint ? `<button type="button" class="btn ghost sm" data-hint>${icon('lightbulb')} ${esc(t('common.hint'))}</button>` : ''}
              <button type="button" class="btn ghost sm" data-skip>${esc(t('practice.skip'))}</button></div>
            ${choice ? '' : `<button type="submit" class="btn primary" data-check>${icon('check')} ${esc(t('practice.check'))}</button>`}
          </div>
        </form>
        ${ex.hint ? `<p class="hint" data-hint-text hidden>${icon('lightbulb')} ${SQ.ui.text(ex.hint)}</p>` : ''}
        <div class="feedback" data-feedback hidden></div>
        <details class="solution" data-solution hidden><summary>${icon('doc')} ${esc(t('practice.showSolution'))}</summary><div>${SQ.ui.text(ex.solution || ex.answer)}</div></details>
        <div class="row end" data-after hidden>
          <button class="btn ghost" data-retry hidden>${icon('refresh')} ${esc(t('common.tryAgain'))}</button>
          <button class="btn primary" data-next>${esc(t(S.i + 1 < S.list.length ? 'common.next' : 'quiz.seeResult'))} ${icon('arrowRight')}</button>
        </div>
      </section>`;

      const input = body.querySelector('[data-answer]');
      if (input) {
        input.focus({ preventScroll: true });
        // The fill-in-the-blank input lives inside the question text, so handle Enter for every single-line input here.
        if (input.tagName === 'INPUT') input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(input.value); } });
      }
      const hint = body.querySelector('[data-hint]');
      if (hint) hint.addEventListener('click', () => { body.querySelector('[data-hint-text]').hidden = false; hint.remove(); });
      body.querySelector('[data-skip]').addEventListener('click', () => finalize(false, t('practice.skipped'), { reveal: true }));
      body.querySelectorAll('[data-choice]').forEach((b) => b.addEventListener('click', () => check(b.dataset.choice)));
      body.querySelector('[data-form]').addEventListener('submit', (e) => {
        e.preventDefault();
        if (input) check(input.value);
      });
      body.querySelector('[data-next]').addEventListener('click', next);
      body.querySelector('[data-retry]').addEventListener('click', retry);
    }

    async function check(value) {
      if (S.checked) return;
      const ex = cur();
      if (!String(value).trim()) { toast(t('practice.enterAnswer'), 'info'); return; }
      S.checked = true;
      setLocked(true);

      let res = SQ.grading.check(ex, value);
      const canAI = !SQ.ai.isDemo();
      const askAI = res.correct === null || (res.correct === false && ['short_answer', 'fill_blank'].includes(ex.type));
      if (askAI && canAI) {
        const fb = body.querySelector('[data-feedback]');
        fb.hidden = false;
        fb.className = 'feedback pending';
        fb.innerHTML = `<span class="spinner"></span> ${esc(t('practice.checking'))}`;
        try {
          const g = await SQ.ai.grade(set, ex, value);
          res = { correct: g.correct, feedback: g.feedback };
        } catch {
          if (res.correct === null) res = { self: true };
        }
        if (!alive || !S) return;
      } else if (res.correct === null) {
        res = { self: true };
      }

      if (res.self) return selfAssess(ex);
      finalize(res.correct, res.feedback, { chosen: value });
    }

    function selfAssess(ex) {
      const fb = body.querySelector('[data-feedback]');
      fb.hidden = false;
      fb.className = 'feedback neutral';
      fb.innerHTML = `<strong>${esc(t('practice.compare'))}</strong><p>${SQ.ui.text(ex.answer)}</p>
        <div class="row wrap"><button class="btn good sm" data-self="1">${icon('check')} ${esc(t('practice.iWasRight'))}</button>
        <button class="btn bad sm" data-self="0">${icon('x')} ${esc(t('practice.iWasWrong'))}</button></div>`;
      fb.querySelectorAll('[data-self]').forEach((b) => b.addEventListener('click', () => finalize(b.dataset.self === '1', '', { selfDone: true })));
    }

    function setLocked(locked) {
      body.querySelectorAll('[data-answer], [data-choice], [data-check], [data-skip], [data-hint]').forEach((el) => { el.disabled = locked; });
    }

    function finalize(correct, feedback, { chosen, reveal, selfDone } = {}) {
      const ex = cur();
      S.checked = true;
      setLocked(true);
      if (correct && S.firstTry) S.score++;
      if (S.firstTry) S.results.push({ ex, correct });

      if (ex.type === 'multiple_choice' || ex.type === 'true_false') {
        body.querySelectorAll('[data-choice]').forEach((b) => {
          const right = ex.type === 'multiple_choice' ? +b.dataset.choice === ex.correctIndex : (b.dataset.choice === 'true') === SQ.grading.isTrue(ex.answer);
          if (right) b.classList.add('correct');
          else if (b.dataset.choice === String(chosen)) b.classList.add('wrong');
        });
      }
      const input = body.querySelector('[data-answer]');
      if (input) input.classList.add(correct ? 'is-correct' : 'is-wrong');

      const fb = body.querySelector('[data-feedback]');
      fb.hidden = false;
      fb.className = 'feedback ' + (correct ? 'ok' : 'bad');
      const showAnswer = !correct && (reveal || !['numeric', 'short_answer', 'fill_blank'].includes(ex.type) || !S.firstTry);
      fb.innerHTML = `<strong>${icon(correct ? 'check' : 'x')} ${esc(correct ? praise() : t(reveal ? 'practice.skipped' : 'practice.notQuite'))}</strong>
        ${feedback && !reveal ? `<p>${SQ.ui.text(feedback)}</p>` : ''}
        ${showAnswer && !selfDone ? `<p>${esc(t('practice.correctAnswer'))}: <strong>${SQ.ui.text(answerText(ex))}</strong></p>` : ''}`;

      const sol = body.querySelector('[data-solution]');
      sol.hidden = false;
      if (!correct && !S.firstTry) sol.open = true;
      body.querySelector('[data-after]').hidden = false;
      const canRetry = !correct && !reveal && !selfDone && ['numeric', 'short_answer', 'fill_blank', 'open'].includes(ex.type) && S.firstTry;
      body.querySelector('[data-retry]').hidden = !canRetry;
      body.querySelector(canRetry ? '[data-retry]' : '[data-next]').focus({ preventScroll: true });
    }

    function answerText(ex) {
      if (ex.type === 'multiple_choice') return ex.options[ex.correctIndex] || ex.answer;
      if (ex.type === 'true_false') return t(SQ.grading.isTrue(ex.answer) ? 'practice.true' : 'practice.false');
      return ex.answer + (ex.type === 'numeric' && ex.unit ? ` ${ex.unit}` : '');
    }

    function retry() {
      S.firstTry = false;
      S.checked = false;
      setLocked(false);
      const input = body.querySelector('[data-answer]');
      if (input) { input.classList.remove('is-wrong'); input.select(); }
      body.querySelector('[data-feedback]').hidden = true;
      body.querySelector('[data-after]').hidden = true;
      body.querySelector('[data-solution]').hidden = true;
    }

    function next() {
      S.i++;
      if (S.i < S.list.length) exercise(); else result();
    }

    function result() {
      const total = S.list.length;
      set.stats.practice.push({ at: Date.now(), score: S.score, total });
      set.stats.practice = set.stats.practice.slice(-30);
      SQ.store.saveSet(set);
      SQ.store.recordActivity();
      const wrong = S.results.filter((r) => !r.correct);
      body.innerHTML = resultCard(S.score, total) +
        (wrong.length ? `<section class="card"><h2 class="h3">${esc(t('practice.review'))}</h2><ol class="review">${wrong.map(({ ex }) => `
          <li><p class="q">${SQ.ui.text(ex.prompt)}</p><p class="ok-text">${icon('check')} ${SQ.ui.text(answerText(ex))}</p>
          ${ex.solution ? `<details><summary>${esc(t('practice.showSolution'))}</summary><p class="small">${SQ.ui.text(ex.solution)}</p></details>` : ''}</li>`).join('')}</ol></section>` : '') +
        `<div class="row center wrap">
          <button class="btn primary" data-more>${icon('sparkle')} ${esc(t('gen.keepGoingEx'))}</button>
          <button class="btn ghost" data-again>${icon('refresh')} ${esc(t('common.tryAgain'))}</button>
          <button class="btn ghost" data-regen>${icon('sliders')} ${esc(t('gen.newExercises'))}</button>
          <a class="btn ghost" href="#/set/${esc(set.id)}">${icon('arrowLeft')} ${esc(t('common.backToSet'))}</a>
        </div>`;
      S = null;
      body.querySelector('[data-more]').addEventListener('click', () => keepGoing(set, 'practice', start));
      body.querySelector('[data-again]').addEventListener('click', start);
      body.querySelector('[data-regen]').addEventListener('click', () => bindGenerator(main, set, 'practice', { onDone: intro, onCancel: intro, existing: true }));
    }

    const off = useKeys((e) => {
      if (!S) return;
      if (S.checked && e.key === 'Enter' && !isTyping(e) && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); next(); }
    });

    intro();
    return () => { alive = false; off(); };
  };

  // =====================================================================
  // SUMMARY
  // =====================================================================
  SQ.modes.summary = function (main, set) {
    main.innerHTML = shell(set, 'summary');
    const body = main.querySelector('[data-body]');

    function plain(s) {
      return [s.overview, '', ...s.sections.flatMap((x) => [x.heading, ...x.points.map((p) => `• ${p}`), '']),
        s.glossary.length ? t('summary.glossary') : '', ...s.glossary.map((g) => `${g.term}: ${g.definition}`), '',
        s.tips.length ? t('summary.tips') : '', ...s.tips.map((x) => `• ${x}`)].join('\n').trim();
    }

    function render() {
      const s = set.summary;
      if (!s) return bindGenerator(main, set, 'summary', { onDone: render });
      body.innerHTML = `
        <div class="row end wrap no-print">
          <button class="btn ghost sm" data-copy>${icon('copy')} ${esc(t('summary.copy'))}</button>
          <button class="btn ghost sm" data-print>${icon('printer')} ${esc(t('summary.print'))}</button>
          <button class="btn ghost sm" data-regen>${icon('refresh')} ${esc(t('summary.regenerate'))}</button>
        </div>
        <article class="card summary">
          <h2 class="print-only">${esc(set.title)}</h2>
          ${s.overview ? `<p class="lead">${SQ.ui.text(s.overview)}</p>` : ''}
          ${s.sections.map((x) => `<section><h3>${esc(x.heading)}</h3><ul>${x.points.map((p) => `<li>${SQ.ui.text(p)}</li>`).join('')}</ul></section>`).join('')}
          ${s.glossary.length ? `<section><h3>${icon('book')} ${esc(t('summary.glossary'))}</h3><dl class="glossary">${s.glossary.map((g) => `<div><dt>${esc(g.term)}</dt><dd>${SQ.ui.text(g.definition)}</dd></div>`).join('')}</dl></section>` : ''}
          ${s.tips.length ? `<section class="tip-box"><h3>${icon('lightbulb')} ${esc(t('summary.tips'))}</h3><ul>${s.tips.map((x) => `<li>${SQ.ui.text(x)}</li>`).join('')}</ul></section>` : ''}
        </article>`;
      body.querySelector('[data-print]').addEventListener('click', () => window.print());
      body.querySelector('[data-copy]').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(plain(s)); toast(t('summary.copied'), 'success'); }
        catch { toast(t('errors.generic'), 'error'); }
      });
      body.querySelector('[data-regen]').addEventListener('click', () => bindGenerator(main, set, 'summary', { onDone: render, onCancel: render, existing: true }));
    }

    render();
  };

  // =====================================================================
  // CHAT – ask the book
  // =====================================================================
  SQ.modes.chat = function (main, set) {
    main.innerHTML = shell(set, 'chat');
    const body = main.querySelector('[data-body]');
    let pending = false;
    let alive = true;
    let ctrl = null;

    body.innerHTML = `<section class="card chat">
        <div class="chat-log" data-log aria-live="polite"></div>
        <div class="chips chat-suggest" data-suggest>${t('chat.suggestions').split('|').map((s) => `<button type="button" class="chip button">${esc(s)}</button>`).join('')}</div>
        <form class="chat-form" data-form>
          <textarea data-input rows="1" maxlength="2000" placeholder="${esc(t('chat.placeholder'))}" aria-label="${esc(t('chat.placeholder'))}"></textarea>
          <button class="btn primary icon-btn" aria-label="${esc(t('chat.send'))}">${icon('send')}</button>
        </form>
      </section>
      <div class="row end"><button class="btn ghost sm" data-clear>${icon('trash')} ${esc(t('chat.clear'))}</button></div>`;

    const log = body.querySelector('[data-log]');
    const input = body.querySelector('[data-input]');

    function bubble(role, html) {
      return `<div class="msg ${role}"><div class="bubble">${html}</div></div>`;
    }

    function render() {
      log.innerHTML = bubble('model', `<p>${esc(t('chat.welcome', { title: set.title }))}</p>`) +
        set.chat.map((m) => bubble(m.role === 'user' ? 'user' : 'model', m.role === 'user' ? `<p>${SQ.ui.text(m.text)}</p>` : md(m.text))).join('') +
        (pending ? bubble('model typing', '<span class="dot"></span><span class="dot"></span><span class="dot"></span>') : '');
      log.scrollTop = log.scrollHeight;
      body.querySelector('[data-suggest]').hidden = set.chat.length > 0;
    }

    async function send(text) {
      text = text.trim();
      if (!text || pending) return;
      const history = set.chat.slice();
      set.chat.push({ role: 'user', text, at: Date.now() });
      pending = true;
      input.value = '';
      autoGrow();
      render();
      ctrl = new AbortController();
      try {
        const reply = await SQ.ai.chat(set, history, text, ctrl.signal);
        set.chat.push({ role: 'model', text: reply, at: Date.now() });
      } catch (e) {
        if (e.name === 'AbortError') return;
        set.chat.pop();
        input.value = text;
        toast(SQ.ai.errorMessage(e), 'error', 7000);
      } finally {
        pending = false;
        set.chat = set.chat.slice(-40);
        SQ.store.saveSet(set);
        if (alive) { render(); input.focus(); }
      }
    }

    function autoGrow() {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 160) + 'px';
    }

    body.querySelector('[data-form]').addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input.value); } });
    input.addEventListener('input', autoGrow);
    body.querySelectorAll('[data-suggest] .chip').forEach((b) => b.addEventListener('click', () => send(b.textContent)));
    body.querySelector('[data-clear]').addEventListener('click', async () => {
      if (!set.chat.length) return;
      if (await SQ.ui.confirmDialog(t('chat.clearConfirm'), { danger: true, ok: t('chat.clear') })) {
        set.chat = [];
        SQ.store.saveSet(set);
        render();
      }
    });

    render();
    return () => { alive = false; if (ctrl) ctrl.abort(); };
  };
})(window.SQ);
