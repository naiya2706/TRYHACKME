# BriefReady architecture

## Main brief flow

The application is a Vite React client with one Vercel server function for the optional chat helper. Brief analysis does not use a server or AI.

```text
request text
    ↓
src/engine/analyzer.ts
    ↓ exact quote spans and categorized findings
src/hooks/useBriefStore.ts
    ↓ reducer state, edits, replies, conflicts, history, change log
src/components/*
    ↓
src/lib/exporters.ts + src/lib/documentExports.ts
```

The deterministic analyzer applies category rules and lexicons to the source string. Confirmed and unclear items retain source offsets; the Grounding Guard verifies a quote by checking that the original string slice at those offsets is identical to the displayed quote. Explicit exclusions are maintained separately from deliverables. Missing decisions become questions, not asserted requirements.

The reducer store owns the active brief and up to 20 local history entries. It persists validated state in browser `localStorage`; client-side edits, merges, and conflict decisions update the same record and change log. React components render the state and dispatch user actions. Markdown, text, client-email, questions-only, JSON, PDF, and DOCX exports are generated in the browser. PDF and DOCX dependencies are loaded on demand.

## Client-answer link flow

```text
Copy / Export → Share questions
    ↓
title + question IDs/text/priorities → deflate → base64url
    ↓ URL fragment: #/answer?d=...
client answer page → structured [BRIEFREADY-REPLY v1] text
    ↓ paste or merge in main app
reply parser → store action → analyzer on combined source → UI/exporters
```

The fragment payload does not include the original request. It has a version and expiry timestamp (30 days), and is validated before rendering; malformed, expired, or overlong payloads show an error screen. The fragment is in the link itself, so anyone with the link can read the brief title and questions. Answers stay on the client page until copied. The main app parses the copied reply format, adds the reply to its source, and analyzes the combined text so any quote offsets continue to refer to the displayed combined source.

## Brief Saathi flow

```text
chat panel
    ├── POST /api/saathi (message + recent chat messages only)
    │       ↓
    │   api/saathi.ts (Vercel Node function; server-side GEMINI_API_KEY)
    │       ↓
    │   Google Gemini generateContent REST API + FAQ system instruction
    │
    └── on request failure → local matcher over src/assistant/knowledge.ts
```

The frontend does not pass the brief, original request, or analyzer state to the helper. The function also sends a fixed, built-in product FAQ as the model's system instruction; it contains no user brief or request. The API validates the message, limits its length to 300 characters, keeps at most 12 prior messages (six user/assistant turns), applies a 10-second timeout, and uses a best-effort in-memory limit of 20 requests per IP per minute. The model name is configurable with `GEMINI_MODEL`; the key is read only from `GEMINI_API_KEY` on the server. The helper is optional: without the function or key, the browser's local knowledge-base matcher provides an offline answer or the exact refusal message.

Live helper chat is sent through the app's server and then to Google Gemini. That is the product's only AI runtime feature and its explicit privacy trade-off. Do not put sensitive information in helper chat. Unit and browser tests mock the Gemini fetch or app endpoint and do not call Gemini.

## Key modules

| Area | Implementation |
| --- | --- |
| Rule analysis | `src/engine/analyzer.ts`, `categories.ts`, `lexicons.ts`, `questions.ts` |
| State and persistence | `src/hooks/useBriefStore.ts`, `src/hooks/useLocalStorage.ts` |
| Main UI and client answers | `src/components/BriefView.tsx`, `src/components/AnswerPage.tsx` |
| Link and reply formats | `src/lib/shareLinks.ts`, `src/lib/replyFormat.ts` |
| Backup validation and exports | `src/lib/restore.ts`, `src/lib/exporters.ts`, `src/lib/documentExports.ts` |
| Saathi | `src/assistant/knowledge.ts`, `src/assistant/matcher.ts`, `src/components/BriefSaathi.tsx`, `api/saathi.ts` |
