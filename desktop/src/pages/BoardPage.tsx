import React, { useEffect, useRef, useState, useCallback } from 'react';
import rough from 'roughjs';
import type { RoughCanvas } from 'roughjs/bin/canvas';
import { invoke } from '@tauri-apps/api/core';
import { save as saveDialog } from '@tauri-apps/plugin-dialog';
import { supabase } from '../lib/supabase';
import { ArrowLeft, Share2, Check, Download } from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────
interface CanvasElement {
  id: string; type: string;
  x: number; y: number; width: number; height: number;
  strokeColor: string; backgroundColor: string;
  fillStyle: string; strokeWidth: number; strokeStyle: string;
  roughness: number; opacity: number;
  points?: [number, number][]; text?: string; fontSize?: number;
  seed: number; version: number; isDeleted?: boolean;
}

interface Props {
  boardId: string; boardName: string;
  userId: string; displayName: string; userColor: string;
  onBack: () => void;
}

type ToolType = 'selection' | 'rectangle' | 'ellipse' | 'freedraw' | 'text' | 'eraser';

function generateId() { return crypto.randomUUID(); }
function generateSeed() { return Math.floor(Math.random() * 2147483647); }

function drawElement(rc: RoughCanvas, ctx: CanvasRenderingContext2D, el: CanvasElement) {
  if (el.isDeleted) return;
  ctx.save();
  ctx.globalAlpha = el.opacity / 100;
  const stroke = el.strokeColor;
  const fill = el.backgroundColor === 'transparent' ? undefined : el.backgroundColor;
  const opts = { stroke, fill, fillStyle: el.fillStyle, roughness: el.roughness, seed: el.seed, strokeWidth: el.strokeWidth };

  switch (el.type) {
    case 'rectangle': rc.rectangle(el.x, el.y, el.width, el.height, opts); break;
    case 'ellipse': rc.ellipse(el.x + el.width / 2, el.y + el.height / 2, Math.abs(el.width), Math.abs(el.height), opts); break;
    case 'line':
      if (el.points?.length && el.points.length >= 2) rc.line(el.points[0][0], el.points[0][1], el.points[1][0], el.points[1][1], opts);
      break;
    case 'freedraw':
      if (el.points && el.points.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = el.strokeWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.moveTo(el.points[0][0], el.points[0][1]);
        for (let i = 1; i < el.points.length; i++) {
          const [px, py] = el.points[i - 1];
          const [cx, cy] = el.points[i];
          ctx.quadraticCurveTo(px, py, (px + cx) / 2, (py + cy) / 2);
        }
        ctx.stroke();
      }
      break;
    case 'text':
      ctx.font = `${el.fontSize || 18}px Kalam, cursive`;
      ctx.fillStyle = stroke;
      ctx.fillText(el.text || '', el.x, el.y + (el.fontSize || 18));
      break;
  }
  ctx.restore();
}

