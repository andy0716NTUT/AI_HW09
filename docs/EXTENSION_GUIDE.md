# 教材延伸指南

先閱讀 [AGENTS.md](../AGENTS.md) 第10–13、18及22節。資料格式以 `schemas/` 為準，`templates/` 是完整可驗證範例。不要複製renderer、HTML或CSS來增加一組教材。

## 新增單字：完整範例

先搜尋是否重複：`rg '朝ご飯|n5-food-extra' data`。若未存在，可建立 `data/vocabulary/n5-food-extra.json`：

```json
{
  "id": "n5-food-extra",
  "title": "早餐日語",
  "items": [
    {
      "id": "n5-food-extra-001",
      "word": "朝ご飯",
      "kana": "あさごはん",
      "romaji": "asagohan",
      "meaning": "早餐",
      "partOfSpeech": "noun",
      "level": "N5",
      "category": "food-extra",
      "example": {
        "ja": "朝ご飯を食べます。",
        "kana": "あさごはんをたべます。",
        "romaji": "Asagohan o tabemasu.",
        "zh": "我吃早餐。"
      },
      "tags": ["food-extra", "daily-life"]
    }
  ]
}
```

接著在manifest.datasets追加（order使用未使用的下一個值）：

```json
{
  "id": "n5-food-extra",
  "type": "vocabulary",
  "title": "早餐日語",
  "level": "N5",
  "category": "food-extra",
  "path": "data/vocabulary/n5-food-extra.json",
  "order": 100
}
```

id/title必須與dataset一致；item的level/category須與索引一致。不要任意改舊ID；新word也不得與現有教材重複。新增一字就會出現在單字頁、卡片與適用測驗；單獨分類只有一字時無法形成兩個不同選項，分類測驗會清楚提示題庫不足，全部分類仍可產題。此例是說明文件，並非實際已載入教材。

## 新增文法

複製grammar.template.json為新的檔名，修改dataset/item/question ID與title、level、category，寫入structure、explanation、至少兩句examples、一項commonMistakes與唯一解questions。options不可重複，answer必須是其中一項。更新manifest後，grammar頁與grammar/mixed測驗自動載入。N4較高階表達須有程度與語用說明，不要把它說成官方JLPT分類。

## 新增情境會話

複製conversation.template.json，改寫情境與所有ID。至少兩位角色、六句有上下文對話、每句speaker須是roles中有效ID；ja/kana/romaji/zh完整。vocabularyIds、grammarIds引用已存在教材。新增主題所需單字/文法可一併建立資料集與索引，不能引用不存在項目。questions自動進入mixed測驗。說明goals、notes與較高程度敬語。

## 新增分類與程度

category使用新的kebab-case slug，中文顯示名稱取自manifest.title；各頁下拉選單直接讀索引，所以不需要加程式分支。Schema支援N5、N4、N3、N2、N1；每個dataset統一程度，若難度差異大請分開資料集。程度屬編輯推估。

## 新增功能頁

1. 複製一份小型HTML入口，只修改data-page、title與必要描述，保持相對assets路徑。
2. 在assets/js/pages建立新的render(main)，使用ui.js與設計tokens。
3. 在app.js的PAGES與renderers註冊，storage.js的PAGE_IDS接受新頁，更新AGENTS結構說明。
4. 如頁面需要新持久欄位，先設計版本遷移與匯入驗證，不直接破壞schemaVersion 1。
5. 更新連結與E2E，驗證導航active、直接網址、明暗、鍵盤、手機及五種viewport。

教材新增不需要以上頁面流程。

## 必要驗證

```sh
python -m pip install -r requirements-dev.txt
npm ci --ignore-scripts
python scripts/validate_content.py
python scripts/check_links.py
npm test
npm run test:e2e
npm run build
```

第一次Linux環境執行 `npx playwright install --with-deps chromium`；Windows有Chrome會自動使用，也可設CHROME_PATH。本機預覽 `npm run dev`，用HTTP開啟 `/AI_HW09/`。新增教材後至少確認篩選、搜尋、單字卡、新文法/對話頁與對應測驗；失敗不得刪掉驗收條件。

## 交由下一個 AI

只需提供：「閱讀根目錄AGENTS.md，新增[主題/程度/數量]教材；遵循Schema與命名規則，執行驗證，不修改無關核心程式。」先保存baseline與測試結果，再檢查Git diff，證明新內容只改資料與索引。獨立實驗結果見 [EXTENSION_TEST.md](EXTENSION_TEST.md)。
