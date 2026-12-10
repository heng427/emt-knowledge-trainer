import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  Calculator,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Sparkles,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import { ADMIN_PROCEDURES } from '../data/adminProcedures';
import { SKILLS } from '../data/skills';
import { ACTION_CATALOG, runDebrief } from '../engine/debriefEngine';
import {
  SAMPLE_CASES,
  parseCaseTextOffline,
  parseCaseTextWithGemini,
} from '../engine/textParser';
import type {
  CaseCategory,
  CaseInput,
  DebriefRecord,
  DebriefResult,
  TimelineStage,
  TpViewMode,
} from '../types/ems';
import { loadGeminiApiKey } from '../utils/storage';
import { EmtLevelBadge, SeverityBadge } from './EmtBadges';

interface DebriefPanelProps {
  tpMode: TpViewMode;
  input: CaseInput;
  onInputChange: (next: CaseInput) => void;
  onSaveDebrief: (record: DebriefRecord) => void;
  onStartTargetedDrill: (tags: string[]) => void;
}

const STAGE_META: Record<TimelineStage, { title: string; subtitle: string }> = {
  1: { title: '階段一｜出勤與現場安全', subtitle: 'G1 / G2 / CO偵測 / 大傷 / 5-01限定感控' },
  2: { title: '階段二｜初評與危急認定', subtitle: 'G3 / G4 XABCDE / G5 危急指標 / 附錄 II 低體溫' },
  3: { title: '階段三｜專科處置與 TP 進階介入', subtitle: 'M1-A4 OHCA / M7 AMI / T1-T7 創傷 / S9 精神' },
  4: { title: '階段四｜車內照護與動態再評估', subtitle: 'G6 二度評估 / 休克 IV / 止血帶時間與再評' },
  5: { title: '階段五｜到院交接、通報與表單收尾', subtitle: 'G7 ISAR / O1 指導 / 6-02 精神 / 6-03 自殺' },
};

const CONDITION_ITEMS: Array<{
  key: keyof CaseInput;
  label: string;
  categories: CaseCategory[];
}> = [
  { key: 'isOhca', label: 'OHCA 無脈搏', categories: ['ohca'] },
  { key: 'achievedRosc', label: '已恢復 ROSC', categories: ['ohca'] },
  { key: 'isHypothermia', label: '低體溫 (<36℃)', categories: ['ohca', 'medical_other'] },
  { key: 'hasChestPainOrTightness', label: '主訴胸痛/胸悶', categories: ['chest_pain'] },
  { key: 'hasColdSweat', label: '冒冷汗', categories: ['chest_pain'] },
  { key: 'suspectedStemi', label: '疑似 STEMI', categories: ['chest_pain', 'ohca'] },
  { key: 'usedPde5In48h', label: '48h 內壯陽藥', categories: ['chest_pain'] },
  { key: 'ekgRightVentricleStemi', label: 'V4R 右心室梗塞', categories: ['chest_pain'] },
  { key: 'hasSevereExternalBleeding', label: '嚴重外出血', categories: ['trauma'] },
  { key: 'nonCompressibleShockSuspect', label: '無法壓迫休克(內出血)', categories: ['trauma'] },
  { key: 'injuryWithin3Hours', label: '創傷發生 ≤3 小時', categories: ['trauma'] },
  { key: 'hasHipOrFemoralNeckSuspect', label: '疑髖部/股骨頸骨折', categories: ['trauma'] },
  { key: 'hasTensionPneumoSigns', label: '張力氣胸徵象', categories: ['trauma'] },
  { key: 'hasCrushInjury', label: '壓砸傷 (T7)', categories: ['trauma'] },
  { key: 'hasSelfHarmOrViolenceRisk', label: '自傷/傷人或之虞', categories: ['psychiatric'] },
  { key: 'policeRestraintOrdered', label: '警察已依警職法管束', categories: ['psychiatric'] },
  { key: 'hasSuicideAttemptOrIdeation', label: '自殺通報個案', categories: ['psychiatric'] },
  { key: 'patientRefusedTransport', label: '傷病患拒絕送醫', categories: ['medical_other', 'trauma', 'chest_pain', 'psychiatric'] },
  { key: 'suspectedCoPoisoning', label: '疑似 CO 中毒', categories: ['medical_other', 'ohca'] },
  { key: 'suspectedHighRiskInfectious', label: 'SARS/MERS/伊波拉', categories: ['medical_other'] },
];

