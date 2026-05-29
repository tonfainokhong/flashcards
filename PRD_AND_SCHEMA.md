# Schema — Product Requirements & Data Schema (v1)

> This is the single source of truth for the v1 build. If anything in the build conflicts with this document, this document wins. If anything here is ambiguous, STOP and ask the owner rather than guessing. Do not add features that are not described here.

---

## 1. One-line product

A private, single-user flashcard web app for college psychology courses that supports four psych-specific card types and schedules review with the FSRS algorithm. The owner creates cards by hand (creation is part of learning) and studies them on a laptop browser. The app is local-first (works offline, instant reads/writes) and backs the owner's data up to the cloud so it survives a cleared browser or a new machine.

## 2. Owner / sole user

One person (the owner). No sharing, no multi-tenant features. There is exactly ONE account, which exists only to authenticate the owner so their cloud backup is private to them. This is single-user auth for data ownership, NOT a user-management system. Do not build sign-up flows for arbitrary users, roles, or invitations.

## 3. Goals of v1

1. Let the owner create, edit, and organize psychology flashcards into decks.
2. Support six card types: Definition, Scenario, Theory-map, Confusable-pair, Fact-stat, Sequence.
3. Schedule reviews using real FSRS (via the `ts-fsrs` library) so studying is spaced correctly.
4. Provide a focused study session UI: flip-and-rate for most cards, multiple-choice for confusable-pairs.
5. Be local-first: all data reads/writes happen locally and the app works offline.
6. Back the owner's data up to the cloud automatically, behind a single-user login, so data survives a cleared browser or a new machine.
7. Look clean and intentional, using a design-token set the owner approves before UI work begins.

## 4. Explicit NON-goals for v1 (do not build these)

- No AI / LLM card generation. All cards are typed by hand.
- No PDF / slide / document upload or parsing.
- No concept-map / graph view. (Cut from v1 by owner to protect the timeline; Theory-map cards remain as normal flashcards.)
- No MULTI-user accounts, roles, sharing, or invitations. Exactly one owner account exists, solely to protect the cloud backup (see §2 and §9).
- No Quizlet / Anki import.
- No native mobile app. No tablet or phone optimization (laptop web only).
- No collaboration, sharing, comments, or public decks.
- No audio, video, podcasts, or live transcription.
- No payment, subscription, or pricing.
- No email, notifications, or reminders.

NOTE: Cloud backup and a single-user login ARE in scope (they were excluded in the earlier draft; this supersedes that). See §9.

If a task seems to require any of the above, it is out of scope. Stop and confirm.

## 5. Card types (the core domain model)

All six types share ONE underlying card structure (see §8 schema). The `type` field changes (a) the create/edit form fields shown, (b) how the front of the card renders during study, and (c) the study interaction. Do NOT build separate card entities per type. Build one `Card` with a `type` discriminator.

### 5.1 Definition
- **Purpose:** term ↔ meaning recall.
- **Fields:** `front` (the term/prompt), `back` (the definition/answer).
- **Study interaction:** flip-and-rate. Show front, user thinks, user reveals back, user self-rates recall.

### 5.2 Scenario
- **Purpose:** apply a concept to a novel situation (the question type where psych students lose points).
- **Fields:** `front` (a short vignette describing a situation), `back` (the concept/principle that applies + a one-line why).
- **Study interaction:** flip-and-rate. Identical mechanics to Definition; only the labeling and intent differ.

### 5.3 Theory-map
- **Purpose:** connect a theorist or school to its associated concepts.
- **Fields:** `front` (theorist or school name, e.g. "B.F. Skinner"), `back` (linked concepts/contributions, e.g. "Operant conditioning; reinforcement schedules; behaviorism").
- **Study interaction:** flip-and-rate. Same mechanics as Definition. In v1 this is a normal flashcard; there is no graph/map view.

