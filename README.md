# 展覽索引｜台灣與海外展覽

展覽索引整理台灣與海外的輔具、長照、遠距醫療和智慧醫療展覽。訪客可以比較展期與地點，查看主辦單位公告，並把有興趣的展覽加入個人清單。

- [線上網站](https://hxw960301.github.io/care-expo-index/)
- [GitHub 原始碼](https://github.com/hxw960301/care-expo-index)

## 網站功能

- **搜尋與篩選**：以展名、主題、國家、城市或場館搜尋，可依地區、日期、時段與展覽主題篩選。清單每頁最多顯示 8 場。
- **展覽詳情**：展開清單項目即可查看簡介、展期、場館、查核日期與官方連結。首頁顯示進行中及即將舉辦的國內外場次和資料最後更新時間。
- **我的展覽**：可標記有興趣的展覽，以列表或月曆瀏覽，也可匯出 `.ics` 至個人行事曆。收藏記錄儲存在目前瀏覽器。
- **展覽小旅行**：選擇台灣、海外或隨機出發，小飛機會帶訪客探索展覽亮點和參觀資訊。收藏該場展覽可以取得旅行印章。
- **瀏覽設定**：支援繁體中文與英文、深淺色及字級切換。首次造訪會顯示功能導覽，也可透過幫助中心查找操作說明。

## 技術與檔案

網站使用 HTML、CSS、原生 JavaScript 和 JSON，透過 GitHub Pages 發布。GitHub Actions 使用 Node.js 22 執行展覽查核。

| 路徑 | 用途 |
| --- | --- |
| [dist/index.html](dist/index.html) | 網站版面與導覽 |
| [dist/style.css](dist/style.css) | 網站樣式與響應式版面 |
| [dist/app.js](dist/app.js) | 搜尋、篩選、分頁、收藏、月曆和小旅行 |
| [dist/i18n.js](dist/i18n.js) | 中英文介面文字及展覽簡介 |
| [dist/events.json](dist/events.json) | 展覽資料與個別查核紀錄 |
| [dist/help.json](dist/help.json) | 幫助中心文章與公告 |
| [scripts/sync.mjs](scripts/sync.mjs) | 官方展覽資料查核程式 |
| [.github/workflows/exhibitions.yml](.github/workflows/exhibitions.yml) | 定期查核與網站發布 |

## 資料來源與更新

展覽資訊以主辦單位的官網或官方展覽總表為來源，各筆資料附有來源連結。GitHub Actions 排程每日於台灣時間上午 9:23 查核已支援的來源，也可從儲存庫的 **Actions → 同步展覽與發布網站** 手動執行。

查核成功時，程式會更新支援的欄位及查核時間。若個別來源無法讀取或辨識，會保留上次資料及查核紀錄。需要人工維護的展覽會顯示「人工核對」。每月另有人工檢視提醒，用來搜尋新公布的展覽並核對官網後補錄。實際展期與入場資訊以主辦單位公告為準。

## 本機預覽

下載專案後，在專案根目錄使用 Python 3 啟動靜態伺服器。

```bash
python -m http.server 8000 --directory dist
```

在瀏覽器開啟 [http://localhost:8000](http://localhost:8000)。如需在本機重新查核展覽資料，可使用 Node.js 22 執行 `node scripts/sync.mjs`。

## 發布設定

在儲存庫的 **Settings → Pages** 將發布來源設為 **GitHub Actions**，並在 **Settings → Secrets and variables → Actions → Variables** 將 `PUBLISH_PAGES` 設為 `true`。工作流程會把 `dist/` 發布至 GitHub Pages。
