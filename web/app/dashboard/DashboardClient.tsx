'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  LayoutGrid,
  Trash2,
  Pencil,
  ExternalLink,
  LogOut,
  Check,
  X,
  Loader2,
  Clock,
  Download,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface Board {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

interface DashboardClientProps {
  initialBoards: Board[];
  userId: string;
  displayName: string;
  userColor: string;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function DashboardClient({
  initialBoards,
  userId,
  displayName,
  userColor,
}: DashboardClientProps) {
  const router = useRouter();
  const [boards, setBoards] = useState<Board[]>(initialBoards);
  const [creating, setCreating] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const supabase = createClient();

  const createBoard = useCallback(async () => {
    setCreating(true);
    try {
      const { data, error } = await supabase
        .from('boards')
        .insert({ owner_id: userId, name: 'Untitled board' })
        .select()
        .single();

      if (error || !data) {
        console.error('Create board error:', error);
        return;
      }

      setBoards((prev) => [data, ...prev]);
      router.push(`/board/${data.id}`);
    } finally {
      setCreating(false);
    }
  }, [supabase, userId, router]);

  const startRename = (board: Board) => {
    setRenamingId(board.id);
    setRenameValue(board.name);
  };

  const confirmRename = async (boardId: string) => {
    const name = renameValue.trim() || 'Untitled board';
    const { error } = await supabase
      .from('boards')
      .update({ name, updated_at: new Date().toISOString() })
      .eq('id', boardId)
      .eq('owner_id', userId);

    if (!error) {
      setBoards((prev) =>
        prev.map((b) => (b.id === boardId ? { ...b, name } : b))
      );
    }
    setRenamingId(null);
  };

  const deleteBoard = async (boardId: string) => {
    setDeletingId(boardId);
    const { error } = await supabase
      .from('boards')
      .delete()
      .eq('id', boardId)
      .eq('owner_id', userId);

    if (!error) {
      setBoards((prev) => prev.filter((b) => b.id !== boardId));
    }
    setDeletingId(null);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <div className="min-h-screen" style={{ background: '#fafafa' }}>
      {/* Header */}
      <header
        className="sticky top-0 z-10 bg-white border-b flex items-center justify-between px-6 py-4"
        style={{ borderColor: 'var(--ui-border)', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}
      >
        <div className="flex items-center gap-3">
          <div
            className="flex items-center justify-center w-8 h-8 rounded-xl font-canvas font-bold text-white text-sm"
            style={{ background: 'var(--accent)' }}
          >
            S
          </div>
          <span className="font-bold text-lg" style={{ color: 'var(--ui-text)' }}>
            SyncCanvas
          </span>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/download')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors"
            style={{ borderColor: 'var(--ui-border)', color: 'var(--ui-text)' }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.color = 'var(--accent)';
              (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent)';
              (e.currentTarget as HTMLElement).style.background = 'var(--accent-light)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.color = 'var(--ui-text)';
              (e.currentTarget as HTMLElement).style.borderColor = 'var(--ui-border)';
              (e.currentTarget as HTMLElement).style.background = 'transparent';
            }}
          >
            <Download size={16} />
            Downloads
          </button>
          
          <div className="w-px h-6 bg-gray-200"></div>

          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
              style={{ background: userColor }}
            >
              {displayName.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm font-medium" style={{ color: 'var(--ui-text)' }}>
              {displayName}
            </span>
          </div>
          <button
            id="signout-btn"
            onClick={handleSignOut}
            className="btn-ghost"
            title="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: 'var(--ui-text)' }}>
              My Boards
            </h1>
            <p className="text-sm mt-1" style={{ color: 'var(--ui-muted)' }}>
              {boards.length} board{boards.length !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            id="create-board-btn"
            onClick={createBoard}
            disabled={creating}
            className="btn-primary"
          >
            {creating ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Plus size={16} />
            )}
            New board
          </button>
        </div>

        {boards.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: 'var(--accent-light)' }}
            >
              <LayoutGrid size={28} style={{ color: 'var(--accent)' }} />
            </div>
            <h2 className="text-xl font-semibold mb-2" style={{ color: 'var(--ui-text)' }}>
              No boards yet
            </h2>
            <p className="text-sm mb-6" style={{ color: 'var(--ui-muted)' }}>
              Create your first board and start collaborating
            </p>
            <button onClick={createBoard} className="btn-primary">
              <Plus size={16} />
              Create your first board
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {/* Create new card */}
            <button
              id="create-board-card"
              onClick={createBoard}
              disabled={creating}
              className="group relative flex flex-col items-center justify-center h-44 rounded-2xl border-2 border-dashed transition-all duration-200"
              style={{
                borderColor: 'var(--ui-border)',
                color: 'var(--ui-muted)',
                background: 'transparent',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent)';
                (e.currentTarget as HTMLElement).style.background = 'var(--accent-light)';
                (e.currentTarget as HTMLElement).style.color = 'var(--accent)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--ui-border)';
                (e.currentTarget as HTMLElement).style.background = 'transparent';
                (e.currentTarget as HTMLElement).style.color = 'var(--ui-muted)';
              }}
            >
              {creating ? (
                <Loader2 size={24} className="animate-spin" />
              ) : (
                <Plus size={24} />
              )}
              <span className="mt-2 text-sm font-medium">New board</span>
            </button>

            {boards.map((board) => (
              <div
                key={board.id}
                className="group relative bg-white rounded-2xl overflow-hidden transition-all duration-200 flex flex-col"
                style={{
                  border: '1px solid var(--ui-border)',
                  boxShadow: 'var(--shadow-card)',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.boxShadow =
                    '0 8px 24px rgba(105,101,219,0.12), 0 2px 6px rgba(0,0,0,0.06)';
                  (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-card)';
                  (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
                }}
              >
                {/* Canvas preview area */}
                <div
                  className="h-28 flex items-center justify-center"
                  style={{
                    background: 'white',
                    backgroundImage: 'radial-gradient(circle, rgba(0,0,0,0.08) 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                  }}
                >
                  <span
                    className="font-canvas text-lg opacity-30"
                    style={{ color: 'var(--accent)' }}
                  >
                    {board.name.charAt(0)}
                  </span>
                </div>

                {/* Board info */}
                <div className="p-4 flex-1 flex flex-col gap-2">
                  {renamingId === board.id ? (
                    <div className="flex items-center gap-1">
                      <input
                        id={`rename-input-${board.id}`}
                        className="flex-1 text-sm font-medium px-2 py-1 rounded-lg outline-none"
                        style={{ border: '1.5px solid var(--accent)', color: 'var(--ui-text)' }}
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') confirmRename(board.id);
                          if (e.key === 'Escape') setRenamingId(null);
                        }}
                        autoFocus
                      />
                      <button
                        onClick={() => confirmRename(board.id)}
                        className="p-1 rounded-lg transition-colors"
                        style={{ color: '#166534' }}
                      >
                        <Check size={14} />
                      </button>
                      <button
                        onClick={() => setRenamingId(null)}
                        className="p-1 rounded-lg transition-colors"
                        style={{ color: '#be123c' }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <p
                      className="text-sm font-semibold truncate"
                      style={{ color: 'var(--ui-text)' }}
                    >
                      {board.name}
                    </p>
                  )}
                  <div className="flex items-center gap-1 text-xs" style={{ color: 'var(--ui-muted)' }}>
                    <Clock size={11} />
                    <span>{formatDate(board.updated_at)}</span>
                  </div>
                </div>

                {/* Actions */}
                <div
                  className="flex items-center justify-between px-4 py-3 border-t"
                  style={{ borderColor: 'var(--ui-border)' }}
                >
                  <button
                    id={`open-board-${board.id}`}
                    onClick={() => router.push(`/board/${board.id}`)}
                    className="flex items-center gap-1.5 text-xs font-medium transition-colors"
                    style={{ color: 'var(--accent)' }}
                  >
                    <ExternalLink size={13} />
                    Open
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      id={`rename-board-${board.id}`}
                      onClick={() => startRename(board)}
                      className="p-1.5 rounded-lg transition-all"
                      style={{ color: 'var(--ui-muted)' }}
                      title="Rename"
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLElement).style.background = 'var(--accent-light)';
                        (e.currentTarget as HTMLElement).style.color = 'var(--accent)';
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLElement).style.background = 'transparent';
                        (e.currentTarget as HTMLElement).style.color = 'var(--ui-muted)';
                      }}
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      id={`delete-board-${board.id}`}
                      onClick={() => deleteBoard(board.id)}
                      disabled={deletingId === board.id}
                      className="p-1.5 rounded-lg transition-all"
                      style={{ color: 'var(--ui-muted)' }}
                      title="Delete"
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLElement).style.background = '#fff1f2';
                        (e.currentTarget as HTMLElement).style.color = '#be123c';
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLElement).style.background = 'transparent';
                        (e.currentTarget as HTMLElement).style.color = 'var(--ui-muted)';
                      }}
                    >
                      {deletingId === board.id ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Trash2 size={13} />
                      )}
                    </button>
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
