import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Award, CheckCircle2, Flame, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { DRILLS, WEAKNESS_LABELS } from '../data/drills';
import type { DrillQuestion, TpViewMode, WeaknessStat } from '../types/ems';
import { EmtLevelBadge } from './EmtBadges';

interface DrillPanelProps {
  tpMode: TpViewMode;
  weaknessStats: Record<string, WeaknessStat>;
  focusTags: string[];
  onClearFocusTags: () => void;
  onRecordAttempt: (tag: string, isCorrect: boolean) => void;
}

export const DrillPanel: React.FC<DrillPanelProps> = ({
  tpMode,
  weaknessStats,
  focusTags,
  onClearFocusTags,
  onRecordAttempt,
}) => {
  const [selectedTag, setSelectedTag] = useState<string>('ALL');
  const [currentIdx, setCurrentIdx] = useState(0);

  // 情境選擇題狀態
  const [chosenOpt, setChosenOpt] = useState<number | null>(null);
  // 閃卡狀態
  const [flipped, setFlipped] = useState(false);
  // 排序題狀態
  const [userOrder, setUserOrder] = useState<string[]>([]);
  const [orderSubmitted, setOrderSubmitted] = useState<boolean | null>(null);

  const sortedWeaknesses = useMemo(() => {
    return Object.values(weaknessStats).sort((a, b) => b.triggerCount - a.triggerCount);
  }, [weaknessStats]);

  const activeQuestions = useMemo(() => {
    let list = DRILLS.filter((d) => {
      if (tpMode === 'basic_only' && (d.emtLevel === 'EMTP_P' || d.emtLevel === 'EMTP_O')) {
        return false;
      }
      if (focusTags.length > 0) {
        return focusTags.includes(d.weaknessTag);
      }
      if (selectedTag !== 'ALL') {
        return d.weaknessTag === selectedTag;
      }
      return true;
    });
    if (list.length === 0) list = DRILLS;
    return list;
  }, [tpMode, focusTags, selectedTag]);

  const currentQuestion: DrillQuestion = activeQuestions[currentIdx % activeQuestions.length];

  const resetQuestionState = (nextQ?: DrillQuestion) => {
    setChosenOpt(null);
    setFlipped(false);
    setOrderSubmitted(null);
    if (nextQ?.type === 'ordering' && nextQ.orderedSteps) {
      // 打亂步驟順序（確定性反轉/交錯，避免一開始就完全正確）
      const steps = [...nextQ.orderedSteps];
      if (steps.length > 1) {
        const first = steps.shift()!;
        steps.push(first);
        steps.reverse();
      }
      setUserOrder(steps);
    } else {
      setUserOrder([]);
    }
  };

  // 初始化排序題
  React.useEffect(() => {
    resetQuestionState(currentQuestion);
  }, [currentQuestion.id]);

  const handleNext = () => {
    const nextIdx = (currentIdx + 1) % activeQuestions.length;
    setCurrentIdx(nextIdx);
  };

  const handleScenarioPick = (idx: number) => {
    if (chosenOpt !== null) return;
    setChosenOpt(idx);
    onRecordAttempt(currentQuestion.weaknessTag, idx === currentQuestion.correctIndex);
  };

  const handleFlashcardJudge = (knewIt: boolean) => {
    onRecordAttempt(currentQuestion.weaknessTag, knewIt);
    handleNext();
  };

  const moveStep = (index: number, dir: -1 | 1) => {
    if (orderSubmitted !== null) return;
    const target = index + dir;
    if (target < 0 || target >= userOrder.length) return;
    const copy = [...userOrder];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setUserOrder(copy);
  };

  const submitOrdering = () => {
    if (!currentQuestion.orderedSteps) return;
    const ok = userOrder.every((s, idx) => s === currentQuestion.orderedSteps![idx]);
    setOrderSubmitted(ok);
    onRecordAttempt(currentQuestion.weaknessTag, ok);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* 左側：個人弱點排行／錯題本 */}
      <div className="lg:col-span-4 space-y-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-rose-400" />
              <h2 className="text-base font-bold text-slate-100">個人弱點排行／錯題本</h2>
            </div>
            {(focusTags.length > 0 || selectedTag !== 'ALL') && (
              <button
                onClick={() => {
                  onClearFocusTags();
                  setSelectedTag('ALL');
                  setCurrentIdx(0);
                }}
                className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                顯示全部
              </button>
            )}
          </div>

          {focusTags.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-amber-200">
              <div className="flex items-center gap-1 font-bold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                目前為「本次覆盤盲點特訓模式」
              </div>
              <div className="mt-1 text-amber-200/80">
                鎖定標籤：{focusTags.map((t) => WEAKNESS_LABELS[t] || t).join('、')}
              </div>
            </div>
          )}

          {sortedWeaknesses.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 p-4 text-xs text-slate-400">
              尚未累積覆盤弱點。您可以先到「案後覆盤中心」載入範例或輸入案例，系統會自動把紅旗與缺漏記錄到此處！
            </div>
          ) : (
            <div className="space-y-2">
              {sortedWeaknesses.map((w) => {
                const acc =
                  w.drillAttempted > 0 ? Math.round((w.drillCorrect / w.drillAttempted) * 100) : null;
                return (
                  <button
                    key={w.tag}
                    onClick={() => {
                      onClearFocusTags();
                      setSelectedTag(w.tag);
                      setCurrentIdx(0);
                    }}
                    className={`w-full rounded-xl border p-2.5 text-left transition ${
                      selectedTag === w.tag
                        ? 'border-sky-500 bg-sky-500/10'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-200">{w.label}</span>
                      <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[11px] font-bold text-rose-300">
                        觸發 {w.triggerCount} 次
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                      <span>練習：{w.drillAttempted} 題</span>
                      <span>{acc !== null ? `正確率 ${acc}%` : '尚未練習'}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="pt-2 border-t border-slate-800">
            <label className="block text-xs font-medium text-slate-400 mb-1.5">依專題篩選練習</label>
            <select
              value={selectedTag}
              onChange={(e) => {
                onClearFocusTags();
                setSelectedTag(e.target.value);
                setCurrentIdx(0);
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200"
            >
              <option value="ALL">全部綜合題庫 ({DRILLS.length} 題)</option>
              {Object.entries(WEAKNESS_LABELS).map(([tag, label]) => (
                <option key={tag} value={tag}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 右側：三模式互動訓練卡片 */}
      <div className="lg:col-span-8">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-sky-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                {currentQuestion.type === 'scenario'
                  ? '紅旗情境決策題'
                  : currentQuestion.type === 'flashcard'
                    ? '硬門檻與劑量閃卡'
                    : '單項技術步驟排序'}
              </span>
              <span className="text-xs text-slate-500">
                ({(currentIdx % activeQuestions.length) + 1} / {activeQuestions.length})
              </span>
            </div>
            <EmtLevelBadge level={currentQuestion.emtLevel} />
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-bold text-slate-100">{currentQuestion.title}</h3>
            <p className="text-sm leading-relaxed text-slate-200">{currentQuestion.prompt}</p>
          </div>

          {/* 題型 1：情境單選 */}
          {currentQuestion.type === 'scenario' && currentQuestion.options && (
            <div className="space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const isPicked = chosenOpt === idx;
                const isCorrect = idx === currentQuestion.correctIndex;
                let style = 'border-slate-700 bg-slate-950/70 text-slate-200 hover:border-sky-500/60';
                if (chosenOpt !== null) {
                  if (isCorrect) style = 'border-emerald-500 bg-emerald-500/15 text-emerald-200';
                  else if (isPicked) style = 'border-rose-500 bg-rose-500/15 text-rose-200';
                  else style = 'border-slate-800 bg-slate-950/40 text-slate-500';
                }
                return (
                  <button
                    key={idx}
                    onClick={() => handleScenarioPick(idx)}
                    className={`w-full rounded-xl border p-3.5 text-left text-sm transition flex items-start gap-2.5 ${style}`}
                  >
                    <span className="font-bold">{String.fromCharCode(65 + idx)}.</span>
                    <span className="flex-1">{opt}</span>
                    {chosenOpt !== null && isCorrect && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                    )}
                    {chosenOpt !== null && isPicked && !isCorrect && (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                    )}
                  </button>
                );
              })}

              {chosenOpt !== null && (
                <div className="rounded-xl border border-slate-700 bg-slate-950/80 p-4 space-y-2">
                  <div className="text-xs font-bold text-sky-400">解析與法源出處：{currentQuestion.sourceRef}</div>
                  <p className="text-sm text-slate-300 leading-relaxed">{currentQuestion.explanation}</p>
                  <div className="pt-2">
                    <button
                      onClick={handleNext}
                      className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400"
                    >
                      下一題
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 題型 2：閃卡 */}
          {currentQuestion.type === 'flashcard' && (
            <div className="space-y-4">
              {!flipped ? (
                <button
                  onClick={() => setFlipped(true)}
                  className="w-full rounded-2xl border border-dashed border-sky-500/50 bg-sky-500/5 p-8 text-center text-sm font-semibold text-sky-300 hover:bg-sky-500/10"
                >
                  點擊翻開標準答案與數值門檻
                </button>
              ) : (
                <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/20 p-4 space-y-3">
                  <div className="text-sm font-semibold text-emerald-200 leading-relaxed">
                    {currentQuestion.answerText}
                  </div>
                  <div className="text-xs text-slate-400">
                    補充：{currentQuestion.explanation}（{currentQuestion.sourceRef}）
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      onClick={() => handleFlashcardJudge(false)}
                      className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
                    >
                      還不熟，標記加強
                    </button>
                    <button
                      onClick={() => handleFlashcardJudge(true)}
                      className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      完全記住了 → 下一題
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 題型 3：步驟排序 */}
          {currentQuestion.type === 'ordering' && (
            <div className="space-y-3">
              {userOrder.map((step, idx) => (
                <div
                  key={step}
                  className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950/70 p-3"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-sky-400">
                    {idx + 1}
                  </span>
                  <span className="flex-1 text-sm text-slate-200">{step}</span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => moveStep(idx, -1)}
                      disabled={idx === 0 || orderSubmitted !== null}
                      className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => moveStep(idx, 1)}
                      disabled={idx === userOrder.length - 1 || orderSubmitted !== null}
                      className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {orderSubmitted === null ? (
                <button
                  onClick={submitOrdering}
                  className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400"
                >
                  送出順序檢查
                </button>
              ) : (
                <div
                  className={`rounded-xl border p-4 space-y-2 ${
                    orderSubmitted
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-rose-500/40 bg-rose-500/10'
                  }`}
                >
                  <div className="font-bold text-sm text-slate-100">
                    {orderSubmitted ? '順序完全正確！' : '順序有誤，請參考標準流程：'}
                  </div>
                  {!orderSubmitted && currentQuestion.orderedSteps && (
                    <ol className="list-decimal pl-5 text-xs text-slate-200 space-y-1">
                      {currentQuestion.orderedSteps.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ol>
                  )}
                  <div className="text-xs text-slate-300">
                    {currentQuestion.explanation}（{currentQuestion.sourceRef}）
                  </div>
                  <button
                    onClick={handleNext}
                    className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                  >
                    下一題
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
