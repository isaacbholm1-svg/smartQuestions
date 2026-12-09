/* SmartQuestions – demo mode content (used when no API key is set, and for the example set) */
window.SQ = window.SQ || {};
(function (SQ) {
  'use strict';

  const DATA = {
    sv: {
      meta: {
        title: 'Procent', subject: 'Matematik', level: 'Åk 7',
        description: 'Kapitel 2 i matteboken: procent, andelar, rea och moms.',
        goal: 'Jag vill kunna räkna ut procent snabbt och klara uppgifter om rea och prisökningar.',
      },
      analysis: {
        title: 'Procent', subject: 'Matematik', emoji: '📊', bookLanguage: 'svenska',
        summary: 'Kapitlet förklarar vad procent betyder och hur du räknar ut delen, det hela och procentsatsen. Du lär dig också räkna med förändringsfaktor när priser ökar eller minskar, till exempel vid rea och moms.',
        topics: ['Procent som andel', 'Delen, det hela och procentsatsen', 'Procentuell ökning och minskning', 'Förändringsfaktor', 'Rabatt och moms'],
        keyFacts: [
          '1 % betyder en hundradel: 1/100 = 0,01',
          'Andelen = delen / det hela',
          'Delen = procentsatsen · det hela',
          'Det hela = delen / procentsatsen',
          'En ökning med 20 % ger förändringsfaktorn 1,20',
          'En minskning med 15 % ger förändringsfaktorn 0,85',
          'Nytt värde = gammalt värde · förändringsfaktorn',
        ],
        content: '2.1 Vad är procent?\nProcent betyder "per hundra". 1 % = 1/100 = 0,01.\nExempel: 0,35 = 35/100 = 35 %. 3/4 = 0,75 = 75 %.\n\n2.2 Delen, det hela och procentsatsen\nAndelen (procentsatsen) = delen / det hela\nExempel: 9 av 25 elever har katt. 9/25 = 0,36 = 36 %.\nDelen = procentsatsen · det hela\nExempel: 30 % av 250 kr = 0,30 · 250 = 75 kr.\n\n2.3 Förändringsfaktor\nÖkning med p %: förändringsfaktor = 1 + p/100. Minskning med p %: 1 − p/100.\nExempel: En jacka för 800 kr sänks med 25 %. 800 · 0,75 = 600 kr.\nMoms 25 %: pris utan moms · 1,25 = pris med moms.',
        exercises: [
          { label: '2.1', instruction: 'Skriv i procentform: a) 0,35  b) 3/4', kind: 'calculation', answer: 'a) 35 %  b) 75 %' },
          { label: '2.4', instruction: 'Hur mycket är 30 % av 250 kr?', kind: 'calculation', answer: '75 kr' },
          { label: '2.7', instruction: 'En jacka kostar 800 kr. Priset sänks med 25 %. Vad blir det nya priset?', kind: 'calculation', answer: '600 kr' },
          { label: '2.9', instruction: 'I en klass med 25 elever har 9 elever katt. Hur många procent har katt?', kind: 'calculation', answer: '36 %' },
          { label: '2.12', instruction: 'Förklara varför en ökning med 10 % följt av en minskning med 10 % inte ger samma pris som från början.', kind: 'explain', answer: '' },
        ],
      },
      quiz: { questions: [
        { question: 'Vad betyder 1 %?', options: ['En tiondel', 'En hundradel', 'En tusendel', 'Ett helt'], correctIndex: 1, explanation: 'Procent betyder "per hundra", så 1 % = 1/100 = 0,01.' },
        { question: 'Hur mycket är 20 % av 150 kr?', options: ['20 kr', '30 kr', '35 kr', '130 kr'], correctIndex: 1, explanation: '0,20 · 150 = 30 kr.' },
        { question: 'Vilket tal är lika med 3/4?', options: ['34 %', '43 %', '75 %', '0,34'], correctIndex: 2, explanation: '3/4 = 0,75 = 75 %.' },
        { question: 'Ett pris ökar med 12 %. Vilken är förändringsfaktorn?', options: ['0,12', '0,88', '1,12', '12'], correctIndex: 2, explanation: 'Vid en ökning blir faktorn 1 + 0,12 = 1,12.' },
        { question: 'En tröja kostar 400 kr och säljs med 30 % rabatt. Vad blir priset?', options: ['120 kr', '280 kr', '300 kr', '370 kr'], correctIndex: 1, explanation: '400 · 0,70 = 280 kr.' },
        { question: '8 av 40 elever cyklar till skolan. Hur stor andel är det?', options: ['8 %', '20 %', '32 %', '40 %'], correctIndex: 1, explanation: '8/40 = 0,2 = 20 %.' },
      ] },
      flashcards: { cards: [
        { front: 'Vad betyder procent?', back: '"Per hundra". 1 % = 1/100 = 0,01', hint: 'Latin: per centum' },
        { front: 'Andel', back: 'Delen delat med det hela', hint: 'del / hel' },
        { front: 'Formel för delen', back: 'Delen = procentsatsen · det hela', hint: '' },
        { front: 'Formel för det hela', back: 'Det hela = delen / procentsatsen', hint: '' },
        { front: 'Förändringsfaktor vid ökning med p %', back: '1 + p/100, t.ex. +20 % → 1,20', hint: 'Större än 1' },
        { front: 'Förändringsfaktor vid minskning med p %', back: '1 − p/100, t.ex. −15 % → 0,85', hint: 'Mindre än 1' },
        { front: 'Moms 25 %', back: 'Pris med moms = pris utan moms · 1,25', hint: '' },
        { front: 'Procentenhet', back: 'Skillnaden mellan två procentsatser, t.ex. 20 % → 25 % är 5 procentenheter', hint: 'Inte samma sak som procent' },
      ] },
      practice: { exercises: [
        { type: 'numeric', prompt: 'Hur mycket är 40 % av 350 kr?', answer: '140', unit: 'kr', tolerance: 0, hint: 'Skriv 40 % som decimaltal och multiplicera med det hela.', solution: '40 % = 0,40\n0,40 · 350 = 140\nSvar: 140 kr', basedOn: '2.4' },
        { type: 'numeric', prompt: 'I en klass med 30 elever spelar 12 elever fotboll. Hur många procent spelar fotboll?', answer: '40', unit: '%', tolerance: 0, hint: 'Andelen = delen / det hela.', solution: '12 / 30 = 0,4\n0,4 = 40 %\nSvar: 40 %', basedOn: '2.9' },
        { type: 'numeric', prompt: 'En cykel kostar 4 500 kr. Priset sänks med 20 %. Vad blir det nya priset?', answer: '3600', unit: 'kr', tolerance: 0, hint: 'Vilken förändringsfaktor gäller vid en minskning med 20 %?', solution: 'Förändringsfaktor: 1 − 0,20 = 0,80\n4 500 · 0,80 = 3 600\nSvar: 3 600 kr', basedOn: '2.7' },
        { type: 'multiple_choice', prompt: 'Skriv 0,07 i procentform.', options: ['0,07 %', '0,7 %', '7 %', '70 %'], correctIndex: 2, answer: '7 %', hint: 'Multiplicera med 100.', solution: '0,07 · 100 = 7\nSvar: 7 %', basedOn: '2.1' },
        { type: 'true_false', prompt: 'Om ett pris först ökar med 10 % och sedan minskar med 10 % blir det samma pris som från början.', answer: 'false', hint: 'Testa med ett pris på 100 kr.', solution: '100 · 1,10 = 110 kr\n110 · 0,90 = 99 kr\nPriset blir lägre, eftersom minskningen räknas på det högre priset.', basedOn: '2.12' },
        { type: 'fill_blank', prompt: 'Vid en ökning med 25 % är förändringsfaktorn ___.', answer: '1,25', acceptedAnswers: ['1.25'], hint: '1 + p/100', solution: '1 + 25/100 = 1 + 0,25 = 1,25', basedOn: '' },
        { type: 'open', prompt: 'Förklara med egna ord skillnaden mellan procent och procentenheter.', answer: 'Procentenheter är den direkta skillnaden mellan två procentsatser (20 % → 25 % = 5 procentenheter). Procent beskriver den relativa förändringen (från 20 % till 25 % är en ökning med 25 %).', hint: 'Tänk på när räntan går från 2 % till 3 %.', solution: 'Från 2 % till 3 % är en ökning med 1 procentenhet, men en ökning med 50 % (1/2 = 0,5).', basedOn: '' },
      ] },
      summary: {
        overview: 'Procent betyder hundradelar och används för att jämföra andelar och beskriva förändringar. Det viktigaste är att kunna hitta delen, det hela och procentsatsen, och att räkna med förändringsfaktor.',
        sections: [
          { heading: 'Grunderna', points: ['1 % = 1/100 = 0,01', 'Byt mellan bråk, decimaltal och procent: 3/4 = 0,75 = 75 %'] },
          { heading: 'Tre viktiga formler', points: ['Andelen = delen / det hela', 'Delen = procentsatsen · det hela', 'Det hela = delen / procentsatsen'] },
          { heading: 'Förändringsfaktor', points: ['Ökning med p %: multiplicera med 1 + p/100', 'Minskning med p %: multiplicera med 1 − p/100', 'Flera förändringar efter varandra: multiplicera faktorerna'] },
        ],
        glossary: [
          { term: 'Procent', definition: 'Hundradelar, "per hundra".' },
          { term: 'Andel', definition: 'Hur stor del något är av det hela.' },
          { term: 'Det hela', definition: 'Det totala värdet som andelen räknas på.' },
          { term: 'Förändringsfaktor', definition: 'Talet du multiplicerar med vid en procentuell förändring.' },
          { term: 'Procentenhet', definition: 'Skillnaden mellan två procentsatser.' },
          { term: 'Moms', definition: 'Skatt som läggs på priset, ofta 25 %.' },
        ],
        tips: ['Skriv om procentsatsen som decimaltal innan du räknar.', 'Kontrollera rimligheten: ska svaret bli större eller mindre än det hela?', 'Öva på rea-uppgifter – de kommer ofta på prov.'],
      },
      chat: '**Demoläge** – lägg till din Google API-nyckel i Inställningar så svarar jag på riktigt om just din bok.\n\nSå här brukar jag förklara procent:\n- Procent betyder *per hundra*.\n- **Delen = procentsatsen · det hela**, t.ex. 30 % av 250 kr = 0,30 · 250 = 75 kr.\n- Vid rea multiplicerar du med förändringsfaktorn, t.ex. 25 % rabatt → · 0,75.',
    },

    en: {
      meta: {
        title: 'Percentages', subject: 'Maths', level: 'Grade 7',
        description: 'Chapter 2 of my maths book: percentages, proportions, sales and VAT.',
        goal: 'I want to calculate percentages quickly and solve problems about discounts and price increases.',
      },
      analysis: {
        title: 'Percentages', subject: 'Maths', emoji: '📊', bookLanguage: 'English',
        summary: 'This chapter explains what a percentage is and how to find the part, the whole and the percentage. You also learn to use multipliers when prices go up or down, for example in sales and with VAT.',
        topics: ['Percent as a proportion', 'Part, whole and percentage', 'Percentage increase and decrease', 'Multipliers', 'Discounts and VAT'],
        keyFacts: [
          '1 % means one hundredth: 1/100 = 0.01',
          'Proportion = part / whole',
          'Part = percentage × whole',
          'Whole = part / percentage',
          'An increase of 20 % gives the multiplier 1.20',
          'A decrease of 15 % gives the multiplier 0.85',
          'New value = old value × multiplier',
        ],
        content: '2.1 What is a percentage?\nPercent means "per hundred". 1 % = 1/100 = 0.01.\nExample: 0.35 = 35/100 = 35 %. 3/4 = 0.75 = 75 %.\n\n2.2 Part, whole and percentage\nProportion (percentage) = part / whole\nExample: 9 of 25 pupils have a cat. 9/25 = 0.36 = 36 %.\nPart = percentage × whole\nExample: 30 % of £250 = 0.30 × 250 = £75.\n\n2.3 Multipliers\nIncrease by p %: multiplier = 1 + p/100. Decrease by p %: 1 − p/100.\nExample: A jacket costs £80 and is reduced by 25 %. 80 × 0.75 = £60.\nVAT 20 %: price without VAT × 1.20 = price with VAT.',
        exercises: [
          { label: '2.1', instruction: 'Write as a percentage: a) 0.35  b) 3/4', kind: 'calculation', answer: 'a) 35 %  b) 75 %' },
          { label: '2.4', instruction: 'What is 30 % of £250?', kind: 'calculation', answer: '£75' },
          { label: '2.7', instruction: 'A jacket costs £80. The price is reduced by 25 %. What is the new price?', kind: 'calculation', answer: '£60' },
          { label: '2.9', instruction: 'In a class of 25 pupils, 9 have a cat. What percentage have a cat?', kind: 'calculation', answer: '36 %' },
          { label: '2.12', instruction: 'Explain why an increase of 10 % followed by a decrease of 10 % does not give the original price.', kind: 'explain', answer: '' },
        ],
      },
      quiz: { questions: [
        { question: 'What does 1 % mean?', options: ['One tenth', 'One hundredth', 'One thousandth', 'One whole'], correctIndex: 1, explanation: 'Percent means "per hundred", so 1 % = 1/100 = 0.01.' },
        { question: 'What is 20 % of £150?', options: ['£20', '£30', '£35', '£130'], correctIndex: 1, explanation: '0.20 × 150 = £30.' },
        { question: 'Which number equals 3/4?', options: ['34 %', '43 %', '75 %', '0.34'], correctIndex: 2, explanation: '3/4 = 0.75 = 75 %.' },
        { question: 'A price increases by 12 %. What is the multiplier?', options: ['0.12', '0.88', '1.12', '12'], correctIndex: 2, explanation: 'For an increase the multiplier is 1 + 0.12 = 1.12.' },
        { question: 'A jumper costs £40 and has a 30 % discount. What is the new price?', options: ['£12', '£28', '£30', '£37'], correctIndex: 1, explanation: '40 × 0.70 = £28.' },
        { question: '8 out of 40 pupils cycle to school. What proportion is that?', options: ['8 %', '20 %', '32 %', '40 %'], correctIndex: 1, explanation: '8/40 = 0.2 = 20 %.' },
      ] },
      flashcards: { cards: [
        { front: 'What does percent mean?', back: '"Per hundred". 1 % = 1/100 = 0.01', hint: 'Latin: per centum' },
        { front: 'Proportion', back: 'The part divided by the whole', hint: 'part / whole' },
        { front: 'Formula for the part', back: 'Part = percentage × whole', hint: '' },
        { front: 'Formula for the whole', back: 'Whole = part / percentage', hint: '' },
        { front: 'Multiplier for an increase of p %', back: '1 + p/100, e.g. +20 % → 1.20', hint: 'Bigger than 1' },
        { front: 'Multiplier for a decrease of p %', back: '1 − p/100, e.g. −15 % → 0.85', hint: 'Smaller than 1' },
        { front: 'VAT at 20 %', back: 'Price with VAT = price without VAT × 1.20', hint: '' },
        { front: 'Percentage point', back: 'The difference between two percentages, e.g. 20 % → 25 % is 5 percentage points', hint: 'Not the same as percent' },
      ] },
      practice: { exercises: [
        { type: 'numeric', prompt: 'What is 40 % of £350?', answer: '140', unit: '£', tolerance: 0, hint: 'Write 40 % as a decimal and multiply by the whole.', solution: '40 % = 0.40\n0.40 × 350 = 140\nAnswer: £140', basedOn: '2.4' },
        { type: 'numeric', prompt: 'In a class of 30 pupils, 12 play football. What percentage play football?', answer: '40', unit: '%', tolerance: 0, hint: 'Proportion = part / whole.', solution: '12 / 30 = 0.4\n0.4 = 40 %\nAnswer: 40 %', basedOn: '2.9' },
        { type: 'numeric', prompt: 'A bike costs £450. The price is reduced by 20 %. What is the new price?', answer: '360', unit: '£', tolerance: 0, hint: 'Which multiplier do you use for a 20 % decrease?', solution: 'Multiplier: 1 − 0.20 = 0.80\n450 × 0.80 = 360\nAnswer: £360', basedOn: '2.7' },
        { type: 'multiple_choice', prompt: 'Write 0.07 as a percentage.', options: ['0.07 %', '0.7 %', '7 %', '70 %'], correctIndex: 2, answer: '7 %', hint: 'Multiply by 100.', solution: '0.07 × 100 = 7\nAnswer: 7 %', basedOn: '2.1' },
        { type: 'true_false', prompt: 'If a price first increases by 10 % and then decreases by 10 %, it ends up at the original price.', answer: 'false', hint: 'Try it with a price of £100.', solution: '100 × 1.10 = £110\n110 × 0.90 = £99\nThe price ends up lower, because the decrease is taken from the higher price.', basedOn: '2.12' },
        { type: 'fill_blank', prompt: 'For an increase of 25 % the multiplier is ___.', answer: '1.25', acceptedAnswers: ['1,25'], hint: '1 + p/100', solution: '1 + 25/100 = 1 + 0.25 = 1.25', basedOn: '' },
        { type: 'open', prompt: 'Explain in your own words the difference between percent and percentage points.', answer: 'Percentage points are the direct difference between two percentages (20 % → 25 % = 5 percentage points). Percent describes the relative change (from 20 % to 25 % is an increase of 25 %).', hint: 'Think about an interest rate going from 2 % to 3 %.', solution: 'From 2 % to 3 % is an increase of 1 percentage point, but an increase of 50 % (1/2 = 0.5).', basedOn: '' },
      ] },
      summary: {
        overview: 'Percent means hundredths and is used to compare proportions and describe changes. The key skills are finding the part, the whole and the percentage, and using multipliers.',
        sections: [
          { heading: 'The basics', points: ['1 % = 1/100 = 0.01', 'Switch between fractions, decimals and percentages: 3/4 = 0.75 = 75 %'] },
          { heading: 'Three key formulas', points: ['Proportion = part / whole', 'Part = percentage × whole', 'Whole = part / percentage'] },
          { heading: 'Multipliers', points: ['Increase by p %: multiply by 1 + p/100', 'Decrease by p %: multiply by 1 − p/100', 'Several changes in a row: multiply the multipliers'] },
        ],
        glossary: [
          { term: 'Percent', definition: 'Hundredths, "per hundred".' },
          { term: 'Proportion', definition: 'How big a part something is of the whole.' },
          { term: 'Whole', definition: 'The total value the proportion is based on.' },
          { term: 'Multiplier', definition: 'The number you multiply by for a percentage change.' },
          { term: 'Percentage point', definition: 'The difference between two percentages.' },
          { term: 'VAT', definition: 'A tax added to prices, often 20 %.' },
        ],
        tips: ['Write the percentage as a decimal before you calculate.', 'Check if your answer is reasonable: should it be bigger or smaller than the whole?', 'Practise discount problems – they often come up in tests.'],
      },
      chat: '**Demo mode** – add your Google API key in Settings and I will answer properly about your own book.\n\nThis is how I usually explain percentages:\n- Percent means *per hundred*.\n- **Part = percentage × whole**, e.g. 30 % of £250 = 0.30 × 250 = £75.\n- For a sale, multiply by the multiplier, e.g. 25 % off → × 0.75.',
    },
  };

  // English ↔ Swedish technology vocabulary (the example the "Glosor" mode is built around)
  const TECH = [
    ['artificial', 'artificiell', 'Artificial light is not from the sun.'],
    ['intelligence', 'intelligens', 'Artificial intelligence can recognise faces.'],
    ['computer', 'dator', 'I do my homework on the computer.'],
    ['screen', 'skärm', 'The screen is too bright.'],
    ['keyboard', 'tangentbord', 'My keyboard has a broken key.'],
    ['device', 'enhet, apparat', 'Turn off every device before bed.'],
    ['research', 'forskning', 'Scientists do research on new medicine.'],
    ['development', 'utveckling', 'The development of phones has been fast.'],
    ['knowledge', 'kunskap', 'Knowledge is power.'],
    ['to improve', 'att förbättra', 'I want to improve my English.'],
    ['reliable', 'pålitlig', 'This old car is very reliable.'],
    ['network', 'nätverk', 'The school network is down today.'],
  ];
  const TECH_MORE = [
    ['software', 'programvara, mjukvara', 'You need to install new software.'],
    ['algorithm', 'algoritm', 'The algorithm decides what videos you see.'],
    ['memory', 'minne', 'My phone is running out of memory.'],
    ['battery', 'batteri', 'The battery lasts all day.'],
    ['update', 'uppdatering', 'There is a new update for the app.'],
    ['password', 'lösenord', 'Never share your password.'],
    ['to download', 'att ladda ner', 'Can I download the file?'],
    ['wireless', 'trådlös', 'The headphones are wireless.'],
    ['robot', 'robot', 'The robot cleans the floor.'],
    ['to invent', 'att uppfinna', 'Who invented the telephone?'],
    ['data', 'data, uppgifter', 'The app collects a lot of data.'],
    ['screenshot', 'skärmdump', 'Send me a screenshot of the error.'],
  ];
  const WORDS = {
    sv: { title: 'Engelska glosor – Teknik', subject: 'Engelska', level: 'Åk 8', from: 'Engelska', to: 'Svenska',
      summary: 'Glosor om teknik och artificiell intelligens från kapitel 5.', goal: 'Kunna alla glosor till glosförhöret på fredag.' },
    en: { title: 'Swedish words – Technology', subject: 'Swedish', level: 'Grade 8', from: 'English', to: 'Swedish',
      summary: 'Technology and artificial intelligence vocabulary from chapter 5.', goal: 'Know all the words for Friday\'s vocabulary test.' },
  };
  const toPairs = (list) => list.map(([term, translation, example]) => ({ term, translation, example }));

  const data = () => DATA[SQ.store.settings.lang] || DATA.en;
  const words = () => WORDS[SQ.store.settings.lang] || WORDS.en;
  const copy = (x) => JSON.parse(JSON.stringify(x));

  function delay(ms, signal) {
    return new Promise((resolve, reject) => {
      const id = setTimeout(resolve, ms);
      if (signal) signal.addEventListener('abort', () => { clearTimeout(id); reject(new DOMException('Aborted', 'AbortError')); }, { once: true });
    });
  }

  SQ.demo = {
    delay,

    async analyze(input, signal) {
      await delay(1800, signal);
      if ((input.images || []).some((im) => im.type === 'words')) {
        const w = words();
        return { title: w.title, subject: w.subject, emoji: '🔤', bookLanguage: 'English', summary: w.summary, topics: [], keyFacts: [], content: '', exercises: [],
          vocabFrom: w.from, vocabTo: w.to, vocabulary: toPairs(TECH).map(({ term, translation }) => ({ term, translation })) };
      }
      return { ...copy(data().analysis), vocabulary: [] };
    },

    /** Demo "invent more words": returns words the set does not have yet. */
    async words(set, signal) {
      await delay(1100, signal);
      const have = new Set(((set.words && set.words.pairs) || []).map((p) => p.term.toLowerCase()));
      const w = words();
      const pick = [...TECH, ...TECH_MORE].filter(([term]) => !have.has(term)).slice(0, 8);
      return { from: w.from, to: w.to, pairs: toPairs(pick) };
    },

    async get(kind, signal) {
      await delay(1100, signal);
      return copy(data()[kind]);
    },

    async chat(message, signal) {
      await delay(900, signal);
      return data().chat;
    },

    /** A complete, ready-to-use study set built from the demo content. */
    createExampleSet(kind) {
      const now = Date.now();
      if (kind === 'words') {
        const w = words();
        return SQ.store.normalize({
          id: SQ.ui.uid(), createdAt: now, updatedAt: now, example: true,
          title: w.title, subject: w.subject, level: w.level, description: '', goal: w.goal, emoji: '🔤',
          analysis: { title: w.title, subject: w.subject, summary: w.summary, topics: [], keyFacts: [], content: '', exercises: [] },
          words: { from: w.from, to: w.to, dir: 'ab', pairs: toPairs(TECH).map((p) => ({ id: SQ.ui.uid(), ...p, box: 1 })) },
          thumbs: [], pageTypes: [], imageCount: 0,
          quiz: null, flashcards: null, practice: null, summary: null, chat: [],
        });
      }
      const d = copy(data());
      return SQ.store.normalize({
        id: SQ.ui.uid(),
        createdAt: now, updatedAt: now,
        example: true,
        title: d.meta.title, subject: d.meta.subject, level: d.meta.level,
        description: d.meta.description, goal: d.meta.goal,
        emoji: d.analysis.emoji,
        analysis: d.analysis,
        thumbs: [], pageTypes: [], imageCount: 0,
        quiz: { ...SQ.ai.clean.quiz(d.quiz), generatedAt: now },
        flashcards: { ...SQ.ai.clean.flashcards(d.flashcards), generatedAt: now },
        practice: { ...SQ.ai.clean.practice(d.practice), generatedAt: now },
        summary: { ...SQ.ai.clean.summary(d.summary), generatedAt: now },
        chat: [],
      });
    },
  };
})(window.SQ);
