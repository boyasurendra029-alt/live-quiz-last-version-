import React, { useState } from 'react';
import { Play, FlaskConical, RotateCcw, ChevronDown, ChevronUp, Tv } from 'lucide-react';
import type { QuizConfig } from '../types';
import { getBankCounts } from '../lib/quizUtils';

interface SetupScreenProps {
  config: QuizConfig;
  errorMsg: string;
  onStartLive: (cfg: QuizConfig) => void;
  onStartDemo: (cfg: QuizConfig) => void;
  onResetHistory: () => void;
  usedCount: number;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({
  config,
  errorMsg,
  onStartLive,
  onStartDemo,
  onResetHistory,
  usedCount,
}) => {
  const [form, setForm] = useState<QuizConfig>(config);
  const [showMore, setShowMore] = useState(false);
  const bank = getBankCounts();

  const update = <K extends keyof QuizConfig>(key: K, value: QuizConfig[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#060318]/92 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-[520px] rounded-3xl border border-[#ffd452]/40 bg-[#12093a] shadow-[0_32px_90px_rgba(0,0,0,0.75)] p-7 sm:p-8 text-white">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-[#fff3b0] via-[#ffd452] to-[#d98800] text-[#261100] flex items-center justify-center mb-3 shadow-lg">
            <Tv className="w-8 h-8" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-[#ffd452]">
            Live కోటీశ్వర Quiz
          </h1>
          <p className="mt-1 text-sm text-indigo-200/80">
            YouTube Shorts Live (9:16) · Question-First Placement
          </p>
        </div>

        {/* YouTube Live Link Input */}
        <div className="space-y-1.5">
          <label className="block text-sm font-bold text-indigo-100">
            YouTube Live link <span className="font-normal text-indigo-300/75">(లేదా video ID)</span>
          </label>
          <input
            type="text"
            value={form.video}
            onChange={(e) => update('video', e.target.value)}
            placeholder="https://youtube.com/live/xxxxxxxxxxx"
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-xl bg-[#090422] border border-white/15 focus:border-[#ffd452] focus:outline-none px-4 py-3 text-sm text-white placeholder:text-indigo-300/40"
          />
        </div>

        {/* Expandable More Options */}
        <div className="mt-4 rounded-xl border border-white/12 bg-white/[0.03] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowMore((s) => !s)}
            className="w-full px-4 py-3 flex items-center justify-between text-sm font-semibold text-indigo-100 hover:bg-white/[0.04] transition-colors"
          >
            <span>More options (timer, questions, voice, custom JSON)</span>
            {showMore ? <ChevronUp className="w-4 h-4 text-[#ffd452]" /> : <ChevronDown className="w-4 h-4 text-[#ffd452]" />}
          </button>

          {showMore && (
            <div className="px-4 pb-4 pt-2 space-y-3 border-t border-white/10 text-sm studio-scroll max-h-[300px] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-indigo-200 mb-1">
                  YouTube API key <span className="font-normal text-indigo-300/65">(optional — default keyless)</span>
                </label>
                <input
                  type="password"
                  value={form.apiKey}
                  onChange={(e) => update('apiKey', e.target.value)}
                  placeholder="AIza… (ఖాళీగా వదిలేయండి)"
                  autoComplete="off"
                  className="w-full rounded-lg bg-[#090422] border border-white/15 focus:border-[#ffd452] focus:outline-none px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-indigo-200 mb-1">
                    Question time (sec)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={120}
                    value={form.qTime}
                    onChange={(e) => update('qTime', Number(e.target.value) || 59)}
                    className="w-full rounded-lg bg-[#090422] border border-white/15 focus:border-[#ffd452] focus:outline-none px-3 py-2 text-xs text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-indigo-200 mb-1">
                    Total questions
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={50}
                    value={form.totalQ}
                    onChange={(e) => update('totalQ', Number(e.target.value) || 50)}
                    className="w-full rounded-lg bg-[#090422] border border-white/15 focus:border-[#ffd452] focus:outline-none px-3 py-2 text-xs text-white tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-indigo-200 mb-1">
                    Start from Q#
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={form.startQ}
                    onChange={(e) => update('startQ', Number(e.target.value) || 1)}
                    className="w-full rounded-lg bg-[#090422] border border-white/15 focus:border-[#ffd452] focus:outline-none px-3 py-2 text-xs text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-indigo-200 mb-1">
                    Show name
                  </label>
                  <input
                    type="text"
                    maxLength={28}
                    value={form.name}
                    onChange={(e) => update('name', e.target.value)}
                    className="w-full rounded-lg bg-[#090422] border border-white/15 focus:border-[#ffd452] focus:outline-none px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-indigo-100 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={form.speak}
                  onChange={(e) => update('speak', e.target.checked)}
                  className="accent-[#ffd452] w-4 h-4"
                />
                Read questions aloud (Telugu browser TTS)
              </label>

              <label className="flex items-center gap-2.5 text-xs text-indigo-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.keep}
                  onChange={(e) => update('keep', e.target.checked)}
                  className="accent-[#ffd452] w-4 h-4"
                />
                Keep previous leaderboard scores
              </label>

              <div>
                <label className="block text-xs font-semibold text-indigo-200 mb-1">
                  Own questions JSON <span className="font-normal text-indigo-300/65">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  value={form.custom}
                  onChange={(e) => update('custom', e.target.value)}
                  placeholder='[{"level":1,"q":"ప్రశ్న?","o":["సరైన answer","తప్పు 1","తప్పు 2","తప్పు 3"]}]'
                  className="w-full rounded-lg bg-[#090422] border border-white/15 focus:border-[#ffd452] focus:outline-none px-3 py-2 text-xs text-white font-mono"
                />
              </div>
            </div>
          )}
        </div>

        {/* Question Bank Info */}
        <div className="mt-3 text-center text-xs text-indigo-200/75 tabular-nums">
          {bank.total > 0
            ? `${bank.total} unique Telugu questions ready · ${usedCount} already asked`
            : 'Loading Telugu question bank…'}
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-xl bg-rose-950/75 border border-rose-400/60 px-4 py-2.5 text-xs text-rose-100">
            {errorMsg}
          </div>
        )}

        {/* Primary Actions */}
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => onStartLive(form)}
            className="w-full h-12 rounded-xl bg-gradient-to-r from-[#ffd452] via-[#ffbe2e] to-[#f59e0b] text-[#281100] font-black text-sm tracking-wide flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.99] transition cursor-pointer"
          >
            <Play className="w-4 h-4 fill-[#281100]" />
            START LIVE GAME
          </button>

          <button
            type="button"
            onClick={() => onStartDemo(form)}
            className="w-full h-11 rounded-xl bg-white/[0.08] border border-white/18 text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-white/[0.13] transition cursor-pointer"
          >
            <FlaskConical className="w-4 h-4 text-[#ffd452]" />
            Preview with Demo Chat
          </button>

          <button
            type="button"
            onClick={onResetHistory}
            className="mt-1 py-1.5 text-xs font-semibold text-indigo-200/75 hover:text-[#ffd452] flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset question history
          </button>
        </div>
      </div>
    </div>
  );
};
