/* SmartQuestions – vocabulary ("glosor") helpers: parsing word lists, checking answers, pronunciation */
window.SQ = window.SQ || {};
(function (SQ) {
  'use strict';

  // ---------- Parsing pasted / typed word lists ----------
  const SEPARATORS = [/\t+/, /\s+[–—-]+\s+/, /\s*=+>?\s*/, /\s*→\s*/, /\s*:\s+/, /\s*;\s*/, /\s*\|\s*/, /\s{2,}/];

  function splitLine(line) {
    for (const re of SEPARATORS) {
      const parts = line.split(re);
      if (parts.length === 2 && parts[0].trim() && parts[1].trim()) return [parts[0].trim(), parts[1].trim()];
    }
    const words = line.split(/\s+/);
    if (words.length === 2) return words; // "artificial artificiell"
    return null;
  }

  /**
   * Turns text into word pairs. Understands "word - translation", "word = translation", tabs,
   * "word translation" (two words) and lists where the translation is on the line underneath.
   */
  function parse(text) {
    const lines = String(text || '').split(/\r?\n/)
      .map((l) => l.replace(/^\s*(?:\d+[.)]|[-•*·])\s+/, '').trim())
      .filter(Boolean);
    const pairs = [];
    let pending = null;
    for (const line of lines) {
      const parts = splitLine(line);
      if (parts) {
        pending = null;
        pairs.push({ term: parts[0], translation: parts[1] });
      } else if (pending) {
        pairs.push({ term: pending, translation: line });
        pending = null;
      } else {
        pending = line;
      }
    }
    return pairs;
  }

  const toText = (pairs) => pairs.map((p) => `${p.term} - ${p.translation}`).join('\n');

  // ---------- Checking typed answers ----------
  const ARTICLES = /^(the|a|an|to|en|ett|att|der|die|das|ein|eine|el|la|los|las|le|les|un|une|il|lo|gli)\s+/;

  function clean(s) {
    return SQ.grading.normalize(String(s ?? '').replace(/\([^)]*\)/g, ' '));
  }
  const bare = (s) => s.replace(ARTICLES, '');

  function variants(expected) {
    return String(expected ?? '')
      .split(/\s*[/,;]\s*|\s+(?:or|eller)\s+/i)
      .map(clean)
      .filter(Boolean);
  }

  function lev(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  /** { correct, typo } – accepts alternatives (a/b, a, b), missing articles and one small typo. */
  function check(answer, expected) {
    const u = clean(answer);
    if (!u) return { correct: false };
    const exp = variants(expected);
    const whole = clean(expected);
    if (exp.includes(u) || u === whole) return { correct: true };
    if (exp.map(bare).includes(bare(u)) || bare(u) === bare(whole)) return { correct: true };
    const close = exp.some((e) => {
      const a = bare(u), b = bare(e);
      return b.length >= 4 && lev(a, b) <= (b.length >= 9 ? 2 : 1);
    });
    return close ? { correct: true, typo: true } : { correct: false };
  }

  // ---------- Pronunciation (Web Speech API) ----------
  const LANG_CODES = [
    [/^(english|engelska|eng)/, 'en-GB'], [/^(swedish|svenska|sve)/, 'sv-SE'], [/^(spanish|spanska|español|espanol)/, 'es-ES'],
    [/^(german|tyska|deutsch)/, 'de-DE'], [/^(french|franska|français|francais)/, 'fr-FR'], [/^(italian|italienska)/, 'it-IT'],
    [/^(finnish|finska)/, 'fi-FI'], [/^(norwegian|norska)/, 'nb-NO'], [/^(danish|danska)/, 'da-DK'],
    [/^(portuguese|portugisiska)/, 'pt-PT'], [/^(dutch|nederländska|holländska)/, 'nl-NL'], [/^(polish|polska)/, 'pl-PL'],
    [/^(chinese|kinesiska|mandarin)/, 'zh-CN'], [/^(japanese|japanska)/, 'ja-JP'], [/^(arabic|arabiska)/, 'ar-SA'],
    [/^(russian|ryska)/, 'ru-RU'], [/^(turkish|turkiska)/, 'tr-TR'], [/^(latin)/, 'it-IT'],
  ];
  function langCode(name) {
    const n = String(name || '').trim().toLowerCase();
    const hit = LANG_CODES.find(([re]) => re.test(n));
    return hit ? hit[1] : '';
  }

  const canSpeak = () => 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';

  function speak(text, languageName) {
    if (!canSpeak() || !text) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(String(text));
    const code = langCode(languageName);
    if (code) {
      u.lang = code;
      const voice = synth.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith(code.slice(0, 2).toLowerCase()));
      if (voice) u.voice = voice;
    }
    u.rate = Number(SQ.store.settings.speechRate) || 0.9;
    synth.speak(u);
  }

  SQ.words = { parse, toText, check, lev, langCode, canSpeak, speak };
})(window.SQ);
