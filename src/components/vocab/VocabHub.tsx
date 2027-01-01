'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FolderOpen,
  Layers,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassTabs,
} from '@/components/liquid-glass';
import { GlassInput } from '@/components/liquid-glass/glass-input';
import { VocabCardView } from '@/components/vocab/VocabCardView';
import { VocabDrillView } from '@/components/vocab/VocabDrillView';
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

type VocabTab = 'roots' | 'affixes' | 'topics' | 'drills';
type RootKind = 'bound' | 'modern_base' | 'class' | 'solo';
type RootSort = 'most' | 'few' | 'az';

const PAGE_SIZE = 24;

const KIND_LABELS: Record<RootKind, string> = {
  bound: 'Gốc từ',
  modern_base: 'Từ cơ sở',
  class: 'Nhóm từ loại',
  solo: 'Từ đơn',
};

const LEVEL_PILL: Record<CefrLevel, string> = {
  A1: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  A2: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  B1: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  B2: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
};

export function VocabHub() {
  const [index, setIndex] = useState<VocabIndex | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<VocabTab>('roots');
  const [searchQuery, setSearchQuery] = useState('');

  // Root filters
  const [rootKind, setRootKind] = useState<RootKind>('bound');
  const [rootLevel, setRootLevel] = useState<CefrLevel | 'ALL'>('ALL');
  const [rootSort, setRootSort] = useState<RootSort>('most');
  const [rootPage, setRootPage] = useState(0);

  // Affix state
  const [affixKind, setAffixKind] = useState<'prefix' | 'suffix'>('prefix');
  const [selectedAffix, setSelectedAffix] = useState<VocabAffix | null>(null);

  // Topic state
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);

  // Drill list state
  const [drillQuery, setDrillQuery] = useState('');
  const [drillPage, setDrillPage] = useState(0);
  const [drillProgress, setDrillProgress] = useState<Record<string, DrillProgressRecord>>({});

  // Active detail views
  const [activeCard, setActiveCard] = useState<{ familyKey: string; word: string | null } | null>(
    null
  );
  const [activeDrill, setActiveDrill] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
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

  // Instant search results (B2 and below only)
  const searchHits = useMemo(() => {
    if (!index || !searchQuery.trim()) return [];
    return searchVocab(index, searchQuery, 12);
  }, [index, searchQuery]);

  // Filtered roots list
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
      const countOf = (fam: (typeof a)[1]) =>
        rootLevel === 'ALL'
          ? fam.words.length
          : fam.words.filter((w) => index.words[w]?.l === rootLevel).length;
      return rootSort === 'most' ? countOf(b[1]) - countOf(a[1]) : countOf(a[1]) - countOf(b[1]);
    });

    return entries;
  }, [index, rootKind, rootLevel, rootSort]);

  // Reset pagination when filter changes
  useEffect(() => {
    setRootPage(0);
  }, [rootKind, rootLevel, rootSort]);

  // Filtered drills list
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
        Đang tải kho từ vựng gốc (B2 trở xuống)…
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

  // Active Drill View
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

  // Active Root / Word Card View
  if (activeCard) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
        <VocabCardView
          index={index}
          familyKey={activeCard.familyKey}
          selectedWord={activeCard.word}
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
          onBack={() => setActiveCard(null)}
        />
      </div>
    );
  }

  const totalRootPages = Math.max(1, Math.ceil(filteredRoots.length / PAGE_SIZE));
  const pagedRoots = filteredRoots.slice(rootPage * PAGE_SIZE, (rootPage + 1) * PAGE_SIZE);

  const totalDrillPages = Math.max(1, Math.ceil(filteredDrills.length / 16));
  const pagedDrills = filteredDrills.slice(drillPage * 16, (drillPage + 1) * 16);

  const affixList = index.affixes[affixKind];

  return (
    <div className="sf-enter mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
      {/* Header + Global Search */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
              Từ vựng theo gốc từ
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              <span className="font-mono-tabular font-semibold text-sky-600 dark:text-sky-300">
                {Object.keys(index.words).length.toLocaleString()}
              </span>{' '}
              từ trình độ <strong>A1–B2</strong> ·{' '}
              <span className="font-mono-tabular font-semibold">
                {Object.keys(index.families).length.toLocaleString()}
              </span>{' '}
              họ từ (đã lọc bỏ toàn bộ C1/C2).
            </p>
          </div>

          <GlassTabs<VocabTab>
            aria-label="Mục học từ vựng"
            size="md"
            value={tab}
            onValueChange={(next) => {
              setTab(next);
              setSelectedAffix(null);
            }}
            options={[
              { value: 'roots', label: 'Gốc từ', icon: <FolderOpen aria-hidden="true" /> },
              { value: 'affixes', label: 'Phụ tố', icon: <Layers aria-hidden="true" /> },
              { value: 'topics', label: 'Chủ đề', icon: <BookOpen aria-hidden="true" /> },
              { value: 'drills', label: 'Bài tập', icon: <ClipboardCheck aria-hidden="true" /> },
            ]}
          />
        </div>

        {/* 48px lg Liquid Glass Search Input */}
        <div className="relative">
          <label htmlFor="vocab-global-search" className="sr-only">
            Tra từ tiếng Anh, gốc từ hoặc nghĩa tiếng Việt
          </label>
          <GlassInput
            id="vocab-global-search"
            size="lg"
            type="search"
            value={searchQuery}
            onValueChange={setSearchQuery}
            start={<Search className="size-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />}
            placeholder="Tra từ tiếng Anh, gốc từ (vd: spect, consider, ngôi sao)…"
            clearable
            clearLabel="Xóa từ khóa tìm kiếm"
            className="w-full"
          />

          {searchQuery.trim() && (
            <div className="sf-panel-strong sf-enter absolute top-[calc(100%+8px)] right-0 left-0 z-30 max-h-80 overflow-y-auto rounded-2xl p-2 shadow-2xl">
              {searchHits.length === 0 ? (
                <p className="px-3 py-4 text-center text-sm text-slate-500 dark:text-slate-400">
                  Không tìm thấy từ ở mức B2 trở xuống cho &ldquo;{searchQuery.trim()}&rdquo;.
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
      </section>

      {/* TAB 1: ROOTS */}
      {tab === 'roots' && (
        <section className="flex flex-col gap-4">
          {/* Compact Filter Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', ...ALLOWED_LEVELS] as const).map((lv) => {
                const active = rootLevel === lv;
                return (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setRootLevel(lv)}
                    aria-pressed={active}
                    className={[
                      'sf-press font-mono-tabular cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold',
                      active
                        ? 'border-sky-400 bg-sky-500/20 text-sky-700 dark:text-sky-200'
                        : 'border-slate-900/10 bg-slate-900/4 text-slate-600 hover:bg-slate-900/10 dark:border-white/10 dark:bg-white/5 dark:text-slate-300',
                    ].join(' ')}
                  >
                    {lv === 'ALL' ? 'Tất cả A1–B2' : lv}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(KIND_LABELS) as RootKind[]).map((k) => {
                const active = rootKind === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setRootKind(k)}
                    aria-pressed={active}
                    className={[
                      'sf-press cursor-pointer rounded-full border px-3 py-1 text-xs font-medium',
                      active
                        ? 'border-indigo-400/60 bg-indigo-500/18 text-indigo-700 dark:text-indigo-200'
                        : 'border-slate-900/10 bg-slate-900/4 text-slate-600 hover:bg-slate-900/10 dark:border-white/10 dark:bg-white/5 dark:text-slate-300',
                    ].join(' ')}
                  >
                    {KIND_LABELS[k]}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  setRootSort((s) => (s === 'most' ? 'az' : s === 'az' ? 'few' : 'most'))
                }
                className="sf-press cursor-pointer rounded-full border border-slate-900/10 bg-slate-900/4 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-900/10 dark:border-white/10 dark:bg-white/6 dark:text-slate-200"
              >
                Xếp: {rootSort === 'most' ? 'Nhiều từ nhất' : rootSort === 'few' ? 'Ít từ nhất' : 'A–Z'}
              </button>
            </div>
          </div>

          <p className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
            {filteredRoots.length} mục · trang {rootPage + 1}/{totalRootPages}
          </p>

          {/* Root Cards Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {pagedRoots.map(([fk, fam]) => {
              const count =
                rootLevel === 'ALL'
                  ? fam.words.length
                  : fam.words.filter((w) => index.words[w]?.l === rootLevel).length;
              return (
                <button
                  key={fk}
                  type="button"
                  onClick={() => setActiveCard({ familyKey: fk, word: null })}
                  className="sf-panel sf-press group flex cursor-pointer flex-col justify-between rounded-2xl p-4 text-left hover:border-sky-400/45"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-bold tracking-tight text-slate-950 group-hover:text-sky-600 dark:text-white dark:group-hover:text-sky-300">
                        {fam.label}
                      </h3>
                      <span className="font-mono-tabular shrink-0 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {count} từ
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                      {fam.glossVi}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {fam.words.slice(0, 3).map((w) => (
                      <span
                        key={w}
                        className="rounded-md bg-slate-900/5 px-1.5 py-0.5 text-[11px] text-slate-600 dark:bg-white/6 dark:text-slate-300"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Pagination */}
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

      {/* TAB 2: AFFIXES (53 Prefixes + 48 Suffixes) */}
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
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Bấm vào từng phụ tố để xem nghĩa và các từ ví dụ B2 trở xuống.
            </span>
          </div>

          {selectedAffix && (
            <div className="sf-panel-strong sf-enter rounded-2xl p-5">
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
                    className="rounded-xl border border-slate-900/8 bg-slate-900/[0.03] p-4 dark:border-white/10 dark:bg-white/[0.03]"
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
                            className="sf-press inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-900/10 bg-slate-900/5 px-2.5 py-1 text-xs hover:border-sky-400/50 hover:bg-sky-500/10 disabled:cursor-default disabled:opacity-70 dark:border-white/10 dark:bg-white/6"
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

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
            {affixList.map((af) => {
              const active = selectedAffix?.key === af.key;
              return (
                <button
                  key={af.key}
                  type="button"
                  onClick={() => setSelectedAffix(af)}
                  className={[
                    'sf-panel sf-press flex cursor-pointer flex-col items-center justify-center rounded-2xl px-3 py-4 text-center',
                    active
                      ? 'border-sky-400 bg-sky-500/18 ring-1 ring-sky-400/45'
                      : 'hover:border-sky-400/45',
                  ].join(' ')}
                >
                  <span className="text-lg font-bold text-slate-950 dark:text-white">
                    {af.form}
                  </span>
                  <span className="mt-1 line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">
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
                  <div key={i} className="sf-panel rounded-2xl p-4">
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
                            className="sf-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-900/10 bg-slate-900/[0.03] px-3 py-1.5 text-sm font-medium text-slate-900 hover:border-sky-400/50 hover:bg-sky-500/10 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(index.topics).map(([tk, label]) => {
                const groups = index.topicGroups[tk] || [];
                const totalWords = groups.reduce((acc, g) => acc + g[2].length, 0);
                return (
                  <button
                    key={tk}
                    type="button"
                    onClick={() => setSelectedTopic(tk)}
                    className="sf-panel sf-press flex cursor-pointer flex-col justify-between rounded-2xl p-4 text-left hover:border-sky-400/45"
                  >
                    <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                      {label}
                    </h3>
                    <p className="font-mono-tabular mt-2 text-xs text-slate-500 dark:text-slate-400">
                      {totalWords} từ · {groups.length} nhóm
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: PRACTICE DRILLS (328 B2-filtered root sets) */}
      {tab === 'drills' && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Mỗi gốc từ một bộ câu trắc nghiệm giúp phân biệt các từ cùng gốc (tự lọc chỉ giữ câu hỏi mức B2 trở xuống).
            </p>
            <div className="w-full sm:w-72">
              <GlassInput
                size="md"
                type="search"
                value={drillQuery}
                onValueChange={setDrillQuery}
                start={<Search className="size-4 text-slate-400" aria-hidden="true" />}
                placeholder="Tìm gốc để luyện…"
                clearable
                clearLabel="Xóa bộ lọc bài tập"
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {pagedDrills.map((fk) => {
              const fam = index.families[fk];
              const prog = drillProgress[fk];
              const pct =
                prog && prog.total > 0 ? Math.round((prog.answered / prog.total) * 100) : 0;

              return (
                <button
                  key={fk}
                  type="button"
                  onClick={() => setActiveDrill(fk)}
                  className="sf-panel sf-press flex cursor-pointer flex-col gap-2 rounded-2xl p-4 text-left hover:border-sky-400/45"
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
                    <span className="font-mono-tabular shrink-0 text-xs font-medium text-sky-600 dark:text-sky-300">
                      {prog
                        ? prog.answered >= prog.total
                          ? `${prog.total - prog.wrongIndices.length}/${prog.total} đúng`
                          : `${prog.answered}/${prog.total} câu`
                        : `${fam.words.length} từ`}
                    </span>
                  </div>
                  {prog && prog.total > 0 && (
                    <div className="h-1 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                      <div
                        className="h-full origin-left rounded-full bg-emerald-400"
                        style={{ transform: `scaleX(${Math.max(0.03, pct / 100)})` }}
                      />
                    </div>
                  )}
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
