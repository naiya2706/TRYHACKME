# Development log

What was built and changed during development, in the order it happened, and why. Commit history in the repository is the detailed record.

## Foundation

- Rule-based analyzer: sentence splitting with character offsets, 12 categories, an English and Hinglish vague-word list, and the Grounding Guard exact-quote check.
- Brief view with Confirmed, Unclear and Missing sections, deliverables checklist, ranked client questions and a completeness score.
- Editing, copy and export (Markdown, text, client email), local history, and light and dark themes.

## Improvement 1: deeper extraction

- Negation: explicit exclusions such as "we do not need a contact form" go to an **Out of scope** list and never become deliverables.
- Relative dates ("next week", "end of the month") are marked unclear until the client gives a calendar date.
- Firm budgets are separated from approximate budgets and caps ("around 5k").
- Feature lists are split into individually quoted requirements.
- A labelled evaluation corpus and `npm run eval` were added, with quote-integrity checks and a keyword-only baseline.

## Improvement 2: conflict tracking

- Question ids and statuses: Open, Answered, Conflicting.
- Client replies are matched to question ids or clearly stated categories; repeated identical replies are ignored.
- Changed deadlines, budgets, page counts, platforms and devices are flagged, and the user resolves each one (keep old, use new, mark to be confirmed).
- A change log records merges and decisions.

## Improvement 3: client answer link and export

- Share questions creates a compressed link (URL fragment, 30-day expiry); the client answers on a no-login page and copies a versioned `[BRIEFREADY-REPLY v1]` reply.
- PDF and DOCX export, loaded only when used, plus JSON backup with validated import and restore.

## Reliability and quality work

- Error boundary and corrupted-storage recovery with an in-app notice.
- Tests for empty, very long, emoji and script-like input, repeated clicks and refresh.
- Playwright end-to-end tests and a GitHub Actions workflow.
- Security headers and a Content-Security-Policy.
- Fixed a flaky end-to-end test around reloading after very long input.
- Hinglish negation ("nahi chahiye", "mat banao") now works per clause, so a negated phrase no longer swallows the rest of the sentence.
- Removed duplicate "Project type" items and trailing punctuation from budget quotes.
- The tutorial's example brief is no longer saved to History.
- Tutorial tooltips and the Skip button no longer cover the control they point to or the helper button.

## Onboarding and helper

- Landing screen with a progress bar and skip option, and an 8-step guided tour with replay.
- Brief Saathi chat helper: a Vercel function calling Gemini with a fixed FAQ, an exact refusal for unrelated questions, and a local offline fallback.
- Landing visual: a plain-WebGL particle figure, with a static fallback when WebGL is unavailable, on small screens or with reduced motion.

## Documentation and cleanup

- README, architecture notes, testing notes, this log, and a privacy, security, accessibility and responsible-design note.
- The app is dark-themed; the theme toggle and its unused code were removed.
- Unused files and noisy comments were removed and some names were made clearer.

## Known limitations

See "Design decisions and limitations" in the README and `docs/RESPONSIBLE_DESIGN.md`.
