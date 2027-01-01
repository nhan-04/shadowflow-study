import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ALLOWED_LEVELS,
  filterDrillQuestions,
  searchVocab,
  type VocabIndex,
} from '@/lib/vocab';

const indexPath = path.resolve(process.cwd(), 'public/vocab/index.json');
const rawText = fs.readFileSync(indexPath, 'utf8');
const vocabIndex = JSON.parse(rawText) as VocabIndex;

describe('ShadowFlow B2-and-below vocabulary dataset', () => {
  it('contains zero mentions of external site branding', () => {
    expect(rawText.toLowerCase()).not.toContain('rootionary');
  });

  it('keeps strictly A1-B2 words with zero C1/C2 words', () => {
    const allowed = new Set<string>(ALLOWED_LEVELS);
    const words = Object.entries(vocabIndex.words);
    expect(words.length).toBeGreaterThan(8000);
    for (const [, meta] of words) {
      expect(allowed.has(meta.l)).toBe(true);
    }
    // Spot-check known B2-and-below kept vs C1/C2 removed
    expect(vocabIndex.words.consider?.l).toBe('A2');
    expect(vocabIndex.words.doctrine).toBeUndefined();
    expect(vocabIndex.words.indoctrinate).toBeUndefined();
  });

  it('searches English words, oddForms, and Vietnamese glosses cleanly', () => {
    const wordHits = searchVocab(vocabIndex, 'consider');
    expect(wordHits[0]?.type).toBe('word');
    expect(wordHits[0]?.key).toBe('consider');

    const viHits = searchVocab(vocabIndex, 'ngoi sao');
    expect(viHits.some((h) => h.type === 'root' && h.key === 'sider')).toBe(true);

    const c1Hits = searchVocab(vocabIndex, 'doctrine');
    expect(c1Hits.some((h) => h.key === 'doctrine')).toBe(false);
  });

  it('filters drill questions to exclude any C1/C2 target or distractor', () => {
    const filtered = filterDrillQuestions(
      [
        ['special', 0, 0, 'special', 0, [['expectant', 'expectant'], ['doctrine', 'doctrine']]],
        ['doctrine', 0, 0, 'doctrine', 0, [['special', 'special']]],
      ],
      vocabIndex.words
    );
    expect(filtered).toHaveLength(1);
    expect(filtered[0].word).toBe('special');
    expect(filtered[0].distractors.every(([w]) => w !== 'doctrine')).toBe(true);
  });
});
