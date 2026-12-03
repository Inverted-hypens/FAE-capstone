# FE-10 Accessibility and Performance Audit

**Site:** https://fae-capstone.vercel.app
**Audit date (before):** 2026-12-02

## Method

- **Lighthouse:** run from Chrome DevTools, mobile preset, emulated Moto G Power, Slow 4G throttling, Lighthouse 13.5.0. Each score below is a **single run**, so values vary between runs. The "after" runs use the same browser and conditions, and the same board for the results page.
- **WAVE:** browser extension in Microsoft Edge, run on each page.
- **Keyboard-only pass:** Tab, Shift+Tab, Enter and Space only, through the primary flow.
- **Code review:** a few items below were found by reading the source, not by testing. They are labelled as such.

## Before

### Lighthouse (mobile)

| Page | Performance | Accessibility | Best Practices | SEO | LCP | TBT |
|---|---|---|---|---|---|---|
| `/` | 88 | 100 | 100 | 100 | 1.7 s | 450 ms |
| `/brief` | 76 | 100 | 100 | 100 | 1.2 s | 1,210 ms |
| `/boards` | 80 | 100 | 100 | 100 | 1.5 s | 850 ms |
| `/results/[id]` | 49 | 98 | 100 | 100 | 5.3 s | 2,610 ms |

Screenshots:

![Lighthouse mobile report for / before changes](docs/audit/before-home.png)
![Lighthouse mobile report for /brief before changes](docs/audit/before-brief.png)
![Lighthouse mobile report for /boards before changes](docs/audit/before-boards.png)
![Lighthouse mobile report for /results/[id] before changes](docs/audit/before-results.png)

Findings from the reports:
- Results is the only page far below the 80 minimum. Its JavaScript is heavier than the other pages (about 467 KB compressed against about 270 KB on `/`), and one chunk causes a single 1.36 s main-thread task. LCP includes about 2.5 s of render delay, because the chat mounts only after hydration. The conversation on the test board was long.
- Accessibility 98 on results is a heading-order failure: the chat's markdown renders `h3` headings under the page `h1` with no `h2`.

### WAVE

| Page / state | Errors | Contrast errors | Alerts |
|---|---|---|---|
| `/` | 0 | 0 | 1 (Redundant link) |
| `/brief`, empty | 0 | 0 | 1 (Redundant link) |
| `/brief`, after empty submit | 0 | 0 | 1 (Redundant link) |
| `/results/[id]` | 0 | 0 | 2 (Skipped heading level, Redundant link) |
| `/boards` | 0 | 0 | 1 (Redundant link) |

Screenshots:

![WAVE summary for / before changes](docs/audit/wave-before-home.png)
![WAVE summary for /brief empty before changes](docs/audit/wave-before-brief.png)
![WAVE summary for /brief after empty submit before changes](docs/audit/wave-before-brief-errors.png)
![WAVE summary for /results/[id] before changes](docs/audit/wave-before-results.png)
![WAVE summary for /boards before changes](docs/audit/wave-before-boards.png)

### Keyboard-only pass

Found by testing:
- **Fail:** the personality trait pills have no visible keyboard focus (WCAG 2.4.7 Focus Visible). They can be selected and deselected with Space, and the selected state is visible.
- Text fields show where focus is.
- After submitting, focus on the results page lands on the suggested prompts.
- No other problems found in the primary flow.

Found by code review (not tested):
- No skip-to-content link.
- The nav has no `aria-label` and does not mark the current page with `aria-current`.
- The selected trait pill is shown by color only.
- The home page start button is a Base UI `Button` rendered as a link, which logs a console warning about native button semantics.

## Changes

| # | Issue | Found by | Fix | Status |
|---|---|---|---|---|
| 1 | Trait pills show no keyboard focus | Keyboard pass | Focus ring on the pill when its hidden checkbox has keyboard focus | TODO |
| 2 | Selected pill is color only | Code review | Add a check mark inside the selected pill | TODO |
| 3 | Home button is a link using the Button component | Console warning | Plain link styled with `buttonVariants` | TODO |
| 4 | No skip link | Code review | Skip-to-content link and `id="main-content"` on `<main>` | TODO |
| 5 | Nav unlabelled, current page not marked | Code review | `aria-label="Main"` and `aria-current="page"` | TODO |
| 6 | Skipped heading level on results | Lighthouse, WAVE | `h2` for the chat region; markdown headings no higher than `h3` | TODO |
| 7 | Results page JavaScript weight and render delay | Lighthouse | Load the markdown renderer lazily, with plain text shown meanwhile | TODO |

**Alert justified, not changed:** "Redundant link" on every page. <!-- TODO: confirm in WAVE which link it marks (I believe the logo and "Home" both go to "/"), then keep or edit this line. --> Having the logo link home alongside a Home link is a common pattern, and the two links do not conflict.

## After

<!-- TODO: fill in after redeploying and re-running with the same conditions. -->

### Lighthouse (mobile)

| Page | Performance | Accessibility | Best Practices | SEO | LCP | TBT |
|---|---|---|---|---|---|---|
| `/` | | | | | | |
| `/brief` | | | | | | |
| `/boards` | | | | | | |
| `/results/[id]` | | | | | | |

Screenshots: `docs/audit/after-*.png`

### WAVE and keyboard

<!-- TODO: WAVE counts after changes; keyboard re-check of the trait pills, skip link and nav. -->

## Not addressed

<!-- TODO: list anything left, with a reason, e.g. performance on /brief and /boards if they stay below target. -->
