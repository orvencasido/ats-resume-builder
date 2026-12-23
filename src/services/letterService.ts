import { supabase } from '../lib/supabase';
import type { AuthUser } from './authService';

export function letterErrorMessage(error: unknown): string {
  const code = String((error as { code?: unknown } | null)?.code ?? '');
  switch (code) {
    case 'PGRST205':
    case '42P01':
      return 'The database cannot find the cover_letters table. Ask the site owner to run supabase/cover_letters.sql.';
    case 'PGRST204':
    case '42703':
      return 'The cover_letters columns do not match the app. Ask the site owner to check the database schema.';
    case '42501':
      return 'Database access denied. Ask the site owner to check cover letter permissions.';
    case 'PGRST301':
    case 'PGRST303':
      return 'Your session expired. Keep this tab open and sign in again in a new tab, then retry.';
    default:
      return code ? `Database error (${code}). Please retry.` : 'Check your connection and try again.';
  }
}

export interface Letter {
  id: string;
  updatedAt: string;
  content: {
    title: string;
    name: string;
    email: string;
    phone: string;
    date: string;
    recipient: string;
    company: string;
    role: string;
    body: string;
  };
}

export function newLetter(user: AuthUser, number: number): Letter {
  return {
    id: crypto.randomUUID(),
    updatedAt: new Date().toISOString(),
    content: {
      title: `Cover Letter #${number}`,
      name: user.isGuest ? '' : user.fullName,
      email: user.email,
      phone: '',
      date: new Date().toLocaleDateString('en-US', { dateStyle: 'long' }),
      recipient: 'Hiring Manager',
      company: '',
      role: '',
      body: `I’m writing to apply for the [position] role at [company]. I’m especially interested in [specific project or goal] because [personal connection].

In my work at [organization], I [describe a challenge and the action you took]. This helped [describe the result]. I’d bring that experience to your team to help [specific need from the job posting].

Thank you for considering my application. I’d welcome the opportunity to discuss how I could contribute to your team.`,
    },
  };
}

// The dashboard holds guest letters in memory for the lifetime of the session.
export async function listLetters(user: AuthUser): Promise<Letter[]> {
  if (user.isGuest) return [];
  const { data, error } = await supabase.from('cover_letters')
    .select('id, content, updated_at').eq('user_id', user.id)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data.map(row => ({ id: row.id, content: row.content, updatedAt: row.updated_at }));
}

export async function saveLetter(user: AuthUser, letter: Letter) {
  const saved = { ...letter, updatedAt: new Date().toISOString() };
  if (!user.isGuest) {
    const { error } = await supabase.from('cover_letters').upsert({
      id: saved.id, user_id: user.id, content: saved.content, updated_at: saved.updatedAt,
    });
    if (error) throw error;
  }
  return saved;
}

export async function deleteLetter(user: AuthUser, id: string) {
  if (user.isGuest) return;
  const { error } = await supabase.from('cover_letters').delete()
    .eq('user_id', user.id).eq('id', id);
  if (error) throw error;
}
