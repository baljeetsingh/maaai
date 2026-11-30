# MOM.ai pitch deck

Build for Bharat hackathon, Round 2. Theme: Everyday access for all.

The PDF version is `pitch-deck.pdf`. It is made from `pitch-deck.html` (same text, one slide per page).

Numbers marked **(est.)** are rough estimates, not measured facts.

---

## Slide 1. MOM.ai

**Say it in your own words. MOM.ai shows you the way.**

- A voice helper for older adults and first time smartphone users in India.
- It listens in Hindi, Hinglish or Indian English. Gujarati is next.
- It fills forms by voice, reads back what it heard, and points to the right button.
- It only presses a button after a clear spoken "haan". Your OTP and PIN stay yours.

---

## Slide 2. The problem

**Many people own a smartphone but get stuck inside apps.**

- Kamla ben is 68. She wants a ride to the temple. She calls her son. He says "press the green button". She can't tell which one he means.
- Sometimes she hands her phone to a neighbour, OTPs and all.
- Often she just gives up.
- Apps speak "app English": menu, settings, submit. Kamla ben speaks Hindi and Gujarati.
- Forms ask for name, date of birth and phone number in small boxes with small letters.
- Scam calls ask for OTPs. Older users are the main target.

---

## Slide 3. The solution

**Tap the bubble. Speak. MOM.ai guides you, one step at a time.**

1. Tap the purple "M" bubble and speak: "Mujhe pension ka form bharna hai."
2. MOM.ai answers in the same language. Hinglish in, Hinglish out.
3. It asks for each field. You say your name, date of birth and phone number.
4. It fills the box and reads it back: "Aapka naam Kamla Patel. Sahi hai?"
5. It circles the next button and waits for you.
6. OTP? "Isse khud likhiye." You type it yourself. MOM.ai never hears or sends it.
7. Money? It says the amount and who gets it, then waits for a clear "haan".

---

## Slide 4. What we built (working prototype)

**A phone frame in the browser with three mock apps and a voice helper on top.**

- **Pension Seva form (hero flow).** Name, date of birth and phone filled by voice. Read back after each field. OTP typed by hand. Then Submit.
- **RideNow.** Book a ride by voice in Hinglish. MOM.ai speaks the fare and waits for a yes before booking.
- **Settings.** "Make the letters bigger." MOM.ai walks you to the font size slider.
- **Voice in:** free browser speech recognition (no key). Add an OpenAI key and it switches to OpenAI Whisper.
- **Voice out:** free browser text to speech in hi-IN or en-IN, spoken slowly.
- **Understanding:** built in keyword and number rules. No paid AI model is needed to run the demo.
- **Sees the screen like Android does:** a live accessibility tree (role, label, position of every button and box). Secret fields like the OTP are flagged and never sent.
- Runs with one command: `docker compose up`.

---

## Slide 5. When things go wrong

**Older users will mumble, pause and tap the wrong thing. That is normal. We planned for it.**

- **Silence:** "Main sun rahi hoon, aaram se boliye."
- **Noise:** "Yahan shor hai. Phone paas laakar boliye." The "Type instead" button shows up.
- **Not sure what it heard:** it always reads back and asks "Sahi hai?"
- **Two misses in a row:** it never asks a third time by voice. It shows big task cards instead.
- **Wrong tap:** "Koi baat nahin." It points to the back arrow and plans again.
- **OTP scam warning:** if anyone asks for your OTP, MOM.ai warns you not to share it.
- **Money:** amount and receiver spoken out loud. Nothing moves without a clear yes.
- **Repeat, Stop, Type instead:** three big buttons, always on screen.

---

## Slide 6. Who it is for and how big

**People in India who have a smartphone but need help inside apps.**

| Group | Rough size |
|---|---|
| People over 60 in India | about 150 million (est.) |
| Of them, own or share a smartphone | about 40 to 60 million (est.) |
| New internet users each year, mostly small towns, Indian languages first | tens of millions (est.) |
| Old age pension holders under the national scheme | about 2 to 3 crore (est.) |
| **First launch target:** older and new users on Android who get stuck on bills, rides and forms | **20 to 30 million (est.)** |

