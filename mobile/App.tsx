import 'react-native-get-random-values';
import 'react-native-url-polyfill/auto';
if (typeof crypto === 'undefined') {
  // @ts-ignore
  global.crypto = {};
}
if (typeof crypto.randomUUID !== 'function') {
  crypto.randomUUID = () => {
    return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c =>
      (Number(c) ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> Number(c) / 4).toString(16)
    );
  };
}

import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { supabase } from './lib/supabase';
import LoginScreen from './screens/LoginScreen';
import BoardsScreen from './screens/BoardsScreen';
import BoardScreen from './screens/BoardScreen';

type Screen = 'login' | 'boards' | 'board';

interface UserInfo {
  id: string;
  email: string;
  displayName: string;
  color: string;
}

interface ActiveBoard {
  id: string;
  name: string;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('login');
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [activeBoard, setActiveBoard] = useState<ActiveBoard | null>(null);

  useEffect(() => {
    // Check existing session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        await loadUser(session.user.id, session.user.email || '');
      }
      setLoading(false);
    });

    // Listen to auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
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
      .from('profiles')
      .select('display_name, color')
      .eq('id', id)
      .single();

    setUser({
      id,
      email,
      displayName: profile?.display_name || email.split('@')[0],
      color: profile?.color || '#6965db',
    });
    setScreen('boards');
  }

  function handleLogin() {
    // onAuthStateChange handles the redirect
  }

  function handleSignOut() {
    supabase.auth.signOut();
  }

  function handleOpenBoard(boardId: string, boardName: string) {
    setActiveBoard({ id: boardId, name: boardName });
    setScreen('board');
  }

  function handleBackFromBoard() {
    setActiveBoard(null);
    setScreen('boards');
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6965db" />
      </View>
    );
  }

  if (screen === 'login' || !user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  if (screen === 'board' && activeBoard) {
    return (
      <BoardScreen
        boardId={activeBoard.id}
        boardName={activeBoard.name}
        userId={user.id}
        displayName={user.displayName}
        userColor={user.color}
        onBack={handleBackFromBoard}
      />
    );
  }

  return (
    <BoardsScreen
      userId={user.id}
      onOpenBoard={handleOpenBoard}
      onSignOut={handleSignOut}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
});
