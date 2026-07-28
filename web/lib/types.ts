// Central type definitions for SyncCanvas
export type ToolType =
  | 'selection'
  | 'rectangle'
  | 'diamond'
  | 'ellipse'
  | 'arrow'
  | 'line'
  | 'freedraw'
  | 'text'
  | 'eraser';

export type FillStyle = 'hachure' | 'cross-hatch' | 'solid';
export type StrokeWidth = 1 | 2 | 4;
export type StrokeStyle = 'solid' | 'dashed' | 'dotted';
export type EdgeStyle = 'sharp' | 'round';

export interface CanvasElement {
  id: string;
  type: 'rectangle' | 'diamond' | 'ellipse' | 'arrow' | 'line' | 'freedraw' | 'text';
  x: number;
  y: number;
  width: number;
  height: number;
  strokeColor: string;
  backgroundColor: string;
  fillStyle: FillStyle;
  strokeWidth: StrokeWidth;
  strokeStyle: StrokeStyle;
  roughness: number; // 0 = clean, 1 = default, 2 = extra rough
  opacity: number; // 0–100
  points?: [number, number][]; // for freedraw / arrow / line
  text?: string; // for text elements
  fontSize?: number;
  seed: number; // roughjs seed for stable re-renders
  version: number; // increments on each edit, for CRDT-like merging
  isDeleted?: boolean;
}

export interface BoardPresence {
  userId: string;
  displayName: string;
  color: string;
  cursorX: number;
  cursorY: number;
}

export interface Board {
  id: string;
  owner_id: string;
  name: string;
  elements: CanvasElement[];
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  email: string;
  display_name: string;
  color: string;
  created_at: string;
}
