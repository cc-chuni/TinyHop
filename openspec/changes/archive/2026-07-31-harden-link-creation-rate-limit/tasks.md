## 1. 限流實作

- [x] 1.1 完成「Link creation is rate limited」與「Reuse express-rate-limit with a per-route limiter instance」：在 `server/src/routes/links.js` 為 `POST /` 掛上獨立的 `express-rate-limit` 實例，門檻採「Threshold: 20 requests per 15 minutes per IP」；以新增測試驗證門檻內請求正常建立連結、超過門檻回傳 `429 RATE_LIMITED` 且未建立新連結。
- [x] 1.2 驗證既有建立測試不受影響：確認 `link-creation.integration.test.js` 原有測試在加入限流後仍全數通過，回應格式與成功建立行為不變。

## 2. 文件與驗證

- [x] 2.1 更新 README 補充建立短網址端點的限流說明，與既有密碼解鎖、metadata 端點的說明並列；執行完整回歸測試（`npm run check`）與 `spectra validate harden-link-creation-rate-limit`。
