# 開發紀錄

## 2026-11-30 — Phase 0–1
- 在既有空 Git repository 開發；無使用者檔案遭覆蓋。
- 讀取使用者完整任務，先建立 AGENTS.md，再進入主要開發。
- Git 2.51.2.windows.1、Python 3.14.0、Node v24.11.0、npm 11.6.1；Python jsonschema 已存在。Chrome 與 Edge 已存在；Playwright 尚待安裝。
- GitHub connector 驗證登入 andy0716NTUT；目標 repository 目前不可存取（404）。無 GitHub CLI。
- 設定僅限本 repository；無修改全域系統或其他專案。

## 2026-11-30 — Phase 2–6
- 建立 5 份 Draft202012 Schema、15 資料集、模板、資料驗證與引用檢查。實際156單字、21文法、6會話、208假名。
- 9 個功能頁共用殼層、語意DOM與設計tokens；完成明暗、搜尋、篩選、收藏、學習、卡片、六種測驗、錯題排程與JSON備份。
- `python scripts/validate_content.py` PASS；`python scripts/check_links.py` 139參照、0錯誤；`npm run build` PASS。
- 首輪 E2E：15/15 PASS，含五種viewport及9頁×明暗axe。單元引入延伸測試條件後基準20 PASS、1 SKIP（延伸尚未加入）。
- 首次沙箱內npm下載與Chrome子程序受到網路/執行限制；在授權的測試環境下載7個開發依賴並使用已安裝Chrome，無網站執行階段依賴。
- 重跑時本機伺服器隔離環境切換造成一次空頁；另測試隨機抽到「五」的日中同形詞，修正為固定問候分類驗證翻面，不刪除翻面驗收。重新執行完整測試。
- 穩定基準回歸結果：15 E2E PASS（33.9秒）、20 unit PASS／1 extension SKIP。視覺檢查桌面1440與手機390、五十音手機表格及活動測驗；未見裁切或操作重疊。
- GitHub connector缺少建立repo/Pages設定功能；透過已登入Chrome建立公開 `andy0716NTUT/AI_HW09`，再由connector確認admin/push權限。未建立Token或新帳號。

## 2026-11-30 — Phase 7：獨立 Agent 教材延伸
- 從 baseline `79dfc8e1981b922964e5c5d08c3e1b5094cc6432` 開始，先讀取根目錄 AGENTS、三類 Schema、現有教材、模板與既有測驗／載入邏輯；初始 `git status --short` 為空，remote 為 `https://github.com/andy0716NTUT/AI_HW09.git`。
- 搜尋既有 word／title／ID 後，建立三份 `data/<type>/interview-internship.json` 與三筆 manifest。新增 20 詞、5 句型、3 對話，所有 item 為 N4／interview-internship，保持既有 ID 不變。
- 初稿每段六句，Schema 已通過，但主 Agent 審閱發現原 AGENTS 第 22 節未明列的八項涵蓋範圍中，具體技術專長、感謝及結束會談不足。主 Agent 補正規範後重新閱讀，補入 Python 資料整理、面試與交流收尾及日語學習方式；最終對話為 8／6／8 句。完整過程見 EXTENSION_TEST。
- 查閱國際交流基金、文化廳、文部科學省公開教材及國立國語研究所相關段落；實際範圍與失敗來源記入 CONTENT_REVIEW。沒有母語者審訂或逐詞外部辭典核對。
- `python scripts/validate_content.py`：PASS，208 假名、176 詞、26 句型、9 對話、18 資料集、35 固定題。
- `python scripts/check_links.py`：PASS，142 本地參照、0 錯誤；`npm test`：23 PASS、0 FAIL、0 SKIP。
- 沙箱內 `npm run test:e2e` 未成功啟動測試伺服器，已中止該次等待；經測試程序授權後使用已安裝 Chrome 執行，沒有更改系統設定。首輪 19 PASS／1 FAIL（42.3秒），新增 axe 測試在主題轉換中途量測到暫態色彩。只修改教材測試，等待 CSS transition 完成後再掃描；保留對比驗收條件，核心 CSS 不變。
- 最終重新完整執行 `npm run test:e2e`：20／20 PASS（43.4秒）。包含原有15項回歸與新增5項教材驗證；`npm run build`：PASS，產出靜態 `dist/`。使用現有已安裝開發依賴，未重複安裝網站執行時套件。
- 本次範圍限教材、教材測試及相關文件；主 Agent 同時處理的 AGENTS、README、架構／延伸指南與 CI 文件不納入本次教材提交。遠端推送與正式 Pages smoke test 交回主 Agent 執行，不能以本機測試代替。

## 2026-11-30 21:35 UTC+8 — 正式驗收與交付
- 獨立教材commit後，另行完成手機鍵盤焦點與到期卡片入口修正；並非為新增教材修改renderer。
- 最終23 unit、26 E2E、143 links、Schema、build通過。語音控制僅測介面與錯誤處理，未聆聽。
- 修復CI pip cache路徑，使用Ubuntu24.04；品質與Pages部署成功，正式URL九頁與5/5測驗smoke通過。
- 核心發佈commit `2551e29f67c95d8f01a275697edac5afcc587282`，正式驗證workflow https://github.com/andy0716NTUT/AI_HW09/actions/runs/46429084575。文件隨後獨立提交，版本v1.0.0。
- 已準備完整作業稿及AGENTS原文，個人學號待使用者填寫；無未解決的部署權限阻礙。
