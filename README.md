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
| Styling and motion | Tailwind CSS, Framer Motion, Locomotive Scroll |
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

## Emotional Garden

Open `/garden?lang=en` or `/garden?demo=true&lang=uk`. The demo renders 36 fictional records in memory. Editing or deleting them does not write to your journal. Language, weather, animation and theme preferences belong to the browser.

![Day garden](docs/garden/day.png)

[Rain](docs/garden/rain.png) · [Night](docs/garden/night.png) · [Phone](docs/garden/size390.png) · [Memory](docs/garden/details.png)

### Using the island

Choose a mood in the tracker, save and select **Plant this memory**. You can also start at the central sprout. Choose a feeling and override its proposed species before planting. The book opens the journal with keyboard access to every record, the pier opens guided breathing, the tree opens the overview and the lantern toggles day/night. Removing a plant leaves its entry intact. Deleting a memory removes both. Planting older entries requires confirmation.

### Renderer and resources

React mounts one island at a time. CSS crops two transparent PNG atlases into semantic buttons. A 768 × 512 Canvas 2D overlay draws weather at up to 30 updates per second and pauses in hidden tabs. The renderer needs no WebGL or WebGPU. Reduced motion disables continuous movement. The three original images total about 7.2 MB, requested only by the garden. See [artwork and permissions](public/garden/ASSETS.md). Set new crop rectangles in `Sprites.tsx` before changing sheet dimensions.

The journal uses the Zustand store with a single localStorage write per update. Schema v1 gives legacy records deterministic IDs and adds optional emotion and plant fields. Reads alone never rewrite history. Plant records contain the species, creation date and slot, with 12 slots per island. Growth is evaluated at 0, 1, 3 and 7 days since planting. Historical planting uses the original record date. Species, mappings, root coordinates and seed logic are in `src/garden/model.ts`. Extend the species list, atlas and matching localized flower names together. Keep emotion, feeling and example order aligned across all four languages. Update reference count validation in `cache.ts` if adding categories.

### Optional local suggestions

After confirmation a dedicated worker loads [Xenova multilingual E5 small](https://huggingface.co/Xenova/multilingual-e5-small) with Transformers.js and WASM. The q8 weights and tokenizer total about 135 MB, plus runtime files including up to 27 MB of WASM before compression. Hugging Face receives file requests, never the journal text. The [upstream model](https://huggingface.co/intfloat/multilingual-e5-small) is MIT licensed. Weights are not redistributed here.

The worker compares normalized, mean-pooled query embeddings against 12 localized examples. Results are approximate themes, not probabilities or diagnoses. Short, negated or close matches may return no suggestions. The model cache uses Cache Storage and the reference vectors use IndexedDB. Private vectors are never persisted. The clear-cache action removes both garden caches. Set `VITE_GARDEN_AI=off` before building to hide model controls. The garden remains usable manually if downloads fail. This is not an offline-first app.

Use a current browser with native dialog, Web Workers, secure-context UUIDs and WASM. The supported test target here is desktop Chrome. Vercel rewrites support history navigation. Other hosts need an index.html fallback for application routes.

## Checks

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Install Chromium once with
`npx playwright install chromium`, then run `npm run e2e` against the built site.
Set `BROWSER_CHANNEL=chrome` to use an installed Chrome instead.

After building, `npm run evaluate` runs four synthetic examples on the real model in a separate browser profile and accepts the model download. This opt-in check is outside CI. It prints suggestions for manual review, without assigning a clinical accuracy score.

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
