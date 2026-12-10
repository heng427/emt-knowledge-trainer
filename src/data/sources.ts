export interface SourceDocumentMeta {
  id: string;
  priority: 1 | 2 | 3;
  title: string;
  edition: string;
  effectiveDate: string;
  fileName: string;
  notes: string;
}

/**
 * 本系統唯一授權之三合一規範文件版本清單。
 * 未來文件改版時，請優先更新此清單並依 PROJECT_GUIDE.md 之 Runbook 同步各層。
 */
export const PROTOCOL_SOURCES: SourceDocumentMeta[] = [
  {
    id: 'tfd-protocol-manual',
    priority: 1,
    title: '臺北市政府緊急救護技術員到院前緊急救護作業程序手冊',
    edition: '第六版（115 年 1 月修訂）',
    effectiveDate: '115.04.09',
    fileName: '臺北市政府緊急救護技術員到院前緊急救護作業程序手冊(1150409).pdf',
    notes: '最高臨床準則：新增 A4 復甦後照護、O1 獨立線上醫療指導、T1–T7 外傷章節重排',
  },
  {
    id: 'tfd-skills-manual',
    priority: 2,
    title: '臺北市政府消防局緊急醫療救護單項技術操作規範',
    edition: '115 年 1 月修訂版',
    effectiveDate: '115.04.09',
    fileName: '臺北市政府消防局緊急醫療救護單項技術操作規範(1150409).pdf',
    notes: '技術執行標準：更新 NTG(#37)、IO(#43)、止血帶(#60)、骨盆帶(#61)、GCS(#69)、止痛(#71)、MCPR(#72)、針刺減壓(#78)、約束(#80)',
  },
  {
    id: 'tfd-admin-manual',
    priority: 3,
    title: '臺北市政府消防局緊急救護勤務執行程序彙編',
    edition: '1070116 版',
    effectiveDate: '107.01.16',
    fileName: '臺北市政府消防局緊急救護勤務執行程序彙編1070116.pdf',
    notes: '行政與勤務補充：保留 6-02 / 6-03 通報表單、4-01 氣切、4-04 CO 安全偵測、4-05 大傷架構、5-01 限定 SARS/MERS/伊波拉',
  },
];

export const SOURCE_SUMMARY_TEXT =
  '整合 115.4.9 作業程序手冊（第六版）、115.4.9 單項技術操作規範與 107.01.16 勤務執行程序彙編（已排除過期 ZIP 計畫）';

/**
 * 廢止或過期之舊規範關鍵字黑名單，供單元測試自動掃描資料層與題庫，防止舊規定殘留。
 */
export const DEPRECATED_TERMS: string[] = [
  'Solu-Medrol',
  'ZIP 成人無脈搏',
];
