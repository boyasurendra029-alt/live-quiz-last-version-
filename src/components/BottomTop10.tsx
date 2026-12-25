import React from 'react';
import { Trophy } from 'lucide-react';
import type { BoardEntry } from '../types';
import type { QuizTheme } from '../lib/themes';
import { Avatar } from './Avatar';
import { fmtShort } from '../lib/quizUtils';

interface BottomTop10Props {
  leaderboard: BoardEntry[];
  theme: QuizTheme;
  radius: number;
  isGlass?: boolean;
}

export const BottomTop10: React.FC<BottomTop10Props> = ({
  leaderboard,
  theme,
  radius,
  isGlass,
}) => {
  const list = leaderboard.slice(0, 10);
  if (!list.length) return null;

  const cardRadius = Math.min(20, Math.max(8, radius - 6));
  const rowBg = theme.isLight ? 'rgba(15, 23, 42, 0.05)' : 'rgba(255, 255, 255, 0.07)';
  const panelBg = isGlass
    ? theme.isLight
      ? 'rgba(255, 255, 255, 0.72)'
      : 'rgba(15, 23, 42, 0.58)'
    : theme.surface;

  return (
    <section
      className="w-full shrink-0 mt-[10px] px-3 py-2 flex flex-col justify-center overflow-hidden"
      style={{
        height: 214,
        borderRadius: cardRadius,
        background: panelBg,
        border: `1.5px solid ${theme.surfaceBorder}`,
        backdropFilter: isGlass ? 'blur(14px)' : undefined,
      }}
    >
      <div
        className="flex items-center justify-between px-1 mb-1.5 text-[16px] font-black tracking-wider uppercase"
        style={{ color: theme.accent }}
      >
        <span className="flex items-center gap-1.5">
          <Trophy className="w-4 h-4" /> TOP 10 LEADERS
        </span>
        <span className="text-[14px] font-bold tabular-nums" style={{ color: theme.mutedText }}>
          {list.length} / 10
        </span>
      </div>

      <div className="grid grid-cols-2 grid-rows-5 grid-flow-col gap-x-2.5 gap-y-1 flex-1 min-h-0">
        {list.map((u, idx) => {
          const rank = idx + 1;
          const badgeColor =
            rank === 1
              ? '#f59e0b'
              : rank === 2
              ? theme.isLight
                ? '#64748b'
                : '#cbd5e1'
              : rank === 3
              ? '#d97706'
              : theme.mutedText;
          return (
            <div
              key={u.uid}
              className="flex items-center gap-2 px-2 rounded-lg min-w-0"
              style={{
                background: rank === 1 ? theme.accentSoft : rowBg,
                border: rank <= 3 ? `1px solid ${badgeColor}` : '1px solid transparent',
              }}
            >
              <span
                className="w-5 text-center font-display font-black tabular-nums text-[16px] shrink-0"
                style={{ color: badgeColor }}
              >
                {rank}
              </span>
              <Avatar name={u.name} photo={u.photo} size={24} ringColor={badgeColor} />
              <span
                className="flex-1 min-w-0 text-[16px] font-bold truncate"
                style={{ color: theme.qText }}
              >
                {u.name}
              </span>
              <span
                className="font-display tabular-nums text-[16px] font-black shrink-0"
                style={{ color: theme.accent }}
              >
                {fmtShort(u.total)}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
};
