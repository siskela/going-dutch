# 🧀 Going Dutch

> This repo also hosts **🥄 Eerste Hapjes**, a shared first-foods tracker, at `/hapjes/`. See [`hapjes/README.md`](hapjes/README.md).

A mobile-first, game-style app for **practical spoken Dutch**: chatting with neighbours, ordering at the café and keeping up with chatty older ladies who stop for the baby and the dog.

- Speaking practice with speech recognition (Web Speech API, `nl-NL`), forgiving scoring, and it always shows what it heard
- Listening at normal, slow and "fast mevrouw" speed (text-to-speech)
- Mini dialogues with branching replies, word-tile sentence building, WhatsApp-style writing, vocab matching, quick-fire mini-game
- XP, cheese levels, daily streak with streak freezes, random bonus cheese, stickers, outfits, a neighbourhood map and real-life missions
- Installable PWA, works offline, progress saved in `localStorage` on the device

## Use it

Open the site in **Chrome on Android**, then menu ⋮ → **Add to Home screen** (or "Install app").
Speaking exercises need Chrome; the first time you tap the mic, allow microphone access.
If the voice doesn't sound Dutch: Android Settings → System → Languages → Text-to-speech → install **Nederlands**.

Personal details (your name, baby's and dog's names, birth month, neighbourhood) are entered in the app's settings and **stay on the phone**. They're never in this repository.

## Run it locally

```bash
npm install
npm run dev        # development server
npm run build      # checks the lesson files, then builds to dist/
```

Pushing to `main` deploys to GitHub Pages automatically (see `.github/workflows/deploy.yml`).

## Add a new unit

All lesson content lives in `src/data/`, separate from the code:

| File | What's in it |
|---|---|
| `units/*.json` | One file per unit: lessons, exercises, vocab, its place on the map |
| `characters.json` | Recurring people (Mevrouw Jansen, Daan the barista…) |
| `missions.json` | Real-life missions |
| `places.json` | Planned places shown on the map as "coming soon" |
| `rewards.json` | Stickers, outfits, cheer messages |

To add a unit:

1. Copy one of the files in `src/data/units/`, e.g. to `04-supermarket.json`. Any file in that folder is loaded automatically.
2. Give it a unique `id`, the next `order` number, titles, a `place` (`id`, `name`, `nameNl`, `emoji`), `vocab` pairs and `lessons`.
3. Give every lesson a unique `id` (across all units) and a list of `exercises`.
4. Remove the place from `places.json` → `comingSoon` if it was listed there.
5. Optionally add missions to `missions.json` with `"unit": "<your unit id>"`.
6. Run `npm run check`. It validates every file and tells you exactly what's missing.

A unit opens on the map after 3 lessons of the previous unit are done.

### Exercise types

| `type` | Fields | What happens |
|---|---|---|
| `tip` | `title`, `text`, optional `nl`, `en` | A 1–2 sentence grammar or culture tip |
| `listen` | `nl`, `en`, `wrong` (English distractors), optional `who` | Hear Dutch, pick the meaning |
| `fast` | `who`, `nl`, `en`, `question`, `answer`, `wrong` | Fast mevrouw: a long, quick line, then a gist question |
| `dialogue` | `who`, `line`, `lineEn`, `options` | A character speaks, you reply. Each option: `nl`, `en`, `ok` (true/false), optional `note`, optional `reply` {`nl`,`en`} for branching. Add `"mode": "speak"` to answer out loud |
| `speak` | `nl`, `en` | Say the sentence, the mic checks it |
| `tiles` | `nl`, `en`, optional `extra` (distractor words), `note` | Build the Dutch sentence from word tiles |
| `type` | `nl`, `en` | Hear it, type it |
| `write` | `who`, `message`, `messageEn`, `task`, `answers`, optional `keywords` | WhatsApp-style reply. Accepted if close to an answer or if it contains every keyword (`"haal\|halen"` = either) |
| `match` | `pairs` (3–6 `["nl","en"]`) | Tap matching pairs |

### Personal tokens

Write these in any text and the app fills in the learner's own details:

| Token | Becomes |
|---|---|
| `{me}`, `{baby}`, `{dog}` | names |
| `{age}` / `{ageEn}` | baby's age, e.g. *drie maanden* / *three months* (from birth month) |
| `{month}` / `{monthEn}` | birth month |
| `{breed}` / `{breedEn}`, `{area}` / `{areaEn}` | dog breed, neighbourhood |
| `{ze}` `{haar}` `{hem}` | baby pronouns in Dutch: subject / possessive / object (ze/haar/haar or hij/zijn/hem) |
| `{she}` `{her}` `{herO}` | baby pronouns in English: subject / possessive / object |
| `{dze}` `{dhaar}` `{dhem}` / `{dshe}` `{dher}` `{dherO}` | the same for the dog |
| `{kind}` / `{kindEn}` | dochter or zoon / daughter or son |

Capitalise the first letter of a token to capitalise the result: `{Ze}` → *Ze*, `{Dshe}` → *She*.

## Planned units

Supermarket, daycare, huisarts (GP), baby groups, gemeente.
