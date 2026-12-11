/* SmartQuestions – local storage (settings + study sets) and IndexedDB (page photos) */
window.SQ = window.SQ || {};
(function (SQ) {
  'use strict';

  const KEY_SETTINGS = 'sq.settings.v1';
  const KEY_SETS = 'sq.sets.v1';
  const KEY_ACTIVITY = 'sq.activity.v1';

  const DEFAULTS = {
    lang: null,                 // 'sv' | 'en' (detected on first run)
    contentLang: 'auto',        // 'auto' (= app language) | 'sv' | 'en' | 'book'
    theme: 'auto',              // 'auto' | 'light' | 'dark'
    accent: '#6C5CE7',
    fontSize: 'md',             // 'sm' | 'md' | 'lg'
    animations: true,
    name: '',
    apiKey: '',
    model: 'gemini-2.5-flash',
    models: [],                 // cached list from the API
    defaultCount: 10,
    defaultDifficulty: 'mixed', // 'easy' | 'medium' | 'hard' | 'mixed'
    defaultStyle: 'mixed',      // 'book' | 'mixed' | 'creative' – how much the AI invents
    speechRate: 0.9,
    setupDone: false,
  };

  function read(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch { return fallback; }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error(e);
      if (SQ.ui) SQ.ui.toast(SQ.t('errors.storageFull'), 'error', 6000);
      return false;
    }
  }

  const settings = Object.assign({}, DEFAULTS, read(KEY_SETTINGS, {}));
  if (!settings.lang || !['sv', 'en'].includes(settings.lang)) {
    settings.lang = (navigator.language || '').toLowerCase().startsWith('sv') ? 'sv' : 'en';
  }
  if (!/^#[0-9a-f]{6}$/i.test(settings.accent)) settings.accent = DEFAULTS.accent;

  let sets = read(KEY_SETS, []);
  if (!Array.isArray(sets)) sets = [];

  /** Make sure older / imported sets have every field the app expects. */
  function normalize(set) {
    set.stats = set.stats || {};
    set.stats.quiz = Array.isArray(set.stats.quiz) ? set.stats.quiz : [];
    set.stats.practice = Array.isArray(set.stats.practice) ? set.stats.practice : [];
    set.stats.flashcards = set.stats.flashcards || { reviewed: 0 };
    set.stats.words = Array.isArray(set.stats.words) ? set.stats.words : [];
    set.stats.exam = Array.isArray(set.stats.exam) ? set.stats.exam : [];
    set.notes = typeof set.notes === 'string' ? set.notes : '';
    if (set.color && !/^#[0-9a-f]{6}$/i.test(set.color)) set.color = '';
    set.seen = set.seen || {};
    if (set.words && !Array.isArray(set.words.pairs)) set.words = null;
    set.chat = Array.isArray(set.chat) ? set.chat : [];
    set.thumbs = Array.isArray(set.thumbs) ? set.thumbs : [];
    set.analysis = set.analysis || {};
    return set;
  }
  sets.forEach(normalize);

  // ---------- IndexedDB for full-size page photos ----------
  let dbPromise = null;
  function db() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        if (!('indexedDB' in window)) return reject(new Error('IndexedDB unavailable'));
        const req = indexedDB.open('smartquestions', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('images');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    return dbPromise;
  }

  async function idb(mode, fn) {
    const d = await db();
    return new Promise((resolve, reject) => {
      const tx = d.transaction('images', mode);
      const req = fn(tx.objectStore('images'));
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  SQ.store = {
    settings,
    DEFAULTS,
    normalize,

    saveSettings(patch) {
      Object.assign(settings, patch);
      write(KEY_SETTINGS, settings);
    },

    sets() { return sets.slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.updatedAt || 0) - (a.updatedAt || 0)); },
    recentSets(n = 6) { return sets.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, n); },
    getSet(id) { return sets.find((s) => s.id === id) || null; },

    saveSet(set) {
      set.updatedAt = Date.now();
      const i = sets.findIndex((s) => s.id === set.id);
      if (i >= 0) sets[i] = set; else sets.push(normalize(set));
      return write(KEY_SETS, sets);
    },

    deleteSet(id) {
      sets = sets.filter((s) => s.id !== id);
      write(KEY_SETS, sets);
      this.images.del(id).catch(() => {});
    },

    images: {
      put: (id, imgs) => idb('readwrite', (st) => st.put(imgs, id)),
      get: (id) => idb('readonly', (st) => st.get(id)).catch(() => null),
      del: (id) => idb('readwrite', (st) => st.delete(id)),
    },

    /** 0–100: how well the set is known, from the latest results and learned cards/words. */
    mastery(set) {
      const parts = [];
      const lastPct = (list) => { const l = list[list.length - 1]; return l && l.total ? (l.score / l.total) * 100 : null; };
      const q = lastPct(set.stats.quiz); if (q !== null) parts.push(q);
      const p = lastPct(set.stats.practice); if (p !== null) parts.push(p);
      const e = lastPct(set.stats.exam || []); if (e !== null) parts.push(e);
      const boxPct = (items) => (items.reduce((s, c) => s + ((c.box || 1) - 1), 0) / (items.length * 4)) * 100;
      if (set.flashcards && set.flashcards.cards.length && set.stats.flashcards.reviewed) parts.push(boxPct(set.flashcards.cards));
      if (set.words && set.words.pairs.length && set.stats.words.length) parts.push(boxPct(set.words.pairs));
      return parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : null;
    },

    /** Totals for the home dashboard. */
    totals() {
      let correct = 0, learned = 0, rounds = 0;
      for (const s of sets) {
        for (const k of ['quiz', 'practice', 'words', 'exam']) for (const r of (s.stats[k] || [])) { correct += r.score || 0; rounds++; }
        if (s.words) learned += s.words.pairs.filter((p) => (p.box || 1) >= 4).length;
        if (s.flashcards) learned += s.flashcards.cards.filter((c) => (c.box || 1) >= 4).length;
      }
      return { sets: sets.length, correct, learned, rounds };
    },

    /** Remember what has been asked so the AI can invent new questions instead of repeating. */
    remember(set, key, texts) {
      set.seen = set.seen || {};
      set.seen[key] = [...(set.seen[key] || []), ...texts.filter(Boolean)].slice(-150);
    },

    // ---------- Daily activity & streak ----------
    /** { 'YYYY-MM-DD': rounds } – older versions stored a plain list of days. */
    activity() {
      const raw = read(KEY_ACTIVITY, {});
      if (Array.isArray(raw)) return Object.fromEntries(raw.map((d) => [d, 1]));
      return raw && typeof raw === 'object' ? raw : {};
    },
    recordActivity() {
      const day = new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD in local time
      const a = this.activity();
      a[day] = (a[day] || 0) + 1;
      const keys = Object.keys(a).sort().slice(-400);
      write(KEY_ACTIVITY, Object.fromEntries(keys.map((k) => [k, a[k]])));
    },
    streak() {
      const days = new Set(Object.keys(this.activity()));
      const d = new Date();
      const key = () => d.toLocaleDateString('sv-SE');
      if (!days.has(key())) d.setDate(d.getDate() - 1); // a streak is still alive until the day is over
      let n = 0;
      while (days.has(key())) { n++; d.setDate(d.getDate() - 1); }
      return { days: n, today: days.has(new Date().toLocaleDateString('sv-SE')) };
    },

    exportData() {
      return { app: 'smartquestions', version: 1, exportedAt: new Date().toISOString(), sets };
    },

    importData(data) {
      if (!data || data.app !== 'smartquestions' || !Array.isArray(data.sets)) throw new Error('invalid');
      let n = 0;
      for (const s of data.sets) {
        if (!s || typeof s.id !== 'string' || typeof s.title !== 'string') continue;
        normalize(s);
        s.thumbs = s.thumbs.filter((x) => SQ.ui.safeImg(x));
        const i = sets.findIndex((x) => x.id === s.id);
        if (i >= 0) sets[i] = s; else sets.push(s);
        n++;
      }
      write(KEY_SETS, sets);
      return n;
    },

    clearAll() {
      localStorage.removeItem(KEY_SETTINGS);
      localStorage.removeItem(KEY_SETS);
      localStorage.removeItem(KEY_ACTIVITY);
      try { indexedDB.deleteDatabase('smartquestions'); } catch { /* ignore */ }
    },
  };
})(window.SQ);
