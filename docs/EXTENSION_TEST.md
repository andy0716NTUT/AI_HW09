# AGENTS.md 無上下文延伸實驗

日期：2026-11-30（Asia/Taipei）。本紀錄區分初稿、規範修正、最終驗證與部署；不把格式通過當作完整教材品質驗收。

## 基準與任務

Baseline commit：`79dfc8e1981b922964e5c5d08c3e1b5094cc6432`（`fix: refine mobile hero and lock verified baseline`）。開始時工作樹乾淨，remote 為授權的 `andy0716NTUT/AI_HW09`。既有基準文件記錄：208 假名、156 單字、21 文法、6 會話，15 資料集、27 固定練習題；20 unit PASS／1 extension SKIP，15 E2E PASS（33.9 秒）、139 本地參照無錯。這些是基準紀錄，本 Agent 的實際重跑結果另列於下。

以 `fork_turns=none` 建立不含先前開發對話的獨立 Agent，只傳送以下任務：

> 閱讀 Repository 根目錄的 AGENTS.md，依照專案規範新增一組日本企業面試與實習交流教材，包含 20 個單字、5 個句型及3組對話，並整合至既有測驗系統。完成所有必要驗證，不得任意修改與教材無關的核心程式。

Agent 自行讀取 AGENTS、Schema、模板、現有教材及測驗邏輯，搜尋既有單字與句型以避免重複；沒有另傳渲染器實作教學。

## 實驗過程與規範缺漏

1. 初稿建立三份 N4 JSON、三筆 manifest，20 詞、5 句型、3 組各六句會話；第一次 Schema 檢查通過，引用有效。
2. 主 Agent 審閱發現：原 AGENTS 第 22 節只記錄數量、檔名、分類與程度，未完整列出任務應有的八項主題。初稿沒有明確的具體技術專長與會談收尾，不能因格式驗證通過就宣稱內容驗收 PASS。
3. 主 Agent 在 AGENTS 第 22 節補明八項要求，並要求獨立 Agent 重新閱讀。Agent 重新閱讀該節後，補入 Python 資料整理、正式面試結束／致謝、每日學日語與指導致謝，對話最終為 8／6／8 句，共 22 句。
4. 此輪證明核心架構可由 manifest 擴充教材，同時揭露操作規範的主題驗收描述不足；不能宣稱一次完全無協助就通過所有教材語意驗收。

## 八項主題對應

| 要求 | 最終教材中的具體內容 |
|---|---|
| 自我介紹 | 面試第 1–2 句；自己紹介單字 |
| 學校與科系 | 面試第 2 句說明台灣大學生、主修資訊工程；専門單字 |
| 具體技術專長 | 面試第 3–4 句說明曾用 Python 製作整理資料的程式 |
| 實習動機 | 面試第 5–6 句用ために說明學習企業工作的目的；応募する、志望動機 |
| 語言學習 | 交流第 1–2 句說明以日語報告工作為目標、每天學日語 |
| 職場禮貌 | 御社、申します、お願いいたします、〜ていただけませんか均附超出 N5 的說明 |
| 詢問工作內容 | 第一天第 1–4 句確認負責項目、資料核對與期限 |
| 感謝與結束會談 | 面試第 7–8 句正式收尾；交流第 7–8 句結束諮詢與感謝指導 |

## 資料擴充與整合結果

| 項目 | 基準 | 最終 | 增量 |
|---|---:|---:|---:|
| 資料集 | 15 | 18 | 3 |
| 單字 | 156 | 176 | 20 |
| 句型 | 21 | 26 | 5 |
| 對話 | 6 | 9 | 3 |
| 固定選擇題 | 27 | 35 | 8 |

假名維持 208。新資料皆為 `N4`／`interview-internship`，既有 ID 未變；三組對話引用本次單字、句型及既有 `n5-grammar-018`（〜たいです）。每句型有兩例、常見錯誤及一題，對話各有一題。Schema 為原版，沒有修改渲染器、載入器、測驗引擎或核心樣式。

