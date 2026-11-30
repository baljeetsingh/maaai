# Voice samples

Real MAAai lines, spoken by OpenAI `gpt-4o-mini-tts` in four voices.
Listen, then pick one.

## The lines

| File prefix | What the screen shows | What the voice is given |
|---|---|---|
| `1-greet` | Haan, boliye. Aap kya karna chahte hain? | हाँ, बोलिए। आप क्या करना चाहते हैं? |
| `2-step` | Step 2 of 8. Bada hara button dabaiye. Us par 'Apply for Pension' likha hai. | स्टेप दो, कुल आठ। बड़ा हरा बटन दबाइए। उस पर Apply for Pension लिखा है। |
| `3-date` | Janam tithi: 10 March 1960. Sahi hai? | जन्म तिथि: दस मार्च उन्नीस सौ साठ। सही है? |
| `4-phone` | Number: 9 8 7 6 5 4 3 2 1 0. Sahi hai? | नंबर: नौ आठ सात छह पाँच, चार तीन दो एक शून्य। सही है? |
| `5-scam-hindi` | रुक जाइए। बैंक या कंपनी कभी OTP नहीं माँगती। ... | रुक जाइए। बैंक या कंपनी कभी ओटीपी नहीं माँगती। ... |

Each line comes in `coral`, `sage`, `shimmer` and `nova`, for example `3-date-shimmer.mp3`.

## Before and after

- `before-2-step-coral.mp3` and `before-3-date-coral.mp3` are the old way:
  Latin letters, English instructions. Listen to how "tithi" and "1960" come out.
- Compare with `2-step-shimmer.mp3` and `3-date-shimmer.mp3`.

## A rough check with Whisper

`whisper-check.txt` is what Whisper heard when it listened back.
In the old version it heard 1960 as roughly "nain so saath".
Shimmer came out cleanest: "स्टेप दो, कुल आठ" and "तिथी" were right, with clear pauses.
This is only a rough check. Your ears decide.

## Pick a voice

The app uses `shimmer` for Hindi and Hinglish, and `coral` for English.
To use one voice for everything, set it in `.env`:

```
OPENAI_TTS_VOICE=nova
```

## Make them again

```bash
node --env-file=.env scripts/voice-samples.js coral shimmer
node --env-file=.env scripts/voice-check.js
```

The script skips files that already exist. Delete a file to make it again.
Each file is one small paid call. The key allows 10 voice calls a minute and 50 a day, so the script waits between calls.
