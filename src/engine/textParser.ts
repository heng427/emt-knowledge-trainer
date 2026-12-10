import type { CaseInput } from '../types/ems';

export function createDefaultCaseInput(): CaseInput {
  const today = new Date().toISOString().slice(0, 10);
  return {
    caseCode: `CASE-${today.replace(/-/g, '')}-01`,
    date: today,
    category: 'chest_pain',
    age: null,
    sex: 'unknown',
    pregnantWeeks: null,

    gcs: null,
    sbp: null,
    dbp: null,
    hr: null,
    rr: null,
    spo2: null,
    temp: null,
    glucose: null,
    etco2: null,
    vas: null,
    crtSeconds: null,

    patientsNeedingCare: 1,
    totalMassCasualtyCount: 1,
    severeTraumaCount: 0,
    estimatedTransportMinutes: 12,
    coPpm: null,
    suspectedCoPoisoning: false,
    suspectedHighRiskInfectious: false,

    isOhca: false,
    achievedRosc: false,
    isHypothermia: false,
    hasTracheostomy: false,
    trachVentilatorPortable: null,

    hasChestPainOrTightness: false,
    hasDyspnea: false,
    hasColdSweat: false,
    hasNauseaOrVomiting: false,
    hasCardiacHistory: false,
    hasDiabetes: false,
    suspectedStemi: false,
    ekgRightVentricleStemi: false,
    usedPde5In48h: false,
    aspirinContraindication: false,

    hasSevereExternalBleeding: false,
    hasPenetratingOrCrushTorsoHeadNeck: false,
    hasSevereFracture: false,
    hasPelvicRingFractureSuspect: false,
    hasHipOrFemoralNeckSuspect: false,
    hasTensionPneumoSigns: false,
    hasOpenPneumothorax: false,
    hasCrushInjury: false,
    fallHeightMeters: null,
    highEnergyImpact: false,
    injuryWithin3Hours: false,
    nonCompressibleShockSuspect: false,

    hasSelfHarmOrViolenceRisk: false,
    policeRestraintOrdered: false,
    hasSuicideAttemptOrIdeation: false,
    suicideType: 'none',
    bsrs5Score: null,
    bsrs5SuicideItemScore: null,
    isEmergencySuicideCase: false,
    patientRefusedTransport: false,

    performedActions: ['did_isar', 'did_reassess'],
    notes: '',
  };
}

export interface SampleCasePreset {
  id: string;
  label: string;
  description: string;
  input: CaseInput;
}

