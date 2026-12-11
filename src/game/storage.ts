import Taro from '@/platform/runtime';
import {
  ARCHIVE_SAVES_STORAGE_KEY,
  buildGlobalCharacterArchiveFromSlots,
  buildSavedArchiveSlot,
  CARRYOVER_STORAGE_KEY,
  CHARACTER_ARCHIVE_STORAGE_KEY,
  ENDINGS_STORAGE_KEY,
  hydrateSagaState,
  SAVE_STORAGE_KEY,
  TIMELINES_STORAGE_KEY,
  toPureSerializableSagaState,
} from './engine';
import type {
  CompletedTimeline,
  EndingId,
  GlobalCharacterArchive,
  SagaState,
  SavedArchiveSlot,
} from './types';

const DOC_LARGE_FONT_KEY = 'hq_uni_sim_doc_large_font_v1';

let archivesCache: SavedArchiveSlot[] | null = null;
const pendingWrites = new Map<string, unknown>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function writeStorageAsync(key: string, data: unknown): void {
  try {
    const p = Taro.setStorage({ key, data });
    if (p && typeof (p as Promise<unknown>).catch === 'function') {
      (p as Promise<unknown>).catch(() => {
        try {
          Taro.setStorageSync(key, data);
        } catch {
          // ignore storage quota errors
        }
      });
    }
  } catch {
    try {
      Taro.setStorageSync(key, data);
    } catch {
      // ignore
    }
  }
}

function enqueueStorageWrite(key: string, data: unknown, immediate = false): void {
  pendingWrites.set(key, data);
  if (immediate) {
    flushPendingPersistence();
    return;
  }
  if (flushTimer) {
    clearTimeout(flushTimer);
  }
  flushTimer = setTimeout(() => {
    flushTimer = null;
    const entries = Array.from(pendingWrites.entries());
    pendingWrites.clear();
    for (const [k, v] of entries) {
      writeStorageAsync(k, v);
    }
  }, 320);
}

/** 切后台、返回主页或达成结局时立即同步刷盘，杜绝任何进度丢失 */
export function flushPendingPersistence(): void {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (pendingWrites.size === 0) return;
  const entries = Array.from(pendingWrites.entries());
  pendingWrites.clear();
  for (const [key, data] of entries) {
    try {
      Taro.setStorageSync(key, data);
    } catch {
      // ignore storage quota errors
    }
  }
}

