import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import DashboardClient from './DashboardClient';

export const metadata = {
  title: 'Dashboard — SyncCanvas',
  description: 'Your collaborative whiteboards',
};

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: boards } = await supabase
    .from('boards')
    .select('id, name, created_at, updated_at')
    .eq('owner_id', user.id)
    .order('updated_at', { ascending: false });

  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name, color')
    .eq('id', user.id)
    .single();

  return (
    <DashboardClient
      initialBoards={boards || []}
      userId={user.id}
      displayName={profile?.display_name || user.email?.split('@')[0] || 'User'}
      userColor={profile?.color || '#6965db'}
    />
  );
}
