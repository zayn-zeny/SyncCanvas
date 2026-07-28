import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, FlatList,
  StyleSheet, Alert, ActivityIndicator, TextInput, Modal, RefreshControl,
} from 'react-native';
import { supabase } from '../lib/supabase';

interface Board {
  id: string;
  name: string;
  updated_at: string;
}

interface BoardsScreenProps {
  userId: string;
  onOpenBoard: (boardId: string, boardName: string) => void;
  onSignOut: () => void;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diffMins = Math.floor((now.getTime() - d.getTime()) / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
  return `${Math.floor(diffMins / 1440)}d ago`;
}

export default function BoardsScreen({ userId, onOpenBoard, onSignOut }: BoardsScreenProps) {
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [renameModal, setRenameModal] = useState<{ id: string; name: string } | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const fetchBoards = useCallback(async () => {
    const { data, error } = await supabase
      .from('boards')
      .select('id, name, updated_at')
      .eq('owner_id', userId)
      .order('updated_at', { ascending: false });

    if (!error && data) setBoards(data);
    setLoading(false);
    setRefreshing(false);
  }, [userId]);

  useEffect(() => {
    fetchBoards();
  }, [fetchBoards]);

  const createBoard = async () => {
    setCreating(true);
    const { data, error } = await supabase
      .from('boards')
      .insert({ owner_id: userId, name: 'Untitled board' })
      .select()
      .single();

    setCreating(false);
    if (error || !data) {
      Alert.alert('Error', 'Failed to create board.');
      return;
    }

    setBoards((prev) => [data, ...prev]);
    onOpenBoard(data.id, data.name);
  };

  const startRename = (board: Board) => {
    setRenameModal(board);
    setRenameValue(board.name);
  };

  const confirmRename = async () => {
    if (!renameModal) return;
    const name = renameValue.trim() || 'Untitled board';
    const { error } = await supabase
      .from('boards')
      .update({ name, updated_at: new Date().toISOString() })
      .eq('id', renameModal.id)
      .eq('owner_id', userId);

    if (!error) {
      setBoards((prev) =>
        prev.map((b) => (b.id === renameModal.id ? { ...b, name } : b))
      );
    }
    setRenameModal(null);
  };

  const deleteBoard = async (board: Board) => {
    Alert.alert(
      'Delete board',
      `Delete "${board.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase
              .from('boards')
              .delete()
              .eq('id', board.id)
              .eq('owner_id', userId);
            if (!error) setBoards((prev) => prev.filter((b) => b.id !== board.id));
          },
        },
      ]
    );
  };

  const renderBoard = ({ item }: { item: Board }) => (
    <TouchableOpacity
      style={styles.boardCard}
      onPress={() => onOpenBoard(item.id, item.name)}
      activeOpacity={0.7}
    >
      <View style={styles.boardPreview}>
        <Text style={styles.boardInitial}>{item.name.charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.boardInfo}>
        <Text style={styles.boardName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.boardDate}>{formatDate(item.updated_at)}</Text>
      </View>
      <View style={styles.boardActions}>
        <TouchableOpacity onPress={() => startRename(item)} style={styles.iconBtn}>
          <Text style={styles.iconBtnText}>✏️</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => deleteBoard(item)} style={styles.iconBtn}>
          <Text style={styles.iconBtnText}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoBox}><Text style={styles.logoText}>S</Text></View>
          <Text style={styles.headerTitle}>My Boards</Text>
        </View>
        <TouchableOpacity onPress={onSignOut} style={styles.signoutBtn}>
          <Text style={styles.signoutText}>Sign out</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={ACCENT} size="large" />
        </View>
      ) : (
        <FlatList
          data={boards}
          keyExtractor={(b) => b.id}
          renderItem={renderBoard}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchBoards(); }}
              tintColor={ACCENT}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>🎨</Text>
              <Text style={styles.emptyTitle}>No boards yet</Text>
              <Text style={styles.emptySubtitle}>Create your first collaborative board</Text>
            </View>
          }
          ListFooterComponent={<View style={{ height: 100 }} />}
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, creating && styles.fabDisabled]}
        onPress={createBoard}
        disabled={creating}
        activeOpacity={0.85}
      >
        {creating ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <Text style={styles.fabText}>+</Text>
        )}
      </TouchableOpacity>

      {/* Rename modal */}
      <Modal visible={!!renameModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Rename board</Text>
            <TextInput
              style={styles.modalInput}
              value={renameValue}
              onChangeText={setRenameValue}
              autoFocus
              selectTextOnFocus
              onSubmitEditing={confirmRename}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setRenameModal(null)} style={styles.modalCancelBtn}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={confirmRename} style={styles.modalConfirmBtn}>
                <Text style={styles.modalConfirmText}>Rename</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const ACCENT = '#6965db';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 52, paddingBottom: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#e5e7eb',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBox: { width: 32, height: 32, borderRadius: 10, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1e1e1e' },
  signoutBtn: { padding: 6 },
  signoutText: { fontSize: 13, color: '#9ca3af' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, gap: 10 },
  boardCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 8,
  },
  boardPreview: {
    width: 56, height: 56,
    backgroundColor: '#f5f3ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boardInitial: { fontSize: 22, color: ACCENT, fontWeight: '700' },
  boardInfo: { flex: 1, paddingHorizontal: 12 },
  boardName: { fontSize: 14, fontWeight: '600', color: '#1e1e1e' },
  boardDate: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
  boardActions: { flexDirection: 'row', paddingRight: 8 },
  iconBtn: { padding: 8 },
  iconBtnText: { fontSize: 16 },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#1e1e1e', marginBottom: 6 },
  emptySubtitle: { fontSize: 13, color: '#9ca3af' },
  fab: {
    position: 'absolute', right: 20, bottom: 28,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: ACCENT,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: ACCENT, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 6,
  },
  fabDisabled: { opacity: 0.65 },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 32 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 24 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#1e1e1e', marginBottom: 16 },
  modalInput: {
    borderWidth: 1.5, borderColor: '#6965db', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10,
    fontSize: 14, color: '#1e1e1e', marginBottom: 16,
  },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalCancelBtn: { flex: 1, padding: 12, borderRadius: 10, borderWidth: 1.5, borderColor: '#e5e7eb', alignItems: 'center' },
  modalCancelText: { fontSize: 14, fontWeight: '600', color: '#6b7280' },
  modalConfirmBtn: { flex: 1, padding: 12, borderRadius: 10, backgroundColor: ACCENT, alignItems: 'center' },
  modalConfirmText: { fontSize: 14, fontWeight: '600', color: '#fff' },
});
