-- Supabase SQL: run this in the SQL Editor of your Supabase project.
-- Creates the tables for cloud backup (§8 field names, keyed by ownerId).
-- RLS policies ensure only the authenticated owner can access their own rows.

-- Enable RLS on all tables after creation.

-- ============ DECKS ============
create table if not exists decks (
  id text not null,
  "ownerId" uuid not null references auth.users(id) on delete cascade,
  name text not null,
  "createdAt" text not null,
  "updatedAt" text not null,
  primary key (id)
);

alter table decks enable row level security;

create policy "Owner can manage own decks"
  on decks for all
  using (auth.uid() = "ownerId")
  with check (auth.uid() = "ownerId");

-- ============ CARDS ============
create table if not exists cards (
  id text not null,
  "ownerId" uuid not null references auth.users(id) on delete cascade,
  "deckId" text not null references decks(id) on delete cascade,
  type text not null,
  fsrs jsonb not null,
  "createdAt" text not null,
  "updatedAt" text not null,
  -- Type-specific fields stored as top-level columns (§8 names)
  front text,
  back text,
  "conceptA" text,
  "conceptB" text,
  correct text,
  explanation text,
  value text,
  note text,
  "inSet" boolean,
  "setLabel" text,
  "siblingValues" jsonb,
  title text,
  steps jsonb,
  primary key (id)
);

alter table cards enable row level security;

create policy "Owner can manage own cards"
  on cards for all
  using (auth.uid() = "ownerId")
  with check (auth.uid() = "ownerId");

-- ============ REVIEW LOGS ============
create table if not exists review_logs (
  id text not null,
  "ownerId" uuid not null references auth.users(id) on delete cascade,
  "cardId" text not null,
  rating integer not null,
  "reviewedAt" text not null,
  primary key (id)
);

alter table review_logs enable row level security;

create policy "Owner can manage own review logs"
  on review_logs for all
  using (auth.uid() = "ownerId")
  with check (auth.uid() = "ownerId");
