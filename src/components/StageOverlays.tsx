import React, { useEffect, useRef } from 'react';
import { Trophy, Zap, Crown } from 'lucide-react';
import type { BoardEntry, GamePhase, ViewerAnswer } from '../types';
import type { QuizTheme, TemplateId } from '../lib/themes';
import { Avatar } from './Avatar';
import { fmtINR, fmtShort, TIER_NAMES } from '../lib/quizUtils';

interface StageOverlaysProps {
  phase: GamePhase;
  visible: boolean;
  theme: QuizTheme;
  templateId: TemplateId;
  radius: number;
  level: number;
  totalQ: number;
  prize: number;
  prevPrize: number;
  introDisplayPrize: number;
  introLanded: boolean;
  correctLetter: string;
  correctText: string;
  answeredCount: number;
  playerCount: number;
  winners: ViewerAnswer[];
  leaderboard: BoardEntry[];
  earnAnimated: boolean;
  paused: boolean;
  speed: number;
  scrollSpeed: number; // px/s
  onScrollComplete?: (phase: 'winners' | 'earn', didScroll: boolean) => void;
}

export const StageOverlays: React.FC<StageOverlaysProps> = ({
  phase,
  visible,
  theme,
  templateId,
  radius,
  level,
  totalQ,
  prize,
  prevPrize,
  introDisplayPrize,
  introLanded,
  correctLetter,
  correctText,
  answeredCount,
  playerCount,
  winners,
  leaderboard,
  earnAnimated,
  paused,
  speed,
  scrollSpeed,
  onScrollComplete,
}) => {
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollInnerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<Animation | null>(null);
  const baseScrollSpeedRef = useRef<number>(scrollSpeed);
  const onScrollCompleteRef = useRef(onScrollComplete);
  useEffect(() => {
    onScrollCompleteRef.current = onScrollComplete;
  }, [onScrollComplete]);

  // Adjust scroll speed live without jumping back to top
  useEffect(() => {
    if (!animRef.current) return;
    const base = Math.max(40, baseScrollSpeedRef.current);
    animRef.current.playbackRate = Math.max(0.25, scrollSpeed / base);
  }, [scrollSpeed]);

  useEffect(() => {
    if (animRef.current) {
      animRef.current.cancel();
      animRef.current = null;
    }
    if (!visible || (phase !== 'winners' && phase !== 'earn')) return;
    const currentPhase = phase;
    let cancelled = false;
    let raf2 = 0;

    // Wait two frames so grid layout and images/fonts settle with final scrollHeight
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (cancelled) return;
        const wrap = scrollWrapRef.current;
        const inner = scrollInnerRef.current;
        if (!wrap || !inner) {
          onScrollCompleteRef.current?.(currentPhase, false);
          return;
        }
        const dist = inner.scrollHeight - wrap.clientHeight;
        if (dist <= 8) {
          onScrollCompleteRef.current?.(currentPhase, false);
          return;
        }
        const pxs = Math.max(40, scrollSpeed);
        baseScrollSpeedRef.current = pxs;
        const dur = Math.max(500, (dist / pxs) * 1000) / speed;
        const delay = 500 / speed;
        const anim = inner.animate(
          [{ transform: 'translateY(0)' }, { transform: `translateY(${-dist}px)` }],
          { duration: dur, delay, easing: 'linear', fill: 'forwards' }
        );
        anim.onfinish = () => {
          if (!cancelled) {
            onScrollCompleteRef.current?.(currentPhase, true);
          }
        };
        animRef.current = anim;
        if (paused) anim.pause();
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      if (animRef.current) {
        animRef.current.cancel();
        animRef.current = null;
      }
    };
    // Only restart scroll animation when phase/visibility/winners list changes; speed updates playbackRate live above
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, visible, winners.length, speed]);

  useEffect(() => {
    if (!animRef.current) return;
    if (paused) animRef.current.pause();
    else animRef.current.play();
  }, [paused]);

  if (!visible) return null;

  const tier = Math.min(4, Math.floor(level / 10));
  const isMilestone = (level + 1) % 10 === 0;
  const isLast = level === totalQ - 1;
  const isNewTier = level > 0 && level % 10 === 0;

  const isRibbon = templateId === 'broadcast-ribbon';
  const isDiamond = templateId === 'diamond-cut';
  const isGlass = templateId === 'glass-studio';
  const isFrame = templateId === 'championship-frame';
  const isStadium = templateId === 'stadium-arch';

  const panelRadius = isRibbon || isDiamond ? 10 : isStadium ? 42 : Math.max(8, radius + 4);
  const cardRadius = isRibbon || isDiamond ? 8 : Math.min(26, Math.max(6, radius - 4));
  const diamondClip = isDiamond
    ? 'polygon(28px 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%, 0 28px)'
    : undefined;

  const panelBg = isGlass
    ? theme.isLight
      ? 'rgba(255, 255, 255, 0.86)'
      : 'rgba(15, 23, 42, 0.72)'
    : theme.qInner;
  const titleColor = theme.accent;
  const primaryText = theme.qText;
  const mutedText = theme.mutedText;
  const rowBg = theme.isLight ? 'rgba(15,23,42,0.05)' : 'rgba(255,255,255,0.07)';
  const rowBorder = theme.surfaceBorder;

  const winnersCols = winners.length <= 12 ? 3 : winners.length <= 36 ? 4 : 5;
  const winnersAvSize = winnersCols === 3 ? 106 : winnersCols === 4 ? 82 : 66;
  const gridColsClass =
    winnersCols === 3 ? 'grid-cols-3' : winnersCols === 4 ? 'grid-cols-4' : 'grid-cols-5';

  return (
    <div
      className="absolute left-[28px] right-[28px] top-[206px] h-[1276px] overflow-hidden transition-all duration-300"
      style={{
        borderRadius: diamondClip ? 0 : panelRadius,
        clipPath: diamondClip,
        padding: isFrame ? 8 : 4,
        background: theme.qOuter,
        boxShadow: theme.isLight
          ? '0 24px 64px rgba(15,23,42,0.18)'
          : '0 24px 80px rgba(0,0,0,0.68)',
      }}
    >
      <div
        className="w-full h-full p-7 flex flex-col overflow-hidden"
        style={{
          borderRadius: diamondClip ? 0 : Math.max(4, panelRadius - 4),
          clipPath: diamondClip,
          background: panelBg,
          backdropFilter: isGlass ? 'blur(18px)' : undefined,
          border: isFrame ? `2px solid ${theme.accent}` : undefined,
        }}
      >
        {/* 1. PRIZE CLIMB INTRO */}
        {phase === 'intro' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center relative">
            <div
              className="text-[28px] font-extrabold tracking-[0.14em] uppercase"
              style={{ color: titleColor }}
            >
              {TIER_NAMES[tier]} · Q{level + 1} / {totalQ}
            </div>
            <div
              className="mt-4 text-[26px] font-bold tracking-[0.1em] uppercase"
              style={{ color: mutedText }}
            >
              ఈ ప్రశ్న ప్రైజ్ మనీ
            </div>

            <div className="relative my-10 w-full h-[290px] flex items-center justify-center">
              <div
                className={`font-display tabular-nums font-black leading-none transition-transform duration-300 ${
                  introLanded ? 'scale-105' : 'scale-100'
                }`}
                style={{
                  color: titleColor,
                  fontSize:
                    introDisplayPrize >= 10000000
                      ? 106
                      : introDisplayPrize >= 100000
                      ? 124
                      : 150,
                  textShadow: theme.isLight ? 'none' : '0 8px 26px rgba(0,0,0,0.45)',
                }}
              >
                {fmtINR(introDisplayPrize)}
              </div>
            </div>

            <div
              className={`px-9 py-3 rounded-full text-[34px] font-black tabular-nums text-white bg-emerald-600 transition-all duration-300 ${
                introLanded ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
              }`}
            >
              ▲ +{fmtINR(prize - prevPrize)}
            </div>

            {isMilestone && (
              <div className="mt-7 px-8 py-2.5 rounded-full bg-rose-600 text-white font-black text-[30px]">
                {isLast ? '10 కోట్ల గ్రాండ్ ప్రశ్న!' : 'MILESTONE QUESTION'}
              </div>
            )}

            <div className="mt-8 text-[32px] font-bold" style={{ color: primaryText }}>
              {isLast
                ? 'ఇదే చివరి ప్రశ్న — ready!'
                : isNewTier
                ? `కొత్త లెవల్: ${TIER_NAMES[tier]}!`
                : 'తర్వాతి ప్రశ్న వస్తోంది…'}
            </div>
          </div>
        )}

        {/* 2. CORRECT WINNERS */}
        {phase === 'winners' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="text-center">
              <div className="text-[50px] font-black leading-tight" style={{ color: titleColor }}>
                {winners.length
                  ? 'సరిగ్గా చెప్పినవారు!'
                  : answeredCount
                  ? 'ఈసారి ఎవరూ సరిగ్గా చెప్పలేదు'
                  : 'ఎవరూ answer చేయలేదు'}
              </div>
              {winners.length > 0 && (
                <div className="mt-1 text-[30px] font-bold" style={{ color: primaryText }}>
                  <span
                    className={`font-black tabular-nums ${
                      theme.isLight ? 'text-emerald-600' : 'text-emerald-400'
                    }`}
                  >
                    {winners.length}
                  </span>{' '}
                  మంది correct answer చెప్పారు
                </div>
              )}
            </div>

            {/* Correct Answer Banner */}
            <div
              className="mt-5 mb-6 px-7 py-4 flex items-center justify-center gap-5"
              style={{
                borderRadius: cardRadius,
                background: theme.correctInner,
                border: '2px solid rgba(255,255,255,0.45)',
              }}
            >
              <div className="w-[62px] h-[62px] rounded-full bg-white text-emerald-800 font-display font-black text-[36px] flex items-center justify-center shrink-0">
                {correctLetter}
              </div>
              <div className="text-[36px] font-black text-white truncate">{correctText}</div>
            </div>

            {!winners.length ? (
              <div
                className="flex-1 flex items-center justify-center text-center text-[38px] font-bold px-8"
                style={{ color: primaryText }}
              >
                {answeredCount
                  ? 'తర్వాతి ప్రశ్న try చేయండి — All the best!'
                  : 'Chat లో A / B / C / D type చేయండి!'}
              </div>
            ) : (
              <div ref={scrollWrapRef} className="flex-1 overflow-hidden min-h-0 relative">
                <div ref={scrollInnerRef} className={`grid ${gridColsClass} gap-4 p-1`}>
                  {winners.map((w, i) => (
                    <div
                      key={w.uid}
                      className="relative p-4 flex flex-col items-center text-center animate-winner-pop"
                      style={{
                        borderRadius: cardRadius,
                        background: i === 0 ? theme.accentSoft : rowBg,
                        border: `2px solid ${i === 0 ? theme.accent : rowBorder}`,
                        animationDelay: `${Math.min(i, 12) * 50}ms`,
                      }}
                    >
                      {i === 0 && (
                        <div
                          className="mb-2 flex items-center gap-1.5 text-[18px] font-black"
                          style={{ color: titleColor }}
                        >
                          <Zap className="w-4 h-4" style={{ fill: titleColor }} /> FASTEST
                        </div>
                      )}
                      <Avatar
                        name={w.name}
                        photo={w.photo}
                        size={winnersAvSize}
                        ringColor={i === 0 ? theme.accent : '#10b981'}
                      />
                      <div
                        className="mt-2.5 w-full text-[24px] font-extrabold truncate"
                        style={{ color: primaryText }}
                      >
                        {w.name}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. EARNINGS / PRIZE MONEY WINNERS */}
        {phase === 'earn' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="text-center">
              <div className="text-[48px] font-black leading-tight" style={{ color: titleColor }}>
                ప్రైజ్ మనీ గెలుచుకున్నారు!
              </div>
              <div
                className="mt-3 inline-flex items-center px-9 py-2 rounded-full font-display font-black text-[44px] tabular-nums"
                style={{ background: theme.headerPrizeBg, color: theme.headerPrizeText }}
              >
                +{fmtINR(prize)}
              </div>
              <div className="mt-2 text-[28px] font-bold" style={{ color: mutedText }}>
                {winners.length} మందికి ఒక్కొక్కరికి
              </div>
            </div>

            {winners.length <= 8 ? (
              <div className="mt-7 flex-1 flex flex-col gap-3.5 justify-center">
                {winners.map((w, i) => {
                  const prev = w.prev || 0;
                  const next = prev + prize;
                  return (
                    <div
                      key={w.uid}
                      className="px-6 py-4 flex items-center gap-5 animate-winner-pop"
                      style={{
                        borderRadius: cardRadius,
                        background: rowBg,
                        border: `1.5px solid ${rowBorder}`,
                        animationDelay: `${i * 75}ms`,
                      }}
                    >
                      <Avatar name={w.name} photo={w.photo} size={82} ringColor={theme.accent} />
                      <div
                        className="flex-1 min-w-0 text-[32px] font-extrabold truncate"
                        style={{ color: primaryText }}
                      >
                        {w.name}
                      </div>
                      <div className="font-display tabular-nums text-[28px] font-black text-emerald-500">
                        +{fmtShort(prize)}
                      </div>
                      <div className="text-right min-w-[180px]">
                        <div className="text-[16px] font-bold tracking-wider" style={{ color: mutedText }}>
                          TOTAL
                        </div>
                        <div
                          className="font-display tabular-nums text-[32px] font-black"
                          style={{ color: titleColor }}
                        >
                          {fmtShort(earnAnimated ? next : prev)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div ref={scrollWrapRef} className="mt-6 flex-1 overflow-hidden min-h-0">
                <div ref={scrollInnerRef} className={`grid ${gridColsClass} gap-3.5 p-1`}>
                  {winners.map((w, i) => (
                    <div
                      key={w.uid}
                      className="p-3.5 flex flex-col items-center text-center animate-winner-pop"
                      style={{
                        borderRadius: cardRadius,
                        background: rowBg,
                        border: `1.5px solid ${rowBorder}`,
                        animationDelay: `${Math.min(i, 12) * 45}ms`,
                      }}
                    >
                      <Avatar name={w.name} photo={w.photo} size={winnersAvSize} ringColor={theme.accent} />
                      <div
                        className="mt-2 w-full text-[22px] font-extrabold truncate"
                        style={{ color: primaryText }}
                      >
                        {w.name}
                      </div>
                      <div className="font-display tabular-nums text-[20px] font-black text-emerald-500">
                        +{fmtShort(prize)}
                      </div>
                      <div
                        className="font-display tabular-nums text-[20px] font-bold"
                        style={{ color: titleColor }}
                      >
                        {fmtShort((w.prev || 0) + prize)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. TOP 10 LEADERBOARD */}
        {phase === 'leaderboard' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="text-center mb-5">
              <div
                className="flex items-center justify-center gap-3 text-[50px] font-black leading-tight"
                style={{ color: titleColor }}
              >
                <Trophy className="w-11 h-11" /> TOP 10 EARNERS
              </div>
              <div className="text-[28px] font-bold" style={{ color: mutedText }}>
                ప్రశ్న {level + 1}/{totalQ} తర్వాత leaderboard
              </div>
            </div>
            <div className="flex-1 flex flex-col gap-2.5 justify-center">
              {leaderboard.slice(0, 10).map((u, i) => (
                <LeaderboardRow
                  key={u.uid}
                  entry={u}
                  rank={i + 1}
                  delayMs={i * 70}
                  theme={theme}
                  cardRadius={cardRadius}
                />
              ))}
            </div>
          </div>
        )}

        {/* 5. GRAND FINALE */}
        {phase === 'finale' && (
          <div className="flex-1 flex flex-col min-h-0 items-center text-center">
            <div className="text-[54px] font-black leading-tight" style={{ color: titleColor }}>
              ధన్యవాదాలు!
            </div>
            <div className="text-[29px] font-extrabold tracking-wide" style={{ color: primaryText }}>
              FINAL · TOP 10 EARNERS
            </div>
            <div className="mt-2 text-[24px] font-bold tabular-nums" style={{ color: mutedText }}>
              {playerCount} మంది ఆడారు · {Math.min(totalQ, level + 1)} ప్రశ్నలు
            </div>

            {!leaderboard.length ? (
              <div
                className="flex-1 flex items-center justify-center text-[38px] font-bold leading-relaxed"
                style={{ color: primaryText }}
              >
                ఈ live లో పాల్గొన్న మీ అందరికీ <span style={{ color: titleColor, marginLeft: 10 }}>ధన్యవాదాలు!</span>
              </div>
            ) : (
              <>
                <div className="mt-6 mb-5 flex items-end justify-center gap-5 w-full">
                  {[1, 0, 2]
                    .filter((idx) => leaderboard[idx])
                    .map((idx) => {
                      const u = leaderboard[idx];
                      const isFirst = idx === 0;
                      const rankLabel = idx === 0 ? '1ST' : idx === 1 ? '2ND' : '3RD';
                      const ring =
                        idx === 0
                          ? theme.accent
                          : idx === 1
                          ? theme.isLight
                            ? '#64748b'
                            : '#e2e8f0'
                          : '#f59e0b';
                      return (
                        <div
                          key={u.uid}
                          className={`flex-1 max-w-[270px] px-4 py-5 flex flex-col items-center animate-winner-pop ${
                            isFirst ? 'pb-8' : ''
                          }`}
                          style={{
                            borderRadius: cardRadius,
                            background: isFirst ? theme.accentSoft : rowBg,
                            border: `2px solid ${isFirst ? theme.accent : rowBorder}`,
                          }}
                        >
                          {isFirst && (
                            <Crown
                              className="w-10 h-10 mb-1 animate-subtle-float"
                              style={{ color: theme.accent, fill: theme.accent }}
                            />
                          )}
                          <div
                            className="font-display text-[22px] font-black tracking-wider mb-2"
                            style={{ color: ring }}
                          >
                            {rankLabel}
                          </div>
                          <Avatar name={u.name} photo={u.photo} size={isFirst ? 128 : 100} ringColor={ring} />
                          <div
                            className="mt-3 w-full text-[25px] font-extrabold truncate"
                            style={{ color: primaryText }}
                          >
                            {u.name}
                          </div>
                          <div
                            className="font-display tabular-nums text-[28px] font-black mt-0.5"
                            style={{ color: titleColor }}
                          >
                            {fmtShort(u.total)}
                          </div>
                        </div>
                      );
                    })}
                </div>

                <div className="w-full flex-1 flex flex-col gap-2 overflow-hidden">
                  {leaderboard.slice(3, 10).map((u, i) => (
                    <LeaderboardRow
                      key={u.uid}
                      entry={u}
                      rank={i + 4}
                      delayMs={i * 60}
                      theme={theme}
                      cardRadius={cardRadius}
                      compact
                    />
                  ))}
                </div>
              </>
            )}

            <div
              className="mt-4 pt-3 w-full text-[26px] font-bold border-t"
              style={{ borderColor: rowBorder, color: primaryText }}
            >
              మీ అందరికీ థాంక్యూ · <span style={{ color: titleColor }}>Like · Share · Subscribe</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const LeaderboardRow: React.FC<{
  entry: BoardEntry;
  rank: number;
  delayMs: number;
  theme: QuizTheme;
  cardRadius: number;
  compact?: boolean;
}> = ({ entry, rank, delayMs, theme, cardRadius, compact }) => {
  const ring =
    rank === 1
      ? theme.accent
      : rank === 2
      ? theme.isLight
        ? '#64748b'
        : '#cbd5e1'
      : rank === 3
      ? '#f59e0b'
      : theme.surfaceBorder;
  const bg =
    rank === 1
      ? theme.accentSoft
      : theme.isLight
      ? 'rgba(15,23,42,0.05)'
      : 'rgba(255,255,255,0.06)';

  return (
    <div
      className={`flex items-center gap-4 animate-winner-pop ${
        compact ? 'px-5 py-2' : 'px-6 py-3'
      }`}
      style={{
        borderRadius: Math.min(20, cardRadius),
        background: bg,
        border: `1.5px solid ${rank <= 3 ? ring : theme.surfaceBorder}`,
        animationDelay: `${delayMs}ms`,
      }}
    >
      <div
        className={`font-display tabular-nums font-black text-center shrink-0 ${
          compact ? 'w-10 text-[26px]' : 'w-12 text-[32px]'
        }`}
        style={{ color: rank <= 3 ? ring : theme.mutedText }}
      >
        {rank}
      </div>
      <Avatar name={entry.name} photo={entry.photo} size={compact ? 48 : 64} ringColor={ring} />
      <div
        className={`flex-1 min-w-0 font-extrabold truncate ${
          compact ? 'text-[24px]' : 'text-[30px]'
        }`}
        style={{ color: theme.qText }}
      >
        {entry.name}
      </div>
      <div
        className={`font-display tabular-nums font-black shrink-0 ${
          compact ? 'text-[25px]' : 'text-[31px]'
        }`}
        style={{ color: theme.accent }}
      >
        {fmtINR(entry.total)}
      </div>
    </div>
  );
};
