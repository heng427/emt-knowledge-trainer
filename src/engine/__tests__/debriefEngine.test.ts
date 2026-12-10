import { describe, expect, it } from 'vitest';
import { ADMIN_PROCEDURES } from '../../data/adminProcedures';
import { DRILLS, WEAKNESS_LABELS } from '../../data/drills';
import { PROTOCOLS } from '../../data/protocols';
import { SKILLS } from '../../data/skills';
import { DEPRECATED_TERMS } from '../../data/sources';
import { runDebrief } from '../debriefEngine';
import { createDefaultCaseInput, parseCaseTextOffline } from '../textParser';

describe('EMT 覆盤規則引擎與知識庫驗證', () => {
  it('資料層不可包含已過期或廢止之舊規範關鍵字 (DEPRECATED_TERMS)', () => {
    const allText = JSON.stringify({ PROTOCOLS, SKILLS, ADMIN_PROCEDURES, DRILLS });
    for (const term of DEPRECATED_TERMS) {
      expect(allText).not.toContain(term);
    }
  });

  it('男 45 歲胸悶漏做 12 導程應觸發臺北市冠心量表陽性與紅旗警示', () => {
    const input = {
      ...createDefaultCaseInput(),
      category: 'chest_pain' as const,
      age: 45,
      sex: 'M' as const,
      hasChestPainOrTightness: true,
      performedActions: ['did_isar', 'did_reassess'],
    };
    const res = runDebrief(input);
    expect(res.crownScalePositive).toBe(true);
    expect(res.redFlags.some((r) => r.id === 's3-ami-12lead')).toBe(true);
  });

  it('NTG 合併 48 小時壯陽藥或 SBP < 90 mmHg 應觸發絕對禁忌紅旗', () => {
    const input = {
      ...createDefaultCaseInput(),
      category: 'chest_pain' as const,
      age: 60,
      sex: 'M' as const,
      sbp: 86,
      hasChestPainOrTightness: true,
      usedPde5In48h: true,
      performedActions: ['did_12lead', 'did_ntg', 'did_isar', 'did_reassess'],
    };
    const res = runDebrief(input);
    const ntgFlag = res.redFlags.find((r) => r.id === 's3-ami-ntg-contra');
    expect(ntgFlag).toBeDefined();
    expect(ntgFlag?.description).toBeTruthy();
  });

  it('OHCA ROSC 後 SpO2 100% 與漏做 12 導程應觸發紅旗，且 Dirty Epi 標註 EMTP_O', () => {
    const input = {
      ...createDefaultCaseInput(),
      category: 'ohca' as const,
      isOhca: true,
      achievedRosc: true,
      spo2: 100,
      sbp: 82,
      performedActions: ['did_cpr', 'did_isar', 'did_reassess'],
    };
    const res = runDebrief(input);
    expect(res.redFlags.some((r) => r.id === 's3-rosc-spo2')).toBe(true);
    expect(res.redFlags.some((r) => r.id === 's3-rosc-12lead')).toBe(true);
    const dirtyEpi = res.itemsByStage[3].find((i) => i.id === 's3-rosc-dirty-epi');
    expect(dirtyEpi?.emtLevel).toBe('EMTP_O');
  });

  it('低體溫 OHCA 若判定現場死亡應觸發附錄 II 紅旗', () => {
    const input = {
      ...createDefaultCaseInput(),
      category: 'ohca' as const,
      isOhca: true,
      isHypothermia: true,
      temp: 31.5,
      performedActions: ['did_declared_dead', 'did_isar', 'did_reassess'],
    };
    const res = runDebrief(input);
    expect(res.redFlags.some((r) => r.id === 's2-hypo-dead')).toBe(true);
  });

  it('創傷髖部骨折誤用骨盆帶、不穩定誤給止痛、符合 TXA 三條件漏給與止血帶漏記時間皆觸發紅旗', () => {
    const input = {
      ...createDefaultCaseInput(),
      category: 'trauma' as const,
      sbp: 84,
      hr: 126,
      rr: 28,
      hasHipOrFemoralNeckSuspect: true,
      nonCompressibleShockSuspect: true,
      injuryWithin3Hours: true,
      performedActions: ['did_tourniquet', 'did_pelvic_binder', 'did_pain_med', 'did_isar', 'did_reassess'],
    };
    const res = runDebrief(input);
    expect(res.redFlags.some((r) => r.id === 's3-t3-hip-contra')).toBe(true);
    expect(res.redFlags.some((r) => r.id === 's3-t4-pain-contra')).toBe(true);
    expect(res.redFlags.some((r) => r.id === 's3-t5-txa-missing')).toBe(true);
    expect(res.redFlags.some((r) => r.id === 's4-tq-time')).toBe(true);
  });

  it('精神案件未經警察管束上約束帶、漏填 6-02、自殺意念 BSRS-5 >= 15 皆觸發對應紅旗', () => {
    const input = {
      ...createDefaultCaseInput(),
      category: 'psychiatric' as const,
      hasSelfHarmOrViolenceRisk: true,
      policeRestraintOrdered: false,
      hasSuicideAttemptOrIdeation: true,
      suicideType: 'ideation' as const,
      bsrs5Score: 16,
      performedActions: ['did_restraint', 'did_isar', 'did_reassess'],
    };
    const res = runDebrief(input);
    expect(res.redFlags.some((r) => r.id === 's3-s9-restraint')).toBe(true);
    expect(res.redFlags.some((r) => r.id === 's5-602')).toBe(true);
    expect(res.redFlags.some((r) => r.id === 's5-603')).toBe(true);
    expect(res.redFlags.some((r) => r.id === 's5-bsrs5-missing')).toBe(true);
    expect(res.redFlags.some((r) => r.id === 's5-bsrs5-high')).toBe(true);
  });

  it('離線文字解析器可正確擷取年齡、性別、血壓、心率、血氧、GCS 與關鍵字', () => {
    const { parsed } = parseCaseTextOffline(
      '58歲男性，OHCA急救後ROSC，GCS 3，BP 82/50，HR 108，SpO2 100%，EtCO2 28'
    );
    expect(parsed.age).toBe(58);
    expect(parsed.sex).toBe('M');
    expect(parsed.isOhca).toBe(true);
    expect(parsed.achievedRosc).toBe(true);
    expect(parsed.gcs).toBe(3);
    expect(parsed.sbp).toBe(82);
    expect(parsed.dbp).toBe(50);
    expect(parsed.hr).toBe(108);
    expect(parsed.spo2).toBe(100);
    expect(parsed.etco2).toBe(28);
  });

  it('1150409 A4 復甦後照護：SpO2 91% 符合 90–98% 目標不觸發紅旗，且 MAP < 65 應提醒升壓滴注', () => {
    const input = {
      ...createDefaultCaseInput(),
      category: 'ohca' as const,
      isOhca: true,
      achievedRosc: true,
      spo2: 91,
      sbp: 92,
      dbp: 50, // MAP ≈ (92 + 100) / 3 = 64 < 65
      performedActions: ['did_cpr', 'did_rosc_12lead', 'did_isar', 'did_reassess'],
    };
    const res = runDebrief(input);
    expect(res.redFlags.some((r) => r.id === 's3-rosc-spo2')).toBe(false);
    expect(res.itemsByStage[3].some((i) => i.id === 's3-rosc-dirty-epi')).toBe(true);
  });

  it('跨檔案參照完整性：所有知識庫 ID 唯一、題庫標籤存在且引擎輸出無斷鏈', () => {
    const assertUniqueIds = (items: { id: string }[], label: string) => {
      const ids = items.map((x) => x.id);
      expect(new Set(ids).size, `${label} 存在重複 ID`).toBe(ids.length);
    };
    assertUniqueIds(PROTOCOLS, 'PROTOCOLS');
    assertUniqueIds(SKILLS, 'SKILLS');
    assertUniqueIds(ADMIN_PROCEDURES, 'ADMIN_PROCEDURES');
    assertUniqueIds(DRILLS, 'DRILLS');

    const skillIds = new Set(SKILLS.map((s) => s.id));
    const adminIds = new Set(ADMIN_PROCEDURES.map((a) => a.id));
    const validTags = new Set(Object.keys(WEAKNESS_LABELS));

    for (const q of DRILLS) {
      expect(validTags.has(q.weaknessTag), `DRILL ${q.id} 的 weaknessTag 無效: ${q.weaknessTag}`).toBe(true);
    }

    const sampleCases = [
      {
        ...createDefaultCaseInput(),
        category: 'ohca' as const,
        isOhca: true,
        achievedRosc: true,
        isHypothermia: true,
        temp: 31,
        spo2: 100,
        sbp: 80,
        etco2: 8,
        pregnantWeeks: 24,
        performedActions: ['did_declared_dead', 'did_dirty_epi'],
      },
      {
        ...createDefaultCaseInput(),
        category: 'chest_pain' as const,
        age: 60,
        sex: 'M' as const,
        sbp: 85,
        hr: 45,
        hasChestPainOrTightness: true,
        suspectedStemi: true,
        ekgRightVentricleStemi: true,
        usedPde5In48h: true,
        aspirinContraindication: true,
        performedActions: ['did_ntg', 'did_aspirin'],
      },
      {
        ...createDefaultCaseInput(),
        category: 'trauma' as const,
        sbp: 80,
        hr: 125,
        rr: 32,
        gcs: 11,
        estimatedTransportMinutes: 35,
        hasSevereExternalBleeding: true,
        hasTensionPneumoSigns: true,
        hasHipOrFemoralNeckSuspect: true,
        nonCompressibleShockSuspect: true,
        injuryWithin3Hours: true,
        hasCrushInjury: true,
        fallHeightMeters: 6,
        performedActions: ['did_tourniquet', 'did_pelvic_binder', 'did_pain_med'],
      },
      {
        ...createDefaultCaseInput(),
        category: 'psychiatric' as const,
        hasSelfHarmOrViolenceRisk: true,
        policeRestraintOrdered: false,
        hasSuicideAttemptOrIdeation: true,
        suicideType: 'ideation' as const,
        bsrs5Score: 16,
        bsrs5SuicideItemScore: 3,
        isEmergencySuicideCase: true,
        patientRefusedTransport: true,
        hasTracheostomy: true,
        trachVentilatorPortable: false,
        suspectedCoPoisoning: true,
        coPpm: 550,
        suspectedHighRiskInfectious: true,
        totalMassCasualtyCount: 16,
        performedActions: ['did_restraint'],
      },
    ];

    for (const c of sampleCases) {
      const res = runDebrief(c);
      const allItems = Object.values(res.itemsByStage).flat();
      for (const item of allItems) {
        expect(validTags.has(item.weaknessTag), `DebriefItem ${item.id} 的 weaknessTag 無效: ${item.weaknessTag}`).toBe(true);
        for (const sid of item.relatedSkillIds) {
          expect(skillIds.has(sid), `DebriefItem ${item.id} 參照不存在的 skillId: ${sid}`).toBe(true);
        }
        for (const aid of item.relatedAdminIds) {
          expect(adminIds.has(aid), `DebriefItem ${item.id} 參照不存在的 adminId: ${aid}`).toBe(true);
        }
      }
    }
  });
});
