import React from 'react';
import { Crown } from 'lucide-react';
import type { BoardEntry } from '../types';
import type { QuizTheme, Top3TemplateId } from '../lib/themes';
import { Avatar } from './Avatar';
import { fmtShort } from '../lib/quizUtils';

interface Top3SectionProps {
  top3: BoardEntry[];
  template: Top3TemplateId;
  theme: QuizTheme;
  title: string;
  radius: number;
  scale: number;
  avatarSize: number;
  isGlass?: boolean;
}

export const Top3Section: React.FC<Top3SectionProps> = ({
  top3,
  template,
  theme,
  title,
  radius,
  scale,
  avatarSize,
  isGlass,
}) => {
  const rankColor = (i: number) => (i === 0 ? theme.accent : i === 1 ? '#e2e8f0' : '#f59e0b');
  const cardRadius = Math.min(24, Math.max(4, radius - 4));
  const av = Math.max(34, Math.min(82, avatarSize));

  const heading = title.trim() ? (
    <div className="flex items-center gap-2 px-1 mb-1.5 shrink-0">
      <Crown className="w-4 h-4" style={{ color: theme.accent, fill: theme.accent }} />
      <span
        className="text-[18px] font-black tracking-[0.14em] uppercase"
        style={{ color: theme.accent }}
      >
        {title}
      </span>
    </div>
  ) : null;

  const wrap = (content: React.ReactNode) => (
    <section
      className="shrink-0 origin-top"
      style={{
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: 'top center',
      }}
    >
      {heading}
      {content}
    </section>
  );

  // 1. Single-Line Ticker Strip
  if (template === 'ticker') {
    return wrap(
      <div
        className="h-[64px] px-5 flex items-center justify-between gap-4 overflow-hidden"
        style={{
          borderRadius: cardRadius,
          background: theme.surface,
          border: `1.5px solid ${theme.surfaceBorder}`,
          backdropFilter: isGlass ? 'blur(12px)' : undefined,
        }}
      >
        {[0, 1, 2].map((i) => {
          const u = top3[i];
          const ring = rankColor(i);
          return (
            <div key={i} className="flex items-center gap-2.5 min-w-0 flex-1">
              <span className="font-display font-black text-[22px] shrink-0" style={{ color: ring }}>
                #{i + 1}
              </span>
              <span className="text-[21px] font-extrabold truncate" style={{ color: theme.qText }}>
                {u ? u.name : '—'}
              </span>
              <span className="font-display tabular-nums text-[21px] font-black shrink-0 ml-auto" style={{ color: theme.accent }}>
                {u ? fmtShort(u.total) : '₹0'}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  // 2. Clean Text-Only Minimal Scoreboard
  if (template === 'minimal') {
    return wrap(
      <div className="grid grid-cols-3 gap-5 pt-1 border-t" style={{ borderColor: theme.surfaceBorder }}>
        {[0, 1, 2].map((i) => {
          const u = top3[i];
          const ring = rankColor(i);
          return (
            <div key={i} className="flex items-baseline justify-between gap-2 min-w-0 py-1.5">
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="font-display font-black text-[24px]" style={{ color: ring }}>
                  {i + 1}.
                </span>
                <span
                  className="text-[22px] font-extrabold truncate"
                  style={{ color: theme.isLight ? '#0f172a' : '#ffffff' }}
                >
                  {u ? u.name : '—'}
                </span>
              </div>
              <span className="font-display tabular-nums text-[22px] font-black shrink-0" style={{ color: theme.accent }}>
                {u ? fmtShort(u.total) : '₹0'}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  // 3. Ranked Vertical List
  if (template === 'list') {
    return wrap(
      <div className="flex flex-col gap-1.5">
        {[0, 1, 2].map((i) => {
          const u = top3[i];
          const ring = rankColor(i);
          return (
            <div
              key={i}
              className={`h-[48px] px-4 flex items-center gap-3 overflow-hidden ${!u ? 'opacity-50' : ''}`}
              style={{
                borderRadius: Math.min(14, cardRadius),
                background: i === 0 ? theme.accentSoft : theme.surface,
                border: `1.5px solid ${i === 0 ? ring : theme.surfaceBorder}`,
              }}
            >
              <span className="font-display font-black text-[22px] w-7 text-center shrink-0" style={{ color: ring }}>
                {i + 1}
              </span>
              <Avatar name={u?.name || '?'} photo={u?.photo} size={Math.min(38, av)} ringColor={ring} />
              <span className="flex-1 text-[21px] font-extrabold truncate" style={{ color: theme.qText }}>
                {u ? u.name : '—'}
              </span>
              <span className="font-display tabular-nums text-[23px] font-black shrink-0" style={{ color: theme.accent }}>
                {u ? fmtShort(u.total) : '₹0'}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  // 4. Avatar Trio (Circular Avatars Centered)
  if (template === 'avatars') {
    return wrap(
      <div className="grid grid-cols-3 gap-4 items-end">
        {[1, 0, 2].map((idx) => {
          const u = top3[idx];
          const isFirst = idx === 0;
          const ring = rankColor(idx);
          return (
            <div key={idx} className={`flex flex-col items-center text-center ${!u ? 'opacity-50' : ''}`}>
              <div className="relative">
                <Avatar name={u?.name || '?'} photo={u?.photo} size={isFirst ? Math.min(82, av + 14) : av} ringColor={ring} />
                <span
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full font-display font-black text-[16px] flex items-center justify-center text-[#1a0a00]"
                  style={{ backgroundColor: ring }}
                >
                  {idx + 1}
                </span>
              </div>
              <div
                className="mt-2 text-[20px] font-extrabold truncate max-w-full"
                style={{ color: theme.isLight ? '#0f172a' : '#ffffff' }}
              >
                {u ? u.name : '—'}
              </div>
              <div className="font-display tabular-nums text-[22px] font-black leading-tight" style={{ color: theme.accent }}>
                {u ? fmtShort(u.total) : '₹0'}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // 5. TV Broadcast Lower-Third Ribbon
  if (template === 'ribbon') {
    return wrap(
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => {
          const u = top3[i];
          const ring = rankColor(i);
          return (
            <div
              key={i}
              className="h-[66px] flex items-stretch overflow-hidden"
              style={{ borderRadius: 6, background: theme.surface, border: `1.5px solid ${theme.surfaceBorder}` }}
            >
              <div
                className="w-[46px] flex items-center justify-center font-display font-black text-[26px] text-[#1a0a00] shrink-0"
                style={{ backgroundColor: ring }}
              >
                {i + 1}
              </div>
              <div className="flex-1 min-w-0 px-3 flex flex-col justify-center">
                <div className="text-[20px] font-extrabold truncate leading-tight" style={{ color: theme.qText }}>
                  {u ? u.name : '—'}
                </div>
                <div className="font-display tabular-nums text-[20px] font-black leading-tight" style={{ color: theme.accent }}>
                  {u ? fmtShort(u.total) : '₹0'}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // 6. Trophy Glow Gold Bar
  if (template === 'glow-gold') {
    return wrap(
      <div className="p-[3px]" style={{ borderRadius: cardRadius + 3, background: theme.optOuter }}>
        <div
          className="grid grid-cols-3 divide-x h-[94px]"
          style={{ borderRadius: cardRadius, background: theme.qInner, borderColor: theme.surfaceBorder }}
        >
          {[0, 1, 2].map((i) => {
            const u = top3[i];
            const ring = rankColor(i);
            return (
              <div key={i} className="flex items-center gap-3 px-4 min-w-0" style={{ borderColor: theme.surfaceBorder }}>
                <Avatar name={u?.name || '?'} photo={u?.photo} size={Math.min(58, av)} ringColor={ring} />
                <div className="min-w-0 flex-1">
                  <div className="text-[16px] font-black leading-none" style={{ color: ring }}>#{i + 1}</div>
                  <div className="text-[20px] font-extrabold truncate leading-snug" style={{ color: theme.qText }}>
                    {u ? u.name : '—'}
                  </div>
                  <div className="font-display tabular-nums text-[22px] font-black leading-none" style={{ color: theme.accent }}>
                    {u ? fmtShort(u.total) : '₹0'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 9. Big #1 Hero Banner (full-width #1 over #2 & #3)
  if (template === 'hero-first') {
    const first = top3[0];
    return wrap(
      <div className="flex flex-col gap-2">
        <div
          className="h-[68px] px-5 flex items-center gap-4"
          style={{ borderRadius: cardRadius, background: theme.accentSoft, border: `2px solid ${theme.accent}` }}
        >
          <span className="font-display font-black text-[28px]" style={{ color: theme.accent }}>#1</span>
          <Avatar name={first?.name || '?'} photo={first?.photo} size={Math.min(52, av)} ringColor={theme.accent} />
          <span className="flex-1 text-[26px] font-black truncate" style={{ color: theme.qText }}>
            {first ? first.name : '—'}
          </span>
          <span className="font-display tabular-nums text-[28px] font-black" style={{ color: theme.accent }}>
            {first ? fmtShort(first.total) : '₹0'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[1, 2].map((i) => {
            const u = top3[i];
            const ring = rankColor(i);
            return (
              <div
                key={i}
                className="h-[52px] px-4 flex items-center gap-3"
                style={{ borderRadius: cardRadius, background: theme.surface, border: `1.5px solid ${theme.surfaceBorder}` }}
              >
                <span className="font-display font-black text-[21px]" style={{ color: ring }}>#{i + 1}</span>
                <Avatar name={u?.name || '?'} photo={u?.photo} size={36} ringColor={ring} />
                <span className="flex-1 text-[20px] font-extrabold truncate" style={{ color: theme.qText }}>
                  {u ? u.name : '—'}
                </span>
                <span className="font-display tabular-nums text-[20px] font-black" style={{ color: theme.accent }}>
                  {u ? fmtShort(u.total) : '₹0'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 10. Compact Name Chips (super slim pills)
  if (template === 'compact-pills') {
    return wrap(
      <div className="flex items-center justify-center gap-3 flex-wrap">
        {[0, 1, 2].map((i) => {
          const u = top3[i];
          const ring = rankColor(i);
          return (
            <div
              key={i}
              className="flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-full"
              style={{
                background: i === 0 ? theme.accentSoft : theme.surface,
                border: `2px solid ${i === 0 ? ring : theme.surfaceBorder}`,
              }}
            >
              <Avatar name={u?.name || '?'} photo={u?.photo} size={42} ringColor={ring} />
              <span className="text-[20px] font-extrabold max-w-[160px] truncate" style={{ color: theme.qText }}>
                {u ? u.name : '—'}
              </span>
              <span className="font-display tabular-nums text-[20px] font-black" style={{ color: theme.accent }}>
                {u ? fmtShort(u.total) : '₹0'}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  // 11. Split 1 + 2 (Left big #1 card, right stacked #2 & #3)
  if (template === 'stacked-duo') {
    const first = top3[0];
    return wrap(
      <div className="grid grid-cols-2 gap-3 h-[118px]">
        <div
          className="px-5 flex items-center gap-4"
          style={{ borderRadius: cardRadius, background: theme.accentSoft, border: `2px solid ${theme.accent}` }}
        >
          <Avatar name={first?.name || '?'} photo={first?.photo} size={Math.min(72, av + 8)} ringColor={theme.accent} />
          <div className="min-w-0 flex-1">
            <div className="text-[16px] font-black" style={{ color: theme.accent }}>#1 LEADER</div>
            <div className="text-[24px] font-black truncate" style={{ color: theme.qText }}>
              {first ? first.name : '—'}
            </div>
            <div className="font-display tabular-nums text-[26px] font-black" style={{ color: theme.accent }}>
              {first ? fmtShort(first.total) : '₹0'}
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          {[1, 2].map((i) => {
            const u = top3[i];
            const ring = rankColor(i);
            return (
              <div
                key={i}
                className="flex-1 px-4 flex items-center gap-3"
                style={{ borderRadius: cardRadius, background: theme.surface, border: `1.5px solid ${theme.surfaceBorder}` }}
              >
                <span className="font-display font-black text-[20px]" style={{ color: ring }}>#{i + 1}</span>
                <Avatar name={u?.name || '?'} photo={u?.photo} size={36} ringColor={ring} />
                <span className="flex-1 text-[20px] font-extrabold truncate" style={{ color: theme.qText }}>
                  {u ? u.name : '—'}
                </span>
                <span className="font-display tabular-nums text-[20px] font-black" style={{ color: theme.accent }}>
                  {u ? fmtShort(u.total) : '₹0'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 12. Score Tiles (bold centered numeric cards)
  if (template === 'score-badges') {
    return wrap(
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => {
          const u = top3[i];
          const ring = rankColor(i);
          return (
            <div
              key={i}
              className="py-2.5 px-3 text-center flex flex-col items-center"
              style={{
                borderRadius: cardRadius,
                background: i === 0 ? theme.headerPrizeBg : theme.surface,
                border: `1.5px solid ${i === 0 ? theme.accent : theme.surfaceBorder}`,
              }}
            >
              <div
                className="font-display tabular-nums text-[28px] font-black leading-none"
                style={{ color: i === 0 ? theme.headerPrizeText : theme.accent }}
              >
                {u ? fmtShort(u.total) : '₹0'}
              </div>
              <div
                className="mt-1 text-[19px] font-extrabold truncate max-w-full"
                style={{ color: i === 0 ? theme.headerPrizeText : theme.qText }}
              >
                #{i + 1} {u ? u.name : '—'}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Default: Classic Cards Row or Elevated #1 Podium
  const isPodium = template === 'podium';
  return wrap(
    <div className={`grid grid-cols-3 gap-[12px] h-[106px] ${isPodium ? 'items-end' : ''}`}>
      {[0, 1, 2].map((i) => {
        const u = top3[i];
        const ring = rankColor(i);
        const orderClass = isPodium
          ? i === 0
            ? 'order-2 h-[106px]'
            : i === 1
            ? 'order-1 h-[90px]'
            : 'order-3 h-[82px]'
          : 'h-full';

        return (
          <div
            key={i}
            className={`px-3.5 py-2 flex items-center gap-3 overflow-hidden transition-transform duration-300 ${orderClass} ${
              !u ? 'opacity-50' : ''
            }`}
            style={{
              borderRadius: cardRadius,
              background: i === 0 ? theme.accentSoft : theme.surface,
              border: `1.5px solid ${i === 0 ? ring : theme.surfaceBorder}`,
              backdropFilter: isGlass ? 'blur(12px)' : undefined,
            }}
          >
            <div className="relative shrink-0">
              <Avatar name={u?.name || '?'} photo={u?.photo} size={av} ringColor={ring} />
              <div
                className="absolute -bottom-1 -right-1 w-[24px] h-[24px] rounded-full font-display font-black text-[15px] flex items-center justify-center text-[#1a0a00]"
                style={{ backgroundColor: ring }}
              >
                {i + 1}
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[21px] font-extrabold truncate leading-snug" style={{ color: theme.qText }}>
                {u ? u.name : '—'}
              </div>
              <div className="font-display tabular-nums text-[23px] font-black leading-tight" style={{ color: theme.accent }}>
                {u ? fmtShort(u.total) : '₹0'}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
