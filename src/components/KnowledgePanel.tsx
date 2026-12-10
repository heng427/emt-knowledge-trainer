import React, { useMemo, useState } from 'react';
import { BookOpen, FileText, HeartPulse, Search, ShieldAlert, Star, Wrench } from 'lucide-react';
import { ADMIN_PROCEDURES } from '../data/adminProcedures';
import { EKG_LOCATION_TABLE, PROTOCOLS } from '../data/protocols';
import { SKILLS } from '../data/skills';
import { SOURCE_SUMMARY_TEXT } from '../data/sources';
import type { TpViewMode } from '../types/ems';
import { EmtLevelBadge } from './EmtBadges';

interface KnowledgePanelProps {
  tpMode: TpViewMode;
  pinnedDocIds: string[];
  onTogglePin: (id: string) => void;
}

type DocTab = 'protocols' | 'skills' | 'admin' | 'ekg';

export const KnowledgePanel: React.FC<KnowledgePanelProps> = ({
  tpMode,
  pinnedDocIds,
  onTogglePin,
}) => {
  const [subTab, setSubTab] = useState<DocTab>('protocols');
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [onlyPinned, setOnlyPinned] = useState(false);

  const q = query.trim().toLowerCase();
  const isPinned = (id: string) => pinnedDocIds.includes(id);

  const sortPinnedFirst = <T extends { id: string }>(list: T[]): T[] => {
    return [...list].sort((a, b) => Number(isPinned(b.id)) - Number(isPinned(a.id)));
  };

  const filteredProtocols = useMemo(() => {
    const list = PROTOCOLS.filter((p) => {
      if (tpMode === 'basic_only' && (p.emtLevel === 'EMTP_P' || p.emtLevel === 'EMTP_O')) {
        return false;
      }
      if (onlyPinned && !isPinned(p.id)) return false;
      if (catFilter !== 'ALL' && p.category !== catFilter) return false;
      if (!q) return true;
      const hay = `${p.code} ${p.title} ${p.summary} ${p.keyRules.join(' ')} ${p.thresholds.join(' ')} ${p.contraindications.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
    return sortPinnedFirst(list);
  }, [q, catFilter, tpMode, onlyPinned, pinnedDocIds]);

  const filteredSkills = useMemo(() => {
    const list = SKILLS.filter((s) => {
      if (tpMode === 'basic_only' && (s.emtLevel === 'EMTP_P' || s.emtLevel === 'EMTP_O')) {
        return false;
      }
      if (onlyPinned && !isPinned(s.id)) return false;
      if (!q) return true;
      const hay = `編號${s.number} ${s.title} ${s.category} ${s.steps.join(' ')} ${s.contraindications.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
    return sortPinnedFirst(list);
  }, [q, tpMode, onlyPinned, pinnedDocIds]);

  const filteredAdmins = useMemo(() => {
    const list = ADMIN_PROCEDURES.filter((a) => {
      if (onlyPinned && !isPinned(a.id)) return false;
      if (!q) return true;
      const hay = `${a.code} ${a.title} ${a.category} ${a.triggerCondition} ${a.rules.join(' ')} ${a.formsRequired.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
    return sortPinnedFirst(list);
  }, [q, onlyPinned, pinnedDocIds]);

  return (
    <div className="space-y-5">
      {/* 頂部搜尋與分頁 */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-100">三合一規範知識庫</h2>
            <p className="text-xs text-slate-400">{SOURCE_SUMMARY_TEXT}</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              onClick={() => setOnlyPinned((v) => !v)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                onlyPinned
                  ? 'bg-amber-400 text-slate-950'
                  : 'border border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${onlyPinned ? 'fill-slate-950' : 'text-amber-400'}`} />
              僅看收藏 ({pinnedDocIds.length})
            </button>
            <div className="relative w-full md:w-72">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜尋流程、藥名、數值或表單..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSubTab('protocols')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              subTab === 'protocols'
                ? 'bg-sky-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            115 作業程序 ({filteredProtocols.length})
          </button>
          <button
            onClick={() => setSubTab('skills')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              subTab === 'skills'
                ? 'bg-sky-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Wrench className="h-4 w-4" />
            115 單項技術 ({filteredSkills.length})
          </button>
          <button
            onClick={() => setSubTab('admin')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              subTab === 'admin'
                ? 'bg-sky-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <FileText className="h-4 w-4" />
            107 勤務與表單 ({filteredAdmins.length})
          </button>
          <button
            onClick={() => setSubTab('ekg')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              subTab === 'ekg'
                ? 'bg-rose-500 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <HeartPulse className="h-4 w-4" />
            附錄：12 導程定位表
          </button>
        </div>

        {subTab === 'protocols' && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(['ALL', 'G', 'A', 'O', 'M', 'T', 'S', 'Appendix'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setCatFilter(cat)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  catFilter === cat
                    ? 'bg-slate-200 text-slate-950'
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat === 'ALL' ? '全部分類' : cat === 'Appendix' ? '附錄' : `${cat} 系列`}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 內容列表 */}
      {subTab === 'protocols' && (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredProtocols.map((p) => {
            const isTp = p.emtLevel === 'EMTP_P' || p.emtLevel === 'EMTP_O';
            const pinned = isPinned(p.id);
            return (
              <div
                key={p.id}
                className={`rounded-2xl border p-4 space-y-3 ${
                  pinned
                    ? 'border-amber-500/50 bg-slate-900/80'
                    : tpMode === 'highlight_tp' && isTp
                      ? 'border-violet-500/50 bg-violet-950/20'
                      : 'border-slate-800 bg-slate-900/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold tracking-wider text-sky-400">{p.code}</span>
                    <h3 className="text-base font-bold text-slate-100">{p.title}</h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <EmtLevelBadge level={p.emtLevel} />
                    <button
                      onClick={() => onTogglePin(p.id)}
                      title={pinned ? '取消收藏' : '星號收藏置頂'}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
                    >
                      <Star
                        className={`h-4 w-4 ${pinned ? 'fill-amber-400 text-amber-400' : 'text-slate-500'}`}
                      />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-slate-300">{p.summary}</p>
                {p.thresholds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {p.thresholds.map((t, i) => (
                      <span
                        key={i}
                        className="rounded-md bg-sky-500/10 px-2 py-0.5 text-xs font-medium text-sky-300 ring-1 ring-sky-500/30"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                  {p.keyRules.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
                {p.contraindications.length > 0 && (
                  <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-2.5 text-xs text-rose-200 space-y-1">
                    <div className="flex items-center gap-1 font-bold text-rose-300">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      禁忌與紅線
                    </div>
                    {p.contraindications.map((c, i) => (
                      <div key={i}>• {c}</div>
                    ))}
                  </div>
                )}
                <div className="text-[11px] text-slate-500">出處：{p.sourceRef}</div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'skills' && (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredSkills.map((s) => {
            const pinned = isPinned(s.id);
            return (
              <div
                key={s.id}
                className={`rounded-2xl border p-4 space-y-3 ${
                  pinned
                    ? 'border-amber-500/50 bg-slate-900/80'
                    : tpMode === 'highlight_tp' && (s.emtLevel === 'EMTP_P' || s.emtLevel === 'EMTP_O')
                      ? 'border-violet-500/50 bg-violet-950/20'
                      : 'border-slate-800 bg-slate-900/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-emerald-400">
                      編號 {s.number}｜{s.category}
                    </span>
                    <h3 className="text-base font-bold text-slate-100">{s.title}</h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <EmtLevelBadge level={s.emtLevel} />
                    <button
                      onClick={() => onTogglePin(s.id)}
                      title={pinned ? '取消收藏' : '星號收藏置頂'}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
                    >
                      <Star
                        className={`h-4 w-4 ${pinned ? 'fill-amber-400 text-amber-400' : 'text-slate-500'}`}
                      />
                    </button>
                  </div>
                </div>
                <div className="text-xs text-slate-300">
                  <span className="font-semibold text-slate-200">適應症：</span>
                  {s.indications.join('；')}
                </div>
                {s.contraindications.length > 0 && (
                  <div className="text-xs text-rose-300">
                    <span className="font-semibold">禁忌症：</span>
                    {s.contraindications.join('；')}
                  </div>
                )}
                <ol className="space-y-1 text-xs text-slate-300 list-decimal pl-4">
                  {s.steps.map((st, i) => (
                    <li key={i}>{st}</li>
                  ))}
                </ol>
                {s.keyNotes.length > 0 && (
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 px-2.5 py-1.5 text-xs text-amber-200">
                    重點：{s.keyNotes.join('；')}
                  </div>
                )}
                <div className="text-[11px] text-slate-500">出處：{s.sourceRef}</div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'admin' && (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredAdmins.map((a) => {
            const pinned = isPinned(a.id);
            return (
              <div
                key={a.id}
                className={`rounded-2xl border p-4 space-y-3 ${
                  pinned
                    ? 'border-amber-500/50 bg-slate-900/80'
                    : 'border-slate-800 bg-slate-900/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-amber-400">
                      {a.code}｜{a.category}
                    </span>
                    <h3 className="text-base font-bold text-slate-100">{a.title}</h3>
                  </div>
                  <button
                    onClick={() => onTogglePin(a.id)}
                    title={pinned ? '取消收藏' : '星號收藏置頂'}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
                  >
                    <Star
                      className={`h-4 w-4 ${pinned ? 'fill-amber-400 text-amber-400' : 'text-slate-500'}`}
                    />
                  </button>
                </div>
                <div className="rounded-lg bg-slate-950/70 px-3 py-2 text-xs text-sky-200">
                  <span className="font-semibold text-sky-400">觸發條件：</span>
                  {a.triggerCondition}
                </div>
                <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                  {a.rules.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
                {a.formsRequired.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {a.formsRequired.map((f, i) => (
                      <span
                        key={i}
                        className="rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-300 ring-1 ring-amber-500/30"
                      >
                        應填表單：{f}
                      </span>
                    ))}
                  </div>
                )}
                {a.deadlineOrContact && (
                  <div className="text-xs font-medium text-rose-300">時效/窗口：{a.deadlineOrContact}</div>
                )}
                <div className="text-[11px] text-slate-500">出處：{a.sourceRef}</div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'ekg' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 overflow-x-auto">
          <h3 className="mb-3 text-base font-bold text-slate-100">
            附錄：12 導程心電圖呈急性心肌梗塞的定位與對位變化
          </h3>
          <table className="w-full min-w-[680px] text-left text-xs text-slate-300">
            <thead>
              <tr className="border-b border-slate-700 text-slate-200">
                <th className="py-2 pr-3">受損區域</th>
                <th className="py-2 pr-3">梗塞血管</th>
                <th className="py-2 pr-3">ST-T 變化</th>
                <th className="py-2 pr-3">對位 / 特殊表現</th>
                <th className="py-2">常見併發症與禁忌</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {EKG_LOCATION_TABLE.map((row) => (
                <tr key={row.region} className="hover:bg-slate-800/40">
                  <td className="py-2.5 pr-3 font-semibold text-slate-100">{row.region}</td>
                  <td className="py-2.5 pr-3 text-sky-300">{row.artery}</td>
                  <td className="py-2.5 pr-3 font-medium text-rose-300">{row.leads}</td>
                  <td className="py-2.5 pr-3">{row.reciprocalOrSpecial}</td>
                  <td className="py-2.5">{row.complications}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
