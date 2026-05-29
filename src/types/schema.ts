// §8 types verbatim from PRD_AND_SCHEMA.md

export type CardType = "definition" | "scenario" | "theory_map" | "confusable_pair" | "fact_stat" | "sequence";

export interface FsrsState {
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  reps: number;
  lapses: number;
  state: number;
  last_review: string | null;
}

export interface ReviewLog {
  id: string;
  cardId: string;
  rating: number;
  reviewedAt: string;
}

export interface CardBase {
  id: string;
  deckId: string;
  type: CardType;
  fsrs: FsrsState;
  createdAt: string;
  updatedAt: string;
}

export interface DefinitionCard extends CardBase {
  type: "definition";
  front: string;
  back: string;
}

export interface ScenarioCard extends CardBase {
  type: "scenario";
  front: string;
  back: string;
}

export interface TheoryMapCard extends CardBase {
  type: "theory_map";
  front: string;
  back: string;
}

export interface ConfusablePairCard extends CardBase {
  type: "confusable_pair";
  front: string;
  conceptA: string;
  conceptB: string;
  correct: "A" | "B";
  explanation: string;
}

export interface FactStatCard extends CardBase {
  type: "fact_stat";
  front: string;
  value: string;
  note?: string;
  inSet?: boolean;
  setLabel?: string;
  siblingValues?: number[];
}

export interface SequenceStep {
  label: string;
  range?: string;
}

export interface SequenceCard extends CardBase {
  type: "sequence";
  title: string;
  steps: SequenceStep[];
}

export type Card =
  | DefinitionCard
  | ScenarioCard
  | TheoryMapCard
  | ConfusablePairCard
  | FactStatCard
  | SequenceCard;

export interface Deck {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppData {
  decks: Deck[];
  cards: Card[];
  reviewLogs: ReviewLog[];
  schemaVersion: number;
}

export interface SyncMeta {
  ownerId: string | null;
  lastSyncedAt: string | null;
  pendingChanges: boolean;
}
