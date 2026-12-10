/**
 * 單一事實來源（Single Source of Truth）臨床與勤務門檻常數表。
 * 所有規範數值對齊 115.04.09 版作業程序手冊與單項技術操作規範。
 */
export const CLINICAL_THRESHOLDS = {
  mci: {
    requestSupportCareCount: 2, // 待急救 > 2 人請求支援 (G2)
    activateTotalPatients: 15, // ≥ 15 名傷病患啟動大傷 (G2)
    activateSeverePatients: 3, // ≥ 3 名重大傷病患啟動大傷 (G2)
    jumpStartMaxAge: 8, // < 8 歲使用 JumpSTART (附錄 IV-2)
  },
  critical: {
    childAgeMaxExclusive: 15,
    gcsMinNormal: 13, // GCS < 13 危急 (G5-1 / G5-2)
    adultSbpMin: 90, // SBP < 90 危急
    adultSbpMaxExclusive: 220, // SBP ≥ 220 危急
    childSbpBase: 70, // 兒童 SBP < 70 + 2 * age
    childSbpAgeFactor: 2,
    rrMin: 10, // RR < 10 或 ≥ 30 危急
    rrMaxExclusive: 30,
    adultSpo2Min: 90, // 成人未給氧 SpO2 < 90%
    childSpo2Min: 94, // 小兒未給氧 SpO2 < 94%
    fallHeightMetersMin: 6, // 高處墜落 ≥ 6 公尺
    pregnantWeeksCriticalExclusive: 20, // 懷孕 > 20 週
    hypothermiaTempMaxExclusive: 32, // 體溫 < 32℃ 屬低體溫 (G5-1 / 附錄 II)
  },
  rosc: {
    spo2Min: 90, // A4 復甦後照護：SpO2 維持 90–98%
    spo2Max: 98,
    sbpTargetMin: 90, // SBP > 90 mmHg
    mapTargetMin: 65, // MAP > 65 mmHg
    etco2Min: 35, // ETCO2 35–40 mmHg
    etco2Max: 40,
  },
  ami: {
    crownMaleMinAge: 20, // 臺北市冠心量表：男 ≥ 20 歲
    crownFemaleMinAge: 50, // 女 ≥ 50 歲
    crownMinorCriteriaMin: 2, // 乙項需 ≥ 2 項
    ntgMinSbp: 90, // NTG 須 SBP ≥ 90 mmHg
    pde5WindowHours: 48, // 48 小時內壯陽藥禁用 NTG
  },
  trauma: {
    txaWindowHours: 3, // T6：外傷發生 3 小時內
    txaMinHr: 110, // T6：HR ≥ 110 或 SBP < 90
    txaMaxSbpExclusive: 90,
    txaMaxRrExclusive: 30, // 或 (115 亦看休克徵象)
    painMinVas: 3, // T5 / 單項技術 71：VAS ≥ 3
    painMinAge: 18, // 成人止痛 ≥ 18 歲
    painMinSbp: 90, // 止痛須生命徵象穩定 SBP ≥ 90
  },
  co: {
    supportPpm: 200, // 107 彙編 4-04：CO ≥ 200 ppm 請求支援
    evacuatePpm: 500, // CO ≥ 500 ppm 撤離
    oxygenFlowLpm: 15, // S4：純氧面罩 15 L/min
  },
  suicide: {
    bsrs5MildMin: 6,
    bsrs5ModerateMin: 10,
    bsrs5SevereMin: 15, // ≥ 15 分屬重度高關懷
    bsrs5SuicideItemAlertMin: 2, // 第6題 ≥ 2 分建議精神科就診
  },
} as const;
