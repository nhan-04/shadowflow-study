import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_STORIES, parseStoryScript } from '@/lib/stories';
import type { VocabIndex } from '@/lib/vocab';

const indexPath = path.resolve(process.cwd(), 'public/vocab/index.json');
const vocabIndex = JSON.parse(fs.readFileSync(indexPath, 'utf8')) as VocabIndex;

describe('Root Stories & Script Parser', () => {
  it('validates all 4 built-in stories reference strictly B2-and-below real words', () => {
    expect(Object.keys(BUILT_IN_STORIES)).toEqual(['stat', 'fact-root', 'pos', 'spect']);

    for (const [fk, story] of Object.entries(BUILT_IN_STORIES)) {
      expect(vocabIndex.families[fk]).toBeDefined();
      expect(story.steps).toHaveLength(3);
      for (const step of story.steps) {
        expect(vocabIndex.words[step.word]).toBeDefined();
      }
      for (const exp of story.expansions) {
        expect(vocabIndex.words[exp.word]).toBeDefined();
      }
    }
  });

  it('parses timestamped Vietnamese video scripts into interactive story cards', () => {
    const parsed = parseStoryScript('spect', BUILT_IN_STORIES.spect.rawScript, vocabIndex);
    expect(parsed.hook).toContain('tôn trọng');
    expect(parsed.steps.map((s) => s.word)).toEqual(['respect', 'suspect', 'inspect']);
    expect(parsed.steps[0].formula).toBe('RE + SPECT');
    expect(parsed.twist).toContain('rác');
    expect(parsed.expansions.map((e) => e.word)).toContain('expect');
    expect(parsed.miniTwist).toContain('spicy');
  });
});
