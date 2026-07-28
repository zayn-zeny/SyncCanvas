'use client';

import type { BoardPresence } from '@/lib/types';

interface PresenceAvatarsProps {
  presence: BoardPresence[];
  selfColor: string;
  selfName: string;
}

export default function PresenceAvatars({ presence, selfColor, selfName }: PresenceAvatarsProps) {
  const all = [
    { userId: 'self', displayName: selfName, color: selfColor },
    ...presence,
  ];

  return (
    <div className="flex items-center">
      {all.slice(0, 6).map((p, i) => (
        <div
          key={p.userId}
          title={p.displayName}
          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold border-2 border-white transition-transform duration-150 hover:scale-110"
          style={{
            background: p.color,
            marginLeft: i === 0 ? 0 : '-6px',
            zIndex: all.length - i,
            boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
          }}
        >
          {p.displayName.charAt(0).toUpperCase()}
        </div>
      ))}
      {all.length > 6 && (
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold border-2 border-white"
          style={{
            background: '#e5e7eb',
            color: '#6b7280',
            marginLeft: '-6px',
            zIndex: 0,
          }}
        >
          +{all.length - 6}
        </div>
      )}
    </div>
  );
}
