import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Pencil, ExternalLink, LogOut, Check, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Board { id: string; name: string; updated_at: string; }
interface Props {
  userId: string;
  displayName: string;
  userColor: string;
  onOpenBoard: (id: string, name: string) => void;
  onSignOut: () => void;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / 60000);
  if (diff < 1) return 'Just now';
  if (diff < 60) return `${diff}m ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
  return `${Math.floor(diff / 1440)}d ago`;
}

export default function BoardsPage({ userId, displayName, userColor, onOpenBoard, onSignOut }: Props) {
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const fetchBoards = useCallback(async () => {
    const { data } = await supabase
      .from('boards').select('id, name, updated_at')
      .eq('owner_id', userId).order('updated_at', { ascending: false });
    setBoards(data || []);
    setLoading(false);
  }, [userId]);

  useEffect(() => { fetchBoards(); }, [fetchBoards]);

  async function createBoard() {
    const { data } = await supabase
      .from('boards').insert({ owner_id: userId, name: 'Untitled board' }).select().single();
    if (data) { setBoards((p) => [data, ...p]); onOpenBoard(data.id, data.name); }
  }

  async function confirmRename(id: string) {
    const name = renameValue.trim() || 'Untitled board';
    const { error } = await supabase.from('boards').update({ name, updated_at: new Date().toISOString() }).eq('id', id).eq('owner_id', userId);
    if (!error) setBoards((p) => p.map((b) => b.id === id ? { ...b, name } : b));
    setRenamingId(null);
  }

  async function deleteBoard(id: string) {
    if (!confirm('Delete this board? This cannot be undone.')) return;
    const { error } = await supabase.from('boards').delete().eq('id', id).eq('owner_id', userId);
    if (!error) setBoards((p) => p.filter((b) => b.id !== id));
  }

  const s = {
    container: { height: '100vh', display: 'flex', flexDirection: 'column' as const, background: '#fafafa' },
    header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 24px', background: '#fff', borderBottom: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
    logo: { display: 'flex', alignItems: 'center', gap: 10 },
    logoBox: { width: 32, height: 32, background: '#6965db', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' },
    logoText: { color: '#fff', fontWeight: 700, fontSize: 16, fontFamily: 'Kalam, cursive' },
    title: { fontWeight: 700, fontSize: 17, color: '#1e1e1e' },
    headerRight: { display: 'flex', alignItems: 'center', gap: 12 },
    userBadge: { display: 'flex', alignItems: 'center', gap: 8 },
    avatar: { width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 13, fontWeight: 700, background: userColor },
    main: { flex: 1, overflowY: 'auto' as const, padding: 24 },
    topRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 },
    card: { background: '#fff', borderRadius: 16, border: '1px solid #e5e7eb', overflow: 'hidden', transition: 'box-shadow 0.2s, transform 0.2s', cursor: 'pointer' },
    preview: { height: 100, backgroundImage: 'radial-gradient(circle, rgba(0,0,0,0.08) 1px, transparent 1px)', backgroundSize: '20px 20px', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    previewChar: { fontSize: 36, color: '#6965db', opacity: 0.25, fontFamily: 'Kalam, cursive' },
    info: { padding: '12px 14px' },
    cardName: { fontSize: 14, fontWeight: 600, color: '#1e1e1e', whiteSpace: 'nowrap' as const, overflow: 'hidden', textOverflow: 'ellipsis' },
    cardDate: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
    cardActions: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', borderTop: '1px solid #f3f4f6' },
    iconBtn: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 8, border: 'none', background: 'transparent', cursor: 'pointer', color: '#9ca3af', transition: 'all 0.15s' },
    createCard: { height: 190, borderRadius: 16, border: '2px dashed #e5e7eb', display: 'flex', flexDirection: 'column' as const, alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer', transition: 'all 0.2s', background: 'transparent', color: '#9ca3af' },
  };

  return (
    <div style={s.container}>
      <header style={s.header}>
        <div style={s.logo}>
          <div style={s.logoBox}><span style={s.logoText}>S</span></div>
          <span style={s.title}>My Boards</span>
        </div>
        <div style={s.headerRight}>
          <div style={s.userBadge}>
            <div style={s.avatar}>{displayName.charAt(0).toUpperCase()}</div>
            <span style={{ fontSize: 13, color: '#6b7280' }}>{displayName}</span>
          </div>
          <button onClick={onSignOut} style={{ ...s.iconBtn, color: '#9ca3af' }} title="Sign out">
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <main style={s.main}>
        <div style={s.topRow}>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: '#1e1e1e' }}>Boards</h2>
          <button
            onClick={createBoard}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#6965db', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 600, fontSize: 14, cursor: 'pointer' }}
          >
            <Plus size={16} /> New board
          </button>
        </div>

        {loading ? (
          <p style={{ color: '#9ca3af', fontSize: 13 }}>Loading…</p>
        ) : (
          <div style={s.grid}>
            <button
              onClick={createBoard}
              style={s.createCard}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = '#6965db';
                (e.currentTarget as HTMLElement).style.background = '#f5f3ff';
                (e.currentTarget as HTMLElement).style.color = '#6965db';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = '#e5e7eb';
                (e.currentTarget as HTMLElement).style.background = 'transparent';
                (e.currentTarget as HTMLElement).style.color = '#9ca3af';
              }}
            >
              <Plus size={24} />
              <span style={{ fontSize: 13, fontWeight: 500 }}>New board</span>
            </button>

            {boards.map((board) => (
              <div key={board.id} style={s.card}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = '0 8px 24px rgba(105,101,219,0.12)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = 'none'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}
              >
                <div style={s.preview} onClick={() => onOpenBoard(board.id, board.name)}>
                  <span style={s.previewChar}>{board.name.charAt(0)}</span>
                </div>
                <div style={s.info}>
                  {renamingId === board.id ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <input
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') confirmRename(board.id); if (e.key === 'Escape') setRenamingId(null); }}
                        autoFocus
                        style={{ flex: 1, fontSize: 13, padding: '4px 8px', border: '1.5px solid #6965db', borderRadius: 6, outline: 'none' }}
                      />
                      <button onClick={() => confirmRename(board.id)} style={{ ...s.iconBtn, color: '#166534' }}><Check size={13} /></button>
                      <button onClick={() => setRenamingId(null)} style={{ ...s.iconBtn, color: '#be123c' }}><X size={13} /></button>
                    </div>
                  ) : (
                    <>
                      <p style={s.cardName}>{board.name}</p>
                      <p style={s.cardDate}>{formatDate(board.updated_at)}</p>
                    </>
                  )}
                </div>
                <div style={s.cardActions}>
                  <button onClick={() => onOpenBoard(board.id, board.name)} style={{ ...s.iconBtn, color: '#6965db', fontSize: 12, fontWeight: 600, gap: 4, width: 'auto', padding: '0 6px' }}>
                    <ExternalLink size={12} /> Open
                  </button>
                  <div style={{ display: 'flex', gap: 2 }}>
                    <button onClick={() => { setRenamingId(board.id); setRenameValue(board.name); }} style={s.iconBtn}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = '#f5f3ff'; (e.currentTarget as HTMLElement).style.color = '#6965db'; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#9ca3af'; }}
                    ><Pencil size={13} /></button>
                    <button onClick={() => deleteBoard(board.id)} style={s.iconBtn}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = '#fff1f2'; (e.currentTarget as HTMLElement).style.color = '#be123c'; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#9ca3af'; }}
                    ><Trash2 size={13} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