// ─── Component ───────────────────────────────────────────────
export default function BoardPage({ boardId, boardName, userId, displayName, userColor, onBack }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rcRef = useRef<RoughCanvas | null>(null);
  const [elements, setElements] = useState<Map<string, CanvasElement>>(new Map());
  const [activeTool, setActiveTool] = useState<ToolType>('freedraw');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [shareTooltip, setShareTooltip] = useState(false);
  const [exportStatus, setExportStatus] = useState('');
  const isDrawingRef = useRef(false);
  const currentElRef = useRef<CanvasElement | null>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSubscribedRef = useRef(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const [styleState] = useState({ strokeColor: '#1e1e1e', backgroundColor: 'transparent', fillStyle: 'hachure', strokeWidth: 2, strokeStyle: 'solid' as const, roughness: 1, opacity: 100 });

  // Load board
  useEffect(() => {
    supabase.from('boards').select('elements').eq('id', boardId).single().then(({ data }) => {
      if (data?.elements) {
        setElements(new Map((data.elements as CanvasElement[]).map((e) => [e.id, e])));
      }
    });
  }, [boardId]);

  // Resize
  useEffect(() => {
    function resize() {
      const c = canvasRef.current;
      if (!c) return;
      c.width = c.offsetWidth;
      c.height = c.offsetHeight;
      rcRef.current = null;
    }
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  // Render
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    if (!rcRef.current) rcRef.current = rough.canvas(canvas);
    const rc = rcRef.current;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(zoom, 0, 0, zoom, pan.x, pan.y);
    Array.from(elements.values()).forEach(el => drawElement(rc, ctx, el));
    if (currentElRef.current) drawElement(rc, ctx, currentElRef.current);
  }, [elements, zoom, pan]);

  // Realtime
  useEffect(() => {
    const ch = supabase.channel(`board:${boardId}`, { config: { broadcast: { self: false } } });
    channelRef.current = ch;
    ch.on('broadcast', { event: 'draw' }, ({ payload }) => {
        const el = payload.element as CanvasElement;
        if (!el?.id) return;
        setElements((p) => { const n = new Map(p); const ex = n.get(el.id); if (!ex || el.version > ex.version) n.set(el.id, el); return n; });
      }).subscribe((status) => {
        if (status === 'SUBSCRIBED') isSubscribedRef.current = true;
      });
    return () => { isSubscribedRef.current = false; supabase.removeChannel(ch); };
  }, [boardId]);

  const scheduleSave = useCallback((els: Map<string, CanvasElement>) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      await supabase.from('boards').update({ elements: Array.from(els.values()), updated_at: new Date().toISOString() }).eq('id', boardId);
    }, 1600);
  }, [boardId]);

  const commitEl = useCallback((el: CanvasElement) => {
    setElements((p) => { const n = new Map(p); n.set(el.id, el); scheduleSave(n); return n; });
    if (isSubscribedRef.current && channelRef.current) {
      channelRef.current.send({ type: 'broadcast', event: 'draw', payload: { element: el } });
    }
  }, [scheduleSave]);

  function getPos(e: React.MouseEvent) {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left - pan.x) / zoom, y: (e.clientY - r.top - pan.y) / zoom };
  }

  function onMouseDown(e: React.MouseEvent) {
    const pos = getPos(e);
    isDrawingRef.current = true;
    startRef.current = pos;
    const base: CanvasElement = { id: generateId(), type: activeTool as string, x: pos.x, y: pos.y, width: 0, height: 0, seed: generateSeed(), version: 1, ...styleState };
    if (activeTool === 'freedraw') base.points = [[pos.x, pos.y]];
    if (activeTool === 'text') {
      const t = prompt('Enter text:') || '';
      if (!t) { isDrawingRef.current = false; return; }
      commitEl({ ...base, text: t, fontSize: 18, width: t.length * 11, height: 22 });
      isDrawingRef.current = false;
      return;
    }
    currentElRef.current = base;
  }

  function onMouseMove(e: React.MouseEvent) {
    if (!isDrawingRef.current || !currentElRef.current || !startRef.current) return;
    const pos = getPos(e);
    const curr = currentElRef.current;
    if (activeTool === 'freedraw') {
      currentElRef.current = { ...curr, points: [...(curr.points || []), [pos.x, pos.y]] };
    } else {
      currentElRef.current = { ...curr, width: pos.x - startRef.current.x, height: pos.y - startRef.current.y };
    }
    setElements((p) => new Map(p));
  }

  function onMouseUp() {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const curr = currentElRef.current;
    currentElRef.current = null;
    if (!curr) return;
    if (curr.type !== 'freedraw' && Math.abs(curr.width) < 3 && Math.abs(curr.height) < 3) return;
    if (curr.type === 'freedraw' && (curr.points?.length || 0) < 2) return;
    commitEl(curr);
  }

  function onWheel(e: React.WheelEvent) {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const d = e.deltaY > 0 ? 0.9 : 1.1;
      const r = canvasRef.current!.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      setZoom((z) => { const nz = Math.max(0.1, Math.min(5, z * d)); setPan((p) => ({ x: mx - (mx - p.x) * (nz / z), y: my - (my - p.y) * (nz / z) })); return nz; });
    } else {
      setPan((p) => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
    }
  }

  async function handleExport() {
    const canvas = canvasRef.current!;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const ab = await blob.arrayBuffer();
      const bytes = new Uint8Array(ab);
      let binaryStr = '';
      for (const b of bytes) binaryStr += String.fromCharCode(b);
      const base64 = btoa(binaryStr);

      const path = await saveDialog({
        defaultPath: `${boardName}.png`,
        filters: [{ name: 'PNG Image', extensions: ['png'] }],
      });
      if (!path) return;

      setExportStatus('Exporting…');
      try {
        await invoke('export_board_png', { pngBase64: base64, path });
        setExportStatus('Exported!');
        setTimeout(() => setExportStatus(''), 2000);
      } catch (err) {
        setExportStatus(`Error: ${err}`);
        setTimeout(() => setExportStatus(''), 4000);
      }
    }, 'image/png');
  }

  const TOOLS: { type: ToolType; label: string }[] = [
    { type: 'selection', label: '↖' },
    { type: 'rectangle', label: '□' },
    { type: 'ellipse', label: '○' },
    { type: 'freedraw', label: '✏' },
    { type: 'text', label: 'T' },
    { type: 'eraser', label: '⌫' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', background: '#fff', borderBottom: '1px solid #e5e7eb', zIndex: 20, flexShrink: 0 }}>
        <button onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', border: '1.5px solid #e5e7eb', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: 13, color: '#6b7280' }}>
          <ArrowLeft size={14} /> Back
        </button>
        <span style={{ fontWeight: 700, fontSize: 15, color: '#1e1e1e', flex: 1 }}>{boardName}</span>

        {/* Toolbar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 2, padding: '4px 6px', background: '#f9fafb', borderRadius: 12, border: '1px solid #e5e7eb' }}>
          {TOOLS.map((t) => (
            <button key={t.type} onClick={() => setActiveTool(t.type)}
              style={{ width: 34, height: 34, borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s',
                background: activeTool === t.type ? '#6965db' : 'transparent',
                color: activeTool === t.type ? '#fff' : '#6b7280' }}
            >{t.label}</button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#9ca3af' }}>{Math.round(zoom * 100)}%</div>
        <button onClick={handleExport}
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', border: 'none', borderRadius: 8, background: '#f5f3ff', color: '#6965db', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
          <Download size={14} />
          {exportStatus || 'Export PNG'}
        </button>
        <button onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/board/${boardId}`); setShareTooltip(true); setTimeout(() => setShareTooltip(false), 2000); }}
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', border: 'none', borderRadius: 8, background: '#6965db', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
          {shareTooltip ? <><Check size={14} /> Copied!</> : <><Share2 size={14} /> Share</>}
        </button>
      </div>

      {/* Canvas */}
      <div style={{ position: 'relative', flex: 1, overflow: 'hidden', backgroundImage: `radial-gradient(circle, rgba(0,0,0,0.10) 1px, transparent 1px)`, backgroundSize: `${20 * zoom}px ${20 * zoom}px`, backgroundPosition: `${pan.x}px ${pan.y}px` }}>
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: '100%', cursor: activeTool === 'selection' ? 'default' : 'crosshair' }}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
          onWheel={onWheel}
        />
        {/* Zoom controls */}
        <div style={{ position: 'absolute', bottom: 16, left: 16, display: 'flex', alignItems: 'center', gap: 2, background: '#fff', borderRadius: 10, padding: '4px 6px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb' }}>
          <button onClick={() => setZoom((z) => Math.max(0.1, z / 1.2))} style={{ width: 28, height: 28, border: 'none', background: 'transparent', cursor: 'pointer', borderRadius: 6, fontSize: 16 }}>−</button>
          <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} style={{ padding: '0 6px', height: 28, border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#6b7280', minWidth: 46 }}>{Math.round(zoom * 100)}%</button>
          <button onClick={() => setZoom((z) => Math.min(5, z * 1.2))} style={{ width: 28, height: 28, border: 'none', background: 'transparent', cursor: 'pointer', borderRadius: 6, fontSize: 16 }}>+</button>
        </div>
      </div>
    </div>
  );
}
