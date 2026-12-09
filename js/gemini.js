/* SmartQuestions – Google Gemini API client, prompts and answer checking */
window.SQ = window.SQ || {};
(function (SQ) {
  'use strict';

  const BASE = 'https://generativelanguage.googleapis.com/v1beta';
  const MAX_CONTEXT = 14000;

  class AIError extends Error {
    constructor(code, message) { super(message || code); this.code = code; this.name = 'AIError'; }
  }

  // ---------- JSON schema helpers (Gemini "responseSchema" format) ----------
  const STR = { type: 'STRING' };
  const INT = { type: 'INTEGER' };
  const NUM = { type: 'NUMBER' };
  const BOOL = { type: 'BOOLEAN' };
  const arr = (items) => ({ type: 'ARRAY', items });
  const obj = (properties, required) => ({ type: 'OBJECT', properties, required: required || Object.keys(properties) });
  const enumOf = (values) => ({ type: 'STRING', enum: values });

  const EX_KINDS = ['calculation', 'multiple_choice', 'true_false', 'short_answer', 'fill_blank', 'explain', 'matching', 'other'];
  const PRACTICE_TYPES = ['numeric', 'multiple_choice', 'true_false', 'short_answer', 'fill_blank', 'open'];

  const SCHEMAS = {
    analysis: obj({
      title: STR, subject: STR, emoji: STR, bookLanguage: STR, summary: STR,
      topics: arr(STR), keyFacts: arr(STR), content: STR,
      exercises: arr(obj({ label: STR, instruction: STR, kind: enumOf(EX_KINDS), answer: STR }, ['instruction', 'kind'])),
      vocabFrom: STR, vocabTo: STR,
      vocabulary: arr(obj({ term: STR, translation: STR })),
    }, ['title', 'subject', 'emoji', 'summary', 'topics', 'keyFacts', 'content', 'exercises', 'vocabulary']),
    words: obj({
      from: STR, to: STR,
      pairs: arr(obj({ term: STR, translation: STR, example: STR }, ['term', 'translation'])),
    }, ['from', 'to', 'pairs']),
    quiz: obj({
      questions: arr(obj({ question: STR, options: arr(STR), correctIndex: INT, explanation: STR })),
    }),
    flashcards: obj({
      cards: arr(obj({ front: STR, back: STR, hint: STR }, ['front', 'back'])),
    }),
    practice: obj({
      exercises: arr(obj({
        type: enumOf(PRACTICE_TYPES), prompt: STR, options: arr(STR), correctIndex: INT,
        answer: STR, acceptedAnswers: arr(STR), unit: STR, tolerance: NUM,
        hint: STR, solution: STR, basedOn: STR,
      }, ['type', 'prompt', 'answer', 'hint', 'solution'])),
    }),
    summary: obj({
      overview: STR,
      sections: arr(obj({ heading: STR, points: arr(STR) })),
      glossary: arr(obj({ term: STR, definition: STR })),
      tips: arr(STR),
    }),
    grade: obj({ correct: BOOL, feedback: STR }),
  };

  // ---------- Low level ----------
  const settings = () => SQ.store.settings;
  const isDemo = () => !settings().apiKey;

  async function call(body, { apiKey, signal } = {}) {
    const key = apiKey || settings().apiKey;
    if (!key) throw new AIError('noKey');
    const model = settings().model || 'gemini-2.5-flash';
    let res;
    try {
      res = await fetch(`${BASE}/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(body),
        signal,
      });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      throw new AIError('network', e.message);
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw httpError(res.status, data);

    const cand = data.candidates && data.candidates[0];
    if (!cand) throw new AIError('blocked', data.promptFeedback && data.promptFeedback.blockReason);
    const out = ((cand.content && cand.content.parts) || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
    if (!out.trim()) throw new AIError(cand.finishReason === 'SAFETY' ? 'blocked' : 'empty', cand.finishReason);
    return out;
  }

  function httpError(status, data) {
    const msg = (data && data.error && data.error.message) || `HTTP ${status}`;
    let code = 'api';
    if ((status === 400 && /api[ _-]?key/i.test(msg)) || status === 401 || status === 403) code = 'badKey';
    else if (status === 429) code = 'quota';
    else if (status === 404) code = 'model';
    else if (status >= 500) code = 'server';
    return new AIError(code, msg);
  }

  function parseJSON(raw) {
    try { return JSON.parse(raw); } catch { /* try harder */ }
    const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fence) { try { return JSON.parse(fence[1]); } catch { /* continue */ } }
    const s = raw.indexOf('{'), e = raw.lastIndexOf('}');
    if (s >= 0 && e > s) { try { return JSON.parse(raw.slice(s, e + 1)); } catch { /* continue */ } }
    throw new AIError('parse', raw.slice(0, 200));
  }

  async function generateJSON({ parts, schema, system, temperature = 0.7, signal }) {
    const body = {
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature, responseMimeType: 'application/json', responseSchema: schema },
    };
    if (system) body.systemInstruction = { parts: [{ text: system }] };
    return parseJSON(await call(body, { signal }));
  }

  async function listModels(apiKey) {
    let res;
    try {
      res = await fetch(`${BASE}/models?pageSize=200`, { headers: { 'x-goog-api-key': apiKey || settings().apiKey } });
    } catch (e) { throw new AIError('network', e.message); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw httpError(res.status === 400 ? 403 : res.status, data);
    return (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => ({ id: String(m.name || '').replace(/^models\//, ''), label: m.displayName || m.name }))
      .filter((m) => /^gemini/i.test(m.id) && !/embedding|tts|image|audio|live|robotics|computer-use/i.test(m.id));
  }

  /** Picks a sensible default: keep the current model if it exists, else the newest stable "flash". */
  function pickModel(models, current) {
    const ids = models.map((m) => m.id);
    if (current && ids.includes(current)) return current;
    const stableFlash = ids
      .map((id) => ({ id, m: id.match(/^gemini-(\d+(?:\.\d+)?)-flash$/) }))
      .filter((x) => x.m)
      .sort((a, b) => parseFloat(b.m[1]) - parseFloat(a.m[1]));
    if (stableFlash.length) return stableFlash[0].id;
    return ids.find((id) => /flash-latest$/.test(id)) || ids.find((id) => /flash/.test(id) && !/lite/.test(id)) || ids[0] || current;
  }

  function errorMessage(e) {
    const map = {
      noKey: 'errors.noKey', badKey: 'errors.badKey', quota: 'errors.quota', model: 'errors.model',
      server: 'errors.server', network: 'errors.network', blocked: 'errors.blocked', parse: 'errors.parse', empty: 'errors.empty',
    };
    const key = (e && map[e.code]) || 'errors.generic';
    const detail = e && (e.code === 'api' || !e.code) && e.message ? ` (${String(e.message).slice(0, 160)})` : '';
    return SQ.t(key) + detail;
  }

  // ---------- Prompt building ----------
  const LANG_NAMES = { sv: 'Swedish (svenska)', en: 'English' };

  function outLang() {
    const c = settings().contentLang;
    if (c === 'book') return 'the same language as the book / source material';
    return LANG_NAMES[c === 'auto' || !c ? settings().lang : c] || 'English';
  }

  function systemPrompt() {
    return [
      'You are SmartQuestions, an expert and encouraging teacher who turns photos of a student\'s textbook into study material.',
      `Write everything the student will read in ${outLang()}.`,
      'Be accurate. Base the material on the provided book content. When you add knowledge beyond it, keep it consistent with the book and right for the student\'s level.',
      'Use plain text: no markdown and no LaTeX. Write maths with Unicode (×, ÷, −, ², ³, √, π, ≤, ≥, ≈) and fractions like 3/4.',
    ].join('\n');
  }

  const DIFFICULTY = {
    easy: 'easy – recall and basic understanding',
    medium: 'medium – understanding and simple application',
    hard: 'hard – application, analysis and multi-step problems',
    mixed: 'mixed – start easy and finish harder',
  };

  function contextText(set) {
    const a = set.analysis || {};
    const lines = [];
    const add = (label, v) => { if (v && String(v).trim()) lines.push(`${label}: ${String(v).trim()}`); };
    add('Title', set.title);
    add('Subject', set.subject);
    add('Level / grade', set.level);
    add('What is in the book (student\'s words)', set.description);
    add('What the student wants to learn', set.goal);
    add('Summary', a.summary);
    if (a.topics && a.topics.length) add('Topics', a.topics.join('; '));
    if (a.keyFacts && a.keyFacts.length) lines.push('Key facts:\n' + a.keyFacts.map((f) => `- ${f}`).join('\n'));
    if (a.content) lines.push('Book content:\n' + String(a.content).slice(0, MAX_CONTEXT));
    if (a.exercises && a.exercises.length) {
      lines.push('Exercises found in the book:\n' + a.exercises.slice(0, 40).map((e, i) =>
        `${e.label || i + 1}. [${e.kind}] ${e.instruction}${e.answer ? ` (answer: ${e.answer})` : ''}`).join('\n'));
    }
    const words = (set.words && set.words.pairs) || [];
    if (words.length) {
      lines.push(`Vocabulary list (${set.words.from || '?'} → ${set.words.to || '?'}):\n` + words.slice(0, 80).map((w) => `- ${w.term} = ${w.translation}`).join('\n'));
    }
    return `=== STUDY MATERIAL ===\n${lines.join('\n\n')}\n=== END ===`;
  }

  const imageParts = (images) => (images || []).flatMap((img, i) => [
    { text: `Book page ${i + 1}:` },
    { inlineData: { mimeType: img.mime || 'image/jpeg', data: img.base64 } },
  ]);

  const PAGE_TYPE = {
    auto: 'not specified – decide yourself whether it has facts/theory, exercises or both',
    info: 'facts / theory to learn',
    exercises: 'exercises / tasks ("uppgifter") to practise',
    words: 'a vocabulary / word list ("glosor") – words with translations, often in two columns',
  };

  /** Extra prompt lines for "invent new questions": style + things not to repeat. */
  function freshness(opts, label) {
    const out = [];
    if (opts && opts.style === 'book') out.push('Style: stay close to the book – use its own facts, examples and wording.');
    else if (opts && opts.style === 'creative') out.push('Style: be creative! Invent NEW questions inspired by the book: new real-life situations, examples, comparisons, "what if" and "why" questions that use the same knowledge. Do not copy sentences from the book.');
    else out.push('Style: mix questions close to the book with new, invented ones inspired by it (new situations and examples).');
    const avoid = ((opts && opts.avoid) || []).filter(Boolean).slice(-80);
    if (avoid.length) out.push(`Do NOT repeat or just rephrase any of these earlier ${label} – write completely new ones:\n` + avoid.map((q) => `- ${String(q).slice(0, 160)}`).join('\n'));
    return out.join('\n\n');
  }
  const tempFor = (opts, base) => (opts && opts.style === 'creative' ? Math.max(base, 1) : opts && opts.style === 'book' ? Math.min(base, 0.5) : base);

  // ---------- Validation ----------
  const str = (v) => (v == null ? '' : String(v)).trim();

  function cleanQuiz(data) {
    const questions = (data.questions || [])
      .map((q) => ({
        question: str(q.question),
        options: (q.options || []).map(str).filter(Boolean),
        correctIndex: Number(q.correctIndex),
        explanation: str(q.explanation),
      }))
      .filter((q) => q.question && q.options.length >= 2 && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < q.options.length);
    if (!questions.length) throw new AIError('parse');
    return { questions };
  }

  function cleanFlashcards(data) {
    const cards = (data.cards || [])
      .map((c) => ({ id: SQ.ui.uid(), front: str(c.front), back: str(c.back), hint: str(c.hint), box: 1 }))
      .filter((c) => c.front && c.back);
    if (!cards.length) throw new AIError('parse');
    return { cards };
  }

  function cleanPractice(data) {
    const exercises = (data.exercises || []).map((e) => {
      const ex = {
        id: SQ.ui.uid(),
        type: PRACTICE_TYPES.includes(e.type) ? e.type : 'short_answer',
        prompt: str(e.prompt),
        options: (e.options || []).map(str).filter(Boolean),
        correctIndex: Number(e.correctIndex),
        answer: str(e.answer),
        acceptedAnswers: (e.acceptedAnswers || []).map(str).filter(Boolean),
        unit: str(e.unit),
        tolerance: Math.abs(Number(e.tolerance)) || 0,
        hint: str(e.hint),
        solution: str(e.solution),
        basedOn: str(e.basedOn),
      };
      if (ex.type === 'multiple_choice' && !(ex.options.length >= 2 && ex.correctIndex >= 0 && ex.correctIndex < ex.options.length)) {
        const idx = ex.options.findIndex((o) => grading.normalize(o) === grading.normalize(ex.answer));
        if (idx >= 0) ex.correctIndex = idx; else ex.type = 'short_answer';
      }
      if (ex.type === 'true_false') ex.answer = grading.isTrue(ex.answer) ? 'true' : 'false';
      if (ex.type === 'numeric' && !grading.numbers(ex.answer).length) ex.type = 'short_answer';
      if (ex.type === 'fill_blank' && !/_{2,}/.test(ex.prompt)) ex.prompt += ' ___';
      return ex;
    }).filter((e) => e.prompt && (e.answer || e.type === 'multiple_choice'));
    if (!exercises.length) throw new AIError('parse');
    return { exercises };
  }

  function cleanSummary(data) {
    return {
      overview: str(data.overview),
      sections: (data.sections || []).map((s) => ({ heading: str(s.heading), points: (s.points || []).map(str).filter(Boolean) })).filter((s) => s.heading || s.points.length),
      glossary: (data.glossary || []).map((g) => ({ term: str(g.term), definition: str(g.definition) })).filter((g) => g.term),
      tips: (data.tips || []).map(str).filter(Boolean),
    };
  }

  // ---------- High level features ----------
  async function analyze(input, signal) {
    if (isDemo()) return SQ.demo.analyze(input, signal);
    const parts = [];
    (input.images || []).forEach((img, i) => {
      parts.push({ text: `Book page ${i + 1} – the student marked it as: ${PAGE_TYPE[img.type] || PAGE_TYPE.auto}` });
      parts.push({ inlineData: { mimeType: img.mime, data: img.base64 } });
    });
    parts.push({ text: [
      (input.images || []).length ? 'Analyse the textbook pages above.' : 'There are no photos. Build the study material from the student\'s description below.',
      '',
      'Student information:',
      `- Title (optional): ${input.title || '-'}`,
      `- Subject: ${input.subject || '-'}`,
      `- Level / grade: ${input.level || '-'}`,
      `- What is in the book: ${input.description || '-'}`,
      `- What the student wants to learn: ${input.goal || '-'}`,
      '',
      'Tasks:',
      '1. "content": transcribe and organise all important content faithfully (facts, definitions, rules, formulas, worked examples). Keep the book\'s own language. If there are no photos, write a thorough study text about the topic for the level and learning goal.',
      '2. "exercises": list EVERY exercise / task ("uppgift") on the pages with its printed number as "label", the complete instruction as "instruction" (book\'s language), the "kind", and the "answer" if it is printed or you can solve it with confidence. Empty list if there are none.',
      `3. "summary" (2–4 friendly sentences), "topics" (3–8) and "keyFacts" (5–12) in ${outLang()}.`,
      `4. "title" (short) and "subject" in ${outLang()} unless the student gave them; "emoji": ONE emoji that fits the subject; "bookLanguage": the language of the book.`,
      '5. "vocabulary": if the pages contain word lists / glossaries / "glosor" (often two columns, a word and its translation on each line), extract EVERY pair in order: "term" = the word in the language being learnt, "translation" = the translation. Keep the exact spelling. Also set "vocabFrom" and "vocabTo" to the two language names written in ' + outLang() + ' (e.g. "Engelska" and "Svenska"). Empty list if there is no word list.',
    ].join('\n') });
    const data = await generateJSON({ parts, schema: SCHEMAS.analysis, system: systemPrompt(), temperature: 0.3, signal });
    return {
      title: str(data.title), subject: str(data.subject), emoji: str(data.emoji).slice(0, 8) || '📘',
      bookLanguage: str(data.bookLanguage), summary: str(data.summary),
      topics: (data.topics || []).map(str).filter(Boolean), keyFacts: (data.keyFacts || []).map(str).filter(Boolean),
      content: str(data.content),
      exercises: (data.exercises || []).map((e) => ({ label: str(e.label), instruction: str(e.instruction), kind: EX_KINDS.includes(e.kind) ? e.kind : 'other', answer: str(e.answer) })).filter((e) => e.instruction),
      vocabFrom: str(data.vocabFrom), vocabTo: str(data.vocabTo),
      vocabulary: (data.vocabulary || []).map((v) => ({ term: str(v.term), translation: str(v.translation) })).filter((v) => v.term && v.translation),
    };
  }

  const focusLine = (opts) => (opts && opts.focus ? `Focus especially on: ${opts.focus}` : '');

  async function quiz(set, opts, images, signal) {
    if (isDemo()) return cleanQuiz(await SQ.demo.get('quiz', signal));
    const prompt = [
      contextText(set),
      `Create a multiple-choice quiz with exactly ${opts.count} questions.`,
      `Difficulty: ${DIFFICULTY[opts.difficulty] || DIFFICULTY.mixed}.`,
      focusLine(opts),
      freshness(opts, 'questions'),
      'Rules: 4 options per question with exactly one correct ("correctIndex", 0-based). Distractors must be plausible and based on common misconceptions. Mix facts, understanding and application. No duplicate questions. "explanation": 1–3 sentences on why the answer is right. Vary the position of the correct answer.',
    ].filter(Boolean).join('\n\n');
    return cleanQuiz(await generateJSON({ parts: [{ text: prompt }], schema: SCHEMAS.quiz, system: systemPrompt(), temperature: tempFor(opts, 0.8), signal }));
  }

  async function flashcards(set, opts, images, signal) {
    if (isDemo()) return cleanFlashcards(await SQ.demo.get('flashcards', signal));
    const prompt = [
      contextText(set),
      `Create exactly ${opts.count} flashcards that cover the most important content and the student's learning goal.`,
      focusLine(opts),
      freshness(opts, 'flashcards'),
      '"front": a term, concept or short question. "back": a clear, concise answer (max about 30 words). "hint": a short clue that does not give the answer away. No duplicates.',
    ].filter(Boolean).join('\n\n');
    return cleanFlashcards(await generateJSON({ parts: [{ text: prompt }], schema: SCHEMAS.flashcards, system: systemPrompt(), temperature: tempFor(opts, 0.7), signal }));
  }

  async function practice(set, opts, images, signal) {
    if (isDemo()) return cleanPractice(await SQ.demo.get('practice', signal));
    const prompt = [
      contextText(set),
      images && images.length ? 'The photos above are the book pages with the original exercises.' : '',
      `Create ${opts.count} NEW practice exercises modelled on the book's exercises: same style, format, skills and difficulty progression, but with different numbers, names and examples so answers cannot be copied. If the book has no exercises, write exercises in the typical style for this subject and level that train the learning goal.`,
      `Difficulty: ${DIFFICULTY[opts.difficulty] || DIFFICULTY.mixed}.`,
      focusLine(opts),
      freshness(opts, 'exercises'),
      'Choose the best interactive "type" for each exercise:',
      '- "numeric": the answer is one number. "answer" = the number with "." as decimal separator; "unit" (e.g. "kr", "cm", "%") if any; "tolerance" = allowed absolute error (0 for exact, e.g. 0.05 when rounding to one decimal).',
      '- "multiple_choice": 3–5 "options" and "correctIndex" (0-based); "answer" = the correct option text.',
      '- "true_false": "answer" is "true" or "false".',
      '- "short_answer": a word or short phrase in "answer" plus "acceptedAnswers" (synonyms, other spellings, both languages if relevant).',
      '- "fill_blank": "prompt" contains exactly one "___" where the missing word goes; "answer" + "acceptedAnswers".',
      '- "open": explain / reason / describe tasks; "answer" is a model answer.',
      'Always include: "hint" (a nudge, not the answer), "solution" (clear step-by-step solution), "basedOn" (label of the book exercise it is modelled on, or "").',
    ].filter(Boolean).join('\n\n');
    const parts = [...imageParts(images), { text: prompt }];
    return cleanPractice(await generateJSON({ parts, schema: SCHEMAS.practice, system: systemPrompt(), temperature: tempFor(opts, 0.8), signal }));
  }

  function cleanWords(data) {
    const seen = new Set();
    const pairs = (data.pairs || [])
      .map((p) => ({ id: SQ.ui.uid(), term: str(p.term), translation: str(p.translation), example: str(p.example), box: 1 }))
      .filter((p) => p.term && p.translation && !seen.has(p.term.toLowerCase()) && seen.add(p.term.toLowerCase()));
    if (!pairs.length) throw new AIError('parse');
    return { from: str(data.from), to: str(data.to), pairs };
  }

  async function words(set, opts, signal) {
    if (isDemo()) return cleanWords(await SQ.demo.words(set, signal));
    const w = set.words || {};
    const existing = (w.pairs || []).map((p) => p.term);
    const prompt = [
      contextText(set),
      `Create ${opts.count} NEW vocabulary pairs for this student (a word or short phrase and its translation).`,
      w.from && w.to
        ? `Languages: "term" in ${w.from}, "translation" in ${w.to}. Return "from" = "${w.from}" and "to" = "${w.to}".`
        : `If the material is a language textbook, "term" is in the language being learnt and "translation" in ${outLang()}. Otherwise use the subject's key terms with translations between English and Swedish. Set "from" and "to" to the language names written in ${outLang()}.`,
      'Pick words that fit the chapter\'s theme and level: useful everyday words, key terms and common phrases. Add a short, simple "example" sentence using the term (in the term\'s language).',
      focusLine(opts),
      existing.length ? 'Do NOT include these words the student already has:\n' + existing.slice(0, 150).join(', ') : '',
    ].filter(Boolean).join('\n\n');
    return cleanWords(await generateJSON({ parts: [{ text: prompt }], schema: SCHEMAS.words, system: systemPrompt(), temperature: 0.8, signal }));
  }

  async function summary(set, opts, images, signal) {
    if (isDemo()) return cleanSummary(await SQ.demo.get('summary', signal));
    const prompt = [
      contextText(set),
      'Write a study summary of the material for this student.',
      focusLine(opts),
      '"overview": 2–4 sentences. "sections": 3–6 sections, each with a "heading" and 2–6 short bullet "points". "glossary": 5–15 important terms with short definitions. "tips": 2–4 study tips specific to this material and the learning goal.',
    ].filter(Boolean).join('\n\n');
    return cleanSummary(await generateJSON({ parts: [{ text: prompt }], schema: SCHEMAS.summary, system: systemPrompt(), temperature: 0.4, signal }));
  }

  async function chat(set, history, message, signal) {
    if (isDemo()) return SQ.demo.chat(message, signal);
    const system = [
      systemPrompt().replace('Use plain text: no markdown and no LaTeX.', 'You may use simple markdown: **bold**, bullet lists and numbered lists. No LaTeX.'),
      'You are now tutoring the student about the study material below. Reply in the language the student writes in.',
      'Keep answers short (under about 150 words) unless the student asks for more. Use examples at the student\'s level.',
      'If the student asks about a book exercise, guide them step by step instead of only giving the final answer, unless they explicitly ask for the answer.',
      contextText(set),
    ].join('\n\n');
    const contents = history.slice(-20).map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] }));
    contents.push({ role: 'user', parts: [{ text: message }] });
    return (await call({ contents, systemInstruction: { parts: [{ text: system }] }, generationConfig: { temperature: 0.7 } }, { signal })).trim();
  }

  async function grade(set, ex, answer, signal) {
    const prompt = [
      `Subject: ${set.subject || '-'}; level: ${set.level || '-'}.`,
      `Exercise: ${ex.prompt}`,
      `Model answer: ${ex.answer}`,
      ex.acceptedAnswers && ex.acceptedAnswers.length ? `Also accepted: ${ex.acceptedAnswers.join('; ')}` : '',
      `Student's answer: ${answer}`,
      `Decide whether the student's answer is correct. Accept equivalent wording, synonyms, small spelling mistakes and equivalent forms. For explanation tasks, accept answers that contain the essential idea. Give short, encouraging "feedback" (1–2 sentences) in ${outLang()} that says what was right or what is missing.`,
    ].filter(Boolean).join('\n');
    const data = await generateJSON({ parts: [{ text: prompt }], schema: SCHEMAS.grade, system: systemPrompt(), temperature: 0.1, signal });
    return { correct: !!data.correct, feedback: str(data.feedback) };
  }

  // ---------- Local answer checking ----------
  const grading = {
    normalize(s) {
      return String(s ?? '').toLowerCase().normalize('NFKC')
        .replace(/[.,!?;:"'()«»”“’]/g, ' ').replace(/\s+/g, ' ').trim();
    },

    isTrue(v) { return /^(true|sant|sann|ja|yes|rätt|riktigt|1)$/i.test(String(v ?? '').trim()); },

    /** All reasonable numeric readings of a string ("3,5", "1 000", "3/4", "25 %", "1,000.5"). */
    numbers(s) {
      let x = String(s ?? '').trim().replace(/[−–]/g, '-').replace(/ /g, ' ');
      const frac = x.match(/^(-?\d+)\s*\/\s*(\d+)\b/);
      if (frac && +frac[2] !== 0) return [+frac[1] / +frac[2]];
      x = x.replace(/(\d) (?=\d{3}\b)/g, '$1');
      const m = x.match(/-?(?:\d[\d.,]*|[.,]\d+)/);
      if (!m) return [];
      let raw = m[0].replace(/[.,]+$/, '');
      if (/^-?[.,]/.test(raw)) raw = raw.replace(/^(-?)([.,])/, (_, sign, sep) => `${sign}0${sep}`);
      const out = new Set();
      if (/^-?\d+$/.test(raw)) out.add(+raw);
      if (/^-?\d+,\d+$/.test(raw)) out.add(+raw.replace(',', '.'));                 // 3,5 (Swedish decimal)
      if (/^-?\d+\.\d+$/.test(raw)) out.add(+raw);                                   // 3.5
      if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(raw)) out.add(+raw.replace(/,/g, '')); // 1,000.5
      if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(raw)) out.add(+raw.replace(/\./g, '').replace(',', '.')); // 1.000,5
      return [...out].filter(Number.isFinite);
    },

    /** Returns { correct: true | false | null } – null means it needs AI or self-assessment. */
    check(ex, value) {
      switch (ex.type) {
        case 'multiple_choice':
          return { correct: Number(value) === ex.correctIndex };
        case 'true_false':
          return { correct: (value === 'true') === this.isTrue(ex.answer) };
        case 'numeric': {
          const target = this.numbers(ex.answer)[0];
          if (target === undefined) return { correct: null };
          const tol = Math.max(Math.abs(Number(ex.tolerance) || 0), Math.abs(target) * 1e-9, 1e-9);
          return { correct: this.numbers(value).some((v) => Math.abs(v - target) <= tol) };
        }
        case 'short_answer':
        case 'fill_blank': {
          const u = this.normalize(value);
          const accepted = [ex.answer, ...(ex.acceptedAnswers || [])].map((x) => this.normalize(x)).filter(Boolean);
          if (accepted.includes(u)) return { correct: true };
          if (/^[-\d\s.,/%]+$/.test(String(ex.answer).trim())) {
            const tn = this.numbers(ex.answer), un = this.numbers(value);
            if (un.some((v) => tn.some((w) => Math.abs(v - w) < 1e-9))) return { correct: true };
          }
          return { correct: false };
        }
        default:
          return { correct: null };
      }
    },
  };

  SQ.ai = {
    AIError, isDemo, listModels, pickModel, errorMessage, analyze, quiz, flashcards, practice, summary, chat, grade, contextText, words,
    clean: { quiz: cleanQuiz, flashcards: cleanFlashcards, practice: cleanPractice, summary: cleanSummary, words: cleanWords },
  };
  SQ.grading = grading;
})(window.SQ);
