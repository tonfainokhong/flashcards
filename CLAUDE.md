# CLAUDE.md — Schema flashcard app

Personal, single-user psychology flashcard web app. Full spec: `PRD_AND_SCHEMA.md` (read it; it wins over anything here on conflict).

> STATUS: M1 (storage + deck CRUD) and M2 (original four card-type forms) are already built. The `fact_stat` and `sequence` types are an ADDITIVE amendment, see PRD §12. Do not regenerate M1/M2 code. Bump schemaVersion 1→2 non-destructively.

## Stack (locked)
- React + TypeScript + Vite
- Tailwind for styling
- `ts-fsrs` for ALL spaced-repetition scheduling
- IndexedDB via `idb` wrapper for local-first persistence
- Supabase for single-user auth + cloud backup/sync
- Single-page app, laptop web only

## Non-negotiable rules
- NEVER hand-write a spaced-repetition algorithm. Use `ts-fsrs`.
- ONE `Card` entity with a `type` discriminator (`definition` | `scenario` | `theory_map` | `confusable_pair` | `fact_stat` | `sequence`). Not separate entities per type.
- Local-first: reads/writes hit local IndexedDB first; cloud is background backup. ALL persistence AND sync go through the single storage module. UI/FSRS code never touches IndexedDB or the Supabase SDK directly.
- Single owner account only (protects the backup). Passwordless/Google sign-in. Never write or store passwords in code. Supabase URL + anon key in env vars only; never hard-code secrets; never put service-role keys in the front end.
- Sync never blocks the UI or deletes local data; conflicts resolve last-write-wins by `updatedAt`.
- Use the exact field names from PRD §8. No renaming, no drift.
- Every destructive action (delete deck/card, overwrite import) confirms before executing.
- Plan before coding. Get design tokens approved by the owner before styling any UI.

## Do NOT build (out of scope for v1)
AI/LLM card generation, file/PDF upload, MULTI-user accounts/roles/sharing/invitations, Quizlet/Anki import, mobile/tablet optimization, collaboration, audio/video, payments, notifications, concept-map/graph view. (Single-user auth + cloud backup ARE in scope.) If a task seems to need an out-of-scope item, stop and ask.

## Behavior
- If a requirement is ambiguous or conflicting, STOP and ask. Do not guess.
- If something can't be done as specified, say so plainly and stop. Never silently stub or fake.
- Do not add features/libraries/screens not in the PRD without asking.
- After each milestone, self-check against the acceptance criteria in PRD §6 and report pass/fail honestly.
- Do not delete/overwrite files outside the project dir; confirm destructive file ops.

## Commands
<!-- Fill these in once the project is scaffolded, e.g.: -->
- Dev server: `npm run dev`
- Build: `npm run build`
- Lint: `npm run lint`
- Test: `npm run test`
