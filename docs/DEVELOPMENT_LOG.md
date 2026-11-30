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
