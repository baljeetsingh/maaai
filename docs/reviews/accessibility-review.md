# Accessibility Audit: MAAai web app

**Standard:** WCAG 2.1 AA (plus a few AAA items that matter for older users)
**Date:** 30 Nov 2026
**Build reviewed:** `main` at b896c51, run at `http://localhost:3300`, viewport 1440x900
**Users:** older adults and first time smartphone users in India. Many have weak eyes, shaky hands and little practice with a mouse or touch screen.

How we checked: an in-page script scan (tap sizes, text contrast, font sizes, unnamed buttons, page scroll), contrast maths for each colour pair, a keyboard pass, and reading the HTML and CSS by hand. Screen reader testing with VoiceOver or TalkBack is still to do.

## Summary

**Issues found:** 17 | **Critical:** 3 | **Major:** 8 | **Minor:** 6

Good things already in place: every button has a name, the caption card is an `aria-live` region, Yes and No buttons are 58px tall, the page has `header`, `main` and `aside` landmarks, focus rings exist, and the page does not scroll at 1440x900.

## Findings

### Perceivable

| # | Issue | WCAG | Severity | Fix |
|---|-------|------|----------|-----|
| P1 | Card headings ("Start a task", "Quick replies") are `#8a85a3` on white: **3.52:1** at 13px. | 1.4.3 Contrast | 🔴 Critical | Use `--muted` (`#6c6788`, 5.34:1) and 14px or more. |
| P2 | System lines in the chat log and tree notes are `#a29dbb` on white: **2.60:1** at 12px. | 1.4.3 | 🟡 Major | Darken to `#6c6788`. |
| P3 | Input placeholder "Type anything…" is `#9a95b0` on `#f1eef8`: **2.51:1**. | 1.4.3 | 🟡 Major | Darken to `#6c6788`. |
| P4 | Many labels are tiny: stat labels 11.5px, step label 11.5px, hint 12px, tile captions 12.5px. Older eyes need 14px or more. | 1.4.4 (spirit) | 🟡 Major | Raise the floor to 13 to 14px; step label to 13px. |
| P5 | "Family calls saved" number is green `#0f9a70` on `#f6f4fb`: **3.28:1**. Large text passes (26px bold), so this is fine. | 1.4.3 | ✅ Pass | None. |
| P6 | The ring dims the whole phone screen to 50% night. Text under the dim layer still reads, but some users find the sudden dark screen scary, and there is no way to turn it off. | 2.2.2 / user control | 🟢 Minor | Add an on/off switch. |
| P7 | Hindi words (`हिन्दी`, Hindi task chips) sit in a page marked `lang="en"`. Screen readers will read them with an English voice. | 3.1.2 Language of parts | 🟢 Minor | Add `lang="hi"` to Hindi text. |

### Operable

| # | Issue | WCAG | Severity | Fix |
|---|-------|------|----------|-----|
| O1 | Focus ring is saffron `#ff8a3d` on white cards: **2.35:1**. On the light side panels, keyboard users can barely see where they are. | 2.4.7 / 1.4.11 | 🔴 Critical | Two tone focus ring: dark purple outline plus a saffron halo, so it shows on light and dark. |
| O2 | 18 controls are smaller than 44x44: language buttons 34px tall, quick reply chips 37px, send button 40px, tabs 36px, phone nav buttons 42px, "Try a tricky one" 19px tall. | 2.5.5 Target size | 🔴 Critical | Make every control at least 44px tall. |
| O3 | The ring ripple, the breathing M bubble, the talking pulse and 70 piece confetti run with no way to stop them. No `prefers-reduced-motion` rule exists. | 2.3.3 / 2.2.2 | 🟡 Major | Honour `prefers-reduced-motion`, and add switches for ripple and confetti. |
| O4 | The language and tab controls use `role="radio"` and `role="tab"` but arrow keys do nothing, and tabs have no `aria-controls` or `tabpanel`. | 2.1.1 / 4.1.2 | 🟢 Minor | Add `role="tabpanel"` and `aria-controls`. Tab key still reaches each button, so it is usable. |
| O5 | After MAAai speaks it starts listening on its own. Some users are not ready, and the mic turns on with no tap. There is no way to stop this habit. | 3.2.2 / user control | 🟡 Major | Add an "auto listen" switch. When off, the user taps the mic. |

### Understandable

| # | Issue | WCAG | Severity | Fix |
|---|-------|------|----------|-----|
| U1 | The intro says "Tap the purple **M**", but a plain letter M does not look like a mic or a button to a first time user. | 3.3.2 Labels | 🟡 Major | Show a mic and a word ("Tap to talk") on the button itself. |
| U2 | Many labels start with emoji (🔁, 👀, ✋, ⌨️). Screen readers read them out ("counterclockwise arrows button Repeat"). | 1.1.1 | 🟢 Minor | Wrap emoji in `aria-hidden` spans where we control the markup. |
| U3 | The type form send button is just "➤". It is read as "black rightwards arrowhead". | 2.4.6 / 4.1.2 | 🟡 Major | Add `aria-label="Send"`. |

### Robust