const CATEGORY_TO_ACTION_GROUPS: Record<CaseCategory, string[]> = {
  ohca: ['通用與交接', 'OHCA / 氣道'],
  chest_pain: ['通用與交接', '胸痛 / AMI'],
  trauma: ['通用與交接', '重大創傷'],
  psychiatric: ['通用與交接', '精神 / 通報 / 感控'],
  medical_other: ['通用與交接', '精神 / 通報 / 感控'],
};

const BSRS5_QUESTIONS = [
  '1. 睡眠困難（例如難以入睡、易醒或早醒）',
  '2. 感覺緊張或不安',
  '3. 覺得容易苦惱或動怒',
  '4. 感覺憂鬱、心情低落',
  '5. 覺得比不上別人',
  '★ 附加題：有自殺的想法',
];

export const DebriefPanel: React.FC<DebriefPanelProps> = ({
  tpMode,
  input,
  onInputChange,
  onSaveDebrief,
  onStartTargetedDrill,
}) => {
  const [rawText, setRawText] = useState('');
  const [parseSummary, setParseSummary] = useState<string[]>([]);
  const [parsingAi, setParsingAi] = useState(false);
  const [parseError, setParseError] = useState('');
  const [result, setResult] = useState<DebriefResult | null>(null);
  const [isSavedRecord, setIsSavedRecord] = useState(false);
  const [mobilePane, setMobilePane] = useState<'form' | 'report'>('form');
  const [showOtherConditions, setShowOtherConditions] = useState(false);
  const [showOtherActions, setShowOtherActions] = useState(false);
  const [showBsrsCalc, setShowBsrsCalc] = useState(false);
  const [bsrsAnswers, setBsrsAnswers] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const [expandedStages, setExpandedStages] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
    4: true,
    5: true,
  });
  const [modalSkillId, setModalSkillId] = useState<string | null>(null);
  const [modalAdminId, setModalAdminId] = useState<string | null>(null);

  const geminiKey = loadGeminiApiKey();

  const updateInput = (next: CaseInput) => {
    onInputChange(next);
    setIsSavedRecord(false);
  };

  const handleOfflineParse = () => {
    setParseError('');
    const { parsed, matchedSummary } = parseCaseTextOffline(rawText);
    updateInput({ ...input, ...parsed, notes: rawText || input.notes });
    setParseSummary(
      matchedSummary.length > 0 ? matchedSummary : ['未偵測到明確數值或關鍵字，請手動於下方確認欄位。']
    );
  };

  const handleAiParse = async () => {
    if (!geminiKey || !rawText.trim()) return;
    setParsingAi(true);
    setParseError('');
    try {
      const { parsed, matchedSummary } = await parseCaseTextWithGemini(rawText, geminiKey);
      updateInput({ ...input, ...parsed, notes: rawText });
      setParseSummary(matchedSummary);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'AI 解析失敗，已改用離線規則解析');
      handleOfflineParse();
    } finally {
      setParsingAi(false);
    }
  };

  const handleRunPreviewDebrief = () => {
    const res = runDebrief(input);
    setResult(res);
    setIsSavedRecord(false);
    setMobilePane('report');
  };

  const handleFormalSave = () => {
    if (!result || isSavedRecord) return;
    onSaveDebrief({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      savedAt: new Date().toISOString(),
      input,
      result,
    });
    setIsSavedRecord(true);
  };

  const toggleAction = (actionId: string) => {
    const exists = input.performedActions.includes(actionId);
    const next = exists
      ? input.performedActions.filter((a) => a !== actionId)
      : [...input.performedActions, actionId];
    updateInput({ ...input, performedActions: next });
  };

  const modalSkill = useMemo(() => SKILLS.find((s) => s.id === modalSkillId) || null, [modalSkillId]);
  const modalAdmin = useMemo(
    () => ADMIN_PROCEDURES.find((a) => a.id === modalAdminId) || null,
    [modalAdminId]
  );

  // 依案件類別拆分成「核心條件」與「跨領域條件」
  const { primaryConditions, secondaryConditions, checkedSecondaryCount } = useMemo(() => {
    const primary = CONDITION_ITEMS.filter((c) => c.categories.includes(input.category));
    const secondary = CONDITION_ITEMS.filter((c) => !c.categories.includes(input.category));
    const checkedSec = secondary.filter((c) => Boolean(input[c.key])).length;
    return {
      primaryConditions: primary,
      secondaryConditions: secondary,
      checkedSecondaryCount: checkedSec,
    };
  }, [input]);

  // 依案件類別拆分成「核心處置」與「跨領域處置」
  const { primaryActionGroups, secondaryActionGroups, checkedSecondaryActionCount } = useMemo(() => {
    const allowedPrimary = CATEGORY_TO_ACTION_GROUPS[input.category];
    const map = new Map<string, typeof ACTION_CATALOG>();
    for (const item of ACTION_CATALOG) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    const all = Array.from(map.entries());
    const primary = all.filter(([g]) => allowedPrimary.includes(g));
    const secondary = all.filter(([g]) => !allowedPrimary.includes(g));
    const checkedSec = secondary.reduce(
      (acc, [, opts]) => acc + opts.filter((o) => input.performedActions.includes(o.id)).length,
      0
    );
    return {
      primaryActionGroups: primary,
      secondaryActionGroups: secondary,
      checkedSecondaryActionCount: checkedSec,
    };
  }, [input.category, input.performedActions]);

  // 臨床速算：MAP 平均動脈壓 & 小兒低血壓門檻 & BSRS-5
  const computedMap =
    input.sbp !== null && input.dbp !== null
      ? Math.round((input.sbp + 2 * input.dbp) / 3)
      : null;
  const pediatricHypotensionLimit =
    input.age !== null && input.age < 15 ? 70 + 2 * input.age : null;

  const bsrsTotal = bsrsAnswers.slice(0, 5).reduce((sum, v) => sum + v, 0);
  const bsrsSuicide = bsrsAnswers[5];

  const applyBsrsToCase = () => {
    const nextActions = input.performedActions.includes('did_bsrs5')
      ? input.performedActions
      : [...input.performedActions, 'did_bsrs5'];
    updateInput({
      ...input,
      hasSuicideAttemptOrIdeation: true,
      suicideType: input.suicideType === 'none' ? 'ideation' : input.suicideType,
      bsrs5Score: bsrsTotal,
      bsrs5SuicideItemScore: bsrsSuicide,
      performedActions: nextActions,
    });
    setShowBsrsCalc(false);
  };

  const jumpToStage = (stage: TimelineStage) => {
    setExpandedStages((prev) => ({ ...prev, [stage]: true }));
    setTimeout(() => {
      const el = document.getElementById(`timeline-stage-${stage}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  return (
    <div className="space-y-5">
      {/* 一鍵實戰範例與去識別化提醒 */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-100">快速載入實戰案例範例（預覽模式）</h2>
            <p className="text-xs text-amber-300/90">
              隱私提醒：輸入現場案例請務必「去識別化」（勿填寫病患姓名與身分證字號）。試玩範例不會污染您的錯題本。
            </p>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {SAMPLE_CASES.map((sc) => (
            <button
              key={sc.id}
              onClick={() => {
                onInputChange(sc.input);
                setRawText(sc.input.notes);
                const res = runDebrief(sc.input);
                setResult(res);
                setIsSavedRecord(false);
                setMobilePane('report');
              }}
              className="rounded-xl border border-slate-700 bg-slate-950/70 p-3 text-left transition hover:border-sky-500/70 hover:bg-slate-900"
            >
              <div className="text-xs font-bold text-sky-400">{sc.label}</div>
              <div className="mt-1 text-[11px] text-slate-400 line-clamp-2">{sc.description}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 手機版雙分頁切換（填寫案例 / 覆盤報告） */}
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-900 p-1 lg:hidden">
        <button
          onClick={() => setMobilePane('form')}
          className={`rounded-lg py-2 text-xs font-bold transition ${
            mobilePane === 'form' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
          }`}
        >
          1. 填寫案例資訊
        </button>
        <button
          onClick={() => setMobilePane('report')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
            mobilePane === 'report' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
          }`}
        >
          <span>2. 覆盤時間軸</span>
          {result && result.redFlags.length > 0 && (
            <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {result.redFlags.length}
            </span>
          )}
        </button>
      </div>

      {/* 雙軌輸入與報告主區 */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 左側輸入區 */}
        <div className={`lg:col-span-5 space-y-4 ${mobilePane === 'form' ? 'block' : 'hidden lg:block'}`}>
          {/* 軌道 A：自然語言貼上 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-100">1. 口述／案例文字快速帶入（選填）</h3>
              <span className="text-[11px] text-slate-400">僅轉填欄位，零醫療幻覺</span>
            </div>
            <textarea
              rows={3}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="例如：58歲男性，OHCA急救後ROSC，BP 82/50，HR 108，SpO2 100%，EtCO2 28..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleOfflineParse}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-slate-700"
              >
                <Wand2 className="h-3.5 w-3.5" />
                離線擷取帶入欄位
              </button>
              {geminiKey && (
                <button
                  onClick={handleAiParse}
                  disabled={parsingAi}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-500/20 px-3 py-1.5 text-xs font-semibold text-violet-300 ring-1 ring-violet-500/40 hover:bg-violet-500/30"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {parsingAi ? 'AI 解析中...' : '使用 Gemini AI 帶入'}
                </button>
              )}
            </div>
            {parseSummary.length > 0 && (
              <div className="rounded-lg bg-slate-950/70 px-3 py-2 text-[11px] text-emerald-300">
                已帶入：{parseSummary.join('、')}
              </div>
            )}
            {parseError && <div className="text-xs text-rose-400">{parseError}</div>}
          </div>

          {/* 軌道 B：結構化欄位 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-4">
            <h3 className="text-sm font-bold text-slate-100">2. 結構化案例資訊與生命徵象</h3>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400">去識別化代號</label>
                <input
                  type="text"
                  value={input.caseCode}
                  onChange={(e) => updateInput({ ...input, caseCode: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">主要案件類別（自動精簡欄位）</label>
                <select
                  value={input.category}
                  onChange={(e) =>
                    updateInput({ ...input, category: e.target.value as CaseCategory })
                  }
                  className="mt-1 w-full rounded-lg border border-sky-500/50 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-100"
                >
                  <option value="ohca">OHCA / 復甦後</option>
                  <option value="chest_pain">胸痛 / AMI</option>
                  <option value="trauma">Major Trauma 創傷</option>
                  <option value="psychiatric">精神急症 / 自殺通報</option>
                  <option value="medical_other">其他內科 / 特殊</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-slate-400">年齡</label>
                <input
                  type="number"
                  value={input.age ?? ''}
                  onChange={(e) =>
                    updateInput({ ...input, age: e.target.value ? Number(e.target.value) : null })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">性別</label>
                <select
                  value={input.sex}
                  onChange={(e) =>
                    updateInput({ ...input, sex: e.target.value as 'M' | 'F' | 'unknown' })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                >
                  <option value="unknown">未填</option>
                  <option value="M">男</option>
                  <option value="F">女</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-400">GCS (3-15)</label>
                <input
                  type="number"
                  value={input.gcs ?? ''}
                  onChange={(e) =>
                    updateInput({ ...input, gcs: e.target.value ? Number(e.target.value) : null })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-slate-400">SBP 收縮壓</label>
                <input
                  type="number"
                  value={input.sbp ?? ''}
                  onChange={(e) =>
                    updateInput({ ...input, sbp: e.target.value ? Number(e.target.value) : null })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">DBP 舒張壓</label>
                <input
                  type="number"
                  value={input.dbp ?? ''}
                  onChange={(e) =>
                    updateInput({ ...input, dbp: e.target.value ? Number(e.target.value) : null })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">HR 心率</label>
                <input
                  type="number"
                  value={input.hr ?? ''}
                  onChange={(e) =>
                    updateInput({ ...input, hr: e.target.value ? Number(e.target.value) : null })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">RR 呼吸</label>
                <input
                  type="number"
                  value={input.rr ?? ''}
                  onChange={(e) =>
                    updateInput({ ...input, rr: e.target.value ? Number(e.target.value) : null })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">SpO2 %</label>
                <input
                  type="number"
                  value={input.spo2 ?? ''}
                  onChange={(e) =>
                    updateInput({ ...input, spo2: e.target.value ? Number(e.target.value) : null })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">EtCO2</label>
                <input
                  type="number"
                  value={input.etco2 ?? ''}
                  onChange={(e) =>
                    updateInput({ ...input, etco2: e.target.value ? Number(e.target.value) : null })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">體溫 ℃</label>
                <input
                  type="number"
                  step="0.1"
                  value={input.temp ?? ''}
                  onChange={(e) =>
                    updateInput({ ...input, temp: e.target.value ? Number(e.target.value) : null })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                />
              </div>
            </div>

            {/* 臨床速算即時提示（MAP / 小兒低血壓 / BSRS-5） */}
            {(computedMap !== null || pediatricHypotensionLimit !== null) && (
              <div className="flex flex-wrap gap-2 rounded-xl border border-sky-500/30 bg-sky-950/20 px-3 py-2 text-xs">
                {computedMap !== null && (
                  <span
                    className={`font-semibold ${
                      computedMap <= 65 ? 'text-rose-300' : 'text-emerald-300'
                    }`}
                  >
                    <Calculator className="mr-1 inline h-3.5 w-3.5" />
                    MAP：{computedMap} mmHg（115 A4 目標 &gt; 65）
                  </span>
                )}
                {pediatricHypotensionLimit !== null && (
                  <span className="font-semibold text-amber-300">
                    小兒低血壓門檻：SBP &lt; {pediatricHypotensionLimit} mmHg
                  </span>
                )}
              </div>
            )}

            {/* 動態篩選後的現場特殊條件 */}
            <div className="space-y-2 border-t border-slate-800 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300">本類案件重點條件</span>
                {input.category === 'psychiatric' && (
                  <button
                    type="button"
                    onClick={() => setShowBsrsCalc((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-500/25"
                  >
                    <Calculator className="h-3 w-3" />
                    BSRS-5 互動算分
                  </button>
                )}
              </div>

              {showBsrsCalc && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-3 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                    <span>BSRS-5 簡式健康量表（0 完全沒有 ～ 4 非常嚴重）</span>
                    <button onClick={() => setShowBsrsCalc(false)} className="text-slate-400">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="space-y-2">
                    {BSRS5_QUESTIONS.map((qText, qIdx) => (
                      <div key={qText} className="space-y-1">
                        <div className="text-[11px] text-slate-200">{qText}</div>
                        <div className="flex gap-1">
                          {[0, 1, 2, 3, 4].map((score) => (
                            <button
                              key={score}
                              type="button"
                              onClick={() => {
                                const next = [...bsrsAnswers];
                                next[qIdx] = score;
                                setBsrsAnswers(next);
                              }}
                              className={`flex-1 rounded-md py-1 text-xs font-bold transition ${
                                bsrsAnswers[qIdx] === score
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-slate-900 text-slate-300'
                              }`}
                            >
                              {score}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <span className="font-bold text-slate-200">
                      前5題總分：{bsrsTotal} 分｜第6題：{bsrsSuicide} 分
                      {(bsrsTotal >= 15 || bsrsSuicide >= 2) && (
                        <span className="ml-1 text-rose-300">（達高關懷／就醫門檻）</span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={applyBsrsToCase}
                      className="rounded-lg bg-emerald-500 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      帶入案例
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5 text-xs">
                {primaryConditions.map(({ key, label }) => (
                  <label
                    key={key}
                    className="flex items-center gap-1.5 rounded-lg bg-slate-950/60 px-2 py-1.5 cursor-pointer hover:bg-slate-800/60"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(input[key])}
                      onChange={(e) => updateInput({ ...input, [key]: e.target.checked })}
                      className="rounded border-slate-600 text-sky-500"
                    />
                    <span className="text-slate-300">{label}</span>
                  </label>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowOtherConditions((v) => !v)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-200"
              >
                <span>
                  {showOtherConditions ? '收合跨領域情境條件' : '＋ 展開其他跨領域情境條件'}
                  {checkedSecondaryCount > 0 && `（已勾 ${checkedSecondaryCount} 項）`}
                </span>
                {showOtherConditions ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>

              {showOtherConditions && (
                <div className="grid grid-cols-2 gap-1.5 text-xs pt-1">
                  {secondaryConditions.map(({ key, label }) => (
                    <label
                      key={key}
                      className="flex items-center gap-1.5 rounded-lg bg-slate-950/60 px-2 py-1.5 cursor-pointer hover:bg-slate-800/60"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(input[key])}
                        onChange={(e) => updateInput({ ...input, [key]: e.target.checked })}
                        className="rounded border-slate-600 text-sky-500"
                      />
                      <span className="text-slate-300">{label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* 動態精簡：本次已執行處置 */}
            <div className="space-y-2 border-t border-slate-800 pt-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                <CheckSquare className="h-4 w-4 text-sky-400" />
                本次現場「已執行」處置（用於偵測漏做與禁忌）
              </div>
              <div className="space-y-2.5">
                {primaryActionGroups.map(([group, opts]) => (
                  <div key={group}>
                    <div className="text-[11px] font-semibold text-slate-400 mb-1">{group}</div>
                    <div className="grid grid-cols-1 gap-1">
                      {opts.map((opt) => (
                        <label
                          key={opt.id}
                          className="flex items-center gap-2 rounded-lg bg-slate-950/50 px-2.5 py-1.5 text-xs text-slate-300 cursor-pointer hover:bg-slate-800/60"
                        >
                          <input
                            type="checkbox"
                            checked={input.performedActions.includes(opt.id)}
                            onChange={() => toggleAction(opt.id)}
                            className="rounded border-slate-600 text-emerald-500"
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowOtherActions((v) => !v)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-200"
              >
                <span>
                  {showOtherActions ? '收合其他跨領域處置' : '＋ 展開其他跨領域處置'}
                  {checkedSecondaryActionCount > 0 && `（已勾 ${checkedSecondaryActionCount} 項）`}
                </span>
                {showOtherActions ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>

              {showOtherActions && (
                <div className="space-y-2.5 pt-1">
                  {secondaryActionGroups.map(([group, opts]) => (
                    <div key={group}>
                      <div className="text-[11px] font-semibold text-slate-400 mb-1">{group}</div>
                      <div className="grid grid-cols-1 gap-1">
                        {opts.map((opt) => (
                          <label
                            key={opt.id}
                            className="flex items-center gap-2 rounded-lg bg-slate-950/50 px-2.5 py-1.5 text-xs text-slate-300 cursor-pointer hover:bg-slate-800/60"
                          >
                            <input
                              type="checkbox"
                              checked={input.performedActions.includes(opt.id)}
                              onChange={() => toggleAction(opt.id)}
                              className="rounded border-slate-600 text-emerald-500"
                            />
                            <span>{opt.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={handleRunPreviewDebrief}
              className="w-full rounded-xl bg-sky-500 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-sky-500/20 hover:bg-sky-400 transition"
            >
              產出 5 段式時間軸預覽覆盤
            </button>
          </div>
        </div>

        {/* 右側：覆盤報告時間軸輸出 */}
        <div className={`lg:col-span-7 space-y-4 ${mobilePane === 'report' ? 'block' : 'hidden lg:block'}`}>
          {!result ? (
            <div className="flex h-full min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-8 text-center">
              <ClipboardCheck className="h-12 w-12 text-slate-600 mb-3" />
              <h3 className="text-base font-bold text-slate-300">等待案例輸入覆盤</h3>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                您可以點擊上方「一鍵載入實戰範例」，或於表單輸入案例與生命徵象後按下產出覆盤，系統將自動以 5 段式時間軸檢核缺漏與紅旗警示。
              </p>
            </div>
          ) : (
            <>
              {/* 覆盤總結與正式儲存分離區 */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span>覆盤報告｜{result.caseCode}</span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          isSavedRecord
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {isSavedRecord ? '已正式儲存 ✓' : '預覽模式（尚未計入錯題本）'}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-100 mt-0.5">
                      {result.redFlags.length > 0
                        ? `偵測到 ${result.redFlags.length} 項紅旗警示！`
                        : '未觸發嚴重紅旗警示'}
                    </h3>
                  </div>

                  <button
                    onClick={handleFormalSave}
                    disabled={isSavedRecord}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      isSavedRecord
                        ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                        : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    }`}
                  >
                    {isSavedRecord ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        已納入紀錄與錯題本
                      </>
                    ) : (
                      <>
                        <BookmarkCheck className="h-4 w-4" />
                        正式儲存為我的執勤覆盤
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {result.isCriticalCase && (
                    <span className="rounded-lg bg-rose-500/20 px-2.5 py-1 text-xs font-bold text-rose-300 ring-1 ring-rose-500/40">
                      G5 危急個案 ({result.criticalReasons.join('、')})
                    </span>
                  )}
                  {result.crownScalePositive && (
                    <span className="rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-500/40">
                      臺北市冠心量表陽性
                    </span>
                  )}
                </div>

                {/* 紅旗快覽一鍵定位 */}
                {result.redFlags.length > 0 && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-950/15 p-3 space-y-1.5">
                    <div className="text-xs font-bold text-rose-300">紅旗快覽（點擊可定位至時間軸）</div>
                    <div className="flex flex-wrap gap-1.5">
                      {result.redFlags.map((rf) => (
                        <button
                          key={rf.id}
                          onClick={() => jumpToStage(rf.stage)}
                          className="rounded-lg bg-rose-500/20 px-2.5 py-1 text-left text-[11px] font-semibold text-rose-200 hover:bg-rose-500/30"
                        >
                          [階段{rf.stage}] {rf.title.replace(/^紅旗警示：/, '')}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {result.weaknessTags.length > 0 && (
                  <div className="flex flex-col gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-xs text-amber-200">
                      <span className="font-bold text-amber-300">本次偵測盲點：</span>
                      {result.weaknessTags.join('、')}
                    </div>
                    <button
                      onClick={() => onStartTargetedDrill(result.weaknessTags)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      針對本次盲點開始特訓
                    </button>
                  </div>
                )}
              </div>

              {/* 5 段式時間軸 */}
              <div className="space-y-3">
                {([1, 2, 3, 4, 5] as TimelineStage[]).map((stage) => {
                  const stageItems = result.itemsByStage[stage].filter((item) => {
                    if (tpMode === 'basic_only') {
                      return item.emtLevel !== 'EMTP_P' && item.emtLevel !== 'EMTP_O';
                    }
                    return true;
                  });
                  const redCount = stageItems.filter((i) => i.severity === 'red_flag').length;
                  const isOpen = expandedStages[stage];
                  const meta = STAGE_META[stage];

                  return (
                    <div
                      id={`timeline-stage-${stage}`}
                      key={stage}
                      className={`rounded-2xl border overflow-hidden ${
                        redCount > 0
                          ? 'border-rose-500/50 bg-slate-900/80'
                          : 'border-slate-800 bg-slate-900/60'
                      }`}
                    >
                      <button
                        onClick={() =>
                          setExpandedStages((prev) => ({ ...prev, [stage]: !prev[stage] }))
                        }
                        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-800/40"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-100">{meta.title}</span>
                            {redCount > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-bold text-rose-300">
                                <AlertTriangle className="h-3 w-3" />
                                {redCount} 紅旗
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">{meta.subtitle}</div>
                        </div>
                        {isOpen ? (
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-slate-400" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="border-t border-slate-800/80 p-3 space-y-2.5">
                          {stageItems.length === 0 ? (
                            <div className="px-2 py-1 text-xs text-slate-500">
                              此階段無異常觸發或已隱藏 TP 專屬項目。
                            </div>
                          ) : (
                            stageItems.map((item) => {
                              const isTp =
                                item.emtLevel === 'EMTP_P' || item.emtLevel === 'EMTP_O';
                              return (
                                <div
                                  key={item.id}
                                  className={`rounded-xl border p-3 space-y-2 ${
                                    item.severity === 'red_flag'
                                      ? 'border-rose-500/50 bg-rose-950/25'
                                      : tpMode === 'highlight_tp' && isTp
                                        ? 'border-violet-500/40 bg-violet-950/20'
                                        : 'border-slate-800 bg-slate-950/60'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <SeverityBadge severity={item.severity} />
                                      <span className="text-sm font-bold text-slate-100">
                                        {item.title}
                                      </span>
                                    </div>
                                    <EmtLevelBadge level={item.emtLevel} />
                                  </div>
                                  <p className="text-xs leading-relaxed text-slate-300">
                                    {item.description}
                                  </p>
                                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                    <span className="text-[11px] text-slate-500">
                                      出處：{item.sourceRef}
                                    </span>
                                    <div className="flex flex-wrap gap-1.5">
                                      {item.relatedSkillIds.map((sid) => (
                                        <button
                                          key={sid}
                                          onClick={() => setModalSkillId(sid)}
                                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25"
                                        >
                                          <Wrench className="h-3 w-3" />
                                          查看單項技術
                                        </button>
                                      ))}
                                      {item.relatedAdminIds.map((aid) => (
                                        <button
                                          key={aid}
                                          onClick={() => setModalAdminId(aid)}
                                          className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/25"
                                        >
                                          <FileText className="h-3 w-3" />
                                          查看表單/規定
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* 單項技術 / 行政表單快速檢視 Modal */}
      {(modalSkill || modalAdmin) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-sky-400">
                  {modalSkill ? `單項技術 編號 ${modalSkill.number}` : modalAdmin?.code}
                </span>
                <h3 className="text-lg font-bold text-slate-100">
                  {modalSkill ? modalSkill.title : modalAdmin?.title}
                </h3>
              </div>
              <button
                onClick={() => {
                  setModalSkillId(null);
                  setModalAdminId(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalSkill && (
              <div className="space-y-3 text-xs text-slate-300">
                <div>
                  <strong className="text-slate-100">適應症：</strong>
                  {modalSkill.indications.join('；')}
                </div>
                {modalSkill.contraindications.length > 0 && (
                  <div className="text-rose-300">
                    <strong>禁忌症：</strong>
                    {modalSkill.contraindications.join('；')}
                  </div>
                )}
                <ol className="list-decimal pl-5 space-y-1.5">
                  {modalSkill.steps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
                <div className="text-slate-500">出處：{modalSkill.sourceRef}</div>
              </div>
            )}

            {modalAdmin && (
              <div className="space-y-3 text-xs text-slate-300">
                <div className="rounded-lg bg-slate-950 p-2.5 text-sky-200">
                  <strong>觸發條件：</strong>
                  {modalAdmin.triggerCondition}
                </div>
                <ul className="list-disc pl-5 space-y-1.5">
                  {modalAdmin.rules.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
                {modalAdmin.deadlineOrContact && (
                  <div className="font-semibold text-rose-300">
                    時效/窗口：{modalAdmin.deadlineOrContact}
                  </div>
                )}
                <div className="text-slate-500">出處：{modalAdmin.sourceRef}</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
