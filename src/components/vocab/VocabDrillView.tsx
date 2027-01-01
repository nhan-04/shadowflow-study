'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import {
  loadDrillProgress,
  loadDrillQuestions,
  loadFamilyPack,
  saveDrillProgress,
  type FamilyPackData,
  type FilteredDrillQuestion,
  type VocabIndex,
} from '@/lib/vocab';

interface VocabDrillViewProps {
  index: VocabIndex;
  familyKey: string;
  onBack: () => void;
  onOpenWord: (familyKey: string, word: string) => void;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function VocabDrillView({
  index,
  familyKey,
  onBack,
  onOpenWord,
}: VocabDrillViewProps) {
  const family = index.families[familyKey];
  const [questions, setQuestions] = useState<FilteredDrillQuestion[]>([]);
  const [pack, setPack] = useState<FamilyPackData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [queue, setQueue] = useState<number[]>([]);
  const [cursor, setCursor] = useState(0);
  const [wrongIndices, setWrongIndices] = useState<number[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [redoMode, setRedoMode] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPicked(null);

    Promise.all([loadDrillQuestions(index, familyKey), loadFamilyPack(index, familyKey)])
      .then(([qs, familyPack]) => {
        if (cancelled) return;
        setQuestions(qs);
        setPack(familyPack);

        const saved = loadDrillProgress()[familyKey];
        if (saved && saved.total === qs.length && saved.answered > 0 && saved.answered < qs.length) {
          setQueue(qs.map((_, i) => i).slice(saved.answered));
          setWrongIndices(saved.wrongIndices);
          setCursor(0);
        } else {
          setQueue(qs.map((_, i) => i));
          setWrongIndices([]);
          setCursor(0);
        }
        setRedoMode(false);
        setLoading(false);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không thể tải bài tập');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [familyKey, index]);

  const currentQuestion =
    cursor < queue.length ? questions[queue[cursor]] : null;

  const choices = useMemo(() => {
    if (!currentQuestion) return [];
    const targetSurface = currentQuestion.kind === 2 ? currentQuestion.word : currentQuestion.form;
    return shuffleArray<[string, string]>([
      [currentQuestion.word, targetSurface],
      ...currentQuestion.distractors,
    ]);
  }, [currentQuestion]);

  if (!family) return null;

  const persistProgress = (answeredCount: number, nextWrong: number[], total: number) => {
    const all = loadDrillProgress();
    all[familyKey] = {
      answered: answeredCount,
      wrongIndices: nextWrong,
      total,
      updatedAt: Date.now(),
    };
    saveDrillProgress(all);
  };

  const handlePick = (wordKey: string) => {
    if (!currentQuestion || picked) return;
    const qIdx = queue[cursor];
    const isRight = wordKey === currentQuestion.word;
    const nextWrong = isRight
      ? wrongIndices.filter((x) => x !== qIdx)
      : wrongIndices.includes(qIdx)
        ? wrongIndices
        : [...wrongIndices, qIdx];

    setPicked(wordKey);
    setWrongIndices(nextWrong);
    persistProgress(redoMode ? questions.length : qIdx + 1, nextWrong, questions.length);
  };

  const handleNext = () => {
    setPicked(null);
    setCursor((c) => c + 1);
  };

  const handleRedoWrong = () => {
    setQueue([...wrongIndices]);
    setCursor(0);
    setPicked(null);
    setRedoMode(true);
  };

  const handleReset = () => {
    const all = loadDrillProgress();
    delete all[familyKey];
    saveDrillProgress(all);
    setQueue(questions.map((_, i) => i));
    setWrongIndices([]);
    setCursor(0);
    setPicked(null);
    setRedoMode(false);
  };

  const totalInRun = redoMode ? queue.length : questions.length;
  const doneInRun = redoMode ? cursor : questions.length - queue.length + cursor;
  const progressRatio = totalInRun > 0 ? Math.min(1, doneInRun / totalInRun) : 0;

  const sense =
    currentQuestion && pack
      ? pack.words[currentQuestion.word]?.s?.[currentQuestion.senseIndex] ??
        pack.words[currentQuestion.word]?.s?.[0]
      : undefined;

  const rawStem =
    currentQuestion && sense
      ? currentQuestion.kind === 2
        ? ''
        : currentQuestion.kind === 1
          ? sense.ex ?? ''
          : sense.long?.[0] ?? sense.ex ?? ''
      : '';

  const capitalize = currentQuestion ? currentQuestion.kind < 2 && currentQuestion.spot === 0 : false;
  const formatChoice = (txt: string) =>
    capitalize && txt ? txt[0].toUpperCase() + txt.slice(1) : txt;

  return (
    <div className="sf-enter mx-auto flex w-full max-w-3xl flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <GlassButton size="md" icon={<ArrowLeft aria-hidden="true" />} onClick={onBack}>
          Danh sách bài tập
        </GlassButton>

        <div className="font-mono-tabular text-xs font-medium text-slate-600 dark:text-slate-300">
          {doneInRun} / {totalInRun} câu
        </div>
      </div>

      {/* Header + Progress Bar */}
      <div className="sf-panel rounded-2xl p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-950 dark:text-white">
              {family.label}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">{family.glossVi}</p>
          </div>
          <span className="font-mono-tabular text-xs text-sky-600 dark:text-sky-300">
            Chỉ từ B2 trở xuống
          </span>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
          <div
            className="h-full origin-left rounded-full bg-sky-500 transition-transform duration-200"
            style={{ transform: `scaleX(${Math.max(0.02, progressRatio)})` }}
          />
        </div>
      </div>

      {loading ? (
        <div className="sf-panel-strong flex min-h-[240px] items-center justify-center rounded-3xl text-sm text-slate-500 dark:text-slate-400">
          Đang tải bộ câu hỏi gốc {family.label}…
        </div>
      ) : error ? (
        <div className="sf-panel-strong flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-3xl p-6 text-center">
          <p className="text-sm text-rose-600 dark:text-rose-300">{error}</p>
          <GlassButton size="sm" onClick={onBack}>
            Quay lại
          </GlassButton>
        </div>
      ) : questions.length === 0 ? (
        <div className="sf-panel-strong flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-3xl p-6 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Gốc từ này không còn câu hỏi nào ở mức B2 trở xuống.
          </p>
          <GlassButton size="sm" onClick={onBack}>
            Chọn gốc khác
          </GlassButton>
        </div>
      ) : !currentQuestion ? (
        /* COMPLETED SCREEN */
        <div className="sf-panel-strong sf-enter flex flex-col items-center gap-4 rounded-3xl p-8 text-center">
          <p className="font-mono-tabular text-4xl font-bold text-emerald-600 dark:text-emerald-300">
            {questions.length - wrongIndices.length} / {questions.length}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {wrongIndices.length > 0
              ? 'Bạn có thể làm lại riêng các câu sai để nhớ chắc hơn.'
              : 'Xuất sắc! Bạn đã phân biệt chính xác tất cả các từ của gốc này.'}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {wrongIndices.length > 0 && (
              <GlassButton
                size="md"
                material="tinted"
                className="bg-sky-500 text-white"
                icon={<RotateCcw aria-hidden="true" />}
                onClick={handleRedoWrong}
              >
                Làm lại câu sai ({wrongIndices.length})
              </GlassButton>
            )}
            <GlassButton size="md" icon={<RotateCcw aria-hidden="true" />} onClick={handleReset}>
              Làm lại từ đầu
            </GlassButton>
            <GlassButton size="md" onClick={onBack}>
              Chọn gốc khác
            </GlassButton>
          </div>
        </div>
      ) : (
        /* ACTIVE QUESTION */
        <div className="sf-panel-strong flex flex-col gap-5 rounded-3xl p-5 sm:p-7">
          <div>
            <p className="text-xs font-semibold tracking-wide text-sky-600 uppercase dark:text-sky-300">
              {currentQuestion.kind === 2
                ? 'Từ nào có nghĩa này?'
                : 'Chọn từ hợp nhất với câu'}
            </p>

            {currentQuestion.kind === 2 ? (
              <p className="mt-2 text-xl font-medium leading-relaxed text-slate-950 dark:text-white">
                {sense?.en || sense?.vi}
              </p>
            ) : (
              <p className="mt-2 text-xl font-medium leading-relaxed text-slate-950 dark:text-white">
                {rawStem
                  .slice(0, currentQuestion.spot)
                  .replace(/\b([Aa])n? $/, picked ? '$&' : '$1(n) ')}
                {picked ? (
                  <span className="rounded-md bg-sky-500/20 px-1.5 py-0.5 font-bold text-sky-700 dark:text-sky-200">
                    {formatChoice(currentQuestion.form)}
                  </span>
                ) : (
                  <span
                    aria-label="chỗ trống"
                    className="mx-1 inline-block w-24 border-b-2 border-sky-400 align-baseline"
                  />
                )}
                {rawStem.slice(currentQuestion.spot + currentQuestion.form.length)}
              </p>
            )}
          </div>

          {/* Choices */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="group" aria-label="Các đáp án">
            {choices.map(([wKey, surface]) => {
              const isCorrectChoice = wKey === currentQuestion.word;
              const isPickedChoice = picked === wKey;
              let stateClass =
                'border-slate-900/12 bg-slate-900/[0.03] text-slate-900 hover:border-sky-400/50 hover:bg-sky-500/10 dark:border-white/12 dark:bg-white/[0.04] dark:text-white';
              if (picked) {
                if (isCorrectChoice) {
                  stateClass =
                    'border-emerald-500/60 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200';
                } else if (isPickedChoice) {
                  stateClass =
                    'border-rose-500/60 bg-rose-500/15 text-rose-800 dark:text-rose-200';
                } else {
                  stateClass =
                    'border-slate-900/8 bg-transparent text-slate-400 opacity-55 dark:border-white/8';
                }
              }

              return (
                <button
                  key={wKey}
                  type="button"
                  disabled={Boolean(picked)}
                  onClick={() => handlePick(wKey)}
                  className={`sf-press flex cursor-pointer items-center justify-between rounded-2xl border px-4 py-3 text-left text-base font-medium disabled:cursor-default ${stateClass}`}
                >
                  <span>{formatChoice(surface)}</span>
                  {picked && isCorrectChoice && (
                    <CheckCircle2 className="size-4.5 shrink-0 text-emerald-500" aria-hidden="true" />
                  )}
                  {picked && isPickedChoice && !isCorrectChoice && (
                    <XCircle className="size-4.5 shrink-0 text-rose-500" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant Detailed Explanation */}
          {picked && pack && (
            <div className="sf-enter flex flex-col gap-3 border-t border-slate-900/10 pt-4 dark:border-white/10">
              <div className="flex items-center justify-between gap-2">
                <p
                  className={`text-sm font-semibold ${
                    picked === currentQuestion.word
                      ? 'text-emerald-600 dark:text-emerald-300'
                      : 'text-rose-600 dark:text-rose-300'
                  }`}
                >
                  {picked === currentQuestion.word
                    ? 'Đúng rồi!'
                    : `Chưa đúng — đáp án là "${currentQuestion.form}"`}
                </p>

                <button
                  type="button"
                  onClick={() => onOpenWord(familyKey, currentQuestion.word)}
                  className="cursor-pointer text-xs font-medium text-sky-600 hover:underline dark:text-sky-300"
                >
                  Xem thẻ từ {currentQuestion.word} →
                </button>
              </div>

              {currentQuestion.kind === 0 && sense?.long?.[1] && (
                <p className="text-xs italic text-slate-600 dark:text-slate-400">
                  {sense.long[1]}
                </p>
              )}

              <div className="rounded-2xl border border-slate-900/8 bg-slate-900/[0.03] p-3.5 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-200">
                <p>
                  <strong className="text-slate-950 dark:text-white">{currentQuestion.word}</strong>:{' '}
                  {sense?.vi}
                  {sense?.en ? ` (${sense.en})` : ''}
                </p>
                {pack.words[currentQuestion.word]?.bridge && (
                  <p className="mt-1.5 text-slate-600 dark:text-slate-300">
                    {pack.words[currentQuestion.word].bridge}
                  </p>
                )}
              </div>

              {/* Distractor Meanings */}
              <ul className="flex flex-col gap-1 text-xs text-slate-600 dark:text-slate-400">
                {currentQuestion.distractors.map(([dWord, dForm]) => {
                  const dSense = pack.words[dWord]?.s?.[0];
                  return (
                    <li key={dWord}>
                      <strong className="text-slate-800 dark:text-slate-200">{dForm}</strong>:{' '}
                      {dSense?.vi || dSense?.en || ''}
                      {dWord === picked && (
                        <span className="ml-1.5 text-rose-500">(bạn đã chọn)</span>
                      )}
                    </li>
                  );
                })}
              </ul>

              <div className="flex justify-end pt-1">
                <GlassButton
                  size="md"
                  material="tinted"
                  className="bg-sky-500 text-white"
                  icon={<ArrowRight aria-hidden="true" />}
                  iconPosition="end"
                  onClick={handleNext}
                >
                  {cursor + 1 < queue.length ? 'Câu tiếp' : 'Xem kết quả'}
                </GlassButton>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
