'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Lightbulb,
  Mic,
  Pin,
  SlidersHorizontal,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
} from '@/components/liquid-glass';
import { toast } from '@/components/liquid-glass/glass-toast';
import { compareShadowing, type ShadowingScore } from '@/lib/scoring';
import { getTinyAsrClient, type AsrProgress } from '@/lib/tinyasr';
import type { LearningState, WordMasteryStatus } from '@/lib/learning-path';
import type { RootStory } from '@/lib/stories';
import {
  loadFamilyPack,
  playWordAudio,
  type CefrLevel,
  type FamilyPackData,
  type VocabIndex,
  type WordPart,
} from '@/lib/vocab';

interface VocabCardViewProps {
  index: VocabIndex;
  familyKey: string;
  selectedWord: string | null; // null => root card
  learningState: LearningState;
  story?: RootStory;
  onSelectWord: (word: string | null) => void;
  onSelectFamily: (familyKey: string, word?: string | null) => void;
  onSelectTopic: (topicKey: string) => void;
  onStartDrill: (familyKey: string) => void;
  onRateWord: (word: string, rating: WordMasteryStatus, spoke?: boolean) => void;
  onTogglePin: (familyKey: string) => void;
  onOpenStory: (story: RootStory) => void;
  onBack: () => void;
}

const LEVEL_BADGE: Record<CefrLevel, string> = {
  A1: 'border-emerald-400/45 bg-emerald-400/18 text-emerald-900 dark:text-emerald-200',
  A2: 'border-teal-400/45 bg-teal-400/18 text-teal-900 dark:text-teal-200',
  B1: 'border-sky-400/45 bg-sky-400/18 text-sky-900 dark:text-sky-200',
  B2: 'border-indigo-400/45 bg-indigo-400/18 text-indigo-900 dark:text-indigo-200',
};

const GRAMMAR_LABELS: Record<string, string> = {
  C: 'Đếm được',
  U: 'Không đếm được',
  CU: 'Đếm được & không đếm được',
  T: 'Ngoại động từ',
  I: 'Nội động từ',
  TI: 'Ngoại & nội động từ',
};

const PREFIX_DOT_COLORS = [
  'bg-sky-400',
  'bg-amber-400',
  'bg-emerald-400',
  'bg-violet-400',
  'bg-rose-400',
  'bg-cyan-400',
];

function partChipStyle(part: WordPart): string {
  if (part.key === 'bound' || part.key === 'root' || part.key === 'free' || part.key === 'base') {
    return 'border-amber-400/45 bg-amber-400/18 text-amber-950 dark:text-amber-100';
  }
  if (part.key === 'suffix') {
    return 'border-emerald-400/40 bg-emerald-400/16 text-emerald-950 dark:text-emerald-100';
  }
  return 'border-sky-400/40 bg-sky-400/16 text-sky-950 dark:text-sky-100';
}

function partRoleLabel(part: WordPart): string {
  if (part.key === 'prefix') return 'Tiền tố';
  if (part.key === 'suffix') return 'Hậu tố';
  if (part.key === 'bound' || part.key === 'root') return 'Gốc từ';
  if (part.key === 'free' || part.key === 'base') return 'Từ cơ sở';
  return 'Thành tố';
}

