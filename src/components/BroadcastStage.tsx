import React, { useLayoutEffect, useRef } from 'react';
import { Users, Pause, CheckCircle2, Lock } from 'lucide-react';
import type { StageState } from '../types';
import type { QuizTheme } from '../lib/themes';
import type { StudioSettings } from '../lib/studioConfig';
import { Avatar } from './Avatar';
import { Top3Section } from './Top3Section';
import { StageOverlays } from './StageOverlays';
import { YouTubeOverlayMock } from './YouTubeOverlayMock';
import { fmtShort } from '../lib/quizUtils';

const STAGE_W = 1080;
const STAGE_H = 1920;
const LETTERS = ['A', 'B', 'C', 'D'] as const;
const STUDIO_BACKDROP = '/src/assets/images/kbc_studio_backdrop_1798022986252.jpg';

interface BroadcastStageProps {
  state: StageState;
  theme: QuizTheme;
  settings: StudioSettings;
  showSafeGuide: boolean;
  showYtMock: boolean;
  fxCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  speed: number;
  containerScale: number;
  onOverlayScrollComplete?: (phase: 'winners' | 'earn', didScroll: boolean) => void;
}

const FitText: React.FC<{
  text: string;
  targetSize: number;
  minSize: number;
  align?: 'center' | 'left';
  lineHeight?: number;
  color: string;
  shadow?: string;
}> = ({ text, targetSize, minSize, align = 'center', lineHeight = 1.24, color, shadow }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const inner = innerRef.current;
    if (!wrap || !inner) return;
    const maxH = wrap.clientHeight;
    const maxW = wrap.clientWidth;
    if (maxH <= 0 || maxW <= 0) return;

    let size = targetSize;
    inner.style.fontSize = `${size}px`;
    let guard = 0;
    while (
      (inner.scrollHeight > maxH + 2 || inner.scrollWidth > maxW + 2) &&
      size > minSize &&
      guard++ < 44
    ) {
      size -= 2;
      inner.style.fontSize = `${size}px`;
    }
  }, [text, targetSize, minSize]);

  return (
    <div
      ref={wrapRef}
      className={`w-full h-full flex items-center ${
        align === 'center' ? 'justify-center text-center' : 'justify-start text-left'
      }`}
    >
      <div
        ref={innerRef}
        className="max-w-full font-black break-words"
        style={{
          fontSize: `${targetSize}px`,
          lineHeight,
          color,
          textShadow: shadow,
          textWrap: 'balance' as any,
        }}
      >
        {text}
      </div>
    </div>
  );
};