export function loadDocLargeFont(): boolean {
  try {
    return Taro.getStorageSync(DOC_LARGE_FONT_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveDocLargeFont(enabled: boolean): void {
  enqueueStorageWrite(DOC_LARGE_FONT_KEY, enabled ? '1' : '0');
}

export function loadStoredEndings(): EndingId[] {
  try {
    const raw = Taro.getStorageSync(ENDINGS_STORAGE_KEY);
    if (Array.isArray(raw)) return raw as EndingId[];
  } catch {
    // ignore
  }
  return [];
}

export function saveStoredEndings(list: EndingId[]): void {
  enqueueStorageWrite(ENDINGS_STORAGE_KEY, list, true);
}

export function loadCompletedTimelines(): CompletedTimeline[] {
  try {
    const raw = Taro.getStorageSync(TIMELINES_STORAGE_KEY);
    if (Array.isArray(raw)) return raw as CompletedTimeline[];
  } catch {
    // ignore
  }
  return [];
}

export function saveCompletedTimelines(list: CompletedTimeline[]): void {
  enqueueStorageWrite(TIMELINES_STORAGE_KEY, list, true);
}

function loadStoredCharacterArchive(): GlobalCharacterArchive | null {
  try {
    const raw = Taro.getStorageSync(CHARACTER_ARCHIVE_STORAGE_KEY);
    if (raw && typeof raw === 'object') {
      return raw as GlobalCharacterArchive;
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveStoredCharacterArchive(archive: GlobalCharacterArchive): void {
  enqueueStorageWrite(CHARACTER_ARCHIVE_STORAGE_KEY, archive);
}

function readSavedRunFromDisk(): SagaState | null {
  try {
    const raw = Taro.getStorageSync(SAVE_STORAGE_KEY);
    return hydrateSagaState(raw);
  } catch {
    return null;
  }
}

function readSavedArchivesFromDisk(legacyRun: SagaState | null): SavedArchiveSlot[] {
  try {
    const raw = Taro.getStorageSync(ARCHIVE_SAVES_STORAGE_KEY);
    if (Array.isArray(raw) && raw.length > 0) {
      return raw as SavedArchiveSlot[];
    }
  } catch {
    // ignore
  }
  if (legacyRun && legacyRun.phase !== 'setup') {
    const migrated = [buildSavedArchiveSlot(legacyRun)];
    enqueueStorageWrite(ARCHIVE_SAVES_STORAGE_KEY, migrated);
    return migrated;
  }
  return [];
}

/**
 * 冷启动单次读盘引导：每个存储键仅读取一次，消除旧版首屏重复读取两遍 1MB 存档的性能浪费。
 */
export function bootstrapStorageSnapshot(): {
  savedRun: SagaState | null;
  savedArchives: SavedArchiveSlot[];
  globalCharArchive: GlobalCharacterArchive;
  unlockedEndings: EndingId[];
  completedTimelines: CompletedTimeline[];
  docLargeFont: boolean;
} {
  const savedRun = readSavedRunFromDisk();
  const savedArchives = readSavedArchivesFromDisk(savedRun);
  archivesCache = savedArchives;

  const storedChar = loadStoredCharacterArchive();
  const globalCharArchive = buildGlobalCharacterArchiveFromSlots(
    storedChar,
    savedArchives,
    savedRun,
  );
  if (!storedChar) {
    enqueueStorageWrite(CHARACTER_ARCHIVE_STORAGE_KEY, globalCharArchive);
  }

  return {
    savedRun,
    savedArchives,
    globalCharArchive,
    unlockedEndings: loadStoredEndings(),
    completedTimelines: loadCompletedTimelines(),
    docLargeFont: loadDocLargeFont(),
  };
}

export function getCachedSavedArchives(): SavedArchiveSlot[] {
  if (archivesCache !== null) return archivesCache;
  archivesCache = readSavedArchivesFromDisk(readSavedRunFromDisk());
  return archivesCache;
}

/**
 * 内存缓存式更新多档槽位 + 异步防抖落盘：
 * 彻底消除每次操作先同步读 1MB 存档列表再同步写回 1MB 的主线程卡顿！
 */
export function upsertSavedArchiveCached(
  state: SagaState,
  immediate = false,
): SavedArchiveSlot[] {
  const existing = getCachedSavedArchives();
  if (state.phase === 'setup') return existing;
  const slot = buildSavedArchiveSlot(state);
  const filtered = existing.filter((s) => s.runId !== slot.runId);
  const next = [slot, ...filtered].slice(0, 6);
  archivesCache = next;
  enqueueStorageWrite(ARCHIVE_SAVES_STORAGE_KEY, next, immediate);
  return next;
}

/** 删除指定存档槽位（立即同步落盘；若删掉的是当前最新自动档则同步替换为剩余最新档或清空） */
export function deleteSavedArchiveCached(
  runId: string,
): { nextArchives: SavedArchiveSlot[]; nextLatestRun: SagaState | null } {
  const existing = getCachedSavedArchives();
  const nextArchives = existing.filter((s) => s.runId !== runId);
  archivesCache = nextArchives;
  enqueueStorageWrite(ARCHIVE_SAVES_STORAGE_KEY, nextArchives, true);

  let nextLatestRun: SagaState | null = null;
  try {
    const currentRaw = Taro.getStorageSync(SAVE_STORAGE_KEY);
    const currentRun = hydrateSagaState(currentRaw);
    if (!currentRun || currentRun.runId === runId) {
      if (nextArchives.length > 0) {
        const replacement = hydrateSagaState(nextArchives[0].latestStateJson);
        nextLatestRun = replacement;
        if (replacement) {
          enqueueStorageWrite(SAVE_STORAGE_KEY, toPureSerializableSagaState(replacement), true);
        } else {
          Taro.removeStorageSync(SAVE_STORAGE_KEY);
        }
      } else {
        Taro.removeStorageSync(SAVE_STORAGE_KEY);
      }
    } else {
      nextLatestRun = currentRun;
    }
  } catch {
    // ignore storage errors
  }

  return { nextArchives, nextLatestRun };
}

const GLOBAL_META_V27_KEY = 'hq_uni_sim_global_meta_v27_1';

export interface StoredGlobalMetaV27_1 {
  schemaVersion: '27.1';
  metaAnomalyNotes: string[];
  unlockedEndings: string[];
  archiveBoardEnabled: boolean;
}

export function loadStoredGlobalMetaV27(): StoredGlobalMetaV27_1 {
  try {
    const raw = Taro.getStorageSync(GLOBAL_META_V27_KEY);
    if (raw && typeof raw === 'object') {
      const obj = raw as Partial<StoredGlobalMetaV27_1>;
      return {
        schemaVersion: '27.1',
        metaAnomalyNotes: Array.isArray(obj.metaAnomalyNotes) ? obj.metaAnomalyNotes : [],
        unlockedEndings: Array.isArray(obj.unlockedEndings) ? obj.unlockedEndings : [],
        archiveBoardEnabled: Boolean(obj.archiveBoardEnabled),
      };
    }
  } catch {
    // ignore
  }
  return {
    schemaVersion: '27.1',
    metaAnomalyNotes: [],
    unlockedEndings: [],
    archiveBoardEnabled: false,
  };
}

export function saveStoredGlobalMetaV27(meta: StoredGlobalMetaV27_1): void {
  enqueueStorageWrite(GLOBAL_META_V27_KEY, meta, true);
}

export function schedulePersistRun(state: SagaState, immediate = false): void {
  if (state.phase !== 'setup') {
    enqueueStorageWrite(SAVE_STORAGE_KEY, toPureSerializableSagaState(state), immediate);
  }
  if (state.carryover) {
    enqueueStorageWrite(CARRYOVER_STORAGE_KEY, state.carryover, immediate);
  }
}