export function VocabCardView({
  index,
  familyKey,
  selectedWord,
  learningState,
  story,
  onSelectWord,
  onSelectFamily,
  onSelectTopic,
  onStartDrill,
  onRateWord,
  onTogglePin,
  onOpenStory,
  onBack,
}: VocabCardViewProps) {
  const family = index.families[familyKey];
  const asr = useMemo(() => getTinyAsrClient(), []);

  const [pack, setPack] = useState<FamilyPackData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeGroupIdx, setActiveGroupIdx] = useState(0);
  const [activePart, setActivePart] = useState<WordPart | null>(null);
  const [showOrigin, setShowOrigin] = useState(false);
  const [openDrawerPanel, setOpenDrawerPanel] = useState<'none' | 'why' | 'usage'>('none');
  const [showAllSenses, setShowAllSenses] = useState(false);

  // Compact TinyASR speak-the-example state on Word Card
  const [isRecording, setIsRecording] = useState(false);
  const [asrProgress, setAsrProgress] = useState<AsrProgress | null>(null);
  const [spokeScore, setSpokeScore] = useState<ShadowingScore | null>(null);
  const [didSpeakWord, setDidSpeakWord] = useState(false);

  const sequence = useMemo<(string | null)[]>(
    () => (family ? [null, ...family.words] : [null]),
    [family]
  );

  const currentPos = useMemo(() => {
    const idx = sequence.indexOf(selectedWord);
    return idx === -1 ? 0 : idx;
  }, [selectedWord, sequence]);

  useEffect(() => {
    if (!family || !selectedWord) return;
    const gIdx = family.groups.findIndex((g) => g.words.includes(selectedWord));
    if (gIdx !== -1) setActiveGroupIdx(gIdx);
  }, [family, selectedWord]);

  useEffect(() => {
    setActivePart(null);
    setShowOrigin(false);
    setOpenDrawerPanel('none');
    setShowAllSenses(false);
    setSpokeScore(null);
    setDidSpeakWord(false);
    if (asr.isRecording()) {
      asr.stopRecording().catch(() => {});
      setIsRecording(false);
    }
  }, [asr, familyKey, selectedWord]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    loadFamilyPack(index, familyKey)
      .then((data) => {
        if (!cancelled) {
          setPack(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu chi tiết');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [familyKey, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowLeft' && currentPos > 0) {
        e.preventDefault();
        onSelectWord(sequence[currentPos - 1]);
      } else if (e.key === 'ArrowRight' && currentPos < sequence.length - 1) {
        e.preventDefault();
        onSelectWord(sequence[currentPos + 1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentPos, onSelectWord, sequence]);

  if (!family) return null;

  const isPinned = learningState.pinnedRoots.includes(familyKey);
  const wordDetail = selectedWord && pack ? pack.words[selectedWord] : null;
  const wordMeta = selectedWord ? index.words[selectedWord] : null;
  const currentMastery = selectedWord ? learningState.words[selectedWord]?.status : undefined;
  const hasDrill = Object.hasOwn(index.drills, familyKey);
  const activeGroup = family.groups[activeGroupIdx] ?? family.groups[0];

  const useObj =
    wordDetail?.use && typeof wordDetail.use === 'object' ? wordDetail.use : undefined;
  const usageNote = useObj?.n?.[0];
  const usagePatterns = useObj?.p ?? [];
  const usageKinds = useObj?.k ?? [];
  const usageForms = useObj?.f ?? [];
  const usageSyns = useObj?.s ?? [];
  const usageConfuse = useObj?.x ?? [];

  const hasUsageSection =
    usagePatterns.length > 0 ||
    usageKinds.length > 0 ||
    usageForms.length > 0 ||
    usageSyns.length > 0 ||
    usageConfuse.length > 0 ||
    Boolean(wordDetail?.phrases?.length) ||
    Boolean(wordDetail?.more?.length);

  const visibleSenses =
    wordDetail?.s && wordDetail.s.length > 0
      ? showAllSenses
        ? wordDetail.s
        : [wordDetail.s[0]]
      : [];

  const speakTarget = wordDetail?.s?.[0]?.ex || selectedWord || '';

  const handleToggleSpeak = async () => {
    if (!speakTarget || !selectedWord) return;
    if (isRecording) {
      setIsRecording(false);
      const res = await asr.stopRecording();
      if (res.audioUrl) URL.revokeObjectURL(res.audioUrl);
      const spoken = res.finalText.trim();
      if (!spoken) {
        toast('Chưa nghe rõ giọng nói');
        return;
      }
      setSpokeScore(compareShadowing(speakTarget, spoken));
      setDidSpeakWord(true);
      return;
    }

    try {
      await asr.ensureReady((p) => setAsrProgress(p));
      setSpokeScore(null);
      await asr.startRecording({
        onTranscript: () => {},
        onError: (msg) => toast('Lỗi micro', { description: msg }),
      });
      setIsRecording(true);
    } catch (err) {
      toast('Không mở được micro', {
        description: err instanceof Error ? err.message : 'Hãy cấp quyền micro cho trình duyệt.',
      });
    }
  };

  return (
    <div className="sf-enter mx-auto flex w-full max-w-4xl flex-col gap-4">
      {/* Top Action Row (40px md Liquid Glass row) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <GlassButton
            size="md"
            icon={<ArrowLeft aria-hidden="true" />}
            onClick={selectedWord ? () => onSelectWord(null) : onBack}
          >
            {selectedWord ? `Gốc ${family.label}` : 'Quay lại'}
          </GlassButton>

          {selectedWord && (
            <GlassButton size="md" icon={<BookOpen aria-hidden="true" />} onClick={onBack}>
              Danh sách
            </GlassButton>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <GlassButton
            size="md"
            material={isPinned ? 'tinted' : 'clear'}
            className={isPinned ? 'bg-amber-500/85 text-slate-950' : ''}
            aria-label={isPinned ? 'Bỏ ghim gốc từ này' : 'Ghim gốc từ vào lộ trình'}
            icon={<Pin aria-hidden="true" />}
            onClick={() => onTogglePin(familyKey)}
          >
            {isPinned ? 'Đã ghim' : 'Ghim'}
          </GlassButton>

          {story && (
            <GlassButton
              size="md"
              material="tinted"
              className="bg-amber-500/80 text-slate-950 dark:bg-amber-400/25 dark:text-amber-100"
              icon={<Sparkles aria-hidden="true" />}
              onClick={() => onOpenStory(story)}
            >
              Story
            </GlassButton>
          )}

          {hasDrill && (
            <GlassButton
              size="md"
              material="tinted"
              className="bg-sky-500 text-white"
              icon={<ClipboardCheck aria-hidden="true" />}
              onClick={() => onStartDrill(familyKey)}
            >
              Luyện bài tập
            </GlassButton>
          )}
        </div>
      </div>

      {/* Aurora Specular Hero Crystal Card (matching mockup #1) */}
      <article className="sf-hero-glass px-5 py-7 sm:px-10 sm:py-9">
        {/* Top Corner Metadata: Pill Badge left + Position Counter right */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedWord && wordMeta ? (
              <span
                className={`font-mono-tabular inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${LEVEL_BADGE[wordMeta.l]}`}
              >
                {wordMeta.l}
              </span>
            ) : (
              <span className="rounded-full border border-amber-400/45 bg-amber-400/18 px-3 py-0.5 text-[11px] font-bold tracking-wider text-amber-800 uppercase shadow-[0_0_18px_-4px_rgba(251,191,36,0.5)] dark:text-amber-200">
                Gốc từ
              </span>
            )}
            {selectedWord &&
              wordMeta?.t.slice(0, 3).map((tk) => (
                <button
                  key={tk}
                  type="button"
                  onClick={() => onSelectTopic(tk)}
                  className="sf-dot-pill sf-press cursor-pointer px-2.5 py-0.5 text-[11px] font-medium text-slate-700 hover:border-sky-400/40 dark:text-slate-200"
                >
                  {index.topics[tk] || tk}
                </button>
              ))}
          </div>

          <span className="font-mono-tabular text-xs font-semibold text-slate-600 dark:text-slate-300/85">
            {String(currentPos + 1).padStart(2, '0')} / {String(sequence.length).padStart(2, '0')}
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-[220px] items-center justify-center text-sm text-slate-700 dark:text-slate-300">
            Đang mở họ từ {family.label}…
          </div>
        ) : error ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm text-rose-700 dark:text-rose-300">{error}</p>
            <GlassButton size="sm" onClick={() => onSelectFamily(familyKey, selectedWord)}>
              Thử lại
            </GlassButton>
          </div>
        ) : !selectedWord ? (
          /* ROOT HERO CARD (Mockup #1) */
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
            <div>
              <h2 className="text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
                {family.label}
              </h2>
              <p className="mt-2 text-xl font-semibold text-amber-700 dark:text-amber-300">
                {family.glossVi}
                {family.glossEn && (
                  <span className="ml-2 text-base font-normal text-slate-600 dark:text-slate-300/85">
                    · {family.glossEn}
                  </span>
                )}
              </p>
            </div>

            {pack?.root.explanation && (
              <p className="max-w-xl text-base leading-relaxed text-slate-700 dark:text-slate-200/95">
                {pack.root.explanation}
              </p>
            )}

            {pack?.root.examples && pack.root.examples.length > 0 && (
              <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                {pack.root.examples.map((ex) => {
                  const meta = index.words[ex];
                  return (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => (meta ? onSelectFamily(meta.f, ex) : onSelectWord(ex))}
                      className="sf-dot-pill sf-press inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold text-slate-900 hover:border-sky-400/50 dark:text-white"
                    >
                      <span>{ex}</span>
                      {meta && (
                        <span className="font-mono-tabular text-[10px] opacity-65">{meta.l}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : wordDetail ? (
          /* WORD HERO CARD */
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
            <div className="flex items-center justify-center gap-2.5">
              <h2 className="text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
                {selectedWord}
              </h2>
              {wordDetail.s?.[0]?.pos && (
                <span className="font-mono-tabular sf-dot-pill px-2 py-0.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                  {wordDetail.s[0].pos}
                </span>
              )}
            </div>

            {/* UK & US Pronunciation */}
            {(wordDetail.uk || wordDetail.us) && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {wordDetail.uk && (
                  <button
                    type="button"
                    onClick={() => playWordAudio(index, familyKey, selectedWord, 'UK')}
                    aria-label={`Nghe phát âm Anh-Anh ${wordDetail.uk}`}
                    className="sf-dot-pill sf-press inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-slate-900 dark:text-slate-100"
                  >
                    <strong>UK</strong>
                    <span className="font-mono-tabular">{wordDetail.uk}</span>
                    <Volume2 className="size-3.5 text-sky-500 dark:text-sky-300" aria-hidden="true" />
                  </button>
                )}
                {wordDetail.us && (
                  <button
                    type="button"
                    onClick={() => playWordAudio(index, familyKey, selectedWord, 'US')}
                    aria-label={`Nghe phát âm Anh-Mỹ ${wordDetail.us}`}
                    className="sf-dot-pill sf-press inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-slate-900 dark:text-slate-100"
                  >
                    <strong>US</strong>
                    <span className="font-mono-tabular">{wordDetail.us}</span>
                    <Volume2 className="size-3.5 text-sky-500 dark:text-sky-300" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            {/* Piece-by-Piece Root Breakdown */}
            {wordDetail.parts && wordDetail.parts.length > 0 && (
              <div className="flex flex-col items-center gap-2">
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {wordDetail.parts.map((part, i) => (
                    <div key={`${part.text}-${i}`} className="flex items-center gap-1.5">
                      {i > 0 && (
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          +
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setActivePart((cur) => (cur === part ? null : part))}
                        className={`sf-press inline-flex cursor-pointer items-center gap-1 rounded-xl border px-3 py-1.5 text-sm font-semibold ${partChipStyle(part)}`}
                      >
                        <span>{part.text}</span>
                        {part.gloss && <span className="font-normal opacity-85">({part.gloss})</span>}
                      </button>
                    </div>
                  ))}
                </div>
                {activePart && (
                  <p className="sf-enter rounded-xl border border-slate-900/12 bg-white/65 px-3.5 py-1.5 text-xs text-slate-800 dark:border-white/15 dark:bg-slate-950/60 dark:text-slate-200">
                    <strong>{activePart.text}</strong> là {partRoleLabel(activePart).toLowerCase()}
                    {activePart.gloss ? ` mang nghĩa “${activePart.gloss}”` : ''}
                    {activePart.en ? ` (${activePart.en})` : ''}.
                  </p>
                )}
              </div>
            )}

            {(usageNote || wordDetail.spelling) && (
              <p className="max-w-lg text-xs leading-relaxed text-slate-600 dark:text-sky-200/90">
                {[usageNote, wordDetail.spelling].filter(Boolean).join(' · ')}
              </p>
            )}

            {/* Meanings */}
            {visibleSenses.length > 0 && (
              <div className="mt-1 flex w-full flex-col gap-3">
                {visibleSenses.map((sense, idx) => (
                  <div
                    key={idx}
                    className={
                      visibleSenses.length > 1
                        ? 'rounded-2xl border border-slate-900/10 bg-white/45 p-4 text-left dark:border-white/12 dark:bg-slate-950/35'
                        : 'flex flex-col items-center gap-2'
                    }
                  >
                    <p className="text-lg font-semibold text-slate-950 sm:text-xl dark:text-white">
                      {visibleSenses.length > 1 && sense.pos && (
                        <span className="font-mono-tabular mr-2 rounded bg-slate-900/10 px-1.5 py-0.5 text-xs dark:bg-white/15">
                          {sense.pos}
                        </span>
                      )}
                      {sense.vi}
                    </p>
                    {sense.en && (
                      <p className="text-sm text-slate-600 dark:text-slate-300">{sense.en}</p>
                    )}
                    {sense.ex && (
                      <p className="flex flex-wrap items-center justify-center gap-2 text-sm italic text-slate-700 dark:text-slate-200">
                        <span className="not-italic sf-dot-pill rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                          Ví dụ
                        </span>
                        <span>{sense.ex}</span>
                      </p>
                    )}
                    {sense.long && showAllSenses && (
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        <span className="italic">{sense.long[0]}</span> — {sense.long[1]}
                      </p>
                    )}
                  </div>
                ))}

                {wordDetail.s && wordDetail.s.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowAllSenses((v) => !v)}
                    className="mx-auto inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                  >
                    <span>
                      {showAllSenses ? 'Thu gọn nghĩa' : `Xem đủ ${wordDetail.s.length} nghĩa`}
                    </span>
                    <ChevronDown
                      className={`size-3.5 transition-transform duration-200 ${showAllSenses ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                )}
              </div>
            )}

            {/* Compact TinyASR Speak-Example + 1-Tap Mastery Row */}
            <div className="mt-2 flex w-full flex-col items-center gap-3 border-t border-slate-900/10 pt-4 dark:border-white/12">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <GlassButton
                  size="sm"
                  material="tinted"
                  className={
                    isRecording
                      ? 'bg-rose-500 text-white'
                      : 'bg-sky-500/85 text-white dark:bg-sky-500/35 dark:text-sky-100'
                  }
                  icon={isRecording ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
                  onClick={handleToggleSpeak}
                >
                  {isRecording
                    ? 'Dừng & Chấm'
                    : asrProgress?.phase === 'downloading'
                      ? `Tải TinyASR ${asrProgress.percent}%`
                      : 'Nói thử câu ví dụ'}
                </GlassButton>

                {spokeScore && (
                  <span className="font-mono-tabular rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-200">
                    Khớp {spokeScore.score}% ({spokeScore.correctCount}/{spokeScore.totalCount})
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {(
                  [
                    {
                      id: 'learning' as const,
                      label: 'Chưa nhớ',
                      activeCls: 'border-rose-400/70 bg-rose-500/25 text-rose-900 dark:text-rose-100',
                    },
                    {
                      id: 'familiar' as const,
                      label: 'Đang nhớ',
                      activeCls:
                        'border-amber-400/70 bg-amber-400/25 text-amber-950 dark:text-amber-100',
                    },
                    {
                      id: 'mastered' as const,
                      label: 'Đã thuộc',
                      activeCls:
                        'border-emerald-400/70 bg-emerald-500/25 text-emerald-950 dark:text-emerald-100',
                    },
                  ] as const
                ).map((opt) => {
                  const active = currentMastery === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onRateWord(selectedWord, opt.id, didSpeakWord)}
                      className={[
                        'sf-press cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold',
                        active
                          ? opt.activeCls
                          : 'border-slate-900/12 bg-white/50 text-slate-700 hover:bg-white/80 dark:border-white/15 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/10',
                      ].join(' ')}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}
      </article>

      {/* Contextual Action Buttons right below card (Origin / Why / Usage) + Prev/Next */}
      <div className="flex flex-col items-center gap-3">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {!selectedWord && (pack?.root.history || pack?.note) && (
            <GlassButton
              size="md"
              material="tinted"
              className="bg-slate-900 text-white dark:bg-sky-500/30 dark:text-white"
              icon={<Sparkles aria-hidden="true" />}
              onClick={() => setShowOrigin((v) => !v)}
            >
              Nguồn gốc
            </GlassButton>
          )}

          {selectedWord && wordDetail?.bridge && (
            <GlassButton
              size="md"
              material="tinted"
              className={
                openDrawerPanel === 'why'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 text-white dark:bg-sky-500/30 dark:text-white'
              }
              icon={<Lightbulb aria-hidden="true" />}
              onClick={() => setOpenDrawerPanel((p) => (p === 'why' ? 'none' : 'why'))}
            >
              Vì sao mang nghĩa này
            </GlassButton>
          )}

          {selectedWord && hasUsageSection && (
            <GlassButton
              size="md"
              material="tinted"
              className={
                openDrawerPanel === 'usage'
                  ? 'bg-sky-500 text-white'
                  : 'bg-slate-900 text-white dark:bg-indigo-500/30 dark:text-white'
              }
              icon={<SlidersHorizontal aria-hidden="true" />}
              onClick={() => setOpenDrawerPanel((p) => (p === 'usage' ? 'none' : 'usage'))}
            >
              Cách dùng
            </GlassButton>
          )}
        </div>

        {!selectedWord && showOrigin && (pack?.root.history || pack?.note) && (
          <div className="sf-panel-strong sf-enter w-full max-w-2xl rounded-2xl p-5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            {pack.root.history || pack.note}
          </div>
        )}

        {selectedWord && openDrawerPanel === 'why' && wordDetail?.bridge && (
          <div className="sf-panel-strong sf-enter w-full max-w-2xl rounded-2xl p-5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            {wordDetail.bridge}
          </div>
        )}

        {selectedWord && openDrawerPanel === 'usage' && wordDetail && (
          <div className="sf-panel-strong sf-enter flex w-full max-w-2xl flex-col gap-4 rounded-2xl p-5 text-left text-xs">
            {usageKinds.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {usageKinds.map((k, i) => (
                  <span
                    key={i}
                    className="rounded-full border border-sky-400/30 bg-sky-500/12 px-2.5 py-1 font-medium text-sky-800 dark:text-sky-200"
                  >
                    {GRAMMAR_LABELS[k] || k}
                  </span>
                ))}
              </div>
            )}

            {usageForms.length > 0 && (
              <div>
                <h4 className="font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  Dạng từ
                </h4>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {usageForms.flat().map((f, i) => (
                    <span
                      key={i}
                      className="rounded-lg border border-slate-900/10 bg-slate-900/5 px-2.5 py-1 font-medium text-slate-800 dark:border-white/10 dark:bg-white/6 dark:text-slate-200"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {usagePatterns.length > 0 && (
              <div>
                <h4 className="font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  Cấu trúc hay dùng
                </h4>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {usagePatterns.map((pat, i) => (
                    <span
                      key={i}
                      className="rounded-lg border border-slate-900/10 bg-slate-900/5 px-2.5 py-1 font-medium text-slate-800 dark:border-white/10 dark:bg-white/6 dark:text-slate-200"
                    >
                      {pat.replace(/~/g, selectedWord)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {wordDetail.phrases && wordDetail.phrases.length > 0 && (
              <div>
                <h4 className="font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  Cụm từ thông dụng
                </h4>
                <ul className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {wordDetail.phrases.map(([enPhrase, viPhrase], i) => (
                    <li
                      key={i}
                      className="rounded-xl border border-slate-900/8 bg-slate-900/[0.03] px-3 py-2 dark:border-white/10 dark:bg-white/[0.04]"
                    >
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {enPhrase}
                      </span>
                      <span className="mt-0.5 block text-slate-600 dark:text-slate-400">
                        {viPhrase}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {usageSyns.length > 0 && (
              <div>
                <h4 className="font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  Từ liên quan / Gần nghĩa
                </h4>
                <ul className="mt-1.5 flex flex-col gap-1 text-slate-700 dark:text-slate-300">
                  {usageSyns.map((pair, i) => (
                    <li key={i}>
                      <strong className="text-slate-950 dark:text-white">{pair[0]}</strong>
                      {pair[1] ? ` — ${pair[1]}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {usageConfuse.length > 0 && (
              <div>
                <h4 className="font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  Dễ nhầm lẫn
                </h4>
                <ul className="mt-1.5 flex flex-col gap-1 text-slate-700 dark:text-slate-300">
                  {usageConfuse.map((pair, i) => (
                    <li key={i}>
                      <strong className="text-slate-950 dark:text-white">{pair[0]}</strong>
                      {pair[1] ? ` — ${pair[1]}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {wordDetail.more && wordDetail.more.length > 0 && (
              <div>
                <h4 className="font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  Nghĩa mở rộng
                </h4>
                <ul className="mt-1.5 flex flex-col gap-1 text-slate-700 dark:text-slate-300">
                  {wordDetail.more.map(([pos, vi, en], i) => (
                    <li key={i}>
                      <span className="font-mono-tabular mr-1.5 rounded bg-slate-900/10 px-1.5 py-0.5 text-[10px] font-semibold dark:bg-white/12">
                        {pos}
                      </span>
                      <strong className="text-slate-950 dark:text-white">{vi}</strong>
                      {en ? ` — ${en}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Back / Next Step Controls */}
        <GlassButtonGroup size="md" tempo="quick" aria-label="Chuyển thẻ trong họ từ">
          <GlassButtonGroupItem
            disabled={currentPos <= 0}
            onClick={() => onSelectWord(sequence[currentPos - 1])}
          >
            <ChevronLeft className="mr-1" aria-hidden="true" />
            <span>Trước</span>
          </GlassButtonGroupItem>
          <GlassButtonGroupItem
            disabled={currentPos >= sequence.length - 1}
            onClick={() => onSelectWord(sequence[currentPos + 1])}
          >
            <span>Tiếp</span>
            <ChevronRight className="ml-1" aria-hidden="true" />
          </GlassButtonGroupItem>
        </GlassButtonGroup>
      </div>

      {/* Floating Dot-Accented Prefix Pills + Rounded Crystal Word Tray (Mockup #1) */}
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 pt-2">
        <div
          role="tablist"
          aria-label="Các từ cùng họ theo tiền tố"
          className="flex flex-wrap items-center gap-2"
        >
          {family.groups.map((g, idx) => {
            const isActive = idx === activeGroupIdx;
            const dotCls = PREFIX_DOT_COLORS[idx % PREFIX_DOT_COLORS.length];
            return (
              <button
                key={`${g.form}-${idx}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-active={isActive}
                onClick={() => setActiveGroupIdx(idx)}
                className="sf-dot-pill sf-press inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                <span className={`size-1.5 shrink-0 rounded-full ${dotCls}`} aria-hidden="true" />
                <span>{g.form}</span>
                <span className="font-mono-tabular text-[11px] opacity-65">{g.words.length}</span>
              </button>
            );
          })}
        </div>

        {activeGroup && (
          <div role="tabpanel" className="sf-glass-card rounded-2xl p-4">
            <div className="flex flex-wrap gap-2">
              {activeGroup.words.map((w) => {
                const isSelected = w === selectedWord;
                const lv = index.words[w]?.l;
                const status = learningState.words[w]?.status;
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() => onSelectWord(w)}
                    aria-current={isSelected ? 'page' : undefined}
                    className={[
                      'sf-dot-pill sf-press inline-flex cursor-pointer items-center gap-2 px-3.5 py-2 text-sm font-semibold text-slate-900 dark:text-slate-100',
                      isSelected
                        ? 'border-sky-400 bg-sky-500/22 ring-1 ring-sky-300/60 dark:text-white'
                        : 'hover:border-sky-400/40',
                    ].join(' ')}
                  >
                    {status === 'mastered' && (
                      <span
                        className="size-1.5 rounded-full bg-emerald-400"
                        aria-label="Đã thuộc"
                      />
                    )}
                    {status === 'familiar' && (
                      <span
                        className="size-1.5 rounded-full bg-amber-400"
                        aria-label="Đang nhớ"
                      />
                    )}
                    <span>{w}</span>
                    {lv && (
                      <span className="font-mono-tabular text-[10px] font-semibold opacity-60">
                        {lv}
                      </span>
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
