import React from 'react';
import type { EmtLevel, Severity } from '../types/ems';

export const EmtLevelBadge: React.FC<{ level: EmtLevel }> = ({ level }) => {
  switch (level) {
    case 'EMTP_P':
      return (
        <span className="inline-flex items-center rounded-md bg-violet-500/20 px-2 py-0.5 text-xs font-semibold text-violet-300 ring-1 ring-inset ring-violet-400/40">
          TP 預立醫囑 [P]
        </span>
      );
    case 'EMTP_O':
      return (
        <span className="inline-flex items-center rounded-md bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-300 ring-1 ring-inset ring-amber-400/40">
          TP 線上指導 [O/*]
        </span>
      );
    case 'EMT2':
      return (
        <span className="inline-flex items-center rounded-md bg-sky-500/20 px-2 py-0.5 text-xs font-semibold text-sky-300 ring-1 ring-inset ring-sky-400/40">
          EMT-2+
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center rounded-md bg-slate-700/70 px-2 py-0.5 text-xs font-medium text-slate-300 ring-1 ring-inset ring-slate-600">
          通用基礎
        </span>
      );
  }
};

export const SeverityBadge: React.FC<{ severity: Severity }> = ({ severity }) => {
  if (severity === 'red_flag') {
    return (
      <span className="inline-flex items-center rounded-md bg-rose-500/20 px-2 py-0.5 text-xs font-bold text-rose-300 ring-1 ring-inset ring-rose-500/50">
        紅旗警示
      </span>
    );
  }
  if (severity === 'warning') {
    return (
      <span className="inline-flex items-center rounded-md bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-300 ring-1 ring-inset ring-amber-500/40">
        重點提醒
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-300 ring-1 ring-inset ring-emerald-500/30">
      流程檢核
    </span>
  );
};
