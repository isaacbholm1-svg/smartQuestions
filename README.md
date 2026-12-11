# SmartQuestions

<img src="assets/logo.svg" width="72" align="right" alt="SmartQuestions logo">

**🇸🇪 Fota din lärobok och gör om den till quiz, flashcards och uppgifter – med Google Gemini.**
**🇬🇧 Take photos of your textbook and turn them into quizzes, flashcards and exercises – with Google Gemini.**

![SmartQuestions dashboard](docs/dashboard.png)

---

## 🇸🇪 Svenska

### Vad kan appen?
- 📸 **Fota boken** – ta foton direkt med mobilkameran eller ladda upp bilder (upp till 10 sidor). Markera varje sida som *Fakta*, *Uppgifter* eller *Auto*.
- ✍️ **Beskriv** vad som finns i boken och vad du vill lära dig – eller hoppa över fotona och beskriv bara ett ämne.
- 🎯 **Quiz** – flervalsfrågor med förklaringar, poäng och genomgång av dina fel.
- 🃏 **Flashcards** – vändkort med ledtrådar och repetition av de kort du inte kan (Leitner-lådor).
- ✏️ **Öva på uppgifter** – AI:n läser bokens uppgifter och skapar *nya, liknande* uppgifter med andra siffror. Interaktiva svar: tal (med `3,5` eller `3.5`), flerval, sant/falskt, lucktext, kortsvar och förklaringsuppgifter som AI:n rättar. Ledtrådar, steg-för-steg-lösningar och "Försök igen".
- 🔤 **Glosor** – fota en glosa-lista eller klistra in den (`artificial artificiell`, `intelligence intelligens` på raden under, eller `ord - översättning`). Öva med glosekort, skrivförhör (förlåter små stavfel och saknat "att"), flerval och "Para ihop" mot klockan. Uppläsning av orden, valfri riktning och "Öva på de jag missade". AI:n kan hitta på fler glosor som passar temat.
- 💡 **Hitta på nya frågor** – välj *Nära boken*, *Blandat* eller *Hitta på nya*. Appen kommer ihåg vilka frågor du redan haft och upprepar dem aldrig. Knappen "Fortsätt – nya frågor" skapar en ny omgång direkt.
- 🖨️ **PDF-skaparen** – gör egna utskrifter: *Studieblad*, *Övningsprov* med facit, *Glosförhör*, *Flashcards att klippa ut* (dubbelsidigt) eller *Allt*. Välj och sortera delar, rubrik, namn-/datumrader, poängrutor, facit sist/under frågan/inget, svarsrader (linjer, rutor eller ruta), färg eller svartvitt, typsnitt, textstorlek, A4/Letter och marginaler – med förhandsvisning direkt.
- 📋 **Provläge** – blandat prov från quiz, uppgifter och glosor på en sida, med valfri tidtagning och betyg A–F.
- 🏠 **Ny design** – sidomeny på datorn, översikt med statistik, aktivitetskarta, "Fortsätt där du slutade", sök, fästa uppsättningar, egen emoji och färg per uppsättning, anteckningar och kunskapsmätare.
- 🔥 **Streak** – se hur många dagar i rad du pluggat.
- 📝 **Sammanfattning** – det viktigaste, ordlista och plugg-tips. Går att skriva ut.
- 💬 **Fråga boken** – chatta med en AI-lärare om just ditt material.
- 🌍 **Svenska och engelska** (lätt att lägga till fler språk), plus val av språk på frågorna – t.ex. "Samma som boken" när du pluggar ett främmande språk.
- 🎨 **Anpassning** – ljust/mörkt tema, egen färg, textstorlek, ditt namn, animationer av/på, standardantal och svårighet, val av AI-modell.
- 💾 Allt sparas **lokalt** i webbläsaren. Exportera/importera säkerhetskopior.
- 🧪 **Demoläge** utan API-nyckel, och ett färdigt exempel att prova.

### Kom igång
1. Skaffa en gratis API-nyckel på **https://aistudio.google.com/apikey**.
2. Öppna appen (se nedan) – en guide hjälper dig att välja språk, klistra in nyckeln och välja färg.

### Köra appen
Appen är vanlig HTML/CSS/JavaScript – ingen installation eller byggsteg behövs.

- **Enklast:** dubbelklicka på `index.html`.
- **Lokal server (rekommenderas för mobil i samma nätverk):**
  ```bash
  python3 -m http.server 8000
  # öppna http://localhost:8000
  ```
- **Publicera gratis med GitHub Pages:** *Settings → Pages → Deploy from a branch → `main` / root*. Öppna sedan sidan i mobilen och välj "Lägg till på hemskärmen" – då fungerar den som en app.

