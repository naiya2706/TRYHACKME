# Privacy, security, accessibility and responsible design

This note explains how BriefReady handles user data, what it protects against, how accessible it is, and where it can be wrong. It describes the product as built, including its limits.

## Purpose and human oversight

BriefReady turns a pasted client request into a **draft** brief. It is a scoping aid, not a decision maker.

- It never presents an assumption as a fact. A requirement is shown as **Confirmed** only when the client's own words contain it, and every confirmed or unclear item carries an exact quote.
- The Grounding Guard enforces this in code: an item is kept only if the original text sliced at its stored offsets equals the displayed quote exactly. Items that fail are dropped.
- Anything the request does not settle appears as **Missing** or **To be confirmed**, with a question for the client.
- Every item is editable. The user, and then the client, must review the brief. The app states that a brief is a draft, not a contract.
- Conflicting client answers are never replaced silently. The user chooses to keep the old value, use the new value, or mark it **To be confirmed**.

## Privacy

| Data | Where it goes |
|---|---|
| Client request text, generated brief, notes, history | Stays in the browser (`localStorage`). Never uploaded. |
| Client answer link | The link holds the brief title and the questions only, in the URL fragment. The original request is never included. The link expires after 30 days. Anyone holding the link can read those questions. |
| Client answers on the answer page | Stay on the client's device until they copy the reply. |
| PDF, DOCX, Markdown, JSON exports | Generated in the browser. |
| Brief Saathi chat (optional) | The chat message and a few recent chat turns go to this project's server function and on to Google Gemini. The request and brief are never sent. |

- There are no accounts, no analytics, no tracking and no advertising.
- The app makes no network calls except the optional Brief Saathi request. A browser test checks that no other external requests are made.
- Users are told not to type confidential information into the helper chat, because that chat is processed by an external provider.
- The example requests in the app are written by the team. No real client data is bundled.

## Security

- **Injection safety:** request text is always rendered as text, never as HTML or script. A test pastes script-like input and checks that nothing runs.
- **Validated storage and imports:** saved data and imported JSON backups are validated before use. Corrupted data is reset with an in-app notice, and a render error shows a safe recovery screen.
- **Link safety:** share links are size-limited, expire, and are validated before rendering. Malformed, expired or oversized links show an error page.
- **Headers:** the deployed site sends a strict Content-Security-Policy (`default-src 'self'`, `connect-src 'self'`), `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`.
- **Secrets:** the Gemini key is read only on the server from `GEMINI_API_KEY`. It is not in the source, not in a `VITE_` variable, and `.env*` files are git-ignored except `.env.example`.
- **Helper endpoint limits:** the function validates the method and message, limits message length, keeps only a short chat history, applies a request timeout, and has a best-effort per-IP rate limit.
- **Helper scope:** Brief Saathi is given a fixed BriefReady FAQ and refuses everything else with a fixed sentence.

## Accessibility

Implemented:

- Semantic controls (buttons, links, form fields, headings and landmarks) with labels, and ARIA attributes on custom widgets such as menus, dialogs and the tutorial.
- Visible keyboard focus indicators.
- Full keyboard operation, including skipping the landing screen and the tutorial with the keyboard.
- Reduced-motion support: animations stop or simplify when the user prefers reduced motion, including the landing figure.
- Touch-friendly targets and layouts tested at phone, tablet and desktop widths.
- Colour is never the only signal: sections use labels, icons and underline styles as well.
- A dark theme with light text for readability.

The axe E2E test scanned four screens—landing, generated brief, client answer page, and client confirmation page—and found 0 serious or critical violations.

Known gaps: it has not been tested with real screen reader users; the landing animation is decorative; and Hinglish findings are explained in English only.

## Fairness and honesty about limits

- **Language:** English is the main language. Common Hinglish vague terms and negations are detected. Other phrasing and other languages may be missed, and a missed term simply does not appear, rather than being guessed.
- **Rules, not understanding:** the analyzer is rule-based. It can miss unusual phrasing and can mis-split an unusual sentence. That is why every item is shown with its quote for review.
- **Evaluation scope:** the reported 100% scores come from a team-written test corpus. They are not a claim about unseen requests. See `docs/TESTING.md`.
- **No legal weight:** a brief is a draft for discussion, not a contract or an estimate.

## AI use and disclosure

- **In the product:** the only AI is the optional Brief Saathi helper (Google Gemini, via a server function). It receives chat messages only. Brief analysis uses no AI.
- AI coding assistants (GitHub Copilot in VS Code) were used during development. The team defined the requirements, designed the rules and the Grounding Guard, reviewed every change, wrote and ran the tests, and decided what shipped. Brief analysis itself uses no AI.
- **Third-party material:** `src/components/ui/particle-agent.tsx`. SOURCE AND LICENCE: Source and licence were not stated in the file we received (a component snippet provided with an integration prompt). It is used as supplied, with only small fixes for building in our project, and it is credited here as third-party code. Other libraries are listed in `package.json` and used under their licences.
