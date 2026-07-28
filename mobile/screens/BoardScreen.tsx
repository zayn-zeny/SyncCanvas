import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, StyleSheet, Text, TouchableOpacity,
  Alert, ActivityIndicator, PanResponder,
  GestureResponderEvent,
} from 'react-native';
import Svg, { Path, Rect, Ellipse, Line, Text as SvgText, G } from 'react-native-svg';
import { supabase } from '../lib/supabase';

interface CanvasElement {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  strokeColor: string;
  backgroundColor: string;
  strokeWidth: number;
  opacity: number;
  points?: [number, number][];
  text?: string;
  fontSize?: number;
  seed: number;
  version: number;
  isDeleted?: boolean;
}

interface BoardScreenProps {
  boardId: string;
  boardName: string;
  userId: string;
  displayName: string;
  userColor: string;
  onBack: () => void;
}

export default function BoardScreen({
  boardId,
  boardName,
  userId,
  displayName,
  userColor,
  onBack,
}: BoardScreenProps) {
  const [elements, setElements] = useState<Map<string, CanvasElement>>(new Map());
  const [loading, setLoading] = useState(true);
  const [activeTool, setActiveTool] = useState<'freedraw' | 'select'>('freedraw');
  const currentPathRef = useRef<[number, number][]>([]);
  const [currentPath, setCurrentPath] = useState<[number, number][]>([]);
  const isDrawingRef = useRef(false);
  const svgRef = useRef<any>(null);
  const containerRef = useRef<View>(null);
  const isSubscribedRef = useRef(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const [containerLayout, setContainerLayout] = useState({ x: 0, y: 0, width: 0, height: 0 });

  // Load board
  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from('boards')
        .select('elements')
        .eq('id', boardId)
        .single();

      if (!error && data?.elements) {
        const map = new Map<string, CanvasElement>(
          (data.elements as CanvasElement[]).map((el) => [el.id, el])
        );
        setElements(map);
      }
      setLoading(false);
    }
    load();
  }, [boardId]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase.channel(`board:${boardId}`, { config: { broadcast: { self: false } } });
    channelRef.current = channel;

    channel.on('broadcast', { event: 'draw' }, ({ payload }) => {
        const el = payload.element as CanvasElement;
        if (!el?.id) return;
        setElements((prev) => {
          const next = new Map(prev);
          const existing = next.get(el.id);
          if (!existing || el.version > existing.version) next.set(el.id, el);
          return next;
        });
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          isSubscribedRef.current = true;
          await channel.track({ userId, displayName, color: userColor, cursorX: 0, cursorY: 0 });
        }
      });

    return () => { isSubscribedRef.current = false; supabase.removeChannel(channel); };
  }, [boardId, userId, displayName, userColor]);

  const broadcastElement = useCallback(async (el: CanvasElement) => {
    if (!isSubscribedRef.current || !channelRef.current) return;
    await channelRef.current.send({
      type: 'broadcast',
      event: 'draw',
      payload: { element: el },
    });
  }, [boardId]);

  const commitElement = useCallback((el: CanvasElement) => {
    setElements((prev) => {
      const next = new Map(prev);
      next.set(el.id, el);
      // Debounced save to Postgres
      setTimeout(async () => {
        const arr = Array.from(next.values());
        await supabase.from('boards').update({
          elements: arr,
          updated_at: new Date().toISOString(),
        }).eq('id', boardId);
      }, 1600);
      return next;
    });
    broadcastElement(el);
  }, [boardId, broadcastElement]);

  // PanResponder for drawing
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e: GestureResponderEvent) => {
        const { locationX, locationY } = e.nativeEvent;
        isDrawingRef.current = true;
        currentPathRef.current = [[locationX, locationY]];
        setCurrentPath([[locationX, locationY]]);
      },
      onPanResponderMove: (e: GestureResponderEvent) => {
        if (!isDrawingRef.current) return;
        const { locationX, locationY } = e.nativeEvent;
        currentPathRef.current = [...currentPathRef.current, [locationX, locationY]];
        setCurrentPath([...currentPathRef.current]);
      },
      onPanResponderRelease: () => {
        if (!isDrawingRef.current) return;
        isDrawingRef.current = false;
        const points = currentPathRef.current;
        if (points.length < 2) return;

        const xs = points.map((p) => p[0]);
        const ys = points.map((p) => p[1]);

        const newEl: CanvasElement = {
          id: crypto.randomUUID(),
          type: 'freedraw',
          x: Math.min(...xs),
          y: Math.min(...ys),
          width: Math.max(...xs) - Math.min(...xs),
          height: Math.max(...ys) - Math.min(...ys),
          strokeColor: '#1e1e1e',
          backgroundColor: 'transparent',
          strokeWidth: 2,
          opacity: 100,
          points: points as [number, number][],
          seed: Math.floor(Math.random() * 2147483647),
          version: 1,
        };

        currentPathRef.current = [];
        setCurrentPath([]);
        commitElement(newEl);
      },
    })
  ).current;

  function pointsToPath(pts: [number, number][]): string {
    if (pts.length < 2) return '';
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const mx = (prev[0] + curr[0]) / 2;
      const my = (prev[1] + curr[1]) / 2;
      d += ` Q ${prev[0]} ${prev[1]} ${mx} ${my}`;
    }
    return d;
  }

  const elementsArr = Array.from(elements.values()).filter((e) => !e.isDeleted);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{boardName}</Text>
        <View style={styles.toolSwitch}>
          <TouchableOpacity
            onPress={() => setActiveTool('select')}
            style={[styles.toolBtn, activeTool === 'select' && styles.toolBtnActive]}
          >
            <Text style={[styles.toolBtnText, activeTool === 'select' && styles.toolBtnTextActive]}>↖</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTool('freedraw')}
            style={[styles.toolBtn, activeTool === 'freedraw' && styles.toolBtnActive]}
          >
            <Text style={[styles.toolBtnText, activeTool === 'freedraw' && styles.toolBtnTextActive]}>✏️</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color="#6965db" size="large" /></View>
      ) : (
        <View
          style={styles.canvas}
          ref={containerRef}
          onLayout={(e) => setContainerLayout(e.nativeEvent.layout)}
          {...(activeTool === 'freedraw' ? panResponder.panHandlers : {})}
        >
          <Svg width={containerLayout.width || '100%'} height={containerLayout.height || '100%'}>
            {elementsArr.map((el) => {
              const opacity = (el.opacity ?? 100) / 100;
              const stroke = el.strokeColor || '#1e1e1e';
              const fill = el.backgroundColor && el.backgroundColor !== 'transparent'
                ? el.backgroundColor : 'none';
              const sw = el.strokeWidth || 2;

              switch (el.type) {
                case 'rectangle':
                  return (
                    <Rect key={el.id} x={el.x} y={el.y} width={el.width} height={el.height}
                      stroke={stroke} strokeWidth={sw} fill={fill} opacity={opacity} rx={4} />
                  );
                case 'ellipse':
                  return (
                    <Ellipse key={el.id}
                      cx={el.x + el.width / 2} cy={el.y + el.height / 2}
                      rx={Math.abs(el.width / 2)} ry={Math.abs(el.height / 2)}
                      stroke={stroke} strokeWidth={sw} fill={fill} opacity={opacity} />
                  );
                case 'line':
                case 'arrow':
                  if (!el.points || el.points.length < 2) return null;
                  return (
                    <Line key={el.id}
                      x1={el.points[0][0]} y1={el.points[0][1]}
                      x2={el.points[1][0]} y2={el.points[1][1]}
                      stroke={stroke} strokeWidth={sw} opacity={opacity} />
                  );
                case 'freedraw':
                  if (!el.points || el.points.length < 2) return null;
                  return (
                    <Path key={el.id} d={pointsToPath(el.points)}
                      stroke={stroke} strokeWidth={sw} fill="none"
                      strokeLinecap="round" strokeLinejoin="round" opacity={opacity} />
                  );
                case 'text':
                  return (
                    <SvgText key={el.id} x={el.x} y={el.y + (el.fontSize || 18)}
                      fill={stroke} fontSize={el.fontSize || 18} opacity={opacity}>
                      {el.text}
                    </SvgText>
                  );
                default:
                  return null;
              }
            })}

            {/* Current drawing path */}
            {currentPath.length > 1 && (
              <Path d={pointsToPath(currentPath)}
                stroke="#1e1e1e" strokeWidth={2} fill="none"
                strokeLinecap="round" strokeLinejoin="round" />
            )}
          </Svg>

          {elementsArr.length === 0 && !isDrawingRef.current && (
            <View style={styles.emptyOverlay} pointerEvents="none">
              <Text style={styles.emptyHint}>
                {activeTool === 'freedraw' ? 'Draw on the canvas ✏️' : 'Switch to draw mode to sketch'}
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 52, paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#e5e7eb',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  backBtn: { paddingVertical: 6, paddingRight: 12 },
  backText: { fontSize: 14, color: '#6965db', fontWeight: '600' },
  headerTitle: { flex: 1, fontSize: 15, fontWeight: '700', color: '#1e1e1e', textAlign: 'center' },
  toolSwitch: { flexDirection: 'row', gap: 4 },
  toolBtn: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#f3f4f6',
  },
  toolBtnActive: { backgroundColor: '#6965db' },
  toolBtnText: { fontSize: 16, color: '#6b7280' },
  toolBtnTextActive: { color: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  canvas: {
    flex: 1,
    backgroundColor: '#fff',
  },
  emptyOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center', justifyContent: 'center',
  },
  emptyHint: { fontSize: 14, color: '#d1d5db' },
});
