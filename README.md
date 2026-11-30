# 日本語。 Nihongo Learning Hub

為繁體中文使用者設計的日語自學平台。Vanilla JavaScript、JSON 教材、瀏覽器端學習紀錄，無後端與執行階段套件。

![桌面首頁預覽](docs/images/home-desktop.png)

- [GitHub Repository](https://github.com/andy0716NTUT/AI_HW09)
- [GitHub Pages 正式網站](https://andy0716ntut.github.io/AI_HW09/)
- [AGENTS.md 開發規範](AGENTS.md) · [階段進度](docs/PROJECT_PLAN.md) · [實際測試報告](docs/TEST_REPORT.md)

## 可以做什麼

- 五十音：基本平假名46、片假名46；濁音/半濁音各25、拗音各33，表格切換、假名學習卡、易混淆字比較與讀音說明。
- 單字：176筆詞彙（156筆基礎＋20筆職場延伸），依主題/程度篩選，搜尋繁中、日文、假名與羅馬拼音，例句、收藏、學習標記及分批顯示。
- 文法：26個單元（21個基礎＋5個職場延伸），各含結構、兩個例句、常見錯誤與唯一解練習題。
- 情境會話：九組日常、旅行與職場對話（六組基礎＋三組延伸），各至少六句，包含角色、目標、重點單字/句型、個別或整段播放。
- 單字卡：日中雙向、假名與羅馬拼音雙向、隨機、鍵盤/觸控、熟悉度與完成摘要、不熟悉卡片複習。
- 測驗：五十音、日選中、中選日、假名選拼音、文法及混合六模式；5/10/20題、去重選項、實際計分與防重複提交。
- 紀錄：已學習、收藏、測驗歷史、錯題與最近七日活動；0/1/3/7/14天簡化複習排程、JSON匯出入及兩次確認清除。
- 淺色/深色模式、手機導覽、顯示偏好、日語合成語音正常/慢速。無日語voice時明確提示。

## 技術與目錄

HTML/CSS/ES Modules；無網站執行階段依賴。Node原生test runner、Playwright/axe與Python jsonschema只用於開發。詳細資料流與Mermaid圖見 [ARCHITECTURE](docs/ARCHITECTURE.md)。

```text
index.html / pages/       九個可直接開啟的HTML入口
assets/css/              設計tokens、共用樣式與響應式
assets/js/core/          loader、storage、quiz、scheduler、audio、theme
assets/js/components/    安全DOM與隨堂練習元件
assets/js/pages/         各功能renderer
data/manifest.json       唯一教材索引
data/<type>/             與程式分離的JSON教材
schemas/ / templates/    嚴格Schema與完整範例
scripts/                 驗證、連結檢查、server、靜態build
tests/unit/ / tests/e2e/  純邏輯及真實瀏覽器測試
docs/                    架構、進度、來源、延伸實驗與繳交文件
.github/workflows/       品質門檻與GitHub Pages部署
```

## 本地執行

只需要Python即可閱讀網站：

```sh
npm run dev
# 或 python scripts/serve.py --port 4173
```

開啟 <http://127.0.0.1:4173/AI_HW09/>。不要直接用file://；fetch與ES Modules需要HTTP。網站也可放在一般靜態伺服器根目錄或其他子路徑。

## 教材新增

先閱讀AGENTS，再依templates建立JSON，更新manifest，執行驗證。分類與教材由索引自動發現，不需改renderer、複製頁面或新增CSS。完整可複製範例與新功能頁流程見 [EXTENSION_GUIDE](docs/EXTENSION_GUIDE.md)。

本次另以不繼承對話的獨立Agent進行日本企業面試/實習教材延伸；實際結果、baseline與extension commit、diff證據見 [EXTENSION_TEST](docs/EXTENSION_TEST.md)。實際新增20詞、5句型、3對話，原引擎不修改；最終23單元與26瀏覽器測試通過，正式Pages亦已驗證。

## 執行測試

```sh
python -m pip install -r requirements-dev.txt
npm ci --ignore-scripts
python scripts/validate_content.py
python scripts/check_links.py
npm test
npm run test:e2e
npm run build
```

Windows若已安裝Chrome會自動使用，可設CHROME_PATH覆寫；其他環境先執行 `npx playwright install --with-deps chromium`。E2E自動啟動server（已有server則重用），以 `/AI_HW09/` 進行真正子路徑測試。CI在固定Ubuntu 24.04跑相同檢查，測試成功才部署。部署細節見 [DEPLOYMENT](docs/DEPLOYMENT.md)。

## 隱私與限制

學習資料只存於LocalStorage，沒有帳號、雲端同步、Analytics或外部LLM。切換瀏覽器、裝置或清除網站資料前請匯出JSON。匯入有版本、結構與2MiB限制，驗證失敗保留原紀錄；未知版本不會假裝遷移成功。合成語音的可用性與品質由裝置提供，沒有人工音質評估；無語音仍可閱讀全部教材。

程度是編輯推估，非官方JLPT單字/文法分類；日語例句由專案自行整理，未經母語者審訂。簡化排程不是SM-2或FSRS。axe自動檢查與尺寸/鍵盤測試不等同完整WCAG認證。沒有實測Lighthouse就不提供分數。

## 教材來源與授權

實際查閱國際交流基金 [いろどり入門](https://www.irodori.jpf.go.jp/starter/pdf.html) 與 [MARUGOTO+](https://marugotoweb.jp/en/) 的課程主題/學習目標，沒有整批複製教材、例句或題庫。來源、核對範圍與限制見 [CONTENT_REVIEW](docs/CONTENT_REVIEW.md)。圖示與山景SVG為專案內向量圖；使用系統字體，不載入外部圖片/字體。第三方參考資料權利歸原作者；本專案尚未另行選定開源授權條款。

## 作業背景

大學AI課程第九週作業以建立可重用AGENTS.md為核心。開發順序是先寫規範、再實作與驗證，最後以獨立Agent確認新增教材能只修改資料與索引。可供繳交的完整文字（含完整AGENTS原文）見 [ASSIGNMENT_SUBMISSION](docs/ASSIGNMENT_SUBMISSION.md)。學號保留待填，個人提交資訊沒有放在公開網站首頁或教材。
