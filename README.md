# 美加購物比價

手機優先的靜態網站。比較 Seattle／Tulalip 與 Vancouver 未稅標價，換算稅後刷卡台幣成本和雙向損益平衡標價。快速換算支援 USD、CAD、TWD。

網站由 public/ 提供，不需要登入或資料庫。現場紀錄和設定留在瀏覽器。首次在 HTTPS 開啟並看到離線就緒後，可離線使用。網站檔案變更時請更新 public/sw.js 的快取版本。

匯率使用 Frankfurter v2，頁面顯示實際公布日期。離線沿用已取得匯率，首次無資料時採用前次報告的參考數字。可手動輸入銀行匯率。海外刷卡費預設 1.5%，可調整。

本機預覽可用 `python -m http.server 8765 --directory public`。計算測試使用 `node --test`。

正式網站 https://shopping-price-compare.zenkispwan.workers.dev/

Cloudflare Worker 部署檔可用 `node cloudflare/bundle.mjs` 產生。將輸出作為 JavaScript module 更新同名 Worker。
