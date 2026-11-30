# 教材品質檢查

日期：2026-11-30。教材、例句及練習題由本專案自行整理撰寫，沒有匯入或重製任何教材題庫；未經日語母語者人工審核。

## 實際查閱的公開來源

- 國際交流基金 [いろどり 入門](https://www.irodori.jpf.go.jp/starter/pdf.html)：查閱課程主題、入門教材列表與單元架構，用於確認從問候、自我介紹到生活情境的範圍。並未下載或逐字比對整本 PDF。
- 國際交流基金 [MARUGOTO+](https://marugotoweb.jp/en/)：查閱 Starter A1、Elementary A2 的學習目標，作為生活溝通情境的範圍參考。並未聲稱本專案通過 JF 認證。
- 嘗試開啟 JLPT FAQ 時連線逾時，因此不列為已完成核對的依據。網站所有 N5/N4 程度標示均為編輯推估，非官方單字表。

## 實際檢查內容

| 範圍 | 檢查 | 結果與限制 |
|---|---|---|
| 156 個基礎單字 | 檢查字形、假名、中文意義、詞性與例句關聯 | 自行編輯核對完成，仍可能存在語用細節；非母語者審核 |
| 羅馬拼音 | Modified Hepburn、macron 長音、助詞 wa/e/o | 例如 kōhī、gakkō、gyūnyū；ei 維持 ei；こんにちは採慣用 konnichiwa |
| 數詞 | 區分單獨讀音與助數詞音變 | 四よん／四時よじ、七なな／七時しちじ、九きゅう／九時くじ附註 |
| 21 文法 | 每單元至少兩例、常見錯誤與唯一解選擇題 | 特別說明は/が、に/で、へ讀e、を讀o、です與ます的接續 |
| 六組會話 | 上下文、角色一致、每組至少六句 | 自我介紹使用虛構「林」「田中」，沒有真實個資 |
| 假名 | 各46基本音、各25濁/半濁音、各33拗音 | や/わ行空格保留；不填入不存在的現代基本假名 |
| 語音 | 使用裝置日語合成語音、無語音明確提示 | 沒有人工聆聽與口音/音質評估，不宣稱標準母語者錄音 |

格式與引用由 `validate_content.py` 驗證。格式正確不能證明語意完全正確；外部來源只用於教材範圍參考，沒有逐句外部審訂。後續發現問題應保留 ID 修正文案並更新本紀錄。

## 2026-11-30 — 面試與實習延伸教材

新增 20 個單字、5 個句型、3 組對話（8／6／8 句，共 22 句），全部使用 `interview-internship`，程度統一為編輯推估 N4。此標示代表以 N4 學習者為銜接對象，並非宣稱御社、志望動機、申す或いただく等詞與敬語均屬官方 N4。較難的職場用語與敬語已加 notes，例句、對話及選擇題均自行撰寫。

本次實際查閱以下公開內容，只將列出的部分作為用法參考，沒有重製來源的例句或題目：

| 來源與查閱範圍 | 對應核對內容 |
|---|---|
| 國際交流基金 [Vたことがあります](https://www.jpf.go.jp/j/urawa/j_rsorcs/textbook/setsumei_pdf/setsumei07_1.pdf)，兩頁解說 | た形接續、經驗與單次過去的區別；不把舊制級數當作現行官方分級 |
| 國際交流基金 [ために](https://www.kyozai.jpf.go.jp/kyozai/material/BTS00095/ja/render.do)，結構與目的解說 | 辭書形／名詞＋の的接續，以及目的用法的意志性 |
| 國際交流基金 [いろどり文法總表](https://www.irodori.jpf.go.jp/assets/data/Grammar_all.pdf)，PDF 第 93 頁及第 234–237 頁相關段落 | て形＋みる、ていただけませんか的請求方向，以及謙讓動詞的用途；未通讀全部 245 頁 |
| 豐中國際交流協會 [くらしのにほんご・とよなか（2）](https://www.mext.go.jp/a_menu/nihongo_kyoiku/kyoiku/seikatsusha/h25_nihongo_program_a/pdf/a_26_3.pdf)，PDF 第 81–82 頁相關段落 | つもりです接辭書形／ない形；由文部科學省公開，未通讀全部 108 頁 |
| 文化廳 [敬語の基本](https://www.bunka.go.jp/seisaku/kokugo_nihongo/kokugo_shisaku/keigo/chapter2/detail.html)、[尊敬語與謙讓語Ⅰ](https://www.bunka.go.jp/seisaku/kokugo_nihongo/kokugo_shisaku/keigo/chapter4/detail.html)、[謙讓語Ⅰ與Ⅱ](https://www.bunka.go.jp/seisaku/kokugo_nihongo/kokugo_shisaku/keigo/chapter6/detail.html)相關解說 | 區分一般です／ます、いただく的受益視點、申す的鄭重語性質，以及請託者與動作者 |
| 國立國語研究所 [「御社」「御校」](https://kotoba.ninjal.ac.jp/qa/yokuaru/qa-16/)，問答本文 | 御社的正式情境與敬稱性質；不把特定面試措辭宣稱為所有場合的絕對規則 |

曾嘗試開啟久留米市商務敬語 PDF、大阪 Hello Work 面試 PDF，回傳 404；文化廳教師用大型 PDF 超過工具大小限制。這些失敗開啟不列為完整查閱或逐筆核對依據。

逐筆自行編輯核對 20 詞的字形、假名、詞性、繁中意義與例句；5 句型各有兩例、常見錯誤及唯一答案題，3 對話各有明確角色、有效教材引用及一題理解題。特別檢查 ōbo、shibō dōki、kenshū、shiryō、kyōryoku、intānshippu 的長音與促音，以及助詞 wa／e／o。Python 的日語讀音以パイソン／Paison表示，原文保留產品名稱。

初稿雖已通過 Schema，仍遺漏具體技術專長及正式收尾；主 Agent 補明 AGENTS 第 22 節八項主題要求後，重新閱讀並補入 Python 資料整理、面試結束與致謝、每日學日語及指導致謝。八項情境映射記錄於 `EXTENSION_TEST.md`，因此本次不是一次性通過全部語意驗收。

限制：沒有逐詞查閱辭典、母語者審訂或正式 JLPT 分級；外部參考與自行檢查不能證明所有語用細節正確。TTS 只驗證不支援時的明確降級，未人工聆聽音質。
