import { CLINICAL_THRESHOLDS } from '../data/thresholds';
import type { CaseInput, DebriefItem, DebriefResult, TimelineStage } from '../types/ems';

export interface ActionOption {
  id: string;
  label: string;
  group: '通用與交接' | 'OHCA / 氣道' | '胸痛 / AMI' | '重大創傷' | '精神 / 通報 / 感控';
}

export const ACTION_CATALOG: ActionOption[] = [
  { id: 'did_isar', label: '使用 ISAR 模式交接', group: '通用與交接' },
  { id: 'did_reassess', label: '高階處置／用藥後再評估', group: '通用與交接' },
  { id: 'did_online_md', label: '申請線上醫療指導並取得簽核', group: '通用與交接' },
  { id: 'did_refusal_3_points', label: '拒醫「告知三要旨」＋簽章', group: '通用與交接' },

  { id: 'did_cpr', label: '執行高品質 CPR / AED', group: 'OHCA / 氣道' },
  { id: 'did_etco2', label: '監測 EtCO2', group: 'OHCA / 氣道' },
  { id: 'did_rosc_12lead', label: 'ROSC 後執行 12 導程 EKG', group: 'OHCA / 氣道' },
  { id: 'did_dirty_epi', label: '給予 Dirty Epinephrine Drip', group: 'OHCA / 氣道' },
  { id: 'did_declared_dead', label: '判定現場死亡未急救', group: 'OHCA / 氣道' },

  { id: 'did_12lead', label: '執行 12 導程 EKG 並以案號傳輸', group: '胸痛 / AMI' },
  { id: 'did_notify_pci', label: '通知救指預告接收 PCI 醫院', group: '胸痛 / AMI' },
  { id: 'did_aspirin', label: '給予 Aspirin 嚼服', group: '胸痛 / AMI' },
  { id: 'did_ntg', label: '給予 NTG 舌下含片', group: '胸痛 / AMI' },

  { id: 'did_tourniquet', label: '優先使用創傷用止血帶 (X)', group: '重大創傷' },
  { id: 'did_tourniquet_time', label: '註記止血帶時間與部位並交班', group: '重大創傷' },
  { id: 'did_pelvic_binder', label: '使用骨盆固定帶', group: '重大創傷' },
  { id: 'did_needle_decompression', label: '執行胸部針刺減壓術', group: '重大創傷' },
  { id: 'did_txa', label: '給予 Transamine (TXA) 1000 mg', group: '重大創傷' },
  { id: 'did_pain_med', label: '給予到院前止痛 (Penthrox / Tramadol)', group: '重大創傷' },

  { id: 'did_co_15l_o2', label: '給予純氧面罩 15 L/min', group: '精神 / 通報 / 感控' },
  { id: 'did_restraint', label: '使用保護性約束帶', group: '精神 / 通報 / 感控' },
  { id: 'did_form_602', label: '填寫 6-02 精神病人服務單 (24h內送件)', group: '精神 / 通報 / 感控' },
  { id: 'did_form_603', label: '填寫 6-03 自殺防治通報單', group: '精神 / 通報 / 感控' },
  { id: 'did_bsrs5', label: '執行 BSRS-5 簡式健康量表', group: '精神 / 通報 / 感控' },
];

export function evaluateCrownScale(input: CaseInput): boolean {
  const ageOk =
    input.age !== null &&
    ((input.sex === 'M' && input.age >= CLINICAL_THRESHOLDS.ami.crownMaleMinAge) ||
      (input.sex === 'F' && input.age >= CLINICAL_THRESHOLDS.ami.crownFemaleMinAge));
  if (!ageOk) return false;
  if (input.hasChestPainOrTightness) return true;
  const minorCount = [
    input.hasDyspnea,
    input.hasColdSweat,
    input.hasNauseaOrVomiting,
    input.hasCardiacHistory,
  ].filter(Boolean).length;
  return minorCount >= CLINICAL_THRESHOLDS.ami.crownMinorCriteriaMin;
}

