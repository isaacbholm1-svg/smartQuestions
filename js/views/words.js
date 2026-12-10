/* SmartQuestions – "Glosor" (vocabulary) mode: word lists with flashcards, writing test, multiple choice and matching game */
window.SQ = window.SQ || {};
(function (SQ) {
  'use strict';
  const { esc, icon, toast } = SQ.ui;
  const t = (...a) => SQ.t(...a);
  const H = () => SQ.modes.helpers;

  const MAX_ROUND = 20;

  SQ.modes.words = function (main, set) {
    main.innerHTML = H().shell(set, 'words');
    const body = main.querySelector('[data-body]');
    let S = null;      // running activity state
    let alive = true;
    let timer = null;

    const W = () => set.words;
    const pairs = () => (W() ? W().pairs : []);
    const dir = () => (W() && W().dir) || 'ab';
    const save = () => SQ.store.saveSet(set);

    function speakBtn(text, lang, cls = '') {
      if (!SQ.words.canSpeak()) return '';
      return `<button type="button" class="btn icon-btn ghost speak ${cls}" data-speak="${esc(text)}" data-lang="${esc(lang)}" aria-label="${esc(t('words.listen'))}" title="${esc(t('words.listen'))}">${icon('volume')}</button>`;
    }
    const quitBtn = () => `<button type="button" class="btn ghost sm quit" data-quit>${icon('x')} ${esc(t('words.quit'))}</button>`;
    body.addEventListener('click', (e) => { if (e.target.closest('[data-quit]')) { if (SQ.words.canSpeak()) window.speechSynthesis.cancel(); intro(); } });

    function bindSpeak(root) {
      root.querySelectorAll('[data-speak]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation();
        SQ.words.speak(b.dataset.speak, b.dataset.lang);
      }));
    }

    /** One question from a pair in the chosen direction. */
    function ask(p, d) {
      const w = W();
      const forward = d === 'mix' ? Math.random() < 0.5 : d === 'ab';
      return forward
        ? { p, q: p.term, a: p.translation, qLang: w.from, aLang: w.to }
        : { p, q: p.translation, a: p.term, qLang: w.to, aLang: w.from };
    }

    function roundDeck(limit = MAX_ROUND) {
      return SQ.ui.shuffle(pairs()).sort((a, b) => (a.box || 1) - (b.box || 1)).slice(0, limit);
    }

    function finishRound(kind, score, total) {
      set.stats.words.push({ at: Date.now(), kind, score, total });
      set.stats.words = set.stats.words.slice(-50);
      save();
      SQ.store.recordActivity();
    }

    const langLabel = () => (W() && W().from && W().to ? `${W().from} → ${W().to}` : t('words.title'));

    // =================================================================
    // Intro / overview
    // =================================================================
    function intro() {
      S = null;
      stopTimer();
      if (!pairs().length) return editor(false);
      const list = pairs();
      const mastered = list.filter((p) => (p.box || 1) >= 4).length;
      const last = set.stats.words[set.stats.words.length - 1];
      const w = W();
      body.innerHTML = H().introCard(
        [[list.length, t('words.count')], [mastered, t('fc.mastered')], [last ? Math.round((last.score / last.total) * 100) + '%' : '–', t('stats.last')]],
        `<div class="field dir-field"><span>${esc(t('words.direction'))}</span>
          ${SQ.ui.segmented('dir', [
            { value: 'ab', label: `${w.from || 'A'} → ${w.to || 'B'}` },
            { value: 'ba', label: `${w.to || 'B'} → ${w.from || 'A'}` },
            { value: 'mix', label: t('words.mixed') },
          ], dir())}</div>`
      ) + `
        <div class="activity-grid">
          ${[
            ['flash', 'cards', '#F7931E'], ['write', 'pencil', '#00A884'],
            ['choice', 'target', '#7C5CFF'], ['match', 'puzzle', '#E84393'],
          ].map(([k, ic, c]) => `
            <button class="activity" data-activity="${k}" style="--mode:${c}" ${k === 'match' && list.length < 2 || k === 'choice' && list.length < 2 ? 'disabled' : ''}>
              <span class="mode-icon">${icon(ic)}</span>
              <span class="mode-title">${esc(t('words.act.' + k))}</span>
              <span class="mode-desc">${esc(t('words.act.' + k + '.desc'))}</span>
            </button>`).join('')}
        </div>
        <div class="row center wrap">
          <button class="btn ghost" data-edit>${icon('pencil')} ${esc(t('words.edit'))}</button>
          <button class="btn secondary" data-more>${icon('sparkle')} ${esc(t('words.more'))}</button>
        </div>
        <details class="card word-list-card">
          <summary>${icon('list')} ${esc(t('words.allWords', { n: list.length }))}</summary>
          <table class="card-table word-table">
            <thead><tr><th>${esc(w.from || t('words.term'))}</th><th>${esc(w.to || t('words.translation'))}</th><th>${esc(t('fc.level'))}</th></tr></thead>
            <tbody>${list.map((p) => `<tr>
              <td><span class="word-cell">${speakBtn(p.term, w.from, 'sm')}<span>${esc(p.term)}${p.example ? `<small class="muted example">${esc(p.example)}</small>` : ''}</span></span></td>
              <td><span class="word-cell">${speakBtn(p.translation, w.to, 'sm')}<span>${esc(p.translation)}</span></span></td>
              <td><span class="box-dots" title="${p.box || 1}/5">${'●'.repeat(p.box || 1)}${'○'.repeat(5 - (p.box || 1))}</span></td></tr>`).join('')}
            </tbody>
          </table>
        </details>`;
      SQ.ui.bindSegmented(body, 'dir', (v) => { W().dir = v; save(); });
      body.querySelectorAll('[data-activity]').forEach((b) => b.addEventListener('click', () => ({ flash, write, choice, match })[b.dataset.activity]()));
      body.querySelector('[data-edit]').addEventListener('click', () => editor(true));
      body.querySelector('[data-more]').addEventListener('click', () => aiPanel(true));
      bindSpeak(body);
    }

    // =================================================================
    // Editor: paste / type a word list (and preview)
    // =================================================================
    function editor(editing) {
      S = null;
      const w = W() || {};
      body.innerHTML = `
        <section class="card">
          <h2 class="h3">${icon('pencil')} ${esc(t(editing ? 'words.editTitle' : 'words.addTitle'))}</h2>
          <p class="muted small">${esc(t('words.pasteHelp'))}</p>
          <div class="grid-2">
            <label class="field"><span>${esc(t('words.fromLang'))}</span><input data-from maxlength="30" list="langs" value="${esc(w.from || '')}" placeholder="${esc(t('words.fromPh'))}"></label>
            <label class="field"><span>${esc(t('words.toLang'))}</span><input data-to maxlength="30" list="langs" value="${esc(w.to || '')}" placeholder="${esc(t('words.toPh'))}"></label>
          </div>
          <datalist id="langs">${t('words.langList').split('|').map((l) => `<option value="${esc(l)}">`).join('')}</datalist>
          <label class="field"><span>${esc(t('words.listLabel'))}</span>
            <textarea data-list rows="10" spellcheck="false" placeholder="${esc(t('words.listPh'))}">${esc(editing ? SQ.words.toText(pairs()) : '')}</textarea></label>
          <div class="preview" data-preview></div>
          <div class="row end wrap">
            ${editing || pairs().length ? `<button class="btn ghost" data-cancel>${esc(t('common.cancel'))}</button>` : ''}
            <button class="btn primary" data-save>${icon('check')} ${esc(t('common.save'))}</button>
          </div>
        </section>
        ${editing ? '' : `<div class="or"><span>${esc(t('words.or'))}</span></div><div data-ai></div>`}`;

      const ta = body.querySelector('[data-list]');
      const preview = () => {
        const found = SQ.words.parse(ta.value);
        body.querySelector('[data-preview]').innerHTML = ta.value.trim()
          ? `<p class="small ${found.length ? 'ok-text' : 'bad-text-plain'}">${icon(found.length ? 'check' : 'info')} ${esc(t('words.found', { n: found.length }))}</p>
             ${found.length ? `<div class="preview-pairs">${found.slice(0, 60).map((p) => `<span>${esc(p.term)}</span><span class="muted">→</span><span>${esc(p.translation)}</span>`).join('')}</div>` : ''}`
          : '';
      };
      ta.addEventListener('input', preview);
      preview();

      const cancel = body.querySelector('[data-cancel]');
      if (cancel) cancel.addEventListener('click', intro);
      body.querySelector('[data-save]').addEventListener('click', () => {
        const found = SQ.words.parse(ta.value);
        if (!found.length) { toast(t('words.noneFound'), 'error'); return; }
        const old = new Map(pairs().map((p) => [p.term.toLowerCase() + '|' + p.translation.toLowerCase(), p]));
        set.words = {
          ...(W() || {}),
          from: body.querySelector('[data-from]').value.trim(),
          to: body.querySelector('[data-to]').value.trim(),
          pairs: found.map((p) => old.get(p.term.toLowerCase() + '|' + p.translation.toLowerCase()) || { id: SQ.ui.uid(), ...p, example: '', box: 1 }),
        };
        save();
        toast(t('words.saved', { n: found.length }), 'success');
        intro();
      });
      if (!editing) aiPanel(false, body.querySelector('[data-ai]'));
    }

    // =================================================================
    // AI: extract / invent more words
    // =================================================================
    function aiPanel(standalone, host) {
      const target = host || body;
      target.innerHTML = `<section class="card gen-panel">
          <h2 class="h3">${icon('sparkle')} ${esc(t(pairs().length ? 'words.moreTitle' : 'words.aiTitle'))}</h2>
          <p class="muted small">${esc(t(SQ.ai.isDemo() ? 'gen.demoNote' : pairs().length ? 'words.moreHelp' : 'words.aiHelp'))}</p>
          <div class="grid-2">
            <label class="field"><span>${esc(t('gen.count'))}</span><select data-count>${[10, 15, 20, 30].map((n) => `<option ${n === 15 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
            <label class="field"><span>${esc(t('gen.focus'))} <em>${esc(t('common.optional'))}</em></span><input data-focus maxlength="200" placeholder="${esc(t('words.focusPh'))}"></label>
          </div>
          <div class="row end">
            ${standalone ? `<button class="btn ghost" data-cancel-ai>${esc(t('common.cancel'))}</button>` : ''}
            <button class="btn primary" data-gen>${icon('sparkle')} ${esc(t('gen.create'))}</button>
          </div>
        </section>`;
      const c = target.querySelector('[data-cancel-ai]');
      if (c) c.addEventListener('click', intro);
      target.querySelector('[data-gen]').addEventListener('click', async () => {
        const opts = { count: Number(target.querySelector('[data-count]').value), focus: target.querySelector('[data-focus]').value.trim() };
        const b = SQ.ui.busy([t('busy.words'), t('busy.thinking'), t('busy.almost')]);
        try {
          const res = await SQ.ai.words(set, opts, b.signal);
          const have = new Set(pairs().map((p) => p.term.toLowerCase()));
          const fresh = res.pairs.filter((p) => !have.has(p.term.toLowerCase()));
          set.words = {
            ...(W() || {}),
            from: (W() && W().from) || res.from,
            to: (W() && W().to) || res.to,
            pairs: [...pairs(), ...fresh],
          };
          save();
          toast(fresh.length ? t('words.added', { n: fresh.length }) : t('words.noNew'), fresh.length ? 'success' : 'info');
          if (alive) intro();
        } catch (e) {
          if (e.name !== 'AbortError') toast(SQ.ai.errorMessage(e), 'error', 7000);
        } finally {
          b.close();
        }
      });
    }

    // =================================================================
    // Activity 1: flashcards
    // =================================================================
    function flash() {
      const deck = roundDeck(pairs().length).map((p) => ask(p, dir()));
      S = { kind: 'flash', queue: deck, total: deck.length, known: 0, again: 0, flipped: false };
      card();
    }

    function card() {
      if (!S.queue.length) return flashDone();
      const c = S.queue[0];
      S.flipped = false;
      body.innerHTML = `<section class="fc-wrap">
        ${SQ.ui.progressBar(S.known, S.total)}
        <div class="runner-meta"><span>${esc(t('fc.progress', { known: S.known, total: S.total }))}</span><span>${esc(c.qLang || '')} → ${esc(c.aLang || '')}</span>${quitBtn()}</div>
        <div class="flashcard" tabindex="0" role="button" aria-label="${esc(t('fc.flip'))}" data-card>
          <div class="fc-inner">
            <div class="fc-face fc-front"><span class="fc-label">${esc(c.qLang || t('fc.question'))}</span>
              <div class="fc-text word-big">${esc(c.q)}</div>${speakBtn(c.q, c.qLang, 'fc-speak')}</div>
            <div class="fc-face fc-back"><span class="fc-label">${esc(c.aLang || t('fc.answer'))}</span>
              <div><div class="fc-text word-big">${esc(c.a)}</div>${c.p.example ? `<p class="fc-example">${esc(c.p.example)}</p>` : ''}</div>${speakBtn(c.a, c.aLang, 'fc-speak')}</div>
          </div>
        </div>
        <div class="fc-under"><p class="muted small" data-tap>${icon('flip')} ${esc(t('fc.tapToFlip'))}</p></div>
        <div class="fc-actions" data-actions hidden>
          <button class="btn bad lg" data-again>${icon('x')} ${esc(t('fc.again'))}</button>
          <button class="btn good lg" data-know>${icon('check')} ${esc(t('fc.know'))}</button>
        </div>
        <p class="center muted small keys-hint">${esc(t('fc.keys'))}</p>
      </section>`;
      body.querySelector('[data-card]').addEventListener('click', flipCard);
      body.querySelector('[data-again]').addEventListener('click', () => gradeCard(false));
      body.querySelector('[data-know]').addEventListener('click', () => gradeCard(true));
      bindSpeak(body);
      body.querySelector('[data-card]').focus({ preventScroll: true });
    }

    function flipCard() {
      S.flipped = !S.flipped;
      body.querySelector('[data-card]').classList.toggle('flipped', S.flipped);
      if (S.flipped) {
        body.querySelector('[data-actions]').hidden = false;
        const tap = body.querySelector('[data-tap]');
        if (tap) tap.hidden = true;
      }
    }

    function gradeCard(know) {
      const c = S.queue.shift();
      if (know) { c.p.box = Math.min(5, (c.p.box || 1) + 1); S.known++; }
      else { c.p.box = 1; S.again++; S.queue.splice(Math.min(S.queue.length, 3), 0, c); }
      save();
      card();
    }

    function flashDone() {
      finishRound('flash', S.total, S.total + S.again);
      const perfect = S.again === 0;
      if (perfect) SQ.ui.confetti();
      body.innerHTML = `<section class="card result">
          <div class="result-emoji">${perfect ? '🏆' : '💪'}</div>
          <h2>${esc(t(perfect ? 'fc.donePerfect' : 'fc.done'))}</h2>
          <p class="muted">${esc(t('fc.doneText', { total: S.total, again: S.again }))}</p>
        </section>${doneButtons()}`;
      S = null;
      bindDone(flash);
    }

    // =================================================================
    // Activity 2: write the translation
    // =================================================================
    function write(list) {
      const deck = (list || roundDeck()).map((p) => ask(p, dir()));
      S = { kind: 'write', items: deck, i: 0, score: 0, wrong: [], checked: false };
      writeItem();
    }

    function writeItem() {
      const it = S.items[S.i];
      S.checked = false;
      body.innerHTML = `<section class="card runner">
        ${SQ.ui.progressBar(S.i, S.items.length)}
        <div class="runner-meta"><span>${esc(t('words.wordOf', { n: S.i + 1, total: S.items.length }))}</span><span>${icon('trophy')} ${S.score}</span>${quitBtn()}</div>
        <div class="word-prompt"><span class="lang-tag">${esc(it.qLang || '')}</span><span class="word-big">${esc(it.q)}</span>${speakBtn(it.q, it.qLang)}</div>
        <form data-form class="answer-form" autocomplete="off">
          <input data-answer autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${esc(t('words.writeIn', { lang: it.aLang || t('words.translation') }))}" aria-label="${esc(t('practice.yourAnswer'))}">
          <div class="row between wrap">
            <button type="button" class="btn ghost sm" data-show>${icon('eye')} ${esc(t('words.showAnswer'))}</button>
            <button type="submit" class="btn primary" data-check>${icon('check')} ${esc(t('practice.check'))}</button>
          </div>
        </form>
        <div class="feedback" data-feedback hidden></div>
        <div class="row end wrap" data-after hidden>
          <button class="btn ghost" data-override hidden>${icon('check')} ${esc(t('words.countRight'))}</button>
          <button class="btn primary" data-next>${esc(t(S.i + 1 < S.items.length ? 'common.next' : 'quiz.seeResult'))} ${icon('arrowRight')}</button>
        </div>
      </section>`;
      const input = body.querySelector('[data-answer]');
      input.focus({ preventScroll: true });
      body.querySelector('[data-form]').addEventListener('submit', (e) => { e.preventDefault(); writeCheck(input.value); });
      body.querySelector('[data-show]').addEventListener('click', () => writeCheck('', true));
      body.querySelector('[data-next]').addEventListener('click', writeNext);
      body.querySelector('[data-override]').addEventListener('click', writeOverride);
      bindSpeak(body);
    }

    function writeCheck(value, gaveUp) {
      if (S.checked) return;
      if (!gaveUp && !value.trim()) { toast(t('practice.enterAnswer'), 'info'); return; }
      const it = S.items[S.i];
      const res = gaveUp ? { correct: false } : SQ.words.check(value, it.a);
      S.checked = true;
      S.last = res.correct;
      if (res.correct) { S.score++; it.p.box = Math.min(5, (it.p.box || 1) + 1); }
      else { it.p.box = 1; S.wrong.push(it.p); }
      save();
      const input = body.querySelector('[data-answer]');
      input.disabled = true;
      input.classList.add(res.correct ? 'is-correct' : 'is-wrong');
      body.querySelectorAll('[data-check], [data-show]').forEach((b) => { b.disabled = true; });
      const fb = body.querySelector('[data-feedback]');
      fb.hidden = false;
      fb.className = 'feedback ' + (res.correct ? 'ok' : 'bad');
      fb.innerHTML = `<strong>${icon(res.correct ? 'check' : 'x')} ${esc(res.correct ? (res.typo ? t('words.almost') : H().praise()) : t(gaveUp ? 'words.theAnswer' : 'practice.notQuite'))}</strong>
        ${!res.correct || res.typo ? `<p class="answer-line">${esc(t('practice.correctAnswer'))}: <strong>${esc(it.a)}</strong> ${speakBtn(it.a, it.aLang, 'sm')}</p>` : ''}
        ${it.p.example ? `<p class="small fc-example-inline">${esc(it.p.example)}</p>` : ''}`;
      bindSpeak(fb);
      body.querySelector('[data-after]').hidden = false;
      body.querySelector('[data-override]').hidden = res.correct || gaveUp;
      body.querySelector('[data-next]').focus({ preventScroll: true });
    }

    function writeOverride() {
      const it = S.items[S.i];
      S.score++;
      S.wrong = S.wrong.filter((p) => p !== it.p);
      it.p.box = Math.min(5, (it.p.box || 1) + 1);
      save();
      const fb = body.querySelector('[data-feedback]');
      fb.className = 'feedback ok';
      fb.querySelector('strong').innerHTML = `${icon('check')} ${esc(t('words.counted'))}`;
      body.querySelector('[data-override]').hidden = true;
    }

    function writeNext() {
      S.i++;
      if (S.i < S.items.length) return writeItem();
      roundResult('write', write);
    }

    // =================================================================
    // Activity 3: multiple choice
    // =================================================================
    function choice(list) {
      const deck = (list || roundDeck()).map((p) => ask(p, dir()));
      S = { kind: 'choice', items: deck, i: 0, score: 0, wrong: [], answered: false };
      choiceItem();
    }

    function choiceItem() {
      const it = S.items[S.i];
      S.answered = false;
      if (!it.options) {
        const forward = it.a === it.p.translation;
        const others = SQ.ui.shuffle(pairs().filter((p) => p !== it.p).map((p) => (forward ? p.translation : p.term)))
          .filter((x, i, a) => x.toLowerCase() !== it.a.toLowerCase() && a.indexOf(x) === i).slice(0, 3);
        it.options = SQ.ui.shuffle([it.a, ...others]);
      }
      body.innerHTML = `<section class="card runner">
        ${SQ.ui.progressBar(S.i, S.items.length)}
        <div class="runner-meta"><span>${esc(t('words.wordOf', { n: S.i + 1, total: S.items.length }))}</span><span>${icon('trophy')} ${S.score}</span>${quitBtn()}</div>
        <div class="word-prompt"><span class="lang-tag">${esc(it.qLang || '')}</span><span class="word-big">${esc(it.q)}</span>${speakBtn(it.q, it.qLang)}</div>
        <div class="options">${it.options.map((o, i) => `<button class="option" data-i="${i}"><span class="opt-letter">${'ABCD'[i]}</span><span>${esc(o)}</span></button>`).join('')}</div>
        <div class="feedback" data-feedback hidden></div>
        <div class="row end"><button class="btn primary" data-next hidden>${esc(t(S.i + 1 < S.items.length ? 'common.next' : 'quiz.seeResult'))} ${icon('arrowRight')}</button></div>
      </section>`;
      body.querySelectorAll('.option').forEach((b) => b.addEventListener('click', () => choiceAnswer(+b.dataset.i)));
      body.querySelector('[data-next]').addEventListener('click', choiceNext);
      bindSpeak(body);
    }

    function choiceAnswer(i) {
      if (S.answered) return;
      S.answered = true;
      const it = S.items[S.i];
      const correctIdx = it.options.indexOf(it.a);
      const ok = i === correctIdx;
      if (ok) { S.score++; it.p.box = Math.min(5, (it.p.box || 1) + 1); }
      else { it.p.box = 1; S.wrong.push(it.p); }
      save();
      body.querySelectorAll('.option').forEach((b, j) => {
        b.disabled = true;
        if (j === correctIdx) b.classList.add('correct');
        else if (j === i) b.classList.add('wrong');
      });
      const fb = body.querySelector('[data-feedback]');
      fb.hidden = false;
      fb.className = 'feedback ' + (ok ? 'ok' : 'bad');
      fb.innerHTML = `<strong>${icon(ok ? 'check' : 'x')} ${esc(ok ? H().praise() : t('quiz.incorrect'))}</strong>${it.p.example ? `<p class="small">${esc(it.p.example)}</p>` : ''}`;
      const n = body.querySelector('[data-next]');
      n.hidden = false;
      n.focus({ preventScroll: true });
      if (ok) SQ.words.speak(it.a, it.aLang);
    }

    function choiceNext() {
      S.i++;
      if (S.i < S.items.length) return choiceItem();
      roundResult('choice', choice);
    }

    // =================================================================
    // Activity 4: match the pairs (memory-style game)
    // =================================================================
    function match() {
      const round = roundDeck(6);
      const d = dir() === 'ba' ? 'ba' : 'ab';
      const left = round.map((p) => ({ id: p.id, text: d === 'ab' ? p.term : p.translation, lang: d === 'ab' ? W().from : W().to }));
      const right = SQ.ui.shuffle(round.map((p) => ({ id: p.id, text: d === 'ab' ? p.translation : p.term })));
      S = { kind: 'match', left, right, sel: null, done: new Set(), mistakes: 0, start: null, total: round.length };
      body.innerHTML = `<section class="card runner match">
        <div class="runner-meta"><span data-matched>${esc(t('words.matched', { n: 0, total: S.total }))}</span><span>${icon('clock')} <span data-time>0:00</span></span><span>${icon('x')} <span data-miss>0</span></span>${quitBtn()}</div>
        <p class="muted small center">${esc(t('words.matchHelp'))}</p>
        <div class="match-grid">
          <div class="match-col">${left.map((x) => `<button class="tile" data-side="l" data-id="${esc(x.id)}">${esc(x.text)}</button>`).join('')}</div>
          <div class="match-col">${right.map((x) => `<button class="tile" data-side="r" data-id="${esc(x.id)}">${esc(x.text)}</button>`).join('')}</div>
        </div>
      </section>`;
      body.querySelectorAll('.tile').forEach((b) => b.addEventListener('click', () => tile(b)));
      stopTimer();
    }

    /** The clock starts on the first tap, not when the board appears. */
    function startClock() {
      if (S.start) return;
      S.start = Date.now();
      timer = setInterval(() => {
        const el = body.querySelector('[data-time]');
        if (el && S && S.start) el.textContent = fmtTime(Date.now() - S.start);
      }, 250);
    }

    const fmtTime = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

    function tile(b) {
      if (!S || b.disabled) return;
      startClock();
      if (!S.sel) { S.sel = b; b.classList.add('selected'); return; }
      if (S.sel === b) { b.classList.remove('selected'); S.sel = null; return; }
      if (S.sel.dataset.side === b.dataset.side) { S.sel.classList.remove('selected'); S.sel = b; b.classList.add('selected'); return; }
      const a = S.sel;
      S.sel = null;
      a.classList.remove('selected');
      if (a.dataset.id === b.dataset.id) {
        [a, b].forEach((x) => { x.classList.add('matched'); x.disabled = true; });
        S.done.add(a.dataset.id);
        const p = pairs().find((x) => x.id === a.dataset.id);
        if (p && SQ.words.canSpeak()) SQ.words.speak(p.term, W().from);
        body.querySelector('[data-matched]').textContent = t('words.matched', { n: S.done.size, total: S.total });
        if (S.done.size === S.total) setTimeout(matchDone, 450);
      } else {
        S.mistakes++;
        body.querySelector('[data-miss]').textContent = S.mistakes;
        [a, b].forEach((x) => { x.classList.add('nope'); setTimeout(() => x.classList.remove('nope'), 450); });
      }
    }

    function matchDone() {
      if (!S || !alive) return;
      stopTimer();
      const time = fmtTime(Date.now() - S.start);
      finishRound('match', S.total, S.total + S.mistakes);
      if (S.mistakes === 0) SQ.ui.confetti();
      body.innerHTML = `<section class="card result">
          <div class="result-emoji">${S.mistakes === 0 ? '🏆' : '🧩'}</div>
          <h2>${esc(t(S.mistakes === 0 ? 'words.matchPerfect' : 'words.matchDone'))}</h2>
          <p class="muted">${esc(t('words.matchStats', { time, n: S.mistakes }))}</p>
        </section>${doneButtons()}`;
      S = null;
      bindDone(match);
    }

    // =================================================================
    // Shared result screens
    // =================================================================
    function doneButtons(withWrong) {
      return `<div class="row center wrap">
        ${withWrong ? `<button class="btn primary" data-wrong>${icon('target')} ${esc(t('words.practiseWrong', { n: withWrong }))}</button>` : ''}
        <button class="btn ${withWrong ? 'ghost' : 'primary'}" data-again>${icon('refresh')} ${esc(t('words.newRound'))}</button>
        <button class="btn ghost" data-back-words>${icon('arrowLeft')} ${esc(t('words.backToWords'))}</button>
      </div>`;
    }

    function bindDone(again, wrongList, wrongFn) {
      body.querySelector('[data-again]').addEventListener('click', () => again());
      body.querySelector('[data-back-words]').addEventListener('click', intro);
      const w = body.querySelector('[data-wrong]');
      if (w) w.addEventListener('click', () => wrongFn(wrongList));
    }

    function roundResult(kind, fn) {
      const { score, items, wrong } = S;
      finishRound(kind, score, items.length);
      const uniqueWrong = [...new Set(wrong)];
      body.innerHTML = H().resultCard(score, items.length) +
        (uniqueWrong.length ? `<section class="card"><h2 class="h3">${esc(t('words.toPractise'))}</h2>
          <ul class="wrong-words">${uniqueWrong.map((p) => `<li><strong>${esc(p.term)}</strong><span class="muted">→</span><span>${esc(p.translation)}</span>${speakBtn(p.term, W().from, 'sm')}</li>`).join('')}</ul></section>` : '') +
        doneButtons(uniqueWrong.length);
      S = null;
      bindSpeak(body);
      bindDone(() => fn(), uniqueWrong, fn);
    }

    // ---------- Keyboard ----------
    const off = H().useKeys((e) => {
      if (!S) return;
      if (S.kind === 'flash') {
        if (H().isTyping(e)) return;
        if (e.key === ' ' || (e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON')) { e.preventDefault(); flipCard(); }
        else if (S.flipped && (e.key === 'ArrowRight' || e.key === '2')) { e.preventDefault(); gradeCard(true); }
        else if (S.flipped && (e.key === 'ArrowLeft' || e.key === '1')) { e.preventDefault(); gradeCard(false); }
      } else if (S.kind === 'choice' && !H().isTyping(e)) {
        const idx = '1234'.indexOf(e.key);
        if (!S.answered && idx >= 0 && idx < S.items[S.i].options.length) { e.preventDefault(); choiceAnswer(idx); }
      } else if (S.kind === 'write' && S.checked && e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') {
        e.preventDefault(); writeNext();
      }
    });

    intro();
    return () => { alive = false; stopTimer(); off(); if (SQ.words.canSpeak()) window.speechSynthesis.cancel(); };
  };
})(window.SQ);
