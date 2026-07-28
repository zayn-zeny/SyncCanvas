'use client';

import {
  MousePointer2,
  Square,
  Diamond,
  Circle,
  ArrowRight,
  Minus,
  Pencil,
  Type,
  Eraser,
} from 'lucide-react';
import type { ToolType } from '@/lib/types';

interface ToolbarProps {
  activeTool: ToolType;
  onToolChange: (tool: ToolType) => void;
}

const TOOLS: { type: ToolType; icon: React.ReactNode; label: string; shortcut: string }[] = [
  { type: 'selection', icon: <MousePointer2 size={18} />, label: 'Select', shortcut: 'V' },
  { type: 'rectangle', icon: <Square size={18} />, label: 'Rectangle', shortcut: 'R' },
  { type: 'diamond', icon: <Diamond size={18} />, label: 'Diamond', shortcut: 'D' },
  { type: 'ellipse', icon: <Circle size={18} />, label: 'Ellipse', shortcut: 'O' },
  { type: 'arrow', icon: <ArrowRight size={18} />, label: 'Arrow', shortcut: 'A' },
  { type: 'line', icon: <Minus size={18} />, label: 'Line', shortcut: 'L' },
  { type: 'freedraw', icon: <Pencil size={18} />, label: 'Draw', shortcut: 'P' },
  { type: 'text', icon: <Type size={18} />, label: 'Text', shortcut: 'T' },
  { type: 'eraser', icon: <Eraser size={18} />, label: 'Eraser', shortcut: 'E' },
];

export default function Toolbar({ activeTool, onToolChange }: ToolbarProps) {
  return (
    <div
      className="flex items-center gap-1 p-1.5 rounded-2xl bg-white"
      style={{ boxShadow: 'var(--shadow-toolbar)', border: '1px solid rgba(0,0,0,0.06)' }}
      role="toolbar"
      aria-label="Drawing tools"
    >
      {TOOLS.map((tool, i) => (
        <button
          key={tool.type}
          id={`tool-${tool.type}`}
          title={`${tool.label} (${tool.shortcut})`}
          aria-label={tool.label}
          aria-pressed={activeTool === tool.type}
          onClick={() => onToolChange(tool.type)}
          className={`tool-btn${activeTool === tool.type ? ' active' : ''}`}
          style={
            i === 0 || i === TOOLS.length - 1
              ? {}
              : i === 1
              ? { marginLeft: '4px' }
              : {}
          }
        >
          {tool.icon}
        </button>
      ))}
    </div>
  );
}
