## 擴充功能

- 紀錄頁「帶回查詢」與「複製 IP」改為圖示,移到批次摘要右側,與「刪除此批次」並排。滑過圖示會顯示作用範圍與 IP 數(篩選結果,勾選模式時為已勾選項目);複製成功時圖示短暫顯示 ✓。工具列只保留「篩選與排序」「匯出篩選結果」「開始勾選」,在 600px popup 中維持一行,勾選模式時換行也更少。
- 批次載入中或分數篩選條件無效時,兩個圖示會停用,避免對上一個批次或錯誤的篩選結果操作。

## 安裝與更新

- Chrome:下載 IP.Radar.Chrome_v0.1.30.zip 解壓,在 chrome://extensions 載入未封裝項目,選擇直接包含 manifest.json 的資料夾;既有使用者解壓覆蓋同一資料夾後重新載入。
- Firefox:下載 AMO 簽名的 IP.Radar.Firefox_v0.1.30.xpi,從 about:addons 安裝。已安裝含自動更新網址的版本,可依 Firefox 更新設定與排程從 GitHub 最新正式 Release 更新。
- macOS/Windows:下載對應 DMG/portable EXE(桌面版功能與 v0.1.29 相同)。

## 發佈前確認

此版本保持 Draft;待 Chrome ZIP、已簽名 Firefox XPI、firefox-updates.json、macOS DMG 與 Windows EXE 齊備後,再手動正式發佈並設為 Latest。請先正式發佈 v0.1.29,再發佈此版本。Draft 與 prerelease 不推送自動更新。
