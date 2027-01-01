import type { CefrLevel, VocabFamily, VocabIndex } from '@/lib/vocab';
import type { RootStory } from '@/lib/stories';

export type LevelBand = 'A1-A2' | 'A2-B1' | 'B1-B2';
export type WordMasteryStatus = 'learning' | 'familiar' | 'mastered';

export interface LearningProfile {
  levelBand: LevelBand;
  focusTopics: string[];
  dailyGoal: 5 | 10 | 15;
  setupDone: boolean;
}

export interface WordProgress {
  status: WordMasteryStatus;
  intervalDays: number;
  nextReviewAt: number;
  reviews: number;
  lastReviewedAt: number;
  spokeCount: number;
}

export interface LearningState {
  version: 1;
  profile: LearningProfile;
  words: Record<string, WordProgress>;
  pinnedRoots: string[];
  dailyActivity: Record<string, number>; // YYYY-MM-DD -> reviews/words studied
  customStories: Record<string, RootStory>;
}

export interface FamilyMasteryStats {
  learnedCount: number;
  masteredCount: number;
  totalCount: number;
  percent: number;
}

export interface FocusTopicPreset {
  id: string;
  label: string;
  subtitle: string;
  topicKeys: string[];
}

export const FOCUS_TOPIC_PRESETS: readonly FocusTopicPreset[] = [
  {
    id: 'daily',
    label: 'Giao tiếp hằng ngày',
    subtitle: 'Nhà cửa, ăn uống, gia đình, cảm xúc',
    topicKeys: ['home', 'food', 'fam', 'feel', 'shop'],
  },
  {
    id: 'work',
    label: 'Công việc & Công nghệ',
    subtitle: 'Văn phòng, tài chính, học tập, công nghệ',
    topicKeys: ['work', 'tech', 'econ', 'edu'],
  },
  {
    id: 'travel',
    label: 'Du lịch & Đời sống',
    subtitle: 'Di chuyển, sức khỏe, giải trí, truyền thông',
    topicKeys: ['travel', 'health', 'sport', 'media'],
  },
] as const;

const STORAGE_KEY = 'shadowflow.learning.v1';
const DAY_MS = 86_400_000;

export function createDefaultLearningState(): LearningState {
  return {
    version: 1,
    profile: {
      levelBand: 'A2-B1',
      focusTopics: ['home', 'food', 'fam', 'feel', 'work'],
      dailyGoal: 10,
      setupDone: false,
    },
    words: {},
    pinnedRoots: [],
    dailyActivity: {},
    customStories: {},
  };
}

export function getDateKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function loadLearningState(): LearningState {
  if (typeof window === 'undefined') return createDefaultLearningState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultLearningState();
    const parsed = JSON.parse(raw);
    return sanitizeLearningState(parsed);
  } catch {
    return createDefaultLearningState();
  }
}

export function saveLearningState(state: LearningState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors.
  }
}

