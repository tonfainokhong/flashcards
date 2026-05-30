import { createClient, type SupabaseClient, type AuthChangeEvent, type Session } from '@supabase/supabase-js';
import type { Deck, Card, ReviewLog } from '../../types/schema';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (client) return client;
  if (!supabaseUrl || !supabaseAnonKey) return null;
  client = createClient(supabaseUrl, supabaseAnonKey);
  return client;
}

export function isCloudConfigured(): boolean {
  return !!supabaseUrl && !!supabaseAnonKey;
}

// --- Auth helpers ---

export async function signInWithGoogle(): Promise<void> {
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase not configured');
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google' });
  if (error) throw error;
}

export async function signInWithMagicLink(email: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase not configured');
  const { error } = await sb.auth.signInWithOtp({ email });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.auth.signOut();
  if (error) throw error;
}

export async function getSession(): Promise<Session | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session;
}

export function onAuthStateChange(cb: (event: AuthChangeEvent, session: Session | null) => void): () => void {
  const sb = getSupabase();
  if (!sb) return () => {};
  const { data } = sb.auth.onAuthStateChange(cb);
  return () => data.subscription.unsubscribe();
}

// --- Cloud CRUD ---

export async function pushDecks(ownerId: string, decks: Deck[]): Promise<void> {
  const sb = getSupabase();
  if (!sb || decks.length === 0) return;
  const rows = decks.map((d) => ({ ...d, ownerId }));
  const { error } = await sb.from('decks').upsert(rows, { onConflict: 'id' });
  if (error) throw error;
}

export async function pushCards(ownerId: string, cards: Card[]): Promise<void> {
  const sb = getSupabase();
  if (!sb || cards.length === 0) return;
  const rows = cards.map((c) => ({ ...c, ownerId }));
  const { error } = await sb.from('cards').upsert(rows, { onConflict: 'id' });
  if (error) throw error;
}

export async function pushReviewLogs(ownerId: string, logs: ReviewLog[]): Promise<void> {
  const sb = getSupabase();
  if (!sb || logs.length === 0) return;
  const rows = logs.map((l) => ({ ...l, ownerId }));
  const { error } = await sb.from('review_logs').upsert(rows, { onConflict: 'id' });
  if (error) throw error;
}

export async function pullDecks(ownerId: string): Promise<Deck[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb.from('decks').select('*').eq('ownerId', ownerId);
  if (error) throw error;
  return (data ?? []).map(({ ownerId: _, ...rest }) => rest as Deck);
}

export async function pullCards(ownerId: string): Promise<Card[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb.from('cards').select('*').eq('ownerId', ownerId);
  if (error) throw error;
  return (data ?? []).map(({ ownerId: _, ...rest }) => rest as Card);
}

export async function pullReviewLogs(ownerId: string): Promise<ReviewLog[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb.from('review_logs').select('*').eq('ownerId', ownerId);
  if (error) throw error;
  return (data ?? []).map(({ ownerId: _, ...rest }) => rest as ReviewLog);
}

export async function deleteCloudDeck(ownerId: string, deckId: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  await sb.from('cards').delete().eq('ownerId', ownerId).eq('deckId', deckId);
  await sb.from('decks').delete().eq('ownerId', ownerId).eq('id', deckId);
}

export async function deleteCloudCard(ownerId: string, cardId: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  await sb.from('cards').delete().eq('ownerId', ownerId).eq('id', cardId);
}
