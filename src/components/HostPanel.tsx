import React, { useState } from 'react';
import {
  Pause,
  Play,
  SkipForward,
  Trophy,
  RotateCcw,
  Trash2,
  Volume2,
  Eye,
  Smartphone,
  Maximize2,
  Square,
  Shield,
  Palette,
  Sliders,
  Layers,
  Gamepad2,
  Image as ImageIcon,
} from 'lucide-react';
import type { ChatStatus } from '../types';
import {
  QUIZ_TEMPLATES,
  QUIZ_THEMES,
  TOP3_TEMPLATES,
} from '../lib/themes';
import type { StudioSettings } from '../lib/studioConfig';

type StudioTab = 'play' | 'themes' | 'edit' | 'sections';

interface HostPanelProps {
  isDemo: boolean;
  chatStatus: ChatStatus;
  level: number;
  totalQ: number;
  playerCount: number;
  paused: boolean;
  settings: StudioSettings;
  showSafeGuide: boolean;
  showYtMock: boolean;
  sfxVol: number;
  musicVol: number;
  onUpdateSettings: <K extends keyof StudioSettings>(key: K, value: StudioSettings[K]) => void;
  onResetStudio: () => void;
  onTogglePause: () => void;
  onSkip: () => void;
  onEndShow: () => void;
  onNewShow: () => void;
  onResetBoard: () => void;
  onTestSound: () => void;
  onStopToSetup: () => void;
  onToggleSafeGuide: () => void;
  onToggleYtMock: () => void;
  onEnterCleanMode: () => void;
  onSfxVolChange: (v: number) => void;
  onMusicVolChange: (v: number) => void;
}

