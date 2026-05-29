# Schema — Product Requirements & Data Schema (v1)

> This is the single source of truth for the v1 build. If anything in the build conflicts with this document, this document wins. If anything here is ambiguous, STOP and ask the owner rather than guessing. Do not add features that are not described here.

---

## 1. One-line product

A private, single-user flashcard web app for college psychology courses that supports four psych-specific card types and schedules review with the FSRS algorithm. The owner creates cards by hand (creation is part of learning) and studies them on a laptop browser. The app is local-first (works offline, instant reads/writes) and backs the owner's data up to the cloud so it survives a cleared browser or a new machine.

## 2. Owner / sole user

One person (the owner). No sharing, no multi-tenant features. There is exactly ONE account, which exists only to authenticate the owner so their cloud backup is private to them. This is single-user auth for data ownership, NOT a user-management system. Do not build sign-up flows for arbitrary users, roles, or invitations.

## 3. Goals of v1

1. Let the owner create, edit, and organize psychology flashcards into decks.
2. Support four card types: Definition, Scenario, Theory-map, Confusable-pair.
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

All four types share ONE underlying card structure (see §8 schema). The `type` field changes (a) the create/edit form fields shown, (b) how the front of the card renders during study, and (c) the study interaction. Do NOT build four separate card entities. Build one `Card` with a `type` discriminator.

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

## 6. Features & user stories (with acceptance criteria)

Acceptance criteria use Given / When / Then. Every criterion must be met for a feature to count as "done."

### 6.1 Deck management
- **Story:** As the owner, I can create, rename, and delete decks so I can organize cards by course or unit.
- **AC1:** Given the deck list, when I click "New deck" and enter a name, then a new empty deck appears in the list.
- **AC2:** Given a deck, when I rename it, then the new name persists after a page refresh.
- **AC3:** Given a deck, when I delete it, then the app asks for confirmation BEFORE deleting, and only deletes after I confirm. (Destructive-action guard, see §10.)
- **AC4:** Given a deck with cards, when I delete it, then its cards are deleted with it (after the same confirmation).

### 6.2 Card creation & editing
- **Story:** As the owner, I can add a card of any of the four types to a deck, and edit or delete it later.
- **AC1:** Given a deck, when I click "Add card" and choose a type, then the form shows exactly the fields for that type (per §5) and no others.
- **AC2:** Given a completed card form, when I save, then the card appears in the deck and persists after refresh.
- **AC3:** Given an existing card, when I edit a field and save, then the change persists and the card's FSRS schedule state is NOT reset (editing content does not reset learning progress).
- **AC4:** Given a card, when I delete it, then the app confirms before deleting.
- **AC5:** Given a confusable-pair form, when I try to save without selecting which option (A/B) is correct, then save is blocked with a clear inline message.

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

### 7.5 Due logic
A card is "due" when its FSRS due date is now or in the past. Study sessions pull due cards only.

## 8. Data schema

The storage layer persists these structures. Use these exact field names everywhere (UI, storage, FSRS glue) to prevent drift. All IDs are strings (UUIDs).

```ts
// The four card types
type CardType = "definition" | "scenario" | "theory_map" | "confusable_pair";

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

type Card =
  | DefinitionCard
  | ScenarioCard
  | TheoryMapCard
  | ConfusablePairCard;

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
  schemaVersion: number;  // start at 1; lets future migrations detect old data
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

v1 is complete when every acceptance criterion in §6 passes, FSRS scheduling works per §7, data persists locally and backs up/restores via the cloud per §6.5 and §9, and the UI uses the owner-approved design tokens. The concept-map is NOT part of v1 (cut by owner to protect the timeline).
