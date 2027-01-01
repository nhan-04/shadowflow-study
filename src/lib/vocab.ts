export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2';

export const ALLOWED_LEVELS: readonly CefrLevel[] = ['A1', 'A2', 'B1', 'B2'] as const;

export interface VocabFamilyGroup {
  form: string;
  words: string[];
}

export interface VocabFamily {
  kind: 'bound' | 'modern_base' | 'class' | 'solo' | string;
  label: string;
  glossVi: string;
  glossEn: string;
  variants: string[];
  groups: VocabFamilyGroup[];
  words: string[];
  file: [number, number]; // [wordsPackId, audioPackId]
}

export interface VocabWordMeta {
  f: string; // family key
  l: CefrLevel;
  t: string[]; // topic keys
}

export interface VocabAffixSense {
  title: string;
  detail: string;
  examples: [string, string][];
  easy: [string, string][];
}

export interface VocabAffix {
  key: string;
  form: string;
  senses: VocabAffixSense[];
}

export type TopicSubGroup = [string, string, string[]]; // [viTitle, enTitle, wordKeys]

export interface VocabIndex {
  families: Record<string, VocabFamily>;
  words: Record<string, VocabWordMeta>;
  affixes: {
    prefix: VocabAffix[];
    suffix: VocabAffix[];
  };
  topics: Record<string, string>;
  topicGroups: Record<string, TopicSubGroup[]>;
  oddForms: Record<string, string>;
  drills: Record<string, number>;
  blockedCount: number;
}

export interface WordPart {
  key: string;
  text: string;
  gloss?: string;
  en?: string;
  form?: string;
}

export interface WordSense {
  pos?: string;
  vi: string;
  en?: string;
  ex?: string;
  long?: [string, string];
}

export interface RootDetail {
  title?: string;
  isRoot?: boolean;
  s?: WordSense[];
  explanation?: string;
  history?: string;
  examples?: string[];
}

export interface WordUsage {
  f?: string[][];
  k?: string[];
  p?: string[];
  s?: [string, string][];
  x?: [string, string][];
  n?: [string, string];
}

export interface WordDetail {
  parts?: WordPart[];
  uk?: string;
  us?: string;
  s?: WordSense[];
  level?: string;
  bridge?: string;
  phrases?: [string, string][];
  use?: WordUsage | string;
  spelling?: string;
  more?: [string, string, string][];
  parent?: string;
}

export interface FamilyPackData {
  note?: string;
  root: RootDetail;
  words: Record<string, WordDetail>;
}

/** [targetWord, kind(0=longEx,1=shortEx,2=def), senseIdx, surfaceForm, charOffset, distractors] */
export type RawDrillQuestion = [string, number, number, string, number, [string, string][]];

export interface FilteredDrillQuestion {
  word: string;
  kind: number;
  senseIndex: number;
  form: string;
  spot: number;
  distractors: [string, string][];
}

export interface DrillProgressRecord {
  answered: number;
  wrongIndices: number[];
  total: number;
  updatedAt: number;
}

export interface SearchHit {
  type: 'word' | 'root';
  key: string;
  label: string;
  sublabel: string;
  level?: CefrLevel;
  familyKey: string;
}

const DRILL_STORAGE_KEY = 'shadowflow.vocab.drills.v1';

let cachedIndex: VocabIndex | null = null;
let indexPromise: Promise<VocabIndex> | null = null;

const rawPackCache = new Map<number, Promise<Record<string, { note?: string; words: Record<string, unknown> }>>>();
const audioPackCache = new Map<number, Promise<Record<string, [Uint8Array, Uint8Array]>>>();
const drillCache = new Map<string, Promise<FilteredDrillQuestion[]>>();

let activeAudio: HTMLAudioElement | null = null;

export async function loadVocabIndex(): Promise<VocabIndex> {
  if (cachedIndex) return cachedIndex;
  if (!indexPromise) {
    indexPromise = fetch('/vocab/index.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<VocabIndex>;
      })
      .then((data) => {
        cachedIndex = data;
        return data;
      })
      .catch((err) => {
        indexPromise = null;
        throw err;
      });
  }
  return indexPromise;
}

