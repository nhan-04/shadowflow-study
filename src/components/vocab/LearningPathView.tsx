'use client';

import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Download,
  Flame,
  Pin,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { toast } from '@/components/liquid-glass/glass-toast';
import {
  FOCUS_TOPIC_PRESETS,
  exportLearningState,
  getDateKey,
  getDueWords,
  getFamilyMastery,
  getStreakDays,
  importLearningState,
  recommendFamilies,
  type LearningProfile,
  type LearningState,
  type LevelBand,
} from '@/lib/learning-path';
import { getAllStories, parseStoryScript, type RootStory } from '@/lib/stories';
import type { VocabIndex } from '@/lib/vocab';

interface LearningPathViewProps {
  index: VocabIndex;
  state: LearningState;
  onUpdateProfile: (profile: LearningProfile) => void;
  onImportState: (next: LearningState) => void;
  onOpenFamily: (familyKey: string) => void;
  onOpenStory: (story: RootStory) => void;
  onSaveCustomStory: (story: RootStory) => void;
  onStartReview: () => void;
}

const LEVEL_BANDS: { id: LevelBand; label: string; desc: string }[] = [
  { id: 'A1-A2', label: 'A1–A2', desc: 'Cơ bản hằng ngày' },
  { id: 'A2-B1', label: 'A2–B1', desc: 'Giao tiếp trôi chảy' },
  { id: 'B1-B2', label: 'B1–B2', desc: 'Phản xạ chuyên sâu' },
];

const DAILY_GOALS: (5 | 10 | 15)[] = [5, 10, 15];

const STORY_PRIORITY = ['stat', 'fact-root', 'pos', 'spect'];

