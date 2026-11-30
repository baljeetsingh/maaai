# Design Critique: MAAai web app

**Date:** 30 Nov 2026
**Build reviewed:** `main` at b896c51, `http://localhost:3300`, 1440x900, plus a typed pension form run
**Stage:** hackathon final polish (submission tonight)
**Users:** older adults and first time smartphone users in India
**Focus asked for:** the M bubble and the branding

## Overall Impression

The core idea reads in two seconds: a phone in the middle, an orange ring on the thing to tap, and a big caption telling you what to do. That is strong. The weakest part is the brand mark. A plain purple "M" circle does not say "MAAai", does not look like a mic, and on the phone it sits on top of app content. The page also shows many things moving at once with no way to calm it down.

## Usability

| Finding | Severity | Recommendation |
|---------|----------|----------------|
| The M bubble (66px, 86px while listening) floats over the phone screen. On the home screen it sits next to the app grid; on forms it can cover the right edge of fields. It is the biggest object on the phone that is not the target. | 🔴 Critical | Make it a compact pill docked inside the caption card's top edge, not over app content. Grow only while listening. |
| "Tap the purple M" asks a new user to know that a letter is a mic button. | 🔴 Critical | Put a mic or sound wave mark and the word "MAAai" on the button. Change the intro copy to "Tap the MAAai button and speak". |
| After every reply MAAai turns the mic on by itself. Good for demos, but a nervous user may not be ready, and there is no way to switch it off. | 🟡 Moderate | Add an "Auto listen" switch, default on. |
| Everything is always on: dimming, ripple, breathing bubble, confetti, spoken replies, the right panel. A user who finds it too busy cannot turn any of it down. | 🟡 Moderate | Add a small Settings card with on/off switches. Save choices. Honour the OS "reduce motion" setting. |
| Quick reply chips, tabs and language buttons are 34 to 37px tall. Older hands miss them. | 🟡 Moderate | 44px minimum. |
| The right panel is a big empty white box at the start. On a laptop it pulls the eye away from the phone. | 🟢 Minor | Allow hiding it (switch), and show a one line "MAAai's replies show up here" empty state. |

## Visual Hierarchy

- **What draws the eye first:** the bright phone with the orange ring during a task. Correct. Before a task starts, the eye goes to the big white left card and the empty right card, not to the button you should tap.
- **Reading flow:** header → left intro → phone. Fine on desktop. The header hero chips (four outlined pills) compete with the brand and add little.
- **Emphasis:** the caption text (20px, bold, white on night) is the right thing to emphasise. The step label above it is 11.5px and easy to miss. Card headings are pale grey at 13px and barely visible.

## Consistency

| Element | Issue | Recommendation |
|---------|-------|----------------|
| Brand mark | Header logo is a plain "M" circle with a big purple glow; phone bubble is a different size "M"; favicon is a third "M". None carry the saffron "ai" that the word mark uses. | One mark everywhere: a sound wave in a rounded square, plus "MAA" in white and "ai" in saffron. |
| Focus ring | Saffron outline works on the dark caption but nearly disappears on the white side cards. | Two tone ring (dark purple line with a saffron halo). |
| Text greys | Three greys are in use (`#6c6788`, `#8a85a3`, `#a29dbb`). Two fail contrast. | Use one muted grey, `#6c6788`. |
| Segmented controls | Language and tab segments are the Apple style `.seg`; any new switches should reuse it. | Reuse `.seg` for Settings. |

## Accessibility

- **Colour contrast:** caption, chips and task tiles pass. Card headings (3.52:1), chat system lines (2.60:1) and the input placeholder (2.51:1) fail. See `accessibility-review.md`.
- **Touch targets:** phone Yes / No (58px) and caption actions (54px) are great. Side panel chips and tabs are under 44px.
- **Text readability:** body text is fine. Labels at 11.5 to 12.5px are too small for this audience.

## What Works Well

- The orange ring locked on the real target, with the screen dimmed around it, is the clearest "tap here" pattern possible. Keep it.
- "Step 1 of 8" plus a progress bar gives a nervous user a sense of the end.
- Big Yes / No buttons and the Repeat / Where / Stop / Type row are well sized and well worded.
- Hinglish copy ("Orange rang ka 'Pension Seva' wala dabba dabaiye") is warm and natural.
- The "What MAAai sees" tab is a smart way to show judges the accessibility tree idea.
- The score card ("family calls saved") tells the story of the product in three numbers.

## Priority Recommendations

1. **Replace the M bubble with a branded, compact MAAai pill** docked on the caption card, with a sound wave mark that animates while listening. Match the header and favicon. This fixes both the covering problem and the weak branding.
2. **Give people control:** a Settings card with switches for dimming, ripple, confetti, auto listen, spoken replies and the right panel. Default on, saved in the browser, motion off when the OS asks.
3. **Fix the a11y basics** that this audience feels most: 44px targets, readable greys and label sizes, a focus ring that shows on light cards.
4. **Say what is happening:** bubble label and text change with state ("Listening", "Speaking"), so it is clear when to talk.
5. **Calm the empty states:** short helper line in the empty chat log.