export async function loadFamilyPack(
  index: VocabIndex,
  familyKey: string
): Promise<FamilyPackData> {
  const family = index.families[familyKey];
  if (!family) throw new Error(`Không tìm thấy gốc từ "${familyKey}"`);

  const packNum = family.file[0];
  let packPromise = rawPackCache.get(packNum);
  if (!packPromise) {
    packPromise = fetch(`/api/vocab/words/${packNum}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .catch((err) => {
        rawPackCache.delete(packNum);
        throw err;
      });
    rawPackCache.set(packNum, packPromise);
  }

  const allPacks = await packPromise;
  const raw = allPacks[familyKey];
  if (!raw) throw new Error(`Thiếu dữ liệu chi tiết cho gốc "${family.label}"`);

  const rawRoot = (raw.words?.[familyKey] || {}) as RootDetail;
  const allowedSet = new Set(family.words);

  const filteredWords: Record<string, WordDetail> = {};
  for (const w of family.words) {
    const detail = raw.words?.[w] as WordDetail | undefined;
    if (detail) {
      filteredWords[w] = {
        ...detail,
        level: index.words[w]?.l ?? detail.level,
      };
    }
  }

  const filteredExamples = Array.isArray(rawRoot.examples)
    ? rawRoot.examples.filter((ex) => allowedSet.has(ex) || Object.hasOwn(index.words, ex))
    : [];

  return {
    note: raw.note,
    root: {
      ...rawRoot,
      examples: filteredExamples,
    },
    words: filteredWords,
  };
}

function decodeVoicePack(buffer: ArrayBuffer): Record<string, [Uint8Array, Uint8Array]> {
  const bytes = new Uint8Array(buffer);
  const end = bytes.length - 4;
  const tocSize = new DataView(buffer).getUint32(end, true);
  const toc = JSON.parse(new TextDecoder().decode(bytes.subarray(end - tocSize, end))) as [
    string,
    number,
    number,
  ][];
  const out: Record<string, [Uint8Array, Uint8Array]> = {};
  let offset = 0;
  for (const [word, ukSize, usSize] of toc) {
    const uk = bytes.subarray(offset, offset + ukSize);
    offset += ukSize;
    const us = bytes.subarray(offset, offset + usSize);
    offset += usSize;
    out[word] = [uk, us];
  }
  return out;
}

function speakFallback(text: string, accent: 'UK' | 'US') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const langTag = accent === 'UK' ? 'en-GB' : 'en-US';
  const utter = new SpeechSynthesisUtterance(text);
  const voice = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang.replace('_', '-') === langTag);
  if (voice) utter.voice = voice;
  utter.lang = langTag;
  utter.rate = 0.92;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}

export async function playWordAudio(
  index: VocabIndex,
  familyKey: string,
  word: string,
  accent: 'UK' | 'US'
): Promise<void> {
  const family = index.families[familyKey];
  if (!family) {
    speakFallback(word, accent);
    return;
  }

  const audioId = family.file[1];
  try {
    let packPromise = audioPackCache.get(audioId);
    if (!packPromise) {
      packPromise = fetch(`/api/vocab/audio/${audioId}.mp3`)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        })
        .then(decodeVoicePack)
        .catch((err) => {
          audioPackCache.delete(audioId);
          throw err;
        });
      audioPackCache.set(audioId, packPromise);
    }

    const pack = await packPromise;
    const clip = pack[word]?.[accent === 'UK' ? 0 : 1];
    if (!clip || clip.byteLength === 0) {
      speakFallback(word, accent);
      return;
    }

    const blob = new Blob([new Uint8Array(clip)], { type: 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    if (!activeAudio) activeAudio = new Audio();
    activeAudio.pause();
    activeAudio.src = url;
    activeAudio.onended = () => URL.revokeObjectURL(url);
    activeAudio.onerror = () => {
      URL.revokeObjectURL(url);
      speakFallback(word, accent);
    };
    await activeAudio.play();
  } catch {
    speakFallback(word, accent);
  }
}

export function filterDrillQuestions(
  raw: RawDrillQuestion[],
  allowedWords: Record<string, VocabWordMeta>
): FilteredDrillQuestion[] {
  const out: FilteredDrillQuestion[] = [];
  for (const [word, kind, senseIndex, form, spot, wrong] of raw) {
    if (!Object.hasOwn(allowedWords, word)) continue;
    const distractors = wrong.filter(([x]) => Object.hasOwn(allowedWords, x));
    if (distractors.length === 0) continue;
    out.push({ word, kind, senseIndex, form, spot, distractors });
  }
  return out;
}

export async function loadDrillQuestions(
  index: VocabIndex,
  familyKey: string
): Promise<FilteredDrillQuestion[]> {
  let promise = drillCache.get(familyKey);
  if (!promise) {
    promise = fetch(`/api/vocab/drill/${familyKey}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<RawDrillQuestion[]>;
      })
      .then((raw) => filterDrillQuestions(raw, index.words))
      .catch((err) => {
        drillCache.delete(familyKey);
        throw err;
      });
    drillCache.set(familyKey, promise);
  }
  return promise;
}

