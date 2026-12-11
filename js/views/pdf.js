/* SmartQuestions – PDF maker: build printable worksheets, tests, word tests and cut-out flashcards */
window.SQ = window.SQ || {};
(function (SQ) {
  'use strict';
  const { esc, icon, toast } = SQ.ui;
  const t = (...a) => SQ.t(...a);
  const KEY = 'sq.pdf.v1';

  const SECTIONS = ['summary', 'facts', 'glossary', 'quiz', 'practice', 'words', 'book', 'cards', 'notes', 'text'];
  const TEMPLATES = {
    study: { icon: 'doc', sections: ['summary', 'facts', 'glossary', 'notes'], answers: 'none', points: false, nameLine: false },
    exam: { icon: 'exam', sections: ['quiz', 'practice', 'words', 'book'], answers: 'end', points: true, nameLine: true },
    words: { icon: 'translate', sections: ['words'], answers: 'end', points: false, nameLine: true },
    cards: { icon: 'cards', sections: ['cards'], answers: 'none', points: false, nameLine: false },
    all: { icon: 'list', sections: SECTIONS.slice(), answers: 'end', points: false, nameLine: true },
  };
  /** Which AI generator (or mode) fills a section that is still empty. */
  const MAKERS = { summary: 'summary', glossary: 'summary', quiz: 'quiz', practice: 'practice', cards: 'flashcards' };

  const DEFAULT_CFG = {
    template: 'study', order: SECTIONS.slice(), on: TEMPLATES.study.sections.slice(),
    nameLine: false, logo: true, points: false, answers: 'none', limit: 0,
    lines: 3, lineStyle: 'lines', shuffle: false, seed: 1, wordDir: 'ab',
    color: 'color', font: 'rounded', size: 'md', paper: 'A4', margin: 'normal', mirror: true,
  };

  function loadCfg() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* ignore */ }
    const cfg = Object.assign({}, DEFAULT_CFG, saved);
    // Keep the section order valid if sections were added in a newer version.
    cfg.order = [...(Array.isArray(cfg.order) ? cfg.order : []).filter((k) => SECTIONS.includes(k)), ...SECTIONS.filter((k) => !(cfg.order || []).includes(k))];
    cfg.on = (Array.isArray(cfg.on) ? cfg.on : []).filter((k) => SECTIONS.includes(k));
    return cfg;
  }
  function saveCfg(cfg) {
    const { title, subtitle, ...rest } = cfg;
    try { localStorage.setItem(KEY, JSON.stringify(rest)); } catch { /* ignore */ }
  }

  // ---------- Content helpers ----------
  function seeded(seed) {
    let s = seed >>> 0 || 1;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function shuffleSeeded(arr, seed) {
    const a = arr.slice(), rnd = seeded(seed);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function cardsOf(set) {
    if (set.flashcards && set.flashcards.cards.length) return set.flashcards.cards.map((c) => ({ front: c.front, back: c.back }));
    if (set.words && set.words.pairs.length) return set.words.pairs.map((p) => ({ front: p.term, back: p.translation }));
    return [];
  }

  /** Number of items a section has, or 0 when it is empty. */
  function count(set, key) {
    const a = set.analysis || {};
    switch (key) {
      case 'summary': return set.summary ? (set.summary.sections.length || 1) : (a.summary ? 1 : 0);
      case 'facts': return (a.keyFacts || []).length;
      case 'glossary': return set.summary ? set.summary.glossary.length : 0;
      case 'quiz': return set.quiz ? set.quiz.questions.length : 0;
      case 'practice': return set.practice ? set.practice.exercises.length : 0;
      case 'words': return set.words ? set.words.pairs.length : 0;
      case 'book': return (a.exercises || []).length;
      case 'cards': return cardsOf(set).length;
      case 'notes': return set.notes.trim() ? 1 : 0;
      case 'text': return a.content ? 1 : 0;
      default: return 0;
    }
  }

  // ---------- Document builder ----------
  const PAPER = { A4: [210, 297], Letter: [215.9, 279.4] };
  const MARGIN = { narrow: 10, normal: 16, wide: 24 };
  const SIZE = { sm: 10, md: 11.5, lg: 13.5 };
  const FONTS = {
    rounded: '"Nunito", ui-rounded, "SF Pro Rounded", "Segoe UI", Arial, sans-serif',
    serif: 'Georgia, "Times New Roman", Times, serif',
    simple: 'Arial, Helvetica, "Segoe UI", sans-serif',
  };

  function buildDoc(set, cfg, { autoPrint = false } = {}) {
    const lang = SQ.store.settings.lang;
    const tt = (k, v) => SQ.t(k, v);
    const txt = (s) => esc(s).replace(/\r?\n/g, '<br>');
    const accent = cfg.color === 'bw' ? '#222222' : SQ.ui.setColor(set);
    const [pw, ph] = PAPER[cfg.paper] || PAPER.A4;
    const m = MARGIN[cfg.margin] || MARGIN.normal;
    const a = set.analysis || {};
    const limit = (arr) => (cfg.limit ? arr.slice(0, cfg.limit) : arr);
    const order = (arr, salt) => (cfg.shuffle ? shuffleSeeded(arr, cfg.seed + salt) : arr);
    const pts = (n = 1) => (cfg.points ? `<span class="pts">___/${n}${tt('pdf.p')}</span>` : '');
    const lines = (n) => {
      if (!n) return '';
      if (cfg.lineStyle === 'grid') return `<div class="grid" style="height:${n * 9}mm"></div>`;
      if (cfg.lineStyle === 'box') return `<div class="box" style="height:${n * 9}mm"></div>`;
      return `<div class="lines" style="height:${n * 9}mm"></div>`;
    };
    const inlineAns = (html) => (cfg.answers === 'inline' ? `<div class="ans"><b>${esc(tt('pdf.answer'))}:</b> ${html}</div>` : '');
    const letter = (i) => 'ABCDEFGH'[i];

    const key = []; // answer key parts: { title, html }
    const blocks = [];
    let num = 0;
    const heading = (k, help) => `<h2><span class="num">${++num}</span>${esc(tt('pdf.sec.' + k))}</h2>${help ? `<p class="help">${esc(help)}</p>` : ''}`;
    const on = cfg.order.filter((k) => cfg.on.includes(k) && count(set, k));

    for (const k of on) {
      if (k === 'summary') {
        const s = set.summary;
        let html = heading(k);
        if (s) {
          if (s.overview) html += `<p class="lead">${txt(s.overview)}</p>`;
          html += s.sections.map((x) => `<div class="keep"><h3>${esc(x.heading)}</h3><ul>${x.points.map((p) => `<li>${txt(p)}</li>`).join('')}</ul></div>`).join('');
          if (s.tips.length) html += `<div class="tips keep"><h3>${esc(tt('pdf.tips'))}</h3><ul>${s.tips.map((p) => `<li>${txt(p)}</li>`).join('')}</ul></div>`;
        } else {
          html += `<p class="lead">${txt(a.summary)}</p>`;
        }
        blocks.push(`<section>${html}</section>`);
      } else if (k === 'facts') {
        blocks.push(`<section>${heading(k)}<ul class="facts">${a.keyFacts.map((f) => `<li>${txt(f)}</li>`).join('')}</ul></section>`);
      } else if (k === 'glossary') {
        blocks.push(`<section>${heading(k)}<dl class="gloss">${set.summary.glossary.map((g) => `<div class="keep"><dt>${esc(g.term)}</dt><dd>${txt(g.definition)}</dd></div>`).join('')}</dl></section>`);
      } else if (k === 'quiz') {
        const qs = limit(order(set.quiz.questions, 1));
        blocks.push(`<section>${heading(k, tt('pdf.help.quiz'))}<ol class="qs">${qs.map((q) => `
          <li class="keep"><div class="qt">${txt(q.question)}${pts()}</div>
            <ol class="mc">${q.options.map((o, i) => `<li><span class="bubble">${letter(i)}</span>${txt(o)}</li>`).join('')}</ol>
            ${inlineAns(`${letter(q.correctIndex)} – ${txt(q.options[q.correctIndex])}`)}</li>`).join('')}</ol></section>`);
        key.push({ title: tt('pdf.sec.quiz'), html: `<ol class="key-list cols">${qs.map((q) => `<li><b>${letter(q.correctIndex)}</b> ${txt(q.options[q.correctIndex])}</li>`).join('')}</ol>` });
      } else if (k === 'practice') {
        const list = limit(order(set.practice.exercises, 2));
        const body = (ex) => {
          switch (ex.type) {
            case 'multiple_choice': return `<ol class="mc">${ex.options.map((o, i) => `<li><span class="bubble">${letter(i)}</span>${txt(o)}</li>`).join('')}</ol>`;
            case 'true_false': return `<div class="tf"><span><i class="sq"></i>${esc(tt('practice.true'))}</span><span><i class="sq"></i>${esc(tt('practice.false'))}</span></div>`;
            case 'fill_blank': return '';
            case 'numeric': case 'short_answer': return `<div class="answer-line">${esc(tt('pdf.answer'))}: <span class="ul"></span>${ex.unit ? ` ${esc(ex.unit)}` : ''}</div>${cfg.lines > 1 && ex.type === 'numeric' ? lines(cfg.lines) : ''}`;
            default: return lines(Math.max(cfg.lines, 2));
          }
        };
        const prompt = (ex) => (ex.type === 'fill_blank' ? esc(ex.prompt).replace(/_{2,}/g, '<span class="ul blank"></span>').replace(/\r?\n/g, '<br>') : txt(ex.prompt));
        const answer = (ex) => ex.type === 'multiple_choice' ? `${letter(ex.correctIndex)} – ${txt(ex.options[ex.correctIndex])}`
          : ex.type === 'true_false' ? esc(tt(SQ.grading.isTrue(ex.answer) ? 'practice.true' : 'practice.false'))
            : txt(ex.answer + (ex.unit ? ' ' + ex.unit : ''));
        blocks.push(`<section>${heading(k, tt('pdf.help.practice'))}<ol class="qs">${list.map((ex) => `
          <li class="keep"><div class="qt">${prompt(ex)}${pts(ex.type === 'open' ? 2 : 1)}</div>${body(ex)}${inlineAns(answer(ex))}</li>`).join('')}</ol></section>`);
        key.push({ title: tt('pdf.sec.practice'), html: `<ol class="key-list">${list.map((ex) => `<li><b>${answer(ex)}</b>${ex.solution && ex.solution !== ex.answer ? `<div class="sol">${txt(ex.solution)}</div>` : ''}</li>`).join('')}</ol>` });
      } else if (k === 'words') {
        const w = set.words;
        const pairs = limit(order(w.pairs, 3)).map((p, i) => {
          const rev = cfg.wordDir === 'ba' || (cfg.wordDir === 'mixed' && seeded(cfg.seed + i * 7)() < 0.5);
          return rev ? { q: p.translation, a: p.term, lang: w.from } : { q: p.term, a: p.translation, lang: w.to };
        });
        const dirHelp = cfg.wordDir === 'mixed' ? tt('pdf.help.wordsMixed') : tt('pdf.help.words', { lang: cfg.wordDir === 'ba' ? (w.from || '') : (w.to || '') });
        blocks.push(`<section>${heading(k, dirHelp)}<ol class="wordtest ${pairs.length > 10 ? 'two' : ''}">${pairs.map((p) => `
          <li><span class="term">${esc(p.q)}</span><span class="ul"></span>${cfg.answers === 'inline' ? `<span class="ans-inline">${esc(p.a)}</span>` : ''}</li>`).join('')}</ol></section>`);
        key.push({ title: tt('pdf.sec.words'), html: `<ol class="key-list cols">${pairs.map((p) => `<li>${esc(p.q)} → <b>${esc(p.a)}</b></li>`).join('')}</ol>` });
      } else if (k === 'book') {
        const list = limit(a.exercises);
        blocks.push(`<section>${heading(k, tt('pdf.help.book'))}<ol class="qs">${list.map((e) => `
          <li class="keep"><div class="qt">${e.label ? `<span class="tag">${esc(e.label)}</span> ` : ''}${txt(e.instruction)}${pts()}</div>${lines(cfg.lines)}${e.answer ? inlineAns(txt(e.answer)) : ''}</li>`).join('')}</ol></section>`);
        if (list.some((e) => e.answer)) key.push({ title: tt('pdf.sec.book'), html: `<ol class="key-list">${list.map((e) => `<li>${e.answer ? txt(e.answer) : '–'}</li>`).join('')}</ol>` });
      } else if (k === 'notes') {
        blocks.push(`<section>${heading(k)}<div class="notes">${txt(set.notes)}</div></section>`);
      } else if (k === 'text') {
        blocks.push(`<section>${heading(k)}<div class="prose">${SQ.ui.md(a.content)}</div></section>`);
      }
    }

    // Header on the first sheet
    const today = new Date().toLocaleDateString(lang === 'sv' ? 'sv-SE' : 'en-GB');
    const header = `<header class="doc-head">
        ${cfg.logo ? '<img src="assets/logo.svg" alt="" class="logo">' : ''}
        <div class="titles"><h1>${esc(cfg.title || set.title)}</h1>
          <p>${esc(cfg.subtitle || [set.subject, set.level].filter(Boolean).join(' · ') || today)}</p></div>
        ${cfg.nameLine ? `<div class="who"><div>${esc(tt('pdf.name'))}: <span class="ul"></span></div><div>${esc(tt('pdf.date'))}: <span class="ul short"></span></div>
          ${cfg.points ? `<div>${esc(tt('pdf.total'))}: <span class="ul short"></span></div>` : ''}</div>` : ''}
      </header>`;

    const sheets = [];
    const nonCard = blocks.length || !on.includes('cards');
    if (nonCard) sheets.push(`<div class="sheet">${header}${blocks.join('') || `<p class="help">${esc(tt('pdf.nothing'))}</p>`}</div>`);

    // Cut-out flashcards: 2 × 4 per page, fronts then (mirrored) backs for double-sided printing
    if (on.includes('cards')) {
      const cards = limit(order(cardsOf(set), 4));
      const cardH = (ph - 2 * m - 6) / 4;
      for (let i = 0; i < cards.length; i += 8) {
        const page = cards.slice(i, i + 8);
        while (page.length % 2) page.push(null);
        const cell = (c, side) => `<div class="fc ${side}" style="height:${cardH}mm">${c ? `<span class="fc-text">${txt(side === 'front' ? c.front : c.back)}</span><span class="fc-meta">${esc(set.title)} · ${esc(tt(side === 'front' ? 'pdf.front' : 'pdf.back'))}</span>` : ''}</div>`;
        const fronts = page.map((c) => cell(c, 'front')).join('');
        const backs = [];
        for (let r = 0; r < page.length; r += 2) {
          const row = [page[r], page[r + 1]];
          (cfg.mirror ? row.reverse() : row).forEach((c) => backs.push(cell(c, 'back')));
        }
        sheets.push(`<div class="sheet cards">${!nonCard && i === 0 ? header : ''}<div class="fc-grid">${fronts}</div></div>`);
        sheets.push(`<div class="sheet cards"><div class="fc-grid">${backs.join('')}</div></div>`);
      }
    }

    if (cfg.answers === 'end' && key.length) {
      sheets.push(`<div class="sheet key"><h1 class="key-title">${esc(tt('pdf.key'))} – ${esc(cfg.title || set.title)}</h1>
        ${key.map((p) => `<section class="keep"><h2>${esc(p.title)}</h2>${p.html}</section>`).join('')}</div>`);
    }

    const base = location.href.split('#')[0].replace(/[^/]*$/, '');
    const size = SIZE[cfg.size] || SIZE.md;
    const css = `
      @page { size: ${cfg.paper === 'Letter' ? 'letter' : 'A4'}; margin: ${m}mm; @bottom-right { content: counter(page) " / " counter(pages); font: 9pt ${FONTS[cfg.font]}; color: #888; } }
      * { box-sizing: border-box; }
      html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      body { margin: 0; font-family: ${FONTS[cfg.font] || FONTS.rounded}; font-size: ${size}pt; line-height: 1.45; color: #1b1b24; }
      .sheet { background: #fff; }
      h1 { font-size: 1.9em; margin: 0; line-height: 1.15; color: ${accent}; }
      h2 { font-size: 1.25em; margin: 1.2em 0 .35em; display: flex; align-items: center; gap: .5em; break-after: avoid; }
      h2 .num { display: inline-grid; place-items: center; width: 1.6em; height: 1.6em; border-radius: 50%; background: ${accent}; color: #fff; font-size: .8em; }
      h3 { font-size: 1.05em; margin: .8em 0 .2em; color: ${accent}; break-after: avoid; }
      .help { color: #666; font-style: italic; margin: 0 0 .6em; }
      .lead { font-size: 1.05em; }
      ul { padding-left: 1.3em; margin: .3em 0; }
      .keep { break-inside: avoid; }
      .doc-head { display: flex; align-items: center; gap: 4mm; padding-bottom: 4mm; border-bottom: 2.5px solid ${accent}; margin-bottom: 2mm; }
      .doc-head .logo { width: 14mm; height: 14mm; ${cfg.color === 'bw' ? 'filter: grayscale(1);' : ''} }
      .doc-head .titles { flex: 1; } .doc-head p { margin: .2em 0 0; color: #666; }
      .who { display: grid; gap: 3mm; font-size: .9em; min-width: 62mm; }
      .ul { display: inline-block; border-bottom: 1px solid #333; min-width: 40mm; height: 1.1em; vertical-align: bottom; }
      .ul.short { min-width: 28mm; } .ul.blank { min-width: 26mm; }
      .qs { padding-left: 1.6em; margin: 0; } .qs > li { margin: 0 0 4.5mm; padding-left: .2em; }
      .qs > li::marker { font-weight: 800; color: ${accent}; }
      .qt { font-weight: 650; display: flex; gap: 3mm; justify-content: space-between; align-items: baseline; }
      .pts { font-weight: 400; color: #777; font-size: .85em; white-space: nowrap; }
      .tag { display: inline-block; border: 1px solid #aaa; border-radius: 4px; padding: 0 .35em; font-size: .85em; font-weight: 700; }
      .mc { list-style: none; padding: 0; margin: 1.5mm 0 0; display: grid; grid-template-columns: 1fr 1fr; gap: 1.2mm 6mm; }
      .mc li { display: flex; gap: 2mm; align-items: baseline; }
      .bubble { flex: none; display: inline-grid; place-items: center; width: 1.45em; height: 1.45em; border: 1.3px solid #555; border-radius: 50%; font-size: .78em; font-weight: 700; }
      .tf { display: flex; gap: 10mm; margin-top: 1.5mm; } .tf span { display: flex; gap: 2mm; align-items: center; }
      .sq { display: inline-block; width: 1em; height: 1em; border: 1.3px solid #555; border-radius: 2px; }
      .answer-line { margin-top: 2.5mm; }
      .lines { margin-top: 1mm; background: repeating-linear-gradient(to bottom, transparent 0, transparent calc(9mm - 1px), #9a9aa8 calc(9mm - 1px), #9a9aa8 9mm); }
      .grid { margin-top: 2mm; border: 1px solid #c4c4d0; background-image: linear-gradient(#dcdce6 1px, transparent 1px), linear-gradient(90deg, #dcdce6 1px, transparent 1px); background-size: 5mm 5mm; }
      .box { margin-top: 2mm; border: 1.2px solid #9a9aa8; border-radius: 3mm; }
      .ans { margin-top: 1.5mm; padding: 1.2mm 2.5mm; border-left: 3px solid ${accent}; background: ${cfg.color === 'bw' ? '#f1f1f1' : accent + '14'}; font-size: .92em; }
      .wordtest { list-style: none; padding: 0; margin: 0; counter-reset: w; } .wordtest.two { columns: 2; column-gap: 10mm; }
      .wordtest li { break-inside: avoid; display: flex; align-items: baseline; gap: 3mm; padding: 2.4mm 0; }
      .wordtest li::before { counter-increment: w; content: counter(w) "."; color: #888; min-width: 1.6em; text-align: right; font-size: .9em; }
      .wordtest .term { font-weight: 700; min-width: 32mm; } .wordtest .ul { flex: 1; min-width: 20mm; }
      .ans-inline { color: ${accent}; font-weight: 700; font-size: .9em; }
      .facts li { margin-bottom: 1.2mm; }
      .gloss { margin: 0; } .gloss div { display: grid; grid-template-columns: 38mm 1fr; gap: 4mm; padding: 1.6mm 0; border-bottom: 1px dotted #bbb; }
      .gloss dt { font-weight: 800; } .gloss dd { margin: 0; }
      .tips { border: 1.2px dashed ${accent}; border-radius: 3mm; padding: 1mm 4mm; margin-top: 3mm; }
      .notes { white-space: normal; padding: 3mm 4mm; border-radius: 3mm; background: #f6f6f9; }
      .prose h4 { margin: .8em 0 .2em; } .prose p { margin: .3em 0; }
      .key-title { font-size: 1.5em; margin-bottom: 2mm; }
      .key-list { padding-left: 1.8em; margin: 0; } .key-list.cols { columns: 2; column-gap: 10mm; }
      .key-list li { break-inside: avoid; margin-bottom: 1mm; } .sol { color: #555; font-size: .9em; }
      .fc-grid { display: grid; grid-template-columns: 1fr 1fr; }
      .fc { border: 1px dashed #999; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 5mm; position: relative; break-inside: avoid; }
      .fc-text { font-size: 1.25em; font-weight: 700; } .fc.back .fc-text { font-weight: 500; font-size: 1.1em; }
      .fc-meta { position: absolute; bottom: 2mm; left: 0; right: 0; font-size: .65em; color: #999; }
      .fc.front { border-top: 3px solid ${accent}; }
      @media screen {
        html { background: #e7e7ef; }
        body { padding: 10px 0 30px; }
        .sheet { width: ${pw}mm; min-height: ${ph}mm; padding: ${m}mm; margin: 0 auto 14px; box-shadow: 0 2px 12px rgba(20,20,50,.18); border-radius: 2px; }
      }
      @media print {
        .sheet { break-after: page; } .sheet:last-child { break-after: auto; }
      }`;
    const fontLink = cfg.font === 'rounded' ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&display=swap">' : '';
    return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><base href="${esc(base)}">
      <title>${esc(cfg.title || set.title)}</title>${fontLink}<style>${css}</style></head>
      <body>${sheets.join('')}${autoPrint ? '<script>window.addEventListener("load",function(){setTimeout(function(){window.print()},400)})<\/script>' : ''}</body></html>`;
  }

  // ---------- The view ----------
  SQ.modes.pdf = function (main, set) {
    const H = SQ.modes.helpers;
    main.innerHTML = H.shell(set, 'pdf');
    const body = main.querySelector('[data-body]');
    const cfg = loadCfg();
    cfg.title = set.title;
    cfg.subtitle = '';
    const tplParam = SQ.app.query && SQ.app.query.get('tpl');
    if (tplParam && TEMPLATES[tplParam]) applyTemplate(tplParam);
    let timer = null;
    let alive = true;

    function applyTemplate(name) {
      const tp = TEMPLATES[name];
      cfg.template = name;
      cfg.on = tp.sections.slice();
      cfg.answers = tp.answers;
      cfg.points = tp.points;
      cfg.nameLine = tp.nameLine;
    }

    const seg = (name, values, cur) => SQ.ui.segmented(name, values.map((v) => ({ value: String(v), label: t(`pdf.${name}.${v}`) })), String(cur));
    const sw = (k, label) => `<label class="switch"><input type="checkbox" data-sw="${k}" ${cfg[k] ? 'checked' : ''}><span class="track"></span><span>${esc(label)}</span></label>`;

    function sectionRows() {
      return cfg.order.map((k, i) => {
        const n = count(set, k);
        const maker = MAKERS[k];
        return `<li class="sec-row ${n ? '' : 'empty'}" data-sec="${k}">
          <label class="sec-check"><input type="checkbox" data-on="${k}" ${cfg.on.includes(k) && n ? 'checked' : ''} ${n ? '' : 'disabled'}>
            <span>${esc(t('pdf.sec.' + k))}<small>${n ? esc(t('pdf.items', { n })) : esc(t('pdf.empty'))}</small></span></label>
          ${!n && maker ? `<button class="btn ghost sm" data-make="${maker}">${icon('sparkle')} ${esc(t('pdf.make'))}</button>` : ''}
          ${!n && k === 'words' ? `<a class="btn ghost sm" href="#/set/${esc(set.id)}/words">${icon('plus')} ${esc(t('pdf.add'))}</a>` : ''}
          ${!n && k === 'notes' ? `<a class="btn ghost sm" href="#/set/${esc(set.id)}">${icon('pencil')} ${esc(t('pdf.write'))}</a>` : ''}
          <span class="sec-move">
            <button class="icon-btn btn ghost sm" data-up="${k}" ${i === 0 ? 'disabled' : ''} aria-label="${esc(t('pdf.up'))}">${icon('chevUp')}</button>
            <button class="icon-btn btn ghost sm" data-down="${k}" ${i === cfg.order.length - 1 ? 'disabled' : ''} aria-label="${esc(t('pdf.down'))}">${icon('chevDown')}</button>
          </span></li>`;
      }).join('');
    }

    function render() {
      body.innerHTML = `<div class="pdf-layout">
        <div class="pdf-panel">
          <section class="card">
            <h2 class="h3">${icon('sparkle')} ${esc(t('pdf.template'))}</h2>
            <div class="tpl-grid">${Object.keys(TEMPLATES).map((k) => `
              <button class="tpl ${cfg.template === k ? 'selected' : ''}" data-tpl="${k}">${icon(TEMPLATES[k].icon)}<strong>${esc(t('pdf.tpl.' + k))}</strong><small>${esc(t('pdf.tpl.' + k + '.desc'))}</small></button>`).join('')}</div>
          </section>
          <section class="card">
            <h2 class="h3">${icon('list')} ${esc(t('pdf.content'))}</h2>
            <p class="muted small">${esc(t('pdf.contentHelp'))}</p>
            <ul class="sec-list" data-secs>${sectionRows()}</ul>
          </section>
          <section class="card">
            <h2 class="h3">${icon('pencil')} ${esc(t('pdf.header'))}</h2>
            <label class="field"><span>${esc(t('pdf.title'))}</span><input data-text="title" maxlength="120" value="${esc(cfg.title)}"></label>
            <label class="field"><span>${esc(t('pdf.subtitle'))} <em>${esc(t('common.optional'))}</em></span><input data-text="subtitle" maxlength="160" value="${esc(cfg.subtitle)}" placeholder="${esc([set.subject, set.level].filter(Boolean).join(' · ') || t('pdf.subtitlePh'))}"></label>
            <div class="switch-list">${sw('nameLine', t('pdf.nameLine'))}${sw('logo', t('pdf.logo'))}${sw('points', t('pdf.points'))}</div>
          </section>
          <section class="card">
            <h2 class="h3">${icon('check')} ${esc(t('pdf.questions'))}</h2>
            <div class="field"><span>${esc(t('pdf.answersLabel'))}</span>${seg('answers', ['end', 'inline', 'none'], cfg.answers)}</div>
            <div class="grid-2">
              <label class="field"><span>${esc(t('pdf.limit'))}</span><select data-num="limit">${[0, 5, 10, 15, 20, 30].map((n) => `<option value="${n}" ${n === cfg.limit ? 'selected' : ''}>${n ? n : esc(t('pdf.limitAll'))}</option>`).join('')}</select></label>
              <label class="field"><span>${esc(t('pdf.lines'))}</span><select data-num="lines">${[0, 1, 2, 3, 4, 6, 8].map((n) => `<option value="${n}" ${n === cfg.lines ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
            </div>
            <div class="field"><span>${esc(t('pdf.lineStyleLabel'))}</span>${seg('lineStyle', ['lines', 'grid', 'box'], cfg.lineStyle)}</div>
            <div class="field"><span>${esc(t('pdf.wordDirLabel'))}</span>${seg('wordDir', ['ab', 'ba', 'mixed'], cfg.wordDir)}</div>
            <div class="switch-list">${sw('shuffle', t('pdf.shuffle'))}${sw('mirror', t('pdf.mirror'))}</div>
          </section>
          <section class="card">
            <h2 class="h3">${icon('palette')} ${esc(t('pdf.look'))}</h2>
            <div class="field"><span>${esc(t('pdf.colorLabel'))}</span>${seg('color', ['color', 'bw'], cfg.color)}</div>
            <div class="field"><span>${esc(t('pdf.fontLabel'))}</span>${seg('font', ['rounded', 'serif', 'simple'], cfg.font)}</div>
            <div class="field"><span>${esc(t('pdf.sizeLabel'))}</span>${seg('size', ['sm', 'md', 'lg'], cfg.size)}</div>
            <div class="grid-2">
              <div class="field"><span>${esc(t('pdf.paperLabel'))}</span>${seg('paper', ['A4', 'Letter'], cfg.paper)}</div>
              <div class="field"><span>${esc(t('pdf.marginLabel'))}</span>${seg('margin', ['narrow', 'normal', 'wide'], cfg.margin)}</div>
            </div>
            <button class="btn ghost sm" data-reset>${icon('refresh')} ${esc(t('pdf.reset'))}</button>
          </section>
        </div>
        <div class="pdf-preview">
          <div class="pdf-toolbar">
            <span class="muted small">${icon('eye')} ${esc(t('pdf.preview'))}</span>
            <div class="row">
              <button class="btn ghost sm" data-open>${icon('external')} ${esc(t('pdf.open'))}</button>
              <button class="btn primary" data-print>${icon('download')} ${esc(t('pdf.save'))}</button>
            </div>
          </div>
          <div class="pdf-frame" data-frame-wrap><iframe title="${esc(t('pdf.preview'))}" data-frame></iframe></div>
          <p class="muted small center">${esc(t('pdf.saveHelp'))}</p>
        </div>
      </div>`;
      bind();
      update(true);
    }

    function bind() {
      body.querySelectorAll('[data-tpl]').forEach((b) => b.addEventListener('click', () => { applyTemplate(b.dataset.tpl); render(); }));
      body.querySelector('[data-secs]').addEventListener('click', async (e) => {
        const up = e.target.closest('[data-up]'), down = e.target.closest('[data-down]'), make = e.target.closest('[data-make]');
        if (up || down) {
          const k = (up || down).dataset[up ? 'up' : 'down'];
          const i = cfg.order.indexOf(k), j = i + (up ? -1 : 1);
          if (j < 0 || j >= cfg.order.length) return;
          [cfg.order[i], cfg.order[j]] = [cfg.order[j], cfg.order[i]];
          refreshSections((up || down).dataset[up ? 'up' : 'down'], up ? 'up' : 'down');
          update();
        } else if (make) {
          const kind = make.dataset.make;
          const s = SQ.store.settings;
          const opts = { count: kind === 'flashcards' ? 15 : s.defaultCount, difficulty: s.defaultDifficulty, style: s.defaultStyle || 'mixed', focus: '' };
          if (await H.runGenerate(set, kind, opts) && alive) {
            const sec = make.closest('[data-sec]').dataset.sec;
            if (!cfg.on.includes(sec)) cfg.on.push(sec);
            if (kind === 'summary' && !cfg.on.includes('glossary') && cfg.template === 'study') cfg.on.push('glossary');
            refreshSections();
            update();
          }
        }
      });
      body.querySelector('[data-secs]').addEventListener('change', (e) => {
        const c = e.target.closest('[data-on]');
        if (!c) return;
        cfg.on = cfg.on.filter((k) => k !== c.dataset.on);
        if (c.checked) cfg.on.push(c.dataset.on);
        markCustom();
        update();
      });
      body.querySelectorAll('[data-text]').forEach((inp) => inp.addEventListener('input', () => { cfg[inp.dataset.text] = inp.value; update(); }));
      body.querySelectorAll('[data-sw]').forEach((inp) => inp.addEventListener('change', () => {
        cfg[inp.dataset.sw] = inp.checked;
        if (inp.dataset.sw === 'shuffle' && inp.checked) cfg.seed = Math.floor(Math.random() * 1e9);
        update();
      }));
      body.querySelectorAll('[data-num]').forEach((sel) => sel.addEventListener('change', () => { cfg[sel.dataset.num] = Number(sel.value); update(); }));
      ['answers', 'lineStyle', 'wordDir', 'color', 'font', 'size', 'paper', 'margin'].forEach((name) => SQ.ui.bindSegmented(body, name, (v) => { cfg[name] = v; update(); }));
      body.querySelector('[data-reset]').addEventListener('click', () => {
        const title = cfg.title;
        Object.assign(cfg, JSON.parse(JSON.stringify(DEFAULT_CFG)), { title, subtitle: '' });
        render();
      });
      body.querySelector('[data-print]').addEventListener('click', print);
      body.querySelector('[data-open]').addEventListener('click', () => openTab(false));
    }

    function markCustom() {
      cfg.template = '';
      body.querySelectorAll('[data-tpl]').forEach((b) => b.classList.remove('selected'));
    }

    function refreshSections(focusKey, dir) {
      body.querySelector('[data-secs]').innerHTML = sectionRows();
      if (focusKey) {
        const b = body.querySelector(`[data-${dir}="${focusKey}"]`);
        if (b && !b.disabled) b.focus(); else body.querySelector(`[data-sec="${focusKey}"] input`)?.focus();
      }
    }

    function fit() {
      const frame = body.querySelector('[data-frame]');
      const wrap = body.querySelector('[data-frame-wrap]');
      if (!frame || !frame.contentDocument || !frame.contentDocument.documentElement) return;
      const pagePx = (PAPER[cfg.paper] || PAPER.A4)[0] * 96 / 25.4 + 24;
      const z = Math.min(1, wrap.clientWidth / pagePx);
      frame.contentDocument.documentElement.style.zoom = z;
    }

    function update(now) {
      saveCfg(cfg);
      clearTimeout(timer);
      timer = setTimeout(() => {
        const frame = body.querySelector('[data-frame]');
        if (!frame) return;
        let y = 0;
        try { y = frame.contentWindow.scrollY; } catch { /* ignore */ }
        frame.onload = () => { fit(); try { frame.contentWindow.scrollTo(0, y); } catch { /* ignore */ } };
        frame.srcdoc = buildDoc(set, cfg);
      }, now ? 0 : 180);
    }

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    function openTab(autoPrint) {
      const url = URL.createObjectURL(new Blob([buildDoc(set, cfg, { autoPrint })], { type: 'text/html' }));
      const w = window.open(url, '_blank');
      if (!w) toast(t('pdf.popup'), 'error', 6000);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }

    function print() {
      if (!cfg.on.some((k) => count(set, k))) { toast(t('pdf.nothing'), 'info'); return; }
      if (isIOS) { openTab(true); return; }
      const frame = body.querySelector('[data-frame]');
      const oldTitle = document.title;
      document.title = SQ.ui.slug(cfg.title || set.title);
      const restore = () => { document.title = oldTitle; };
      try {
        frame.contentDocument.documentElement.style.zoom = 1;
        frame.contentWindow.focus();
        frame.contentWindow.print();
      } catch (e) {
        console.error(e);
        openTab(true);
      }
      fit();
      setTimeout(restore, 1500);
    }

    const onResize = () => fit();
    window.addEventListener('resize', onResize);
    render();
    return () => { alive = false; clearTimeout(timer); window.removeEventListener('resize', onResize); };
  };

  SQ.pdf = { buildDoc, count, TEMPLATES, DEFAULT_CFG };
})(window.SQ);