export function LearningPathView({
  index,
  state,
  onUpdateProfile,
  onImportState,
  onOpenFamily,
  onOpenStory,
  onSaveCustomStory,
  onStartReview,
}: LearningPathViewProps) {
  const [editingGoal, setEditingGoal] = useState(!state.profile.setupDone);
  const [draftBand, setDraftBand] = useState<LevelBand>(state.profile.levelBand);
  const [draftTopics, setDraftTopics] = useState<string[]>(state.profile.focusTopics);
  const [draftGoal, setDraftGoal] = useState<5 | 10 | 15>(state.profile.dailyGoal);

  // Quick paste-script Story creator
  const [showCreateStory, setShowCreateStory] = useState(false);
  const [storyRootKey, setStoryRootKey] = useState('vid');
  const [storyTitle, setStoryTitle] = useState('');
  const [storyScript, setStoryScript] = useState('');

  const importInputRef = useRef<HTMLInputElement | null>(null);

  const todayKey = getDateKey(Date.now());
  const todayCount = state.dailyActivity[todayKey] ?? 0;
  const streak = getStreakDays(state.dailyActivity);
  const dueWords = useMemo(() => getDueWords(state, index), [state, index]);

  const wordCounts = useMemo(() => {
    let mastered = 0;
    let familiar = 0;
    let learning = 0;
    for (const p of Object.values(state.words)) {
      if (p.status === 'mastered') mastered++;
      else if (p.status === 'familiar') familiar++;
      else learning++;
    }
    return { mastered, familiar, learning };
  }, [state.words]);

  const allStories = useMemo(() => getAllStories(state.customStories), [state.customStories]);
  const orderedStories = useMemo(() => {
    const entries = Object.values(allStories);
    entries.sort((a, b) => {
      const ia = STORY_PRIORITY.indexOf(a.familyKey);
      const ib = STORY_PRIORITY.indexOf(b.familyKey);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.title.localeCompare(b.title);
    });
    return entries;
  }, [allStories]);

  const recommendedKeys = useMemo(
    () => recommendFamilies(state, index, 8),
    [state, index]
  );

  const boundRootsList = useMemo(
    () =>
      Object.entries(index.families)
        .filter(([, f]) => f.kind === 'bound')
        .sort((a, b) => b[1].words.length - a[1].words.length)
        .slice(0, 60),
    [index]
  );

  const isPresetSelected = (keys: string[]) => keys.some((k) => draftTopics.includes(k));

  const togglePreset = (keys: string[]) => {
    setDraftTopics((prev) => {
      const hasAny = keys.some((k) => prev.includes(k));
      if (hasAny) {
        const filtered = prev.filter((k) => !keys.includes(k));
        return filtered.length > 0 ? filtered : prev;
      }
      return [...new Set([...prev, ...keys])];
    });
  };

  const handleSaveProfile = () => {
    onUpdateProfile({
      levelBand: draftBand,
      focusTopics: draftTopics,
      dailyGoal: draftGoal,
      setupDone: true,
    });
    setEditingGoal(false);
    toast('Đã lưu lộ trình học cá nhân');
  };

  const handleExport = () => {
    const json = exportLearningState(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shadowflow-backup-${todayKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Đã tải xuống file sao lưu tiến độ');
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const restored = importLearningState(text);
      onImportState(restored);
      setDraftBand(restored.profile.levelBand);
      setDraftTopics(restored.profile.focusTopics);
      setDraftGoal(restored.profile.dailyGoal);
      setEditingGoal(false);
      toast('Đã khôi phục tiến độ học thành công');
    } catch (err) {
      toast('Không thể khôi phục file', {
        description: err instanceof Error ? err.message : 'File JSON không hợp lệ.',
      });
    }
  };

  const handleCreateStory = () => {
    if (!storyScript.trim()) return;
    const parsed = parseStoryScript(storyRootKey, storyScript, index, storyTitle);
    onSaveCustomStory(parsed);
    setShowCreateStory(false);
    setStoryTitle('');
    setStoryScript('');
    onOpenStory(parsed);
    toast('Đã tạo Root Story mới');
  };

  const goalPct = Math.min(1, todayCount / state.profile.dailyGoal);

  return (
    <div className="sf-enter flex flex-col gap-6">
      {/* 20-Second Personalization Card (shown on first visit or when user taps Mục tiêu) */}
      {editingGoal && (
        <section className="sf-hero-glass sf-enter flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-950 dark:text-white">
                Thiết lập lộ trình giao tiếp của bạn
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Chọn trình độ, chủ đề hay nói và mục tiêu mỗi ngày — tự lưu trên máy bạn.
              </p>
            </div>
            {state.profile.setupDone && (
              <GlassButton size="sm" onClick={() => setEditingGoal(false)}>
                Đóng
              </GlassButton>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* 1. Level band */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                1. Trình độ mục tiêu
              </span>
              <div className="flex flex-col gap-1.5">
                {LEVEL_BANDS.map((b) => {
                  const active = draftBand === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setDraftBand(b.id)}
                      aria-pressed={active}
                      className={[
                        'sf-press flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2 text-left text-xs font-semibold',
                        active
                          ? 'border-amber-400/70 bg-amber-400/20 text-slate-950 dark:text-amber-100'
                          : 'border-slate-900/10 bg-white/50 text-slate-700 hover:bg-white/80 dark:border-white/12 dark:bg-white/[0.04] dark:text-slate-200',
                      ].join(' ')}
                    >
                      <span className="font-mono-tabular">{b.label}</span>
                      <span className="font-normal opacity-80">{b.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Communication topic presets */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                2. Chủ đề giao tiếp ưu tiên
              </span>
              <div className="flex flex-col gap-1.5">
                {FOCUS_TOPIC_PRESETS.map((preset) => {
                  const active = isPresetSelected(preset.topicKeys);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => togglePreset(preset.topicKeys)}
                      aria-pressed={active}
                      className={[
                        'sf-press flex cursor-pointer flex-col rounded-xl border px-3.5 py-2 text-left',
                        active
                          ? 'border-sky-400/70 bg-sky-500/20 text-slate-950 dark:text-white'
                          : 'border-slate-900/10 bg-white/50 text-slate-700 hover:bg-white/80 dark:border-white/12 dark:bg-white/[0.04] dark:text-slate-200',
                      ].join(' ')}
                    >
                      <span className="text-xs font-semibold">{preset.label}</span>
                      <span className="text-[11px] opacity-75">{preset.subtitle}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Daily goal */}
            <div className="flex flex-col justify-between gap-3">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  3. Mục tiêu mỗi ngày
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {DAILY_GOALS.map((g) => {
                    const active = draftGoal === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setDraftGoal(g)}
                        aria-pressed={active}
                        className={[
                          'sf-press font-mono-tabular flex cursor-pointer flex-col items-center rounded-xl border py-2.5 text-center',
                          active
                            ? 'border-amber-400/70 bg-amber-400/20 text-slate-950 dark:text-amber-100'
                            : 'border-slate-900/10 bg-white/50 text-slate-700 dark:border-white/12 dark:bg-white/[0.04] dark:text-slate-200',
                        ].join(' ')}
                      >
                        <span className="text-lg font-bold">{g}</span>
                        <span className="text-[10px] opacity-75">từ/ngày</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <GlassButton
                size="md"
                material="tinted"
                className="w-full justify-center bg-sky-500 text-white"
                onClick={handleSaveProfile}
              >
                Lưu lộ trình học
              </GlassButton>
            </div>
          </div>
        </section>
      )}

      {/* Real Progress Dashboard Strip */}
      <section className="sf-hero-glass flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="font-mono-tabular rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-200">
                {state.profile.levelBand}
              </span>
              <h2 className="text-base font-bold text-slate-950 dark:text-white">
                Hôm nay: <span className="font-mono-tabular">{todayCount}/{state.profile.dailyGoal}</span> từ
              </h2>
            </div>

            {streak > 0 && (
              <span className="font-mono-tabular inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-200">
                <Flame className="size-3.5 text-amber-400" aria-hidden="true" />
                {streak} ngày
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {dueWords.length > 0 && (
              <GlassButton
                size="md"
                material="tinted"
                className="bg-sky-500 text-white"
                icon={<RotateCcw aria-hidden="true" />}
                onClick={onStartReview}
              >
                Ôn tập ({dueWords.length})
              </GlassButton>
            )}

            <GlassButton
              size="md"
              icon={<SlidersHorizontal aria-hidden="true" />}
              onClick={() => setEditingGoal((v) => !v)}
            >
              Mục tiêu
            </GlassButton>

            <GlassButton
              size="md"
              aria-label="Sao lưu tiến độ ra file JSON"
              icon={<Download aria-hidden="true" />}
              onClick={handleExport}
            >
              Sao lưu
            </GlassButton>

            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                handleImportFile(e.target.files?.[0]);
                e.currentTarget.value = '';
              }}
            />
            <GlassButton
              size="md"
              aria-label="Khôi phục tiến độ từ file JSON"
              icon={<Upload aria-hidden="true" />}
              onClick={() => importInputRef.current?.click()}
            >
              Khôi phục
            </GlassButton>
          </div>
        </div>

        {/* Real Today Goal Golden Bar */}
        <div className="sf-progress-track">
          <div className="sf-progress-gold" style={{ transform: `scaleX(${goalPct})` }} />
        </div>

        {/* Real Status Counters */}
        <div className="grid grid-cols-3 gap-2.5 pt-1 text-center sm:max-w-md sm:text-left">
          <div className="rounded-xl border border-slate-900/8 bg-white/40 px-3 py-2 dark:border-white/10 dark:bg-white/[0.04]">
            <p className="font-mono-tabular text-lg font-bold text-emerald-600 dark:text-emerald-300">
              {wordCounts.mastered}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">Đã thuộc</p>
          </div>
          <div className="rounded-xl border border-slate-900/8 bg-white/40 px-3 py-2 dark:border-white/10 dark:bg-white/[0.04]">
            <p className="font-mono-tabular text-lg font-bold text-amber-600 dark:text-amber-300">
              {wordCounts.familiar}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">Đang nhớ</p>
          </div>
          <div className="rounded-xl border border-slate-900/8 bg-white/40 px-3 py-2 dark:border-white/10 dark:bg-white/[0.04]">
            <p className="font-mono-tabular text-lg font-bold text-sky-600 dark:text-sky-300">
              {dueWords.length}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">Cần ôn</p>
          </div>
        </div>
      </section>

      {/* Root Stories Showcase */}
      <section className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-amber-400" aria-hidden="true" />
            <h2 className="text-lg font-bold tracking-tight text-slate-950 dark:text-white">
              Câu chuyện gốc từ
            </h2>
          </div>

          <GlassButton
            size="sm"
            icon={<Plus aria-hidden="true" />}
            onClick={() => setShowCreateStory((v) => !v)}
          >
            {showCreateStory ? 'Đóng' : 'Dán kịch bản tạo Story'}
          </GlassButton>
        </div>

        {showCreateStory && (
          <div className="sf-hero-glass sf-enter flex flex-col gap-3 p-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Chọn gốc từ</span>
                <select
                  value={storyRootKey}
                  onChange={(e) => setStoryRootKey(e.target.value)}
                  className="rounded-xl border border-slate-900/12 bg-white/75 px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-400 dark:border-white/15 dark:bg-slate-950/70 dark:text-white"
                >
                  {boundRootsList.map(([fk, fam]) => (
                    <option key={fk} value={fk}>
                      {fam.label} — {fam.glossVi}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Tên câu chuyện (tùy chọn)</span>
                <input
                  type="text"
                  value={storyTitle}
                  onChange={(e) => setStoryTitle(e.target.value)}
                  placeholder="VD: Chuyện ở quán cà phê..."
                  className="rounded-xl border border-slate-900/12 bg-white/75 px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-400 dark:border-white/15 dark:bg-slate-950/70 dark:text-white"
                />
              </label>
            </div>

            <textarea
              rows={7}
              value={storyScript}
              onChange={(e) => setStoryScript(e.target.value)}
              placeholder={`Dán kịch bản theo mẫu:\n**[00:00 – 00:03 | Hook]** ...\n**[00:10 – 00:22 | Hồi 1 — Word]** ...`}
              className="sf-scroll rounded-xl border border-slate-900/12 bg-white/75 p-3 font-mono text-xs text-slate-900 outline-none focus:border-sky-400 dark:border-white/15 dark:bg-slate-950/70 dark:text-slate-100"
            />

            <div className="flex justify-end gap-2">
              <GlassButton size="sm" onClick={() => setShowCreateStory(false)}>
                Hủy
              </GlassButton>
              <GlassButton
                size="sm"
                material="tinted"
                className="bg-sky-500 text-white"
                disabled={!storyScript.trim()}
                onClick={handleCreateStory}
              >
                Tạo thẻ Story
              </GlassButton>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {orderedStories.map((st) => {
            const fam = index.families[st.familyKey];
            const thumb = st.steps[0]?.imageUrl;
            const wordsPreview = st.steps.map((s) => s.word).join(' · ');

            return (
              <button
                key={st.familyKey}
                type="button"
                onClick={() => onOpenStory(st)}
                className="sf-glass-card sf-press group relative flex min-h-[210px] cursor-pointer flex-col justify-between overflow-hidden text-left"
              >
                {thumb && (
                  <img
                    src={thumb}
                    alt={st.title}
                    className="absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-300 group-hover:scale-105"
                  />
                )}
                <div
                  className="absolute inset-0 bg-gradient-to-b from-slate-950/35 via-slate-950/55 to-slate-950/92"
                  aria-hidden="true"
                />

                <div className="relative z-10 flex items-center justify-between gap-2 p-4">
                  <span className="font-mono-tabular rounded-full border border-amber-300/45 bg-black/45 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 backdrop-blur-md">
                    {fam?.label || st.familyKey.toUpperCase()}
                  </span>
                  <ArrowRight
                    className="size-4 text-white/75 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>

                <div className="relative z-10 flex flex-col gap-1 p-4 pt-10">
                  <h3 className="text-base font-bold leading-snug text-white">{st.title}</h3>
                  <p className="font-mono-tabular truncate text-xs text-amber-200/90">
                    {wordsPreview}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Personalized Recommended Roots Grid */}
      <section className="flex flex-col gap-3.5">
        <div className="flex items-center gap-2">
          <BookMarked className="size-4 text-sky-400" aria-hidden="true" />
          <h2 className="text-lg font-bold tracking-tight text-slate-950 dark:text-white">
            Gốc từ gợi ý cho bạn
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {recommendedKeys.map((fk) => {
            const fam = index.families[fk];
            if (!fam) return null;
            const mastery = getFamilyMastery(state, fam);
            const isPinned = state.pinnedRoots.includes(fk);
            const hasStory = Object.hasOwn(allStories, fk);

            return (
              <button
                key={fk}
                type="button"
                onClick={() => onOpenFamily(fk)}
                className="sf-glass-card sf-press flex min-h-[118px] cursor-pointer flex-col justify-between p-4 text-left"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
                      {fam.label}
                    </h3>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {hasStory && (
                        <Sparkles
                          className="size-3.5 text-amber-400"
                          aria-label="Có câu chuyện gốc từ"
                        />
                      )}
                      {isPinned && (
                        <Pin className="size-3.5 text-sky-400" aria-label="Đã ghim" />
                      )}
                    </div>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between gap-2">
                    <p className="truncate text-sm text-slate-600 dark:text-slate-300">
                      {fam.glossVi}
                    </p>
                    <span className="font-mono-tabular shrink-0 text-xs font-semibold text-amber-600 dark:text-amber-300/90">
                      {fam.words.length} thẻ
                    </span>
                  </div>
                </div>

                <div className="mt-4 sf-progress-track">
                  <div
                    className="sf-progress-gold"
                    style={{ transform: `scaleX(${mastery.percent / 100})` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
