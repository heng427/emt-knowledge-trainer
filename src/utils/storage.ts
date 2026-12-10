import { WEAKNESS_LABELS } from '../data/drills';
import type { DebriefRecord, TpViewMode, WeaknessStat } from '../types/ems';

const KEYS = {
  records: 'emt_trainer_records_v1',
  weaknesses: 'emt_trainer_weaknesses_v1',
  tpMode: 'emt_trainer_tp_mode_v1',
  geminiKey: 'emt_trainer_gemini_key_v1',
  themeMode: 'emt_trainer_theme_v1',
  fontScale: 'emt_trainer_font_scale_v1',
  pinnedDocs: 'emt_trainer_pinned_docs_v1',
};

export type ThemeMode = 'dark' | 'light';
export type FontScale = 'normal' | 'large';

export function loadDebriefRecords(): DebriefRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.records);
    return raw ? (JSON.parse(raw) as DebriefRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveDebriefRecord(record: DebriefRecord): DebriefRecord[] {
  const current = loadDebriefRecords();
  const next = [record, ...current].slice(0, 100);
  localStorage.setItem(KEYS.records, JSON.stringify(next));
  return next;
}

export function deleteDebriefRecord(id: string): DebriefRecord[] {
  const next = loadDebriefRecords().filter((r) => r.id !== id);
  localStorage.setItem(KEYS.records, JSON.stringify(next));
  return next;
}

export function loadWeaknessStats(): Record<string, WeaknessStat> {
  try {
    const raw = localStorage.getItem(KEYS.weaknesses);
    return raw ? (JSON.parse(raw) as Record<string, WeaknessStat>) : {};
  } catch {
    return {};
  }
}

export function recordWeaknessTriggers(tags: string[]): Record<string, WeaknessStat> {
  const stats = loadWeaknessStats();
  const now = new Date().toISOString();
  for (const tag of tags) {
    const existing = stats[tag];
    stats[tag] = {
      tag,
      label: WEAKNESS_LABELS[tag] || tag,
      triggerCount: (existing?.triggerCount ?? 0) + 1,
      drillCorrect: existing?.drillCorrect ?? 0,
      drillAttempted: existing?.drillAttempted ?? 0,
      lastTriggeredAt: now,
    };
  }
  localStorage.setItem(KEYS.weaknesses, JSON.stringify(stats));
  return stats;
}

export function recordDrillAttempt(
  tag: string,
  isCorrect: boolean
): Record<string, WeaknessStat> {
  const stats = loadWeaknessStats();
  const existing = stats[tag];
  stats[tag] = {
    tag,
    label: WEAKNESS_LABELS[tag] || tag,
    triggerCount: existing?.triggerCount ?? 0,
    drillCorrect: (existing?.drillCorrect ?? 0) + (isCorrect ? 1 : 0),
    drillAttempted: (existing?.drillAttempted ?? 0) + 1,
    lastTriggeredAt: existing?.lastTriggeredAt ?? new Date().toISOString(),
  };
  localStorage.setItem(KEYS.weaknesses, JSON.stringify(stats));
  return stats;
}

export function loadTpViewMode(): TpViewMode {
  const val = localStorage.getItem(KEYS.tpMode);
  if (val === 'all' || val === 'basic_only' || val === 'highlight_tp') return val;
  return 'highlight_tp';
}

export function saveTpViewMode(mode: TpViewMode): void {
  localStorage.setItem(KEYS.tpMode, mode);
}

export function loadGeminiApiKey(): string {
  return localStorage.getItem(KEYS.geminiKey) || '';
}

export function saveGeminiApiKey(key: string): void {
  if (!key.trim()) {
    localStorage.removeItem(KEYS.geminiKey);
  } else {
    localStorage.setItem(KEYS.geminiKey, key.trim());
  }
}

export function loadThemeMode(): ThemeMode {
  return localStorage.getItem(KEYS.themeMode) === 'light' ? 'light' : 'dark';
}

export function saveThemeMode(mode: ThemeMode): void {
  localStorage.setItem(KEYS.themeMode, mode);
}

export function loadFontScale(): FontScale {
  return localStorage.getItem(KEYS.fontScale) === 'large' ? 'large' : 'normal';
}

export function saveFontScale(scale: FontScale): void {
  localStorage.setItem(KEYS.fontScale, scale);
}

export function loadPinnedDocIds(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.pinnedDocs);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function togglePinnedDocId(id: string): string[] {
  const current = loadPinnedDocIds();
  const next = current.includes(id) ? current.filter((x) => x !== id) : [id, ...current];
  localStorage.setItem(KEYS.pinnedDocs, JSON.stringify(next));
  return next;
}

export function exportBackupJson(): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      records: loadDebriefRecords(),
      weaknesses: loadWeaknessStats(),
    },
    null,
    2
  );
}

export function importBackupJson(jsonText: string): {
  records: DebriefRecord[];
  weaknesses: Record<string, WeaknessStat>;
} {
  const parsed = JSON.parse(jsonText) as {
    records?: DebriefRecord[];
    weaknesses?: Record<string, WeaknessStat>;
  };
  const records = Array.isArray(parsed.records) ? parsed.records : [];
  const weaknesses = parsed.weaknesses && typeof parsed.weaknesses === 'object' ? parsed.weaknesses : {};
  localStorage.setItem(KEYS.records, JSON.stringify(records));
  localStorage.setItem(KEYS.weaknesses, JSON.stringify(weaknesses));
  return { records, weaknesses };
}