export const SAMPLE_CASES: SampleCasePreset[] = [
  {
    id: 'sample-ohca-rosc',
    label: '範例 1：OHCA 後 ROSC 盲點覆盤',
    description: '58歲男 OHCA 急救後 ROSC，SpO2 100%、SBP 82、漏做 12 導程與未經線上指導思考',
    input: {
      ...createDefaultCaseInput(),
      caseCode: 'CASE-OHCA-01',
      category: 'ohca',
      age: 58,
      sex: 'M',
      gcs: 3,
      sbp: 82,
      dbp: 50,
      hr: 108,
      rr: 10,
      spo2: 100,
      etco2: 28,
      isOhca: true,
      achievedRosc: true,
      performedActions: ['did_cpr', 'did_etco2', 'did_isar'],
      notes: 'OHCA 急救兩次電擊後 ROSC，車上維持純氧 SpO2 100%，血壓偏低。',
    },
  },
  {
    id: 'sample-ami-ntg',
    label: '範例 2：胸痛 AMI 與 NTG 禁忌',
    description: '62歲男胸悶冒冷汗，疑似下壁+右心室 STEMI，48小時內用過壯陽藥卻給了 NTG',
    input: {
      ...createDefaultCaseInput(),
      caseCode: 'CASE-AMI-02',
      category: 'chest_pain',
      age: 62,
      sex: 'M',
      gcs: 15,
      sbp: 96,
      dbp: 62,
      hr: 68,
      rr: 20,
      spo2: 96,
      hasChestPainOrTightness: true,
      hasColdSweat: true,
      suspectedStemi: true,
      ekgRightVentricleStemi: true,
      usedPde5In48h: true,
      performedActions: ['did_12lead', 'did_ntg', 'did_aspirin', 'did_isar'],
      notes: '冠心量表陽性做 12 導程懷疑 STEMI，未預先通報 PCI 醫院且給了 NTG。',
    },
  },
  {
    id: 'sample-trauma-txa',
    label: '範例 3：重大創傷休克與骨盆/止痛',
    description: '34歲男高速車禍 1 小時內，SBP 84、HR 126、疑似髖部骨折誤用骨盆帶且漏給 TXA',
    input: {
      ...createDefaultCaseInput(),
      caseCode: 'CASE-TRAUMA-03',
      category: 'trauma',
      age: 34,
      sex: 'M',
      gcs: 14,
      sbp: 84,
      dbp: 52,
      hr: 126,
      rr: 28,
      spo2: 93,
      vas: 8,
      highEnergyImpact: true,
      hasHipOrFemoralNeckSuspect: true,
      nonCompressibleShockSuspect: true,
      injuryWithin3Hours: true,
      hasSevereExternalBleeding: true,
      performedActions: ['did_tourniquet', 'did_pelvic_binder', 'did_pain_med', 'did_isar'],
      notes: '高速車禍右大腿上止血帶但忘記寫時間，懷疑髖部骨折誤上骨盆帶，還給了止痛。',
    },
  },
  {
    id: 'sample-psych-602',
    label: '範例 4：精神急症約束與 6-02/6-03 通報',
    description: '29歲女情緒激動持美工刀有自傷之虞，未等警察管束先上約束帶，且漏填 6-02 / BSRS-5',
    input: {
      ...createDefaultCaseInput(),
      caseCode: 'CASE-PSYCH-04',
      category: 'psychiatric',
      age: 29,
      sex: 'F',
      gcs: 15,
      sbp: 128,
      dbp: 82,
      hr: 112,
      rr: 22,
      spo2: 99,
      hasSelfHarmOrViolenceRisk: true,
      policeRestraintOrdered: false,
      hasSuicideAttemptOrIdeation: true,
      suicideType: 'ideation',
      bsrs5Score: 17,
      isEmergencySuicideCase: true,
      performedActions: ['did_restraint', 'did_isar'],
      notes: '自傷意念個案情緒激動，救護員先協同家屬上約束帶，忘記填寫 6-02 與 6-03。',
    },
  },
];

export interface ParsedTextResult {
  parsed: Partial<CaseInput>;
  matchedSummary: string[];
}

