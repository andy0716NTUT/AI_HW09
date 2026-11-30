# 實際測試報告

更新時間：2026-11-30 21:35 UTC+8（Asia/Taipei）。核心發佈commit：`2551e29f67c95d8f01a275697edac5afcc587282`。本機驗證證據：[local-tests.json](evidence/local-tests.json)；正式驗證證據：[production-smoke.json](evidence/production-smoke.json)。

## 環境與工具

Windows NT 10.0.26200（Windows 11）、Git 2.51.2.windows.1、Python 3.14.0、Node 24.11.0、npm 11.6.1、jsonschema 4.26.0、Playwright 1.58.2、@axe-core/playwright 4.11.1（axe-core 4.11.4）、已安裝Chrome 157.0.8103.79。網站無執行階段npm依賴。CI固定Ubuntu 24.04、Node 24、Python 3.12與Playwright Chromium。

## 最終實際執行

| 檢查／指令 | PASS | FAIL | SKIPPED | 說明 |
|---|---:|---:|---:|---|
| `python scripts/validate_content.py` | 1 | 0 | 0 | 18資料集；208假名、176單字、26文法、9會話、35固定練習題；5份Schema及3模板 |
| `python scripts/check_links.py` | 143 | 0 | 0 | HTML/CSS/ES Modules與manifest本地參照 |
| `node --test --test-reporter=tap tests/unit/*.test.js` | 23 | 0 | 0 | loader、搜尋篩選、產題、洗牌、計分、防重複、storage、匯入、錯題、排程、延伸 |
| `npm run test:e2e` | 26 | 0 | 0 | 真實Chrome；48.7秒；含基本15項、延伸5項與品質補強6項 |
| `npm run build` | 1 | 0 | 0 | 靜態dist只含公開網站資源 |
| 正式環境smoke | 1 | 0 | 0 | 九頁、JSON/CSS/JS、5/5測驗與重整持久化、390手機導覽、公開repo與AGENTS |
| Lighthouse | 0 | 0 | 1 | 未執行，不提供分數 |
| 真實語音音質人工聆聽 | 0 | 0 | 1 | 未執行，不宣稱音質或母語者錄音 |

BLOCKED：0。正式部署工作流程：[46429084575](https://github.com/andy0716NTUT/AI_HW09/actions/runs/46429084575)；此為正式驗證所用版本，後續文件提交可有較新的workflow。

## E2E實際涵蓋

- 九個功能頁、active導航、首次零紀錄與每日五字、直接子路徑載入；pageerror與主要資源失敗檢查。
- 五十音46/25/33切換、學習標記持久化；單字日/中/假名/romaji搜尋、分類/程度、收藏、顯示偏好。
- 基礎與延伸文法/會話、例句、唯一答案練習、引用跳轉、三組延伸對話8/6/8句。
- 卡片四方向、Enter/Space翻面、左右換卡、隨機模式、一次評分、完成摘要、不熟悉與到期卡片入口。
- 5題真實4/5計分、20題延伸混合20/20、不能重複提交、未完成不存、錯題複習保留歷史與排程。
- 明暗偏好保存、手機導航、收合時跳過畫面外焦點、開啟後聚焦側欄、Escape回到按鈕。
- JSON下載/匯入取代、無效檔案原子拒絕、損壞備份、兩次清除確認與取消；XSS字串只作文字顯示。
- 語音API缺少、只有英語voice、延遲日語voice、正常/慢速、取消舊播放；使用模擬voice檢查控制流程，未聆聽音質。
- 503教材失敗與重試恢復。360×800、390×844、768×1024、1280×800、1920×1080；延伸長教材另驗五種寬度。九頁在390寬、200%字級無水平溢位。
- axe WCAG A/AA標籤：九頁×明暗18狀態、延伸三頁×明暗6狀態沒有報告違規。不是完整WCAG 2.2 AA認證，未進行螢幕閱讀器人工稽核。

## 發現並修正

1. 本機沙箱伺服器不可由外部Chrome存取：改用授權的同一測試環境啟動本機server，不修改系統安全設定。
2. 隨機單字卡抽到「五」的日中同形詞：測試使用固定問候分類驗證翻面，不刪除功能驗收。
3. 主題切換160ms中取樣會出現暫態axe對比警報：延伸測試等待動畫完成再稽核。
4. 手機收合側欄仍可Tab進入：補visibility與開關時焦點管理，加入回歸測試。
5. 已熟悉卡片到期後缺少直接複習入口：補到期篩選與review入口，保留不熟悉卡片的獨立篩選。
6. 初次CI的setup-python pip cache找不到預設requirements.txt：明確指定requirements-dev.txt，保留所有合理驗收門檻。
7. AGENTS延伸範例未明列技術專長與會談收尾：補規範後由原獨立Agent重新閱讀並補齊教材，詳見EXTENSION_TEST。

8. 正式smoke初次使用HTTP請求用戶端讀取GitHub頁面時回傳503；網站九頁、測驗與手機流程當時已通過。改以全新匿名Chrome頁面實際開啟Repository及AGENTS，兩者均HTTP 200，完整smoke再執行通過；未移除公開可讀的驗收條件。

## 限制

只在上述Chrome與CI Chromium自動驗證，未完成Safari/Firefox或真實手機裝置人工測試。格式、選項與引用可自動驗證，但日語語意沒有母語者審訂；來源與程度推估說明見CONTENT_REVIEW。LocalStorage跨裝置需JSON，沒有雲端同步。此報告不把本機測試當成正式環境測試；正式smoke另有真實URL證據。
