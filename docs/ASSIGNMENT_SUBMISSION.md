# 作業繳交文字

## 1. 專案簡介

「日本語。」是為繁體中文使用者設計的免費日語自學平台，提供五十音、單字、文法、情境會話、單字卡、測驗與錯題複習。學習紀錄儲存在瀏覽器，支援深色模式及備份匯出入。教材以JSON與程式分離，新增單元可重用既有介面與測驗引擎。專案先建立AGENTS.md，明訂架構、教材格式與驗證流程，並以獨立Agent實際驗證後續擴充能力。

## 2. GitHub Repository

<https://github.com/andy0716NTUT/AI_HW09>

## 3. 網頁連結

<https://andy0716ntut.github.io/AI_HW09/>

## 4. AGENTS.md

<https://github.com/andy0716NTUT/AI_HW09/blob/main/AGENTS.md>

完整原始內容附於文末，可直接複製。

## 5. 延伸能力說明

未來AI先閱讀AGENTS.md與教材Schema，依命名規則建立JSON並更新manifest，就能重用現有介面、單字卡與測驗引擎。完成後執行格式、引用、單元及瀏覽器回歸測試。本次以無對話上下文的獨立Agent新增20個單字、5個句型與3組會話，未改核心程式；審閱後補明技術交流與致謝規範，再補齊教材並通過全部驗證，證明規範能協助後續擴充。

## 6. 作業標題

北科大 [學號] 資工四 林維信 日語自學平台

學號請自行填入；未推測或硬編碼至網站教材。

## AGENTS.md 完整原始內容

```markdown
# 日本語。— AI Agent 開發規範

## 1. Project Overview
Nihongo Learning Hub（日語自學平台）是大學 AI_HW09 作業，也是可持續擴充的繁體中文日語自學網站。品牌為「日本語。」。本文件是未來 Agent 的首要專案操作手冊；先閱讀本文件，再修改程式。不得依賴先前聊天紀錄。

## 2. Project Goals
提供可靠的五十音、單字、文法、情境會話與測驗。新增符合 Schema 的教材只能修改 `data/`、`templates/`、教材測試及相關文件，不應修改核心渲染器。部署至 GitHub Pages `/AI_HW09/`，無後端、登入或付費 API。

## 3. Target Audience
母語為繁體中文的日語初學者，以推估 N5 為起點，支援 N4–N1 延伸。程度屬編輯推估，並非官方 JLPT 單字表。

## 4. Technology Stack
HTML5、CSS Variables、Vanilla JavaScript ES Modules、JSON、LocalStorage、Web Speech API、SVG。Python 3 + jsonschema 驗證教材；Node 原生 test runner 驗證純邏輯；Playwright 為開發依賴。禁止引入前端框架、後端、分析追蹤或外部 LLM API。網站執行時無 npm 依賴。

## 5. Repository Structure
- `index.html`、`404.html`：首頁與真正的找不到頁面提示。
- `pages/{kana,vocabulary,grammar,conversation,flashcards,quiz,review,progress}.html`：可直接開啟的功能頁。
- `assets/css/`：tokens、base、layout、components、responsive。
- `assets/js/core/`：data-loader、storage、audio、theme、quiz-engine、scheduler。
- `assets/js/components/ui.js`：安全 DOM 元件；`assets/js/pages/`：各功能渲染器。
- `assets/js/app.js`：共用殼層與頁面分派；`assets/js/utils/content.js`：純資料搜尋。
- `data/manifest.json`：唯一教材索引；`data/{kana,vocabulary,grammar,conversation}/`：教材。
- `schemas/`：JSON Schema Draft 2020-12；`templates/`：完整可驗證的資料範例。
- `scripts/`：驗證、連結檢查、開發伺服器及靜態打包。
- `tests/{unit,e2e}/`、`docs/`、`.github/workflows/`。
不要為湊目錄建立空檔。例外文件名稱 `AGENTS.md`、`README.md`、`CHANGELOG.md` 及 `docs/` 既定文件採大寫。

## 6. Architecture Principles
資料流：JSON → cached DataLoader → runtime shape check → DOM renderer → quiz/storage。URL 以 `new URL(..., import.meta.url)` 或文件相對路徑解析，不可假設網域根目錄。新增資料集由 manifest 自動發現；分類從 manifest 產生。純 quiz/scheduler/search 模組不讀取 DOM。載入失敗顯示可重試提示，不能靜默顯示假資料。首頁只讀 manifest 及第一份單字資料；進入對應頁才讀取整類教材。失敗的 fetch 不應永久快取。

## 7. Design System
採現代日式簡約：紙白底 `#F7F5F0`、深綠 `#283D35`、朱紅 `#B94E48`。深色另設對比色。所有顏色、字級、間距、圓角、陰影、動畫時間取自 tokens.css。系統繁中與日文字體；日文標記 `lang="ja"`。內文字級至少 16px，標籤至少 14px。側欄共用導覽；手機可收合。避免 emoji 圖示、厚陰影、裝飾性漸層、假按鈕。每個空狀態都提供實際下一步。

