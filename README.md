# BriefReady

**Turn vague client requests into clear, quote-backed project briefs.**

Vague project requests lead to mismatched expectations, scope creep, and estimates built on assumptions. BriefReady helps freelancers and small teams turn the words a client actually sent into a draft brief they can review together.

## How it works

Paste a request or choose a sample. A deterministic, browser-only rules engine sorts the text into three buckets:

- **Confirmed requirements** are detected only when the original request explicitly contains a matching phrase. Every generated confirmed item carries an exact quote and character offsets back to the source.
- **Unclear wording** calls out subjective or open-ended terms such as “modern” and “quickly,” with an explanation and a question to ask.
- **Missing decisions** highlights important scope details not stated in the request, such as pages, features, content ownership, a deadline, acceptance criteria, budget, and platform.

The brief also includes a deliverables checklist, prioritized client questions, and a completeness score. The score reflects how many weighted decision areas have explicit coverage, with a penalty for unclear wording; it is a scoping aid, not a measure of project quality.

BriefReady never infers requirements: each automatically confirmed item must be backed by an exact source quote. Review and edit the draft with your client before treating it as agreed scope.

## Features

- Original request shown verbatim with inline confirmed and unclear highlights
- Editable title, notes, items, deliverables, and client questions
- Undo after deleting an item; move items between review sections
- Reorder questions with drag-and-drop or move-up/down controls
- Live analysis mode and built-in sample requests
- Local history for up to 20 briefs
- Copy as Markdown, plain text, client email, or questions only
- Download Markdown and JSON
- Light and dark themes
- Palette-based backgrounds, a navy page frame, softly animated bubbles, and a bubble cursor
- Keyboard shortcuts
- Responsive phone, tablet, and desktop layouts
- Keyboard focus indicators, semantic controls, reduced-motion support, and touch-friendly targets
- All analysis and saved brief data stay in the browser; no account, backend, or AI service

## Worked example

**Request**

> Build a modern website quickly

**BriefReady identifies**

- **Confirmed:** Project type: website — quote: “website”
- **Unclear:** “modern” (subjective visual direction) and “quickly” (no date or timeline)
- **Missing:** Pages/screens, features, content ownership, deadline, definition of done, and other decisions not stated in the request
- **Deliverables:** A website build plus items pending client confirmation
- **Questions:** What pages and features are needed? Who provides content? What is the launch date and how will completion be approved?
- **Completeness:** Low (4% for this example); both vague terms reduce the score

The “modern” and “quickly” phrases are not converted into requirements. Their exact source spans remain available as highlights and are paired with clarification prompts.

## Technology

- Vite 7, React 19, and strict TypeScript
- Tailwind CSS v4 through `@tailwindcss/vite`
- Lucide icons and Vitest
- A reducer-based state store and localStorage persistence

The interface uses modern browser features where available: the View Transitions API, Popover API, `@starting-style`, scroll-driven animations, container queries, `:has()`, `light-dark()`, OKLCH colors, and `field-sizing`. Unsupported features have CSS or JavaScript fallbacks where needed; reduced-motion preferences are respected.

The visual theme pairs warm cream and yellow with soft blue and deep navy. Small background bubbles drift gently, and the custom cursor follows the same bubble motif. Both decorations are subtle and the bubbles stop moving when reduced motion is enabled.

## Getting started

### Prerequisites

- Node.js 20 or newer
- npm

### Install and run

```sh
npm install
npm run dev
```

### Build, preview, and test

```sh
npm run typecheck
npm run build
npm run preview
npm test
```

## Project structure

```text
.
├── public/                 Static assets
├── src/
│   ├── components/         Brief editor, panels, menus, and UI controls
│   ├── engine/             Deterministic analyzer, categories, rules, and tests
│   ├── hooks/               Reducer store, keyboard shortcuts, and storage helpers
│   ├── lib/                 Export formats and sample requests
│   ├── App.tsx              Application layout and feature orchestration
│   ├── index.css            Design tokens, layout, and browser-feature fallbacks
│   └── main.tsx             React entry point
├── docs/
│   └── screenshots/        Placeholder for project screenshots
├── index.html              HTML shell and viewport metadata
├── package.json            Dependencies and npm scripts
└── vite.config.ts          Vite and Vitest configuration
```

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl` / `⌘` + `Enter` | Generate a brief |
| `Ctrl` / `⌘` + `Shift` + `C` | Copy the brief as Markdown |
| `Ctrl` / `⌘` + `K` | Focus the request input |
| `?` | Toggle the shortcuts guide (when not typing in an editable field) |

## Design decisions and limitations

- **Deterministic, rule-based analysis:** the engine does not call an AI API and will not infer unstated requirements. Rule coverage is intentionally transparent and may miss phrasing it does not recognize.
- **English-focused lexicon:** vague-term detection and many patterns are tuned for English; other languages can be pasted and displayed, but analysis coverage varies.
- **Browser-only storage:** briefs are saved in localStorage on the current browser and device. They are not synced, backed up, or shared automatically.
- **Draft, not contract:** clients should confirm every requirement, estimate, and decision before work begins.

## Screenshots

Add current screenshots to [`docs/screenshots/`](docs/screenshots/) to document the phone, tablet, and desktop layouts.

## Future improvements

- Expand language support and rule coverage with carefully tested examples
- Add clearer ways to review, compare, and confirm changes with a client
- Include more export templates and import/export of saved history
- Add optional screenshot examples and a guided first-run walkthrough

## License

MIT
