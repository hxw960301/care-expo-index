# 展覽索引

以純 HTML、CSS 與 JavaScript 製作。使用靜態 HTTP 伺服器開啟 dist，瀏覽器會載入 events.json 和 help.json。以 Python 預覽可執行 `python -m http.server 8000 --directory dist`，然後開啟 http://localhost:8000。

## GitHub

「同步展覽與發布網站」工作流程會在 main 分支更新時與每日台灣時間 09:23 重新查核。也可從 Actions 手動執行。查核後若資料檔有變動，工作流程會提交到 main。

若要另外發布至 GitHub Pages，在儲存庫的 Settings → Pages 將來源設為 GitHub Actions，並將儲存庫變數 `PUBLISH_PAGES` 設為 `true`。Pages 部署與資料查核可以各自運作。

展覽資料分為人工核對的官方資訊，以及同步程式支援定期查核的資料。同步程式會讀取支援的官方展覽頁及 ATSA、World Health Expo 的總表，更新已收錄展覽的日期和支援的欄位。個別來源讀取或辨識失敗時保留原本資料。新增展覽資料在 dist/events.json 管理，幫助文章和公告在 dist/help.json 管理。ChatGPT Sites 預覽是獨立快照。啟用 GitHub Pages 後，該網址會隨此工作流程部署。

本機可用 Node.js 22 執行 `node scripts/sync.mjs` 重新查核。