## 8. Coding Standards
UTF-8、2 空格縮排、ES Modules、const 優先、顯式錯誤處理。函式職責單一，純邏輯可注入 clock/rng。用 textContent、createElement、replaceChildren 建立動態內容；不得將教材或匯入資料以 innerHTML 插入。事件必須能防重複提交；頁面離開停止語音。註解說明原因而非重述程式。

## 9. Naming Conventions
檔名、資料夾及 CSS class 用 kebab-case；JS 變數與函式 camelCase，Class PascalCase，常數 UPPER_SNAKE_CASE。教材 ID 全站唯一且穩定，建議 `n5-food-001`、`n5-grammar-001`、`n5-conversation-meeting`。不得重新編號既有 ID。dataset ID 與 item ID 各自全站唯一。

## 10. Content Schema
索引格式 `{schemaVersion:1,datasets:[{id,type,title,level,category,path,order}]}`；type 只接受 kana/vocabulary/grammar/conversation；path 是 `data/<type>/<kebab-case>.json`。level 接受 N5/N4/N3/N2/N1。category 為非空 kebab-case slug，顯示名稱使用 dataset title。
資料集格式 `{id,title,items:[...]}`，id/title 須與索引一致；每筆 item 的 level/category 應與索引一致。
- 單字必填 id、word、kana、romaji、meaning、partOfSpeech、level、category、example（ja/kana/romaji/zh）、tags。詞性 noun/verb/i-adjective/na-adjective/adverb/expression/pronoun/number/question。
- 文法必填 id、title、level、category、meaning、structure、explanation、examples（至少兩句）、commonMistakes（至少一項）、questions（至少一題）。
- 會話必填 id、title、titleJa、level、category、situation、roles（id/name）、goals、lines（至少六句，speaker/ja/kana/romaji/zh）、vocabularyIds、grammarIds、notes、questions。
- 假名必填 id、symbol、romaji、script（hiragana/katakana）、group（basic/dakuten/yoon）、row、column、level、category。
問題格式 `{id,prompt,options:[不同字串至少2項],answer:選項中的字串,explanation}`。附加 notes/usage/register 可依 Schema 使用，不要任意加未定義欄位。完整欄位與長度限制以 schemas/*.schema.json 為準。

## 11. Japanese Language Guidelines
繁中解說、自然現代日語；Modified Hepburn：し shi、ち chi、つ tsu、ふ fu、じ ji、ぢ ji、づ zu；長音統一 macron（ō、ū），ei 保留 ei。助詞 は/へ/を 讀 wa/e/o。教材假名保留日文原字，romaji 才表示助詞讀音。詞彙保留辭書形，例句用完整自然敬體；明確區分敬體、常體、敬語。外來語長音正確。不要把日文漢字換成簡體中文。

## 12. Content Accuracy Guidelines
例句自己撰寫；逐筆核對詞義、讀音、助詞、例句翻譯與程度。文法至少兩例、一個常見錯誤、一題唯一答案。對話有上下文與明確角色，適合台灣學生。較高程度敬語在 notes 明確說明。實際查閱來源記錄 `docs/CONTENT_REVIEW.md`，未查閱不可列為已核對；格式驗證不代表語意正確。不得宣稱母語者審核或官方 JLPT 分級。禁止硬編碼真實個資。

## 13. Content Extension Workflow
1. 閱讀 AGENTS.md、相關 Schema 與一份現有資料。
2. 確認教材 type、level、category。
3. 搜尋既有 word/title 與 ID，避免重複。
4. 建立 JSON，沿用模板與欄位。
5. 確認 item/dataset/question ID 唯一。
6. 更新 manifest（path/title/id/level/category/order 一致）。
7. 執行 `python scripts/validate_content.py`。
8. 本地伺服器開啟對應頁，確認新分類及教材。
9. 確認 flashcards 及適用 quiz 能使用新教材。會話 questions 自動加入 mixed quiz。
10. 執行 `npm test`、`python scripts/check_links.py`、`npm run test:e2e`。
11. 更新 CHANGELOG、DEVELOPMENT_LOG 與 EXTENSION_TEST（若為延伸實驗）。
12. 檢查 diff，只提交任務相關檔案，建立有意義的 commit。
新增教材不許修改 renderer/quiz-engine/schema 來規避驗證；若真的需要 schema 遷移先記錄理由與測試。

## 14. Page Extension Workflow
複用現有 HTML 殼層；在 app.js 頁面索引註冊新 renderer 並更新導航。重用 ui.js 與 CSS tokens。更新 link checker/E2E；檢查明暗主題、鍵盤、360/390/768/1280/1920 寬度、200% 文字縮放、直接網址及子路徑。新增頁面才可修改核心導覽；教材擴充不需要。

## 15. Quiz Generation Rules
支援 kana、ja-zh、zh-ja、kana-romaji、grammar、mixed。選項以 Set 去重，排除與正解相同文字；同一題只收一次答案；正解 shuffle，注入 rng 以重現測試。不重複 question key。N5/N4/category 篩選在抽題前套用。題目不足自動減少，少於兩個有效選項不出題。未完成不寫完成紀錄；完成只寫一次。結果以實際答案計算；錯題包含原題快照以供重現，ID 消失時仍可閱讀。自然語言題只用明確選擇題，不用自由文字精確匹配。

## 16. Accessibility Requirements
語意 HTML、跳至主內容、h1、日文 lang、所有 control 有 label、aria-current、可見 focus。結果區 aria-live，對錯用文字與符號共同呈現。按鈕至少 44px 觸控高度；導覽 aria-expanded。flashcard 用 Enter/Space 翻面、左右鍵換卡。支援 prefers-reduced-motion，不自動播聲音。不可聲稱 WCAG 認證，除非真正完整稽核。

## 17. Security and Privacy Rules
只使用 `nihongo-hub:v1` LocalStorage；包含 schemaVersion。JSON 匯入最多 2 MiB，限制資料結構、欄位、陣列與數字，拒絕未知版本及危險 key；匯入不得執行程式。損壞時保留原始備份並回到空狀態，無儲存權限時可使用記憶體且提示。清除須二次確認，只刪本站 key。禁止 eval/new Function、未處理 innerHTML、Token/.env/私鑰提交、追蹤、隱藏外傳。外部新視窗用 noopener noreferrer。

## 18. Testing Requirements
本地指令：`npm ci`（僅開發測試）、`python -m pip install -r requirements-dev.txt`、`python scripts/validate_content.py`、`python scripts/check_links.py`、`npm test`、`npm run test:e2e`。第一次需 `npx playwright install chromium`；已有 Chrome 可用 CHROME_PATH。E2E 由 config 啟動 127.0.0.1 server，並測 `/AI_HW09/` 子路徑。涵蓋搜尋篩選、洗牌計分、防重複、storage 版本與匯入、錯題與可重現排程、loader 快取/失敗、完整學習流程、明暗/手機/失敗狀態。TTS 只測錯誤處理，音質需人工聆聽。未執行不能報 PASS，不能刪除合理驗收條件讓測試過關。必要檢查失敗不得部署。

## 19. Git Workflow
先 `git status`、確認 remote；不得覆蓋既有使用者變更。新功能分支預設 `codex/<task>`；新空 repo 可在 main 初始化。里程碑 commit：規範 → 架構教材 → 互動 → QA baseline → 資料延伸 → 文件與部署。禁止 force push、重寫使用者歷史、提交 node_modules、test-results、憑證。GitHub 只操作明確授權的 andy0716NTUT/AI_HW09。

## 20. Definition of Done
對應 Schema/單元/E2E/link checks 通過；新教材在學習頁、卡片、適用測驗可見；原有功能通過 regression；文件數量與限制真實；有 commit。整體完成還需 GitHub 推送、Pages 成功與正式 smoke test；尚未上線必須標記 BLOCKED，不能用本機成功冒充。

## 21. Prohibited Practices
禁止 TODO/假按鈕/固定假進度、複製頁面渲染器來新增單元、偽造 commit/測試/部署、未授權付費或登入服務、修改其他 repository/系統設定、提高管理員權限或降低防護。不可為數量塞重複同義字或無意義例句。

## 22. Example Tasks
### 新增 N5 飲食單字
只修改 `data/vocabulary/n5-food-extra.json`、manifest、必要資料測試與文件；category=food-extra，至少核對 word/kana/romaji/meaning/example，避免既有詞重複。執行第 18 節全部檢查，搜尋新詞、切換分類、卡片載入、ja-zh 出題後才完成。
### 新增 N4 基礎文法
只修改 `data/grammar/n4-basics.json`、manifest、必要資料測試與文件；level=N4，兩例、一注意事項、一唯一答案題。全部檢查通過；N4 篩選可見且 grammar quiz 能出題才完成，不可修改 renderer。
### 新增情境會話
只修改 `data/conversation/n5-travel-extra.json`、manifest、必要資料測試與文件；至少六句、有效角色、引用既有單字/文法 ID、明確情境、練習題。全部檢查通過；閱讀/顯示切換/播放降級/mixed quiz 可用才完成。
### 無上下文延伸實驗
閱讀本規範後，新增「日本企業面試與實習交流」20 個全新單字、5 個句型、3 組各至少六句會話。必須涵蓋自我介紹、學校與科系、具體技術專長、實習動機、語言學習、職場禮貌、詢問工作內容、感謝與結束會談；不能只有資料確認而遺漏技術交流或會談收尾。放在 `data/<type>/interview-internship.json`，新增三筆 manifest，category=interview-internship；依實際難度標 N4 並解釋超出 N5 的敬語。單字與文法各 dataset 的 level 一致。引用須有效。不要修改核心程式。記錄真實指令、結果與檔案範圍。

## 23. Documentation Maintenance
每一階段更新 PROJECT_PLAN 的 PENDING/IN_PROGRESS/PASS/FAIL/BLOCKED/SKIPPED 與實際結果、問題、下一步；DEVELOPMENT_LOG 記錄日期及指令；TEST_REPORT 記錄版本、數量、執行環境與限制。變更結構/Schema/流程須同步本文件、ARCHITECTURE、EXTENSION_GUIDE。延伸實驗先保存 baseline commit，再記錄 extension diff。ASSIGNMENT_SUBMISSION 附完整本文件；學號保留 `[學號]`。個人提交資訊不可放入教材或首頁。
```
