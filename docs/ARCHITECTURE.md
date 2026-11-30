# 架構設計

## 技術選擇

網站為 buildless multipage app，九份小型 HTML 各自指定 `data-page`，共用 app.js 殼層。使用 ES Modules 動態 import 載入當前 renderer；不需框架、後端、帳號或執行階段 npm 套件。GitHub Pages 直接供應靜態檔案。Python 與 Node/Playwright 只用於開發及驗證。

```mermaid
flowchart LR
  HTML[九個 HTML 入口] --> APP[app.js 共用導航與頁面分派]
  APP --> R[當前頁面 renderer]
  R --> UI[ui.js 安全 DOM 元件]
  R --> L[DataLoader 快取與格式檢查]
  L --> M[manifest.json]
  M --> D[各類教材 JSON]
  R --> Q[QuizSession / createQuestions]
  R --> S[Storage Manager]
  S --> LS[nihongo-hub:v1 LocalStorage]
  S --> SC[scheduler.js 簡化間隔排程]
  R --> A[audio.js 日語語音漸進增強]
```

## 實際模組職責

| 模組 | 職責 |
|---|---|
| core/data-loader.js | 以 import.meta.url 決定站根目錄、載入索引、Promise cache、失敗移除快取、資料集與索引一致性檢查 |
| utils/content.js | NFKC 搜尋、程度/分類篩選、每日五字、本地日期、可重現亂數 |
| components/ui.js | createElement/textContent 元件、日文標記、按鈕、偏好、例句、單字卡片、通知 |
| components/practice.js | 文法/會話內嵌選擇題；鎖定一次提交並更新錯題 |
| core/quiz-engine.js | 純函式產題與 Fisher–Yates 洗牌；QuizSession 管理索引、答案與實際分數 |
| core/storage.js | 版本、嚴格匯入驗證、上限、持久化、損壞備份、記憶體降級、學習與錯題狀態 |
| core/scheduler.js | 可注入時間的0/1/3/7/14天固定間隔與到期判斷 |
| core/audio.js | 等待日語voices、取消舊播放、慢速、缺失/播放錯誤提示 |
| core/theme.js | system/light/dark偏好與獨立主題tokens |
| pages/*.js | 各功能頁組合，不硬編碼教材分類或內容 |

## 載入與資料流程

```mermaid
sequenceDiagram
  participant P as 頁面 Renderer
  participant L as DataLoader
  participant J as 靜態 JSON
  participant Q as QuizSession
  participant S as Storage
  P->>L: manifest() / load(type)
  L->>J: fetch 相對站根路徑
  J-->>L: 索引與資料
  L-->>P: 檢查後 items（重複請求共用Promise）
  P->>Q: createQuestions(data, filters, rng)
  Q-->>P: 唯一題目與隨機選項
  P->>Q: submit(selected)
  Q-->>P: correct / explanation
  P->>S: 完整作答後 recordQuiz(session)
  S->>S: 去除重複儲存、更新歷史與錯題排程
```

首頁只讀 manifest 與當日選定的一組單字資料，五字由日期固定抽取，不一次載入全部教材。單字頁以24筆分批顯示；其他頁讀取對應類型。會話頁為顯示引用的重點詞彙與句型，額外讀取單字/文法。學習紀錄頁需要分類分母，會讀全部資料集。快取僅限當前頁面生命週期，不使用 Service Worker，避免更新被離線快取阻擋。

`ROOT_URL = new URL('../../../', import.meta.url)` 使部署於網域根或 `/AI_HW09/` 均可。頁面連結由 pageUrl() 產生；每份 HTML 用 `../assets/` 或 `assets/`。404頁顯示真正的找不到頁面訊息，不偷偷把錯誤路由視為有效內容。

## 教材與 Schema

manifest的type/id/title/level/category/path/order唯一地指向dataset。dataset包含id/title/items，每筆item的level/category須與索引一致。Schema使用Draft202012與additionalProperties:false。Python驗證必填欄位、型別、合法程度、唯一ID/word/question、題目答案、引用、角色、路徑、孤立資料與最低教材數量。瀏覽器做較輕量形狀檢查；完整CI驗證才是發佈門檻。格式檢查不證明日語語意，編輯紀錄另見CONTENT_REVIEW。

## 測驗與學習

六模式：kana、ja-zh、zh-ja、kana-romaji、grammar、mixed。前四模式由item自動產題；文法與會話由questions欄位提供唯一解。mixed納入假名、日選中、文法與會話。先以分類與程度篩選，再抽取5/10/20題；選項去重、排除相同正解字串、洗牌，候選不足時減量。不存在至少兩選項的題目不出題。中文選日文排除相同中文詞義的其他詞，避免同義字重複正確。

submit()同一索引僅接受一次；next()只有作答後可前進。查看結果才recordQuiz，session.saved防止重複寫入；離開未完成測驗不存為完成。錯題保留題目快照，教材移除後仍可閱讀歷史。複習答對只增加正確次數與stage，不刪除歷史。

卡片評分以當輪Map按item ID去重；評分後必須自行切到下一張，避免快速連點誤評下一張。四個方向包括詞彙日中互換與假名/羅馬拼音互換，另提供不熟悉與到期篩選。測驗及複習選項依內容標記繁中、日文或羅馬拼音語言。手機側欄收合時不可聚焦，開啟後聚焦側欄，Escape回到開啟按鈕。上下文偏好不會以假資料填入紀錄。

## LocalStorage 格式

專屬key `nihongo-hub:v1`：

```json
{
  "schemaVersion": 1,
  "learned": {"kana": [], "vocabulary": [], "grammar": [], "conversation": []},
  "favorites": [],
  "familiar": {},
  "history": [],
  "mistakes": {},
  "activity": {},
  "preferences": {"theme": "system", "romaji": true, "meaning": true, "slow": false},
  "lastPage": null
}
```

familiar以教材ID索引 `{stage,nextReview,lastReview}`。mistakes以type:questionID索引，另含question、wrongCount、correctCount、lastWrong。history記錄id/date/type/correct/total（上限1000筆）；activity以使用者本地YYYY-MM-DD累加真實學習事件。熟悉度0立即、1一天、2三天、3七天、4十四天；為簡化固定間隔，不宣稱SM-2/FSRS。

匯入採UTF-8大小最多2MiB、結構/版本/型別/數值/選項/陣列上限驗證，拒絕原型污染key；失敗原子性保留舊資料，成功需使用者確認取代。損壞紀錄備份在 `nihongo-hub:v1:recovery` 後啟動空狀態。無LocalStorage權限則記憶體運作並提示。清除經兩次確認，保留偏好，只處理本站key。紀錄不會傳送到伺服器。

## 擴充邊界與安全

同類教材只新增JSON與manifest（必要教材測試/文件）；renderer與quiz不改。分類由索引產生，N5–N1皆在既有Schema/篩選支援範圍內。新增全新功能頁才需要HTML、renderer、app頁面索引、導覽與測試。UI不使用未處理innerHTML或eval；外部連結rel保護。靜態build只發佈公開資源，不包含docs提交個資、開發依賴或測試紀錄。

## 已知界線

沒有雲端同步、離線預載或完整字典；跨裝置靠JSON。語音依裝置日語voice，沒有voice時明確提示，實際音質需要人工聆聽。axe與鍵盤/尺寸檢查不能替代完整WCAG認證。日語內容為自行整理的教學內容，程度為推估。
