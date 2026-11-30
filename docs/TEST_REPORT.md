# 測試報告

日期：2026-11-30（Asia/Taipei）。版本：package.json `0.3.0`；教材延伸的基準 commit 為 `79dfc8e1981b922964e5c5d08c3e1b5094cc6432`。本報告記錄最終延伸工作樹的實際執行，未將未執行的正式環境檢查列為通過。

## 環境與教材

- Windows NT 10.0.26200、Python 3.14.0／jsonschema 4.26.0、Node v24.11.0／npm 11.6.1。
- Playwright 1.58.2、axe-core/playwright 4.11.1；已安裝 Chrome `157.0.8103.79`，單一 worker。
- 本地測試由 config 啟動 `127.0.0.1:4173`，baseURL 為 `http://127.0.0.1:4173/AI_HW09/`。使用現有開發依賴，網站執行時沒有 npm 依賴。
- 共 18 資料集、208 假名、176 單字、26 句型、9 對話、35 題固定練習；新增 20／5／3，對話 8／6／8 句，全部 N4／interview-internship。

## 最終執行結果

| 檢查 | 狀態 | 實際結果 |
|---|---|---|
| `python scripts/validate_content.py` | PASS | Schema、ID 唯一、索引一致、引用、假名覆蓋與模板均通過；18 datasets／35 questions |
| `python scripts/check_links.py` | PASS | 142 本地參照，0 錯誤 |
| `npm test` | PASS | 23／23，0 fail、0 skip；含 manifest 發現、五種新分類適用題庫、N4／N5隔離、8題固定題進入mixed |
| `npm run test:e2e` | PASS | 20／20（43.4秒）；原有15項及新增5項均通過 |
| `npm run build` | PASS | dist 靜態打包成功 |
| 正式 GitHub Pages smoke test | BLOCKED | 本教材 Agent 未推送或部署；交主 Agent 接續，不能以本機成功替代 |

新增題庫的純邏輯測試實測：ja-zh／zh-ja／kana-romaji 各 20 題、grammar 5 題、mixed 28 題；全部使用新分類的 N4 資料且沒有重複 key／選項。mixed 完整納入 5 題句型與 3 題對話。

新增五項 E2E 驗證搜尋與篩選、句型作答、三組對話的顯示切換／語音降級／相關連結、20 張卡片與鍵盤操作、20 題混合測驗及一次性儲存、五種寬度與新分類明暗主題 axe。原有十五項 regression 全部保留，涵蓋 storage 匯入安全、錯題排程、缺失教材重試、學習記錄、首頁、九頁明暗與手機導覽。

## 測試過程與限制

沙箱內首次 E2E 未成功啟動測試伺服器，已中止，沒有測試結果可列 PASS。允許本機 Chrome 子程序後的首輪為 19 PASS／1 FAIL（42.3 秒）；新增 axe 掃描在主題 CSS transition 途中量測到按鈕的中間色，造成 4.14:1 暫態對比警報。測試改為等待動畫完成再掃描，保留所有驗收條件，核心 CSS 未變，完整重跑20項通過。

Schema／引用驗證不代表語意保證。教材語意由 Agent 逐筆自行編輯核對，外部來源與範圍見 CONTENT_REVIEW；沒有日語母語者審訂或官方 JLPT 分級。未執行 Lighthouse、人工 TTS 音質聆聽或完整人工無障礙稽核；axe 零違規不能宣稱 WCAG 認證。
