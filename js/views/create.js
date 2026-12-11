/* SmartQuestions – create a study set from book photos + description */
window.SQ = window.SQ || {};
(function (SQ) {
  'use strict';
  const { esc, icon, toast } = SQ.ui;
  const t = (...a) => SQ.t(...a);
  SQ.views = SQ.views || {};

  const MAX_IMAGES = 10;
  const TYPES = ['auto', 'info', 'exercises', 'words'];

  SQ.views.create = function (main, focus) {
    const images = []; // { id, dataUrl, thumb, base64, mime, type }
    let processing = 0;
    let alive = true;

    main.innerHTML = `
      <a class="back" href="#/">${icon('arrowLeft')} ${esc(t('nav.home'))}</a>
      <h1>${esc(t('create.title'))}</h1>
      <p class="muted lead">${esc(t('create.subtitle'))}</p>

      <section class="card">
        <div class="card-head"><span class="step-num">1</span><div>
          <h2 class="h3">${esc(t('create.photosTitle'))}</h2>
          <p class="muted small">${esc(t('create.photosHelp'))}</p></div></div>
        <div class="row wrap">
          <label class="btn primary">${icon('camera')} ${esc(t('create.takePhoto'))}
            <input type="file" accept="image/*" capture="environment" class="visually-hidden" data-files></label>
          <label class="btn secondary">${icon('upload')} ${esc(t('create.upload'))}
            <input type="file" accept="image/*" multiple class="visually-hidden" data-files></label>
        </div>
        <div class="dropzone" data-drop tabindex="-1">${icon('image')} <span>${esc(t('create.drop'))}</span></div>
        <div class="thumbs" data-thumbs></div>
        <div class="type-legend small muted">
          <span><b>${esc(t('create.type.info'))}</b> – ${esc(t('create.typeInfoHelp'))}</span>
          <span><b>${esc(t('create.type.exercises'))}</b> – ${esc(t('create.typeExHelp'))}</span>
          <span><b>${esc(t('create.type.words'))}</b> – ${esc(t('create.typeWordsHelp'))}</span>
          <span><b>${esc(t('create.type.auto'))}</b> – ${esc(t('create.typeAutoHelp'))}</span>
        </div>
      </section>

      <section class="card">
        <div class="card-head"><span class="step-num">2</span><div>
          <h2 class="h3">${esc(t('create.describeTitle'))}</h2>
          <p class="muted small">${esc(t('create.describeHelp'))}</p></div></div>
        <div class="grid-3">
          <label class="field"><span>${esc(t('create.titleLabel'))} <em>${esc(t('common.optional'))}</em></span>
            <input id="f-title" maxlength="80" placeholder="${esc(t('create.titlePh'))}"></label>
          <label class="field"><span>${esc(t('create.subject'))}</span>
            <input id="f-subject" list="subjects" maxlength="60" placeholder="${esc(t('create.subjectPh'))}"></label>
          <label class="field"><span>${esc(t('create.level'))}</span>
            <input id="f-level" maxlength="40" placeholder="${esc(t('create.levelPh'))}"></label>
        </div>
        <datalist id="subjects">${t('create.subjects').split('|').map((s) => `<option value="${esc(s)}">`).join('')}</datalist>
        <label class="field"><span>${esc(t('create.whatInBook'))}</span>
          <textarea id="f-desc" rows="3" maxlength="2000" placeholder="${esc(t('create.whatInBookPh'))}"></textarea></label>
        <label class="field"><span>${esc(t('create.goal'))}</span>
          <textarea id="f-goal" rows="3" maxlength="2000" placeholder="${esc(t('create.goalPh'))}"></textarea></label>
      </section>

      <details class="card words-box" data-words-box>
        <summary>${icon('translate')} ${esc(t('create.wordsTitle'))} <em>${esc(t('common.optional'))}</em></summary>
        <p class="muted small">${esc(t('create.wordsHelp'))}</p>
        <div class="grid-2">
          <label class="field"><span>${esc(t('words.fromLang'))}</span><input id="f-from" maxlength="30" list="langs" placeholder="${esc(t('words.fromPh'))}"></label>
          <label class="field"><span>${esc(t('words.toLang'))}</span><input id="f-to" maxlength="30" list="langs" placeholder="${esc(t('words.toPh'))}"></label>
        </div>
        <datalist id="langs">${t('words.langList').split('|').map((l) => `<option value="${esc(l)}">`).join('')}</datalist>
        <textarea id="f-words" rows="7" spellcheck="false" placeholder="${esc(t('words.listPh'))}"></textarea>
        <p class="small" data-words-count></p>
      </details>

      <div class="sticky-actions">
        <button class="btn primary lg block" data-analyze>${icon('sparkle')} ${esc(t('create.analyze'))}</button>
      </div>
    `;

    if (focus === 'words') {
      const box = main.querySelector('[data-words-box]');
      box.open = true;
      setTimeout(() => { const ta = main.querySelector('#f-words'); if (!alive || !ta) return; box.scrollIntoView({ block: 'start', behavior: 'smooth' }); ta.focus({ preventScroll: true }); }, 50);
    }

    const thumbsEl = main.querySelector('[data-thumbs]');

    function renderThumbs() {
      thumbsEl.innerHTML = images.map((im, i) => `
        <figure class="thumb">
          <button type="button" class="thumb-img" data-view="${im.id}" aria-label="${esc(t('create.page', { n: i + 1 }))}"><img src="${im.thumb}" alt=""></button>
          <button type="button" class="thumb-x" data-remove="${im.id}" aria-label="${esc(t('common.remove'))}">${icon('x')}</button>
          <figcaption>
            <span>${esc(t('create.page', { n: i + 1 }))}</span>
            <select data-type="${im.id}" aria-label="${esc(t('create.pageType'))}">
              ${TYPES.map((v) => `<option value="${v}" ${im.type === v ? 'selected' : ''}>${esc(t('create.type.' + v))}</option>`).join('')}
            </select>
          </figcaption>
        </figure>`).join('') +
        Array.from({ length: processing }, () => '<figure class="thumb loading"><span class="spinner"></span></figure>').join('');

      thumbsEl.querySelectorAll('[data-remove]').forEach((b) => b.addEventListener('click', () => {
        const i = images.findIndex((x) => x.id === b.dataset.remove);
        if (i >= 0) images.splice(i, 1);
        renderThumbs();
      }));
      thumbsEl.querySelectorAll('[data-type]').forEach((s) => s.addEventListener('change', () => {
        const im = images.find((x) => x.id === s.dataset.type);
        if (im) im.type = s.value;
      }));
      thumbsEl.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
        const im = images.find((x) => x.id === b.dataset.view);
        if (im) SQ.ui.lightbox(im.dataUrl);
      }));
    }

    async function addFiles(fileList) {
      const files = [...fileList].filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
      const room = MAX_IMAGES - images.length - processing;
      if (files.length > room) toast(t('create.maxImages', { n: MAX_IMAGES }), 'error');
      for (const file of files.slice(0, Math.max(0, room))) {
        processing++;
        renderThumbs();
        try {
          const img = await SQ.ui.processImage(file);
          images.push({ id: SQ.ui.uid(), type: 'auto', ...img });
        } catch {
          toast(t('create.imageError', { name: file.name }), 'error');
        } finally {
          processing--;
          if (alive) renderThumbs();
        }
      }
    }

    main.querySelectorAll('[data-files]').forEach((input) => input.addEventListener('change', () => {
      addFiles(input.files);
      input.value = '';
    }));

    const drop = main.querySelector('[data-drop]');
    drop.addEventListener('click', () => main.querySelectorAll('[data-files]')[1].click());
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', (e) => addFiles(e.dataTransfer.files));

    const onPaste = (e) => {
      const files = [...(e.clipboardData?.items || [])].filter((i) => i.kind === 'file').map((i) => i.getAsFile()).filter(Boolean);
      if (files.length) addFiles(files);
    };
    document.addEventListener('paste', onPaste);

    const wordsEl = main.querySelector('#f-words');
    wordsEl.addEventListener('input', () => {
      const n = SQ.words.parse(wordsEl.value).length;
      main.querySelector('[data-words-count]').textContent = wordsEl.value.trim() ? t('words.found', { n }) : '';
    });

    main.querySelector('[data-analyze]').addEventListener('click', async () => {
      const val = (id) => main.querySelector(id).value.trim();
      const typedWords = SQ.words.parse(wordsEl.value).map((p) => ({ id: SQ.ui.uid(), ...p, example: '', box: 1 }));
      const input = {
        title: val('#f-title'), subject: val('#f-subject'), level: val('#f-level'),
        description: val('#f-desc'), goal: val('#f-goal'),
        images: images.map(({ base64, mime, type }) => ({ base64, mime, type })),
      };
      if (processing) { toast(t('create.stillProcessing'), 'info'); return; }
      const makeSet = (analysis) => {
        const now = Date.now();
        const vocab = (analysis.vocabulary || []).map((v) => ({ id: SQ.ui.uid(), term: v.term, translation: v.translation, example: '', box: 1 }));
        const allWords = [...vocab, ...typedWords.filter((w) => !vocab.some((v) => v.term.toLowerCase() === w.term.toLowerCase()))];
        return SQ.store.normalize({
          id: SQ.ui.uid(), createdAt: now, updatedAt: now,
          title: input.title || analysis.title || (allWords.length ? t('words.defaultTitle') : t('create.untitled')),
          subject: input.subject || analysis.subject || '',
          level: input.level, description: input.description, goal: input.goal,
          emoji: analysis.emoji || (allWords.length ? '🔤' : '📘'),
          analysis,
          words: allWords.length ? { from: val('#f-from') || analysis.vocabFrom || '', to: val('#f-to') || analysis.vocabTo || '', dir: 'ab', pairs: allWords } : null,
          thumbs: images.map((im) => im.thumb),
          pageTypes: images.map((im) => im.type),
          imageCount: images.length,
          quiz: null, flashcards: null, practice: null, summary: null, chat: [],
        });
      };

      // Only a typed word list: no AI needed, go straight to the vocabulary practice.
      if (typedWords.length && !input.images.length && !input.description && !input.goal) {
        const set = makeSet({ title: '', subject: input.subject, summary: '', topics: [], keyFacts: [], content: '', exercises: [], vocabulary: [] });
        if (!SQ.store.saveSet(set)) return;
        toast(t('words.saved', { n: typedWords.length }), 'success');
        location.hash = `#/set/${set.id}/words`;
        return;
      }

      if (!input.images.length && !input.description && !input.goal && !input.title) {
        toast(t('create.needSomething'), 'error');
        return;
      }

      const b = SQ.ui.busy([t('busy.reading'), t('busy.finding'), t('busy.organising'), t('busy.almost')]);
      let analysis;
      try {
        analysis = await SQ.ai.analyze(input, b.signal);
      } catch (e) {
        if (e.name !== 'AbortError') toast(SQ.ai.errorMessage(e), 'error', 7000);
        return;
      } finally {
        b.close();
      }
      if (SQ.ai.isDemo()) toast(t('demo.usedExample'), 'info', 5000);

      const set = makeSet(analysis);
      if (!SQ.store.saveSet(set)) return;
      if (images.length) {
        SQ.store.images.put(set.id, images.map(({ base64, mime, type, dataUrl }) => ({ base64, mime, type, dataUrl })))
          .catch(() => toast(t('errors.imagesNotSaved'), 'info'));
      }
      toast(set.words && analysis.vocabulary && analysis.vocabulary.length ? t('create.readyWords', { n: analysis.vocabulary.length }) : t('create.ready'), 'success');
      location.hash = `#/set/${set.id}`;
    });

    return () => { alive = false; document.removeEventListener('paste', onPaste); };
  };
})(window.SQ);
