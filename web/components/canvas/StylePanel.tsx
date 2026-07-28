'use client';

import type { CanvasElement } from '@/lib/types';
import { Copy, Trash2, ChevronUp, ChevronDown } from 'lucide-react';

interface StylePanelProps {
  defaults: {
    strokeColor: string;
    backgroundColor: string;
    fillStyle: 'hachure' | 'cross-hatch' | 'solid';
    strokeWidth: 1 | 2 | 4;
    strokeStyle: 'solid' | 'dashed' | 'dotted';
    roughness: number;
    opacity: number;
  };
  selectedElement: CanvasElement | null;
  onStyleChange: (updates: Partial<StylePanelProps['defaults']>) => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
}

const STROKE_COLORS = [
  '#1e1e1e', '#ffffff', '#e03131', '#2f9e44',
  '#1971c2', '#6965db', '#f08c00', '#e8590c',
];

const BG_COLORS = [
  'transparent', '#fff9db', '#d3f9d8', '#d0ebff',
  '#f3d9fa', '#ffe8cc', '#ffc9c9', '#f5f3ff',
];

function ColorSwatch({
  color,
  selected,
  onClick,
}: {
  color: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      title={color}
      className="w-6 h-6 rounded-md transition-all duration-150 flex-shrink-0"
      style={{
        background: color === 'transparent'
          ? 'linear-gradient(135deg, white 45%, #e5e7eb 45%, #e5e7eb 55%, white 55%)'
          : color,
        border: selected ? '2px solid var(--accent)' : '1.5px solid rgba(0,0,0,0.12)',
        transform: selected ? 'scale(1.18)' : 'scale(1)',
        boxShadow: selected ? '0 0 0 3px rgba(105,101,219,0.2)' : 'none',
      }}
    />
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'var(--ui-muted)' }}>
      {children}
    </p>
  );
}