export function parseCaseTextOffline(rawText: string): ParsedTextResult {
  const text = rawText.trim();
  const parsed: Partial<CaseInput> = {};
  const matchedSummary: string[] = [];

  if (!text) return { parsed, matchedSummary };

  // 年齡
  const ageMatch = text.match(/(\d{1,3})\s*(?:歲|y\/o|yo|歲男|歲女)/i);
  if (ageMatch) {
    const age = Number(ageMatch[1]);
    if (age > 0 && age <= 120) {
      parsed.age = age;
      matchedSummary.push(`年齡 ${age} 歲`);
    }
  }

  // 性別
  if (/(?:男性|男|先生|歲男|\bM\b)/i.test(text) && !/女/.test(text.slice(0, 15))) {
    parsed.sex = 'M';
    matchedSummary.push('性別：男');
  } else if (/(?:女性|女|小姐|太太|歲女|\bF\b)/i.test(text)) {
    parsed.sex = 'F';
    matchedSummary.push('性別：女');
  }

  // 懷孕週數
  const pregMatch = text.match(/(?:懷孕|孕)\s*(\d{1,2})\s*週/);
  if (pregMatch) {
    parsed.pregnantWeeks = Number(pregMatch[1]);
    matchedSummary.push(`懷孕 ${parsed.pregnantWeeks} 週`);
  }

  // 血壓 (120/80 或 SBP 82)
  const bpMatch = text.match(/(?:BP|血壓)?\s*(\d{2,3})\s*\/\s*(\d{2,3})/i);
  const sbpMatch = text.match(/SBP\s*[:=]?\s*(\d{2,3})/i);
  if (bpMatch) {
    parsed.sbp = Number(bpMatch[1]);
    parsed.dbp = Number(bpMatch[2]);
    matchedSummary.push(`BP ${parsed.sbp}/${parsed.dbp}`);
  } else if (sbpMatch) {
    parsed.sbp = Number(sbpMatch[1]);
    matchedSummary.push(`SBP ${parsed.sbp}`);
  }

  // HR
  const hrMatch = text.match(/(?:HR|心跳|脈搏)\s*[:=]?\s*(\d{2,3})/i);
  if (hrMatch) {
    parsed.hr = Number(hrMatch[1]);
    matchedSummary.push(`HR ${parsed.hr}`);
  }

  // RR
  const rrMatch = text.match(/(?:RR|呼吸)\s*[:=]?\s*(\d{1,2})/i);
  if (rrMatch) {
    parsed.rr = Number(rrMatch[1]);
    matchedSummary.push(`RR ${parsed.rr}`);
  }

  // SpO2
  const spo2Match = text.match(/(?:SpO2|血氧)\s*[:=]?\s*(\d{2,3})\s*%?/i);
  if (spo2Match) {
    parsed.spo2 = Number(spo2Match[1]);
    matchedSummary.push(`SpO2 ${parsed.spo2}%`);
  }

  // Temp
  const tempMatch = text.match(/(?:Temp|體溫|T)\s*[:=]?\s*(\d{2}(?:\.\d)?)\s*[°℃]?/i);
  if (tempMatch) {
    const t = Number(tempMatch[1]);
    if (t >= 25 && t <= 44) {
      parsed.temp = t;
      if (t < 36) parsed.isHypothermia = true;
      matchedSummary.push(`體溫 ${t}℃`);
    }
  }

  // GCS
  const gcsMatch = text.match(/GCS\s*[:=]?\s*(\d{1,2})/i);
  if (gcsMatch) {
    const g = Number(gcsMatch[1]);
    if (g >= 3 && g <= 15) {
      parsed.gcs = g;
      matchedSummary.push(`GCS ${g}`);
    }
  }

  // EtCO2
  const etco2Match = text.match(/EtCO2\s*[:=]?\s*(\d{1,2})/i);
  if (etco2Match) {
    parsed.etco2 = Number(etco2Match[1]);
    matchedSummary.push(`EtCO2 ${parsed.etco2}`);
  }

  // 血糖
  const gluMatch = text.match(/(?:血糖|Glucose|BS)\s*[:=]?\s*(\d{2,3})/i);
  if (gluMatch) {
    parsed.glucose = Number(gluMatch[1]);
    matchedSummary.push(`血糖 ${parsed.glucose}`);
  }

  // 類別與情境關鍵詞
  if (/OHCA|無脈搏|沒有呼吸心跳|到院前心肺功能停止/i.test(text)) {
    parsed.category = 'ohca';
    parsed.isOhca = true;
    matchedSummary.push('情境：OHCA');
  }
  if (/ROSC|恢復自主循環|回復脈搏/i.test(text)) {
    parsed.achievedRosc = true;
    matchedSummary.push('已 ROSC');
  }
  if (/低體溫|失溫/.test(text)) {
    parsed.isHypothermia = true;
    matchedSummary.push('低體溫');
  }

  if (/胸痛|胸悶|AMI|心肌梗塞|冠心|STEMI/i.test(text)) {
    if (!parsed.category) parsed.category = 'chest_pain';
    if (/胸痛|胸悶/.test(text)) parsed.hasChestPainOrTightness = true;
    if (/STEMI/i.test(text)) parsed.suspectedStemi = true;
    matchedSummary.push('情境：胸痛/AMI');
  }
  if (/喘|呼吸困難/.test(text)) parsed.hasDyspnea = true;
  if (/冒冷汗|盜汗/.test(text)) parsed.hasColdSweat = true;
  if (/噁心|嘔吐/.test(text)) parsed.hasNauseaOrVomiting = true;
  if (/壯陽|威而鋼|犀利士|PDE-?5/i.test(text)) {
    parsed.usedPde5In48h = true;
    matchedSummary.push('48小時內壯陽藥史');
  }
  if (/V4R|右心室梗塞/i.test(text)) {
    parsed.ekgRightVentricleStemi = true;
    matchedSummary.push('V4R 右心室梗塞');
  }

  if (/車禍|墜落|創傷|外傷|穿刺|骨折|壓砸|大出血|止血帶/.test(text)) {
    if (!parsed.category) parsed.category = 'trauma';
    if (/大出血|嚴重出血/.test(text)) parsed.hasSevereExternalBleeding = true;
    if (/高速|拋出|翻滾|車禍/.test(text)) parsed.highEnergyImpact = true;
    if (/壓砸|震災/.test(text)) parsed.hasCrushInjury = true;
    if (/髖部|股骨頸|股骨頭/.test(text)) parsed.hasHipOrFemoralNeckSuspect = true;
    if (/骨盆環|骨盆骨折/.test(text)) parsed.hasPelvicRingFractureSuspect = true;
    matchedSummary.push('情境：創傷');
  }

  if (/精神|幻覺|自傷|傷人|自殺|輕生|木炭|BSRS/i.test(text)) {
    if (!parsed.category) parsed.category = 'psychiatric';
    if (/自傷|傷人|攻擊/.test(text)) parsed.hasSelfHarmOrViolenceRisk = true;
    if (/自殺|輕生|木炭/.test(text)) {
      parsed.hasSuicideAttemptOrIdeation = true;
      parsed.suicideType = /未遂|吞藥|割腕|燒炭/.test(text) ? 'attempt' : 'ideation';
    }
    matchedSummary.push('情境：精神/自殺通報');
  }

  if (/一氧化碳|CO中毒|熱水器/.test(text)) {
    parsed.suspectedCoPoisoning = true;
    matchedSummary.push('疑似 CO 中毒');
  }
  if (/氣切/.test(text)) {
    parsed.hasTracheostomy = true;
    matchedSummary.push('氣切病患');
  }
  if (/拒醫|拒絕送醫|不願就醫/.test(text)) {
    parsed.patientRefusedTransport = true;
    matchedSummary.push('拒絕送醫');
  }
  if (/SARS|MERS|伊波拉/i.test(text)) {
    parsed.suspectedHighRiskInfectious = true;
    matchedSummary.push('高風險傳染病 (5-01)');
  }

  return { parsed, matchedSummary };
}

