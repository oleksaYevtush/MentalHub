# 🧠💙 Mental Hub

> 🫶 **You don’t have to be strong every single minute.**

Living through war is exhausting. 😮‍💨 Mental Hub is a calm corner of the internet where you can check in with yourself, notice how you’re really doing and take a slow breath. 🌿

🚀 **[Try the live demo](https://mentalhub-nine.vercel.app/)** ✨

🌍 Speaks Ukrainian 🇺🇦, English 🇬🇧, German 🇩🇪 and Polish 🇵🇱

## ✨ What you can do here

- 📝 **Check your stress level**: answer 10 questions and get a low, medium or high result with advice to match.
- 📈 **Track your mood**: rate how you feel from 1 to 5, add tags and notes, and watch your last 7 entries turn into a chart.
- 🌬️ **Breathe with a guide**: 4-7-8, box breathing or physiological sigh, with soothing animation and optional sound cues 🔔.
- 💡 **Understand what’s happening**: explore symptoms and how war affects body and mind.
- 🤫 **Feel less alone**: read about the feelings people often keep silent about.
- 🌗 **Pick your vibe**: light or dark theme, remembered for next time.
- 🔗 **Switch languages easily**: your choice is saved and shown in the URL (`?lang=en`).

## 🛠️ Tech stack

| Area | Tools |
| --- | --- |
| Core | React 18, JavaScript, Vite |
| Routing and state | React Router, Zustand |
| Styling and motion | Tailwind CSS, Framer Motion, Lenis |
| Data visualization | Recharts |
| Browser APIs | Web Audio API, localStorage |

## ⚡ Getting started

Use Node.js 24 LTS.

```bash
git clone https://github.com/oleksaYevtush/MentalHub.git
cd MentalHub
npm ci
npm run dev
```

The app runs at `http://localhost:3000`.

To create and preview a production build:

```bash
npm run build
npm run preview
```

## 🗂️ Project structure

```text
src/
├── components/   # UI, layout, home, test and tracker components
├── context/      # Language context
├── data/         # Translations and content
├── hooks/        # Custom hooks
├── pages/        # Home, Stress Test, Mood Tracker
├── store/        # Zustand stores
└── utils/        # Stress calculation, date formatting
```

## Checks

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Install Chromium once with
`npx playwright install chromium`, then run `npm run e2e` against the built site.
Set `BROWSER_CHANNEL=chrome` to use an installed Chrome instead.

## 🔒 Privacy

Anyone using the same browser profile can read the unencrypted mood history.
Use Clear history to delete it. New notes are limited to 4,000 characters.
New saves stop at a 4 MiB UTF-16 history budget or the browser quota, whichever comes first.
If storage is full, the draft stays in the form. When recovery is offered,
confirming it keeps readable entries and discards malformed rows.


Your feelings stay with you. 🤍 Mood entries are stored in your browser’s localStorage. The app has no backend for them.

## ❤️‍🩹 Disclaimer

Mental Hub is an educational self-help project. It does not provide a diagnosis and does not replace professional help. If you are in crisis or in immediate danger, contact emergency services (112 in Ukraine and the EU) or Lifeline Ukraine at 7333.

## 👩‍💻 Author

Made with 💛💙 by **Oleksandra Yevtushenko**, Frontend Developer

[GitHub](https://github.com/oleksaYevtush) · [LinkedIn](https://www.linkedin.com/in/oleksa-yevtush/) · [Portfolio](https://portfolio-oleksa-yevtush.vercel.app/)
