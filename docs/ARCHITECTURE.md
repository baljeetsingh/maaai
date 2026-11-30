# How MAAai works

This is a short tour of the code. It follows one sentence from the mic to the reply.

## The big picture

```mermaid
flowchart LR
  A[Mic] --> B{Server has a key?}
  B -- yes --> C[Whisper on the server<br/>lib/whisper.js]
  B -- no --> D[Browser speech<br/>voice.js]
  C --> E[Text + confidence]
  D --> E
  E --> F[Understand<br/>parse.js]
  F --> G[Guide engine<br/>guide.js]
  H[Phone screen<br/>phone.js] --> I[Accessibility tree<br/>a11y.js]
  I --> G
  G --> J[Orange ring + caption<br/>on the phone]
  G --> K{Server has a key?}
  K -- yes --> L[Natural voice<br/>lib/tts.js]
  K -- no --> M[Device voice<br/>speechSynthesis]
```

The same flow as plain text:

```
voice in ──► text ──► understand ──► guide engine ──► voice out
                         │               ▲    │
                         │      accessibility tree    └──► orange ring on the right button
                         │               │
                         └── language, task, yes/no, name, date, phone, scam
```

## 1. Voice in (`public/js/voice.js`, `lib/whisper.js`)

- The page asks `/api/config` which mode to use. It never sees the key.
- **With a key**, the page records audio and posts it to `/api/transcribe`. The server sends it to OpenAI Whisper and returns the text and a confidence score.
- **Without a key**, the browser's own speech recognition is used (best in Chrome).
- The mic level is measured too. This finds silence and noisy rooms.

## 2. Understand (`public/js/parse.js`)

Pure functions. Text goes in, values come out. No network, no page, no globals. The same file runs in the browser and in Node tests.

| Function | What it finds | Example |
|---|---|---|
| `detectLang` | Hindi, Hinglish or English | "Mujhe gaadi chahiye" → `hinglish` |
| `matchIntent` | The task, with a confidence | "mujhe pinshan chahiye" → `pension` (misheard, so less sure) |
| `matchCommand` | stop, back, repeat, slow, where, done | "ek baar aur" → `repeat` |
| `yesNo` | A yes or a no. "No" wins. | "haaan" → `yes`, "sahi nahi hai" → `no` |
| `isScam` | Someone asking for an OTP | "bank wale OTP maang rahe hain" → `true` |
| `checkPhone` | A 10 digit Indian mobile number, or why not | "double nau aath..." → ok. "98765" → `too_short` |
| `checkDob` | A date of birth for the pension, or why not | "31 February 1960" → `impossible_date`. "10 March 1990" → `too_young` |
| `extractName`, `extractPlace` | Name and place, without the polite words | "ji mera naam Kamla hai" → "Kamla" |
| `reasonText` | Simple words for a reason code, in 3 languages | `bad_start` → "A mobile number starts with 6, 7, 8 or 9." |

**How it copes with real speech:**

- **Misheard words.** Long keywords allow one small typo ("pensoin", "hospitel"). A "sounds like" key handles Hindi spellings ("pinshan" and "pension" sound the same; so do "stashan" and "station"). Short words like "na" are never guessed, so a "no" is never misread.
- **Long vowels.** "haaan" and "nahiii" are read as "haan" and "nahi".
- **Polite words.** "ji", "zara", "please", "bhaiya" are ignored.
- **Numbers.** Spoken digits in 3 languages, Devanagari digits (०-९), "double", "triple", "teen sau", "do hazaar", "1st", "pehli". In "98765 43210 likh do", the "do" is not read as a 2.

## 3. Guide engine (`public/js/guide.js`, `public/js/tasks.js`)

- A small state machine: idle → asking → guiding → done.
- `tasks.js` holds every line MAAai says, in 3 languages, and the steps of each task.
- Each step names a target button. The engine finds it in the accessibility tree, draws the orange ring and says the step.
- For form boxes, the person speaks the answer. The engine fills the box and reads it back.
- Money and sending need a clear "haan". A low confidence answer is read back first.

## 4. Accessibility tree (`public/js/a11y.js`)

- `snapshot()` reads the phone screen like Android's AccessibilityService: role, label, clickable, position.
- It skips anything hidden: the `hidden` attribute, `aria-hidden`, `inert`, `display: none`.
- `prune()` keeps only what a model needs, at most 80 nodes, and never a secret value.
- `findByLabel()` finds a button from words like "apply for pension".
- `toModelInput()` shows the exact JSON the full product would send to an AI model.

In this prototype the steps are written by hand. In the real Android app, the tree comes from the AccessibilityService and a model picks the next target. That way it works on any app.

## 5. Voice out (`public/js/voice.js`, `lib/tts.js`)

- **With a key**, the server turns the reply into a warm, slow, Indian accent voice (`/api/speak`).
- **Without a key**, the device voice is used (`hi-IN` or `en-IN`).
- "ruko" or "stop" cuts the voice at once.

## When things go wrong

| Problem | Where it is handled | What happens |
|---|---|---|
| Silence | `voice.js`, `guide.js` | A kind nudge. After 3 silences, it waits for a tap. |
| Noisy room | `voice.js` | Says so and shows a typing box. |
| Low confidence | `parse.js` (`confidenceLevel`), `guide.js` | Reads back what it heard and asks "Sahi hai?" |
| Not understood twice | `guide.js` | Shows 3 big task cards and a typing box. Never asks a third time. |
| Bad phone number or date | `parse.js` (`checkPhone`, `checkDob`) | A reason code, for example `too_short` or `too_young`. |
| Wrong tap | `guide.js` | "Koi baat nahin." Circles the back arrow. |
| Whisper fails or times out | `server.js`, `voice.js` | Server returns 502 or 504. The page switches to browser speech and asks again. |
| No internet | `guide.js` | Says so. Red dot on the bubble. |

## Privacy

- **The OTP is never sent anywhere.** MAAai never fills it and never reads it out. The person types it. A "MAAai is not looking" badge shows.
- In the accessibility tree, password, OTP, PIN, CVV and UPI boxes are marked `sensitive`. Their value becomes `[hidden]`. A test checks the real value never appears in the output.
- Scam check: if someone says a caller wants their OTP, MAAai warns them that banks never ask for it.
- The OpenAI key stays on the server. The page only learns whether it is set.
- Audio is only sent when a key is set. Without a key, nothing leaves the browser except to the browser's own speech service.

## Keys are optional

| Setup | Listening | Speaking |
|---|---|---|
| No key (default) | Browser speech recognition | Device voice |
| `OPENAI_API_KEY` set | OpenAI Whisper | Natural OpenAI voice |

The app starts and works with no `.env` file. The same code runs with Express (`server.js`), on Netlify (`netlify/functions`) and on Vercel (`api/`). All three reuse `lib/whisper.js` and `lib/tts.js`.

## Tests

```bash
npm test
```

Node's built-in test runner. No extra packages. The parser, the accessibility tree, Whisper handling and the voice request are all tested. CI runs the same command on every push and pull request (`.github/workflows/test.yml`).