export async function parseCaseTextWithGemini(
  rawText: string,
  apiKey: string
): Promise<ParsedTextResult> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const prompt = `你是救護案例欄位擷取助手，只能從以下文字中擷取明確出現的事實填入 JSON，不可推論或編造任何醫療建議。
欄位如下（沒提到就填 null 或 false）：
{
  "category": "ohca" | "chest_pain" | "trauma" | "psychiatric" | "medical_other",
  "age": number | null,
  "sex": "M" | "F" | "unknown",
  "gcs": number | null,
  "sbp": number | null,
  "dbp": number | null,
  "hr": number | null,
  "rr": number | null,
  "spo2": number | null,
  "temp": number | null,
  "etco2": number | null,
  "isOhca": boolean,
  "achievedRosc": boolean,
  "hasChestPainOrTightness": boolean,
  "hasDyspnea": boolean,
  "hasColdSweat": boolean,
  "usedPde5In48h": boolean,
  "hasSevereExternalBleeding": boolean,
  "hasHipOrFemoralNeckSuspect": boolean,
  "hasPelvicRingFractureSuspect": boolean,
  "suspectedCoPoisoning": boolean,
  "hasSelfHarmOrViolenceRisk": boolean,
  "hasSuicideAttemptOrIdeation": boolean,
  "patientRefusedTransport": boolean
}
只回傳純 JSON，不要任何 markdown 標記。文字如下：
${rawText}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0 },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API 呼叫失敗 (${res.status})`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const reply = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  const cleaned = reply.replace(/```json|```/g, '').trim();
  const parsed = JSON.parse(cleaned) as Partial<CaseInput>;
  return {
    parsed,
    matchedSummary: ['已透過 Gemini AI 完成結構化欄位帶入（請核對數值）'],
  };
}
