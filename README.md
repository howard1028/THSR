# 高鐵小幫手

[開啟高鐵開賣提醒](https://howard1028.github.io/THSR/)

台灣高鐵乘車日、預售日與票價試算工具。GitHub Actions 負責查核官網資料並將靜態檔案發布到 GitHub Pages。使用者不需要架設伺服器、申請金鑰或讓電腦保持開機。也能直接開啟本機的 `docs/index.html`，離線版本使用下載當時的資料。

## 自動更新

[查看查核與發布紀錄](https://github.com/howard1028/THSR/actions/workflows/refresh.yml)

- 每天台灣時間 06:23、18:23 排程執行。實際啟動時間依 GitHub 排隊狀況而定。`main` 收到推送也會查核。
- 比對公告日程、預售規則、站間票價、折扣級距、早鳥截止日、少年優惠期間及超商手續費。網頁下方「最新開賣公告與優惠」同步列出高鐵的近期公告與優惠產品。
- 表格必須通過站序、價格、折數、日期、範圍重疊與完整性檢查。通過後才產生 `docs/data.js`。若資料異動，工作流程會自動提交新版。無異動時每週記錄一次核對時間。
- 發布後從公開 HTTPS 網址逐檔比對。若前一次發布未成功，後續查核會偵測線上版本差異並重新發布。抓取失敗或無法驗證時，保留上一版。超過九天未產生核對紀錄時，頁面會顯示提示。
- 若高鐵更改網頁結構或推出全新資格條件，可能需要調整解析程式。臨時增班和未能自動換算的新專案只列出公告或產品連結，避免套用到所有車次。

## 使用

1. 選擇單程或來回、起訖站、日期、車廂與各票種張數。
2. 檢查開賣時間，選擇開賣當下或提前 1 至 365 天的台灣時間。提前時間已過時，只保留尚未到來的購票時間。
3. 按各票價列試算不同折扣。選擇超商取票後，總額包含每張票的手續費。來回視為兩筆單程，可分開選擇優惠。
4. 下載 iCalendar 檔或開啟 Google 行事曆連結。iCalendar 匯入後請檢查提醒，Google 事件請個別儲存並選擇活動開始時通知。網站不在背景推播。

所有日期以台灣當地時間計算，行事曆檔以 UTC 儲存。去回程同時開賣時會合併提醒。若調整行程或官方時程變動，請先刪除既有事件，再重新加入。

## 資料範圍

- [對號座預售規則](https://www.thsrc.com.tw/ArticleContent/d4b49835-e43b-4be8-bc4d-0a1fe74143ff)與[疏運日程](https://www.thsrc.com.tw/ArticleContent/60dbfb79-ac20-4280-8ffb-b09e7c94f043)。網站「更新與來源」顯示已收錄的最後日期，之後採一般規則推估。
- [票價產品一覽表](https://www.thsrc.com.tw/ArticleContent/caa6fac8-b875-4ad6-b1e6-96c2902d12a6)與[最新消息](https://www.thsrc.com.tw/ArticleContent/6f0648a4-2e78-4a57-b669-44acd8e2daea)。少年優惠依官網專案頁的期間、年齡及票價表計算。
- [一般與優待票](https://www.thsrc.com.tw/ArticleContent/743c51ac-124d-4b1a-a57b-1fd820848032)、[早鳥](https://www.thsrc.com.tw/ArticleContent/7039d17d-1463-4c14-ad93-4d491dedcad5)、[大學生](https://www.thsrc.com.tw/ArticleContent/530e869c-479d-441a-a4b4-61a8166827e9)、[2027 春節指定車次自由座與紅眼優惠](https://www.thsrc.com.tw/ArticleContent/f5bd4c0d-9283-4a1b-8b63-c7b3a3971f20)以及[超商取票費](https://www.thsrc.com.tw/ArticleContent/baba745a-d802-440c-b762-3eef37b96b60)。
- 一般自由座限當日到站購買。提醒基準是 [T-EX 今日自由座](https://www.thsrc.com.tw/ArticleContent/4d262503-84bc-4963-a58e-4ca1a6453ad3)開放時間。
- 票價為指定折扣成立時的估算。無即時庫存、車次篩選、會員兌點與信用卡折抵功能。[實際票價與訂票請至台灣高鐵](https://irs.thsrc.com.tw/IMINT?locale=tw)。

## 隱私

行程在瀏覽器內計算。複製連結會將所選資料寫入網址片段，開啟 Google 行事曆會將事件資訊交給 Google。網站不要求身分證件或登入，未加入第三方分析程式。

## 維護與驗證

開發環境採用 Node.js 24。以 `npm ci --ignore-scripts` 安裝解析套件，`npm test` 執行離線測試，`npm run sync -- --check` 連線查核但不修改快照。使用 `npm run sync` 可產生本機快照，`node scripts/live.mjs` 比對公開網站。

`tests/reference.json` 是固定日期的迴歸測試基準。新價目表另外以全線雙向路線及各折扣規則驗證。官網改價時，舊測試範例不會阻擋正確的更新。
