import React, { useState } from 'react';
import {
  BookCheck,
  Check,
  Copy,
  FilePlus2,
  FolderOpen,
  MessageSquarePlus,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { DEPRECATED_TERMS, PROTOCOL_SOURCES } from '../data/sources';

const DOC_FOLDER_PATH = '/Users/huangjianhua/.gemini/antigravity/scratch/emt-knowledge-trainer/doc';

const PROMPT_MAJOR_UPDATE = `我在專案的 doc/ 資料夾放入了新版 PDF，請依照 PROJECT_GUIDE.md 第 6 節的標準作業流程：
1. 執行 npm run doc:extract 抽取新版純文字，與現行版本比對差異，先列出一份「改版異動清單」讓我核對。
2. 核對確認後，同步更新 src/data/sources.ts、src/data/thresholds.ts、對應的知識庫、規則引擎與題庫（未變動的章節與 107 彙編保留條文維持不動）。
3. 補齊單元測試並執行 npm test && npm run build 確認全數通過。`;

const PROMPT_MINOR_AMENDMENT = `局裡發布了局部規定修訂（內容如我下方貼上的公文／說明），請幫我做「增量局部更新」：
1. 只針對這項變動更新 src/data/thresholds.ts（若涉及數值）、對應條文與 debriefEngine.ts 紅旗規則，不要動到其他未修訂章節。
2. 若有舊規定因此廢止，請將舊關鍵字加入 src/data/sources.ts 的 DEPRECATED_TERMS。
3. 補上測試案例並執行 npm test && npm run build 驗證。

【請在下方貼上公文文字或說明】：`;

const PROMPT_NEW_CHAT_EXPAND = `請先閱讀專案根目錄的 PROJECT_GUIDE.md，依照裡面規範的資料來源、115.04.09 版規則邊界與統一架構，幫我接續進行【第 2 批臨床章節擴充／第 3 批行政規定擴充／介面調整】。`;

export const UpdateGuidePanel: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // 忽略瀏覽器剪貼簿權限限制
    }
  };

  return (
    <div className="space-y-6">
      {/* 核心觀念摘要 */}
      <div className="rounded-2xl border border-sky-500/30 bg-sky-950/20 p-5 space-y-2.5">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-5 w-5 text-sky-400" />
          <h2 className="text-base font-bold text-slate-100">未來規範修正與改版更新指南</h2>
        </div>
        <p className="text-xs leading-relaxed text-slate-300">
          未來消防局發布新版手冊或單一公文修訂時，<strong className="text-sky-300">不需要整個資料庫重做</strong>，也不建議盲目整份覆蓋。本系統採用
          <strong className="text-sky-300">「增量差異更新（只改有變動處）＋ 自動化防呆測試」</strong>
          機制，更新規範時<strong>不會影響您本機已累積的覆盤紀錄與錯題本</strong>。您只要複製下方對應的指令貼給 AI 即可完成！
        </p>
      </div>

      {/* 情境一：整本手冊大改版 */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <FolderOpen className="h-5 w-5 text-emerald-400" />
          <h3 className="text-base font-bold text-slate-100">
            情境一：整本手冊大改版（例如未來推出第七版 PDF）
          </h3>
        </div>

        <ol className="space-y-2 text-xs text-slate-300 list-decimal pl-5 leading-relaxed">
          <li>
            <strong>放入新版 PDF</strong>：將新版 PDF 檔案放到專案的 <code className="rounded bg-slate-800 px-1.5 py-0.5 text-emerald-300">doc/</code> 資料夾內。
          </li>
          <li>
            <strong>貼上標準改版指令</strong>：複製下方「大改版更新指令」貼給 AI，系統會自動抽字比對並先列出「改版異動清單」給您核對。
          </li>
          <li>
            <strong>精準同步常數與章節</strong>：核對無誤後，AI 會先改 <code className="rounded bg-slate-800 px-1.5 py-0.5 text-sky-300">thresholds.ts</code>（數值門檻）與 <code className="rounded bg-slate-800 px-1.5 py-0.5 text-sky-300">sources.ts</code>（版本與廢止黑名單），再局部更新有異動的條文、紅旗與練習題。
          </li>
          <li>
            <strong>自動防呆驗證</strong>：自動執行 <code className="rounded bg-slate-800 px-1.5 py-0.5 text-amber-300">npm test</code> 檢查廢止舊詞黑名單、跨檔案斷鏈與紅旗邏輯。
          </li>
        </ol>

        <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-400">PDF 放置路徑（Mac 可用 ⌘+Shift+G 前往）</span>
            <button
              onClick={() => handleCopy('doc-path', DOC_FOLDER_PATH)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-sky-300 hover:bg-slate-700"
            >
              {copiedId === 'doc-path' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedId === 'doc-path' ? '已複製路徑' : '複製路徑'}
            </button>
          </div>
          <code className="block break-all text-xs text-emerald-300">{DOC_FOLDER_PATH}</code>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-slate-950/80 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-300">給 AI 的「大改版更新指令」（一鍵複製）</span>
            <button
              onClick={() => handleCopy('major-prompt', PROMPT_MAJOR_UPDATE)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              {copiedId === 'major-prompt' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedId === 'major-prompt' ? '已複製！' : '一鍵複製指令'}
            </button>
          </div>
          <pre className="whitespace-pre-wrap text-xs leading-relaxed text-slate-300 font-sans">
            {PROMPT_MAJOR_UPDATE}
          </pre>
        </div>
      </div>

      {/* 情境二：平時單點公文修正 */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <FilePlus2 className="h-5 w-5 text-amber-400" />
          <h3 className="text-base font-bold text-slate-100">
            情境二：平時單點公文／局部修訂（不用等新版 PDF）
          </h3>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          若局裡臨時發布單項異動（例如某藥物下放為預立醫囑、某表單傳真電話變更、某數值門檻微調），只需複製下方指令並附上公文文字或截圖即可。
        </p>

        <div className="rounded-xl border border-amber-500/30 bg-slate-950/80 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-amber-300">給 AI 的「單點公文修訂指令」（一鍵複製）</span>
            <button
              onClick={() => handleCopy('minor-prompt', PROMPT_MINOR_AMENDMENT)}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              {copiedId === 'minor-prompt' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedId === 'minor-prompt' ? '已複製！' : '一鍵複製指令'}
            </button>
          </div>
          <pre className="whitespace-pre-wrap text-xs leading-relaxed text-slate-300 font-sans">
            {PROMPT_MINOR_AMENDMENT}
          </pre>
        </div>
      </div>

      {/* 新對話窗接續擴充 & 常用指令 */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="h-5 w-5 text-violet-400" />
            <h3 className="text-base font-bold text-slate-100">開新對話窗接續開發指令</h3>
          </div>
          <p className="text-xs text-slate-400">
            開啟本專案工作區後另開新對話窗時，貼上這句即可無縫延續架構與規則：
          </p>
          <div className="rounded-xl border border-violet-500/30 bg-slate-950/80 p-3 space-y-2">
            <p className="text-xs leading-relaxed text-slate-200">{PROMPT_NEW_CHAT_EXPAND}</p>
            <button
              onClick={() => handleCopy('new-chat', PROMPT_NEW_CHAT_EXPAND)}
              className="inline-flex items-center gap-1 rounded-lg bg-violet-500/20 px-3 py-1 text-xs font-semibold text-violet-300 ring-1 ring-violet-500/40 hover:bg-violet-500/30"
            >
              {copiedId === 'new-chat' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedId === 'new-chat' ? '已複製！' : '複製接續指令'}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Terminal className="h-5 w-5 text-sky-400" />
            <h3 className="text-base font-bold text-slate-100">常用系統維護指令速查</h3>
          </div>
          <div className="space-y-2 text-xs">
            {[
              { id: 'cmd-extract', cmd: 'npm run doc:extract', desc: '將 doc/ 內新版 PDF 轉成純文字以利比對' },
              { id: 'cmd-test', cmd: 'npm test', desc: '執行所有紅旗、黑名單與跨檔案完整性測試' },
              { id: 'cmd-build', cmd: 'npm run build', desc: '檢查 TypeScript 型別並建置正式版本' },
            ].map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2"
              >
                <div>
                  <code className="font-semibold text-sky-300">{item.cmd}</code>
                  <div className="text-[11px] text-slate-400">{item.desc}</div>
                </div>
                <button
                  onClick={() => handleCopy(item.id, item.cmd)}
                  className="shrink-0 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-700"
                >
                  {copiedId === item.id ? '已複製' : '複製'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 目前採用版本與黑名單狀態 */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <BookCheck className="h-5 w-5 text-emerald-400" />
          <h3 className="text-base font-bold text-slate-100">目前系統基準版本與廢止黑名單</h3>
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
              <div className="text-[11px] text-slate-400">檔案：{src.fileName}</div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-rose-500/30 bg-rose-950/15 px-4 py-3 text-xs space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-rose-300">
            <ShieldCheck className="h-4 w-4" />
            自動防呆黑名單（已廢止／不可出現於系統中）
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {DEPRECATED_TERMS.map((term) => (
              <span
                key={term}
                className="rounded-md bg-rose-500/20 px-2 py-0.5 text-[11px] font-medium text-rose-200 ring-1 ring-rose-500/30"
              >
                {term}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