export const BroadcastStage: React.FC<BroadcastStageProps> = ({
  state,
  theme,
  settings,
  showSafeGuide,
  showYtMock,
  fxCanvasRef,
  speed,
  containerScale,
  onOverlayScrollComplete,
}) => {
  const { templateId } = settings;
  const totalVotes = state.optionCounts.reduce((a, b) => a + b, 0);
  const isQuestionVisible = state.phase !== 'idle' && state.phase !== 'intro';
  const isLocked = state.phase === 'lock';
  const isRevealed =
    state.phase === 'reveal' ||
    state.phase === 'winners' ||
    state.phase === 'earn' ||
    state.phase === 'leaderboard';

  const top3 = state.leaderboard.slice(0, 3);
  const correctIdx = state.question ? state.question.correct : 0;
  const correctLetter = LETTERS[correctIdx] || 'A';
  const correctText = state.question ? state.question.opts[correctIdx]?.t || '' : '';

  const ringRadius = 33;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.max(0, Math.min(1, state.timerFrac)));
  const isWarn = state.phase === 'question' && state.timerSec <= 10 && state.timerSec > 5;
  const isDanger = state.phase === 'question' && state.timerSec <= 5 && state.timerSec > 0;

  // All 16 layout template style switches
  const isFocus = templateId === 'minimal-focus';
  const isGrid2x2 = templateId === 'grid-2x2';
  const isHex = templateId === 'classic-kbc';
  const isRibbon = templateId === 'broadcast-ribbon';
  const isGlass = templateId === 'glass-studio';
  const isFrame = templateId === 'championship-frame';
  const isTopTimer = templateId === 'top-timer';
  const isWhiteQCard = templateId === 'contrast-card';
  const isSplitHeader = templateId === 'split-header';
  const isDiamond = templateId === 'diamond-cut';
  const isMinimalPro = templateId === 'minimal-pro';
  const isBoldBlocks = templateId === 'bold-blocks';
  const isSideBadge = templateId === 'side-badge';
  const isStadiumArch = templateId === 'stadium-arch';

  const effectiveTop3Template =
    templateId === 'podium-first' && settings.top3Template === 'cards'
      ? 'podium'
      : settings.top3Template;

  const qRadius = isStadiumArch
    ? 44
    : isRibbon || isDiamond
    ? 8
    : settings.radius;
  const optRadius = isStadiumArch
    ? 999
    : isRibbon || isDiamond
    ? 8
    : Math.max(4, settings.radius - 4);

  const diamondClip = isDiamond
    ? 'polygon(26px 0, 100% 0, 100% calc(100% - 26px), calc(100% - 26px) 100%, 0 100%, 0 26px)'
    : undefined;

  const qCardInnerBg = isWhiteQCard
    ? 'linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%)'
    : isGlass
    ? 'rgba(255, 255, 255, 0.08)'
    : theme.qInner;
  const qCardTextColor = isWhiteQCard ? '#0f172a' : theme.qText;
  const qTextShadow = isWhiteQCard || theme.isLight ? 'none' : '0 4px 10px rgba(0,0,0,0.42)';
  const oTextShadow = theme.isLight ? 'none' : '0 3px 8px rgba(0,0,0,0.4)';

  const barScaleX =
    state.phase === 'question' ? Math.max(0, Math.min(1, state.timerFrac)) : isRevealed ? 1 : 0;

  const showAnyHeader = settings.showHeader && (settings.customShowName.trim() || settings.showHeaderMeta || settings.showPrizeBadge);
  const mainTop = showAnyHeader ? 204 : 128;
  const mainHeight = showAnyHeader ? 1278 : 1354;

  const timerCtaBlock = settings.showTimerBar ? (
    <section
      className="h-[86px] shrink-0 flex items-center justify-between gap-4 px-5 transition-colors duration-300"
      style={{
        borderRadius: isStadiumArch ? 999 : isRibbon ? 8 : Math.min(26, settings.radius),
        background: isDanger
          ? 'rgba(136, 19, 55, 0.94)'
          : isRevealed
          ? 'rgba(6, 78, 59, 0.94)'
          : theme.surface,
        border: isMinimalPro
          ? 'none'
          : `2px solid ${isDanger ? '#fb7185' : isRevealed ? '#34d399' : theme.surfaceBorder}`,
        backdropFilter: isGlass ? 'blur(14px)' : undefined,
      }}
    >
      <div className="relative w-[66px] h-[66px] shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
          <circle
            cx="40"
            cy="40"
            r={ringRadius}
            fill={theme.isLight ? 'rgba(15,23,42,0.08)' : 'rgba(0,0,0,0.35)'}
            stroke={theme.barTrack}
            strokeWidth="7"
          />
          <circle
            cx="40"
            cy="40"
            r={ringRadius}
            fill="none"
            stroke={isDanger ? '#fb7185' : isWarn ? '#f59e0b' : theme.accent}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={ringCircumference}
            strokeDashoffset={
              state.phase === 'question' ? ringOffset : isRevealed ? ringCircumference : 0
            }
          />
        </svg>
        <div
          className="absolute inset-0 flex items-center justify-center font-display tabular-nums text-[30px] font-black"
          style={{ color: isDanger || isRevealed ? '#ffffff' : theme.qText }}
        >
          {state.phase === 'lock' ? (
            <Lock className="w-6 h-6" style={{ color: theme.accent }} />
          ) : isRevealed ? (
            <CheckCircle2 className="w-7 h-7 text-emerald-300" />
          ) : (
            state.timerSec
          )}
        </div>
      </div>

      <div className="flex-1 min-w-0 flex items-center justify-center gap-2.5">
        {isRevealed ? (
          <div className="text-[29px] font-black text-emerald-200 truncate">
            {correctLetter} · {correctText}
          </div>
        ) : (
          <>
            {settings.customChatPrompt.trim() && (
              <span
                className="text-[24px] font-black whitespace-nowrap truncate"
                style={{ color: isDanger ? '#ffe4e6' : theme.qText }}
              >
                {settings.customChatPrompt}
              </span>
            )}
            {settings.showKeycaps && (
              <div className="flex items-center gap-2 shrink-0">
                {LETTERS.map((ltr, idx) => (
                  <span
                    key={ltr}
                    className="w-[44px] h-[44px] rounded-lg font-display font-black text-[27px] flex items-center justify-center animate-keycap"
                    style={{
                      background: theme.badgeBg,
                      color: theme.badgeText,
                      animationDelay: `${idx * 220}ms`,
                    }}
                  >
                    {ltr}
                  </span>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {settings.showVoteCount && (
        <div
          className="text-right shrink-0 pl-4"
          style={{ borderLeft: `1px solid ${theme.surfaceBorder}` }}
        >
          <div
            className="font-display tabular-nums text-[33px] font-black leading-none"
            style={{ color: isDanger || isRevealed ? '#ffffff' : theme.qText }}
          >
            {state.answeredCount}
          </div>
          <div
            className="text-[14px] font-extrabold uppercase tracking-wider mt-0.5"
            style={{ color: isDanger ? '#fda4af' : isRevealed ? '#6ee7b7' : theme.accent }}
          >
            votes
          </div>
        </div>
      )}
    </section>
  ) : null;

  const top3Block =
    settings.showTop3 && !isFocus ? (
      <div className={settings.top3Placement === 'top' ? 'mb-[12px]' : 'mt-[14px]'}>
        <Top3Section
          top3={top3}
          template={effectiveTop3Template}
          theme={theme}
          title={settings.customTop3Title}
          radius={settings.radius}
          scale={settings.top3Scale}
          avatarSize={settings.top3AvatarSize}
          isGlass={isGlass}
        />
      </div>
    ) : null;

  return (
    <div
      className="relative shrink-0 overflow-hidden"
      style={{
        width: STAGE_W * containerScale,
        height: STAGE_H * containerScale,
        boxShadow: '0 26px 80px rgba(0,0,0,0.72), 0 0 0 1px rgba(255,255,255,0.12)',
        borderRadius: containerScale < 0.85 ? 20 : 0,
      }}
    >
      <div
        className="relative origin-top-left"
        style={{
          width: STAGE_W,
          height: STAGE_H,
          transform: `scale(${containerScale})`,
          background: theme.stageBg,
        }}
      >
        {/* ======================== 0. CALM GPU-SMOOTH BACKDROP ======================== */}
        <div className="absolute inset-0 overflow-hidden">
          {theme.backdropOpacity > 0 && (
            <img
              src={STUDIO_BACKDROP}
              alt="Quiz Studio"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
              className="w-full h-full object-cover"
              style={{ opacity: theme.backdropOpacity }}
            />
          )}

          {settings.showRays && (
            <div
              className="pointer-events-none absolute left-1/2 top-[34%] w-[2100px] h-[2100px] animate-stage-rays will-change-transform"
              style={{
                background: `repeating-conic-gradient(from 0deg, ${theme.rayColor} 0deg 10deg, transparent 10deg 32deg)`,
                maskImage: 'radial-gradient(circle, rgba(0,0,0,1) 6%, rgba(0,0,0,0) 62%)',
                WebkitMaskImage: 'radial-gradient(circle, rgba(0,0,0,1) 6%, rgba(0,0,0,0) 62%)',
              }}
            />
          )}

          {!theme.isLight && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(4,2,16,0.45) 0%, rgba(6,3,22,0.3) 30%, rgba(4,2,16,0.52) 72%, rgba(3,1,12,0.85) 100%)',
              }}
            />
          )}

          {state.fxFlash === 'green' && (
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-500"
              style={{
                background:
                  'radial-gradient(circle at 50% 45%, rgba(16,185,129,0.22) 0%, transparent 72%)',
              }}
            />
          )}
        </div>

        {/* ======================== 1. OPTIONAL HEADER (FULLY REMOVABLE!) ======================== */}
        {showAnyHeader && (
          <header className="absolute left-[28px] right-[28px] top-[120px] h-[72px] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              {settings.customShowName.trim() && (
                <div
                  className="w-[50px] h-[50px] rounded-2xl font-display font-black text-[29px] flex items-center justify-center shrink-0"
                  style={{ background: theme.badgeBg, color: theme.badgeText }}
                >
                  ₹
                </div>
              )}
              <div className="min-w-0">
                {settings.customShowName.trim() && (
                  <div
                    className="text-[30px] font-black truncate whitespace-nowrap leading-none"
                    style={{ color: theme.isLight ? '#0f172a' : '#ffffff' }}
                  >
                    {settings.customShowName}
                  </div>
                )}
                {settings.showHeaderMeta && (
                  <div
                    className="mt-1 flex items-center gap-2 text-[19px] font-bold tabular-nums"
                    style={{ color: theme.mutedText }}
                  >
                    <span>Q{state.level + 1}/{state.totalQ}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4" /> {state.playerCount}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {settings.showPrizeBadge && !isSplitHeader && (
              <div
                className="shrink-0 px-5 py-2 rounded-2xl font-display tabular-nums text-[33px] font-black leading-none whitespace-nowrap shadow-lg"
                style={{ background: theme.headerPrizeBg, color: theme.headerPrizeText }}
              >
                {fmtShort(state.prize)}
              </div>
            )}
          </header>
        )}

        {/* ======================== MAIN QUESTION-FIRST STACK ======================== */}
        <main
          className={`absolute left-[28px] right-[28px] flex flex-col transition-opacity duration-300 ${
            state.showPanel ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          style={{ top: mainTop, height: mainHeight }}
        >
          {/* Top 3 placement: TOP (above Question) */}
          {settings.top3Placement === 'top' && top3Block}

          {/* Template 11: Center Prize Pill directly above Question */}
          {isSplitHeader && settings.showPrizeBadge && (
            <div className="mb-3 flex justify-center shrink-0">
              <div
                className="px-10 py-2 rounded-full font-display tabular-nums text-[38px] font-black shadow-xl"
                style={{ background: theme.headerPrizeBg, color: theme.headerPrizeText }}
              >
                {fmtShort(state.prize)}
              </div>
            </div>
          )}

          {/* Template 9: Timer Top */}
          {isTopTimer && timerCtaBlock && <div className="mb-[14px]">{timerCtaBlock}</div>}

          {/* ======================== 2. HERO QUESTION CARD ======================== */}
          <section
            className="relative w-full shrink-0 overflow-hidden"
            style={{
              height: settings.qHeight,
              borderRadius: diamondClip ? 0 : qRadius,
              clipPath: diamondClip,
              padding: isMinimalPro ? 0 : isFrame ? 8 : isRibbon ? '4px 0' : 4,
              background: isMinimalPro
                ? 'transparent'
                : isDanger
                ? 'linear-gradient(135deg, #fecdd3, #f43f5e, #be123c)'
                : isRevealed
                ? 'linear-gradient(135deg, #a7f3d0, #10b981, #047857)'
                : theme.qOuter,
              boxShadow: isMinimalPro
                ? 'none'
                : theme.isLight
                ? '0 14px 36px rgba(15,23,42,0.12)'
                : '0 16px 44px rgba(0,0,0,0.46)',
            }}
          >
            <div
              className="relative w-full h-full flex flex-col overflow-hidden"
              style={{
                borderRadius: diamondClip
                  ? 0
                  : isRibbon
                  ? 4
                  : Math.max(4, qRadius - 4),
                clipPath: diamondClip,
                background: qCardInnerBg,
                backdropFilter: isGlass ? 'blur(16px)' : undefined,
                border: isFrame ? `2px solid ${theme.accent}` : undefined,
              }}
            >
              {/* GPU-smooth scaleX countdown bar */}
              {settings.showProgressBar && (
                <div className="w-full h-[10px] shrink-0 overflow-hidden" style={{ background: theme.barTrack }}>
                  <div
                    className="h-full w-full origin-left will-change-transform transition-transform duration-100 linear"
                    style={{
                      transform: `scaleX(${barScaleX})`,
                      background: isDanger
                        ? '#f43f5e'
                        : isWarn
                        ? '#f59e0b'
                        : isRevealed
                        ? '#10b981'
                        : theme.accent,
                    }}
                  />
                </div>
              )}

              <div
                className={`flex-1 px-9 py-6 transition-opacity duration-300 ${
                  isQuestionVisible && state.question ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <FitText
                  text={state.question?.q || ''}
                  targetSize={settings.qFontSize}
                  minSize={30}
                  align="center"
                  lineHeight={1.24}
                  color={qCardTextColor}
                  shadow={qTextShadow}
                />
              </div>
            </div>
          </section>

          {/* ======================== 3. OPTIONS A, B, C, D ======================== */}
          <section
            className={`w-full shrink-0 mt-[16px] ${
              isGrid2x2
                ? 'grid grid-cols-2 grid-rows-2 gap-[16px]'
                : 'flex flex-col gap-[13px]'
            }`}
            style={{ height: settings.optsHeight }}
          >
            {[0, 1, 2, 3].map((i) => {
              const opt = state.question?.opts[i];
              const isVisibleOpt = i < state.revealedOpts || isRevealed || isLocked;
              const isBlink = isLocked && state.lockBlinkIndex === i;
              const isCorrectOpt = isRevealed && i === correctIdx;
              const isWrongOpt = isRevealed && i !== correctIdx;
              const count = state.optionCounts[i] || 0;
              const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;

              const outerBg = isCorrectOpt
                ? theme.correctOuter
                : isBlink
                ? 'linear-gradient(90deg, #fff6b8, #f59e0b, #fff6b8)'
                : isMinimalPro
                ? 'transparent'
                : theme.optOuter;

              const innerBg = isCorrectOpt
                ? theme.correctInner
                : isBlink
                ? 'linear-gradient(180deg, #fde047, #f59e0b)'
                : isBoldBlocks
                ? theme.badgeBg
                : isGlass
                ? 'rgba(255, 255, 255, 0.09)'
                : theme.optInner;

              const optTextColor = isBlink
                ? '#1e1000'
                : isCorrectOpt
                ? '#ffffff'
                : isBoldBlocks
                ? theme.badgeText
                : theme.optText;

              return (
                <div
                  key={i}
                  className={`relative will-change-transform transition-all duration-300 ${
                    isHex
                      ? 'kbc-hex-outer flex-1 min-h-0 p-[4px]'
                      : isGrid2x2
                      ? 'h-full p-[3.5px]'
                      : isRibbon
                      ? 'flex-1 min-h-0 py-[3px]'
                      : isMinimalPro
                      ? 'flex-1 min-h-0 p-0'
                      : 'flex-1 min-h-0 p-[3.5px]'
                  } ${
                    isVisibleOpt ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-5'
                  } ${isWrongOpt ? 'opacity-30 grayscale-[0.7]' : ''}`}
                  style={{
                    background: outerBg,
                    borderRadius: isHex || isDiamond ? undefined : optRadius,
                    clipPath: isDiamond
                      ? 'polygon(18px 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%, 0 18px)'
                      : undefined,
                    transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
                    boxShadow: isCorrectOpt
                      ? '0 0 34px rgba(16,185,129,0.58)'
                      : theme.isLight
                      ? '0 8px 20px rgba(15,23,42,0.08)'
                      : '0 6px 18px rgba(0,0,0,0.38)',
                  }}
                >
                  <div
                    className={`relative w-full h-full flex items-center overflow-hidden ${
                      isHex
                        ? 'kbc-hex-inner px-8 gap-6'
                        : isGrid2x2
                        ? 'flex-col justify-center px-6 py-4 gap-3 text-center'
                        : isSideBadge
                        ? 'pr-6 pl-0 gap-5'
                        : 'px-7 gap-6'
                    }`}
                    style={{
                      background: innerBg,
                      borderRadius: isHex || isDiamond ? undefined : Math.max(4, optRadius - 4),
                      clipPath: isDiamond
                        ? 'polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px)'
                        : undefined,
                      backdropFilter: isGlass ? 'blur(14px)' : undefined,
                    }}
                  >
                    {/* Reveal-only percentage bar (GPU scaleX, ZERO leak during question!) */}
                    {isRevealed && (
                      <div
                        className="absolute inset-y-0 left-0 w-full bg-white/25 origin-left transition-transform duration-700"
                        style={{
                          transform: `scaleX(${pct / 100})`,
                          transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
                        }}
                      />
                    )}

                    {/* Letter Emblem */}
                    {isSideBadge ? (
                      <div
                        className="relative z-10 w-[108px] h-full flex items-center justify-center font-display font-black text-[52px] shrink-0"
                        style={{
                          background: isCorrectOpt ? '#ffffff' : theme.badgeBg,
                          color: isCorrectOpt ? '#047857' : theme.badgeText,
                        }}
                      >
                        {LETTERS[i]}
                      </div>
                    ) : (
                      <div
                        className={`relative z-10 rounded-full flex items-center justify-center font-display font-black shrink-0 ${
                          isGrid2x2
                            ? 'w-[70px] h-[70px] text-[42px]'
                            : 'w-[76px] h-[76px] text-[46px]'
                        }`}
                        style={{
                          background: isCorrectOpt
                            ? '#ffffff'
                            : isBoldBlocks
                            ? 'rgba(0,0,0,0.22)'
                            : theme.badgeBg,
                          color: isCorrectOpt
                            ? '#047857'
                            : isBoldBlocks
                            ? theme.badgeText
                            : theme.badgeText,
                        }}
                      >
                        {LETTERS[i]}
                      </div>
                    )}

                    <div
                      className={`relative z-10 min-w-0 ${
                        isGrid2x2 ? 'w-full flex-1' : 'flex-1 h-full py-2'
                      }`}
                    >
                      <FitText
                        text={opt?.t || ''}
                        targetSize={
                          isGrid2x2 ? Math.max(34, settings.oFontSize - 6) : settings.oFontSize
                        }
                        minSize={24}
                        align={isGrid2x2 ? 'center' : 'left'}
                        lineHeight={1.18}
                        color={optTextColor}
                        shadow={
                          isBoldBlocks
                            ? 'none'
                            : isCorrectOpt
                            ? '0 2px 6px rgba(0,0,0,0.35)'
                            : oTextShadow
                        }
                      />
                    </div>

                    {isRevealed && (
                      <div
                        className="relative z-10 font-display tabular-nums font-black text-[38px] shrink-0"
                        style={{ color: isCorrectOpt ? '#ffffff' : theme.accent }}
                      >
                        {pct}%
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Top 3 placement: ABOVE TIMER */}
          {settings.top3Placement === 'above-timer' && top3Block}

          {/* Timer + Chat CTA strip */}
          {!isTopTimer && timerCtaBlock && <div className="mt-[16px]">{timerCtaBlock}</div>}

          {/* Top 3 placement: BOTTOM (default, below Options & Timer) */}
          {settings.top3Placement === 'bottom' && top3Block}

          {/* ======================== 5. RECENT ANSWERERS (REMOVABLE!) ======================== */}
          {settings.showRecent && (
            <section className="mt-[12px] h-[52px] shrink-0 flex items-center gap-2.5 overflow-hidden px-1">
              {state.ticker.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 pr-3 pl-1 py-0.5 rounded-full shrink-0 animate-ticker-in"
                  style={{
                    background: theme.surface,
                    border: `1px solid ${theme.surfaceBorder}`,
                  }}
                >
                  <Avatar name={item.name} photo={item.photo} size={34} ringColor={theme.accent} />
                  <span
                    className="text-[18px] font-bold max-w-[110px] truncate"
                    style={{ color: theme.qText }}
                  >
                    {item.name}
                  </span>
                </div>
              ))}
            </section>
          )}

          {/* ======================== 6. OPTIONAL FOOTER (REMOVABLE & EDITABLE!) ======================== */}
          {settings.showFooter &&
            (settings.customFooterLeft.trim() || settings.customFooterRight.trim()) && (
              <footer
                className="mt-auto h-[26px] flex items-center justify-between px-1 text-[17px] font-semibold"
                style={{ color: theme.mutedText }}
              >
                <span>{settings.customFooterLeft}</span>
                <span style={{ color: theme.accent }}>{settings.customFooterRight}</span>
              </footer>
            )}
        </main>

        {/* ======================== FULL-STAGE BROADCAST PANELS ======================== */}
        <StageOverlays
          phase={state.phase}
          visible={state.showPanel}
          theme={theme}
          templateId={settings.templateId}
          radius={settings.radius}
          level={state.level}
          totalQ={state.totalQ}
          prize={state.prize}
          prevPrize={state.prevPrize}
          introDisplayPrize={state.introDisplayPrize}
          introLanded={state.introLanded}
          correctLetter={correctLetter}
          correctText={correctText}
          answeredCount={state.answeredCount}
          playerCount={state.playerCount}
          winners={state.winners}
          leaderboard={state.leaderboard}
          earnAnimated={state.earnAnimated}
          paused={state.paused}
          speed={speed}
          scrollSpeed={settings.overlayScrollSpeed}
          onScrollComplete={onOverlayScrollComplete}
        />

        {state.paused && (
          <div className="absolute left-1/2 top-[132px] -translate-x-1/2 z-50 px-8 py-2.5 rounded-full bg-rose-600/95 border-2 border-white/80 text-white font-display font-black text-[28px] flex items-center gap-3 shadow-2xl">
            <Pause className="w-7 h-7 fill-white" /> PAUSED
          </div>
        )}

        {showSafeGuide && (
          <div className="pointer-events-none absolute inset-0 z-30">
            <div className="absolute top-0 inset-x-0 h-[116px] bg-rose-500/25 border-b-2 border-dashed border-rose-300 flex items-center justify-center text-[25px] font-black text-rose-100">
              TOP SAFE ZONE — YouTube Header
            </div>
            <div className="absolute bottom-0 inset-x-0 h-[430px] bg-rose-500/25 border-t-2 border-dashed border-rose-300 flex items-center justify-center text-[29px] font-black text-rose-100 text-center px-10">
              BOTTOM SAFE ZONE — YouTube Chat
            </div>
          </div>
        )}

        {showYtMock && <YouTubeOverlayMock />}

        <canvas
          ref={fxCanvasRef}
          width={STAGE_W}
          height={STAGE_H}
          className="pointer-events-none absolute inset-0 z-50"
        />
      </div>
    </div>
  );
};
