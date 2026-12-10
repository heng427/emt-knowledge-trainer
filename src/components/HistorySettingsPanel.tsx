import React, { useState } from 'react';
import { BookCheck, Download, KeyRound, Trash2, Upload } from 'lucide-react';
import { PROTOCOL_SOURCES } from '../data/sources';
import type { DebriefRecord, WeaknessStat } from '../types/ems';
import {
  deleteDebriefRecord,
  exportBackupJson,
  importBackupJson,
  loadGeminiApiKey,
  saveGeminiApiKey,
} from '../utils/storage';

interface HistorySettingsPanelProps {
  records: DebriefRecord[];
  onRecordsChange: (next: DebriefRecord[]) => void;
  onWeaknessesChange: (next: Record<string, WeaknessStat>) => void;
  onLoadRecordIntoDebrief: (record: DebriefRecord) => void;
}

export const HistorySettingsPanel: React.FC<HistorySettingsPanelProps> = ({
  records,
  onRecordsChange,
  onWeaknessesChange,
  onLoadRecordIntoDebrief,
}) => {
  const [apiKey, setApiKey] = useState(() => loadGeminiApiKey());
  const [statusMsg, setStatusMsg] = useState('');

  const handleSaveKey = () => {
    saveGeminiApiKey(apiKey);
    setStatusMsg(apiKey.trim() ? '已儲存選配 Gemini API Key（僅存於本機瀏覽器）' : '已清除 Gemini API Key');
  };

  const handleExport = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `emt-debrief-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const res = importBackupJson(String(reader.result || ''));
        onRecordsChange(res.records);
        onWeaknessesChange(res.weaknesses);
        setStatusMsg(`已成功匯入 ${res.records.length} 筆覆盤紀錄。`);
      } catch {
        setStatusMsg('匯入失敗：JSON 格式不正確。');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* 本機隱私與選配 AI 解析設定 */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-sky-400" />
          <h2 className="text-base font-bold text-slate-100">本機備份與選配 AI 欄位解析設定</h2>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          本系統預設完全離線運作，所有覆盤紀錄與弱點統計皆只儲存在您的瀏覽器本機，絕不上傳雲端。輸入案例時請務必「去識別化」（勿填寫病患姓名、身分證字號）。
        </p>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="選配：輸入 Gemini API Key（僅用於將口語案例轉為表單欄位）"
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />
          <button
            onClick={handleSaveKey}
            className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400"
          >
            儲存設定
          </button>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <Download className="h-4 w-4" />
            匯出 JSON 備份
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700">
            <Upload className="h-4 w-4" />
            匯入 JSON 備份
            <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
          </label>
        </div>

        {statusMsg && <div className="text-xs font-medium text-emerald-400">{statusMsg}</div>}
      </div>

      {/* 歷史覆盤紀錄 */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-100">歷史覆盤紀錄 ({records.length})</h2>
        {records.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
            尚無覆盤紀錄。請至「案後覆盤中心」送出案例並儲存覆盤結果。
          </div>
        ) : (
          <div className="space-y-2.5">
            {records.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-100">{rec.input.caseCode}</span>
                    <span className="text-xs text-slate-400">
                      {new Date(rec.savedAt).toLocaleString('zh-TW')}
                    </span>
                    {rec.result.redFlags.length > 0 && (
                      <span className="rounded bg-rose-500/20 px-2 py-0.5 text-xs font-semibold text-rose-300">
                        {rec.result.redFlags.length} 紅旗
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 line-clamp-1">
                    {rec.input.notes || `年齡 ${rec.input.age ?? '未填'}｜SBP ${rec.input.sbp ?? '-'}`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onLoadRecordIntoDebrief(rec)}
                    className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-sky-300 hover:bg-slate-700"
                  >
                    重新載入檢視
                  </button>
                  <button
                    onClick={() => onRecordsChange(deleteDebriefRecord(rec.id))}
                    className="rounded-lg bg-slate-800 p-1.5 text-slate-400 hover:text-rose-400"
                    title="刪除紀錄"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 目前採用的規範版本 */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <BookCheck className="h-5 w-5 text-emerald-400" />
          <h2 className="text-base font-bold text-slate-100">目前採用的規範版本清單</h2>
        </div>
        <div className="space-y-2">
          {PROTOCOL_SOURCES.map((src) => (
            <div
              key={src.id}
              className="rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-xs space-y-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-100">
                  [{src.priority}] {src.title}
                </span>
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-300">
                  {src.edition}（{src.effectiveDate}）
                </span>
              </div>
              <p className="text-slate-400">{src.notes}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
