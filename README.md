# 兒童及青少年病房行為修正計劃系統 | Ward BMP Tracker (Offline PWA)

100% 本機離線運作的兒童及青少年精神科病房行為修正計劃（Behavioral Modification Plan）與代幣獎勵系統。所有資料僅儲存於裝置本機 **IndexedDB**，零雲端上傳、零外部 CDN 依賴。

## 核心特色
- **100% 離線 PWA**：所有樣式、圖示、圖表（Chart.js）皆於建置時完整打包，首次開啟安裝至主畫面後即可無網絡永久離線使用。
- **IndexedDB 持久化儲存**：自動申請瀏覽器持久化儲存（`navigator.storage.persist()`），並自動遷移舊版單檔 HTML 的 `localStorage`（`hk_ward_bmp_v1`）資料。
- **智慧合併備份（Smart Merge）**：支援匯出／匯入 `.json`，可選擇「整機覆蓋還原」或「按個案／病房智慧合併」（例如合併 K2 與 L2 平板資料列印全病房巡房總表），自動按 `log.id` 去重合併且不遺漏雙方評分，並完全相容舊版單檔 HTML 備份檔。
- **病房私隱保護**：即時私隱遮蔽（`Esc` 快捷鍵）、4 位數字職員密碼，以及可設定的**閒置自動鎖屏**（關閉 / 3 / 5 / 10 分鐘）。
- **獨立病人視角 & A4 列印中心**：包含兒童友善「我的星星挑戰榜」、A4 病人視覺提示卡（無格 / 三更 / 七日格）、醫生／MDT 巡房報告（向量 SVG 趨勢圖 + 簽署欄）及全病房巡房總表。

## 本機開發與建置
需要安裝 **Node.js 20 LTS 或以上版本**：

```bash
npm install
npm run dev      # 本機開發伺服器
npm test         # 執行單元測試 (Vitest)
npm run build    # TypeScript 檢查 + 產出離線 PWA (dist/)
npm run preview  # 預覽離線建置結果
```

## 部署至 GitHub Pages
本專案已內建 `.github/workflows/deploy.yml`：
1. 將此資料夾推送至 GitHub repository（預設分支 `main`）。
2. 於 GitHub Repository 進入 **Settings → Pages → Build and deployment**，將 Source 改為 **GitHub Actions**。
3. 推送後即自動執行測試、建置並發佈至 `https://<username>.github.io/<repo>/`。

## 平板離線安裝（iPad / Android）
- **iPad / iPhone (Safari)**：連網打開一次 GitHub Pages 網址 → 點擊工具列「分享」→「加入主畫面 (Add to Home Screen)」→ 從主畫面開啟即可 100% 離線使用。
- **Android / Chrome / Edge**：打開網址後點擊頂欄「安裝離線 App」按鈕即可。
