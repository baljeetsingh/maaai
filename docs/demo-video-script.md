# MOM.ai demo video script

For the teammate who records the video. Total length: **2 minutes 55 seconds**. Hard limit is 3 minutes.

**Upload:** YouTube, set to **Public** or **Unlisted**. Not Private. Judges can't open a Private video.

---

## 1. Setup (do this before you hit record)

### Get the app running

```bash
git clone https://github.com/baljeetsingh/mom-ai.git
```

```bash
cd mom-ai
```

```bash
docker compose up
```

Wait until the terminal says the server is running on port 3000.

### Optional: better speech with OpenAI Whisper

The app works with no key. It uses free browser speech by default.
To switch to OpenAI Whisper, make a file called `.env` in the `mom-ai` folder with this one line:

```
OPENAI_API_KEY=your key here
```

Then stop the app (Ctrl+C) and run `docker compose up` again.
Never show the `.env` file or the key on screen.

### Open the app

1. Open **Google Chrome** (not Safari, not Firefox). Browser speech works best in Chrome.
2. Go to **http://localhost:3000**
3. When Chrome asks to use the microphone, click **Allow**.
4. Turn the computer volume up. MOM.ai speaks out loud.

### Recording tips

- Record in a quiet room. Use a headset or a good mic.
- Use OBS (free) so you capture the screen, your voice and MOM.ai's voice together. QuickTime on a Mac does not record the computer's own sound.
- Zoom Chrome so the phone frame fills most of the screen (Cmd and plus).
- Speak slowly and clearly, like an older user would. Pause after each answer.
- Use only the **fake test data** below. Never use a real name, phone number or OTP.
- Do one full practice run first. The exact replies may differ a little from this script. That is fine. Follow what the app says on screen.

### Fake test data

| Field | Say this |
|---|---|
| Name | Mera naam Kamla Patel hai |
| Date of birth | pandrah August unnees sau chhappan (15 August 1956) |
| Phone | nau aath saat chhe paanch, chaar teen do ek shunya (98765 43210) |
| OTP | Type the 4 digit code from the SMS that pops up. Do not say it out loud. |

---

## 2. Shot list

Lines in **bold quotes** are what you say. Lines marked *MOM.ai* are what the app should say back (roughly).

### Shot 1. Hook: the problem (0:00 to 0:15, 15 seconds)

**Screen:** Title card "MOM.ai" with the purple M bubble. Or the app home screen.

**Voice over (you):**
> "India has about 150 million people over 60. Many have a smartphone. But apps speak app English, with tiny boxes and confusing buttons. So they call their children, or hand their phone and OTP to a stranger. MOM.ai fixes that, by voice, in their own language."

---

### Shot 2. Meet MOM.ai (0:15 to 0:25, 10 seconds)

**Screen:** The phone frame with the purple "M" bubble and the caption bar.

**Voice over:**
> "This is MOM.ai. Tap the bubble and just talk. Hindi, Hinglish or English."

---

### Shot 3. Hero flow: pension form by voice (0:25 to 1:25, 60 seconds)

**Screen:** The phone home screen. Start from here. MOM.ai will guide you into the app.

| Time | You do | You say | MOM.ai (expect) |
|---|---|---|---|
| 0:25 | Tap the M bubble | **"Mujhe pension ka form bharna hai."** | "Aapko pension ka form bharna hai. Sahi hai?" |
| 0:31 | | **"Haan."** | Ring on the orange 'Pension Seva' box. "Step 1 of 8..." |
| 0:36 | Tap **Pension Seva** | | "Bahut accha." Ring on the green 'Apply for Pension' button. |
| 0:41 | Tap **Apply for Pension** | | "Apna poora naam boliye." Ring on the Name box. |
| 0:45 | | **"Mera naam Kamla Patel hai."** | Fills the box. "Naam: Kamla Patel. Sahi hai?" |
| 0:51 | | **"Haan."** | "Apni janam tithi boliye..." |
| 0:55 | | **"Pandrah August, unnees sau chhappan."** | Fills 15/08/1956. "Janam tithi: 15 August 1956. Sahi hai?" |
| 1:02 | | **"Haan ji."** | "Apna das ank ka mobile number boliye." |
| 1:05 | | **"Nau aath saat chhe paanch, chaar teen do ek shunya."** | Fills the number. Reads it back digit by digit. "Sahi hai?" |
| 1:11 | | **"Haan."** | Ring on the blue 'Send OTP' button. |
| 1:14 | Tap **Send OTP** | | An SMS pops up at the top with the code. A "MOM.ai is not looking" badge shows. "Ye aapka secret code hai. Isse khud likhiye." |
| 1:17 | **Type the 4 digit code from the SMS by hand.** Slowly, so viewers see it. | (say nothing) | "Sab bhar gaya. Form bhej doon?" |
| 1:21 | | **"Haan, bhej do."** | MOM.ai presses Submit. "Ho gaya! Aapka pension form chala gaya." Green tick. |

