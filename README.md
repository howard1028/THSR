# 高鐵小幫手

[開啟高鐵開賣提醒](https://howard1028.github.io/THSR/)

台灣高鐵乘車日、預售日與票價試算工具。GitHub Pages 直接提供 `main` 分支的 `docs/`。不需要伺服器程式、資料庫、API 金鑰或編譯步驟。也能直接開啟 `docs/index.html`。

## 使用

1. 選擇單程或來回、起訖站、日期、車廂與各票種張數。
2. 檢查開賣時間，選擇開賣當下或提前 1 至 365 天的台灣時間。提前時間已過時，只保留尚未到來的購票時間。
3. 按各票價列試算不同折扣。選擇超商取票後，總額包含每張 10 元手續費。來回視為兩筆單程，可分開選擇優惠。
4. 下載 iCalendar 檔或開啟 Google 行事曆連結。iCalendar 匯入後請檢查提醒，Google 事件請個別儲存並選擇活動開始時通知。網站不在背景推播。

所有日期以台灣當地時間計算，行事曆檔以 UTC 儲存。去回程同時開賣時會合併提醒。若調整行程或官方時程變動，請先刪除既有事件，再重新加入。

## 資料範圍

- [對號座預售規則](https://www.thsrc.com.tw/ArticleContent/d4b49835-e43b-4be8-bc4d-0a1fe74143ff)與[疏運日程](https://www.thsrc.com.tw/ArticleContent/60dbfb79-ac20-4280-8ffb-b09e7c94f043)。已收錄 2026、2027 年度日程至 2028 年元旦。之後採一般規則推估，可配合公告手動修正。
- [一般與優待票](https://www.thsrc.com.tw/ArticleContent/743c51ac-124d-4b1a-a57b-1fd820848032)、[早鳥](https://www.thsrc.com.tw/ArticleContent/7039d17d-1463-4c14-ad93-4d491dedcad5)、[大學生](https://www.thsrc.com.tw/ArticleContent/530e869c-479d-441a-a4b4-61a8166827e9)、[2027 春節指定車次自由座與紅眼優惠](https://www.thsrc.com.tw/ArticleContent/f5bd4c0d-9283-4a1b-8b63-c7b3a3971f20)以及[超商取票費](https://www.thsrc.com.tw/ArticleContent/baba745a-d802-440c-b762-3eef37b96b60)。
- 一般自由座限當日到站購買。提醒基準是 [T-EX 今日自由座](https://www.thsrc.com.tw/ArticleContent/4d262503-84bc-4963-a58e-4ca1a6453ad3)開放時間。
- 票價為指定折扣成立時的估算。無即時庫存、車次篩選、會員兌點與信用卡折抵功能。[實際票價與訂票請至台灣高鐵](https://irs.thsrc.com.tw/IMINT?locale=tw)。

## 隱私

行程在瀏覽器內計算。複製連結會將所選資料寫入網址片段，開啟 Google 行事曆會將事件資訊交給 Google。網站不要求身分證件或登入，未加入第三方分析程式。

## 維護與驗證

- `docs/data.js` 存放各站票價與疏運日期。新增年度公告時，按乘車日期順序更新 `holidays` 及核對日期。確認資料來源說明一併更新。
- `docs/rail.js` 負責計價、開賣規則與行事曆匯出。`docs/app.js` 處理介面、日期驗證與分享。
- 使用 Node.js 22 或更新版本執行 `node --test tests/rail.test.cjs`。測試不需要安裝套件。
- 發布前檢查桌機與手機版面、去回程不同折扣、已開賣與過期提醒，並將下載的 iCalendar 事件及通知時間與選定的台灣時間比對。
