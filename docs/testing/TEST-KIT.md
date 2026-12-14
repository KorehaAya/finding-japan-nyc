# Test kit: alpha (Dot) and beta (real people)

Run **after** Part 1 (search + first use) is merged. App: https://finding-japan-nyc.vercel.app
Tasks are matched to what is built. Find card, Ask the shop and Compare are Should features that are not built, so PRD tasks 3–4 are replaced.

## The 5 tasks (same for Dot and real testers)

Read each task aloud, one at a time. Don't explain the app first; first use is part of the test.

| # | Scenario and task | Success = | PRD goal |
|---|---|---|---|
| 1 | It's Saturday afternoon and you're free. **Find something Japanese happening near you and decide whether to go.** | Opens an event card and states go / not go with a reason | 1 Browse |
| 2 | Your usual Kinokuniya is out of Uji matcha in a tin. **Find another place that probably has it.** | Uses search, ends on a shop page they'd go to | 2 Find |
| 3 | **Is that place open right now, and how would you get there?** | Reads hours (with the "checked" date) and taps Go | 2 Find |
| 4 | You've arrived. **Collect this place's stamp.** *(beta: at a real shop; alpha: simulated location)* | Stamp saved, answers or skips the questions | Stamp |
| 5 | **Show me where your stamps are kept.** | Opens the goshuin book and finds the new stamp | Stamp |

For every task record: **success** (yes / with help / no) · **time** · **where they hesitated** · **one quote** · **ease 1–7**.
After all tasks ask: "Would you collect another stamp? Why?" and "What was most confusing?"

## Alpha: Dot (simulated user)

Paste into Dot, then give one task at a time with a screenshot or the link:

```
You are Hana, a NYC resident and big fan of Japanese culture. You often shop at Kinokuniya and like going out on free afternoons.
You are testing a new mobile web app for the first time. Think aloud: say what you see, what you expect to happen, and what you would tap next.
I will give you one task at a time. When you finish or give up, say "done" and rate how easy it was from 1 (very hard) to 7 (very easy).
```

Label every alpha finding "simulated". Fix anything that blocks a task (P0/P1) before beta.

## Beta: 2–3 real people

- Who: lives in NYC, likes Japanese culture, hasn't seen the app.
- Where: task 4 at a real approved place (e.g. Kinokuniya, Japan Society, Sunrise Mart Midtown). Their phone, signed in with their own email.
- Consent line to read: "I'm testing the app, not you. I'll take notes; no recording unless you say yes."
- 15–20 minutes each.

## Success metrics (PRD §12.4, adapted)

| Metric | Target |
|---|---|
| Task 1 success without help | ≥ 80% |
| Task 2 success without help | ≥ 80% |
| Time to choose a place in task 2 | ≤ 60 s |
| Tasks 4 + 5 success without help (first-use check, F14) | ≥ 80% |
| Ease, average of tasks 1–5 | ≥ 5 / 7 |
| Would collect another stamp | ≥ 2 of 3 |

## Bugs
Anything broken → GitHub Issue (steps, expected, actual, screenshot), or paste it to Claude in the PM chat. P0 crash / wrong data shown as confirmed; P1 a task can't be finished.