**Voice over (short, at 1:23):**
> "MOM.ai reads back every answer. The OTP is typed only by the user. And MOM.ai only presses Submit after a clear yes."

---

### Shot 4. Ride booking in Hinglish with fare confirm (1:25 to 2:05, 40 seconds)

**Screen:** Tap the round **home** button at the bottom of the phone first.

| Time | You do | You say | MOM.ai (expect) |
|---|---|---|---|
| 1:25 | Tap the M bubble | **"Mandir jaane ke liye gaadi book karni hai."** | "Aapko mandir ke liye ride book karni hai. Sahi hai?" |
| 1:31 | | **"Haan."** | Ring on the black 'RideNow' box. |
| 1:35 | Tap **RideNow** | | Ring on the 'Where to?' box. |
| 1:39 | Tap **Where to?** | | "Maine dabbe mein 'Shiv Mandir' likh diya." Ring on Shiv Mandir in the list. |
| 1:45 | Tap **Shiv Mandir** | | "Kiraya 90 rupaye hai, RideNow ko. Kya aap pakka book karna chahte hain?" |
| 1:53 | | **"Haan, book karo."** | "Ho gaya! Aapki ride book ho gayi. Driver aa raha hai." |

**Voice over (at 1:58):**
> "Whenever money is involved, MOM.ai says the amount and who gets it, and waits for a clear yes."

---

### Shot 5. Error recovery (2:05 to 2:40, 35 seconds)

Tap the **home** button first. Pick **one** option. Option A is the best one to show.

**Option A: mumbling, then big task cards**

| Time | You do | You say | MOM.ai (expect) |
|---|---|---|---|
| 2:05 | Tap the bubble | **"Woh... matlab... woh wala..."** | "Maaf kijiye, samajh nahin aaya. Ek baar aur boliye?" |
| 2:13 | (it listens again) | **"Hmm... woh..."** | It does **not** ask a third time. "Koi baat nahin. Neeche se chuniye, ya likh dijiye." 3 big task cards show. |
| 2:22 | Tap the **Make letters bigger** card | | Ring on Settings. Then say **"ruko"** to show it stops at once. |

**Option B: wrong tap**

| Time | You do | You say | MOM.ai (expect) |
|---|---|---|---|
| 2:05 | Tap the bubble | **"Make the letters bigger."** | Clear request, no money, so no confirm. Ring on Settings. |
| 2:11 | Tap **Settings**, then tap **Wi-Fi** on purpose | | "That opened something else. No problem. Tap the back arrow at the top left." Ring on the back arrow. |
| 2:20 | Tap the back arrow | | Ring goes to 'Display'. Guidance carries on. |

**Option C: noise** (only if you have time)
Play loud TV or traffic sound, tap the bubble and stay quiet. MOM.ai says "Yahan thoda shor hai. Phone paas laakar boliye. Ya likh dijiye." and a typing box shows.

**Voice over (at 2:33):**
> "Mumbling, noise, wrong taps. MOM.ai never makes the user feel stupid. It helps them get back on track."

---

### Shot 6. Close (2:40 to 2:55, 15 seconds)

**Screen:** Back to the MOM.ai bubble, or the title card.

**Voice over:**
> "MOM.ai. Works free in the browser today, with no paid key. Your words, your language, your OTP kept safe. Built for Bharat."

**End card text (3 seconds):** MOM.ai. Everyday access for all.

---

## 3. Before you upload

- [ ] Video is 3:00 or shorter.
- [ ] You can hear both your voice and MOM.ai's voice.
- [ ] No real name, real phone number, real OTP or API key is visible.
- [ ] The OTP is typed by hand on screen, not spoken.
- [ ] Uploaded to YouTube as **Public** or **Unlisted**.
- [ ] The link opens in a private browser window (to prove judges can see it).
