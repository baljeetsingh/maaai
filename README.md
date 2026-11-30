# MAAai

**Speak in your own language. MAAai guides you through any app, one step at a time.**

Many people in India get stuck on apps: older adults, first time smartphone users, anyone trying a new app.
They don't know which button to press. They call a son or daughter, or hand their phone (and OTP) to a stranger.

With MAAai, they tap a purple bubble and say what they want, like *"Mujhe pension ka form bharna hai"*.
MAAai answers in the same language, circles the exact button in orange, and goes one step at a time.
For forms, the user **speaks the answers** (name, date of birth, phone number). MAAai fills the box and reads it back.

Theme: **Everyday access for all**. Built for the India Runs on Voice hackathon by Wispr, Round 2.

## Run it (one command)

```bash
docker compose up --build
```

Open **http://localhost:3000** in **Chrome** and allow the microphone.

- No keys are needed. The app starts and works with no `.env` file.
- Without a key, MAAai uses the browser's own speech recognition (best in Chrome).
- **The natural voice works without a key for all built-in lines.** Every fixed line is pre-recorded in English, Hinglish, Hindi and Gujarati (`public/voice/`), so it plays even on the static site.
- With an OpenAI key, MAAai uses **OpenAI Whisper** to listen and the **natural OpenAI voice** (`gpt-4o-mini-tts`) for lines with your own words in them, like your name. Without a key, those parts use the best voice on the device.
- Hindi and Hinglish are spoken from Devanagari, with numbers said the Indian way, so they sound like a real Hindi speaker. See `docs/voice-options.md`.

| Variable | Needed? | What it turns on |
|---|---|---|
| `OPENAI_API_KEY` | Optional | Whisper speech to text, and the natural voice for lines with your own words |
| `OPENAI_TTS_VOICE` | Optional | One OpenAI voice for all languages. Default: shimmer for Hindi, Hinglish and Gujarati; coral for English |

### Optional: turn on Whisper and the natural voice

```bash
cp .env.example .env
# put your key in .env: OPENAI_API_KEY=sk-...
docker compose up --build
```

The badge at the top shows which voice mode is on. If the key is not set, it says so.

### Record the built-in lines again

After you change a line in `public/js/tasks.js`, record it again (needs a key and ffmpeg):

```bash
node --env-file=.env scripts/record-voices.js
```

It only records lines that are new or changed, and removes clips for lines that are gone. `--dry-run` shows the count first.

### Without Docker

```bash
npm install
npm start
```

## Live hosting (Netlify or Vercel)

### Netlify

- `netlify.toml` serves `public/` as a static site. There is no build step.
- `netlify/functions/config.mjs` and `transcribe.mjs` answer `/api/config` and `/api/transcribe`. They reuse `lib/whisper.js`.
- Add `OPENAI_API_KEY` in the Netlify site settings to turn on Whisper and the natural voice. Without it, the browser voice is used.

### Test the Netlify setup on your own computer

Run this before any deploy. It serves the site and the two functions the same way Netlify does:

```bash
netlify dev --framework '#static' --dir public --functions netlify/functions --port 8888
```

Then open http://localhost:8888 in Chrome. Note: Netlify's AI Gateway adds its own `OPENAI_API_KEY` to functions. MAAai ignores that key, so the page should say "browser speech" unless you set your own key. If Whisper ever fails, MAAai switches to the browser voice and asks again.

### Vercel

The same code also runs on Vercel with no server to manage:

- `public/` is served as a static site (`vercel.json`).
- `api/config.js` and `api/transcribe.js` are small Vercel functions. They reuse `lib/whisper.js`.
- Add `OPENAI_API_KEY` in the Vercel project settings to turn on Whisper and the natural voice. Without it, the browser voice is used.

The page also works under a sub-path, like `sucharia.com/maaai`, through a rewrite on the host site. To check this locally:

```bash
node scripts/subpath-preview.js
```

Then open http://localhost:3100/maaai

## What to try

The demo phone has three apps. Tap the purple **M**, then speak.

| Say this | What happens |
|---|---|
| "Mujhe pension ka form bharna hai" | **Main flow.** Confirm, open Pension Seva, then speak your name, date of birth and phone number. MAAai fills each box and reads it back. You type the OTP yourself. MAAai sends the form after a clear "haan". |
| "मुझे पेंशन का फॉर्म भरना है" | Same flow, all replies in Hindi. |
| "Station ke liye gaadi book karni hai" | Ride booking. MAAai fills in the place, reads out the fare and waits for a clear yes before booking. |
| "Make the letters bigger" | Guides through Settings, Display, Font size. No confirm step because the request is clear and has no money in it. |

