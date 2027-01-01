import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_STORIES } from '@/lib/stories';
import { ALLOWED_LEVELS, type VocabIndex } from '@/lib/vocab';

const indexPath = path.resolve(process.cwd(), 'public/vocab/index.json');
const vocabIndex = JSON.parse(fs.readFileSync(indexPath, 'utf8')) as VocabIndex;
const allowed = new Set<string>(ALLOWED_LEVELS);

describe('BUILT_IN_STORIES', () => {
  it('contains 4 stories of 6 verified A1-B2 words each with spoken examples and valid artwork', () => {
    expect(Object.keys(BUILT_IN_STORIES).sort()).toEqual(['fact-root', 'pos', 'spect', 'stat']);

    for (const [familyKey, story] of Object.entries(BUILT_IN_STORIES)) {
      expect(vocabIndex.families[familyKey]).toBeDefined();
      expect(story.steps).toHaveLength(6);

      for (const step of story.steps) {
        const meta = vocabIndex.words[step.word];
        expect(meta, `Story "${familyKey}" word "${step.word}" must exist in B2 index`).toBeDefined();
        expect(meta.f).toBe(familyKey);
        expect(allowed.has(meta.l)).toBe(true);
        expect(step.exampleEn.trim().length).toBeGreaterThan(8);
        expect(step.exampleVi.trim().length).toBeGreaterThan(5);

        expect(step.imageUrl, `Story "${familyKey}" step "${step.word}" must have imageUrl`).toBeTruthy();
        const diskPath = path.resolve(process.cwd(), 'public', step.imageUrl!.replace(/^\//, ''));
        expect(fs.existsSync(diskPath), `Missing image asset ${step.imageUrl}`).toBe(true);
      }

      for (const exp of story.expansions) {
        const meta = vocabIndex.words[exp.word];
        expect(meta, `Expansion "${exp.word}" must exist in B2 index`).toBeDefined();
        expect(allowed.has(meta.l)).toBe(true);
      }
    }
  });
});
