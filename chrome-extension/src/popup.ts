import { getSupabaseClient } from './supabaseClient';
import { APP_URL } from './config';

// ─── Types ───────────────────────────────────────────────────
interface Board {
  id: string;
  name: string;
  updated_at: string;
}

// ─── State ───────────────────────────────────────────────────
let currentUserId: string | null = null;
let currentUserEmail: string | null = null;

// ─── DOM Helpers ─────────────────────────────────────────────
function $(id: string) {
  return document.getElementById(id) as HTMLElement;
}

function showView(name: 'loading' | 'login' | 'app') {
  ['loading', 'login', 'app'].forEach((v) => {
    const el = $(`view-${v}`);
    if (el) el.style.display = v === name ? 'flex' : 'none';
  });
}

function showError(id: string, msg: string) {
  const el = $(id);
  if (el) { el.textContent = msg; el.style.display = 'block'; }
}

function clearError(id: string) {
  const el = $(id);
  if (el) { el.textContent = ''; el.style.display = 'none'; }
}

// ─── Board List ──────────────────────────────────────────────
async function loadBoards() {
  const supabase = getSupabaseClient();
  const listEl = $('board-list');
  listEl.innerHTML = '<p class="loading-text">Loading boards…</p>';

  const { data: boards, error } = await supabase
    .from('boards')
    .select('id, name, updated_at')
    .eq('owner_id', currentUserId!)
    .order('updated_at', { ascending: false });

  if (error) {
    listEl.innerHTML = '<p class="error-text">Failed to load boards</p>';
    return;
  }

  if (!boards || boards.length === 0) {
    listEl.innerHTML = '<p class="empty-text">No boards yet. Create one!</p>';
    return;
  }

  listEl.innerHTML = '';
  (boards as Board[]).forEach((board) => {
    const item = document.createElement('div');
    item.className = 'board-item';
    item.innerHTML = `
      <span class="board-name">${escapeHtml(board.name)}</span>
      <button class="open-btn" data-id="${board.id}" title="Open board">↗</button>
    `;
    item.querySelector('.open-btn')?.addEventListener('click', () => {
      chrome.tabs.create({ url: `${APP_URL}/board/${board.id}` });
    });
    listEl.appendChild(item);
  });
}

// ─── Create board ────────────────────────────────────────────
async function createBoard() {
  const supabase = getSupabaseClient();
  const btn = $('new-board-btn');
  btn.textContent = 'Creating…';
  btn.setAttribute('disabled', 'true');

  const { data, error } = await supabase
    .from('boards')
    .insert({ owner_id: currentUserId!, name: 'Untitled board' })
    .select()
    .single();

  btn.textContent = '+ New board';
  btn.removeAttribute('disabled');

  if (error || !data) {
    alert('Failed to create board.');
    return;
  }

  chrome.tabs.create({ url: `${APP_URL}/board/${data.id}` });
  await loadBoards();
}

// ─── Clip current page ───────────────────────────────────────
async function clipCurrentPage() {
  const supabase = getSupabaseClient();
  const btn = $('clip-btn');
  btn.textContent = 'Clipping…';
  btn.setAttribute('disabled', 'true');

  try {
    // Get current tab info
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const pageTitle = tab.title || 'Untitled page';
    const pageUrl = tab.url || '';

    // Find or create "Clipped notes" board
    let { data: clipBoard } = await supabase
      .from('boards')
      .select('id, elements')
      .eq('owner_id', currentUserId!)
      .eq('name', 'Clipped notes')
      .single();

    if (!clipBoard) {
      const { data: created } = await supabase
        .from('boards')
        .insert({ owner_id: currentUserId!, name: 'Clipped notes', elements: [] })
        .select()
        .single();
      clipBoard = created;
    }

    if (!clipBoard) throw new Error('Could not find or create clip board');

    // Add a sticky-note text element
    const elements = (clipBoard.elements as object[]) || [];
    const newElement = {
      id: crypto.randomUUID(),
      type: 'text',
      x: 40 + (elements.length % 4) * 220,
      y: 40 + Math.floor(elements.length / 4) * 80,
      width: 200,
      height: 40,
      text: `📄 ${pageTitle}\n${pageUrl}`,
      fontSize: 13,
      strokeColor: '#1e1e1e',
      backgroundColor: '#fff9db',
      fillStyle: 'solid',
      strokeWidth: 1,
      strokeStyle: 'solid',
      roughness: 0,
      opacity: 100,
      seed: Math.floor(Math.random() * 2147483647),
      version: 1,
    };

    await supabase
      .from('boards')
      .update({
        elements: [...elements, newElement],
        updated_at: new Date().toISOString(),
      })
      .eq('id', clipBoard.id);

    btn.textContent = '✓ Clipped!';
    setTimeout(() => {
      btn.textContent = '📎 Clip this page';
      btn.removeAttribute('disabled');
    }, 2000);
  } catch (err) {
    console.error('Clip error:', err);
    btn.textContent = 'Error clipping';
    btn.removeAttribute('disabled');
  }
}

// ─── Auth ────────────────────────────────────────────────────
async function handleLogin(e: Event) {
  e.preventDefault();
  clearError('login-error');

  const email = (document.getElementById('login-email') as HTMLInputElement).value;
  const password = (document.getElementById('login-password') as HTMLInputElement).value;
  const submitBtn = $('login-submit');

  submitBtn.textContent = 'Signing in…';
  submitBtn.setAttribute('disabled', 'true');

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  submitBtn.textContent = 'Sign in';
  submitBtn.removeAttribute('disabled');

  if (error || !data.user) {
    showError('login-error', error?.message || 'Invalid credentials');
    return;
  }

  currentUserId = data.user.id;
  currentUserEmail = data.user.email || '';
  showApp();
}

async function handleSignOut() {
  const supabase = getSupabaseClient();
  await supabase.auth.signOut();
  currentUserId = null;
  currentUserEmail = null;
  showView('login');
}

function showApp() {
  const nameEl = $('user-name');
  if (nameEl) nameEl.textContent = currentUserEmail?.split('@')[0] || 'User';
  showView('app');
  loadBoards();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── Init ────────────────────────────────────────────────────
async function init() {
  showView('loading');

  const supabase = getSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (session?.user) {
    currentUserId = session.user.id;
    currentUserEmail = session.user.email || '';
    showApp();
  } else {
    showView('login');
  }

  // Wire up events
  document.getElementById('login-form')?.addEventListener('submit', handleLogin);
  document.getElementById('signout-btn')?.addEventListener('click', handleSignOut);
  document.getElementById('new-board-btn')?.addEventListener('click', createBoard);
  document.getElementById('clip-btn')?.addEventListener('click', clipCurrentPage);
}

document.addEventListener('DOMContentLoaded', init);
