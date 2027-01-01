'use client';

import { Fragment, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  RotateCw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { playWordAudio, type VocabIndex } from '@/lib/vocab';
import type { RootStory, StoryMood, StoryStep } from '@/lib/stories';

interface VocabStoryViewProps {
  index: VocabIndex;
  story: RootStory;
  onBack: () => void;
  onOpenWord: (familyKey: string, word: string) => void;
}

const MOOD_OVERLAY: Record<StoryMood, string> = {
  warm: 'from-amber-500/20 via-slate-950/35 to-slate-950/92',
  noir: 'from-indigo-600/28 via-slate-950/45 to-slate-950/94',
  spotlight: 'from-cyan-500/24 via-slate-950/42 to-slate-950/94',
  mint: 'from-emerald-500/22 via-slate-950/40 to-slate-950/92',
  violet: 'from-violet-500/26 via-slate-950/42 to-slate-950/94',
};

const MOOD_FALLBACK_BG: Record<StoryMood, string> = {
  warm: 'radial-gradient(circle at 30% 20%, rgba(251,191,36,0.34), rgba(15,23,42,0.92) 72%)',
  noir: 'radial-gradient(circle at 65% 22%, rgba(99,102,241,0.36), rgba(9,13,28,0.95) 74%)',
  spotlight: 'radial-gradient(circle at 50% 15%, rgba(56,189,248,0.36), rgba(8,14,28,0.95) 72%)',
  mint: 'radial-gradient(circle at 40% 20%, rgba(16,185,129,0.32), rgba(10,20,30,0.94) 72%)',
  violet: 'radial-gradient(circle at 55% 20%, rgba(168,85,247,0.32), rgba(12,14,32,0.94) 72%)',
};

function chunkIntoRows<T>(items: T[], rowSize: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += rowSize) {
    rows.push(items.slice(i, i + rowSize));
  }
  return rows;
}

