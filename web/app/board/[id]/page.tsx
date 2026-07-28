import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import BoardCanvas from '@/components/canvas/BoardCanvas';
import type { Metadata } from 'next';

interface Props {
  params: { id: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return {
    title: `Board — SyncCanvas`,
    description: 'Collaborative whiteboard',
  };
}

export default async function BoardPage({ params }: Props) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: board, error } = await supabase
    .from('boards')
    .select('*')
    .eq('id', params.id)
    .single();

  if (error || !board) {
    redirect('/dashboard');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name, color')
    .eq('id', user.id)
    .single();

  return (
    <BoardCanvas
      boardId={params.id}
      boardName={board.name}
      initialElements={board.elements || []}
      userId={user.id}
      displayName={profile?.display_name || user.email?.split('@')[0] || 'User'}
      userColor={profile?.color || '#6965db'}
      isOwner={board.owner_id === user.id}
    />
  );
}