- Also helps: anyone trying a new app, and families who get the "help me" phone calls.
- All figures are rough estimates from public reports. We will check them in a pilot.

---

## Slide 7. What it depends on, and what if it breaks

| Part | What we use now | Cost today | Risk | Fallback |
|---|---|---|---|---|
| Speech to text (free mode) | Browser Web Speech API in Chrome | Free | Needs internet. Works best in Chrome. Google can change or limit it. | OpenAI Whisper, or our own server model |
| Speech to text (better mode) | OpenAI Whisper (whisper-1) with our key | About US$0.006 per minute, so under 50 paise for a 1 minute task (est.) | Cost grows with users. Price or access can change. | Free browser mode already works. Self host whisper.cpp. Indian models: AI4Bharat IndicConformer (open source) or Sarvam (paid API, Indian languages) |
| Voice out | Browser speechSynthesis, hi-IN and en-IN | Free | Some cheap phones lack a Hindi voice. Voice quality varies. | Android's on device TTS engine. Open source Indian voices such as AI4Bharat Indic TTS |
| Understanding | Built in keyword and number rules | Free | Misses unusual phrasing | Small model later, only for hard cases. Rules stay as the safe default |
| Hosting | Small Node server in Docker | About ₹500 to ₹2,000 a month for a pilot (est.) | Downtime, traffic spikes | Any cloud or Indian host. Static parts can run fully in the browser |

**Key point:** the free mode runs with no paid key at all. If any paid service gets costly or stops, MOM.ai still works.

---

## Slide 8. Go to market

**Reach older users through the people and places they already trust.**

1. **Family first.** A son or daughter installs MOM.ai on a parent's phone. Short "set up for Mummy" guide.
2. **Senior citizen groups.** Live demos at senior clubs, temples, gurdwaras and community halls.
3. **NGOs.** Partner with groups like HelpAge India that already run digital literacy classes for elders.
4. **Pension offices and CSC centres.** Common Service Centres (about 5 lakh across India, est.) help people fill forms every day. MOM.ai lets people do it themselves next time.
5. **WhatsApp sharing.** A 30 second Hindi video and a link that opens straight to MOM.ai. Older users already live on WhatsApp.
6. **Android first.** Most older and new users in India are on low cost Android phones.

**Pilot plan:** 100 users, three tasks (ride, form, setting), one city, with one NGO partner.

---

## Slide 9. How we will know it works, and the main risk

**Main measure: tasks done with no human help.**

| Measure | Today (est.) | Pilot goal |
|---|---|---|
| Tasks done alone, no family call | about 30% | 70% or more |
| Misheard requests fixed within 2 tries | not tracked | 80% or more, in every language |
| Users who come back within 7 days | not tracked | 50% or more |
| Users who later do the task without MOM.ai | not tracked | 30% or more |

**Main risk: wrong guidance at a high stakes moment.** If MOM.ai points to the wrong button on a payment screen, a user could lose money and trust.

- MOM.ai only presses a button after a clear spoken yes. The user can always tap it themselves.
- Before any payment it reads out the amount and who gets it, and waits for a clear yes.
- It says "I'm not sure" instead of guessing.
- Speech tools miss more words in regional accents. So it always reads back before acting.

---

## Slide 10. Why MOM.ai, and what is next

**Independence, in your own language, with your OTP kept safe.**

- **Her own language.** Hindi, Hinglish, Indian English. Gujarati next.
- **Independence.** No waiting for family. No handing the phone to a stranger.
- **Safety.** OTP and PIN typed by the user only. Scam warnings. Money confirm.
- **Confidence.** Users learn the app and need MOM.ai less over time.

**Next steps**

1. Add Gujarati and Marathi.
2. Android app that guides inside real apps, not just mock ones.
3. Pilot with an NGO partner and 100 users.
4. Test Indian speech models (AI4Bharat, Sarvam) against Whisper on older voices.

**Thank you.**
