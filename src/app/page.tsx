'use client';

import { useCallback, useEffect, useState } from 'react';
import { AudioLines, BookOpen, Mic, Moon, Sun } from 'lucide-react';
import { GlassButton, GlassTabs } from '@/components/liquid-glass';
import { useTheme } from '@/components/AppProviders';
import { EntryView } from '@/components/EntryView';
import { ShadowingStudio } from '@/components/ShadowingStudio';
import { VocabHub } from '@/components/vocab/VocabHub';
import {
  loadSessions,
  removeSession,
  saveSession,
  type VideoSessionRecord,
} from '@/lib/storage';

type AppSection = 'shadowing' | 'vocab';

export default function HomePage() {
  const { theme, toggleTheme } = useTheme();
  const [section, setSection] = useState<AppSection>('vocab');
  const [sessions, setSessions] = useState<VideoSessionRecord[]>([]);
  const [activeSession, setActiveSession] = useState<VideoSessionRecord | null>(null);

  useEffect(() => {
    const stored = loadSessions();
    setSessions(stored);

    const params = new URLSearchParams(window.location.search);
    const vParam = params.get('v');
    const tabParam = params.get('tab');

    if (vParam) {
      setSection('shadowing');
      const matched = stored.find((s) => s.videoId === vParam);
      if (matched) setActiveSession(matched);
    } else if (tabParam === 'shadowing') {
      setSection('shadowing');
    } else {
      setSection('vocab');
    }
  }, []);

  const syncUrl = (next: { videoId?: string | null; tab?: AppSection }) => {
    const url = new URL(window.location.href);
    if (next.tab === 'shadowing') {
      url.searchParams.set('tab', 'shadowing');
      if (next.videoId) url.searchParams.set('v', next.videoId);
      else url.searchParams.delete('v');
    } else {
      url.searchParams.delete('tab');
      url.searchParams.delete('v');
    }
    window.history.replaceState({}, '', url.toString());
  };

  const handleStartSession = useCallback((record: VideoSessionRecord) => {
    const nextList = saveSession(record);
    setSessions(nextList);
    setActiveSession(record);
    setSection('shadowing');
    syncUrl({ videoId: record.videoId, tab: 'shadowing' });
  }, []);

  const handleUpdateSession = useCallback((record: VideoSessionRecord) => {
    const nextList = saveSession(record);
    setSessions(nextList);
    setActiveSession(record);
  }, []);

  const handleDeleteSession = useCallback((videoId: string) => {
    const nextList = removeSession(videoId);
    setSessions(nextList);
  }, []);

  const handleExit = useCallback(() => {
    setActiveSession(null);
    syncUrl({ videoId: null, tab: 'shadowing' });
  }, []);

  if (activeSession && section === 'shadowing') {
    return (
      <ShadowingStudio
        key={activeSession.videoId}
        session={activeSession}
        onUpdateSession={handleUpdateSession}
        onExit={handleExit}
      />
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Unified Top Bar (40px md Liquid Glass row) */}
      <header className="sticky top-0 z-20 border-b border-slate-900/8 bg-white/45 backdrop-blur-xl dark:border-white/8 dark:bg-slate-950/45">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => {
              setSection('vocab');
              syncUrl({ tab: 'vocab' });
            }}
            className="flex cursor-pointer items-center gap-2.5"
          >
            <div className="flex size-9 items-center justify-center rounded-xl border border-slate-900/10 bg-sky-500/15 text-sky-600 dark:border-white/15 dark:text-sky-300">
              <AudioLines className="size-4.5" aria-hidden="true" />
            </div>
            <span className="hidden text-base font-semibold tracking-tight text-slate-950 sm:inline dark:text-white">
              ShadowFlow
            </span>
          </button>

          <GlassTabs<AppSection>
            aria-label="Chế độ học trên ShadowFlow"
            size="md"
            value={section}
            onValueChange={(next) => {
              setSection(next);
              syncUrl({ tab: next });
            }}
            options={[
              { value: 'shadowing', label: 'Shadowing', icon: <Mic aria-hidden="true" /> },
              { value: 'vocab', label: 'Từ vựng gốc', icon: <BookOpen aria-hidden="true" /> },
            ]}
          />

          <GlassButton
            size="md"
            className="w-10 shrink-0 !px-0"
            aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            onClick={toggleTheme}
            icon={theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          />
        </div>
      </header>

      {section === 'shadowing' ? (
        <EntryView
          sessions={sessions}
          onStartSession={handleStartSession}
          onResumeSession={handleStartSession}
          onDeleteSession={handleDeleteSession}
        />
      ) : (
        <VocabHub />
      )}
    </div>
  );
}
