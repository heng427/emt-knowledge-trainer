# 臺北市 EMT 救護規範覆盤與訓練系統 — 開發交接指南 (`PROJECT_GUIDE.md`)

本文件供後續在**同一個對話窗**或**新開的對話窗**接續開發時，快速對齊所有已拍板的規範邊界、資料來源與系統架構，避免資訊混亂或規則跑偏。

---

## 1. 專案資訊與常用指令

- **專案路徑**：`/Users/huangjianhua/.gemini/antigravity/scratch/emt-knowledge-trainer`
- **技術棧**：React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + `lucide-react` + `vitest`（PWA 架構，未來可用 Capacitor 打包為 iOS/Android App）
- **常用指令**：
  - 啟動開發伺服器：`npm run dev`
  - 執行單元測試：`npm test`（`vitest run`）
  - 正式編譯檢查：`npm run build`（`tsc -b && vite build`）
  - 抽取 `doc/` PDF 純文字：`npm run doc:extract`

---

## 2. 唯一授權資料來源（對應 `doc/` 與 `src/data/sources.ts`）

本專案**嚴格排除上課教科書（CH01–CH64、出血版教科書、勘誤表）**，僅從以下 **3 份核心文件**萃取規則：

1. **第一順位（最高臨床準則）**：`doc/臺北市政府緊急救護技術員到院前緊急救護作業程序手冊(1150409).pdf`
   - 《臺北市政府緊急救護技術員到院前緊急救護作業程序手冊》（第六版／115 年 1 月修訂）
2. **第二順位（技術執行標準）**：`doc/臺北市政府消防局緊急醫療救護單項技術操作規範(1150409).pdf`
   - 《臺北市政府消防局緊急醫療救護單項技術操作規範》（115 年 1 月修訂版）
3. **第三順位（行政與勤務補充）**：`doc/臺北市政府消防局緊急救護勤務執行程序彙編1070116.pdf`
   - 《臺北市政府消防局緊急救護勤務執行程序彙編》（1070116 版）

---

## 3. 已拍板之新舊規定衝突與邊界（務必遵守）

- **❌ 徹底移除過期計畫**：**`ZIP 成人無脈搏前導計畫`** 效期至 114/12/31 已結束且無增訂，**不可出現在任何資料或規則中**（測試 `debriefEngine.test.ts` 亦有自動化檢查）。
- **✅ 以 2024 手冊為準取代舊規定**：
  - 創傷評估全面採 **`XABCDE`**（優先止血帶）與頸椎「老、大、頭、昏、變、麻、機」。
  - **一氧化碳（CO）中毒**：給氧標準**絕不可看 SpO2**，懷疑中毒一律直接給純氧面罩 `15 L/min`（107 彙編 `4-04` 僅保留環境偵測 `≥200 ppm` 支援、`≥500 ppm` 撤離）。
  - **大傷啟動與檢傷**：門檻依 `2024 G2`（待急救 `>2` 人支援、`≥15` 人或 `≥3` 重大傷患啟動），並採 **START（成人）＋ JumpSTART（<8 歲）** 雙軌檢傷；`107 彙編 4-05` 保留現場指揮架構分工與 `6-07` 任務卡。
  - **TP 權限下放**：12 導程傳輸、Transamine（TXA）、到院前止痛（Penthrox / Tramadol）皆已為 **EMTP 預立醫囑 `[P]`**；Dirty Epinephrine Drip、同步整流、TCP、壓砸傷 IO 與 NaHCO3 等仍為 **線上醫療指導 `[O/*]`**。
  - **交接**：全面採 `ISAR`（`G7` + 單項技術 `77`），高階處置與止血帶（時間/部位）強制再評估交接。
- **✅ 107 彙編特定保留規則**：
  - **`5-01` 極端感控**：**僅限 SARS / MERS / 伊波拉** 觸發，其餘傳染病依新規定。
  - **`4-01` 氣切病患處置**：與 `112 單項技術 76` 合併保留。
  - **`6-02` 精神病人醫療服務單**（24 小時內傳真 `(02) 3393-6588` 或 Email 至衛生局）與 **`6-03` 自殺防治通報關懷單**（含 BSRS-5 評估與緊急致電 `(02) 2321-2730`）完整保留。