實際測得新分類可在三個學習頁篩選，單字搜尋支援日文／繁中／假名／羅馬拼音；20 張卡片可翻面、換卡及儲存熟悉度。以既有純測驗引擎產生的 N4 新分類題庫：ja-zh 20、zh-ja 20、kana-romaji 20、grammar 5、mixed 28；mixed 的 28 題由 20 單字、5 句型及 3 對話組成。N5 篩選不混入本次 N4 教材。新分類沒有假名資料，因此 kana 測驗不出題。

## 實際指令與驗證

| 指令 | 結果 |
|---|---|
| `python scripts/validate_content.py` | PASS；208／176／26／9，18 datasets、35 authored questions |
| `python scripts/check_links.py` | PASS；142 local references、0 errors |
| `npm test` | PASS；23 tests、0 fail、0 skip，包含啟用原有延伸測試與兩項 N4 題庫回歸 |
| `npm run test:e2e` | PASS；20／20（43.4秒），完整原有15項回歸並新增5項教材驗證 |
| `npm run build` | PASS；產生只含公開靜態內容的 dist |

E2E 使用 `/AI_HW09/` 子路徑及 Chrome。新增流程包含 N4 及分類篩選、詞語四種搜尋、句型單題防重複、3 對話顯示切換／相關教材連結／語音降級、20 張卡片、含三種題源的 20 題混合測驗與真實計分；五種寬度 360／390／768／1280／1920，以及新分類三頁明暗主題 axe 檢查。

沙箱內第一次 E2E 未成功啟動，已中止，未列 PASS。授權測試程序後首輪 19 PASS／1 FAIL（42.3秒）：新增 axe 在 160ms 主題動畫中量測到中間色；修改測試為等待動畫結束後檢查，沒有刪除對比條件或修改核心樣式，最終完整重跑20項通過。

## 本次教材提交範圍

- `data/manifest.json`
- `data/vocabulary/interview-internship.json`
- `data/grammar/interview-internship.json`
- `data/conversation/interview-internship.json`
- `tests/unit/learning.test.js`
- `tests/e2e/interview-internship.spec.js`
- `CHANGELOG.md`
- `docs/CONTENT_REVIEW.md`
- `docs/EXTENSION_TEST.md`
- `docs/DEVELOPMENT_LOG.md`
- `docs/PROJECT_PLAN.md`
- `docs/TEST_REPORT.md`

主 Agent 另行提交的 AGENTS 規範補正、README、ARCHITECTURE、EXTENSION_GUIDE、CI 不包含於教材提交。以 `git diff 79dfc8e..HEAD -- assets schemas` 檢查教材提交，應無核心或 Schema 差異；實際提交資訊由 Git 記錄。

## 限制與部署

自訂 N4 為編輯推估、非官方分級，沒有母語者審訂、逐詞外部辭典核對或 TTS 音質聆聽。外部來源實際查閱範圍見 CONTENT_REVIEW。本機通過不能代表正式環境；本 Agent 尚未推送或部署，GitHub Pages 與正式 smoke test 狀態為 BLOCKED，交主 Agent 接續驗證。

## 主Agent最終覆核

Baseline：`79dfc8e1981b922964e5c5d08c3e1b5094cc6432`。Extension commit：`5261ee4b9cf0d8564d2e3ca45e7e98d3c98c1e22`。已實際用Git比較兩者，assets/與schemas/零變更；完整檔案範圍見[evidence/extension-diff.json](evidence/extension-diff.json)。獨立Agent最終23 unit、20 E2E通過；之後的手機鍵盤/到期複習補強屬另一筆一般品質修正，不是教材整合所需改動。

2026-11-30 21:35 UTC+8：主Agent已完成GitHub Pages與正式smoke，因此前述交接時的部署BLOCKED已解除。最終23 unit與26 E2E通過，正式證據見[evidence/production-smoke.json](evidence/production-smoke.json)。這次實驗初始只傳指定Prompt；發現規範缺漏後另有驗收回饋與補充閱讀，不能宣稱完全無回饋一次成功，亦不代表所有Agent皆能一次完成。