| # | Issue | WCAG | Severity | Fix |
|---|-------|------|----------|-----|
| R1 | `#bubble` changes state (listening, speaking) but its label never changes. A screen reader user does not hear "Listening". | 4.1.2 Name, role, value | 🟡 Major | Update `aria-label` with the state. |
| R2 | The header mode badge (`#mode-badge`) changes text but is not announced. | 4.1.3 Status messages | 🟢 Minor | Fine as is; the same text is in the left card. |
| R3 | The phone navbar uses symbols ◀ ● ■ with aria labels. Good. The home screen tiles are real buttons. Good. | 4.1.2 | ✅ Pass | None. |

## Colour Contrast Check

| Element | Foreground | Background | Ratio | Required | Pass? |
|---------|-----------|------------|-------|----------|-------|
| Card heading (h3) | #8a85a3 | #ffffff | 3.52:1 | 4.5:1 | ❌ |
| Muted body text | #6c6788 | #ffffff | 5.34:1 | 4.5:1 | ✅ |
| Muted on grey tile | #6c6788 | #f6f4fb | 4.89:1 | 4.5:1 | ✅ |
| Chat system line | #a29dbb | #ffffff | 2.60:1 | 4.5:1 | ❌ |
| Input placeholder | #9a95b0 | #f1eef8 | 2.51:1 | 4.5:1 | ❌ |
| Focus ring on light card | #ff8a3d | #ffffff | 2.35:1 | 3:1 | ❌ |
| Focus ring on dark | #ff8a3d | #120d2b | 8.01:1 | 3:1 | ✅ |
| Step label on caption | #ff8a3d | #1d1547 | ~8:1 | 4.5:1 | ✅ |
| Heard text | #ffc49b | #1d1547 | 10.89:1 | 4.5:1 | ✅ |
| Purple chip text | #5631d6 | #ffffff | 7.48:1 | 4.5:1 | ✅ |
| Form error | #d63a4f | #ffffff | 4.59:1 | 4.5:1 | ✅ (just) |
| Segment off text | #6c6788 | #efecf5 | 4.57:1 | 4.5:1 | ✅ (just) |

## Keyboard Navigation

| Element | Tab order | Enter/Space | Escape | Arrow keys |
|---------|-----------|-------------|--------|------------|
| Language segment | 1 to 2 | Switches | n/a | Nothing (expected for radio) |
| Task tiles | 3 to 5 | Starts task | n/a | n/a |
| Quick replies, input | 6 to 10 | Says it | n/a | n/a |
| Phone app buttons | after panels | Works | n/a | n/a |
| Caption actions, M bubble | after phone screen | Works | No way to stop listening by key | n/a |
| Right panel tabs | last | Switches tab | n/a | Nothing (expected for tabs) |

Order is logical: left panel, then phone, then right panel. Nothing traps focus.

## Screen Reader (from markup, not yet tested live)

| Element | Announced as | Issue |
|---------|-------------|-------|
| `#bubble` | "Talk to MAAai, button" | Never says "Listening" |
| Type send | "Black rightwards arrowhead, button" | Needs a name |
| Caption | Read on every change (polite) | Good |
| Repeat / Where / Stop | "Counterclockwise arrows Repeat" | Emoji noise |

## Priority Fixes

1. **Focus ring that shows on light and dark** (O1). Blocks keyboard users on the side panels.
2. **44px tap targets everywhere** (O2). Older hands miss small chips and tabs.
3. **Readable card headings and system text** (P1, P2, P3). Weak eyes cannot read 2.5:1 grey.
4. **Motion control** (O3). Honour `prefers-reduced-motion` and give switches for ripple and confetti.
5. **Auto listen switch** (O5). Let people choose when the mic turns on.
6. **Bubble says what it is doing** (R1, U1). Label changes with state, and the button looks like a mic.
7. **Name the send button and raise tiny text** (U3, P4).
8. Nice to have: `lang="hi"`, tab panels, emoji hidden from screen readers.

## Fixed on branch `claude/ui-toggles-a11y-c8abe4`

| Finding | What changed |
|---------|--------------|
| O1 focus ring | Two tone ring: dark purple outline plus saffron halo. Shows on light and dark. |
| O2 tap size | Every control is now 44px or more (scan finds 0 smaller at 1440x900). |
| P1 to P3 contrast | Headings, system lines, tree notes and placeholder use `#6c6788` (5.3:1). |
| P4 tiny text | Smallest label is now 13px; card headings 14px. |
| O3 motion | `prefers-reduced-motion` respected; switches for ring motion and confetti start off when the OS asks. |
| O5 auto listen | "Listen by itself" switch. When off, the mic turns on only when you tap MAAai. |
| R1, U1 bubble | New MAAai pill with a sound wave mark. Its label changes with state ("MAAai is listening..."). Shows "Listening" and "Done" in words. |
| U3 send button | `aria-label="Send"`. |
| P7, O4 | `lang="hi"` on Hindi text; tabs have `tabpanel` and `aria-controls`. |
| P6 dimming | "Dim the screen" switch. |

Still open: emoji read aloud by screen readers in guide labels (U2), live VoiceOver / TalkBack test.