No mic? The side panel has lines you can tap to "say", and a box to type in.

### Things you can say at any time

| Say | MAAai does |
|---|---|
| "phir se" / "repeat" | Says the step again, slower |
| "kahan hai?" / "where?" | Says where the button is and makes the circle bigger |
| "dheere" / "slow" | Speaks slower from now on |
| "peeche" / "go back" | Shows the back arrow |
| "ruko" / "stop" | Stops talking at once and clears the screen |

## When things go wrong

| Problem | What MAAai does |
|---|---|
| Silence for 6 seconds | "Main sun rahi hoon, aaram se boliye." After 3 silences it stops and waits for a tap. |
| Noisy room | Measures background noise. Says "Yahan thoda shor hai..." and shows a typing box. |
| Low confidence | Reads back what it heard and asks "Sahi hai?" |
| Not understood twice | Never asks a third time. Shows 3 big task cards plus a typing box. |
| Field not understood twice | Circles the box and asks the user to type it. |
| User says "No" to a read back | Clears the box and asks again. |
| Wrong tap (opens another page) | "Ye doosra page khul gaya. Koi baat nahin." Circles the back arrow, then carries on from the right screen. |
| Opens a different app | Circles the home button. |
| No tap for 12 seconds | Repeats the step. At 24 seconds it pauses kindly. |
| Wrong OTP | "Code sahi nahin hai." Goes back to the code box. |
| No internet / speech service down | "Internet nahin chal raha." Red dot on the bubble. |
| Mic blocked | Asks for mic permission and offers typing. |
| "Someone is asking for my OTP" | Scam warning: banks never ask for your OTP. |
| OTP screen | MAAai never fills or reads the OTP. A "MAAai is not looking" badge shows. |
| Money | Reads the amount and who gets it, and waits for a clear yes. |

## How it works

```
Mic ──► Whisper (server, if key set) or browser speech ──► text + confidence
                                                              │
                         parse.js: language, task, yes/no, names, dates, numbers
                                                              │
                         guide.js: state machine, steps, error paths
                                                              │
        phone.js: mock apps ◄── orange ring + caption ──► speechSynthesis (hi-IN / en-IN)
```

- `server.js`: Express. Serves the page, `/api/config`, `/api/transcribe` (Whisper proxy) and `/api/speak` (natural voice). The key never reaches the browser.
- `lib/whisper.js`: Whisper call and confidence signals (`avg_logprob`, `no_speech_prob`).
- `lib/tts.js`: natural voice request (warm, slow, Indian accent) for OpenAI text to speech.
- `public/js/parse.js`: pure parsing for Indian English, Hindi and Hinglish (spoken dates like "dus March unnees sau saath", phone numbers like "nau aath...", "double five").
- `public/js/tasks.js`: everything MAAai says, in 3 languages, plus the task steps.
- `public/js/guide.js`: the voice flow and error handling.
- `public/js/voice.js`: recording, silence and noise detection, speech in and out.
- `public/js/phone.js`: the demo phone and its three apps.
- `public/js/a11y.js`: builds an accessibility tree of the screen (role, label, clickable, position), like Android's AccessibilityService. Secret fields are flagged and their values are never included.

### What MAAai sees

The side panel shows the live **accessibility tree**: every button and box on the phone screen, with its role, label and position. The current target is marked. Open "What the AI model would receive" to see the exact JSON (goal, language, step history and screen nodes) the full product sends to the model for each step. The OTP shows as `[hidden]`.

In this prototype the task steps are written by hand, and MAAai finds each step's target in the tree. In the full Android product, the tree comes from the AccessibilityService and an AI model picks the target, so it works on any app.

## Tests

```bash
npm test
```

Covers language detection, task matching, yes/no, scam phrases, spoken phone numbers and dates, names, and the Whisper response handling.

## Limits of this prototype

- The apps are mock apps inside a demo phone, and the steps are written by hand. The real product is an Android overlay that reads any app's accessibility tree and lets an AI model choose the step.
- Speech quality depends on the browser or Whisper. Gujarati and other languages are a stretch goal.
- The microphone only works on `localhost` or `https`.

## License

MIT
