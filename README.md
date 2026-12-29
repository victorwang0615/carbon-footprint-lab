# 碳足跡小偵探｜校園減碳實驗室

一個以環境保護為主題的互動學習網站，使用原生 HTML、CSS 和 JavaScript 製作，不需要安裝框架、資料庫或建置工具。

## 網站功能

- 碳足跡估算：比較交通、飲食、居家用電和購物四類生活選擇。
- 七日行動挑戰：可勾選七項減碳行動，自動計分並儲存進度。
- 減碳知識問答：五題選擇題，提供即時解釋與最後得分。
- 深色／淺色模式：配合個人閱讀偏好。
- 響應式版面：支援電腦、平板和手機。
- 鍵盤操作與無障礙標示：提供跳至主要內容、焦點樣式、適當標籤和減少動態效果支援。

## 檔案結構

```text
carbon-footprint-lab/
├── index.html
├── styles.css
├── script.js
├── README.md
└── assets/
    ├── favicon.svg
    └── hero-lab.svg
```

`index.html` 是 GitHub Pages 的入口檔案；所有圖片均為本專案原創 SVG，沒有使用外部圖片或第三方程式庫。

## 本機預覽

直接雙擊 `index.html` 即可在現代瀏覽器開啟。若瀏覽器限制本機檔案的部分功能，可在這個資料夾開啟終端機，執行：

```powershell
python -m http.server 8000
```

然後開啟 `http://localhost:8000/`。

## 發佈至 GitHub Pages

1. 在 GitHub 建立新的公開 Repository，例如 `carbon-footprint-lab`。
2. 將此資料夾內的 `index.html`、`styles.css`、`script.js`、`README.md` 和 `assets` 上載至 Repository 根目錄。
3. 開啟 Repository 的 **Settings → Pages**。
4. 在 **Build and deployment** 的 Source 選擇 **Deploy from a branch**。
5. Branch 選擇 `main`，資料夾選擇 `/ (root)`，然後按 **Save**。
6. 等候約一至數分鐘，GitHub 會顯示公開網址，格式通常是：

   `https://你的GitHub用戶名.github.io/carbon-footprint-lab/`

7. 開啟網址測試，然後把公開網址填入個人報告的「部署成果」部分。

## 個人化項

- 在個人報告封面填寫班別、姓名和學號。
- 完成 GitHub Pages 發佈後，把公開網址填入報告。
- 如更改 Repository 名稱，報告中的網址亦要同步更新。

## 估算數字說明

網站中的碳足跡數字是簡化的教學估算，用來比較不同生活習慣的相對影響，並非正式碳審計數據。實際排放會受地區、能源組合、交通載客率、食物來源、產品生命周期和個人習慣影響。