- **🔒 零幻覺與隱私原則**：
  - 離線文字解析器與選配 Gemini API Key **僅負責將自然語言轉為結構化欄位**，所有紅旗警示與醫療規範 100% 由 `src/engine/debriefEngine.ts` 確定性規則運算。
  - 所有紀錄僅存於本機 `localStorage`（支援 JSON 匯出/匯入），並提醒去識別化（不存姓名與身分證字號）。

---

## 4. 目前專案架構（第一階段已完成）

- `src/types/ems.ts`：統一型別規格（`CaseInput`, `DebriefItem`, `ProtocolDoc`, `SkillDoc`, `AdminDoc`, `DrillQuestion` 等）。
- `src/data/`：`protocols.ts`、`skills.ts`、`adminProcedures.ts`、`drills.ts`。
- `src/engine/`：`textParser.ts`（離線正則解析 + 4 個範例 + 選配 Gemini 解析）、`debriefEngine.ts`（5 段式時間軸規則引擎）、`__tests__/debriefEngine.test.ts`（8 項單元測試）。
- `src/components/`：`DebriefPanel.tsx`（含動態依類別精簡表單、預覽/正式儲存分離、MAP/小兒低血壓/BSRS-5 速算工具、手機雙分頁切換）、`DrillPanel.tsx`、`KnowledgePanel.tsx`（含星號收藏置頂與僅看收藏）、`HistorySettingsPanel.tsx`、`UpdateGuidePanel.tsx`（版本更新指南與一鍵複製提示詞）、`EmtBadges.tsx`。
- `src/utils/storage.ts` & `src/App.tsx`：全域 TP 層級切換（`凸顯 TP` / `全部` / `僅基礎`）、深淺色主題切換、標準/大字體切換、手機底部固定導覽列、弱點錯題本閉環。

**第一階段已實作的四大優先領域**：
1. **OHCA**（`M1` + ROSC + Dirty Epi + `附錄 II` 低體溫禁判死亡）
2. **胸痛 / AMI**（`M7` + 冠心量表 + Aspirin/NTG 禁忌 + `附錄 V` 12 導程定位表）
3. **Major Trauma**（`G4 XABCDE` + `G5-1` + `T1–T6` + 止血帶/骨盆帶/止痛/TXA/壓砸傷）
4. **精神疾病與自殺防治通報**（`S9` 警職法約束 + `6-02` + `6-03` + BSRS-5）

---

## 5. 後續擴充規劃（第 2 批與第 3 批）

後續擴充**不簡化條文**，比照同一套 `src/types/ems.ts` 規格從 NotebookLM 萃取並寫入 `src/data/` 與 `src/engine/debriefEngine.ts`：

### 第 2 批：其餘臨床作業程序（2024 手冊）
- **A 系列**：`A1` 成人氣管內管插管、`A2` SGA、`A3` 異物哽塞（含小兒異物夾）
- **M 系列**：`M2` 呼吸困難、`M3` 意識改變（低血糖 <60 mg/dL）、`M4` 抽搐（Midazolam 5mg/10mg 與錄音備查）、`M5` 過敏性休克（Epinephrine IM）、`M6` 疑似腦中風（辛辛那提與 `附錄 VI`）、`M8` 嚴重緩脈（TCP `O/*`）、`M9` 嚴重頻脈（同步整流 `O/*` 與 28 週孕婦 Modified Valsalva 禁忌）、`M10` 急性肺水腫與休克
- **S 系列**：`S1` 火場燒傷、`S2` 燒燙傷、`S3` 溺水、`S4` 其他毒藥物、`S5` 自然生產、`S6` 產科急症、`S7` 新生兒、`S8` 小兒急症（與 `G5-2` PAT 連動）

