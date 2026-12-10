export type EmtLevel = 'ALL' | 'EMT2' | 'EMTP_P' | 'EMTP_O';

export type TpViewMode = 'all' | 'basic_only' | 'highlight_tp';

export type TimelineStage = 1 | 2 | 3 | 4 | 5;

export type Severity = 'info' | 'warning' | 'red_flag';

export type CaseCategory =
  | 'ohca'
  | 'chest_pain'
  | 'trauma'
  | 'psychiatric'
  | 'medical_other';

export interface CaseInput {
  /** 去識別化案件代號（不可填寫病患姓名或身分證字號） */
  caseCode: string;
  date: string;
  category: CaseCategory;
  age: number | null;
  sex: 'M' | 'F' | 'unknown';
  pregnantWeeks: number | null;

  // 生命徵象
  gcs: number | null;
  sbp: number | null;
  dbp: number | null;
  hr: number | null;
  rr: number | null;
  spo2: number | null;
  temp: number | null;
  glucose: number | null;
  etco2: number | null;
  vas: number | null;
  crtSeconds: number | null;

  // 現場人數與環境安全
  patientsNeedingCare: number;
  totalMassCasualtyCount: number;
  severeTraumaCount: number;
  estimatedTransportMinutes: number | null;
  coPpm: number | null;
  suspectedCoPoisoning: boolean;
  suspectedHighRiskInfectious: boolean; // 僅限 SARS / MERS / 伊波拉

  // OHCA 與呼吸道特徵
  isOhca: boolean;
  achievedRosc: boolean;
  isHypothermia: boolean;
  hasTracheostomy: boolean;
  trachVentilatorPortable: boolean | null;

  // 胸痛 / AMI 特徵
  hasChestPainOrTightness: boolean;
  hasDyspnea: boolean;
  hasColdSweat: boolean;
  hasNauseaOrVomiting: boolean;
  hasCardiacHistory: boolean;
  hasDiabetes: boolean;
  suspectedStemi: boolean;
  ekgRightVentricleStemi: boolean; // V4R 上升
  usedPde5In48h: boolean; // 48 小時內壯陽藥
  aspirinContraindication: boolean; // 過敏 / 活動性潰瘍出血 / 吞嚥困難

  // 創傷特徵
  hasSevereExternalBleeding: boolean;
  hasPenetratingOrCrushTorsoHeadNeck: boolean;
  hasSevereFracture: boolean; // >=2長骨 / 連枷胸 / 骨盆 / 開放或凹陷顱骨
  hasPelvicRingFractureSuspect: boolean;
  hasHipOrFemoralNeckSuspect: boolean; // 髖部 / 股骨頭頸骨折（骨盆帶禁忌）
  hasTensionPneumoSigns: boolean; // 呼吸窘迫 + 患側呼吸音消失
  hasOpenPneumothorax: boolean;
  hasCrushInjury: boolean;
  fallHeightMeters: number | null;
  highEnergyImpact: boolean;
  injuryWithin3Hours: boolean;
  nonCompressibleShockSuspect: boolean;

  // 精神 / 自殺 / 拒醫特徵
  hasSelfHarmOrViolenceRisk: boolean;
  policeRestraintOrdered: boolean; // 警察依警職法第19條發動管束
  hasSuicideAttemptOrIdeation: boolean;
  suicideType: 'none' | 'ideation' | 'attempt' | 'death';
  bsrs5Score: number | null;
  bsrs5SuicideItemScore: number | null;
  isEmergencySuicideCase: boolean;
  patientRefusedTransport: boolean;

  // 本次已執行處置（用於比對漏做提醒與紅旗）
  performedActions: string[];
  notes: string;
}

export interface DebriefItem {
  id: string;
  stage: TimelineStage;
  title: string;
  description: string;
  severity: Severity;
  emtLevel: EmtLevel;
  sourceRef: string;
  weaknessTag: string;
  isMissing: boolean;
  relatedSkillIds: string[];
  relatedAdminIds: string[];
}

export interface DebriefResult {
  caseCode: string;
  timestamp: string;
  isCriticalCase: boolean;
  criticalReasons: string[];
  crownScalePositive: boolean;
  itemsByStage: Record<TimelineStage, DebriefItem[]>;
  redFlags: DebriefItem[];
  warnings: DebriefItem[];
  weaknessTags: string[];
}

export interface ProtocolDoc {
  id: string;
  code: string;
  title: string;
  category: 'G' | 'O' | 'A' | 'M' | 'T' | 'S' | 'Appendix';
  emtLevel: EmtLevel;
  summary: string;
  keyRules: string[];
  thresholds: string[];
  contraindications: string[];
  sourceRef: string;
}

export interface SkillDoc {
  id: string;
  number: number;
  title: string;
  category: string;
  emtLevel: EmtLevel;
  indications: string[];
  contraindications: string[];
  steps: string[];
  keyNotes: string[];
  sourceRef: string;
}

export interface AdminDoc {
  id: string;
  code: string;
  title: string;
  category: string;
  triggerCondition: string;
  rules: string[];
  formsRequired: string[];
  deadlineOrContact?: string;
  sourceRef: string;
}

export type DrillType = 'scenario' | 'flashcard' | 'ordering';

export interface DrillQuestion {
  id: string;
  type: DrillType;
  weaknessTag: string;
  emtLevel: EmtLevel;
  title: string;
  prompt: string;
  options?: string[];
  correctIndex?: number;
  answerText?: string;
  orderedSteps?: string[];
  explanation: string;
  sourceRef: string;
}

export interface WeaknessStat {
  tag: string;
  label: string;
  triggerCount: number;
  drillCorrect: number;
  drillAttempted: number;
  lastTriggeredAt: string;
}

export interface DebriefRecord {
  id: string;
  savedAt: string;
  input: CaseInput;
  result: DebriefResult;
}
