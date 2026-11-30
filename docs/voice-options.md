# Voice options for natural Hindi

Written 30 Nov 2026. Prices change, so check the live pages before you pay.

## Why Hindi sounded funny

1. Hinglish lines are written in Latin letters ("Aapka naam Kamla Patel. Sahi hai?").
   The app sent them to OpenAI as English, with English instructions.
   So the voice read Hindi words like an English speaker reading a menu.
2. Without a key, the browser used an Indian English voice for Hinglish.
   On a Mac that is often a basic voice like Rishi, which sounds robotic.
3. Numbers were said in English ("nineteen sixty") in the middle of Hindi.

## What we changed

- **Speech text.** The screen keeps its caption. The voice gets a version written for speaking
  (`speechText` in `public/js/tasks.js`):
  - Hinglish words go to Devanagari: "Sahi hai?" becomes "सही है?".
  - English words are written the Indian way: फ़ॉर्म, स्टेशन, बटन, ओटीपी.
  - Button names in quotes stay in English, since that is what the screen shows.
  - Numbers become Hindi words: 1960 is "उन्नीस सौ साठ", 1500 is "पंद्रह सौ".
  - Phone numbers are read digit by digit, in two groups of five.
- **OpenAI voice.** Hinglish now goes as `hinglish` with instructions for a native Hindi speaker
  from North India. The default Hindi voice is `shimmer`. See `docs/voice-samples/`.
- **Browser voice.** Hinglish now uses the Hindi (hi-IN) voice, since the text is Devanagari.
  The app picks Premium or Enhanced (Apple), Natural or Online (Microsoft Edge) or Google (Chrome) voices first.

## Natural voice with no key

Every fixed line is recorded once with the OpenAI voice and shipped as small MP3s in `public/voice/`
(English, Hinglish, Hindi and Gujarati, one clip per sentence, mono 32 kbps).
`scripts/record-voices.js` makes them. `public/voice/manifest.json` keeps a signature of each line,
so a rerun only records lines that are new or changed.

How the app picks a voice for each line (`planSpeech` in `public/js/voice.js`):

1. Every sentence has a clip: play the clips. No network call, no key, no cost.
2. Some part is the user's own words (like a name) and the server has a key: the live OpenAI voice says the whole line, so it stays one voice.
3. No key: clips where they exist, the device voice for the rest.

Stop really stops: every line gets a token, Stop makes old tokens stale and aborts a request
still in flight, so a late reply never plays. The device voice is used only when the better voice
really failed, never after a Stop. Hiding or leaving the page stops the voice too.

## Tip for the browser voice on a Mac

The basic Lekha voice is the only Hindi voice most Macs have.
For a much better free voice:

- Use Chrome. It has "Google हिन्दी", which sounds far more natural.
- Or add a better Apple voice: System Settings, Accessibility, Spoken Content,
  System Voice, Manage Voices, Hindi. Download "Lekha (Enhanced)" or a Premium voice if listed.
  The app picks it up on its own.

## Other providers (not added)

We did not add these. The app must work with no keys, and the deadline is tonight.

| Option | Hindi quality (reported) | Hinglish | Price | Notes |
|---|---|---|---|---|
| **OpenAI gpt-4o-mini-tts** (in use) | Good with Devanagari input and Hindi instructions | Good once in Devanagari | About $0.015 a minute of speech | Same key as Whisper. Our key allows 10 calls a minute and only 50 a day per voice model. |
| **Sarvam Bulbul** (v2, newer v3 and v4 Flash) | Built for Indian languages. Many Indian voices. Reviews rate it among the most natural for Hindi. | Built for code mixed Indian speech | About ₹15 for 10,000 characters (v2). v4 Flash about ₹20. | Needs a Sarvam key. Indian company, data in India. Best fit if we want a true Indian voice. |
| **Google Cloud TTS, Chirp 3 HD** (hi-IN) | Very natural, modern voices | Needs Devanagari for best results | About $30 per million characters, after a free tier | Needs a Google Cloud project and key. |
| **Google Cloud TTS, Neural2** (hi-IN) | Clear, a bit flatter than Chirp 3 HD | Needs Devanagari | About $16 per million characters | Older, cheaper. |

For scale: one full pension form is about 40 lines and 1,500 characters.
That is a few paise with any of these.

## Recommendation

- **For tonight:** keep OpenAI with `shimmer` for Hindi and Hinglish. The built-in lines are pre-recorded, so judges hear the natural voice even with no key. The Devanagari fix is the big win.
- **Watch the limit:** the current key allows only 10 voice calls a minute and **50 a day** for each
  voice model. That is why the built-in lines are pre-recorded. Live calls are only for lines with the
  user's own words (like a name). When the limit is hit, that line uses the device voice.
  Lines already spoken once are played from memory and cost nothing.
- **Which model made the clips:** the limit forced a mix. Some clips are `gpt-4o-mini-tts`, some
  `tts-1-hd` and the rest `tts-1` (see `model` in `public/voice/manifest.json`). When the limit allows,
  `node --env-file=.env scripts/record-voices.js --redo` records them all again with the best model.
- **After the hackathon:** try Sarvam Bulbul. It is made for Indian voices and is cheap.
  It would be one more small file next to `lib/tts.js`, behind its own optional key,
  with the same `speechText` input.

## Sources

- [Sarvam API pricing](https://sarvam.ai/api-pricing)
- [Sarvam docs: pricing](https://docs.sarvam.ai/api/getting-started/pricing)
- [Sarvam text to speech](https://sarvam.ai/apis/text-to-speech)
- [Artificial Analysis: Bulbul](https://artificialanalysis.ai/text-to-speech/model-families/bulbul)
- [Google Cloud Text-to-Speech pricing](https://cloud.google.com/text-to-speech/pricing)