### 第 3 批：其餘 107 彙編行政規定與 112 單項技術
- **107 彙編**：`1-02` 濫用救護車收費（`6-06`）、`1-03` 急診滿床因應、`2-01~2-04` 道路交通與救護車車禍、`3-01` 妨害公務蒐證、`3-02` 扎傷或體液暴露（`6-04`）、`4-03` 無法進入現場、`5-02~5-04` 消毒指引 / PPE 13 步驟 / 疥瘡隔離消毒。
- **112 單項技術**：補齊剩餘技術項目（如 `32–36` 呼吸道/抽吸、`43` 急產接生、`46–47` KED/Rescue-Boa、`52–58` 傷口包紮骨折固定燒燙傷、`67` 血糖監測、`74` 鏟式擔架等）與對應練習題。

---

## 6. 資料新增／修訂標準作業流程（Runbook）

未來 `doc/` 放入新版 PDF 或修訂規則時，請依下列步驟同步更新整個系統，避免知識庫、規則引擎與題庫不同步：

1. **抽取 PDF 實文與比對差異**：
   - 執行 `npm run doc:extract`，將 `doc/*.pdf` 轉為純文字輸出至 `doc/extracted/`（已加入 `.gitignore`）。
   - 使用 `node scripts/extract-pdf.mjs --file <pdfPath> --search <關鍵字>` 或 `--from <頁> --to <頁>` 逐條核對新版與現行程式的差異（切勿憑記憶推斷）。
2. **更新版本清單與門檻常數（Single Source of Truth）**：
   - 更新 `src/data/sources.ts` 的 `PROTOCOL_SOURCES`、`SOURCE_SUMMARY_TEXT` 與 `DEPRECATED_TERMS`（被廢止的舊規範關鍵字加入黑名單）。
   - 若有數值門檻異動，統一修改 `src/data/thresholds.ts` 的 `CLINICAL_THRESHOLDS`。
   - 若新增臨床判斷欄位或分類，先更新 `src/types/ems.ts`。
3. **分層同步更新（Data → Engine → Drills → UI）**：
   - `src/data/protocols.ts` / `skills.ts` / `adminProcedures.ts`：更新條文、序號、`emtLevel` 與 `sourceRef`。
   - `src/engine/debriefEngine.ts`：引用 `CLINICAL_THRESHOLDS`、對齊章節代號與 `relatedSkillIds` / `relatedAdminIds`。
   - `src/data/drills.ts` & `src/engine/textParser.ts`：同步題幹、選項、解析、關鍵字與 `WEAKNESS_LABELS`。
   - `src/components/`：確認篩選器與版本顯示正確。
4. **補齊測試與驗證**：
   - 在 `src/engine/__tests__/debriefEngine.test.ts` 新增新規則測試，確認跨檔案參照完整性測試與 `DEPRECATED_TERMS` 黑名單測試通過。
   - 執行 `npm test && npm run build`，確認測試全過且無 TypeScript／打包錯誤。

---

## 7. 本次 115.04.09 版升級核心異動摘要

- `G8` 線上醫療指導申請獨立為 `O1`。
- 新增 `A4 復甦後照護`：ROSC SpO2 目標調整為 `90%–98%`，新增 `MAP > 65 mmHg` 與 `ETCO2 35–40 mmHg`。
- 外傷 `T` 系列重排：`T1` 成人外傷無脈搏、`T2` 外傷性腦傷、`T3` 胸部外傷、`T4` 腹部外傷（骨盆帶）、`T5` 肢體外傷（止痛）、`T6` 外傷性休克（TXA，HR ≥ 110）、`T7` 壓砸傷（`*NaHCO3` 仍為 `O/*`）。
- 單項技術序號更新：`NTG (#37)`、`IO (#43)`、`止血帶 (#60)`、`骨盆帶 (#61)`、`GCS (#69)`、`成人外傷止痛 (#71)`、`MCPR (#72)`，並新增 `#78 針刺減壓` 與 `#80 約束`。

---

## 8. 在新對話窗接續開發的建議提示詞

若之後另開新對話窗，請先開啟此專案資料夾，並直接貼上這句話：
> 「請先閱讀專案根目錄的 `PROJECT_GUIDE.md`，依照裡面規範的資料來源與架構，幫我接續進行【第 2 批臨床章節擴充 / 介面調整 / App 打包】。」