function normalizeQuery(str: string): string {
  return str
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

export function searchVocab(index: VocabIndex, rawQuery: string, limit = 16): SearchHit[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];
  const qNorm = normalizeQuery(q);

  const hits: SearchHit[] = [];
  const seen = new Set<string>();

  // 1. Exact word or oddForm hit first
  const oddTarget = index.oddForms[q];
  if (Object.hasOwn(index.words, q)) {
    const meta = index.words[q];
    const fam = index.families[meta.f];
    hits.push({
      type: 'word',
      key: q,
      label: q,
      sublabel: fam ? `${fam.label} · ${fam.glossVi}` : meta.f,
      level: meta.l,
      familyKey: meta.f,
    });
    seen.add(`w:${q}`);
  } else if (oddTarget && Object.hasOwn(index.words, oddTarget)) {
    const meta = index.words[oddTarget];
    const fam = index.families[meta.f];
    hits.push({
      type: 'word',
      key: oddTarget,
      label: oddTarget,
      sublabel: `${q} → ${fam ? fam.label : meta.f}`,
      level: meta.l,
      familyKey: meta.f,
    });
    seen.add(`w:${oddTarget}`);
  }

  // 2. Prefix match on roots (label, variants, or Vietnamese/English gloss)
  for (const [fk, fam] of Object.entries(index.families)) {
    if (hits.length >= limit) break;
    const labelNorm = normalizeQuery(fam.label);
    const glossNorm = normalizeQuery(fam.glossVi);
    const glossEnNorm = normalizeQuery(fam.glossEn);
    const variantHit = fam.variants.some((v) => normalizeQuery(v).includes(qNorm));

    if (
      labelNorm.includes(qNorm) ||
      glossNorm.includes(qNorm) ||
      (glossEnNorm && glossEnNorm.includes(qNorm)) ||
      variantHit
    ) {
      hits.push({
        type: 'root',
        key: fk,
        label: fam.label,
        sublabel: `${fam.glossVi} · ${fam.words.length} từ`,
        familyKey: fk,
      });
      seen.add(`r:${fk}`);
    }
  }

  // 3. Word prefix & substring matches (B2 and below only)
  const startsWith: string[] = [];
  const includes: string[] = [];
  for (const w of Object.keys(index.words)) {
    if (seen.has(`w:${w}`)) continue;
    if (w.startsWith(q)) startsWith.push(w);
    else if (q.length >= 3 && w.includes(q)) includes.push(w);
  }

  for (const w of [...startsWith, ...includes]) {
    if (hits.length >= limit) break;
    const meta = index.words[w];
    const fam = index.families[meta.f];
    hits.push({
      type: 'word',
      key: w,
      label: w,
      sublabel: fam ? `${fam.label} · ${fam.glossVi}` : meta.f,
      level: meta.l,
      familyKey: meta.f,
    });
  }

  return hits;
}

export function loadDrillProgress(): Record<string, DrillProgressRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DRILL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveDrillProgress(map: Record<string, DrillProgressRecord>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DRILL_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors.
  }
}