export function sanitizeLearningState(raw: unknown): LearningState {
  const fallback = createDefaultLearningState();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<LearningState>;

  const rawProfile = obj.profile;
  const levelBand: LevelBand =
    rawProfile?.levelBand === 'A1-A2' ||
    rawProfile?.levelBand === 'A2-B1' ||
    rawProfile?.levelBand === 'B1-B2'
      ? rawProfile.levelBand
      : fallback.profile.levelBand;

  const dailyGoal: 5 | 10 | 15 =
    rawProfile?.dailyGoal === 5 || rawProfile?.dailyGoal === 10 || rawProfile?.dailyGoal === 15
      ? rawProfile.dailyGoal
      : fallback.profile.dailyGoal;

  const focusTopics = Array.isArray(rawProfile?.focusTopics)
    ? rawProfile.focusTopics.filter((x): x is string => typeof x === 'string')
    : fallback.profile.focusTopics;

  const words: Record<string, WordProgress> = {};
  if (obj.words && typeof obj.words === 'object') {
    for (const [k, v] of Object.entries(obj.words)) {
      if (!v || typeof v !== 'object') continue;
      if (v.status !== 'learning' && v.status !== 'familiar' && v.status !== 'mastered') continue;
      words[k] = {
        status: v.status,
        intervalDays: Math.max(0, Number(v.intervalDays) || 1),
        nextReviewAt: Number(v.nextReviewAt) || Date.now(),
        reviews: Math.max(0, Number(v.reviews) || 1),
        lastReviewedAt: Number(v.lastReviewedAt) || Date.now(),
        spokeCount: Math.max(0, Number(v.spokeCount) || 0),
      };
    }
  }

  const pinnedRoots = Array.isArray(obj.pinnedRoots)
    ? [...new Set(obj.pinnedRoots.filter((x): x is string => typeof x === 'string'))]
    : [];

  const dailyActivity: Record<string, number> = {};
  if (obj.dailyActivity && typeof obj.dailyActivity === 'object') {
    for (const [day, count] of Object.entries(obj.dailyActivity)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(day) && typeof count === 'number' && count > 0) {
        dailyActivity[day] = Math.floor(count);
      }
    }
  }

  const customStories: Record<string, RootStory> = {};
  if (obj.customStories && typeof obj.customStories === 'object') {
    for (const [fk, st] of Object.entries(obj.customStories)) {
      if (st && typeof st === 'object' && Array.isArray(st.steps) && st.steps.length > 0) {
        customStories[fk] = st;
      }
    }
  }

  return {
    version: 1,
    profile: {
      levelBand,
      focusTopics,
      dailyGoal,
      setupDone: Boolean(rawProfile?.setupDone),
    },
    words,
    pinnedRoots,
    dailyActivity,
    customStories,
  };
}

/** Update word SRS progress (SM-2-lite) and record today's real activity. */
export function recordWordReview(
  state: LearningState,
  word: string,
  rating: WordMasteryStatus,
  nowMs = Date.now(),
  spoke = false
): LearningState {
  const prev = state.words[word];
  const prevInterval = prev?.intervalDays ?? 0;

  let nextIntervalDays = 1;
  if (rating === 'learning') {
    nextIntervalDays = 1;
  } else if (rating === 'familiar') {
    nextIntervalDays = prevInterval <= 1 ? 3 : Math.min(21, Math.round(prevInterval * 1.6));
  } else {
    nextIntervalDays = prevInterval < 3 ? 7 : Math.min(60, Math.round(prevInterval * 2.2));
  }

  const dayKey = getDateKey(nowMs);
  const alreadyReviewedToday = prev ? getDateKey(prev.lastReviewedAt) === dayKey : false;
  const nextTodayCount = (state.dailyActivity[dayKey] ?? 0) + (alreadyReviewedToday ? 0 : 1);

  return {
    ...state,
    words: {
      ...state.words,
      [word]: {
        status: rating,
        intervalDays: nextIntervalDays,
        nextReviewAt: nowMs + nextIntervalDays * DAY_MS,
        reviews: (prev?.reviews ?? 0) + 1,
        lastReviewedAt: nowMs,
        spokeCount: (prev?.spokeCount ?? 0) + (spoke ? 1 : 0),
      },
    },
    dailyActivity: {
      ...state.dailyActivity,
      [dayKey]: Math.max(1, nextTodayCount),
    },
  };
}

export function togglePinnedRoot(state: LearningState, familyKey: string): LearningState {
  const exists = state.pinnedRoots.includes(familyKey);
  return {
    ...state,
    pinnedRoots: exists
      ? state.pinnedRoots.filter((k) => k !== familyKey)
      : [familyKey, ...state.pinnedRoots],
  };
}

export function getDueWords(
  state: LearningState,
  index: VocabIndex,
  nowMs = Date.now()
): string[] {
  const due: { word: string; priority: number; nextReviewAt: number }[] = [];
  for (const [w, prog] of Object.entries(state.words)) {
    if (!Object.hasOwn(index.words, w)) continue;
    if (prog.nextReviewAt <= nowMs || prog.status === 'learning') {
      due.push({
        word: w,
        priority: prog.status === 'learning' ? 0 : 1,
        nextReviewAt: prog.nextReviewAt,
      });
    }
  }
  due.sort((a, b) => a.priority - b.priority || a.nextReviewAt - b.nextReviewAt);
  return due.map((d) => d.word);
}

