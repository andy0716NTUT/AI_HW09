# 架構設計

網站為 buildless multipage app，各 HTML 載入同一 app.js 殼層，依 data-page 延遲載入 renderer。JSON 教材、純 quiz/scheduler/search 邏輯、DOM UI、持久儲存分離。完整實際模組說明於實作完成後更新。