### 5.4 Confusable-pair
- **Purpose:** discriminate between two commonly-confused concepts (e.g. negative reinforcement vs. punishment).
- **Fields:** `front` (a prompt or scenario that points to ONE of two concepts), `conceptA` (label), `conceptB` (label), `correct` (which of A/B is right: `"A"` or `"B"`), `explanation` (why the correct one fits and the other doesn't).
- **Study interaction:** multiple-choice. Show the prompt and the two options (A and B). User clicks one. App shows correct/incorrect immediately, reveals `explanation`, then converts the result into an FSRS rating (see §7.4).

### 5.5 Fact-stat (added after M1/M2; see §12 amendment)
- **Purpose:** recall a specific value attached to a label, the developmental-psych staple. Covers point statistics ("60% securely attached"), single hard facts ("~X% of teenage girls experience MDD"), and standalone dates/durations ("first attachment: 0-6 weeks").
- **Why cloze:** hiding the value and forcing the owner to produce it is the highest-leverage, lowest-complexity method for isolated facts. Generating the answer (not just recognizing it) is what builds durable memory.
- **Fields:** `front` (the label/context, e.g. "Percentage of infants classified securely attached"), `value` (the answer being tested, e.g. "60%" or "0-6 weeks"), optional `note` (one line of context shown on reveal).
- **Optional set/sum-check:** `inSet` (boolean, default false). When true, the card carries `setLabel` (e.g. "Attachment classifications") and `siblingValues` (number[] of the other members' percentages). At CREATE time, if `inSet` is true and the card's own numeric value plus `siblingValues` do not sum to 100 (±1 for rounding), show a non-blocking warning so the owner can catch a bad stat while encoding it. The warning never blocks saving (some sets legitimately don't sum to 100). Default OFF: most fact-stat cards are standalone and should not be nagged.
- **Study interaction:** cloze. Show `front` with the value blanked. Owner produces the answer mentally (or the UI may offer a reveal), then reveals `value` + `note`, then self-rates with the same four buttons as flip-and-rate (§7.3). FSRS path is identical to flip-and-rate.

### 5.6 Sequence (added after M1/M2; see §12 amendment)
- **Purpose:** learn ordered stages and their boundaries, the other developmental-psych staple (Erikson's stages, attachment phases, Piaget). The tested skill is the ORDER and the age/time ranges at the boundaries, which a flip card does not train.
- **Why order-reconstruction:** arranging scrambled stages into sequence reproduces the actual exam task and forces retrieval of both order and boundaries, where the classic error (fuzzy edges between stages) lives.
- **Fields:** `title` (what the sequence is, e.g. "Bowlby's phases of attachment"), `steps` (ordered array; each step has a `label` e.g. "Pre-attachment" and an optional `range` e.g. "0-6 weeks"). The stored order is the correct order.
- **Study interaction:** order-reconstruction. The app presents the steps scrambled; the owner arranges them into order (drag or up/down controls). On submit, the app checks the arrangement against the stored order, shows which positions are right/wrong and reveals the `range` for each, then maps the result to FSRS (see §7.6).

## 6. Features & user stories (with acceptance criteria)

Acceptance criteria use Given / When / Then. Every criterion must be met for a feature to count as "done."

### 6.1 Deck management
- **Story:** As the owner, I can create, rename, and delete decks so I can organize cards by course or unit.
- **AC1:** Given the deck list, when I click "New deck" and enter a name, then a new empty deck appears in the list.
- **AC2:** Given a deck, when I rename it, then the new name persists after a page refresh.
- **AC3:** Given a deck, when I delete it, then the app asks for confirmation BEFORE deleting, and only deletes after I confirm. (Destructive-action guard, see §10.)
- **AC4:** Given a deck with cards, when I delete it, then its cards are deleted with it (after the same confirmation).

### 6.2 Card creation & editing
- **Story:** As the owner, I can add a card of any of the six types to a deck, and edit or delete it later.
- **AC1:** Given a deck, when I click "Add card" and choose a type, then the form shows exactly the fields for that type (per §5) and no others.
- **AC2:** Given a completed card form, when I save, then the card appears in the deck and persists after refresh.
- **AC3:** Given an existing card, when I edit a field and save, then the change persists and the card's FSRS schedule state is NOT reset (editing content does not reset learning progress).
- **AC4:** Given a card, when I delete it, then the app confirms before deleting.
- **AC5:** Given a confusable-pair form, when I try to save without selecting which option (A/B) is correct, then save is blocked with a clear inline message.
- **AC6:** Given a fact-stat form with "part of a set" enabled, when the card's value plus its sibling values do not sum to ~100, then a non-blocking warning appears but saving is still allowed. When "part of a set" is off (default), no sum logic runs.
- **AC7:** Given a sequence form, when I add steps, then I can order them and the saved order is treated as the correct sequence; when I try to save with fewer than 2 steps, then save is blocked with a clear inline message.

### 6.3 Study session — flip-and-rate (Definition, Scenario, Theory-map)
- **Story:** As the owner, I can study the cards that are due in a deck and rate my recall so FSRS schedules the next review.
- **AC1:** Given a deck, when I start studying, then the app shows only cards that are due now (per FSRS), in FSRS order.
- **AC2:** Given a card front, when I click "Show answer," then the back is revealed and four rating buttons appear: Again, Hard, Good, Easy.
- **AC3:** Given a revealed card, when I click a rating, then FSRS computes the next due date, the card's state is saved, and the next due card is shown.
- **AC4:** Given no cards are due in a deck, when I open study, then the app shows a clear "nothing due, next review in X" state rather than an empty screen.
- **AC5:** Given I finish all due cards, when the session ends, then the app shows a short summary (count reviewed).

### 6.4 Study session — multiple-choice (Confusable-pair)
- **Story:** As the owner, when a due card is a confusable-pair, I answer by choosing A or B and get immediate feedback.
- **AC1:** Given a due confusable-pair card, when it appears, then the prompt and both options (A and B) are shown as clickable choices.
- **AC2:** Given the two choices, when I click one, then the app immediately marks it correct or incorrect and reveals the explanation.
- **AC3:** Given my choice, when it is correct, then it maps to a passing FSRS rating; when incorrect, it maps to "Again." (Exact mapping in §7.4.)
- **AC4:** Given feedback is shown, when I click "Next," then the next due card appears.

### 6.4a Study session — cloze (Fact-stat)
- **Story:** As the owner, when a due card is a fact-stat, the value is hidden and I recall it before revealing.
- **AC1:** Given a due fact-stat card, when it appears, then `front` is shown with the `value` blanked (e.g. a "____" placeholder).
- **AC2:** Given the blanked card, when I click "Reveal," then the `value` and any `note` are shown along with the four self-rating buttons (Again/Hard/Good/Easy).
- **AC3:** Given a revealed card, when I rate it, then FSRS updates and the next due card appears. (Same FSRS path as §7.3.)

### 6.4b Study session — order-reconstruction (Sequence)
- **Story:** As the owner, when a due card is a sequence, I arrange the scrambled steps into the correct order.
- **AC1:** Given a due sequence card, when it appears, then its steps are shown in a scrambled order (never the stored/correct order) and I can rearrange them.
- **AC2:** Given a rearranged sequence, when I submit, then the app marks each position correct/incorrect and reveals each step's `range`.
- **AC3:** Given my submission, when every position is correct, then it maps to `Rating.Good`; when any position is wrong, then it maps to `Rating.Again`. (See §7.6.)
- **AC4:** Given feedback is shown, when I click "Next," then the next due card appears.

### 6.5 Account & cloud backup (single-user)
- **Story:** As the owner, I sign in once so my data is backed up to the cloud and protected as mine.
- **AC1:** Given I am not signed in, when I open the app, then I can sign in via a passwordless method (magic link OR Google sign-in). No password to create or manage.
- **AC2:** Given I am signed in, when I create or change data, then it is written locally first (app stays instant and works offline) and then synced to the cloud backup.
- **AC3:** Given I am offline, when I create or study cards, then everything works against local data and a pending-sync indicator is shown; when I reconnect, then pending changes sync automatically.
- **AC4:** Given I sign in on a fresh browser/machine, when sync completes, then my decks, cards, and FSRS state are restored from the cloud.
- **AC5:** Given a sync conflict (same data changed in two places), when syncing, then the most recently updated record wins (last-write-wins by `updatedAt`); never silently discard data without that rule.
- **AC6:** Given sync fails, when I keep using the app, then it keeps working locally and surfaces a non-blocking "backup not synced" status. Sync failure must NEVER block studying or lose local data.

### 6.6 Persistence (local-first)
- **Story:** As the owner, my decks, cards, and FSRS state survive page refreshes, browser restarts, and (via §6.5) device changes.
- **AC1:** Given any data I create, when I refresh or reopen the browser, then all decks, cards, and review state are intact locally.
- **AC2:** Given the storage layer, when it is implemented, then local persistence and cloud sync sit behind ONE storage interface so UI/FSRS code never touches IndexedDB or the cloud SDK directly. (See §9.)
- **AC3:** Manual "Export data (JSON)" and "Import data (JSON)" remain available as an extra backup, independent of cloud sync.

## 7. FSRS scheduling rules

### 7.1 Library
Use the `ts-fsrs` npm library. DO NOT implement a spaced-repetition algorithm by hand. The scheduling math is the one place a silent bug is invisible and ruins the product, so it must come from the validated library.

### 7.2 Card state
Each card stores its FSRS state (see schema §8: `fsrs` object). New cards begin in the library's default new-card state.

### 7.3 Ratings (flip-and-rate)
Map the four buttons to FSRS grades exactly: Again → `Rating.Again`, Hard → `Rating.Hard`, Good → `Rating.Good`, Easy → `Rating.Easy`. After each rating, call the library to get the updated card state and next due date, then persist.

### 7.4 Ratings (confusable-pair MCQ)
- Correct answer → `Rating.Good`.
- Incorrect answer → `Rating.Again`.
- (v1 keeps this simple; do not add Hard/Easy nuance to MCQ.)

### 7.5 Ratings (fact-stat cloze)
Cloze uses the same four self-rated buttons as flip-and-rate (§7.3). The owner judges their own recall after reveal; no auto-grading. Same mapping, same FSRS call.

### 7.6 Ratings (sequence order-reconstruction)
- All positions correct → `Rating.Good`.
- Any position wrong → `Rating.Again`.
- (Keep it binary in v1, mirroring the MCQ approach; do not add partial-credit nuance.)

### 7.7 Due logic
A card is "due" when its FSRS due date is now or in the past. Study sessions pull due cards only. All six card types share the same FSRS state shape and due logic; only the interaction that precedes the rating differs.

## 8. Data schema

The storage layer persists these structures. Use these exact field names everywhere (UI, storage, FSRS glue) to prevent drift. All IDs are strings (UUIDs).

```ts
// The six card types
type CardType =
  | "definition"
  | "scenario"
  | "theory_map"
  | "confusable_pair"
  | "fact_stat"
  | "sequence";

// FSRS state for a single card. Shape mirrors what ts-fsrs needs to
// reschedule a card. Store the library's card object plus the next due date.
interface FsrsState {
  due: string;            // ISO 8601 datetime — when the card is next due
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  reps: number;
  lapses: number;
  state: number;          // ts-fsrs State enum value (New/Learning/Review/Relearning)
  last_review: string | null; // ISO 8601 datetime or null if never reviewed
}

// A single review event, for history/stats (optional display in v1, but always logged)
interface ReviewLog {
  id: string;
  cardId: string;
  rating: number;         // ts-fsrs Rating enum value
  reviewedAt: string;     // ISO 8601 datetime
}

// Shared base for every card
interface CardBase {
  id: string;
  deckId: string;
  type: CardType;
  fsrs: FsrsState;
  createdAt: string;      // ISO 8601
  updatedAt: string;      // ISO 8601
}

// Type-specific content. Discriminated by `type`.
interface DefinitionCard extends CardBase {
  type: "definition";
  front: string;          // term / prompt
  back: string;           // definition / answer
}

interface ScenarioCard extends CardBase {
  type: "scenario";
  front: string;          // vignette
  back: string;           // concept that applies + one-line why
}

interface TheoryMapCard extends CardBase {
  type: "theory_map";
  front: string;          // theorist or school
  back: string;           // linked concepts / contributions (human-readable)
}

interface ConfusablePairCard extends CardBase {
  type: "confusable_pair";
  front: string;          // prompt/scenario pointing at ONE of the two concepts
  conceptA: string;       // option A label
  conceptB: string;       // option B label
  correct: "A" | "B";     // which option is correct
  explanation: string;    // why correct fits and the other doesn't
}

interface FactStatCard extends CardBase {
  type: "fact_stat";
  front: string;          // the label/context, e.g. "% of infants securely attached"
  value: string;          // the answer being tested, e.g. "60%" or "0-6 weeks"
  note?: string;          // optional one-line context shown on reveal
  // Optional set membership for the sum-check helper. Default OFF.
  inSet?: boolean;        // when true, run the create-time sum warning
  setLabel?: string;      // e.g. "Attachment classifications"
  siblingValues?: number[]; // the OTHER members' numeric percentages (this card's own value excluded)
}

interface SequenceStep {
  label: string;          // e.g. "Pre-attachment"
  range?: string;         // optional, e.g. "0-6 weeks"
}

interface SequenceCard extends CardBase {
  type: "sequence";
  title: string;          // e.g. "Bowlby's phases of attachment"
  steps: SequenceStep[];  // STORED IN CORRECT ORDER; minimum 2 steps
}

type Card =
  | DefinitionCard
  | ScenarioCard
  | TheoryMapCard
  | ConfusablePairCard
  | FactStatCard
  | SequenceCard;

interface Deck {
  id: string;
  name: string;
  createdAt: string;      // ISO 8601
  updatedAt: string;      // ISO 8601
}

// The full persisted state of the app
interface AppData {
  decks: Deck[];
  cards: Card[];
  reviewLogs: ReviewLog[];
  schemaVersion: number;  // now 2 (added fact_stat + sequence types). Bumped from 1; see §12. Existing v1 cards remain valid; new fields are optional/type-specific so no destructive migration is needed.
}

// Sync metadata, tracked separately from AppData (local only; not pushed as content)
interface SyncMeta {
  ownerId: string | null;   // the authenticated owner's user id; null when signed out
  lastSyncedAt: string | null; // ISO 8601 of last successful cloud sync
  pendingChanges: boolean;  // true if local has unsynced edits
}
```

NOTE on cloud shape: in the cloud backup (Supabase), store rows keyed by `ownerId` plus the same `updatedAt` timestamps so last-write-wins (PRD §6.5 AC5) can be enforced per record. The cloud schema mirrors these types; do not invent new field names for the cloud copy.

## 9. Storage & sync (local-first, cloud backup)

**Architecture: local is the source of truth; cloud is the backup/sync target.**

- **Local layer:** persist `AppData` in IndexedDB (use a thin wrapper such as `idb`). All app reads and writes hit local first, so the UI is instant and fully functional offline.
- **Cloud layer:** use a managed backend (Supabase recommended: hosted Postgres + built-in passwordless/Google auth). The cloud holds a per-owner copy of the data for backup and cross-device restore.
- **One interface:** UI and FSRS code talk ONLY to a single storage module (e.g. `getDecks()`, `saveCard()`, `signIn()`, `syncNow()`). That module internally handles IndexedDB and the Supabase SDK. UI/FSRS code must NEVER import IndexedDB or Supabase directly. This isolation is a hard requirement.
- **Sync behavior:**
  - On write: save locally, mark `pendingChanges = true`, then attempt a background push to cloud.
  - On sign-in / app load (online): pull cloud data, reconcile with local using last-write-wins by `updatedAt` per record (PRD §6.5 AC5), then clear `pendingChanges` on success.
  - On offline: queue changes locally; sync when connectivity returns.
  - Sync failure must never block the UI or lose local data; surface a non-blocking status only.
- **Auth:** exactly one owner. Passwordless (magic link) or Google sign-in via the managed backend. No password storage, no sign-up-for-anyone flow, no roles. Do NOT enter or store passwords in app code (per security rules, the owner authenticates themselves through the provider's flow).
- **Manual backup:** keep "Export data (JSON)" and "Import data (JSON)" as an independent safety net, separate from cloud sync.
- **Secrets:** the Supabase project URL and anon/public key go in environment variables (`.env`, git-ignored), never hard-coded. Use only the public/anon key client-side; never embed service-role keys in the front end.

## 10. Guardrails (owner-mandated, non-negotiable)

- **Destructive actions** (delete deck, delete card, import-overwrite) MUST show a confirmation step before executing. Never delete on a single click.
- **No silent data loss.** Import that overwrites existing data must warn first. Sync conflicts resolve by last-write-wins on `updatedAt` (§6.5 AC5), never by silently dropping data outside that rule.
- **Sync never blocks or destroys.** A failed or offline sync must keep the app fully usable on local data and must never delete local data.
- **No scope additions.** Do not add features beyond §5–§6 without asking.
- **Honesty over progress.** If something can't be done as specified, say so and stop; do not fake it or stub it silently.

## 11. Done = all of this

v1 is complete when every acceptance criterion in §6 passes for all SIX card types, FSRS scheduling works per §7, data persists locally and backs up/restores via the cloud per §6.5 and §9, and the UI uses the owner-approved design tokens. The concept-map is NOT part of v1 (cut by owner to protect the timeline).

## 12. Amendment: adding fact-stat + sequence AFTER M1/M2 (read before implementing)

This amendment was added after milestones M1 (storage + deck CRUD) and M2 (card create/edit/delete for the original four types) were already implemented in the codebase. Apply it as an incremental change, NOT a rebuild.

**Do NOT regenerate or rewrite M1/M2 code.** The existing storage module, deck CRUD, and the four original card forms stay. Extend them.

**What this amendment adds:**
1. Two new `CardType` members: `fact_stat` and `sequence` (§5.5, §5.6, §8).
2. Two new create/edit forms following the EXISTING M2 form pattern (§6.2 AC6, AC7).
3. A cloze study render (§6.4a) and an order-reconstruction study render (§6.4b).
4. FSRS rating mappings for both (§7.5, §7.6) — reuse the existing FSRS glue; only the pre-rating interaction is new.

**Migration / data safety:**
- Bump `schemaVersion` from 1 to 2.
- This is an ADDITIVE change. All new fields live only on the new card types; existing stored cards (definition/scenario/theory_map/confusable_pair) are unaffected and must continue to load unchanged.
- On load, if `schemaVersion` is 1, set it to 2 in place. Do NOT transform, re-key, or delete any existing card. No destructive migration.
- Verify after implementing: existing cards created before this change still open, study, and schedule exactly as before.

**Milestone placement (revised):**
- **M2.5 (do now, right after M2):** schema change + the two new create/edit forms. Verify AC6 and AC7.
- **M3 (folds in):** add the fact-stat cloze study render alongside flip-and-rate (mechanically similar). Verify §6.4a.
- **M4 (folds in):** add the sequence order-reconstruction render alongside confusable-pair MCQ (both are non-flip, checked interactions). Verify §6.4b.
- M5 (auth + cloud sync) and M6 (design pass) are unchanged.

**Scope guard:** still no concept-map, no AI generation, no extra types beyond these six. If the order-reconstruction UI (drag-and-drop) is running long, an up/down-arrow reorder control satisfies all of §6.4b without drag-and-drop; ship that rather than cutting the type. Confirm with the owner before any other reduction.
