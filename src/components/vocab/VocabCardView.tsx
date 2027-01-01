'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Lightbulb,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
} from '@/components/liquid-glass';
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
  onSelectWord: (word: string | null) => void;
  onSelectFamily: (familyKey: string, word?: string | null) => void;
  onSelectTopic: (topicKey: string) => void;
  onStartDrill: (familyKey: string) => void;
  onBack: () => void;
}

const LEVEL_STYLES: Record<CefrLevel, string> = {
  A1: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  A2: 'bg-teal-500/15 text-teal-700 border-teal-500/30 dark:text-teal-300',
  B1: 'bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-300',
  B2: 'bg-indigo-500/15 text-indigo-700 border-indigo-500/30 dark:text-indigo-300',
};

function partBadgeStyle(part: WordPart): string {
  if (part.key === 'bound' || part.key === 'root' || part.key === 'free' || part.key === 'base') {
    return 'border-amber-500/35 bg-amber-500/14 text-amber-800 dark:text-amber-200';
  }
  if (part.key === 'suffix') {
    return 'border-emerald-500/35 bg-emerald-500/14 text-emerald-800 dark:text-emerald-200';
  }
  return 'border-sky-500/35 bg-sky-500/14 text-sky-800 dark:text-sky-200';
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
  onSelectWord,
  onSelectFamily,
  onSelectTopic,
  onStartDrill,
  onBack,
}: VocabCardViewProps) {
  const family = index.families[familyKey];
  const [pack, setPack] = useState<FamilyPackData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeGroupIdx, setActiveGroupIdx] = useState(0);
  const [activePart, setActivePart] = useState<WordPart | null>(null);
  const [showOrigin, setShowOrigin] = useState(false);

  // Ordered sequence: [null (root card), ...all B2-or-below words in family]
  const sequence = useMemo<(string | null)[]>(
    () => (family ? [null, ...family.words] : [null]),
    [family]
  );

  const currentPos = useMemo(() => {
    const idx = sequence.indexOf(selectedWord);
    return idx === -1 ? 0 : idx;
  }, [selectedWord, sequence]);

  // Sync active prefix group tab when word changes.
  useEffect(() => {
    if (!family || !selectedWord) return;
    const gIdx = family.groups.findIndex((g) => g.words.includes(selectedWord));
    if (gIdx !== -1) setActiveGroupIdx(gIdx);
  }, [family, selectedWord]);

  // Reset part popover & origin toggle when switching card.
  useEffect(() => {
    setActivePart(null);
    setShowOrigin(false);
  }, [familyKey, selectedWord]);

  // Load family pack details.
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

  // Keyboard navigation Left / Right between cards in family (instant, zero animation).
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

  const wordDetail = selectedWord && pack ? pack.words[selectedWord] : null;
  const wordMeta = selectedWord ? index.words[selectedWord] : null;
  const hasDrill = Object.hasOwn(index.drills, familyKey);
  const activeGroup = family.groups[activeGroupIdx] ?? family.groups[0];

  const usageNote =
    wordDetail?.use && typeof wordDetail.use === 'object' ? wordDetail.use.n?.[0] : undefined;
  const usagePatterns =
    wordDetail?.use && typeof wordDetail.use === 'object' ? wordDetail.use.p ?? [] : [];

  return (
    <div className="sf-enter mx-auto flex w-full max-w-4xl flex-col gap-4">
      {/* Top Action Row (40px md Liquid Glass discipline) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <GlassButton
            size="md"
            icon={<ArrowLeft aria-hidden="true" />}
            onClick={onBack}
          >
            Tất cả gốc từ
          </GlassButton>

          {selectedWord && (
            <GlassButton
              size="md"
              icon={<BookOpen aria-hidden="true" />}
              onClick={() => onSelectWord(null)}
            >
              Gốc {family.label}
            </GlassButton>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono-tabular rounded-full border border-slate-900/10 bg-slate-900/5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-white/6 dark:text-slate-200">
            {String(currentPos + 1).padStart(2, '0')} / {String(sequence.length).padStart(2, '0')}
          </span>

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

      {/* Main Card Surface */}
      <article className="sf-panel-strong rounded-3xl p-5 sm:p-7">
        {loading ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <span>Đang tải chi tiết họ từ {family.label}…</span>
          </div>
        ) : error ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm text-rose-600 dark:text-rose-300">{error}</p>
            <GlassButton size="sm" onClick={() => onSelectFamily(familyKey, selectedWord)}>
              Thử lại
            </GlassButton>
          </div>
        ) : !selectedWord ? (
          /* ROOT CARD VIEW */
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-amber-700 uppercase dark:text-amber-300">
                  Gốc từ · {family.words.length} từ B2 trở xuống
                </span>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                  {family.label}
                </h2>
                <p className="mt-1.5 text-lg font-medium text-sky-700 dark:text-sky-300">
                  {family.glossVi}
                  {family.glossEn && (
                    <span className="ml-2 text-sm font-normal text-slate-500 dark:text-slate-400">
                      ({family.glossEn})
                    </span>
                  )}
                </p>
              </div>
            </div>

            {pack?.root.explanation && (
              <p className="text-base leading-relaxed text-slate-700 dark:text-slate-200">
                {pack.root.explanation}
              </p>
            )}

            {/* Featured Examples (B2 and below only) */}
            {pack?.root.examples && pack.root.examples.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {pack.root.examples.map((ex) => {
                  const meta = index.words[ex];
                  return (
                    <button
                      key={ex}
                      type="button"
                      onClick={() =>
                        meta ? onSelectFamily(meta.f, ex) : onSelectWord(ex)
                      }
                      className="sf-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-900/10 bg-slate-900/5 px-3 py-1.5 text-sm font-medium text-slate-900 hover:border-sky-400/50 hover:bg-sky-500/10 dark:border-white/12 dark:bg-white/6 dark:text-white"
                    >
                      <span>{ex}</span>
                      {meta && (
                        <span className="font-mono-tabular text-[10px] text-slate-500 dark:text-slate-400">
                          {meta.l}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Origin / Etymology */}
            {(pack?.root.history || pack?.note) && (
              <div className="border-t border-slate-900/10 pt-4 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setShowOrigin((v) => !v)}
                  aria-expanded={showOrigin}
                  className="sf-press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-900/10 bg-slate-900/5 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-900/10 dark:border-white/12 dark:bg-white/8 dark:text-slate-200"
                >
                  <Sparkles className="size-3.5 text-amber-400" aria-hidden="true" />
                  <span>{showOrigin ? 'Ẩn nguồn gốc' : 'Xem nguồn gốc gốc từ'}</span>
                </button>
                {showOrigin && (
                  <p className="sf-enter mt-3 rounded-2xl border border-slate-900/8 bg-slate-900/4 p-4 text-sm leading-relaxed text-slate-700 dark:border-white/8 dark:bg-white/4 dark:text-slate-300">
                    {pack.root.history || pack.note}
                  </p>
                )}
              </div>
            )}
          </div>
        ) : wordDetail ? (
          /* WORD CARD VIEW */
          <div className="flex flex-col gap-5">
            {/* Badges: CEFR + POS + Topics */}
            <div className="flex flex-wrap items-center gap-2">
              {wordMeta && (
                <span
                  className={`font-mono-tabular inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${LEVEL_STYLES[wordMeta.l]}`}
                >
                  {wordMeta.l}
                </span>
              )}
              {wordDetail.s?.[0]?.pos && (
                <span className="font-mono-tabular rounded-full border border-slate-900/12 bg-slate-900/6 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:border-white/15 dark:bg-white/8 dark:text-slate-200">
                  {wordDetail.s[0].pos}
                </span>
              )}
              {wordMeta?.t.map((tk) => (
                <button
                  key={tk}
                  type="button"
                  onClick={() => onSelectTopic(tk)}
                  className="sf-press cursor-pointer rounded-full border border-slate-900/10 bg-slate-900/4 px-2.5 py-0.5 text-xs text-slate-600 hover:border-sky-400/50 hover:text-sky-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:text-sky-300"
                >
                  {index.topics[tk] || tk}
                </button>
              ))}
            </div>

            {/* Word Heading + UK / US Audio Pronunciation */}
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                {selectedWord}
              </h2>

              {(wordDetail.uk || wordDetail.us) && (
                <div className="flex flex-wrap items-center gap-2">
                  {wordDetail.uk && (
                    <GlassButton
                      size="sm"
                      icon={<Volume2 aria-hidden="true" />}
                      aria-label={`Nghe phát âm Anh-Anh ${wordDetail.uk}`}
                      onClick={() => playWordAudio(index, familyKey, selectedWord, 'UK')}
                    >
                      <span className="font-semibold">UK</span>{' '}
                      <span className="font-mono-tabular opacity-85">{wordDetail.uk}</span>
                    </GlassButton>
                  )}
                  {wordDetail.us && (
                    <GlassButton
                      size="sm"
                      icon={<Volume2 aria-hidden="true" />}
                      aria-label={`Nghe phát âm Anh-Mỹ ${wordDetail.us}`}
                      onClick={() => playWordAudio(index, familyKey, selectedWord, 'US')}
                    >
                      <span className="font-semibold">US</span>{' '}
                      <span className="font-mono-tabular opacity-85">{wordDetail.us}</span>
                    </GlassButton>
                  )}
                </div>
              )}
            </div>

            {/* Piece-by-Piece Root Dissection */}
            {wordDetail.parts && wordDetail.parts.length > 0 && (
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {wordDetail.parts.map((part, i) => (
                    <div key={`${part.text}-${i}`} className="flex items-center gap-1.5">
                      {i > 0 && (
                        <span className="text-xs font-bold text-slate-400" aria-hidden="true">
                          +
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setActivePart((cur) => (cur === part ? null : part))
                        }
                        className={`sf-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium ${partBadgeStyle(part)}`}
                      >
                        <span className="font-semibold">{part.text}</span>
                        {part.gloss && (
                          <span className="text-xs opacity-80">({part.gloss})</span>
                        )}
                      </button>
                    </div>
                  ))}
                </div>

                {activePart && (
                  <p className="sf-enter rounded-xl border border-slate-900/10 bg-slate-900/5 px-3.5 py-2 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-white/6 dark:text-slate-200">
                    <strong className="text-slate-950 dark:text-white">{activePart.text}</strong> là{' '}
                    {partRoleLabel(activePart).toLowerCase()}
                    {activePart.gloss ? ` mang nghĩa “${activePart.gloss}”` : ''}
                    {activePart.en ? ` (${activePart.en})` : ''}.
                  </p>
                )}
              </div>
            )}

            {/* Usage Tip & Spelling Note */}
            {(usageNote || wordDetail.spelling) && (
              <div className="flex flex-col gap-1 rounded-2xl border border-sky-500/20 bg-sky-500/8 px-4 py-3 text-xs leading-relaxed text-sky-900 dark:text-sky-200">
                {usageNote && <p>{usageNote}</p>}
                {wordDetail.spelling && <p className="opacity-90">{wordDetail.spelling}</p>}
              </div>
            )}

            {/* All Senses (Vietnamese + English + Examples) */}
            {wordDetail.s && wordDetail.s.length > 0 && (
              <ol className="flex flex-col gap-3">
                {wordDetail.s.map((sense, i) => (
                  <li
                    key={i}
                    className="rounded-2xl border border-slate-900/8 bg-slate-900/[0.03] p-4 dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <div className="flex flex-wrap items-baseline gap-2">
                      {sense.pos && (
                        <span className="font-mono-tabular rounded bg-slate-900/8 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                          {sense.pos}
                        </span>
                      )}
                      <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                        {sense.vi}
                      </h3>
                    </div>
                    {sense.en && (
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        {sense.en}
                      </p>
                    )}
                    {sense.ex && (
                      <p className="mt-2.5 border-l-2 border-sky-400/60 pl-3 text-sm italic text-slate-700 dark:text-slate-200">
                        {sense.ex}
                      </p>
                    )}
                    {sense.long && (
                      <div className="mt-2 border-l-2 border-indigo-400/50 pl-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        <p className="italic">{sense.long[0]}</p>
                        <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                          {sense.long[1]}
                        </p>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            )}

            {/* Why It Means This (Bridge) */}
            {wordDetail.bridge && (
              <div className="rounded-2xl border border-amber-500/25 bg-amber-500/8 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-amber-700 uppercase dark:text-amber-300">
                  <Lightbulb className="size-3.5" aria-hidden="true" />
                  <span>Vì sao từ mang nghĩa này</span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {wordDetail.bridge}
                </p>
              </div>
            )}

            {/* Collocations, Patterns, & Extra Senses */}
            {((wordDetail.phrases && wordDetail.phrases.length > 0) ||
              usagePatterns.length > 0 ||
              (wordDetail.more && wordDetail.more.length > 0)) && (
              <div className="flex flex-col gap-3 border-t border-slate-900/10 pt-4 dark:border-white/10">
                {usagePatterns.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                      Cấu trúc hay dùng
                    </h4>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {usagePatterns.map((pat, i) => (
                        <span
                          key={i}
                          className="rounded-lg border border-slate-900/10 bg-slate-900/5 px-2.5 py-1 text-xs font-medium text-slate-800 dark:border-white/10 dark:bg-white/6 dark:text-slate-200"
                        >
                          {pat.replace(/~/g, selectedWord)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {wordDetail.phrases && wordDetail.phrases.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                      Cụm từ thông dụng
                    </h4>
                    <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {wordDetail.phrases.map(([enPhrase, viPhrase], i) => (
                        <li
                          key={i}
                          className="rounded-xl border border-slate-900/8 bg-slate-900/[0.03] px-3 py-2 text-xs dark:border-white/10 dark:bg-white/[0.03]"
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

                {wordDetail.more && wordDetail.more.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                      Nghĩa mở rộng
                    </h4>
                    <ul className="mt-1.5 flex flex-col gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                      {wordDetail.more.map(([pos, vi, en], i) => (
                        <li key={i} className="flex flex-wrap items-baseline gap-1.5">
                          <span className="font-mono-tabular rounded bg-slate-900/8 px-1.5 py-0.5 text-[10px] font-semibold dark:bg-white/10">
                            {pos}
                          </span>
                          <span className="font-medium text-slate-900 dark:text-white">{vi}</span>
                          {en && <span className="text-slate-500 dark:text-slate-400">— {en}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-500">Không tìm thấy chi tiết cho từ này.</p>
        )}
      </article>

      {/* Bottom Step Navigation + Prefix Group Tabs */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-center">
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

        {/* Prefix Group Tabs + B2-and-below Word Chips */}
        <div className="sf-panel rounded-2xl p-4">
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-900/10 pb-3 dark:border-white/10">
            {family.groups.map((g, idx) => {
              const isActive = idx === activeGroupIdx;
              return (
                <button
                  key={`${g.form}-${idx}`}
                  type="button"
                  onClick={() => setActiveGroupIdx(idx)}
                  aria-pressed={isActive}
                  className={[
                    'sf-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold',
                    isActive
                      ? 'bg-sky-500/18 text-sky-700 ring-1 ring-sky-400/45 dark:text-sky-200'
                      : 'bg-slate-900/5 text-slate-600 hover:bg-slate-900/10 dark:bg-white/6 dark:text-slate-300 dark:hover:bg-white/12',
                  ].join(' ')}
                >
                  <span>{g.form}</span>
                  <span className="font-mono-tabular opacity-70">{g.words.length}</span>
                </button>
              );
            })}
          </div>

          {activeGroup && (
            <div className="mt-3 flex flex-wrap gap-2">
              {activeGroup.words.map((w) => {
                const isSelected = w === selectedWord;
                const lv = index.words[w]?.l;
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() => onSelectWord(w)}
                    aria-current={isSelected ? 'page' : undefined}
                    className={[
                      'sf-press inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium',
                      isSelected
                        ? 'border-sky-400 bg-sky-500/20 text-slate-950 shadow-sm dark:text-white'
                        : 'border-slate-900/10 bg-slate-900/[0.03] text-slate-800 hover:border-sky-400/40 hover:bg-sky-500/10 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-100',
                    ].join(' ')}
                  >
                    <span>{w}</span>
                    {lv && (
                      <span className="font-mono-tabular text-[10px] font-semibold opacity-65">
                        {lv}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