export function VocabStoryView({
  index,
  story,
  onBack,
  onOpenWord,
}: VocabStoryViewProps) {
  const family = index.families[story.familyKey];
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});

  const toggleFlip = (stepNum: number) => {
    setFlippedMap((prev) => ({ ...prev, [stepNum]: !prev[stepNum] }));
  };

  const stepRows = chunkIntoRows<StoryStep>(story.steps, 3);

  return (
    <div className="sf-enter mx-auto flex w-full max-w-5xl flex-col gap-6">
      {/* Clean Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <GlassButton size="md" icon={<ArrowLeft aria-hidden="true" />} onClick={onBack}>
          Quay lại
        </GlassButton>

        <span className="font-mono-tabular sf-dot-pill px-3 py-1 text-xs font-semibold text-slate-700 dark:text-amber-200">
          Chạm vào từng thẻ để đọc ngữ cảnh &amp; ví dụ ({story.steps.length} từ)
        </span>
      </div>

      {/* Story Title Pill & Hook */}
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="sf-dot-pill inline-flex items-center gap-2 px-4 py-1.5 text-xs font-semibold tracking-wide text-slate-900 uppercase dark:text-slate-100">
          <Sparkles className="size-3.5 text-amber-400" aria-hidden="true" />
          <span>
            STORY · {family?.label || story.familyKey.toUpperCase()}
            {family ? ` (${family.glossVi})` : ''}
          </span>
        </div>

        <h2 className="max-w-3xl text-balance text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
          {story.hook}
        </h2>

        {story.rootIntro && (
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {story.rootIntro}
          </p>
        )}
      </div>

      {/* Connected 3D Flip Cards in Clean Rows of 3 */}
      <div className="flex flex-col gap-6">
        {stepRows.map((row, rowIdx) => (
          <div
            key={rowIdx}
            className="flex flex-col items-stretch justify-center gap-4 lg:flex-row lg:items-center lg:gap-0"
          >
            {row.map((step, idx) => {
              const isFlipped = Boolean(flippedMap[step.stepNumber]);
              const wordMeta = index.words[step.word];

              return (
                <Fragment key={`${step.word}-${step.stepNumber}`}>
                  <div className="sf-story-scene relative h-[430px] w-full flex-1">
                    <div className="sf-story-card-inner" data-flipped={isFlipped}>
                      {/* FRONT FACE: Illustrated Cinematic Glass Card */}
                      <div
                        className="sf-story-face flex flex-col justify-between border border-white/25 shadow-2xl"
                        style={{ background: MOOD_FALLBACK_BG[step.mood] }}
                      >
                        {step.imageUrl && (
                          <img
                            src={step.imageUrl}
                            alt={`${step.word} — ${step.meaningVi}`}
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                        )}
                        <div
                          className={`absolute inset-0 bg-gradient-to-b ${MOOD_OVERLAY[step.mood]}`}
                          aria-hidden="true"
                        />
                        <div
                          className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/75 to-transparent"
                          aria-hidden="true"
                        />

                        {/* Top Row: STEP Badge + Flip Button */}
                        <div className="relative z-10 flex items-center justify-between p-4">
                          <span className="font-mono-tabular rounded-full border border-white/30 bg-black/35 px-3 py-1 text-[11px] font-bold tracking-wider text-white backdrop-blur-md">
                            STEP {step.stepNumber}
                          </span>

                          <button
                            type="button"
                            onClick={() => toggleFlip(step.stepNumber)}
                            aria-label={`Lật xem ngữ cảnh từ ${step.word}`}
                            className="sf-press flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-black/35 text-white backdrop-blur-md hover:bg-black/55"
                          >
                            <RotateCw className="size-4" aria-hidden="true" />
                          </button>
                        </div>

                        {/* Bottom Typography Overlay */}
                        <div
                          onClick={() => toggleFlip(step.stepNumber)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              toggleFlip(step.stepNumber);
                            }
                          }}
                          className="relative z-10 flex cursor-pointer flex-col items-center gap-1.5 px-4 pb-5 pt-10 text-center"
                        >
                          <span className="font-mono-tabular text-xs font-semibold tracking-widest text-amber-200/95">
                            {step.formula}
                          </span>
                          <h3 className="text-3xl font-extrabold tracking-tight text-white uppercase drop-shadow-sm">
                            {step.word}
                          </h3>
                          <span className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/14 px-3.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
                            <span>{step.meaningVi}</span>
                            {wordMeta && (
                              <span className="font-mono-tabular text-[10px] text-amber-200">
                                {wordMeta.l}
                              </span>
                            )}
                          </span>
                        </div>
                      </div>

                      {/* BACK FACE: Story Context + Real Spoken Example + Audio + Word Card */}
                      <div className="sf-story-face sf-story-back sf-hero-glass flex flex-col justify-between p-5">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="font-mono-tabular text-[11px] font-bold tracking-wider text-amber-600 dark:text-amber-300">
                              HỒI {step.stepNumber} · {step.formula}
                            </span>
                            <h3 className="mt-0.5 text-2xl font-extrabold text-slate-950 dark:text-white">
                              {step.word}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleFlip(step.stepNumber)}
                            aria-label="Lật lại mặt ảnh"
                            className="sf-press flex size-9 cursor-pointer items-center justify-center rounded-full border border-slate-900/15 bg-slate-900/6 text-slate-700 dark:border-white/20 dark:bg-white/10 dark:text-white"
                          >
                            <RotateCw className="size-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="my-auto flex flex-col gap-3 py-2">
                          <p className="text-xs leading-relaxed text-slate-800 sm:text-sm dark:text-slate-100">
                            {step.sceneText}
                          </p>

                          <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 p-3 text-left">
                            <p className="text-xs font-semibold leading-snug text-slate-950 dark:text-sky-100">
                              “{step.exampleEn}”
                            </p>
                            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                              {step.exampleVi}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/10 pt-3 dark:border-white/12">
                          <button
                            type="button"
                            onClick={() => playWordAudio(index, story.familyKey, step.word, 'US')}
                            className="sf-press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-900/12 bg-slate-900/5 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:border-white/15 dark:bg-white/10 dark:text-white"
                          >
                            <Volume2 className="size-3.5 text-sky-400" aria-hidden="true" />
                            <span>Nghe</span>
                          </button>

                          {wordMeta && (
                            <button
                              type="button"
                              onClick={() => onOpenWord(wordMeta.f, step.word)}
                              className="sf-press inline-flex cursor-pointer items-center gap-1 rounded-full bg-sky-500/20 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/30 dark:text-sky-200"
                            >
                              <BookOpen className="size-3.5" aria-hidden="true" />
                              <span>Học thẻ từ</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Glowing Curved Connector Arrow between Cards (Desktop) */}
                  {idx < row.length - 1 && (
                    <div
                      aria-hidden="true"
                      className="hidden shrink-0 items-center justify-center px-1 lg:flex"
                    >
                      <svg width="36" height="44" viewBox="0 0 36 44" fill="none">
                        <path
                          d="M2 30 C 14 30, 14 14, 30 14"
                          stroke={idx === 0 ? '#fcd34d' : '#38bdf8'}
                          strokeWidth="2.4"
                          strokeLinecap="round"
                        />
                        <path
                          d="M25 9 L31 14 L25 19"
                          stroke={idx === 0 ? '#fcd34d' : '#38bdf8'}
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  )}
                </Fragment>
              );
            })}
          </div>
        ))}
      </div>

      {/* Takeaway + Quick Expansions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {story.twist && (
          <div className="sf-glass-card flex flex-col gap-2 p-5">
            <span className="font-mono-tabular text-[11px] font-bold tracking-wider text-amber-600 uppercase dark:text-amber-300">
              Điểm chốt nhớ nhanh
            </span>
            <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">
              {story.twist}
            </p>
            {story.miniTwist && (
              <p className="mt-1 border-t border-slate-900/10 pt-2.5 text-xs italic text-slate-600 dark:border-white/10 dark:text-sky-200/90">
                {story.miniTwist}
              </p>
            )}
          </div>
        )}

        {story.expansions.length > 0 && (
          <div className="sf-glass-card flex flex-col gap-3 p-5">
            <span className="font-mono-tabular text-[11px] font-bold tracking-wider text-sky-600 uppercase dark:text-sky-300">
              Mở rộng thêm cùng gốc
            </span>
            <div className="flex flex-col gap-2">
              {story.expansions.map((exp) => {
                const meta = index.words[exp.word];
                return (
                  <button
                    key={exp.word}
                    type="button"
                    disabled={!meta}
                    onClick={() => meta && onOpenWord(meta.f, exp.word)}
                    className="sf-press flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-900/8 bg-slate-900/[0.03] px-3.5 py-2.5 text-left hover:border-sky-400/45 hover:bg-sky-500/10 disabled:cursor-default dark:border-white/10 dark:bg-white/[0.04]"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-950 dark:text-white">
                        {exp.word}
                      </span>
                      {meta && (
                        <span className="font-mono-tabular ml-2 text-[10px] text-amber-600 dark:text-amber-300">
                          {meta.l}
                        </span>
                      )}
                      <span className="mt-0.5 block text-xs text-slate-600 dark:text-slate-300">
                        {exp.note}
                      </span>
                    </div>
                    {meta && (
                      <ArrowRight className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