export default function StylePanel({
  defaults,
  selectedElement,
  onStyleChange,
  onDuplicate,
  onDelete,
}: StylePanelProps) {
  const vals = selectedElement
    ? {
        strokeColor: selectedElement.strokeColor,
        backgroundColor: selectedElement.backgroundColor,
        fillStyle: selectedElement.fillStyle,
        strokeWidth: selectedElement.strokeWidth,
        strokeStyle: selectedElement.strokeStyle,
        roughness: selectedElement.roughness,
        opacity: selectedElement.opacity,
      }
    : defaults;

  return (
    <div
      className="w-52 bg-white rounded-2xl p-4 flex flex-col gap-4"
      style={{
        boxShadow: 'var(--shadow-toolbar)',
        border: '1px solid rgba(0,0,0,0.06)',
        maxHeight: 'calc(100vh - 120px)',
        overflowY: 'auto',
      }}
    >
      {/* Stroke color */}
      <div>
        <SectionLabel>Stroke</SectionLabel>
        <div className="flex flex-wrap gap-1.5">
          {STROKE_COLORS.map((c) => (
            <ColorSwatch
              key={c}
              color={c}
              selected={vals.strokeColor === c}
              onClick={() => onStyleChange({ strokeColor: c })}
            />
          ))}
        </div>
      </div>

      {/* Background color */}
      <div>
        <SectionLabel>Background</SectionLabel>
        <div className="flex flex-wrap gap-1.5">
          {BG_COLORS.map((c) => (
            <ColorSwatch
              key={c}
              color={c}
              selected={vals.backgroundColor === c}
              onClick={() => onStyleChange({ backgroundColor: c })}
            />
          ))}
        </div>
      </div>

      {/* Fill style */}
      <div>
        <SectionLabel>Fill style</SectionLabel>
        <div className="flex gap-1">
          {(['hachure', 'cross-hatch', 'solid'] as const).map((fs) => (
            <button
              key={fs}
              onClick={() => onStyleChange({ fillStyle: fs })}
              className="flex-1 py-1.5 text-xs rounded-lg transition-all duration-150 font-medium"
              style={{
                border: '1.5px solid',
                borderColor: vals.fillStyle === fs ? 'var(--accent)' : 'var(--ui-border)',
                background: vals.fillStyle === fs ? 'var(--accent-light)' : 'white',
                color: vals.fillStyle === fs ? 'var(--accent)' : 'var(--ui-muted)',
              }}
            >
              {fs === 'hachure' ? 'Hatch' : fs === 'cross-hatch' ? 'Cross' : 'Solid'}
            </button>
          ))}
        </div>
      </div>

      {/* Stroke width */}
      <div>
        <SectionLabel>Stroke width</SectionLabel>
        <div className="flex gap-1">
          {([1, 2, 4] as const).map((w) => (
            <button
              key={w}
              onClick={() => onStyleChange({ strokeWidth: w })}
              className="flex-1 py-2 flex items-center justify-center rounded-lg transition-all duration-150"
              style={{
                border: '1.5px solid',
                borderColor: vals.strokeWidth === w ? 'var(--accent)' : 'var(--ui-border)',
                background: vals.strokeWidth === w ? 'var(--accent-light)' : 'white',
              }}
            >
              <div
                className="rounded-full"
                style={{
                  width: `${w * 8}px`,
                  height: `${w}px`,
                  background: vals.strokeWidth === w ? 'var(--accent)' : 'var(--ui-muted)',
                }}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Stroke style */}
      <div>
        <SectionLabel>Stroke style</SectionLabel>
        <div className="flex gap-1">
          {(['solid', 'dashed', 'dotted'] as const).map((ss) => (
            <button
              key={ss}
              onClick={() => onStyleChange({ strokeStyle: ss })}
              className="flex-1 py-1.5 text-xs rounded-lg transition-all duration-150 font-medium"
              style={{
                border: '1.5px solid',
                borderColor: vals.strokeStyle === ss ? 'var(--accent)' : 'var(--ui-border)',
                background: vals.strokeStyle === ss ? 'var(--accent-light)' : 'white',
                color: vals.strokeStyle === ss ? 'var(--accent)' : 'var(--ui-muted)',
              }}
            >
              {ss.charAt(0).toUpperCase() + ss.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Roughness (sloppiness) */}
      <div>
        <SectionLabel>Sloppiness</SectionLabel>
        <div className="flex gap-1">
          {[
            { label: 'Clean', value: 0 },
            { label: 'Default', value: 1 },
            { label: 'Rough', value: 2.5 },
          ].map(({ label, value }) => (
            <button
              key={label}
              onClick={() => onStyleChange({ roughness: value })}
              className="flex-1 py-1.5 text-xs rounded-lg transition-all duration-150 font-medium"
              style={{
                border: '1.5px solid',
                borderColor: vals.roughness === value ? 'var(--accent)' : 'var(--ui-border)',
                background: vals.roughness === value ? 'var(--accent-light)' : 'white',
                color: vals.roughness === value ? 'var(--accent)' : 'var(--ui-muted)',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Opacity */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <SectionLabel>Opacity</SectionLabel>
          <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
            {vals.opacity}%
          </span>
        </div>
        <input
          type="range"
          min={10}
          max={100}
          step={5}
          value={vals.opacity}
          onChange={(e) => onStyleChange({ opacity: Number(e.target.value) })}
          className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
          style={{
            background: `linear-gradient(to right, var(--accent) ${vals.opacity}%, var(--ui-border) ${vals.opacity}%)`,
            accentColor: 'var(--accent)',
          }}
        />
      </div>

      {/* Element actions */}
      {(onDuplicate || onDelete) && (
        <div
          className="flex gap-2 pt-2"
          style={{ borderTop: '1px solid var(--ui-border)' }}
        >
          {onDuplicate && (
            <button
              id="style-duplicate"
              onClick={onDuplicate}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium transition-all"
              style={{
                border: '1.5px solid var(--ui-border)',
                color: 'var(--ui-muted)',
                background: 'white',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent)';
                (e.currentTarget as HTMLElement).style.color = 'var(--accent)';
                (e.currentTarget as HTMLElement).style.background = 'var(--accent-light)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--ui-border)';
                (e.currentTarget as HTMLElement).style.color = 'var(--ui-muted)';
                (e.currentTarget as HTMLElement).style.background = 'white';
              }}
            >
              <Copy size={13} />
              Duplicate
            </button>
          )}
          {onDelete && (
            <button
              id="style-delete"
              onClick={onDelete}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium transition-all"
              style={{
                border: '1.5px solid var(--ui-border)',
                color: 'var(--ui-muted)',
                background: 'white',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = '#fecdd3';
                (e.currentTarget as HTMLElement).style.color = '#be123c';
                (e.currentTarget as HTMLElement).style.background = '#fff1f2';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--ui-border)';
                (e.currentTarget as HTMLElement).style.color = 'var(--ui-muted)';
                (e.currentTarget as HTMLElement).style.background = 'white';
              }}
            >
              <Trash2 size={13} />
              Delete
            </button>
          )}
        </div>
      )}
    </div>
  );
}
