<div align="center">

# BriefReady

### Clarify. Quote. Build.

**Turn vague client requests into clear, quote-backed project briefs**

**TryHackMe Hackathon · Team PseudoCoders**
*A scoping assistant for freelancers and small teams that never invents a requirement*

*"Every confirmed item is backed by the client's own words."*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-tryhackme--five.vercel.app-0A66C2?style=for-the-badge&logo=vercel&logoColor=white)](https://tryhackme-five.vercel.app/)
[![Source Code](https://img.shields.io/badge/Source%20Code-GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/naiya2706/TRYHACKME)

![Hackathon](https://img.shields.io/badge/TryHackMe-Hackathon-FF9933?style=flat-square)
![Status](https://img.shields.io/badge/status-working%20prototype-orange?style=flat-square)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-174%20tests-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-21%20E2E-2EAD33?style=flat-square&logo=playwright&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-deployed-000000?style=flat-square&logo=vercel&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-chat%20helper%20only-4285F4?style=flat-square&logo=google&logoColor=white)

</div>

---

BriefReady helps freelancers, agencies and small teams turn the words a client actually sent into a draft brief they can review together. Paste a vague request and get an editable brief that separates **Confirmed**, **Unclear**, **Missing** and **Out of scope** items, quotes the client's exact words, builds a deliverables checklist, and ranks the questions to ask the client next. The client can answer through a shareable link, and their replies are merged back into the brief with conflicts flagged.

> **BriefReady drafts. You and your client decide.** It never guesses a requirement; every automatically confirmed item points back to an exact quote.

## Quick Links

| | |
|---|---|
| 🌐 **Live demo** | [tryhackme-five.vercel.app](https://tryhackme-five.vercel.app/) |
| 💻 **Source code** | [github.com/naiya2706/TRYHACKME](https://github.com/naiya2706/TRYHACKME) |
| 🏗️ **Architecture notes** | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| 🧪 **Testing and evaluation** | [docs/TESTING.md](docs/TESTING.md) |
| 🧭 **Responsible design** | [docs/RESPONSIBLE_DESIGN.md](docs/RESPONSIBLE_DESIGN.md) |
| 📝 **Development log** | [docs/DEVELOPMENT_LOG.md](docs/DEVELOPMENT_LOG.md) |

> **Status: working prototype.** There is no demo account because the app has no login; open the live demo and use it directly. See [Privacy and Data Status](#privacy-and-data-status).

## Table of contents

- [The problem and our solution](#the-problem-and-our-solution)
- [Why BriefReady](#why-briefready)
- [What makes it different](#what-makes-it-different)
- [Privacy and Data Status](#privacy-and-data-status)
- [Key Features](#key-features)
- [Worked example](#worked-example)
- [Hinglish and client replies](#hinglish-and-client-replies)
- [How it works (data flow)](#how-it-works-data-flow)
- [Key improvements](#key-improvements)
- [Tech Stack](#tech-stack)
- [Feasibility and viability](#feasibility-and-viability)
- [Measured results](#measured-results)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Application Workflow](#application-workflow)
- [Cross-Device Testing](#cross-device-testing)
- [AI and external services disclosure](#ai-and-external-services-disclosure)
- [Screenshots](#screenshots)
- [Project Structure](#project-structure)
- [Security Notes](#security-notes)
- [Team](#team)
- [Roadmap](#roadmap)
- [Design decisions and limitations](#design-decisions-and-limitations)

## The problem and our solution

| Problem today | BriefReady's answer |
|---|---|
| **Vague requests** — "Build a modern website quickly" hides pages, features, content, deadline and budget. | **Structured brief** — A rules engine sorts the text into Confirmed, Unclear, Missing and Out of scope, with a deliverables checklist. |
| **Scope creep and mismatched expectations** — Estimates are built on assumptions nobody wrote down. | **Quote-backed items** — Each confirmed or unclear item carries the client's exact words and character offsets. Nothing is inferred. |
| **No clear next step** — It is hard to know which questions matter most. | **Ranked client questions** — Missing decisions become prioritized questions with Open, Answered or Conflicting status. |
| **Back-and-forth gets lost** — Later replies contradict earlier ones and nobody notices. | **Reply merge and conflict tracking** — Replies are matched to questions, and changed deadlines, budgets, page counts and platforms are flagged for an explicit choice. |
| **Clients answer in chat threads** — Answers are scattered. | **Client answer link** — The client answers on a no-login web page and sends back one structured reply to merge. |

## Why BriefReady

Scoping a project from a one-line message usually means guessing, then discovering later that the client meant something else. Freelancers often keep this in their heads or in a messy chat thread, which makes later disagreements hard to settle.

BriefReady turns that message into something both sides can review: what was clearly said (with proof), what was vague, what is missing, what the client explicitly does not want, and what to ask next. The result is a draft to confirm with the client, not a contract.

## What makes it different

- **Grounding Guard** — A confirmed or unclear item is accepted only if the original text sliced at its offsets equals the displayed quote exactly. Anything that fails the check is dropped.
- **Deterministic, rule-based analysis** — No AI is used to analyze a brief. The same input always gives the same output, and it runs entirely in the browser.
- **Out-of-scope awareness** — Negations such as "we do not need a contact form" or "admin panel nahi chahiye" stay out of the deliverables.
- **English and Hinglish** — Vague words and negations in both are detected, with English explanations and questions.
- **Client review links with no server** — Each share link carries the brief title and either questions or confirmed item text in the URL fragment; the original request is never included.
- **Portable output** — PDF, DOCX, Markdown, plain text, client email and JSON backup with import and restore.
- **Honest helper** — Brief Saathi answers questions about the app only, and politely refuses everything else.

## Privacy and Data Status

- Brief analysis, history, editing and document generation run **in your browser**. Briefs are saved in `localStorage` on your own device and are not uploaded anywhere.
- The only server call is the optional **Brief Saathi** chat helper, which receives your chat messages only, never the request text or the brief. See [AI and external services disclosure](#ai-and-external-services-disclosure).
- The example requests inside the app are written by the team for demonstration. No real client data is bundled.
- A generated brief is a **draft**. Review and confirm every item with your client before treating it as agreed scope.

## Key Features

### Brief analysis

- Original request shown verbatim with inline highlights for confirmed and unclear wording.
- **Confirmed requirements** detected only when the request explicitly contains a matching phrase, each with an exact quote.
- **Unclear wording** for subjective or open-ended terms such as "modern", "quickly", "jaldi" and "thoda simple", with an explanation and a question to ask.
- **Missing decisions** for pages, features, content ownership, deadline, definition of done, budget, platform, design, devices, audience and maintenance.
- **Out of scope** list for exact phrases where the client rejects a feature or page; these never become deliverables.
- Relative deadlines ("next week") are marked unclear until the client gives a calendar date; firm budgets are separated from approximate budgets and caps.
- Feature lists are split into individually quoted requirements.
- Deliverables checklist, ranked client questions, and a weighted completeness score ring.

### Editing and history

- Editable title, notes, items, deliverables and client questions; add, delete (with undo) and move items between sections.
- Reorder questions with drag-and-drop or move up/down controls.
- Live analysis mode and a collapsible change log.
- Local history of up to 20 briefs.

### Client answers and conflict tracking

- **Share questions** creates a compressed client-answer link (valid for 30 days).
- The client answers on a hash-routed page with no login and copies a reply in the versioned `[BRIEFREADY-REPLY v1]` format.
- **Merge reply** analyzes the reply together with the original; new details are labelled "From client reply" and resolved missing decisions leave the list.
- Replies are matched to question IDs or clearly stated categories; repeated identical replies are ignored.
- Changed deadlines, budgets, page counts and platform or device choices are flagged as **Conflicting** and shown beside the earlier quote.
- Resolve each conflict by keeping the old value, using the new value, or marking it **To be confirmed**.
- Answered / Open / Conflicting counts and a completeness change after every merge.
- **Share for confirmation** creates a read-only link with the brief title and confirmed item text only; the link expires after 30 days.
- The client can Agree or Disagree with each item and copy a versioned `[BRIEFREADY-CONFIRM v1]` response. Merging it marks agreements **Client confirmed** and disagreements **Conflicting**, including any client note.

### Export and backup

- Copy as Markdown, plain text, client email, or questions only.
- Export **PDF** and **DOCX** (generated in the browser and loaded on demand), plus Markdown and JSON.
- Import and restore a validated JSON backup between browsers.

### Onboarding and helper

- Once-per-session landing screen with a progress bar, a skip option, and a guided 8-step tour with a "Skip tutorial" button and replay control.
- English, Hinglish and email-style example requests.
- **Brief Saathi**, a chat helper for product help, with an offline local fallback.

### Platform-wide

- Responsive phone, tablet and desktop layouts.
- Keyboard focus indicators, semantic controls, reduced-motion support and touch-friendly targets.
- Safe recovery from corrupted saved data and a render-error boundary.
- Request text is always rendered as text, never executed.

## Worked example

**Request**

> Build a modern website quickly

**BriefReady identifies**

- **Confirmed:** Project type: website — quote: “website”
- **Unclear:** “modern” (subjective visual direction) and “quickly” (no date or timeline)
- **Missing:** pages and screens, features, content ownership, deadline, definition of done and other decisions not stated
- **Deliverables:** a website build plus items marked “To be confirmed”
- **Questions:** What pages and features are needed? Who provides the content? What is the launch date and how will completion be approved?

“Modern” and “quickly” are never converted into requirements; their exact spans stay highlighted and are paired with clarification prompts.

**Exclusions and approximate values**

> We do not need a contact form. Launch next week. Budget around $5k.

The contact form goes to **Out of scope**, “next week” and “around $5k” become **Unclear**, and none of them are confirmed.

## Hinglish and client replies

`Bhai ek modern website jaldi chahiye, thoda simple rakhna` flags “modern” as English unclear wording and “jaldi” and “thoda simple” as Hinglish. Each Hinglish finding has an English explanation, a clarification question and a language badge.

Hinglish exclusions work per clause: in `Admin panel nahi chahiye, website 5 pages ka chahiye, budget Rs 20,000.` only “Admin panel nahi chahiye” goes to Out of scope, while the website, 5 pages and the budget stay confirmed.

After the client replies with `Need 5 pages and a contact form. Launch by March 20, 2027. Budget $4,000. We will provide all copy and images.`, use **Merge reply**. Newly confirmed details keep exact quotes from the combined source, are labelled “From client reply”, and the score change is recorded in the change log. If a later reply gives a different deadline or budget, it appears as **Conflicting** until you choose.

## How it works (data flow)

```text
┌──────────────────────────────────────────────────────────────────────┐
│ 1  ANALYZE (in the browser)                                          │
│    Paste request                                                     │
│    → Rules engine: sentences, 12 categories, English + Hinglish      │
│    → Grounding Guard keeps only exact-quote items                    │
└───────────────────────────────┬──────────────────────────────────────┘
                                ▼
┌──────────────────────────────────────────────────────────────────────┐
│ 2  REVIEW & ASK                                                      │
│    Edit Confirmed / Unclear / Missing / Out of scope                 │
│    → Ranked client questions + deliverables checklist                │
│    → Share questions link (title + questions only, no request text)  │
└───────────────────────────────┬──────────────────────────────────────┘
                                ▼
┌──────────────────────────────────────────────────────────────────────┐
│ 3  MERGE & DELIVER                                                   │
│    Client answers on the link page → structured reply                │
│    → Merge reply, flag conflicts, you choose keep / use new / confirm│
│    → Export PDF, DOCX, Markdown, text, email, or JSON backup         │
└──────────────────────────────────────────────────────────────────────┘
```

The code path is **analyzer → store → UI → exporters**. More detail is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Key improvements

The three major improvements in the current build:

1. **Deeper extraction.** Negation and out-of-scope detection (English and Hinglish, clause-level), relative dates, firm versus approximate budgets, and split feature lists, all measured on a labelled corpus (`npm run eval`).
2. **Conflict tracking.** Question IDs with Open, Answered and Conflicting statuses, replies matched to questions, contradicting answers flagged, and an explicit resolve step with a change log.
3. **Client answer link and export.** A no-server client answer page, PDF and DOCX export, and JSON import and restore.

Also included: a reliability pass (error boundary, corrupted-storage recovery, edge-case input tests, CI), the landing screen with guided tutorial, and the Brief Saathi helper.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, strict TypeScript, Vite 7, Tailwind CSS v4 |
| Icons / visuals | Lucide icons, a plain-WebGL particle figure on the landing screen |
| Analysis engine | Deterministic rules, lexicons and offset-based quote checks in TypeScript |
| State and storage | Reducer store with validated `localStorage` persistence |
| Client link | `fflate` compression with base64url URL fragments |
| PDF / DOCX export | `jsPDF` and `docx`, loaded on demand |
| Chat helper | Vercel Node function calling the Google Gemini REST API, plus a local FAQ matcher fallback |
| Testing | Vitest (unit and corpus eval), Playwright (end-to-end), GitHub Actions CI |
| Deployment | Vercel (static app plus one serverless function) |

## Feasibility and viability

| Dimension | Summary |
|---|---|
| **Technical** | A browser-only rules engine with no database or backend to run. The single serverless function is optional and only powers the helper chat. |
| **Operational** | Fits how freelancers already work: paste a message, review the draft, send questions, merge the reply. No account, setup or training needed. |
| **Economic** | Static hosting plus one small function. Brief analysis has no per-use API cost because it makes no AI calls. |
| **Safety and trust** | Nothing is auto-assumed: every confirmed item has an exact quote, and the app asks the user to review every item with the client. |

**Key risks and mitigations**

| Risk | Mitigation |
|---|---|
| Rules miss phrasing they do not know | Transparent rules, a growing labelled corpus, and unmatched topics surface as Missing questions instead of guesses. |
| Hinglish and other languages vary a lot | Common Hinglish vague terms and negations are covered; wider coverage is on the roadmap. |
| Data only lives in one browser | JSON export, import and restore are built in; optional sync is on the roadmap. |
| Helper chat sends text to an external provider | It never receives the request or brief, is clearly disclosed, and has a local offline fallback. |

## Measured results

`npm run eval` runs a **team-written** corpus of 115 labelled requests against 12 categories. It checks that every quote matches its source slice exactly, and compares the rules engine with a simple keyword-only baseline.

| Metric | Rules engine | Keyword baseline |
|---|---:|---:|
| Precision (micro, all categories) | 100% | 80.9% |
| Recall (micro, all categories) | 100% | 78.3% |
| Quote-integrity failures | 0 | not applicable |

> These numbers describe only this included test corpus, which the team wrote alongside the engine. They are **not** a general accuracy claim for unseen client requests.

Test suite at the time of writing: **174 unit tests** and **21 Playwright end-to-end tests**, plus the type-check and production build. See [docs/TESTING.md](docs/TESTING.md) for what each covers.

## Getting Started

### Prerequisites

- Node.js 20 or newer
- npm

### Installation and run

```bash
npm ci
npm run dev
```

The app opens on the Vite development address shown in the terminal (usually `http://localhost:5173/`).

### Run Brief Saathi locally (optional)

The Vite dev server does not serve the Vercel function. To test live Gemini chat locally, create `.env.local` from `.env.example`, set `GEMINI_API_KEY` there, and run:

```bash
npx vercel dev
```

Without the function or key, the local FAQ matcher still answers.

### Production build

```bash
npm run build
npm run preview
```

## Environment Variables

Brief analysis needs **no** environment variables. Only the optional Brief Saathi helper uses them. Copy `.env.example` to `.env.local` for local use, or set them under **Vercel → Settings → Environment Variables**.

| Variable | Required | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | Optional | Server-side key for Brief Saathi. Never put it in source code or a `VITE_` variable. |
| `GEMINI_MODEL` | Optional | Gemini model name. Defaults to `gemini-3.5-flash-lite`. |

Never commit `.env.local` or any real key. `.gitignore` ignores `.env*` and allows only `.env.example`.

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and build the production bundle to `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run TypeScript checking with `tsc --noEmit` |
| `npm test` | Run all unit tests (Vitest) |
| `npm run eval` | Run the labelled-corpus evaluation and quote-integrity checks |
| `npm run test:e2e` | Run Playwright browser tests (install once with `npx playwright install chromium`) |
| `npm run test:watch` | Run Vitest in watch mode |

## Application Workflow

1. Open the app. The landing screen loads and the guided tour offers a quick walkthrough (skip any time).
2. Paste a client request, or pick an English, Hinglish or email-style example, then choose **Generate brief**.
3. Review Confirmed, Unclear, Missing and Out of scope items, edit as needed, and check the deliverables checklist.
4. Open **Copy / Export** and choose **Share questions** for open questions or **Share for confirmation** for confirmed scope.
5. The client answers questions or agrees/disagrees with each shared item, then copies the structured reply.
6. Paste the reply into **Client reply** and choose **Merge reply**. Confirmation responses mark agreements **Client confirmed** and disagreements **Conflicting** with the client's note.
7. Resolve any conflicting answers: keep the old value, use the new value, or mark it to be confirmed.
8. Export the brief as PDF, DOCX, Markdown, plain text, email or JSON, and restore a JSON backup anywhere.

## Cross-Device Testing

1. Generate a brief on a laptop and choose **Share questions**.
2. Open the copied link on a phone.
3. Answer a few questions and copy the reply.
4. Send the reply to the laptop and merge it.
5. Confirm that the question statuses and completeness score update, and that a contradicting answer appears as **Conflicting**.

## AI and external services disclosure

Brief analysis is deterministic and rule-based and runs locally. The only AI in the product is **Brief Saathi**, which uses Google Gemini through a server function and receives only the chat messages you type. AI coding assistants (GitHub Copilot in VS Code) were used during development. The team defined the requirements, designed the rules and the Grounding Guard, reviewed every change, wrote and ran the tests, and decided what shipped. Brief analysis itself uses no AI.

Using live Brief Saathi sends your chat message (and a few recent chat turns) to this project's server function, which forwards them to Google Gemini along with a fixed BriefReady FAQ instruction. That instruction contains no user brief or request. The original request and generated brief are never included. Chat content therefore leaves the browser, so do not enter sensitive or confidential information. The offline FAQ fallback makes no Gemini call.

Brief Saathi answers only questions about BriefReady. For anything else it replies exactly: *"Not a reliable question. I can only answer questions about BriefReady."*

## Third-party components

`src/components/ui/particle-agent.tsx` is an adapted existing component. SOURCE AND LICENCE: Source and licence were not stated in the file we received (a component snippet provided with an integration prompt). It is used as supplied, with only small fixes for building in our project, and it is credited here as third-party code.

## Screenshots

Project screenshots live in [`docs/screenshots/`](docs/screenshots/).

## Project Structure

```text
.
├── api/                    Vercel server function for Brief Saathi
├── docs/                   Architecture and testing notes
│   └── screenshots/        Project screenshots
├── e2e/                    Playwright browser journeys
├── public/                 Static assets
├── src/
│   ├── assistant/          Saathi knowledge base, matcher, and tests
│   ├── components/         Brief editor, answer page, menus, and UI
│   │   └── ui/             Landing-screen particle figure
│   ├── engine/             Analyzer, rules, lexicons, tests, labelled corpus
│   ├── hooks/              Reducer store and localStorage helpers
│   └── lib/                Share links, restore, clipboard, and exporters
├── .env.example            Safe environment-variable template
├── index.html              HTML shell and viewport metadata
├── package.json            Dependencies and npm scripts
├── vercel.json             Build settings and security headers
└── vite.config.ts          Vite and Vitest configuration
```

## Security Notes

- Request text is rendered as text and is never executed; script-like input is covered by tests.
- Saved data is validated before use; invalid data is reset with an in-app notice, and render errors are contained by an error boundary.
- The deployed app sends a strict Content-Security-Policy (`connect-src 'self'`), `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`.
- Client links carry the brief title and either questions or confirmed item text in the URL fragment, with a 30-day expiry and size limits. Neither link contains the original request; anyone holding a link can read its shared content.
- The Gemini key is read only on the server. The helper endpoint validates and length-limits input, keeps a short chat history, applies a timeout, and has a best-effort per-IP rate limit.
- The analysis engine makes no network calls. Tests mock the Gemini call and never send real requests to Google.

## Team

Team **PseudoCoders**

| Member | Role |
|---|---|
| **Naiya Panchal** | Frontend and UI |
| **Harsh Savalia** | Rule engine and Grounding Guard |
| **Khush Patel** | Testing and QA |

## Roadmap

- Expand English and Hinglish rule coverage, with quote-integrity tests for every new rule.
- Support more Indian languages and mixed-language requests.
- Validate the rules against real, consented freelancer requests, not only the team-written corpus.
- Improve review of successive client replies and their change history.
- Batch export and user-controlled history backup.
- Optional accounts for syncing briefs across devices and sharing them with a team.
- Import a request directly from email or chat tools.

## Design decisions and limitations

- **Deterministic, rule-based analysis:** the engine does not call an AI API and will not infer unstated requirements. Rule coverage is transparent and may miss phrasing it does not recognize.
- **Language coverage:** English is the primary language. Common Hinglish vague phrases and negations are detected, with explanations and questions in English; other phrasing and other languages may not be recognized consistently.
- **Browser-only storage:** briefs are saved on the current browser and device. They are not synced or backed up automatically; use JSON export for backups.
- **No accounts:** there is no login, so there is no demo account. Anyone with a client link can read its questions.
- **Reply interpretation:** a client reply is analyzed by the same rules. The client must still review every resulting item and quote.
- **Conflict matching:** conflict checks cover detected deadline, budget, page-count, platform and device values. They do not replace reading the quoted statements.
- **Evaluation scope:** the 100% corpus scores come from a team-written corpus and are not a guarantee on unseen requests.
- **Helper chat:** Brief Saathi uses an external provider when online; the offline fallback does not.
- **Draft, not contract:** clients should confirm every requirement, estimate and decision before work begins.

---

<div align="center">

**BriefReady drafts. You and your client decide.**

**Team PseudoCoders · TryHackMe Hackathon **

*Developed by- Harsh Savalia · Khush Patel · Naiya Panchal*

</div>
