'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Compass,
  FolderOpen,
  Layers,
  Pin,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassTabs,
} from '@/components/liquid-glass';
import { GlassInput } from '@/components/liquid-glass/glass-input';
import { LearningPathView } from '@/components/vocab/LearningPathView';
import { VocabCardView } from '@/components/vocab/VocabCardView';
import { VocabDrillView } from '@/components/vocab/VocabDrillView';
import { VocabReviewSession } from '@/components/vocab/VocabReviewSession';
import { VocabStoryView } from '@/components/vocab/VocabStoryView';
import {
  createDefaultLearningState,
  getDueWords,
  getFamilyMastery,
  loadLearningState,
  recordWordReview,
  saveLearningState,
  togglePinnedRoot,
  type LearningProfile,
  type LearningState,
  type WordMasteryStatus,
} from '@/lib/learning-path';
import { getAllStories, type RootStory } from '@/lib/stories';
import {
  ALLOWED_LEVELS,
  loadDrillProgress,
  loadVocabIndex,
  searchVocab,
  type CefrLevel,
  type DrillProgressRecord,
  type VocabAffix,
  type VocabIndex,
} from '@/lib/vocab';

type VocabTab = 'path' | 'roots' | 'affixes' | 'topics' | 'drills';
type RootKind = 'bound' | 'modern_base' | 'class' | 'solo';
type RootSort = 'most' | 'few' | 'az' | 'za';

const PAGE_SIZE = 24;

const KIND_LABELS: Record<RootKind, string> = {
  bound: 'Gốc từ',
  modern_base: 'Từ cơ sở',
  class: 'Nhóm từ loại',
  solo: 'Từ không có gốc',
};

const SORT_LABELS: Record<RootSort, string> = {
  most: 'Nhiều từ nhất',
  few: 'Ít từ nhất',
  az: 'A–Z',
  za: 'Z–A',
};

const LEVEL_PILL: Record<CefrLevel, string> = {
  A1: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  A2: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  B1: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  B2: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
};

// 6-column Stained-Crystal Jewel Palette matching uploaded Mockup #3
const JEWEL_TILE_PALETTE = [
  'border-emerald-300/40 bg-gradient-to-b from-emerald-400/32 via-teal-500/20 to-emerald-950/35 text-emerald-950 dark:text-white',
  'border-violet-300/40 bg-gradient-to-b from-violet-400/32 via-indigo-500/22 to-violet-950/35 text-violet-950 dark:text-white',
  'border-sky-300/40 bg-gradient-to-b from-sky-400/32 via-blue-500/22 to-sky-950/35 text-sky-950 dark:text-white',
  'border-cyan-300/40 bg-gradient-to-b from-cyan-400/32 via-teal-500/20 to-cyan-950/35 text-cyan-950 dark:text-white',
  'border-rose-300/40 bg-gradient-to-b from-rose-400/30 via-fuchsia-500/18 to-rose-950/35 text-rose-950 dark:text-white',
  'border-amber-300/40 bg-gradient-to-b from-amber-400/30 via-yellow-500/18 to-amber-950/35 text-amber-950 dark:text-white',
];

