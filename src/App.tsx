import { useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  ClipboardCheck,
  Flame,
  History,
  Layers,
  Moon,
  RefreshCw,
  Sun,
  Type,
} from 'lucide-react';
import { DebriefPanel } from './components/DebriefPanel';
import { DrillPanel } from './components/DrillPanel';
import { HistorySettingsPanel } from './components/HistorySettingsPanel';
import { KnowledgePanel } from './components/KnowledgePanel';
import { UpdateGuidePanel } from './components/UpdateGuidePanel';
import { createDefaultCaseInput } from './engine/textParser';
import type { CaseInput, DebriefRecord, TpViewMode, WeaknessStat } from './types/ems';
import {
  type FontScale,
  type ThemeMode,
  loadDebriefRecords,
  loadFontScale,
  loadPinnedDocIds,
  loadThemeMode,
  loadTpViewMode,
  loadWeaknessStats,
  recordDrillAttempt,
  recordWeaknessTriggers,
  saveDebriefRecord,
  saveFontScale,
  saveThemeMode,
  saveTpViewMode,
  togglePinnedDocId,
} from './utils/storage';

type MainTab = 'debrief' | 'drill' | 'knowledge' | 'history' | 'update_guide';

export function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('debrief');
  const [tpMode, setTpMode] = useState<TpViewMode>(() => loadTpViewMode());
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadThemeMode());
  const [fontScale, setFontScale] = useState<FontScale>(() => loadFontScale());
  const [pinnedDocIds, setPinnedDocIds] = useState<string[]>(() => loadPinnedDocIds());
  const [caseInput, setCaseInput] = useState<CaseInput>(() => createDefaultCaseInput());
  const [records, setRecords] = useState<DebriefRecord[]>(() => loadDebriefRecords());
  const [weaknessStats, setWeaknessStats] = useState<Record<string, WeaknessStat>>(() =>
    loadWeaknessStats()
  );
  const [focusTags, setFocusTags] = useState<string[]>([]);

  useEffect(() => {
    document.documentElement.dataset.theme = themeMode;
    saveThemeMode(themeMode);
  }, [themeMode]);

  useEffect(() => {
    document.documentElement.dataset.font = fontScale;
    saveFontScale(fontScale);
  }, [fontScale]);

  const handleTpModeChange = (mode: TpViewMode) => {
    setTpMode(mode);
    saveTpViewMode(mode);
  };

  const handleTogglePin = (id: string) => {
    setPinnedDocIds(togglePinnedDocId(id));
  };

  const handleSaveDebrief = (record: DebriefRecord) => {
    const nextRecords = saveDebriefRecord(record);
    setRecords(nextRecords);
    if (record.result.weaknessTags.length > 0) {
      const nextStats = recordWeaknessTriggers(record.result.weaknessTags);
      setWeaknessStats(nextStats);
    }
  };

  const handleStartTargetedDrill = (tags: string[]) => {
    setFocusTags(tags);
    setActiveTab('drill');
  };

  const handleRecordAttempt = (tag: string, isCorrect: boolean) => {
    const nextStats = recordDrillAttempt(tag, isCorrect);
    setWeaknessStats(nextStats);
  };

  const handleLoadRecordIntoDebrief = (record: DebriefRecord) => {
    setCaseInput(record.input);
    setActiveTab('debrief');
  };

  const navItems: Array<{
    id: MainTab;
    label: string;
    shortLabel: string;
    icon: typeof ClipboardCheck;
    activeClass: string;
  }> = [
    {
      id: 'debrief',
      label: '案後覆盤中心',
      shortLabel: '覆盤',
      icon: ClipboardCheck,
      activeClass: 'bg-sky-500 text-slate-950',
    },
    {
      id: 'drill',
      label: '弱點追蹤與學習訓練',
      shortLabel: '訓練',
      icon: Flame,
      activeClass: 'bg-sky-500 text-slate-950',
    },
    {
      id: 'knowledge',
      label: '三合一規範知識庫',
      shortLabel: '知識庫',
      icon: BookOpen,
      activeClass: 'bg-sky-500 text-slate-950',
    },
    {
      id: 'history',
      label: `覆盤紀錄與設定 (${records.length})`,
      shortLabel: '紀錄',
      icon: History,
      activeClass: 'bg-sky-500 text-slate-950',
    },
    {
      id: 'update_guide',
      label: '版本更新指南',
      shortLabel: '更新指南',
      icon: RefreshCw,
      activeClass: 'bg-emerald-500 text-slate-950',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* 頂部導覽列 */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-3 space-y-2.5">
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-400 ring-1 ring-rose-500/40">
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-sm sm:text-base font-bold text-slate-100">
                    臺北市 EMT 救護規範覆盤與訓練系統
                  </h1>
                  <p className="text-[11px] text-slate-400 hidden sm:block">
                    115.04.09 作業程序手冊（第六版）× 115.04.09 單項技術 × 107.01.16 勤務程序彙編
                  </p>
                </div>
              </div>

              {/* 手機版快捷顯示設定（深淺色 + 字體） */}
              <div className="flex items-center gap-1 md:hidden">
                <button
                  onClick={() => setThemeMode((m) => (m === 'dark' ? 'light' : 'dark'))}
                  title="切換深色／淺色模式"
                  className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300"
                >
                  {themeMode === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-sky-400" />}
                </button>
                <button
                  onClick={() => setFontScale((f) => (f === 'normal' ? 'large' : 'normal'))}
                  title="切換標準／大字體"
                  className={`rounded-lg border border-slate-800 px-2 py-1.5 text-xs font-bold ${
                    fontScale === 'large' ? 'bg-sky-500 text-slate-950' : 'bg-slate-900 text-slate-300'
                  }`}
                >
                  {fontScale === 'large' ? 'A+' : 'A'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* TP 層級切換器 */}
              <div className="flex flex-1 md:flex-initial items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1">
                <Layers className="ml-1.5 h-3.5 w-3.5 shrink-0 text-violet-400" />
                {(
                  [
                    { id: 'highlight_tp', label: '凸顯 TP' },
                    { id: 'all', label: '全部' },
                    { id: 'basic_only', label: '僅基礎' },
                  ] as Array<{ id: TpViewMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => handleTpModeChange(m.id)}
                    className={`flex-1 md:flex-initial rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      tpMode === m.id
                        ? m.id === 'highlight_tp'
                          ? 'bg-violet-500 text-white'
                          : 'bg-sky-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* 桌面版顯示設定（深淺色 + 字體） */}
              <div className="hidden md:flex items-center gap-1.5">
                <button
                  onClick={() => setThemeMode((m) => (m === 'dark' ? 'light' : 'dark'))}
                  title="切換深色／淺色模式"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  {themeMode === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-sky-400" />}
                  <span>{themeMode === 'dark' ? '淺色' : '深色'}</span>
                </button>
                <button
                  onClick={() => setFontScale((f) => (f === 'normal' ? 'large' : 'normal'))}
                  title="切換標準／大字體"
                  className={`inline-flex items-center gap-1 rounded-xl border border-slate-800 px-2.5 py-1.5 text-xs font-bold ${
                    fontScale === 'large'
                      ? 'bg-sky-500 text-slate-950 border-sky-500'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Type className="h-3.5 w-3.5" />
                  <span>{fontScale === 'large' ? '大字體' : '標準字'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* 桌面版主分頁選單 */}
          <nav className="hidden md:flex flex-wrap gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    activeTab === item.id
                      ? item.activeClass
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* 主內容區（手機版預留底部導覽列空間） */}
      <main className="mx-auto max-w-7xl px-4 py-5 pb-24 md:pb-6">
        {activeTab === 'debrief' && (
          <DebriefPanel
            tpMode={tpMode}
            input={caseInput}
            onInputChange={setCaseInput}
            onSaveDebrief={handleSaveDebrief}
            onStartTargetedDrill={handleStartTargetedDrill}
          />
        )}
        {activeTab === 'drill' && (
          <DrillPanel
            tpMode={tpMode}
            weaknessStats={weaknessStats}
            focusTags={focusTags}
            onClearFocusTags={() => setFocusTags([])}
            onRecordAttempt={handleRecordAttempt}
          />
        )}
        {activeTab === 'knowledge' && (
          <KnowledgePanel
            tpMode={tpMode}
            pinnedDocIds={pinnedDocIds}
            onTogglePin={handleTogglePin}
          />
        )}
        {activeTab === 'history' && (
          <HistorySettingsPanel
            records={records}
            onRecordsChange={setRecords}
            onWeaknessesChange={setWeaknessStats}
            onLoadRecordIntoDebrief={handleLoadRecordIntoDebrief}
          />
        )}
        {activeTab === 'update_guide' && <UpdateGuidePanel />}
      </main>

      {/* 手機版底部固定導覽列 */}
      <nav className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 border-t border-slate-800 bg-slate-950/95 backdrop-blur md:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-bold transition ${
                active
                  ? item.id === 'update_guide'
                    ? 'text-emerald-400'
                    : 'text-sky-400'
                  : 'text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