### Integritet
API-nyckeln och dina studieuppsättningar sparas bara i din webbläsare. Fotona skickas bara till Google Gemini när du skapar material.

---

## 🇬🇧 English

### Features
- 📸 **Photograph the book** with the phone camera or upload images (up to 10 pages). Mark each page as *Facts*, *Exercises* or *Auto*.
- ✍️ **Describe** what's in the book and what you want to learn – or skip the photos and just describe a topic.
- 🎯 **Quiz** – multiple choice with explanations, scoring and a review of your mistakes.
- 🃏 **Flashcards** – flip cards with hints and spaced repetition of the cards you don't know yet.
- ✏️ **Practise exercises** – the AI reads the book's exercises and creates *new, similar* ones with different numbers. Interactive answers: numbers (accepts `3,5` and `3.5`), multiple choice, true/false, fill in the blank, short answer and open "explain" questions graded by the AI. Hints, step-by-step solutions and "Try again".
- 🔤 **Word lists (glosor)** – photograph a vocabulary list or paste it (`artificial artificiell`, `intelligence intelligens` on the next line, or `word - translation`). Practise with flashcards, a writing test (forgives small typos and a missing "to"/"att"), multiple choice and a timed matching game. Read-aloud pronunciation, choice of direction and "practise the ones I missed". The AI can invent more words that fit the theme.
- 💡 **Invent new questions** – choose *Close to the book*, *Mixed* or *Invent new*. The app remembers the questions you already had and never repeats them. "Keep going – new questions" starts a fresh round straight away.
- 🖨️ **PDF maker** – build your own printouts: *Study sheet*, *Practice test* with answer key, *Word test*, *Cut-out flashcards* (double-sided) or *Everything*. Pick and reorder sections, title, name/date lines, point boxes, answer key at the end/inline/none, answer space (lines, squares or box), colour or black & white, font, text size, A4/Letter and margins – with a live preview.
- 📋 **Test mode** – a mixed test from quiz, exercises and words on one page, with an optional timer and an A–F grade.
- 🏠 **New design** – desktop sidebar, dashboard with stats, activity heatmap, "Continue where you left off", search, pinned sets, custom emoji and colour per set, notes and a mastery meter.
- 🔥 **Streak** – how many days in a row you've studied.
- 📝 **Summary** – key points, glossary and study tips. Printable.
- 💬 **Ask the book** – chat with an AI tutor about your material.
- 🌍 **Swedish and English** UI (easy to add more), plus a separate setting for the language of the generated material.
- 🎨 **Customisation** – light/dark theme, accent colour, text size, your name, animations, default count and difficulty, AI model picker.
- 💾 Everything is stored **locally** in the browser, with export/import backups.
- 🧪 **Demo mode** without an API key, plus a ready-made example set.

### Getting started
1. Get a free API key at **https://aistudio.google.com/apikey**.
2. Open the app – a setup wizard walks you through language, API key and colours.

### Running
Plain HTML/CSS/JavaScript, no build step:
```bash
python3 -m http.server 8000   # then open http://localhost:8000
```
Or just open `index.html`, or host it for free on GitHub Pages (*Settings → Pages → Deploy from a branch*). On a phone, "Add to Home Screen" installs it like an app.

---

## Project structure
```
index.html            App shell
css/styles.css        All styles (light/dark themes, mobile layout)
js/i18n.js            Translations (sv, en) – add languages here
js/ui.js              Icons, toasts, dialogs, image compression, confetti
js/storage.js         Settings + study sets (localStorage), photos (IndexedDB)
js/gemini.js          Google Gemini API client, prompts, JSON schemas, answer checking
js/demo.js            Demo/example content
js/words.js           Word-list parsing, lenient answer checking, pronunciation
js/views/*.js         Screens: setup, home, create, set, modes (quiz/flashcards/practice/summary/chat), words, exam, pdf, settings
js/app.js             Router, theme, navigation
assets/               Logo and app icons
manifest.webmanifest, sw.js   Installable app + offline shell
```

### Adding a language
Copy the `en` block in `js/i18n.js`, translate the values, add it to `dict` and to `SQ.i18n.langs`, and add the language name in `LANG_NAMES` in `js/gemini.js`.

<p align="center"><img src="docs/pdf.png" width="49%" alt="PDF maker"> <img src="docs/exam.png" width="49%" alt="Test mode"></p>
<p align="center"><img src="docs/set.png" width="49%" alt="Study set"> <img src="docs/mobile.png" width="24%" alt="Mobile"></p>
<p align="center"><img src="docs/quiz.png" width="49%" alt="Quiz"> <img src="docs/flashcards.png" width="49%" alt="Flashcards"></p>