export function VocabHub() {
  const [index, setIndex] = useState<VocabIndex | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [learningState, setLearningState] = useState<LearningState>(() =>
    createDefaultLearningState()
  );

  // Default landing tab: Personalized Learning Path
  const [tab, setTab] = useState<VocabTab>('path');
  const [searchQuery, setSearchQuery] = useState('');

  // Root filters & popover
  const [rootKind, setRootKind] = useState<RootKind>('bound');
  const [rootLevel, setRootLevel] = useState<CefrLevel | 'ALL'>('ALL');
  const [rootSort, setRootSort] = useState<RootSort>('most');
  const [rootPage, setRootPage] = useState(0);
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement | null>(null);

  // Affix state
  const [affixKind, setAffixKind] = useState<'prefix' | 'suffix'>('prefix');
  const [affixQuery, setAffixQuery] = useState('');
  const [selectedAffix, setSelectedAffix] = useState<VocabAffix | null>(null);

  // Topic state
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);

  // Drill list state
  const [drillQuery, setDrillQuery] = useState('');
  const [drillPage, setDrillPage] = useState(0);
  const [drillProgress, setDrillProgress] = useState<Record<string, DrillProgressRecord>>({});

  // Active sub-views
  const [activeCard, setActiveCard] = useState<{ familyKey: string; word: string | null } | null>(
    null
  );
  const [activeDrill, setActiveDrill] = useState<string | null>(null);
  const [activeStory, setActiveStory] = useState<RootStory | null>(null);
  const [reviewMode, setReviewMode] = useState(false);

  const updateLearningState = useCallback((updater: (prev: LearningState) => LearningState) => {
    setLearningState((prev) => {
      const next = updater(prev);
      saveLearningState(next);
      return next;
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLearningState(loadLearningState());
    loadVocabIndex()
      .then((data) => {
        if (!cancelled) {
          setIndex(data);
          setDrillProgress(loadDrillProgress());
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không thể tải kho từ vựng');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!filterOpen) return;
    const onDown = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFilterOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [filterOpen]);

  const allStories = useMemo(
    () => getAllStories(learningState.customStories),
    [learningState.customStories]
  );

  const handleUpdateProfile = useCallback(
    (profile: LearningProfile) => {
      updateLearningState((prev) => ({ ...prev, profile }));
    },
    [updateLearningState]
  );

  const handleImportState = useCallback((restored: LearningState) => {
    saveLearningState(restored);
    setLearningState(restored);
  }, []);

  const handleRateWord = useCallback(
    (word: string, rating: WordMasteryStatus, spoke = false) => {
      updateLearningState((prev) => recordWordReview(prev, word, rating, Date.now(), spoke));
    },
    [updateLearningState]
  );

  const handleTogglePin = useCallback(
    (familyKey: string) => {
      updateLearningState((prev) => togglePinnedRoot(prev, familyKey));
    },
    [updateLearningState]
  );

  const handleSaveCustomStory = useCallback(
    (story: RootStory) => {
      updateLearningState((prev) => ({
        ...prev,
        customStories: {
          ...prev.customStories,
          [story.familyKey]: story,
        },
      }));
      setActiveStory((cur) => (cur?.familyKey === story.familyKey ? story : cur));
    },
    [updateLearningState]
  );

  const searchHits = useMemo(() => {
    if (!index || !searchQuery.trim()) return [];
    return searchVocab(index, searchQuery, 12);
  }, [index, searchQuery]);

  const filteredRoots = useMemo(() => {
    if (!index) return [];
    const entries = Object.entries(index.families).filter(([, fam]) => {
      if (fam.kind !== rootKind) return false;
      if (rootLevel !== 'ALL') {
        return fam.words.some((w) => index.words[w]?.l === rootLevel);
      }
      return true;
    });

    entries.sort((a, b) => {
      if (rootSort === 'az') return a[1].label.localeCompare(b[1].label);
      if (rootSort === 'za') return b[1].label.localeCompare(a[1].label);
      const countOf = (fam: (typeof a)[1]) =>
        rootLevel === 'ALL'
          ? fam.words.length
          : fam.words.filter((w) => index.words[w]?.l === rootLevel).length;
      return rootSort === 'most' ? countOf(b[1]) - countOf(a[1]) : countOf(a[1]) - countOf(b[1]);
    });

    return entries;
  }, [index, rootKind, rootLevel, rootSort]);

  useEffect(() => {
    setRootPage(0);
  }, [rootKind, rootLevel, rootSort]);

  const filteredAffixes = useMemo(() => {
    if (!index) return [];
    const list = index.affixes[affixKind];
    const q = affixQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (af) =>
        af.form.toLowerCase().includes(q) ||
        af.senses.some(
          (s) => s.title.toLowerCase().includes(q) || s.detail.toLowerCase().includes(q)
        )
    );
  }, [affixKind, affixQuery, index]);

  const filteredDrills = useMemo(() => {
    if (!index) return [];
    const q = drillQuery.trim().toLowerCase();
    return Object.keys(index.drills).filter((k) => {
      const fam = index.families[k];
      if (!fam) return false;
      if (!q) return true;
      return (
        fam.label.toLowerCase().includes(q) ||
        fam.glossVi.toLowerCase().includes(q) ||
        fam.words.some((w) => w.includes(q))
      );
    });
  }, [drillQuery, index]);

  useEffect(() => {
    setDrillPage(0);
  }, [drillQuery]);

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-5xl items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        Đang tải kho từ vựng gốc…
      </div>
    );
  }

  if (error || !index) {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-5xl flex-col items-center justify-center gap-3 text-center">
        <p className="text-sm text-rose-600 dark:text-rose-300">{error || 'Lỗi tải dữ liệu'}</p>
      </div>
    );
  }

  if (reviewMode) {
    const dueWords = getDueWords(learningState, index);
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
        <VocabReviewSession
          index={index}
          dueWords={dueWords}
          onRateWord={handleRateWord}
          onExit={() => setReviewMode(false)}
        />
      </div>
    );
  }

  if (activeStory) {
    const liveStory = allStories[activeStory.familyKey] ?? activeStory;
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
        <VocabStoryView
          index={index}
          story={liveStory}
          onBack={() => setActiveStory(null)}
          onOpenWord={(fk, w) => {
            setActiveStory(null);
            setActiveCard({ familyKey: fk, word: w });
          }}
          onSaveCustomStory={handleSaveCustomStory}
        />
      </div>
    );
  }

  if (activeDrill) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
        <VocabDrillView
          index={index}
          familyKey={activeDrill}
          onBack={() => {
            setActiveDrill(null);
            setDrillProgress(loadDrillProgress());
          }}
          onOpenWord={(fk, w) => {
            setActiveDrill(null);
            setActiveCard({ familyKey: fk, word: w });
          }}
        />
      </div>
    );
  }

  if (activeCard) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
        <VocabCardView
          index={index}
          familyKey={activeCard.familyKey}
          selectedWord={activeCard.word}
          learningState={learningState}
          story={allStories[activeCard.familyKey]}
          onSelectWord={(w) => setActiveCard((cur) => (cur ? { ...cur, word: w } : null))}
          onSelectFamily={(fk, w = null) => setActiveCard({ familyKey: fk, word: w })}
          onSelectTopic={(tk) => {
            setActiveCard(null);
            setTab('topics');
            setSelectedTopic(tk);
          }}
          onStartDrill={(fk) => {
            setActiveCard(null);
            setActiveDrill(fk);
          }}
          onRateWord={handleRateWord}
          onTogglePin={handleTogglePin}
          onOpenStory={(st) => {
            setActiveCard(null);
            setActiveStory(st);
          }}
          onBack={() => setActiveCard(null)}
        />
      </div>
    );
  }

  const totalRootPages = Math.max(1, Math.ceil(filteredRoots.length / PAGE_SIZE));
  const pagedRoots = filteredRoots.slice(rootPage * PAGE_SIZE, (rootPage + 1) * PAGE_SIZE);

  const totalDrillPages = Math.max(1, Math.ceil(filteredDrills.length / 16));
  const pagedDrills = filteredDrills.slice(drillPage * 16, (drillPage + 1) * 16);

  const hasCustomFilter = rootKind !== 'bound' || rootLevel !== 'ALL' || rootSort !== 'most';

  const pageHeading =
    tab === 'path'
      ? 'Lộ trình'
      : tab === 'roots'
        ? 'Gốc từ'
        : tab === 'affixes'
          ? 'Phụ tố'
          : tab === 'topics'
            ? 'Chủ đề'
            : 'Bài tập';

  return (
    <div className="sf-enter mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
      {/* Header Row: Section Title + Sub-Navigation GlassTabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          {pageHeading}
        </h1>

        <div className="max-w-full overflow-x-auto pb-1 sm:overflow-visible sm:pb-0">
          <GlassTabs<VocabTab>
            aria-label="Mục học từ vựng"
            size="md"
            value={tab}
            onValueChange={(next) => {
              setTab(next);
              setSelectedAffix(null);
              setFilterOpen(false);
            }}
            options={[
              { value: 'path', label: 'Lộ trình', icon: <Compass aria-hidden="true" /> },
              { value: 'roots', label: 'Gốc từ', icon: <FolderOpen aria-hidden="true" /> },
              { value: 'affixes', label: 'Phụ tố', icon: <Layers aria-hidden="true" /> },
              { value: 'topics', label: 'Chủ đề', icon: <BookOpen aria-hidden="true" /> },
              { value: 'drills', label: 'Bài tập', icon: <ClipboardCheck aria-hidden="true" /> },
            ]}
          />
        </div>
      </div>

      {/* Unified 48px lg Search + Filter Row */}
      <div className="relative flex items-center gap-2.5">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="vocab-global-search" className="sr-only">
            Tìm họ từ, từ tiếng Anh hoặc nghĩa tiếng Việt
          </label>
          <GlassInput
            id="vocab-global-search"
            size="lg"
            type="search"
            value={searchQuery}
            onValueChange={setSearchQuery}
            start={
              <Search className="size-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            }
            placeholder="Tìm họ từ hoặc tra từ..."
            clearable
            clearLabel="Xóa từ khóa"
            className="w-full"
          />

          {searchQuery.trim() && (
            <div className="sf-panel-strong sf-enter absolute top-[calc(100%+8px)] right-0 left-0 z-30 max-h-80 overflow-y-auto rounded-2xl p-2 shadow-2xl">
              {searchHits.length === 0 ? (
                <p className="px-3 py-4 text-center text-sm text-slate-500 dark:text-slate-400">
                  Không tìm thấy kết quả cho &ldquo;{searchQuery.trim()}&rdquo;.
                </p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {searchHits.map((hit) => (
                    <li key={`${hit.type}:${hit.key}`}>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setActiveCard({
                            familyKey: hit.familyKey,
                            word: hit.type === 'word' ? hit.key : null,
                          });
                        }}
                        className="sf-press flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left hover:bg-sky-500/12"
                      >
                        <div className="min-w-0">
                          <span className="text-sm font-semibold text-slate-950 dark:text-white">
                            {hit.label}
                          </span>
                          <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                            {hit.sublabel}
                          </span>
                        </div>
                        <span
                          className={`font-mono-tabular shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            hit.level
                              ? LEVEL_PILL[hit.level]
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {hit.level ?? 'Gốc'}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* 48px lg Filter Trigger Button + Popover (Roots tab) */}
        {tab === 'roots' && (
          <div ref={filterRef} className="relative shrink-0">
            <GlassButton
              size="lg"
              material={hasCustomFilter ? 'tinted' : 'clear'}
              className={hasCustomFilter ? 'bg-sky-500 text-white' : ''}
              icon={<SlidersHorizontal aria-hidden="true" />}
              aria-expanded={filterOpen}
              onClick={() => setFilterOpen((o) => !o)}
            >
              Lọc
            </GlassButton>

            {filterOpen && (
              <div className="sf-panel-strong sf-enter absolute top-[calc(100%+8px)] right-0 z-30 flex w-72 flex-col gap-4 rounded-2xl p-4 shadow-2xl sm:w-80">
                <div>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Sắp xếp
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {(Object.keys(SORT_LABELS) as RootSort[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setRootSort(s)}
                        aria-pressed={rootSort === s}
                        className={[
                          'sf-press cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold',
                          rootSort === s
                            ? 'border-sky-400 bg-sky-500/25 text-slate-950 dark:text-white'
                            : 'border-slate-900/10 bg-slate-900/5 text-slate-700 hover:bg-slate-900/10 dark:border-white/10 dark:bg-white/6 dark:text-slate-200',
                        ].join(' ')}
                      >
                        {SORT_LABELS[s]}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Loại</p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {(Object.keys(KIND_LABELS) as RootKind[]).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setRootKind(k)}
                        aria-pressed={rootKind === k}
                        className={[
                          'sf-press cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold',
                          rootKind === k
                            ? 'border-sky-400 bg-sky-500/25 text-slate-950 dark:text-white'
                            : 'border-slate-900/10 bg-slate-900/5 text-slate-700 hover:bg-slate-900/10 dark:border-white/10 dark:bg-white/6 dark:text-slate-200',
                        ].join(' ')}
                      >
                        {KIND_LABELS[k]}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Trình độ
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(['ALL', ...ALLOWED_LEVELS] as const).map((lv) => (
                      <button
                        key={lv}
                        type="button"
                        onClick={() => setRootLevel(lv)}
                        aria-pressed={rootLevel === lv}
                        className={[
                          'sf-press font-mono-tabular cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold',
                          rootLevel === lv
                            ? 'border-amber-400 bg-amber-400/25 text-slate-950 dark:text-amber-100'
                            : 'border-slate-900/10 bg-slate-900/5 text-slate-700 hover:bg-slate-900/10 dark:border-white/10 dark:bg-white/6 dark:text-slate-200',
                        ].join(' ')}
                      >
                        {lv === 'ALL' ? 'Tất cả' : lv}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* TAB 0: PERSONALIZED LEARNING PATH */}
      {tab === 'path' && (
        <LearningPathView
          index={index}
          state={learningState}
          onUpdateProfile={handleUpdateProfile}
          onImportState={handleImportState}
          onOpenFamily={(fk) => setActiveCard({ familyKey: fk, word: null })}
          onOpenStory={(st) => setActiveStory(st)}
          onSaveCustomStory={handleSaveCustomStory}
          onStartReview={() => setReviewMode(true)}
        />
      )}

      {/* TAB 1: ROOTS — Sleek Aurora Specular Liquid Glass Cards (Mockup #2, zero folder notch) */}
      {tab === 'roots' && (
        <section className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pagedRoots.map(([fk, fam]) => {
              const count =
                rootLevel === 'ALL'
                  ? fam.words.length
                  : fam.words.filter((w) => index.words[w]?.l === rootLevel).length;
              const mastery = getFamilyMastery(learningState, fam);
              const isPinned = learningState.pinnedRoots.includes(fk);
              const hasStory = Object.hasOwn(allStories, fk);

              return (
                <button
                  key={fk}
                  type="button"
                  onClick={() => setActiveCard({ familyKey: fk, word: null })}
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
                        {count} thẻ
                      </span>
                    </div>
                  </div>

                  {/* Real Mastery Glowing Gold Bar */}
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

          {totalRootPages > 1 && (
            <div className="flex justify-center pt-2">
              <GlassButtonGroup size="md" tempo="quick" aria-label="Phân trang gốc từ">
                <GlassButtonGroupItem
                  disabled={rootPage === 0}
                  onClick={() => setRootPage((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft className="mr-1" aria-hidden="true" />
                  Trước
                </GlassButtonGroupItem>
                <GlassButtonGroupItem
                  disabled={rootPage >= totalRootPages - 1}
                  onClick={() => setRootPage((p) => Math.min(totalRootPages - 1, p + 1))}
                >
                  Sau
                  <ChevronRight className="ml-1" aria-hidden="true" />
                </GlassButtonGroupItem>
              </GlassButtonGroup>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: AFFIXES — 6-Column Jewel-Toned Liquid Glass Tiles (Mockup #3) */}
      {tab === 'affixes' && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <GlassTabs<'prefix' | 'suffix'>
              aria-label="Loại phụ tố"
              size="sm"
              value={affixKind}
              onValueChange={(next) => {
                setAffixKind(next);
                setSelectedAffix(null);
              }}
              options={[
                { value: 'prefix', label: `Tiền tố (${index.affixes.prefix.length})` },
                { value: 'suffix', label: `Hậu tố (${index.affixes.suffix.length})` },
              ]}
            />

            <div className="w-full sm:w-64">
              <GlassInput
                size="sm"
                type="search"
                value={affixQuery}
                onValueChange={setAffixQuery}
                start={<Search className="size-3.5 text-slate-400" aria-hidden="true" />}
                placeholder="Lọc tiền tố / hậu tố…"
                clearable
                clearLabel="Xóa lọc phụ tố"
                className="w-full"
              />
            </div>
          </div>

          {selectedAffix && (
            <div className="sf-hero-glass sf-enter p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="size-4 text-sky-400" aria-hidden="true" />
                  <h3 className="text-2xl font-bold text-slate-950 dark:text-white">
                    {selectedAffix.form}
                  </h3>
                </div>
                <GlassButton size="sm" onClick={() => setSelectedAffix(null)}>
                  Đóng
                </GlassButton>
              </div>

              <div className="mt-4 flex flex-col gap-3">
                {selectedAffix.senses.map((s, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-900/8 bg-slate-900/[0.03] p-4 dark:border-white/10 dark:bg-white/[0.04]"
                  >
                    <h4 className="text-sm font-semibold text-slate-950 dark:text-white">
                      {s.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {s.detail}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {[...s.easy, ...s.examples].slice(0, 8).map(([w, vi]) => {
                        const meta = index.words[w];
                        return (
                          <button
                            key={w}
                            type="button"
                            disabled={!meta}
                            onClick={() => meta && setActiveCard({ familyKey: meta.f, word: w })}
                            className="sf-dot-pill sf-press inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1 text-xs hover:border-sky-400/50 disabled:cursor-default disabled:opacity-70"
                          >
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {w}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">· {vi}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
            {filteredAffixes.map((af, idx) => {
              const active = selectedAffix?.key === af.key;
              const tone = JEWEL_TILE_PALETTE[idx % JEWEL_TILE_PALETTE.length];
              return (
                <button
                  key={af.key}
                  type="button"
                  onClick={() => setSelectedAffix(af)}
                  className={[
                    'sf-jewel-tile sf-press flex min-h-[86px] cursor-pointer flex-col items-center justify-center border px-3 py-4 text-center',
                    tone,
                    active ? 'ring-2 ring-white/80' : '',
                  ].join(' ')}
                >
                  <span className="text-xl font-extrabold tracking-tight">{af.form}</span>
                  <span className="mt-1 line-clamp-1 text-[11px] opacity-85">
                    {af.senses[0]?.title}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: TOPICS */}
      {tab === 'topics' && (
        <section className="flex flex-col gap-4">
          {selectedTopic ? (
            <div className="sf-enter flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <GlassButton
                  size="md"
                  icon={<ArrowLeft aria-hidden="true" />}
                  onClick={() => setSelectedTopic(null)}
                >
                  Tất cả chủ đề
                </GlassButton>
                <h2 className="text-lg font-bold text-slate-950 dark:text-white">
                  {index.topics[selectedTopic]}
                </h2>
              </div>

              <div className="flex flex-col gap-3">
                {(index.topicGroups[selectedTopic] || []).map(([viTitle, enTitle, wordList], i) => (
                  <div key={i} className="sf-glass-card p-4">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                        {viTitle}
                      </h3>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{enTitle}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {wordList.map((raw) => {
                        const w = raw.split('@')[0];
                        const meta = index.words[w];
                        if (!meta) return null;
                        return (
                          <button
                            key={raw}
                            type="button"
                            onClick={() => setActiveCard({ familyKey: meta.f, word: w })}
                            className="sf-dot-pill sf-press inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-900 hover:border-sky-400/50 dark:text-white"
                          >
                            <span>{w}</span>
                            <span
                              className={`font-mono-tabular rounded px-1.5 py-0.5 text-[10px] font-semibold ${LEVEL_PILL[meta.l]}`}
                            >
                              {meta.l}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(index.topics).map(([tk, label]) => {
                const groups = index.topicGroups[tk] || [];
                const totalWords = groups.reduce((acc, g) => acc + g[2].length, 0);
                return (
                  <button
                    key={tk}
                    type="button"
                    onClick={() => setSelectedTopic(tk)}
                    className="sf-glass-card sf-press flex cursor-pointer flex-col justify-between p-4 text-left"
                  >
                    <h3 className="text-base font-bold text-slate-950 dark:text-white">{label}</h3>
                    <p className="font-mono-tabular mt-2 text-xs text-amber-600 dark:text-amber-300/85">
                      {totalWords} từ · {groups.length} nhóm
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: PRACTICE DRILLS */}
      {tab === 'drills' && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-end gap-3">
            <div className="w-full sm:w-72">
              <GlassInput
                size="md"
                type="search"
                value={drillQuery}
                onValueChange={setDrillQuery}
                start={<Search className="size-4 text-slate-400" aria-hidden="true" />}
                placeholder="Tìm gốc để luyện…"
                clearable
                clearLabel="Xóa lọc bài tập"
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {pagedDrills.map((fk) => {
              const fam = index.families[fk];
              const prog = drillProgress[fk];
              const qCount = index.drills[fk] ?? fam.words.length;
              const pct =
                prog && prog.total > 0 ? Math.round((prog.answered / prog.total) * 100) : 0;

              return (
                <button
                  key={fk}
                  type="button"
                  onClick={() => setActiveDrill(fk)}
                  className="sf-glass-card sf-press flex cursor-pointer flex-col gap-2.5 p-4 text-left"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-base font-bold text-slate-950 dark:text-white">
                        {fam.label}
                      </span>
                      <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                        {fam.glossVi}
                      </span>
                    </div>
                    <span className="font-mono-tabular shrink-0 text-xs font-semibold text-amber-600 dark:text-amber-300">
                      {prog
                        ? prog.answered >= prog.total
                          ? `${prog.total - prog.wrongIndices.length}/${prog.total} đúng`
                          : `${prog.answered}/${prog.total} câu`
                        : `${qCount} câu`}
                    </span>
                  </div>
                  <div className="sf-progress-track">
                    <div
                      className="sf-progress-gold"
                      style={{ transform: `scaleX(${pct / 100})` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {totalDrillPages > 1 && (
            <div className="flex justify-center pt-2">
              <GlassButtonGroup size="md" tempo="quick" aria-label="Phân trang bài tập">
                <GlassButtonGroupItem
                  disabled={drillPage === 0}
                  onClick={() => setDrillPage((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft className="mr-1" aria-hidden="true" />
                  Trước
                </GlassButtonGroupItem>
                <GlassButtonGroupItem
                  disabled={drillPage >= totalDrillPages - 1}
                  onClick={() => setDrillPage((p) => Math.min(totalDrillPages - 1, p + 1))}
                >
                  Sau
                  <ChevronRight className="ml-1" aria-hidden="true" />
                </GlassButtonGroupItem>
              </GlassButtonGroup>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
