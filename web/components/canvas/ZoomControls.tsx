'use client';

import { Minus, Plus, Maximize } from 'lucide-react';

interface ZoomControlsProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}

export default function ZoomControls({ zoom, onZoomIn, onZoomOut, onReset }: ZoomControlsProps) {
  return (
    <div
      className="flex items-center gap-0.5 bg-white rounded-xl px-1 py-1"
      style={{
        boxShadow: 'var(--shadow-toolbar)',
        border: '1px solid rgba(0,0,0,0.06)',
      }}
    >
      <button
        id="zoom-out-btn"
        onClick={onZoomOut}
        className="tool-btn w-8 h-8"
        title="Zoom out (Ctrl+Scroll)"
        aria-label="Zoom out"
      >
        <Minus size={15} />
      </button>

      <button
        id="zoom-reset-btn"
        onClick={onReset}
        className="px-2 h-8 rounded-lg text-xs font-semibold transition-all duration-150 min-w-[52px]"
        style={{ color: 'var(--ui-text)' }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLElement).style.background = 'var(--accent-light)';
          (e.currentTarget as HTMLElement).style.color = 'var(--accent)';
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLElement).style.background = 'transparent';
          (e.currentTarget as HTMLElement).style.color = 'var(--ui-text)';
        }}
        title="Reset zoom"
        aria-label="Reset zoom"
      >
        {Math.round(zoom * 100)}%
      </button>

      <button
        id="zoom-in-btn"
        onClick={onZoomIn}
        className="tool-btn w-8 h-8"
        title="Zoom in (Ctrl+Scroll)"
        aria-label="Zoom in"
      >
        <Plus size={15} />
      </button>
    </div>
  );
}
