import React, { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import LoginPage from './pages/LoginPage';
import BoardsPage from './pages/BoardsPage';
import BoardPage from './pages/BoardPage';

type Screen = 'login' | 'boards' | 'board';

interface UserInfo {
  id: string;
  email: string;
  displayName: string;
  color: string;
}

interface ActiveBoard { id: string; name: string; }

export default function App() {
  const [screen, setScreen] = useState<Screen>('login');
  const [user, setUser] = useState<UserInfo | null>(null);
  const [activeBoard, setActiveBoard] = useState<ActiveBoard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) await loadUser(session.user.id, session.user.email || '');
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        await loadUser(session.user.id, session.user.email || '');
        setScreen('boards');
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        setScreen('login');
        setActiveBoard(null);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  async function loadUser(id: string, email: string) {
    const { data: profile } = await supabase
      .from('profiles').select('display_name, color').eq('id', id).single();
    setUser({ id, email, displayName: profile?.display_name || email.split('@')[0], color: profile?.color || '#6965db' });
    setScreen('boards');
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 40, height: 40, border: '3px solid #f5f3ff', borderTopColor: '#6965db', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          <p style={{ color: '#9ca3af', fontSize: 13 }}>Loading…</p>
        </div>
      </div>
    );
  }

  if (screen === 'login' || !user) return <LoginPage />;
  if (screen === 'board' && activeBoard) {
    return (
      <BoardPage
        boardId={activeBoard.id}
        boardName={activeBoard.name}
        userId={user.id}
        displayName={user.displayName}
        userColor={user.color}
        onBack={() => { setActiveBoard(null); setScreen('boards'); }}
      />
    );
  }
  return (
    <BoardsPage
      userId={user.id}
      displayName={user.displayName}
      userColor={user.color}
      onOpenBoard={(id, name) => { setActiveBoard({ id, name }); setScreen('board'); }}
      onSignOut={() => supabase.auth.signOut()}
    />
  );
}
