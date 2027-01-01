'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Mic,
  Square,
  Volume2,
} from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { toast } from '@/components/liquid-glass/glass-toast';
import { compareShadowing, type ShadowingScore } from '@/lib/scoring';
import { getTinyAsrClient, type AsrProgress } from '@/lib/tinyasr';
import {
  loadFamilyPack,
  playWordAudio,
  type FamilyPackData,
  type VocabIndex,
} from '@/lib/vocab';
import type { WordMasteryStatus } from '@/lib/learning-path';

interface VocabReviewSessionProps {
  index: VocabIndex;
  dueWords: string[];
  onRateWord: (word: string, rating: WordMasteryStatus, spoke?: boolean) => void;
  onExit: () => void;
}

export function VocabReviewSession({
  index,
  dueWords,
  onRateWord,
  onExit,
}: VocabReviewSessionProps) {
  const asr = useMemo(() => getTinyAsrClient(), []);
  const [queue] = useState<string[]>(() => dueWords.slice(0, 20));
  const [cursor, setCursor] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [pack, setPack] = useState<FamilyPackData | null>(null);
  const [loadingPack, setLoadingPack] = useState(false);

  // Compact TinyASR speak-to-recall state
  const [isRecording, setIsRecording] = useState(false);
  const [asrProgress, setAsrProgress] = useState<AsrProgress | null>(null);
  const [spokeScore, setSpokeScore] = useState<ShadowingScore | null>(null);
  const [didSpeakCurrent, setDidSpeakCurrent] = useState(false);

  const currentWord = cursor < queue.length ? queue[cursor] : null;
  const wordMeta = currentWord ? index.words[currentWord] : null;

  useEffect(() => {
    if (!currentWord || !wordMeta) return;
    let cancelled = false;
    setLoadingPack(true);
    setRevealed(false);
    setSpokeScore(null);
    setDidSpeakCurrent(false);

    loadFamilyPack(index, wordMeta.f)
      .then((data) => {
        if (!cancelled) {
          setPack(data);
          setLoadingPack(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingPack(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentWord, index, wordMeta]);

  const detail = currentWord && pack ? pack.words[currentWord] : null;
  const primarySense = detail?.s?.[0];
  const targetSentence = primarySense?.ex || currentWord || '';

  const handleRate = (rating: WordMasteryStatus) => {
    if (!currentWord) return;
    if (asr.isRecording()) {
      asr.stopRecording().catch(() => {});
      setIsRecording(false);
    }
    onRateWord(currentWord, rating, didSpeakCurrent);
    setCursor((c) => c + 1);
  };

  // Keyboard shortcuts (0ms instant response): Space reveal, 1/2/3 rate
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!currentWord) return;

      if (e.code === 'Space' && !revealed) {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed) {
        if (e.key === '1') handleRate('learning');
        else if (e.key === '2') handleRate('familiar');
        else if (e.key === '3') handleRate('mastered');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleToggleSpeak = async () => {
    if (!targetSentence) return;
    if (isRecording) {
      setIsRecording(false);
      const res = await asr.stopRecording();
      if (res.audioUrl) URL.revokeObjectURL(res.audioUrl);
      const spoken = res.finalText.trim();
      if (!spoken) {
        toast('Chưa nghe rõ giọng nói');
        return;
      }
      setSpokeScore(compareShadowing(targetSentence, spoken));
      setDidSpeakCurrent(true);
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

  if (!currentWord || !wordMeta) {
    return (
      <div className="sf-hero-glass sf-enter mx-auto flex max-w-2xl flex-col items-center gap-4 p-8 text-center">
        <CheckCircle2 className="size-10 text-emerald-400" aria-hidden="true" />
        <h2 className="text-2xl font-bold text-slate-950 dark:text-white">
          Hoàn thành phiên ôn hôm nay!
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Lịch ôn tập ngắt quãng của bạn đã được cập nhật.
        </p>
        <GlassButton
          size="md"
          material="tinted"
          className="bg-sky-500 text-white"
          onClick={onExit}
        >
          Về Lộ trình
        </GlassButton>
      </div>
    );
  }

  const pct = queue.length > 0 ? cursor / queue.length : 0;

  return (
    <div className="sf-enter mx-auto flex w-full max-w-3xl flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <GlassButton size="md" icon={<ArrowLeft aria-hidden="true" />} onClick={onExit}>
          Lộ trình
        </GlassButton>
        <span className="font-mono-tabular text-xs font-semibold text-slate-600 dark:text-slate-300">
          {cursor + 1} / {queue.length}
        </span>
      </div>

      <div className="sf-progress-track">
        <div className="sf-progress-gold" style={{ transform: `scaleX(${Math.max(0.03, pct)})` }} />
      </div>

      <article className="sf-hero-glass flex min-h-[340px] flex-col items-center justify-between gap-5 px-6 py-8 text-center sm:px-10">
        <div className="flex w-full items-center justify-between text-xs">
          <span className="font-mono-tabular rounded-full border border-amber-400/35 bg-amber-400/15 px-2.5 py-0.5 font-semibold text-amber-700 dark:text-amber-200">
            {wordMeta.l}
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            Gốc {index.families[wordMeta.f]?.label}
          </span>
        </div>

        <div className="flex flex-col items-center gap-3">
          <h2 className="text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
            {currentWord}
          </h2>

          {detail && (detail.uk || detail.us) && (
            <div className="flex flex-wrap justify-center gap-2">
              {detail.uk && (
                <button
                  type="button"
                  onClick={() => playWordAudio(index, wordMeta.f, currentWord, 'UK')}
                  className="sf-dot-pill sf-press inline-flex cursor-pointer items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-800 dark:text-slate-100"
                >
                  <strong>UK</strong>
                  <span className="font-mono-tabular">{detail.uk}</span>
                  <Volume2 className="size-3.5 text-sky-400" aria-hidden="true" />
                </button>
              )}
              {detail.us && (
                <button
                  type="button"
                  onClick={() => playWordAudio(index, wordMeta.f, currentWord, 'US')}
                  className="sf-dot-pill sf-press inline-flex cursor-pointer items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-800 dark:text-slate-100"
                >
                  <strong>US</strong>
                  <span className="font-mono-tabular">{detail.us}</span>
                  <Volume2 className="size-3.5 text-sky-400" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {detail?.parts && detail.parts.length > 0 && (
            <div className="flex flex-wrap justify-center gap-1.5">
              {detail.parts.map((p, i) => (
                <span
                  key={i}
                  className="sf-dot-pill px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  {p.text}
                  {p.gloss ? ` (${p.gloss})` : ''}
                </span>
              ))}
            </div>
          )}
        </div>

        {loadingPack ? (
          <p className="text-xs text-slate-500">Đang tải nghĩa…</p>
        ) : !revealed ? (
          <GlassButton
            size="md"
            material="tinted"
            className="bg-sky-500 text-white"
            icon={<Eye aria-hidden="true" />}
            onClick={() => setRevealed(true)}
          >
            Hiện nghĩa &amp; Ví dụ
          </GlassButton>
        ) : (
          <div className="sf-enter flex w-full max-w-xl flex-col items-center gap-3 border-t border-slate-900/10 pt-4 dark:border-white/12">
            {primarySense && (
              <>
                <p className="text-xl font-semibold text-slate-950 dark:text-white">
                  {primarySense.vi}
                </p>
                {primarySense.en && (
                  <p className="text-sm text-slate-600 dark:text-slate-300">{primarySense.en}</p>
                )}
                {primarySense.ex && (
                  <p className="text-sm italic text-slate-700 dark:text-slate-200">
                    “{primarySense.ex}”
                  </p>
                )}
              </>
            )}

            {/* Compact TinyASR Speak-to-Recall */}
            <div className="flex flex-col items-center gap-2 pt-1">
              <GlassButton
                size="sm"
                material="tinted"
                className={isRecording ? 'bg-rose-500 text-white' : 'bg-white/12 text-slate-900 dark:text-white'}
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
                <p className="font-mono-tabular text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                  Khớp {spokeScore.score}% ({spokeScore.correctCount}/{spokeScore.totalCount} từ)
                </p>
              )}
            </div>
          </div>
        )}
      </article>

      {/* 1-Tap SRS Rating Row */}
      {revealed && (
        <div className="sf-enter flex flex-wrap items-center justify-center gap-2.5">
          <GlassButton
            size="md"
            material="tinted"
            className="bg-rose-500/80 text-white"
            onClick={() => handleRate('learning')}
          >
            1 · Chưa nhớ
          </GlassButton>
          <GlassButton
            size="md"
            material="tinted"
            className="bg-amber-500/85 text-slate-950"
            onClick={() => handleRate('familiar')}
          >
            2 · Đang nhớ
          </GlassButton>
          <GlassButton
            size="md"
            material="tinted"
            className="bg-emerald-500/85 text-white"
            onClick={() => handleRate('mastered')}
          >
            3 · Đã thuộc
          </GlassButton>
        </div>
      )}
    </div>
  );
}
