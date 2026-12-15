## 擴充功能

- 右鍵查詢:在任何網頁選取文字後按右鍵「用 IP Radar 查詢選取的 IP」,自動擷取完整的 IPv4/IPv6 並立即開始查詢,同時開啟 popup 並填入查詢框。無法自動開始時(設定未完成、已有批次執行中、超過單次上限或尚未授權 Server 主機)只填入 IP 並說明原因。新增 `contextMenus` 權限,不讀取網頁內容。
- 快捷鍵:預設 `Alt+Shift+R`(macOS 為 Option+Shift+R)開啟 IP Radar,可在瀏覽器的擴充功能快捷鍵設定更改。
- 紀錄頁「篩選與排序」:可依 AbuseIPDB 分數高→低/低→高,或判定(惡意優先)排序;沒有分數的項目排在最後,匯出篩選結果沿用相同順序。
- 紀錄頁「複製 IP」:把篩選結果(勾選模式時為已勾選項目)的 IP 一行一個複製到剪貼簿,可直接貼到防火牆封鎖清單;「帶回查詢」把這些 IP 填回查詢頁,確認後才查詢。
- 每張結果卡片的 IP 旁可一鍵複製。
- 修正從其他分頁切換到紀錄頁時閃爍:直接沿用已載入的最新批次與最後查看的批次,切換分頁後保留所選批次,讀取超過 200ms 才顯示「載入中」。
- 修正 popup 在長、短分頁間切換時整個畫面位移:改為內層捲動並固定保留捲軸空間,視窗寬度不再改變。
- 展開詳情改善:不再卡片包卡片、不重複顯示 IP;過長的舉報摘要先摺疊可「展開全文」,主機名稱超過 3 個先摺疊;詳情底部新增「收起詳情」並捲回該卡片;點擊詳情內容不會再收起卡片。

## 文件與 CI

- 根目錄 README 新增瀏覽器擴充功能介紹、安裝方式與截圖。
- Chrome ZIP 維持 `manifest.json` 位於根目錄(解壓即得同名資料夾,可直接載入未封裝項目),Release 時檢查 ZIP 內 manifest 版本須與標籤一致;更新 GitHub Actions 版本並為 Release 工作加上逾時。

## 安裝與更新

- Chrome:下載 IP.Radar.Chrome_v0.1.29.zip 解壓,在 chrome://extensions 載入未封裝項目,選擇直接包含 manifest.json 的資料夾;既有使用者解壓覆蓋同一資料夾後重新載入。
- Firefox:下載 AMO 簽名的 IP.Radar.Firefox_v0.1.29.xpi,從 about:addons 安裝。已安裝含自動更新網址的版本,可依 Firefox 更新設定與排程從 GitHub 最新正式 Release 更新。
- macOS/Windows:下載對應 DMG/portable EXE(桌面版功能與 v0.1.28 相同)。

## 發佈前確認

此版本保持 Draft;待 Chrome ZIP、已簽名 Firefox XPI、firefox-updates.json、macOS DMG 與 Windows EXE 齊備後,再手動正式發佈並設為 Latest。Draft 與 prerelease 不推送自動更新。
