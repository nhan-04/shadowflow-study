import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createDefaultLearningState,
  exportLearningState,
  getDueWords,
  getFamilyMastery,
  getStreakDays,
  importLearningState,
  recommendFamilies,
  recordWordReview,
  togglePinnedRoot,
} from '@/lib/learning-path';
import type { VocabIndex } from '@/lib/vocab';

const indexPath = path.resolve(process.cwd(), 'public/vocab/index.json');
const vocabIndex = JSON.parse(fs.readFileSync(indexPath, 'utf8')) as VocabIndex;

const DAY = 86_400_000;

describe('Personalized Learning Path & SRS Engine', () => {
  it('computes SM-2-lite intervals and due review queue accurately', () => {
    const t0 = Date.UTC(2027, 0, 1, 10, 0, 0);
    let state = createDefaultLearningState();

    state = recordWordReview(state, 'consider', 'learning', t0);
    expect(state.words.consider.intervalDays).toBe(1);
    expect(getDueWords(state, vocabIndex, t0)).toContain('consider');

    state = recordWordReview(state, 'consider', 'familiar', t0 + DAY);
    expect(state.words.consider.intervalDays).toBe(3);
    expect(getDueWords(state, vocabIndex, t0 + 2 * DAY)).not.toContain('consider');
    expect(getDueWords(state, vocabIndex, t0 + 4 * DAY)).toContain('consider');

    state = recordWordReview(state, 'consider', 'mastered', t0 + 4 * DAY, true);
    expect(state.words.consider.intervalDays).toBeGreaterThanOrEqual(7);
    expect(state.words.consider.spokeCount).toBe(1);
  });

  it('tracks real consecutive day streaks and resets on gap', () => {
    const t0 = Date.UTC(2027, 0, 10, 12, 0, 0);
    expect(getStreakDays({}, t0)).toBe(0);

    const activity = {
      '2027-01-08': 5,
      '2027-01-09': 8,
      '2027-01-10': 3,
    };
    expect(getStreakDays(activity, t0)).toBe(3);

    // Still preserves streak if yesterday was studied and today has 0 yet
    expect(getStreakDays({ '2027-01-08': 4, '2027-01-09': 6 }, t0)).toBe(2);

    // Broken streak if 2 days missed
    expect(getStreakDays({ '2027-01-08': 4 }, t0)).toBe(0);
  });

  it('computes real per-family mastery percent and prioritizes pinned/in-progress roots', () => {
    const t0 = Date.UTC(2027, 0, 10, 12, 0, 0);
    let state = createDefaultLearningState();
    const spectFam = vocabIndex.families.spect;

    expect(getFamilyMastery(state, spectFam).percent).toBe(0);

    state = recordWordReview(state, 'respect', 'mastered', t0);
    state = recordWordReview(state, 'expect', 'familiar', t0);
    const mastery = getFamilyMastery(state, spectFam);
    expect(mastery.learnedCount).toBe(2);
    expect(mastery.masteredCount).toBe(1);
    expect(mastery.percent).toBeGreaterThan(0);

    state = togglePinnedRoot(state, 'pos');
    const recs = recommendFamilies(state, vocabIndex, 6);
    expect(recs[0]).toBe('pos'); // pinned root always floats to top
    expect(recs).toContain('spect'); // in-progress root gets strong boost
  });

  it('exports and imports JSON backups cleanly and rejects invalid payloads', () => {
    const t0 = Date.UTC(2027, 0, 10, 12, 0, 0);
    let state = createDefaultLearningState();
    state = recordWordReview(state, 'state', 'mastered', t0);
    state = togglePinnedRoot(state, 'stat');

    const json = exportLearningState(state);
    const restored = importLearningState(json);
    expect(restored.words.state?.status).toBe('mastered');
    expect(restored.pinnedRoots).toEqual(['stat']);

    expect(() => importLearningState('{"bad":true}')).toThrow();
  });
});