export const HostPanel: React.FC<HostPanelProps> = ({
  isDemo,
  chatStatus,
  level,
  totalQ,
  playerCount,
  paused,
  settings,
  showSafeGuide,
  showYtMock,
  sfxVol,
  musicVol,
  onUpdateSettings,
  onResetStudio,
  onTogglePause,
  onSkip,
  onEndShow,
  onNewShow,
  onResetBoard,
  onTestSound,
  onStopToSetup,
  onToggleSafeGuide,
  onToggleYtMock,
  onEnterCleanMode,
  onSfxVolChange,
  onMusicVolChange,
}) => {
  const [tab, setTab] = useState<StudioTab>('themes');

  const statusColor =
    chatStatus.level === 'ok'
      ? 'text-emerald-300'
      : chatStatus.level === 'error'
      ? 'text-rose-300'
      : 'text-amber-300';

  const tabs: Array<{ id: StudioTab; label: string; icon: React.ReactNode }> = [
    { id: 'play', label: 'Play', icon: <Gamepad2 className="w-3.5 h-3.5" /> },
    { id: 'themes', label: 'Design', icon: <Palette className="w-3.5 h-3.5" /> },
    { id: 'edit', label: 'Edit', icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'sections', label: 'Show/Hide', icon: <Layers className="w-3.5 h-3.5" /> },
  ];

  const sectionToggles: Array<{ key: keyof StudioSettings; label: string }> = [
    { key: 'showQuestionImage', label: 'Related Picture (Above Q)' },
    { key: 'showBottomTop10', label: 'Top 10 Leaderboard (Bottom)' },
    { key: 'showWinnersScreen', label: 'Winners Screen (Correct Answerers)' },
    { key: 'showPrizeMoneyScreen', label: 'Prize Money Screen (Earnings)' },
    { key: 'showTop10Screen', label: 'Separate Full Top 10 Screen' },
    { key: 'showHeader', label: 'Top Header (Show Name)' },
    { key: 'showHeaderMeta', label: 'Q# & Players Counter' },
    { key: 'showPrizeBadge', label: 'Prize Money Badge' },
    { key: 'showProgressBar', label: 'Countdown Progress Line' },
    { key: 'showTimerBar', label: 'Timer & Chat CTA Bar' },
    { key: 'showKeycaps', label: 'A / B / C / D Keycaps' },
    { key: 'showVoteCount', label: 'Vote Counter' },
    { key: 'showTop3', label: 'Top 3 Leaderboard' },
    { key: 'showRecent', label: 'Recent Answerers Ticker' },
    { key: 'showFooter', label: 'Bottom Footer Line' },
    { key: 'showRays', label: 'Background Light Rays' },
    { key: 'showDust', label: 'Floating Gold Dust' },
  ];

  return (
    <aside className="w-full lg:w-[356px] xl:w-[376px] shrink-0 rounded-2xl border border-white/12 bg-[#0f092d]/94 backdrop-blur-md p-4 flex flex-col gap-3.5 text-white shadow-2xl max-h-[calc(100vh-28px)] overflow-hidden">
      {/* Header Status */}
      <div className="shrink-0">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-extrabold tracking-tight text-[#ffd452]">
            Host Studio
          </h2>
          <span className="text-xs font-semibold text-indigo-200/75 tabular-nums">
            Q{level + 1}/{totalQ} · {playerCount} playing
          </span>
        </div>
        <div className={`mt-0.5 text-[11px] font-semibold truncate ${statusColor}`}>
          {isDemo ? 'Demo Chat' : 'YouTube Live'} · {chatStatus.text}
        </div>
      </div>

      {/* 4 Clean Studio Tabs */}
      <div className="grid grid-cols-4 gap-1 bg-[#08041c] p-1 rounded-xl border border-white/10 shrink-0">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`py-2 px-1 rounded-lg text-[11px] font-bold flex flex-col items-center gap-0.5 transition cursor-pointer ${
                active
                  ? 'bg-[#ffd452] text-[#281100]'
                  : 'text-indigo-200/80 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              {t.icon}
              <span className="whitespace-nowrap">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Active Tab Content */}
      <div className="flex-1 min-h-0 overflow-y-auto studio-scroll pr-1 space-y-4">
        {/* ================= TAB 1: PLAY ================= */}
        {tab === 'play' && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onTogglePause}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                  paused
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-white/[0.06] border-white/12 text-white hover:bg-white/[0.11]'
                }`}
              >
                {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {paused ? 'Resume' : 'Pause'}
              </button>

              <button
                type="button"
                onClick={onSkip}
                className="px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-white/[0.06] border border-white/12 text-white hover:bg-white/[0.11] transition cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                Next Step
              </button>

              <button
                type="button"
                onClick={onEndShow}
                className="px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-amber-500/18 border border-amber-400/50 text-amber-200 hover:bg-amber-500/26 transition cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
                Finale Top 10
              </button>

              <button
                type="button"
                onClick={onNewShow}
                className="px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-white/[0.06] border border-white/12 text-white hover:bg-white/[0.11] transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                New Show
              </button>

              <button
                type="button"
                onClick={onTestSound}
                className="px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-white/[0.06] border border-white/12 text-white hover:bg-white/[0.11] transition cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Test Audio
              </button>

              <button
                type="button"
                onClick={onResetBoard}
                className="px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-white/[0.06] border border-white/12 text-rose-200 hover:bg-rose-500/20 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Scores
              </button>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <div>
                <div className="flex justify-between text-xs font-semibold text-indigo-100 mb-1 tabular-nums">
                  <span>SFX Volume</span>
                  <span>{Math.round(sfxVol * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={sfxVol}
                  onChange={(e) => onSfxVolChange(Number(e.target.value))}
                  className="studio-range w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-indigo-100 mb-1 tabular-nums">
                  <span>BGM Volume</span>
                  <span>{Math.round(musicVol * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={musicVol}
                  onChange={(e) => onMusicVolChange(Number(e.target.value))}
                  className="studio-range w-full"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onToggleYtMock}
                  className={`px-2.5 py-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    showYtMock
                      ? 'bg-[#ffd452]/20 border-[#ffd452] text-[#ffd452]'
                      : 'bg-white/[0.04] border-white/12 text-indigo-100 hover:bg-white/[0.08]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  YT UI {showYtMock ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={onToggleSafeGuide}
                  className={`px-2.5 py-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    showSafeGuide
                      ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                      : 'bg-white/[0.04] border-white/12 text-indigo-100 hover:bg-white/[0.08]'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  Guides {showSafeGuide ? 'ON' : 'OFF'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings('showQuestionImage', !settings.showQuestionImage)}
                className={`w-full px-3 py-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  settings.showQuestionImage
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-white/[0.04] border-white/12 text-indigo-200 hover:bg-white/[0.08]'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Question Pictures: {settings.showQuestionImage ? 'ON' : 'OFF'}
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { key: 'showWinnersScreen' as const, label: 'Winners' },
                  { key: 'showPrizeMoneyScreen' as const, label: 'Prize Money' },
                  { key: 'showBottomTop10' as const, label: 'Bottom Top 10' },
                  { key: 'showTop10Screen' as const, label: 'Full Top 10' },
                ].map((item) => {
                  const on = settings[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onUpdateSettings(item.key, !on)}
                      className={`py-2 px-2 rounded-lg border text-[10.5px] font-bold transition cursor-pointer whitespace-nowrap ${
                        on
                          ? 'bg-emerald-500/20 border-emerald-400/80 text-emerald-200'
                          : 'bg-white/[0.04] border-white/12 text-indigo-300/75 hover:bg-white/[0.08]'
                      }`}
                    >
                      {item.label}: {on ? 'ON' : 'OFF'}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={onEnterCleanMode}
                className="w-full px-3 py-2.5 rounded-lg border border-white/12 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-bold text-indigo-100 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Clean Stage / OBS Capture
                <Eye className="w-3.5 h-3.5 text-indigo-300" />
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 2: DESIGN (18 THEMES + 16 TEMPLATES + 8 TOP 3) ================= */}
        {tab === 'themes' && (
          <div className="space-y-4">
            <div>
              <div className="text-xs font-bold text-[#ffd452] mb-2">
                18 Color Themes
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {QUIZ_THEMES.map((t) => {
                  const active = t.id === settings.themeId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onUpdateSettings('themeId', t.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-2 border transition cursor-pointer ${
                        active
                          ? 'bg-[#ffd452]/22 border-[#ffd452] text-white'
                          : 'bg-white/[0.04] border-white/10 text-indigo-100/85 hover:bg-white/[0.08]'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/40"
                        style={{ backgroundColor: t.swatch }}
                      />
                      <span className="truncate">{t.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-[#ffd452] mb-2">
                16 Stage Templates
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {QUIZ_TEMPLATES.map((tpl) => {
                  const active = tpl.id === settings.templateId;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => onUpdateSettings('templateId', tpl.id)}
                      title={tpl.desc}
                      className={`px-2.5 py-2 rounded-lg text-[11px] font-bold text-left border transition cursor-pointer truncate ${
                        active
                          ? 'bg-[#ffd452] border-[#ffd452] text-[#281100]'
                          : 'bg-white/[0.04] border-white/10 text-indigo-100/85 hover:bg-white/[0.08]'
                      }`}
                    >
                      {tpl.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-[#ffd452] mb-2">
                12 Top 3 Leaderboard Styles
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {TOP3_TEMPLATES.map((tpl) => {
                  const active = tpl.id === settings.top3Template;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => onUpdateSettings('top3Template', tpl.id)}
                      className={`px-2.5 py-2 rounded-lg text-[11px] font-bold text-left border transition cursor-pointer truncate ${
                        active
                          ? 'bg-[#ffd452] border-[#ffd452] text-[#281100]'
                          : 'bg-white/[0.04] border-white/10 text-indigo-100/85 hover:bg-white/[0.08]'
                      }`}
                    >
                      {tpl.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-[#ffd452] mb-2">
                Top 3 Placement
              </div>
              <div className="grid grid-cols-3 gap-1.5 bg-[#08041c] p-1 rounded-xl border border-white/10">
                {[
                  { id: 'top' as const, label: 'Above Q' },
                  { id: 'above-timer' as const, label: 'Mid' },
                  { id: 'bottom' as const, label: 'Bottom' },
                ].map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => onUpdateSettings('top3Placement', pos.id)}
                    className={`py-2 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      settings.top3Placement === pos.id
                        ? 'bg-[#ffd452] text-[#281100]'
                        : 'text-indigo-200/80 hover:bg-white/[0.06]'
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: EDIT ALL TEXT & SIZES ================= */}
        {tab === 'edit' && (
          <div className="space-y-3.5">
            <div className="space-y-2.5 rounded-xl bg-white/[0.04] border border-white/10 p-3">
              <div className="text-xs font-bold text-[#ffd452]">Typography & Box Sizes</div>
              {[
                { key: 'qFontSize' as const, label: 'Question Text Size', min: 44, max: 116, step: 2, unit: 'px' },
                { key: 'oFontSize' as const, label: 'Options Text Size', min: 34, max: 90, step: 2, unit: 'px' },
                { key: 'qHeight' as const, label: 'Question Card Height', min: 260, max: 540, step: 4, unit: 'px' },
                { key: 'qImageHeight' as const, label: 'Hero Picture Height', min: 240, max: 760, step: 10, unit: 'px' },
                { key: 'optsHeight' as const, label: 'Options Area Height', min: 360, max: 660, step: 4, unit: 'px' },
                { key: 'radius' as const, label: 'Corner Roundness', min: 0, max: 40, step: 2, unit: 'px' },
                { key: 'top3Scale' as const, label: 'Top 3 Section Size', min: 0.75, max: 1.2, step: 0.05, unit: '×' },
                { key: 'top3AvatarSize' as const, label: 'Top 3 Avatar Size', min: 36, max: 80, step: 2, unit: 'px' },
                { key: 'overlayScrollSpeed' as const, label: 'Winners / Earnings Scroll Speed', min: 60, max: 500, step: 20, unit: 'px/s' },
                { key: 'overlayHoldSec' as const, label: 'Screen Hold Time (no scroll / Top 10)', min: 2, max: 15, step: 0.5, unit: 's' },
              ].map((s) => (
                <div key={s.key}>
                  <div className="flex justify-between text-[11px] font-semibold text-indigo-100 mb-1 tabular-nums">
                    <span>{s.label}</span>
                    <span>
                      {settings[s.key]}
                      {s.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={settings[s.key] as number}
                    onChange={(e) => onUpdateSettings(s.key, Number(e.target.value))}
                    className="studio-range w-full"
                  />
                </div>
              ))}
              <p className="text-[10.5px] leading-snug text-indigo-200/70 pt-0.5">
                Scrolling winners/earnings lists automatically advance right after the full scroll finishes.
              </p>
              <div className="pt-2 border-t border-white/10">
                <div className="text-[11px] font-semibold text-indigo-100 mb-1.5">
                  Hero Picture Fit Mode
                </div>
                <div className="grid grid-cols-3 gap-1 bg-[#08041c] p-1 rounded-lg border border-white/10">
                  {[
                    { id: 'auto' as const, label: 'Smart Auto' },
                    { id: 'cover' as const, label: 'Fill Wide' },
                    { id: 'contain' as const, label: 'Full Fit' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onUpdateSettings('imageFitMode', m.id)}
                      className={`py-1.5 rounded-md text-[10.5px] font-bold transition cursor-pointer ${
                        settings.imageFitMode === m.id
                          ? 'bg-[#ffd452] text-[#281100]'
                          : 'text-indigo-200/80 hover:bg-white/[0.06]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl bg-white/[0.04] border border-white/10 p-3">
              <div className="text-xs font-bold text-[#ffd452]">Edit Any Label (blank = hide)</div>
              {[
                { key: 'customShowName' as const, label: 'Show Name (Top Left)' },
                { key: 'customChatPrompt' as const, label: 'Chat Prompt Text' },
                { key: 'customTop3Title' as const, label: 'Top 3 Heading' },
                { key: 'customFooterLeft' as const, label: 'Footer Left Text' },
                { key: 'customFooterRight' as const, label: 'Footer Right Text' },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                    {f.label}
                  </label>
                  <input
                    type="text"
                    value={settings[f.key] as string}
                    onChange={(e) => onUpdateSettings(f.key, e.target.value)}
                    placeholder="Empty = hidden"
                    className="w-full rounded-lg bg-[#08041c] border border-white/15 focus:border-[#ffd452] focus:outline-none px-3 py-1.5 text-xs text-white"
                  />
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={onResetStudio}
              className="w-full py-2 rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/[0.09] text-xs font-bold text-indigo-200 transition cursor-pointer"
            >
              Reset Design to Default
            </button>
          </div>
        )}

        {/* ================= TAB 4: SHOW / HIDE ANY SECTION ================= */}
        {tab === 'sections' && (
          <div className="space-y-1.5">
            <div className="text-[11px] text-indigo-200/75 mb-2">
              Turn off any section to remove it instantly from the live screen.
            </div>
            {sectionToggles.map((item) => {
              const checked = Boolean(settings[item.key]);
              return (
                <label
                  key={item.key}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.07] cursor-pointer transition"
                >
                  <span className="text-xs font-semibold text-indigo-50">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      onUpdateSettings(item.key, e.target.checked as never)
                    }
                    className="accent-[#ffd452] w-4 h-4 cursor-pointer"
                  />
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Persistent Footer: Back to Setup */}
      <div className="shrink-0 pt-2 border-t border-white/10">
        <button
          type="button"
          onClick={onStopToSetup}
          className="w-full py-2 rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/[0.09] text-xs font-bold text-indigo-100 flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Square className="w-3.5 h-3.5" />
          Back to Setup
        </button>
      </div>
    </aside>
  );
};
