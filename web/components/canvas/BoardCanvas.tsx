'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import rough from 'roughjs';
import type { RoughCanvas } from 'roughjs/bin/canvas';
import { createClient } from '@/lib/supabase/client';
import type { CanvasElement, ToolType, BoardPresence } from '@/lib/types';
import Toolbar from './Toolbar';
import StylePanel from './StylePanel';
import PresenceAvatars from './PresenceAvatars';
import ZoomControls from './ZoomControls';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Share2, Check } from 'lucide-react';

// ──────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────

function generateId(): string {
  return crypto.randomUUID();
}

function generateSeed(): number {
  return Math.floor(Math.random() * 2147483647);
}

function screenToCanvas(
  x: number,
  y: number,
  pan: { x: number; y: number },
  zoom: number
) {
  return { x: (x - pan.x) / zoom, y: (y - pan.y) / zoom };
}

function drawElement(rc: RoughCanvas, ctx: CanvasRenderingContext2D, el: CanvasElement) {
  if (el.isDeleted) return;

  ctx.save();
  ctx.globalAlpha = el.opacity / 100;

  const strokeColor = el.strokeColor;
  const bgColor = el.backgroundColor === 'transparent' ? 'none' : el.backgroundColor;
  const fillStyle = el.fillStyle;
  const roughness = el.roughness;
  const seed = el.seed;

  const strokeWidth = el.strokeWidth;
  let strokeLineDash: number[] | undefined;
  if (el.strokeStyle === 'dashed') strokeLineDash = [12, 4];
  if (el.strokeStyle === 'dotted') strokeLineDash = [2, 6];

  const roughOpts = {
    stroke: strokeColor,
    fill: bgColor === 'none' ? undefined : bgColor,
    fillStyle: fillStyle as string,
    roughness,
    seed,
    strokeWidth,
    strokeLineDash,
  };

  switch (el.type) {
    case 'rectangle': {
      rc.rectangle(el.x, el.y, el.width, el.height, roughOpts);
      break;
    }
    case 'diamond': {
      const cx = el.x + el.width / 2;
      const cy = el.y + el.height / 2;
      rc.polygon(
        [
          [cx, el.y],
          [el.x + el.width, cy],
          [cx, el.y + el.height],
          [el.x, cy],
        ],
        roughOpts
      );
      break;
    }
    case 'ellipse':
      rc.ellipse(
        el.x + el.width / 2,
        el.y + el.height / 2,
        Math.abs(el.width),
        Math.abs(el.height),
        roughOpts
      );
      break;
    case 'line':
      if (el.points && el.points.length >= 2) {
        rc.line(el.points[0][0], el.points[0][1], el.points[1][0], el.points[1][1], roughOpts);
      }
      break;
    case 'arrow': {
      if (el.points && el.points.length >= 2) {
        const [x1, y1] = el.points[0];
        const [x2, y2] = el.points[1];
        rc.line(x1, y1, x2, y2, roughOpts);
        // Arrowhead
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const headLen = 14;
        rc.line(
          x2,
          y2,
          x2 - headLen * Math.cos(angle - Math.PI / 6),
          y2 - headLen * Math.sin(angle - Math.PI / 6),
          roughOpts
        );
        rc.line(
          x2,
          y2,
          x2 - headLen * Math.cos(angle + Math.PI / 6),
          y2 - headLen * Math.sin(angle + Math.PI / 6),
          roughOpts
        );
      }
      break;
    }
    case 'freedraw': {
      if (el.points && el.points.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (strokeLineDash) ctx.setLineDash(strokeLineDash);
        ctx.moveTo(el.points[0][0], el.points[0][1]);
        for (let i = 1; i < el.points.length; i++) {
          const prev = el.points[i - 1];
          const curr = el.points[i];
          const midX = (prev[0] + curr[0]) / 2;
          const midY = (prev[1] + curr[1]) / 2;
          ctx.quadraticCurveTo(prev[0], prev[1], midX, midY);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
      break;
    }
    case 'text': {
      ctx.font = `${el.fontSize || 18}px Kalam, cursive`;
      ctx.fillStyle = strokeColor;
      ctx.fillText(el.text || '', el.x, el.y + (el.fontSize || 18));
      break;
    }
  }

  ctx.restore();
}

function getElementAtPoint(
  elements: CanvasElement[],
  x: number,
  y: number
): CanvasElement | null {
  // Search in reverse (top-most element)
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (el.isDeleted) continue;
    if (el.type === 'freedraw') {
      if (el.points) {
        for (const [px, py] of el.points) {
          if (Math.hypot(px - x, py - y) < 8) return el;
        }
      }
      continue;
    }
    const minX = Math.min(el.x, el.x + el.width);
    const maxX = Math.max(el.x, el.x + el.width);
    const minY = Math.min(el.y, el.y + el.height);
    const maxY = Math.max(el.y, el.y + el.height);
    if (x >= minX - 4 && x <= maxX + 4 && y >= minY - 4 && y <= maxY + 4) return el;
  }
  return null;
}

// ──────────────────────────────────────────────────────────────
// Props
// ──────────────────────────────────────────────────────────────
interface BoardCanvasProps {
  boardId: string;
  boardName: string;
  initialElements: CanvasElement[];
  userId: string;
  displayName: string;
  userColor: string;
  isOwner: boolean;
}

// ──────────────────────────────────────────────────────────────
// Component
// ──────────────────────────────────────────────────────────────
export default function BoardCanvas({
  boardId,
  boardName,
  initialElements,
  userId,
  displayName,
  userColor,
  isOwner,
}: BoardCanvasProps) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rcRef = useRef<RoughCanvas | null>(null);
  const supabase = createClient();

  // ── State ──
  const [elements, setElements] = useState<Map<string, CanvasElement>>(
    () => new Map(initialElements.map((el) => [el.id, el]))
  );
  const [activeTool, setActiveTool] = useState<ToolType>('selection');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [presence, setPresence] = useState<Map<string, BoardPresence>>(new Map());
  const [shareTooltip, setShareTooltip] = useState(false);
  const [boardNameState, setBoardNameState] = useState(boardName);

  // Drawing state (refs to avoid stale closures)
  const isDrawingRef = useRef(false);
  const currentElementRef = useRef<CanvasElement | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const isPanningRef = useRef(false);
  const moveOffsetRef = useRef<{ dx: number; dy: number } | null>(null);
  const lastMoveRef = useRef<{ x: number; y: number } | null>(null);
  const isSubscribedRef = useRef(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Style defaults (lifted so StylePanel can read/write)
  const [styleDefaults, setStyleDefaults] = useState<{
    strokeColor: string;
    backgroundColor: string;
    fillStyle: 'hachure' | 'cross-hatch' | 'solid';
    strokeWidth: 1 | 2 | 4;
    strokeStyle: 'solid' | 'dashed' | 'dotted';
    roughness: number;
    opacity: number;
  }>({
    strokeColor: '#1e1e1e',
    backgroundColor: 'transparent',
    fillStyle: 'hachure',
    strokeWidth: 2,
    strokeStyle: 'solid',
    roughness: 1,
    opacity: 100,
  });

  // Undo/redo stacks
  const undoStack = useRef<CanvasElement[][]>([]);
  const redoStack = useRef<CanvasElement[][]>([]);

  // Save debounce
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Derived ──
  const elementsArray = Array.from(elements.values());
  const selectedElement = selectedId ? elements.get(selectedId) : null;

  // ── Render ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    if (!rcRef.current) rcRef.current = rough.canvas(canvas);
    const rc = rcRef.current;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(zoom, 0, 0, zoom, pan.x, pan.y);

    for (const el of elementsArray) {
      drawElement(rc, ctx, el);
    }

    // Draw current in-progress element
    if (currentElementRef.current) {
      drawElement(rc, ctx, currentElementRef.current);
    }

    // Draw remote cursors
    Array.from(presence.entries()).forEach(([uid, p]) => {
      if (uid === userId) return;
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.cursorX, p.cursorY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '11px system-ui';
      ctx.fillStyle = p.color;
      ctx.fillRect(p.cursorX + 8, p.cursorY - 14, p.displayName.length * 7 + 8, 18);
      ctx.fillStyle = 'white';
      ctx.fillText(p.displayName, p.cursorX + 12, p.cursorY - 1);
      ctx.restore();
    });

    // Draw selection rect
    if (selectedElement && !selectedElement.isDeleted) {
      ctx.save();
      ctx.strokeStyle = '#6965db';
      ctx.lineWidth = 1.5 / zoom;
      ctx.setLineDash([4 / zoom, 3 / zoom]);
      const pad = 4;
      if (selectedElement.type === 'freedraw') {
        // bounding box of points
        if (selectedElement.points?.length) {
          const xs = selectedElement.points.map((p) => p[0]);
          const ys = selectedElement.points.map((p) => p[1]);
          const minX = Math.min(...xs) - pad;
          const minY = Math.min(...ys) - pad;
          const maxX = Math.max(...xs) + pad;
          const maxY = Math.max(...ys) + pad;
          ctx.strokeRect(minX, minY, maxX - minX, maxY - minY);
        }
      } else {
        const minX = Math.min(selectedElement.x, selectedElement.x + selectedElement.width) - pad;
        const minY = Math.min(selectedElement.y, selectedElement.y + selectedElement.height) - pad;
        const w = Math.abs(selectedElement.width) + pad * 2;
        const h = Math.abs(selectedElement.height) + pad * 2;
        ctx.strokeRect(minX, minY, w, h);
      }
      ctx.restore();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elements, zoom, pan, presence, selectedId]);

  // ── Resize canvas ──
  useEffect(() => {
    function resize() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      rcRef.current = null; // reset so it re-creates on next render
    }
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  // ── Supabase Realtime ──
  useEffect(() => {
    const channel = supabase.channel(`board:${boardId}`, {
      config: { broadcast: { self: false }, presence: { key: userId } },
    });
    channelRef.current = channel;

    channel
      .on('broadcast', { event: 'draw' }, ({ payload }) => {
        const el = payload.element as CanvasElement;
        if (!el?.id) return;
        setElements((prev) => {
          const next = new Map(prev);
          const existing = next.get(el.id);
          if (!existing || el.version > existing.version) {
            next.set(el.id, el);
          }
          return next;
        });
      })
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<BoardPresence>();
        const newPresence = new Map<string, BoardPresence>();
        Object.entries(state).forEach(([key, presences]) => {
          if (presences.length > 0) {
            newPresence.set(key, presences[0] as BoardPresence);
          }
        });
        setPresence(newPresence);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          isSubscribedRef.current = true;
          await channel.track({
            userId,
            displayName,
            color: userColor,
            cursorX: 0,
            cursorY: 0,
          });
        }
      });

    return () => {
      isSubscribedRef.current = false;
      supabase.removeChannel(channel);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardId, userId]);

  // ── Save to Postgres (debounced) ──
  const scheduleSave = useCallback(
    (els: Map<string, CanvasElement>) => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(async () => {
        const arr = Array.from(els.values());
        await supabase
          .from('boards')
          .update({ elements: arr, updated_at: new Date().toISOString() })
          .eq('id', boardId);
      }, 1600);
    },
    [supabase, boardId]
  );

  // ── Broadcast ──
  const broadcastElement = useCallback(
    async (el: CanvasElement) => {
      if (!isSubscribedRef.current || !channelRef.current) return;
      await channelRef.current.send({
        type: 'broadcast',
        event: 'draw',
        payload: { element: el },
      });
    },
    [supabase, boardId]
  );

  // ── Commit element ──
  const commitElement = useCallback(
    (el: CanvasElement) => {
      // Push undo snapshot
      undoStack.current.push(elementsArray.slice());
      redoStack.current = [];

      setElements((prev) => {
        const next = new Map(prev);
        next.set(el.id, el);
        scheduleSave(next);
        return next;
      });
      broadcastElement(el);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [elementsArray, scheduleSave, broadcastElement]
  );

  // ── Mouse events ──
  const getCanvasPos = useCallback(
    (e: React.MouseEvent) => {
      const canvas = canvasRef.current!;
      const rect = canvas.getBoundingClientRect();
      return screenToCanvas(e.clientX - rect.left, e.clientY - rect.top, pan, zoom);
    },
    [pan, zoom]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      const pos = getCanvasPos(e);

      // Middle mouse / space → pan
      if (e.button === 1) {
        isPanningRef.current = true;
        panStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
        return;
      }

      if (activeTool === 'selection') {
        const hit = getElementAtPoint(elementsArray, pos.x, pos.y);
        if (hit) {
          setSelectedId(hit.id);
          moveOffsetRef.current = { dx: pos.x - hit.x, dy: pos.y - hit.y };
          lastMoveRef.current = pos;
          isDrawingRef.current = true;
        } else {
          setSelectedId(null);
        }
        return;
      }

      if (activeTool === 'eraser') {
        const hit = getElementAtPoint(elementsArray, pos.x, pos.y);
        if (hit) {
          const deleted = { ...hit, isDeleted: true, version: hit.version + 1 };
          commitElement(deleted);
          setSelectedId(null);
        }
        return;
      }

      isDrawingRef.current = true;
      startPosRef.current = pos;

      const baseEl: CanvasElement = {
        id: generateId(),
        type: activeTool as CanvasElement['type'],
        x: pos.x,
        y: pos.y,
        width: 0,
        height: 0,
        seed: generateSeed(),
        version: 1,
        ...styleDefaults,
      };

      if (activeTool === 'freedraw') {
        baseEl.points = [[pos.x, pos.y]];
      } else if (activeTool === 'line' || activeTool === 'arrow') {
        baseEl.points = [[pos.x, pos.y], [pos.x, pos.y]];
      } else if (activeTool === 'text') {
        const text = prompt('Enter text:') || '';
        if (!text) { isDrawingRef.current = false; return; }
        const textEl = { ...baseEl, text, fontSize: 18, width: text.length * 11, height: 22 };
        commitElement(textEl);
        isDrawingRef.current = false;
        setActiveTool('selection');
        return;
      }

      currentElementRef.current = baseEl;
    },
    [activeTool, elementsArray, getCanvasPos, pan, styleDefaults, commitElement]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      const pos = getCanvasPos(e);

      // Pan
      if (isPanningRef.current && panStartRef.current) {
        setPan({
          x: panStartRef.current.panX + (e.clientX - panStartRef.current.x),
          y: panStartRef.current.panY + (e.clientY - panStartRef.current.y),
        });
      }

      // Track cursor for presence
      if (isSubscribedRef.current && channelRef.current) {
        channelRef.current.track({
          userId,
          displayName,
          color: userColor,
          cursorX: pos.x,
          cursorY: pos.y,
        });
      }

      if (!isDrawingRef.current) return;

      // Move selected element
      if (activeTool === 'selection' && selectedId && moveOffsetRef.current) {
        setElements((prev) => {
          const next = new Map(prev);
          const el = next.get(selectedId);
          if (!el) return prev;
          const moved = {
            ...el,
            x: pos.x - moveOffsetRef.current!.dx,
            y: pos.y - moveOffsetRef.current!.dy,
            version: el.version + 1,
          };
          next.set(selectedId, moved);
          return next;
        });
        return;
      }

      const start = startPosRef.current!;
      const curr = currentElementRef.current;
      if (!curr || !start) return;

      if (activeTool === 'freedraw') {
        currentElementRef.current = {
          ...curr,
          points: [...(curr.points || []), [pos.x, pos.y]],
        };
      } else if (activeTool === 'line' || activeTool === 'arrow') {
        currentElementRef.current = {
          ...curr,
          points: [[curr.points![0][0], curr.points![0][1]], [pos.x, pos.y]],
          width: pos.x - start.x,
          height: pos.y - start.y,
        };
      } else {
        currentElementRef.current = {
          ...curr,
          width: pos.x - start.x,
          height: pos.y - start.y,
        };
      }

      // Trigger re-render
      setElements((prev) => new Map(prev));
    },
    [activeTool, selectedId, getCanvasPos, supabase, boardId, userId, displayName, userColor]
  );

  const handleMouseUp = useCallback(
    (_e: React.MouseEvent) => {
      isPanningRef.current = false;
      panStartRef.current = null;

      if (!isDrawingRef.current) return;
      isDrawingRef.current = false;

      // Finish move
      if (activeTool === 'selection' && selectedId) {
        const el = elements.get(selectedId);
        if (el) {
          commitElement(el);
        }
        moveOffsetRef.current = null;
        return;
      }

      const curr = currentElementRef.current;
      if (!curr) return;
      currentElementRef.current = null;

      // Discard tiny shapes
      if (
        curr.type !== 'freedraw' &&
        Math.abs(curr.width) < 3 &&
        Math.abs(curr.height) < 3
      ) return;
      if (curr.type === 'freedraw' && (curr.points?.length || 0) < 2) return;

      commitElement(curr);
      if (activeTool !== 'freedraw') setActiveTool('selection');
    },
    [activeTool, selectedId, elements, commitElement]
  );

  // ── Keyboard shortcuts ──
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const ctrl = e.ctrlKey || e.metaKey;

      if (ctrl && e.key === 'z') {
        e.preventDefault();
        const snapshot = undoStack.current.pop();
        if (snapshot) {
          redoStack.current.push(elementsArray);
          const map = new Map(snapshot.map((el) => [el.id, el]));
          setElements(map);
          scheduleSave(map);
        }
      }
      if (ctrl && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
        e.preventDefault();
        const snapshot = redoStack.current.pop();
        if (snapshot) {
          undoStack.current.push(elementsArray);
          const map = new Map(snapshot.map((el) => [el.id, el]));
          setElements(map);
          scheduleSave(map);
        }
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedId) {
          const el = elements.get(selectedId);
          if (el) commitElement({ ...el, isDeleted: true, version: el.version + 1 });
          setSelectedId(null);
        }
      }

      // Tool shortcuts
      const shortcuts: Record<string, ToolType> = {
        v: 'selection', r: 'rectangle', d: 'diamond',
        o: 'ellipse', a: 'arrow', l: 'line',
        p: 'freedraw', t: 'text', e: 'eraser',
      };
      if (!ctrl && shortcuts[e.key]) setActiveTool(shortcuts[e.key]);
    }

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [elementsArray, selectedId, elements, commitElement, scheduleSave]);

  // ── Zoom with wheel ──
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        const canvas = canvasRef.current!;
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        setZoom((z) => {
          const nz = Math.max(0.1, Math.min(5, z * delta));
          setPan((p) => ({
            x: mx - (mx - p.x) * (nz / z),
            y: my - (my - p.y) * (nz / z),
          }));
          return nz;
        });
      } else {
        setPan((p) => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
      }
    },
    []
  );

  // ── Share ──
  const handleShare = () => {
    const url = `${process.env.NEXT_PUBLIC_APP_URL || window.location.origin}/board/${boardId}`;
    navigator.clipboard.writeText(url);
    setShareTooltip(true);
    setTimeout(() => setShareTooltip(false), 2000);
  };

  // ── Style update ──
  const handleStyleChange = useCallback(
    (updates: Partial<typeof styleDefaults>) => {
      setStyleDefaults((prev) => ({ ...prev, ...updates }));
      if (selectedId) {
        setElements((prev) => {
          const next = new Map(prev);
          const el = next.get(selectedId);
          if (el) {
            const updated = { ...el, ...(updates as Partial<CanvasElement>), version: el.version + 1 };
            next.set(selectedId, updated);
            broadcastElement(updated);
            scheduleSave(next);
          }
          return next;
        });
      }
    },
    [selectedId, broadcastElement, scheduleSave]
  );

  const handleDuplicate = useCallback(() => {
    if (!selectedId) return;
    const el = elements.get(selectedId);
    if (!el) return;
    const duped: CanvasElement = { ...el, id: generateId(), x: el.x + 20, y: el.y + 20, version: 1, seed: generateSeed() };
    commitElement(duped);
    setSelectedId(duped.id);
  }, [selectedId, elements, commitElement]);

  const handleDelete = useCallback(() => {
    if (!selectedId) return;
    const el = elements.get(selectedId);
    if (el) commitElement({ ...el, isDeleted: true, version: el.version + 1 });
    setSelectedId(null);
  }, [selectedId, elements, commitElement]);

  const presenceList = Array.from(presence.values()).filter((p) => p.userId !== userId);

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none" style={{ background: 'white' }}>
      {/* Dot-grid canvas bg */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(0,0,0,0.10) 1px, transparent 1px)',
          backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
      />

      {/* Main canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0"
        style={{ cursor: activeTool === 'selection' ? 'default' : 'crosshair' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      />

      {/* Top-left: back + board name */}
      <div className="absolute top-4 left-4 flex items-center gap-2 z-20">
        <button
          id="back-to-dashboard"
          onClick={() => router.push('/dashboard')}
          className="btn-secondary h-9 px-3"
        >
          <ArrowLeft size={15} />
        </button>
        <div
          className="flex items-center h-9 px-3 rounded-xl bg-white text-sm font-semibold"
          style={{
            border: '1px solid var(--ui-border)',
            boxShadow: 'var(--shadow-card)',
            color: 'var(--ui-text)',
          }}
        >
          {boardNameState}
        </div>
      </div>

      {/* Top-center: Toolbar */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20">
        <Toolbar activeTool={activeTool} onToolChange={setActiveTool} />
      </div>

      {/* Top-right: presence avatars + share */}
      <div className="absolute top-4 right-4 flex items-center gap-2 z-20">
        <PresenceAvatars presence={presenceList} selfColor={userColor} selfName={displayName} />
        <button
          id="share-board-btn"
          onClick={handleShare}
          className="btn-primary h-9 px-4 text-sm relative"
        >
          {shareTooltip ? <Check size={15} /> : <Share2 size={15} />}
          {shareTooltip ? 'Copied!' : 'Share'}
        </button>
      </div>

      {/* Left: Style panel */}
      {(activeTool !== 'selection' || selectedElement) && (
        <div className="absolute top-1/2 -translate-y-1/2 left-4 z-20 panel-enter">
          <StylePanel
            defaults={styleDefaults}
            selectedElement={selectedElement && !selectedElement.isDeleted ? selectedElement : null}
            onStyleChange={handleStyleChange}
            onDuplicate={selectedElement ? handleDuplicate : undefined}
            onDelete={selectedElement ? handleDelete : undefined}
          />
        </div>
      )}

      {/* Bottom-left: zoom controls */}
      <div className="absolute bottom-5 left-4 z-20">
        <ZoomControls
          zoom={zoom}
          onZoomIn={() => setZoom((z) => Math.min(5, z * 1.2))}
          onZoomOut={() => setZoom((z) => Math.max(0.1, z / 1.2))}
          onReset={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
        />
      </div>
    </div>
  );
}
