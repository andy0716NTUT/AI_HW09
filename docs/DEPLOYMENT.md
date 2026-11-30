# GitHub Pages 部署

目標 repository：<https://github.com/andy0716NTUT/AI_HW09>，已實際建立並成功推送 main。正式網站目標：<https://andy0716ntut.github.io/AI_HW09/>。正式網址需部署成功後才視為已上線。

## 工作流程

`.github/workflows/ci.yml` 在 main push、PR、手動觸發時執行品質驗證；PR僅測試。main成功後由 `upload-pages-artifact` 上傳 `dist/`，再以 `deploy-pages` 部署。quality僅contents:read，deploy僅pages:write與id-token:write。

Repository Settings → Pages → Build and deployment → Source 必須是 GitHub Actions。`dist/` 僅含 index.html、404.html、.nojekyll、pages、assets、data，不包含測試、文件個資、node_modules 或開發工具。

## 驗證

確認最新workflow的quality與deploy均成功；從全新瀏覽器context開啟正式URL，檢查首頁五字、九頁導覽、CSS/JS/JSON、測驗完整流程、390手機導覽、Repository與AGENTS公開可讀。正式測試不可引用本機結果替代。

## 本機啟動

`npm run dev` 後開啟 `http://127.0.0.1:4173/AI_HW09/`。`serve.py` 支援實際子路徑。不要以file://開啟（ES Modules/fetch需要HTTP）。

## 正式部署驗證結果

2026-11-30 21:35 UTC+8：Pages已以Actions啟用，品質與部署成功。驗證所用workflow：https://github.com/andy0716NTUT/AI_HW09/actions/runs/46429084575。正式網站九頁、主要資源、5/5測驗、重整保存、390手機及公開repo/AGENTS皆PASS，見[evidence/production-smoke.json](evidence/production-smoke.json)。沒有需要人工授權或設定的阻礙。
