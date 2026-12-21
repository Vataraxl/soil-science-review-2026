import { UserProgressState } from '../types/soil';

// 持久化存储键名（遵循 file:// 离线安全规范）
export const STORAGE_KEY = 'soil_review_2026_v1';

export function createDefaultProgress(): UserProgressState {
  return {
    masteredKpIds: [],
    blankRecords: {},
    sm2: {},
    mistakes: {},
    examHistory: [],
  };
}

/**
 * 内存降级兜底：极少数受限浏览环境禁止 file:// 下访问 localStorage 时保证页面正常使用
 */
let memoryFallback: UserProgressState | null = null;

function isValidProgressShape(raw: unknown): raw is Partial<UserProgressState> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw);
}

export function normalizeProgress(raw: unknown): UserProgressState {
  const base = createDefaultProgress();
  if (!isValidProgressShape(raw)) return base;

  return {
    masteredKpIds: Array.isArray(raw.masteredKpIds)
      ? raw.masteredKpIds.filter((id): id is string => typeof id === 'string')
      : [],
    blankRecords:
      raw.blankRecords && typeof raw.blankRecords === 'object' && !Array.isArray(raw.blankRecords)
        ? raw.blankRecords
        : {},
    sm2:
      raw.sm2 && typeof raw.sm2 === 'object' && !Array.isArray(raw.sm2) ? raw.sm2 : {},
    mistakes:
      raw.mistakes && typeof raw.mistakes === 'object' && !Array.isArray(raw.mistakes)
        ? raw.mistakes
        : {},
    examHistory: Array.isArray(raw.examHistory) ? raw.examHistory : [],
  };
}

export function loadProgress(): UserProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return memoryFallback ?? createDefaultProgress();
    }
    const parsed = JSON.parse(raw);
    const normalized = normalizeProgress(parsed);
    memoryFallback = normalized;
    return normalized;
  } catch {
    return memoryFallback ?? createDefaultProgress();
  }
}

export function saveProgress(state: UserProgressState): boolean {
  memoryFallback = state;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function exportProgressJson(state: UserProgressState): string {
  return JSON.stringify(
    {
      schema: STORAGE_KEY,
      exportedAt: new Date().toISOString(),
      data: state,
    },
    null,
    2,
  );
}

export function importProgressJson(jsonText: string): UserProgressState {
  const parsed = JSON.parse(jsonText);
  if (parsed && typeof parsed === 'object' && 'data' in parsed && isValidProgressShape(parsed.data)) {
    return normalizeProgress(parsed.data);
  }
  if (isValidProgressShape(parsed)) {
    return normalizeProgress(parsed);
  }
  throw new Error('JSON 文件格式不正确，未找到有效学习进度数据。');
}

export function clearProgress(): UserProgressState {
  const empty = createDefaultProgress();
  memoryFallback = empty;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 忽略受限环境错误
  }
  return empty;
}
