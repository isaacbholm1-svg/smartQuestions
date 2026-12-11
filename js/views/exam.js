/* SmartQuestions – exam mode ("provläge"): mixed questions on one page, optional timer, A–F grade */
window.SQ = window.SQ || {};
(function (SQ) {
  'use strict';
  const { esc, icon, toast } = SQ.ui;
  const t = (...a) => SQ.t(...a);

  /** Swedish grading scale A–F from a percentage. */
  function gradeFor(pct) {
    return pct >= 90 ? 'A' : pct >= 80 ? 'B' : pct >= 70 ? 'C' : pct >= 60 ? 'D' : pct >= 50 ? 'E' : 'F';
  }

  const EX_TYPES = ['multiple_choice', 'true_false', 'numeric', 'short_answer', 'fill_blank'];

  function sources(set) {
    return {
      quiz: set.quiz ? set.quiz.questions.length : 0,
      practice: set.practice ? set.practice.exercises.filter((e) => EX_TYPES.includes(e.type)).length : 0,
      words: set.words && set.words.pairs.length >= 2 ? set.words.pairs.length : 0,
    };
  }

  /** Build a mixed list of questions, taking turns between the chosen sources. */
  function buildQuestions(set, use, count) {
    const pools = [];
    if (use.quiz) pools.push(SQ.ui.shuffle(set.quiz.questions).map((q) => {
      const order = SQ.ui.shuffle(q.options.map((_, i) => i));
      return { kind: 'mc', prompt: q.question, options: order.map((i) => q.options[i]), correctIndex: order.indexOf(q.correctIndex), explanation: q.explanation };
    }));
    if (use.practice) pools.push(SQ.ui.shuffle(set.practice.exercises.filter((e) => EX_TYPES.includes(e.type))).map((ex) => ({ kind: 'ex', ex })));
    if (use.words) {
      const w = set.words;
      pools.push(SQ.ui.shuffle(w.pairs).map((p) => {
        const reverse = Math.random() < 0.5;
        return reverse
          ? { kind: 'word', term: p.translation, answer: p.term, lang: w.from }
          : { kind: 'word', term: p.term, answer: p.translation, lang: w.to };
      }));
    }
    const out = [];
    while (out.length < count && pools.some((p) => p.length)) {
      for (const p of pools) if (p.length && out.length < count) out.push(p.shift());
    }
    return out;
  }

  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec));
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  }

  SQ.modes.exam = function (main, set) {
    const H = SQ.modes.helpers;
    main.innerHTML = H.shell(set, 'exam');
    const body = main.querySelector('[data-body]');
    let S = null;
    let timer = null;

    function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

    function intro() {
      stopTimer();
      S = null;
      const src = sources(set);
      const any = src.quiz || src.practice || src.words;
      const hist = set.stats.exam.slice(-5).reverse();
      if (!any) {
        body.innerHTML = `<section class="card empty">
          <span class="how-icon big">${icon('exam')}</span>
          <h2 class="h3">${esc(t('exam.needContent'))}</h2>
          <p class="muted">${esc(t('exam.needContentText'))}</p>
          <div class="row center wrap">
            <button class="btn primary" data-make>${icon('sparkle')} ${esc(t('exam.makeQuestions'))}</button>
            <a class="btn ghost" href="#/set/${esc(set.id)}/words">${icon('translate')} ${esc(t('set.addWords'))}</a>
          </div></section>`;
        body.querySelector('[data-make]').addEventListener('click', async () => {
          const s = SQ.store.settings;
          if (await H.runGenerate(set, 'quiz', { count: 15, difficulty: s.defaultDifficulty, style: s.defaultStyle || 'mixed', focus: '' })) intro();
        });
        return;
      }
      const total = src.quiz + src.practice + src.words;
      const counts = [10, 15, 20, 30].filter((n) => n < total);
      counts.push(total);
      const def = counts.includes(15) ? 15 : counts[counts.length - 1];
      const check = (k, label, n) => n ? `<label class="check-card"><input type="checkbox" data-src="${k}" checked><span>${esc(label)}<small>${esc(t('exam.nAvailable', { n }))}</small></span></label>` : '';
      body.innerHTML = `<section class="card">
        <h2 class="h3">${icon('sliders')} ${esc(t('exam.setup'))}</h2>
        <p class="muted small">${esc(t('exam.setupHelp'))}</p>
        <div class="field"><span>${esc(t('exam.sources'))}</span>
          <div class="check-grid">${check('quiz', t('mode.quiz'), src.quiz)}${check('practice', t('mode.practice'), src.practice)}${check('words', t('mode.words'), src.words)}</div></div>
        <div class="grid-2">
          <label class="field"><span>${esc(t('exam.count'))}</span><select data-count>${counts.map((n) => `<option value="${n}" ${n === def ? 'selected' : ''}>${n === total ? t('exam.all', { n }) : n}</option>`).join('')}</select></label>
          <div class="field"><span>${esc(t('exam.timer'))}</span>${SQ.ui.segmented('timer', [0, 10, 20, 30].map((v) => ({ value: String(v), label: v ? t('exam.min', { n: v }) : t('exam.noTimer') })), '0')}</div>
        </div>
        <div class="row end"><button class="btn primary lg" data-start>${icon('play')} ${esc(t('exam.start'))}</button></div>
      </section>
      ${hist.length ? `<section class="card"><h2 class="h3">${icon('trophy')} ${esc(t('exam.history'))}</h2>
        <ul class="exam-history">${hist.map((h) => `<li><span class="grade-badge g-${esc(h.grade)}">${esc(h.grade)}</span>
          <span>${esc(t('result.score', { score: h.score, total: h.total }))}</span><span class="muted small">${esc(SQ.ui.formatDate(h.at))}</span></li>`).join('')}</ul></section>` : ''}`;
      SQ.ui.bindSegmented(body, 'timer', () => {});
      body.querySelector('[data-start]').addEventListener('click', () => {
        const use = {};
        body.querySelectorAll('[data-src]').forEach((c) => { use[c.dataset.src] = c.checked; });
        if (!Object.values(use).some(Boolean)) { toast(t('exam.pickSource'), 'info'); return; }
        start(use, Number(body.querySelector('[data-count]').value), Number(SQ.ui.segValue(body, 'timer', '0')));
      });
    }

    function start(use, count, minutes) {
      const qs = buildQuestions(set, use, count);
      if (!qs.length) { toast(t('exam.pickSource'), 'info'); return; }
      S = { qs, answers: qs.map(() => null), startedAt: Date.now(), limit: minutes * 60, submitted: false };
      body.innerHTML = `
        <div class="exam-bar" data-bar>
          <span class="exam-progress"><b data-answered>0</b> / ${qs.length} <span class="hide-xs">${esc(t('exam.answered'))}</span></span>
          <span class="exam-timer ${minutes ? '' : 'up'}" data-timer>${icon('clock')} <b>${minutes ? fmtTime(S.limit) : '0:00'}</b></span>
          <button class="btn primary sm" data-submit>${icon('check')} ${esc(t('exam.submit'))}</button>
        </div>
        <ol class="exam-list">${qs.map(questionHtml).join('')}</ol>
        <div class="row center"><button class="btn primary lg" data-submit>${icon('check')} ${esc(t('exam.submit'))}</button></div>`;

      body.querySelectorAll('[data-choose]').forEach((b) => b.addEventListener('click', () => {
        const q = +b.closest('[data-q]').dataset.q;
        b.parentElement.querySelectorAll('[data-choose]').forEach((x) => { x.classList.toggle('selected', x === b); x.setAttribute('aria-checked', x === b); });
        S.answers[q] = b.dataset.choose;
        updateAnswered();
      }));
      body.querySelectorAll('[data-input]').forEach((inp) => inp.addEventListener('input', () => {
        const q = +inp.closest('[data-q]').dataset.q;
        S.answers[q] = inp.value.trim() ? inp.value : null;
        updateAnswered();
      }));
      body.querySelectorAll('[data-submit]').forEach((b) => b.addEventListener('click', () => submit(false)));

      const timerEl = body.querySelector('[data-timer] b');
      timer = setInterval(() => {
        const used = (Date.now() - S.startedAt) / 1000;
        if (S.limit) {
          const left = S.limit - used;
          timerEl.textContent = fmtTime(left);
          timerEl.parentElement.classList.toggle('low', left <= 60);
          if (left <= 0) { toast(t('exam.timeUp'), 'info', 5000); submit(true); }
        } else timerEl.textContent = fmtTime(used);
      }, 500);
    }

    function questionHtml(q, i) {
      const head = (label) => `<div class="exam-q-head"><span class="exam-num">${i + 1}</span><span class="pill">${esc(label)}</span></div>`;
      const choices = (opts) => `<div class="options compact" role="radiogroup">${opts.map(([v, txt], j) => `
        <button type="button" class="option" role="radio" aria-checked="false" data-choose="${esc(v)}"><span class="opt-letter">${'ABCDEFGH'[j]}</span><span>${txt}</span></button>`).join('')}</div>`;
      const input = (ph, unit, mode = 'text') => `<div class="input-group"><input data-input inputmode="${mode}" autocomplete="off" spellcheck="false" placeholder="${esc(ph)}" aria-label="${esc(t('practice.yourAnswer'))}">${unit ? `<span class="unit">${esc(unit)}</span>` : ''}</div>`;
      let inner = '';
      if (q.kind === 'mc') {
        inner = head(t('mode.quiz')) + `<p class="question">${SQ.ui.text(q.prompt)}</p>` + choices(q.options.map((o, j) => [j, SQ.ui.text(o)]));
      } else if (q.kind === 'word') {
        inner = head(t('mode.words')) + `<p class="question">${esc(t('exam.translate'))} <strong>${esc(q.term)}</strong></p>` + input(t('words.writeIn', { lang: q.lang || '' }), '');
      } else {
        const ex = q.ex;
        inner = head(t('mode.practice')) + `<p class="question">${SQ.ui.text(ex.prompt)}</p>`;
        if (ex.type === 'multiple_choice') inner += choices(ex.options.map((o, j) => [j, SQ.ui.text(o)]));
        else if (ex.type === 'true_false') inner += choices([['true', esc(t('practice.true'))], ['false', esc(t('practice.false'))]]);
        else inner += input(t('practice.yourAnswer'), ex.unit, ex.type === 'numeric' ? 'decimal' : 'text');
      }
      return `<li class="card exam-q" data-q="${i}">${inner}</li>`;
    }

    function updateAnswered() {
      const n = S.answers.filter((a) => a !== null).length;
      body.querySelector('[data-answered]').textContent = n;
    }

    function correctText(q) {
      if (q.kind === 'mc') return q.options[q.correctIndex];
      if (q.kind === 'word') return q.answer;
      const ex = q.ex;
      if (ex.type === 'multiple_choice') return ex.options[ex.correctIndex];
      if (ex.type === 'true_false') return t(SQ.grading.isTrue(ex.answer) ? 'practice.true' : 'practice.false');
      return ex.answer + (ex.unit ? ' ' + ex.unit : '');
    }

    function answerText(q, a) {
      if (a === null) return t('exam.noAnswer');
      if (q.kind === 'mc') return q.options[+a];
      if (q.kind === 'ex' && q.ex.type === 'multiple_choice') return q.ex.options[+a];
      if (q.kind === 'ex' && q.ex.type === 'true_false') return t(a === 'true' ? 'practice.true' : 'practice.false');
      return a;
    }

    function isCorrect(q, a) {
      if (a === null) return false;
      if (q.kind === 'mc') return +a === q.correctIndex;
      if (q.kind === 'word') return SQ.words.check(a, q.answer).correct;
      return SQ.grading.check(q.ex, a).correct === true;
    }

    async function submit(auto) {
      if (!S || S.submitted) return;
      const missing = S.answers.filter((a) => a === null).length;
      if (!auto && missing && !(await SQ.ui.confirmDialog(t('exam.confirmMissing', { n: missing }), { ok: t('exam.submit') }))) return;
      if (S.submitted) return;
      S.submitted = true;
      stopTimer();
      S.time = Math.round((Date.now() - S.startedAt) / 1000);
      S.results = S.qs.map((q, i) => isCorrect(q, S.answers[i]));
      const score = S.results.filter(Boolean).length;
      S.stat = { at: Date.now(), score, total: S.qs.length, grade: gradeFor((score / S.qs.length) * 100), time: S.time };
      set.stats.exam.push(S.stat);
      set.stats.exam = set.stats.exam.slice(-30);
      SQ.store.saveSet(set);
      SQ.store.recordActivity();
      result();
    }

    function result() {
      const { score, total } = S.stat;
      const pct = Math.round((score / total) * 100);
      const grade = gradeFor(pct);
      S.stat.grade = grade;
      if (pct >= 80 && !S.celebrated) { S.celebrated = true; SQ.ui.confetti(); }
      body.innerHTML = `<section class="card result exam-result">
          <div class="grade-big g-${grade}">${grade}</div>
          <h2>${esc(t('exam.yourGrade', { grade }))}</h2>
          <p class="muted">${esc(t('result.score', { score, total }))} · ${pct}% · ${icon('clock')} ${fmtTime(S.time)}</p>
          <div class="grade-scale">${['F', 'E', 'D', 'C', 'B', 'A'].map((g) => `<span class="g-${g} ${g === grade ? 'on' : ''}">${g}</span>`).join('')}</div>
          <p class="muted small">${esc(t('exam.scaleHelp'))}</p>
        </section>
        <section class="card">
          <h2 class="h3">${icon('list')} ${esc(t('exam.review'))}</h2>
          <ol class="review exam-review">${S.qs.map((q, i) => {
            const ok = S.results[i];
            const prompt = q.kind === 'word' ? `${t('exam.translate')} ${q.term}` : q.kind === 'mc' ? q.prompt : q.ex.prompt;
            const expl = q.kind === 'mc' ? q.explanation : q.kind === 'ex' ? q.ex.solution : '';
            return `<li class="${ok ? 'is-ok' : 'is-bad'}">
              <p class="q">${SQ.ui.text(prompt)}</p>
              <p class="${ok ? 'ok-text' : 'bad-text'}">${icon(ok ? 'check' : 'x')} ${SQ.ui.text(answerText(q, S.answers[i]))}</p>
              ${ok ? '' : `<p class="ok-text">${icon('check')} ${SQ.ui.text(correctText(q))}</p>
                ${expl ? `<p class="muted small">${SQ.ui.text(expl)}</p>` : ''}
                ${S.answers[i] !== null ? `<button class="btn ghost sm" data-override="${i}">${icon('check')} ${esc(t('words.countRight'))}</button>` : ''}`}
            </li>`;
          }).join('')}</ol>
        </section>
        <div class="row center wrap">
          <button class="btn primary" data-again>${icon('refresh')} ${esc(t('exam.again'))}</button>
          <a class="btn ghost" href="#/set/${esc(set.id)}/pdf?tpl=exam">${icon('printer')} ${esc(t('exam.printOne'))}</a>
          <a class="btn ghost" href="#/set/${esc(set.id)}">${esc(t('common.backToSet'))}</a>
        </div>`;
      body.querySelectorAll('[data-override]').forEach((b) => b.addEventListener('click', () => {
        S.results[+b.dataset.override] = true;
        S.stat.score = S.results.filter(Boolean).length;
        S.stat.grade = gradeFor((S.stat.score / S.stat.total) * 100);
        SQ.store.saveSet(set);
        result();
      }));
      body.querySelector('[data-again]').addEventListener('click', intro);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    intro();
    return stopTimer;
  };

  SQ.exam = { gradeFor };
})(window.SQ);