export function getStreakDays(dailyActivity: Record<string, number>, nowMs = Date.now()): number {
  const todayKey = getDateKey(nowMs);
  const yesterdayKey = getDateKey(nowMs - DAY_MS);

  let cursorMs = nowMs;
  if ((dailyActivity[todayKey] ?? 0) > 0) {
    cursorMs = nowMs;
  } else if ((dailyActivity[yesterdayKey] ?? 0) > 0) {
    cursorMs = nowMs - DAY_MS;
  } else {
    return 0;
  }

  let streak = 0;
  while ((dailyActivity[getDateKey(cursorMs)] ?? 0) > 0) {
    streak++;
    cursorMs -= DAY_MS;
  }
  return streak;
}

export function getFamilyMastery(
  state: LearningState,
  family: VocabFamily
): FamilyMasteryStats {
  const totalCount = family.words.length;
  if (totalCount === 0) {
    return { learnedCount: 0, masteredCount: 0, totalCount: 0, percent: 0 };
  }

  let learnedCount = 0;
  let masteredCount = 0;
  for (const w of family.words) {
    const status = state.words[w]?.status;
    if (status === 'mastered') {
      masteredCount++;
      learnedCount++;
    } else if (status === 'familiar') {
      learnedCount++;
    }
  }

  // Mastered counts 1.0, familiar counts 0.65 so progress bar reflects honest mastery.
  const weighted = masteredCount + (learnedCount - masteredCount) * 0.65;
  const percent = Math.min(100, Math.round((weighted / totalCount) * 100));

  return { learnedCount, masteredCount, totalCount, percent };
}

function targetLevelsForBand(band: LevelBand): Set<CefrLevel> {
  if (band === 'A1-A2') return new Set<CefrLevel>(['A1', 'A2']);
  if (band === 'A2-B1') return new Set<CefrLevel>(['A2', 'B1']);
  return new Set<CefrLevel>(['B1', 'B2']);
}

/** Rank root families tailored for spoken communication based on profile, pinned roots, and partial progress. */
export function recommendFamilies(
  state: LearningState,
  index: VocabIndex,
  limit = 12
): string[] {
  const targetLevels = targetLevelsForBand(state.profile.levelBand);
  const focusTopics = new Set(state.profile.focusTopics);
  const pinnedSet = new Set(state.pinnedRoots);

  const scored: { key: string; score: number }[] = [];

  for (const [fk, fam] of Object.entries(index.families)) {
    if (fam.kind !== 'bound' && !pinnedSet.has(fk)) continue;
    const mastery = getFamilyMastery(state, fam);
    if (mastery.percent >= 100 && !pinnedSet.has(fk)) continue;

    let score = 0;
    if (pinnedSet.has(fk)) score += 1000;
    if (mastery.percent > 0 && mastery.percent < 100) score += 220;

    let levelHits = 0;
    let topicHits = 0;
    for (const w of fam.words) {
      const meta = index.words[w];
      if (!meta) continue;
      if (targetLevels.has(meta.l)) levelHits++;
      if (meta.t.some((tk) => focusTopics.has(tk))) topicHits++;
    }

    // Balance rich communication roots with relevance to chosen level + topics.
    score += levelHits * 4 + topicHits * 6 + Math.min(35, fam.words.length);
    scored.push({ key: fk, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.key);
}

export function exportLearningState(state: LearningState): string {
  return JSON.stringify(state, null, 2);
}

export function importLearningState(jsonStr: string): LearningState {
  const parsed = JSON.parse(jsonStr);
  if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
    throw new Error('File sao lưu không đúng định dạng ShadowFlow (version 1).');
  }
  return sanitizeLearningState(parsed);
}
