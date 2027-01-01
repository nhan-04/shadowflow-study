'use client';

import { useRef, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Headphones,
  Link2,
  Mic,
  Play,
  Trash2,
  Upload,
} from 'lucide-react';
import { GlassActionButton, GlassButton } from '@/components/liquid-glass';
import { GlassInput } from '@/components/liquid-glass/glass-input';
import { toast } from '@/components/liquid-glass/glass-toast';
import { parseSrtOrVtt, type ShadowSentence } from '@/lib/transcript';
import type { VideoSessionRecord } from '@/lib/storage';

interface MissingCaptionDraft {
  videoId: string;
  title: string;
  author: string;
  thumbnailUrl: string;
  error: string;
}

interface EntryViewProps {
  sessions: VideoSessionRecord[];
  onStartSession: (session: VideoSessionRecord) => void;
  onResumeSession: (session: VideoSessionRecord) => void;
  onDeleteSession: (videoId: string) => void;
}

const SWEEP_SKY = ['#0c4a6e', '#0284c7', '#38bdf8', '#e0f2fe'] as const;

export function EntryView({
  sessions,
  onStartSession,
  onResumeSession,
  onDeleteSession,
}: EntryViewProps) {
  const [url, setUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [missingDraft, setMissingDraft] = useState<MissingCaptionDraft | null>(null);
  const [manualSubtitle, setManualSubtitle] = useState('');
  const [actionResetKey, setActionResetKey] = useState(0);

  const pendingSessionRef = useRef<VideoSessionRecord | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const fetchVideoSession = async () => {
    const trimmed = url.trim();
    if (!trimmed) {
      setErrorMsg('Hãy dán link YouTube tiếng Anh để bắt đầu.');
      throw new Error('Empty URL');
    }

    setErrorMsg(null);
    setMissingDraft(null);

    const res = await fetch('/api/youtube', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: trimmed }),
    });
    const data = await res.json();

    if (!res.ok) {
      if (data?.code === 'NO_ENGLISH_CAPTIONS' && data?.videoId) {
        setMissingDraft({
          videoId: data.videoId,
          title: data.title || `YouTube Video (${data.videoId})`,
          author: data.author || 'YouTube',
          thumbnailUrl:
            data.thumbnailUrl || `https://i.ytimg.com/vi/${data.videoId}/hqdefault.jpg`,
          error: data.error,
        });
        setActionResetKey((k) => k + 1);
        throw new Error(data.error);
      }
      const msg = data?.error || 'Không thể tải phụ đề từ link YouTube này.';
      setErrorMsg(msg);
      setActionResetKey((k) => k + 1);
      throw new Error(msg);
    }

    const existing = sessions.find((s) => s.videoId === data.videoId);
    pendingSessionRef.current = {
      videoId: data.videoId,
      title: data.title,
      author: data.author,
      thumbnailUrl: data.thumbnailUrl,
      trackType: data.trackType,
      sentences: data.sentences as ShadowSentence[],
      currentIndex: existing?.currentIndex ?? 0,
      results: existing?.results ?? {},
      lastStudiedAt: Date.now(),
    };
  };

  const commitPendingSession = () => {
    if (pendingSessionRef.current) {
      const next = pendingSessionRef.current;
      pendingSessionRef.current = null;
      onStartSession(next);
    }
  };

  const handleManualSubtitleSubmit = () => {
    if (!missingDraft) return;
    const sentences = parseSrtOrVtt(manualSubtitle);
    if (sentences.length === 0) {
      toast('Chưa đọc được phụ đề', {
        description: 'Hãy dán đúng định dạng .SRT hoặc .VTT có mốc thời gian (00:00:01,000 --> ...).',
      });
      return;
    }

    onStartSession({
      videoId: missingDraft.videoId,
      title: missingDraft.title,
      author: missingDraft.author,
      thumbnailUrl: missingDraft.thumbnailUrl,
      trackType: 'custom',
      sentences,
      currentIndex: 0,
      results: {},
      lastStudiedAt: Date.now(),
    });
  };

  const handleSubtitleFileChange = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    setManualSubtitle(text);
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-4 sm:px-6">
      {/* Main Centered Hero */}
      <main className="flex flex-1 flex-col justify-center py-8 sm:py-14">
        <section className="sf-enter mx-auto w-full max-w-2xl text-center">
          <h1 className="text-balance text-3xl font-semibold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
            Dán link YouTube.
            <br />
            <span className="bg-gradient-to-r from-sky-500 via-cyan-400 to-indigo-400 bg-clip-text text-transparent">
              Shadowing tiếng Anh ngay.
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-pretty text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
            Tự tách từng câu từ phụ đề thật của video và chấm phát âm trực tiếp bằng TinyASR trên trình duyệt.
          </p>

          {/* 48px lg Liquid Glass Input Row */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const btn = e.currentTarget.querySelector<HTMLButtonElement>('[data-start-action]');
              btn?.click();
            }}
            className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <div className="min-w-0 flex-1 text-left">
              <label htmlFor="youtube-url-input" className="sr-only">
                Link video YouTube tiếng Anh
              </label>
              <GlassInput
                id="youtube-url-input"
                size="lg"
                type="url"
                value={url}
                onValueChange={(val) => {
                  setUrl(val);
                  if (errorMsg) setErrorMsg(null);
                }}
                start={<Link2 className="size-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />}
                placeholder="Dán link YouTube (youtube.com/watch?v=...)"
                clearable
                clearLabel="Xóa link YouTube"
                className="w-full"
                inputClassName="text-sm sm:text-[15px]"
              />
            </div>

            <GlassActionButton
              data-start-action
              resetKey={actionResetKey}
              size="lg"
              material="tinted"
              className="shrink-0 bg-sky-500 text-white"
              pendingLabel="Đang tách câu"
              successLabel="Vào bài học"
              onAction={fetchVideoSession}
              onActionError={() => {}}
              sweep={{
                from: 'center',
                colors: SWEEP_SKY,
                change: commitPendingSession,
              }}
            >
              Bắt đầu học
            </GlassActionButton>
          </form>

          {errorMsg && (
            <p
              role="alert"
              className="mt-3 text-left text-sm text-rose-600 dark:text-rose-300"
            >
              {errorMsg}
            </p>
          )}

          {/* Fallback SRT/VTT panel: ONLY rendered when a real video lacks English captions */}
          {missingDraft && (
            <div className="sf-panel sf-enter mt-5 rounded-2xl p-4 text-left">
              <div className="flex items-start gap-3">
                <img
                  src={missingDraft.thumbnailUrl}
                  alt={missingDraft.title}
                  className="h-14 w-24 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {missingDraft.title}
                  </p>
                  <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-300">
                    {missingDraft.error}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-col gap-2">
                <textarea
                  value={manualSubtitle}
                  onChange={(e) => setManualSubtitle(e.target.value)}
                  rows={4}
                  placeholder="Dán nội dung file .SRT hoặc .VTT tiếng Anh vào đây..."
                  className="w-full rounded-xl border border-slate-900/10 bg-white/70 p-3 font-mono text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-100"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".srt,.vtt,.txt"
                      className="hidden"
                      onChange={(e) => handleSubtitleFileChange(e.target.files?.[0])}
                    />
                    <GlassButton
                      size="sm"
                      icon={<Upload aria-hidden="true" />}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Chọn file .SRT / .VTT
                    </GlassButton>
                  </div>

                  <GlassButton
                    size="sm"
                    material="tinted"
                    className="bg-sky-500 text-white"
                    icon={<FileText aria-hidden="true" />}
                    onClick={handleManualSubtitleSubmit}
                    disabled={!manualSubtitle.trim()}
                  >
                    Học với phụ đề này
                  </GlassButton>
                </div>
              </div>
            </div>
          )}

          {/* Crystal-Clear 3-Step Learning Order */}
          <ol className="mt-10 grid grid-cols-1 gap-3 text-left sm:grid-cols-3">
            <li className="sf-panel rounded-2xl p-4">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-sky-600 uppercase dark:text-sky-300">
                <Headphones className="size-4" aria-hidden="true" />
                <span>Bước 1 · Nghe</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                Nghe đúng câu đang học, chỉnh tốc độ 0.75× đến 1× và lặp lại đến khi quen nhịp.
              </p>
            </li>
            <li className="sf-panel rounded-2xl p-4">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-cyan-600 uppercase dark:text-cyan-300">
                <Mic className="size-4" aria-hidden="true" />
                <span>Bước 2 · Nhại</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                Bấm Nói (phím R) và đọc lại. TinyASR nhận diện tiếng Anh ngay trên máy của bạn.
              </p>
            </li>
            <li className="sf-panel rounded-2xl p-4">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-emerald-600 uppercase dark:text-emerald-300">
                <CheckCircle2 className="size-4" aria-hidden="true" />
                <span>Bước 3 · Chấm</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                So khớp từng từ đúng/thiếu, nghe lại giọng mình rồi chuyển sang câu tiếp theo.
              </p>
            </li>
          </ol>
        </section>

        {/* Real Studied History ONLY — completely absent when user has no real sessions */}
        {sessions.length > 0 && (
          <section className="sf-enter mx-auto mt-10 w-full max-w-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold tracking-tight text-slate-800 dark:text-slate-200">
                Tiếp tục học
              </h2>
              <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                {sessions.length} video đã lưu
              </span>
            </div>

            <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {sessions.map((item) => {
                const doneCount = Object.keys(item.results).length;
                const avg =
                  doneCount > 0
                    ? Math.round(
                        Object.values(item.results).reduce((s, r) => s + r.score, 0) / doneCount
                      )
                    : null;

                return (
                  <li
                    key={item.videoId}
                    className="sf-panel group flex items-center gap-3 rounded-2xl p-2.5 transition-colors hover:border-sky-400/40"
                  >
                    <button
                      type="button"
                      onClick={() => onResumeSession(item)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                    >
                      <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-900">
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition-opacity group-hover:opacity-100">
                          <Play className="size-4 fill-white text-white" aria-hidden="true" />
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                          {item.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {item.author}
                        </p>
                        <p className="font-mono-tabular mt-1 text-xs text-slate-600 dark:text-slate-300">
                          {doneCount > 0
                            ? `${doneCount}/${item.sentences.length} câu · TB ${avg}%`
                            : `Câu ${item.currentIndex + 1}/${item.sentences.length}`}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteSession(item.videoId)}
                      aria-label={`Xóa ${item.title} khỏi lịch sử`}
                      className="sf-press flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-400 hover:bg-rose-500/12 hover:text-rose-400"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