export function runDebrief(input: CaseInput): DebriefResult {
  const items: DebriefItem[] = [];
  const hasDone = (id: string) => input.performedActions.includes(id);
  const addItem = (item: DebriefItem) => items.push(item);

  // 危急個案認定 (G5-1 / G5-2)
  const criticalReasons: string[] = [];
  const c = CLINICAL_THRESHOLDS.critical;
  const isChild = input.age !== null && input.age < c.childAgeMaxExclusive;
  if (input.gcs !== null && input.gcs < c.gcsMinNormal) criticalReasons.push(`GCS < ${c.gcsMinNormal}`);
  if (input.sbp !== null && !isChild && input.sbp < c.adultSbpMin) {
    criticalReasons.push(`SBP < ${c.adultSbpMin} mmHg`);
  }
  if (input.sbp !== null && isChild && input.age !== null) {
    const childMinSbp = c.childSbpBase + c.childSbpAgeFactor * input.age;
    if (input.sbp < childMinSbp) {
      criticalReasons.push(`小兒低血壓 (SBP < ${childMinSbp})`);
    }
  }
  if (input.rr !== null && (input.rr < c.rrMin || input.rr >= c.rrMaxExclusive)) {
    criticalReasons.push(`呼吸次數異常 (<${c.rrMin} 或 ≥${c.rrMaxExclusive}/分)`);
  }
  if (input.spo2 !== null && !isChild && input.spo2 < c.adultSpo2Min) {
    criticalReasons.push(`SpO2 < ${c.adultSpo2Min}%`);
  }
  if (input.spo2 !== null && isChild && input.spo2 < c.childSpo2Min) {
    criticalReasons.push(`小兒 SpO2 < ${c.childSpo2Min}%`);
  }
  if (input.hasPenetratingOrCrushTorsoHeadNeck) criticalReasons.push('頭/頸/軀幹穿刺或輾壓傷');
  if (input.hasSevereFracture || input.hasPelvicRingFractureSuspect) criticalReasons.push('嚴重骨折 / 骨盆骨折');
  if (input.fallHeightMeters !== null && input.fallHeightMeters >= c.fallHeightMetersMin) {
    criticalReasons.push(`高處墜落 ≥ ${c.fallHeightMetersMin} 公尺`);
  }
  if (input.highEnergyImpact) criticalReasons.push('高能量撞擊機轉');
  if (input.pregnantWeeks !== null && input.pregnantWeeks > c.pregnantWeeksCriticalExclusive) {
    criticalReasons.push(`懷孕 > ${c.pregnantWeeksCriticalExclusive} 週`);
  }
  if (input.isOhca) criticalReasons.push('OHCA 心跳停止');
  if (input.suspectedStemi) criticalReasons.push('疑似 STEMI');

  const isCriticalCase = criticalReasons.length > 0;
  const crownScalePositive = evaluateCrownScale(input);

  // ================= 階段 1：出勤與現場安全 =================
  if (
    input.totalMassCasualtyCount >= CLINICAL_THRESHOLDS.mci.activateTotalPatients ||
    input.severeTraumaCount >= CLINICAL_THRESHOLDS.mci.activateSeverePatients
  ) {
    addItem({
      id: 's1-mci',
      stage: 1,
      title: '啟動大量傷病患應變機制與雙軌檢傷',
      description: `符合 115 G2 門檻（≥${CLINICAL_THRESHOLDS.mci.activateTotalPatients} 名傷患或 ≥${CLINICAL_THRESHOLDS.mci.activateSeverePatients} 名重大傷患），應回報救指中心啟動應變、第1車資深人員任初期救護官不後送，並依年齡使用 START / JumpSTART(<${CLINICAL_THRESHOLDS.mci.jumpStartMaxAge}歲)。`,
      severity: 'red_flag',
      emtLevel: 'ALL',
      sourceRef: '115.4.9 手冊 G2 & 附錄 IV & 107 彙編 4-05',
      weaknessTag: 'G2-現場安全與大傷',
      isMissing: false,
      relatedSkillIds: [],
      relatedAdminIds: ['admin-4-05'],
    });
  } else if (input.patientsNeedingCare > CLINICAL_THRESHOLDS.mci.requestSupportCareCount) {
    addItem({
      id: 's1-support',
      stage: 1,
      title: '待急救傷病患超過 2 人：立即請求支援',
      description: '依 G2 現場評估規定，待急救超過 2 人應即刻請求支援車組。',
      severity: 'warning',
      emtLevel: 'ALL',
      sourceRef: '115.4.9 手冊 G2',
      weaknessTag: 'G2-現場安全與大傷',
      isMissing: false,
      relatedSkillIds: [],
      relatedAdminIds: [],
    });
  }

  if (input.coPpm !== null && input.coPpm >= CLINICAL_THRESHOLDS.co.evacuatePpm) {
    addItem({
      id: 's1-co-500',
      stage: 1,
      title: '紅旗警示：CO 濃度 ≥ 500 ppm 應撤離至安全區',
      description: `現場偵測 CO 達 ${input.coPpm} ppm，已達危險限值（≥${CLINICAL_THRESHOLDS.co.evacuatePpm} ppm），救護人員應撤出至安全區域並加派消防車。`,
      severity: 'red_flag',
      emtLevel: 'ALL',
      sourceRef: '107 彙編 4-04',
      weaknessTag: 'S4-CO中毒給氧',
      isMissing: false,
      relatedSkillIds: [],
      relatedAdminIds: ['admin-4-04'],
    });
  } else if (input.coPpm !== null && input.coPpm >= CLINICAL_THRESHOLDS.co.supportPpm) {
    addItem({
      id: 's1-co-200',
      stage: 1,
      title: 'CO 濃度 ≥ 200 ppm：加派消防車支援並開窗通風',
      description: `入口偵測 CO ${input.coPpm} ppm，應回報救指中心加派消防車、開窗通風並清查同住者。`,
      severity: 'warning',
      emtLevel: 'ALL',
      sourceRef: '107 彙編 4-04 & 115 手冊 S4',
      weaknessTag: 'S4-CO中毒給氧',
      isMissing: false,
      relatedSkillIds: [],
      relatedAdminIds: ['admin-4-04'],
    });
  }

  if (input.suspectedHighRiskInfectious) {
    addItem({
      id: 's1-501',
      stage: 1,
      title: '觸發 5-01 極端感控（僅限 SARS / MERS / 伊波拉）',
      description: '著 13 步驟最高規格 PPE；不須常規量測 SpO2/BP/血糖/IV；喘者面罩 10 L/min 禁氣霧；若 OHCA 僅行 compress-only CPR 不建立呼吸道；返隊卸裝後補填紀錄。',
      severity: 'red_flag',
      emtLevel: 'ALL',
      sourceRef: '107 彙編 5-01 & 5-03',
      weaknessTag: '5-01-極端感控限定',
      isMissing: false,
      relatedSkillIds: [],
      relatedAdminIds: ['admin-5-01'],
    });
  }

  if (input.category === 'psychiatric' || input.hasSelfHarmOrViolenceRisk) {
    addItem({
      id: 's1-psych-safe',
      stage: 1,
      title: '精神急症現場防暴安全檢核',
      description: '移開尖銳物/打火機/毒藥物、勿讓病患獨處、切勿言語責備或激怒，並可請救指中心向衛生局查詢是否為列管個案。',
      severity: 'info',
      emtLevel: 'ALL',
      sourceRef: '115.4.9 手冊 S9',
      weaknessTag: 'S9-精神約束與6-02通報',
      isMissing: false,
      relatedSkillIds: [],
      relatedAdminIds: ['admin-6-02'],
    });
  }

  // ================= 階段 2：初評與危急認定 =================
  if (isCriticalCase) {
    addItem({
      id: 's2-critical',
      stage: 2,
      title: `認定為危急個案 (ALS)：${criticalReasons.join('、')}`,
      description: '符合 G5 危急個案標準，應加速現場關鍵處置、於救護車行駛中完成二度評估，並後送適當之合作醫院（創傷中心/PCI/中風中心）。',
      severity: 'warning',
      emtLevel: 'ALL',
      sourceRef: '115.4.9 手冊 G5-1 / G5-2 & 107 彙編 1-01',
      weaknessTag: 'G5-危急個案認定',
      isMissing: false,
      relatedSkillIds: ['skill-69'],
      relatedAdminIds: ['admin-1-01'],
    });
  }

  if (input.category === 'trauma' || input.hasSevereExternalBleeding) {
    if (input.hasSevereExternalBleeding && !hasDone('did_tourniquet')) {
      addItem({
        id: 's2-x-missing',
        stage: 2,
        title: '紅旗警示：嚴重外出血未於 X 步驟優先使用止血帶',
        description: '115 手冊創傷評估採 XABCDE，遇危及生命之肢體大出血應於第一時間使用創傷用止血帶控制出血。',
        severity: 'red_flag',
        emtLevel: 'ALL',
        sourceRef: '115.4.9 手冊 G4 & 單項技術 60',
        weaknessTag: 'G4-XABCDE與頸椎',
        isMissing: true,
        relatedSkillIds: ['skill-60'],
        relatedAdminIds: [],
      });
    } else {
      addItem({
        id: 's2-xabcde',
        stage: 2,
        title: '落實 XABCDE 評估與頸椎「老、大、頭、昏、變、麻、機」',
        description: '確認 SMR 不阻礙呼吸道與呼吸動力；意識不清者 (GCS<15) 檢查瞳孔與四肢感覺運動。',
        severity: 'info',
        emtLevel: 'ALL',
        sourceRef: '115.4.9 手冊 G4',
        weaknessTag: 'G4-XABCDE與頸椎',
        isMissing: false,
        relatedSkillIds: ['skill-69'],
        relatedAdminIds: [],
      });
    }
  }

  if ((input.isHypothermia || (input.temp !== null && input.temp < 36)) && input.isOhca) {
    if (hasDone('did_declared_dead')) {
      addItem({
        id: 's2-hypo-dead',
        stage: 2,
        title: '紅旗警示：低體溫病患絕對不可判定現場死亡',
        description: '依附錄 II 規定，6 大明顯死亡狀態僅限「常溫下」判定；低體溫 OHCA 必須立即依 M1 急救並積極回溫。',
        severity: 'red_flag',
        emtLevel: 'ALL',
        sourceRef: '115.4.9 手冊 附錄 II',
        weaknessTag: 'APP2-現場死亡與低體溫',
        isMissing: false,
        relatedSkillIds: ['skill-31'],
        relatedAdminIds: [],
      });
    } else {
      addItem({
        id: 's2-hypo-ok',
        stage: 2,
        title: '低體溫 OHCA 排除現場死亡判定（正確處置提醒）',
        description: '低體溫狀態下不得判現場死亡，應持續 CPR 並給予回溫處置。',
        severity: 'info',
        emtLevel: 'ALL',
        sourceRef: '115.4.9 手冊 附錄 II',
        weaknessTag: 'APP2-現場死亡與低體溫',
        isMissing: false,
        relatedSkillIds: ['skill-31'],
        relatedAdminIds: [],
      });
    }
  }

  if (input.suspectedCoPoisoning && !hasDone('did_co_15l_o2')) {
    addItem({
      id: 's2-co-o2',
      stage: 2,
      title: '紅旗警示：懷疑 CO 中毒漏給純氧面罩 15 L/min',
      description: `115 手冊 S4/S1 明訂「絕不可」依現場 SpO2 判斷給氧（血氧機無法分辨 COHb），懷疑中毒一律直接給予純氧面罩 ${CLINICAL_THRESHOLDS.co.oxygenFlowLpm} L/min。`,
      severity: 'red_flag',
      emtLevel: 'ALL',
      sourceRef: '115.4.9 手冊 S4 & S1',
      weaknessTag: 'S4-CO中毒給氧',
      isMissing: true,
      relatedSkillIds: [],
      relatedAdminIds: ['admin-4-04'],
    });
  }

  // ================= 階段 3：專科處置與 TP 進階介入 =================
  // --- 3A. OHCA ---
  if (input.isOhca || input.category === 'ohca') {
    addItem({
      id: 's3-ohca-core',
      stage: 3,
      title: 'M1 OHCA 核心處置與 TP 預立醫囑藥物 [P]',
      description: '壓胸 ≥ 5 cm、100–120/分；進階氣道後每分鐘 10 次通氣；AED 第2次分析後搬運/架設 MCPR。EMTP 預立醫囑 [P]：手動去顫、ETI/IO、Epinephrine 1 mg（每3–5分）、難治型 VF/pVT 給 Amiodarone 300/150 mg。（ZIP 計畫已到期廢止）',
      severity: 'info',
      emtLevel: 'EMTP_P',
      sourceRef: '115.4.9 手冊 M1 & 附錄 VII',
      weaknessTag: 'M1-OHCA品質與藥物',
      isMissing: false,
      relatedSkillIds: ['skill-31', 'skill-72', 'skill-43', 'skill-75'],
      relatedAdminIds: [],
    });

    if (input.pregnantWeeks !== null && input.pregnantWeeks >= 20) {
      addItem({
        id: 's3-ohca-lud',
        stage: 3,
        title: '孕婦 OHCA 須施行子宮左移手勢 (LUD)',
        description: '人力許可時立即將子宮推向病患左側，解除下腔靜脈壓迫以提升回心血量。',
        severity: 'warning',
        emtLevel: 'ALL',
        sourceRef: '115.4.9 手冊 M1 & S6 & 單項技術 72',
        weaknessTag: 'M1-OHCA品質與藥物',
        isMissing: false,
        relatedSkillIds: ['skill-72'],
        relatedAdminIds: [],
      });
    }

    if (input.etco2 !== null && input.etco2 < 10 && !input.achievedRosc) {
      addItem({
        id: 's3-ohca-etco2',
        stage: 3,
        title: `紅旗警示：EtCO2 過低 (${input.etco2} mmHg < 10)`,
        description: '依 M1 規定，CPR 期間 EtCO2 < 10 mmHg 必須立即檢視並改善壓胸品質（深度、回彈、速率），並確認氣管內管位置。',
        severity: 'red_flag',
        emtLevel: 'EMTP_P',
        sourceRef: '115.4.9 手冊 M1 & 單項技術 73',
        weaknessTag: 'M1-OHCA品質與藥物',
        isMissing: false,
        relatedSkillIds: ['skill-73'],
        relatedAdminIds: [],
      });
    }

    if (input.achievedRosc) {
      const { spo2Min, spo2Max, sbpTargetMin, mapTargetMin } = CLINICAL_THRESHOLDS.rosc;
      if (input.spo2 !== null && (input.spo2 > spo2Max || input.spo2 < spo2Min)) {
        addItem({
          id: 's3-rosc-spo2',
          stage: 3,
          title: `紅旗警示：ROSC 後 SpO2 (${input.spo2}%) 偏離 ${spo2Min}%–${spo2Max}% 目標`,
          description: `115 A4 復甦後照護建議 ROSC 後 SpO2 維持 ${spo2Min}%–${spo2Max}%；高血氧（如 100%）會加重腦部再灌流損傷，應適度調降氧氣流量。`,
          severity: 'red_flag',
          emtLevel: 'ALL',
          sourceRef: '115.4.9 手冊 A4',
          weaknessTag: 'M1-ROSC目標管理',
          isMissing: false,
          relatedSkillIds: [],
          relatedAdminIds: [],
        });
      }

      if (!hasDone('did_rosc_12lead') && !hasDone('did_12lead')) {
        addItem({
          id: 's3-rosc-12lead',
          stage: 3,
          title: '紅旗警示：ROSC 後漏做 12 導程心電圖 [P]',
          description: 'A4 復甦後照護規範 ROSC 病患應常規施作 12 導程 EKG 並傳輸，若為 STEMI 立即通報並送往區域合作心血管中心。',
          severity: 'red_flag',
          emtLevel: 'EMTP_P',
          sourceRef: '115.4.9 手冊 A4 & 附錄 VII',
          weaknessTag: 'M1-ROSC目標管理',
          isMissing: true,
          relatedSkillIds: [],
          relatedAdminIds: [],
        });
      }

      const estimatedMap =
        input.sbp !== null && input.dbp !== null
          ? Math.round(input.sbp / 3 + (2 * input.dbp) / 3)
          : null;
      const roscHypotension =
        (input.sbp !== null && input.sbp <= sbpTargetMin) ||
        (estimatedMap !== null && estimatedMap < mapTargetMin);

      if (roscHypotension) {
        const bpText =
          estimatedMap !== null
            ? `SBP ${input.sbp} / DBP ${input.dbp}（推估 MAP ${estimatedMap} mmHg，目標 SBP > ${sbpTargetMin} 且 MAP > ${mapTargetMin}）`
            : `SBP ${input.sbp} mmHg（目標 > ${sbpTargetMin}）`;
        addItem({
          id: 's3-rosc-dirty-epi',
          stage: 3,
          title: 'ROSC 低血壓：Dirty Epinephrine Drip 須線上醫療指導 [O/*]',
          description: `目前 ${bpText}。若適當輸液後仍無法維持目標血壓，須先經【線上醫療指導醫師同意】後方可將 Epinephrine 1 mg 加入 N/S 500 mL，每秒 1 滴起 (6 mcg/min) 滴注。`,
          severity: hasDone('did_dirty_epi') && !hasDone('did_online_md') ? 'red_flag' : 'warning',
          emtLevel: 'EMTP_O',
          sourceRef: '115.4.9 手冊 A4 & O1 & 附錄 VII',
          weaknessTag: 'M1-ROSC目標管理',
          isMissing: hasDone('did_dirty_epi') && !hasDone('did_online_md'),
          relatedSkillIds: ['skill-42'],
          relatedAdminIds: [],
        });
      }
    }
  }

  // --- 3B. 胸痛 / AMI ---
  if (
    input.category === 'chest_pain' ||
    input.hasChestPainOrTightness ||
    input.suspectedStemi
  ) {
    if (crownScalePositive && !hasDone('did_12lead')) {
      addItem({
        id: 's3-ami-12lead',
        stage: 3,
        title: '紅旗警示：臺北市冠心量表陽性，漏做 12 導程 EKG [P]',
        description: `符合年齡（男≥${CLINICAL_THRESHOLDS.ami.crownMaleMinAge} / 女≥${CLINICAL_THRESHOLDS.ami.crownFemaleMinAge}）與症狀條件，應依預立醫囑 [P] 於送醫前完成 12 導程並以「救護案號」即時傳輸。`,
        severity: 'red_flag',
        emtLevel: 'EMTP_P',
        sourceRef: '115.4.9 手冊 M7 & 附錄 VII',
        weaknessTag: 'M7-冠心量表與12導程',
        isMissing: true,
        relatedSkillIds: [],
        relatedAdminIds: [],
      });
    }

    if (
      !input.hasChestPainOrTightness &&
      ((input.age !== null && input.age >= 65) || input.hasDiabetes || input.sex === 'F')
    ) {
      addItem({
        id: 's3-ami-atypical',
        stage: 3,
        title: '不典型心絞痛警示（高齡 / 糖尿病 / 女性）',
        description: '此族群常無典型胸痛，可能以呼吸喘、上腹痛、心悸、冒冷汗或昏厥表現，須提高警覺評估冠心量表。',
        severity: 'info',
        emtLevel: 'ALL',
        sourceRef: '115.4.9 手冊 M7',
        weaknessTag: 'M7-冠心量表與12導程',
        isMissing: false,
        relatedSkillIds: [],
        relatedAdminIds: [],
      });
    }

    if (input.suspectedStemi && !hasDone('did_notify_pci')) {
      addItem({
        id: 's3-ami-pci',
        stage: 3,
        title: '紅旗警示：疑似 STEMI 漏通報救指中心預告 PCI 醫院',
        description: '機器判讀疑似 STEMI 時，必須請救指中心預先通知接收醫院查看 PHEKG 並送往合作 PCI 心導管醫院。',
        severity: 'red_flag',
        emtLevel: 'EMTP_P',
        sourceRef: '115.4.9 手冊 M7 & 107 彙編 1-04',
        weaknessTag: 'M7-冠心量表與12導程',
        isMissing: true,
        relatedSkillIds: [],
        relatedAdminIds: [],
      });
    }

    if (hasDone('did_ntg')) {
      const ntgContra: string[] = [];
      if (input.sbp !== null && input.sbp < CLINICAL_THRESHOLDS.ami.ntgMinSbp) {
        ntgContra.push(`SBP ${input.sbp} < ${CLINICAL_THRESHOLDS.ami.ntgMinSbp} mmHg`);
      }
      if (input.usedPde5In48h) ntgContra.push(`${CLINICAL_THRESHOLDS.ami.pde5WindowHours} 小時內服用壯陽藥 (PDE-5 抑制劑)`);
      if (input.ekgRightVentricleStemi) ntgContra.push('右心室梗塞 (V4R 上升)');

      if (ntgContra.length > 0) {
        addItem({
          id: 's3-ami-ntg-contra',
          stage: 3,
          title: `紅旗警示：觸犯 NTG 絕對禁忌症 (${ntgContra.join('、')})`,
          description: '此情況給予 NTG 可能導致致命性頑固低血壓休克！請立即檢討給藥前禁忌評估。',
          severity: 'red_flag',
          emtLevel: 'EMTP_P',
          sourceRef: '115.4.9 手冊 M7 & 附錄 V & 單項技術 37',
          weaknessTag: 'M7-NTG與Aspirin禁忌',
          isMissing: false,
          relatedSkillIds: ['skill-37'],
          relatedAdminIds: [],
        });
      } else if (input.hr !== null && (input.hr < 50 || input.hr >= 100)) {
        addItem({
          id: 's3-ami-ntg-hr',
          stage: 3,
          title: `提醒：心率 (${input.hr} 次/分) 偏離 50–99，使用 NTG 須謹慎`,
          description: 'HR < 50 或 ≥ 100 次/分時使用 NTG 應密切監測血壓變化。',
          severity: 'warning',
          emtLevel: 'EMTP_P',
          sourceRef: '115.4.9 手冊 M7 & 單項技術 37',
          weaknessTag: 'M7-NTG與Aspirin禁忌',
          isMissing: false,
          relatedSkillIds: ['skill-37'],
          relatedAdminIds: [],
        });
      }
    }

    if (hasDone('did_aspirin') && input.aspirinContraindication) {
      addItem({
        id: 's3-ami-asa-contra',
        stage: 3,
        title: '紅旗警示：存在 Aspirin 禁忌症卻給予 Aspirin',
        description: '確定過敏、活動性潰瘍出血、吞嚥困難或高度疑主動脈剝離者禁用 Aspirin。',
        severity: 'red_flag',
        emtLevel: 'EMTP_P',
        sourceRef: '115.4.9 手冊 M7',
        weaknessTag: 'M7-NTG與Aspirin禁忌',
        isMissing: false,
        relatedSkillIds: [],
        relatedAdminIds: [],
      });
    }
  }

  // --- 3C. Major Trauma ---
  if (input.category === 'trauma') {
    if (input.hasTensionPneumoSigns) {
      const canDecompress = input.sbp !== null && input.sbp < CLINICAL_THRESHOLDS.critical.adultSbpMin;
      addItem({
        id: 's3-t2-needle',
        stage: 3,
        title: canDecompress
          ? '符合 T3 針刺減壓術 3 條件 [P]'
          : '張力性氣胸警覺：確認是否三條件皆符合才針刺減壓 [P]',
        description: '針刺減壓【P】須同時符合「呼吸窘迫 + 患側呼吸音消失 + SBP < 90 mmHg」；優先腋前線第5肋間、次選鎖骨中線第2肋間，沿下位肋骨上緣進針。',
        severity: canDecompress && !hasDone('did_needle_decompression') ? 'red_flag' : 'warning',
        emtLevel: 'EMTP_P',
        sourceRef: '115.4.9 手冊 T3 & 單項技術 78 & 附錄 VII',
        weaknessTag: 'T2-胸部創傷與針刺減壓',
        isMissing: canDecompress && !hasDone('did_needle_decompression'),
        relatedSkillIds: ['skill-78'],
        relatedAdminIds: [],
      });
    }

    if (input.hasHipOrFemoralNeckSuspect && hasDone('did_pelvic_binder')) {
      addItem({
        id: 's3-t3-hip-contra',
        stage: 3,
        title: '紅旗警示：疑似髖部／股骨頸骨折誤用骨盆固定帶',
        description: 'T4 與單項技術 61 明訂：骨盆固定帶【P】僅可用於「骨盆環骨折」；懷疑髖部或股骨頭/頸骨折禁用，應改用長背板或 KED。',
        severity: 'red_flag',
        emtLevel: 'EMTP_P',
        sourceRef: '115.4.9 手冊 T4 & 單項技術 61',
        weaknessTag: 'T3-骨盆帶適應症',
        isMissing: false,
        relatedSkillIds: ['skill-61'],
        relatedAdminIds: [],
      });
    }

    const txaShockOk =
      (input.sbp !== null && input.sbp < CLINICAL_THRESHOLDS.trauma.txaMaxSbpExclusive) ||
      (input.hr !== null && input.hr >= CLINICAL_THRESHOLDS.trauma.txaMinHr);
    if (input.nonCompressibleShockSuspect && txaShockOk && input.injuryWithin3Hours && !hasDone('did_txa')) {
      addItem({
        id: 's3-t5-txa-missing',
        stage: 3,
        title: '紅旗警示：符合 Transamine (TXA) 三條件卻漏給 [P]',
        description: `同時符合「無法壓迫止血之休克 + (SBP<${CLINICAL_THRESHOLDS.trauma.txaMaxSbpExclusive} 或 HR≥${CLINICAL_THRESHOLDS.trauma.txaMinHr}) + 受傷 ≤${CLINICAL_THRESHOLDS.trauma.txaWindowHours} 小時」，應依 T6 預立醫囑 [P] 給予 TXA 1,000 mg + N/S 100 mL 滴注 10 分鐘，並注意保溫與輸液。`,
        severity: 'red_flag',
        emtLevel: 'EMTP_P',
        sourceRef: '115.4.9 手冊 T6 & 附錄 VII',
        weaknessTag: 'T5-TXA傳明酸三條件',
        isMissing: true,
        relatedSkillIds: ['skill-42'],
        relatedAdminIds: [],
      });
    }

    const unstableForPain =
      (input.gcs !== null && input.gcs < CLINICAL_THRESHOLDS.critical.gcsMinNormal) ||
      (input.sbp !== null && input.sbp < CLINICAL_THRESHOLDS.trauma.painMinSbp) ||
      (input.rr !== null && (input.rr < CLINICAL_THRESHOLDS.critical.rrMin || input.rr >= CLINICAL_THRESHOLDS.critical.rrMaxExclusive)) ||
      (input.hr !== null && (input.hr < 50 || input.hr >= 150));

    if (hasDone('did_pain_med') && unstableForPain) {
      addItem({
        id: 's3-t4-pain-contra',
        stage: 3,
        title: '紅旗警示：生命徵象不穩定卻給予到院前止痛',
        description: 'T5 與單項技術 71 規範：止痛（Penthrox / Tramadol [P]）僅限生命徵象穩定之成人；出現 GCS<13、SBP<90、RR<10/≥30 或 HR<50/≥150 時應優先依 T6 處理休克！',
        severity: 'red_flag',
        emtLevel: 'EMTP_P',
        sourceRef: '115.4.9 手冊 T5 & 單項技術 71',
        weaknessTag: 'T4-止痛與生命徵象',
        isMissing: false,
        relatedSkillIds: ['skill-71'],
        relatedAdminIds: [],
      });
    }

    if (input.hasCrushInjury) {
      addItem({
        id: 's3-t6-crush',
        stage: 3,
        title: 'T7 壓砸傷：大量 N/S 輸注、高血鉀監測與線上指導用藥 [O/*]',
        description: '成人快速給 N/S 1,000 mL、ECG 監測高尖 T 波/寬 QRS；若周邊困難可依單項技術 43 施打 IO [P]；給予 *NaHCO3（4 支約 70 mEq + N/S 500 mL 全速滴注，限 1 次）須【O/* 線上醫療指導同意】。',
        severity: 'warning',
        emtLevel: 'EMTP_O',
        sourceRef: '115.4.9 手冊 T7',
        weaknessTag: 'T6-壓砸傷與碳酸氫鈉',
        isMissing: false,
        relatedSkillIds: ['skill-43'],
        relatedAdminIds: [],
      });
    }
  }

  // --- 3D. 精神急症與氣切 ---
  if (hasDone('did_restraint') && !input.policeRestraintOrdered) {
    addItem({
      id: 's3-s9-restraint',
      stage: 3,
      title: '紅旗警示：未經警察依警職法發動管束即使用約束帶',
      description: '依 S9 與單項技術 80 規範，必須由警察依《警察職權行使法》第 19 條發動管束（或依精神衛生法第 48 條第 5 項協同員警），救護人員始可使用約束帶，且須向家屬說明。',
      severity: 'red_flag',
      emtLevel: 'ALL',
      sourceRef: '115.4.9 手冊 S9 & 單項技術 80',
      weaknessTag: 'S9-精神約束與6-02通報',
      isMissing: false,
      relatedSkillIds: ['skill-80'],
      relatedAdminIds: ['admin-6-02'],
    });
  }

  if (input.hasTracheostomy) {
    addItem({
      id: 's3-trach',
      stage: 3,
      title: '氣切病患合併規範（4-01 + 單項技術 76）',
      description:
        input.trachVentilatorPortable === false
          ? '呼吸器不可攜行：回報加派高救隊攜自動呼吸器，若 SpO2 惡化立即以 BVM（接頭不合改小兒面罩）強迫給氧並抽吸（≤10–15秒）。'
          : '未使用呼吸器以氧氣面罩 10 L/min 罩住氣切口；抽吸採無負壓深入、間歇負壓回抽 ≤10–15 秒。',
      severity: 'info',
      emtLevel: 'ALL',
      sourceRef: '107 彙編 4-01 & 115 單項技術 76',
      weaknessTag: 'G7-ISAR交接與再評',
      isMissing: false,
      relatedSkillIds: ['skill-76'],
      relatedAdminIds: ['admin-4-01'],
    });
  }

  // ================= 階段 4：車內照護與動態再評估 =================
  if (hasDone('did_tourniquet') && !hasDone('did_tourniquet_time')) {
    addItem({
      id: 's4-tq-time',
      stage: 4,
      title: '紅旗警示：使用止血帶未註記時間與部位',
      description: 'G4 與 G7 明確要求綁上止血帶必須註記時間與部位，於車內持續檢視出血控制並於到院時主動交班。',
      severity: 'red_flag',
      emtLevel: 'ALL',
      sourceRef: '115.4.9 手冊 G4 & G7 & 單項技術 60',
      weaknessTag: 'G7-ISAR交接與再評',
      isMissing: true,
      relatedSkillIds: ['skill-60', 'skill-77'],
      relatedAdminIds: [],
    });
  }

  if (!hasDone('did_reassess')) {
    addItem({
      id: 's4-reassess',
      stage: 4,
      title: '提醒：高階處置／用藥後漏勾「處置後再評估」',
      description: 'G7 規定凡執行給藥、氣道、氧氣、12 導程、止血帶、骨盆帶等，均須再評估改善或惡化並交接。',
      severity: 'warning',
      emtLevel: 'ALL',
      sourceRef: '115.4.9 手冊 G7 & G6',
      weaknessTag: 'G7-ISAR交接與再評',
      isMissing: true,
      relatedSkillIds: ['skill-77'],
      relatedAdminIds: [],
    });
  }

  if (isCriticalCase && input.estimatedTransportMinutes !== null) {
    addItem({
      id: 's4-g6-iv',
      stage: 4,
      title:
        input.estimatedTransportMinutes >= 30
          ? `送醫 ≥ 30 分鐘 (${input.estimatedTransportMinutes}分)：休克 IV 應於現場完成`
          : `送醫 < 30 分鐘 (${input.estimatedTransportMinutes}分)：休克 IV 得於車上執行`,
      description: '依 G6 規定，IV 嘗試以 2 次（或 5 分鐘）為限；危急個案二度評估應於救護車行駛中完成。',
      severity: 'info',
      emtLevel: 'EMTP_P',
      sourceRef: '115.4.9 手冊 G6',
      weaknessTag: 'G6-車內照護與IV',
      isMissing: false,
      relatedSkillIds: ['skill-42'],
      relatedAdminIds: [],
    });
  }

  // ================= 階段 5：交接、通報與表單收尾 =================
  if (!hasDone('did_isar')) {
    addItem({
      id: 's5-isar',
      stage: 5,
      title: '提醒：未使用 ISAR 系統性交班模式',
      description: '請依 115 G7 與單項技術 77 執行 ISAR（自我介紹→主訴病史→評估臆斷→處置與再評估），並將醫療廢棄物帶至醫院丟棄。',
      severity: 'warning',
      emtLevel: 'ALL',
      sourceRef: '115.4.9 手冊 G7 & 單項技術 77',
      weaknessTag: 'G7-ISAR交接與再評',
      isMissing: true,
      relatedSkillIds: ['skill-77'],
      relatedAdminIds: [],
    });
  }

  if (input.patientRefusedTransport && !hasDone('did_refusal_3_points')) {
    addItem({
      id: 's5-refusal',
      stage: 5,
      title: '紅旗警示：拒絕送醫未完成「告知三要旨」與簽章',
      description: '須向病患說明告知三要旨、請病患/家屬簽章並回報救指中心；若 EMT 認必送但家屬拒絕，得申請 O1 線上醫療指導協助。',
      severity: 'red_flag',
      emtLevel: 'ALL',
      sourceRef: '115.4.9 手冊 附錄 III & O1',
      weaknessTag: 'G8-線上醫療指導',
      isMissing: true,
      relatedSkillIds: [],
      relatedAdminIds: [],
    });
  }

  if (
    (input.category === 'psychiatric' || input.hasSelfHarmOrViolenceRisk) &&
    !hasDone('did_form_602')
  ) {
    addItem({
      id: 's5-602',
      stage: 5,
      title: '紅旗警示：精神病人護送漏填「6-02 醫療服務單」',
      description: '須填寫警衛消三方簽章與醫院端簽收，並於勤務結束「24 小時內」掃描 Email (linhw0629@health.gov.tw) 或傳真 (02) 3393-6588 至衛生局。護送不受病歷醫院限制。',
      severity: 'red_flag',
      emtLevel: 'ALL',
      sourceRef: '107 彙編 6-02 & 115 S9',
      weaknessTag: 'S9-精神約束與6-02通報',
      isMissing: true,
      relatedSkillIds: [],
      relatedAdminIds: ['admin-6-02'],
    });
  }

  if (input.hasSuicideAttemptOrIdeation || input.suicideType !== 'none') {
    if (!hasDone('did_form_603')) {
      addItem({
        id: 's5-603',
        stage: 5,
        title: '紅旗警示：自殺案件漏填「6-03 自殺防治通報關懷單」',
        description: '轉介前須告知個案或聯絡人後續將追蹤訪視；詳填第 28 項方式細節；緊急案件傳真 (02) 2321-2731 後務必致電 (02) 2321-2730 說明。',
        severity: 'red_flag',
        emtLevel: 'ALL',
        sourceRef: '107 彙編 6-03',
        weaknessTag: '6-03-自殺通報與BSRS5',
        isMissing: true,
        relatedSkillIds: [],
        relatedAdminIds: ['admin-6-03'],
      });
    }

    if (input.suicideType === 'ideation' && !hasDone('did_bsrs5')) {
      addItem({
        id: 's5-bsrs5-missing',
        stage: 5,
        title: '紅旗警示：自殺意念個案漏做 BSRS-5 簡式健康量表',
        description: '6-03 規定「自殺意念」個案必須完成第 27 項 BSRS-5 評估。',
        severity: 'red_flag',
        emtLevel: 'ALL',
        sourceRef: '107 彙編 6-03',
        weaknessTag: '6-03-自殺通報與BSRS5',
        isMissing: true,
        relatedSkillIds: [],
        relatedAdminIds: ['admin-6-03'],
      });
    }

    const highRiskBsrs =
      (input.bsrs5Score !== null && input.bsrs5Score >= 15) ||
      (input.bsrs5SuicideItemScore !== null && input.bsrs5SuicideItemScore >= 2);
    if (highRiskBsrs) {
      addItem({
        id: 's5-bsrs5-high',
        stage: 5,
        title: '紅旗警示：BSRS-5 達高關懷／精神科轉介標準',
        description: 'BSRS-5 總分 ≥ 15 分或第 6 題自殺想法 ≥ 2 分，屬高關懷個案，請確實勾選轉介並於緊急時傳真後立即致電通報中心。',
        severity: 'red_flag',
        emtLevel: 'ALL',
        sourceRef: '107 彙編 6-03',
        weaknessTag: '6-03-自殺通報與BSRS5',
        isMissing: false,
        relatedSkillIds: [],
        relatedAdminIds: ['admin-6-03'],
      });
    }
  }

  const itemsByStage: Record<TimelineStage, DebriefItem[]> = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
  };
  for (const item of items) {
    itemsByStage[item.stage].push(item);
  }

  const redFlags = items.filter((i) => i.severity === 'red_flag');
  const warnings = items.filter((i) => i.severity === 'warning');
  const weaknessTags = Array.from(
    new Set(
      items
        .filter((i) => i.severity === 'red_flag' || i.isMissing)
        .map((i) => i.weaknessTag)
    )
  );

  return {
    caseCode: input.caseCode || '未命名案例',
    timestamp: new Date().toISOString(),
    isCriticalCase,
    criticalReasons,
    crownScalePositive,
    itemsByStage,
    redFlags,
    warnings,
    weaknessTags,
  };
}
