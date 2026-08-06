## Why

Cloudflare Worker proxy(`render-wake-proxy`)在後端未就緒時,目前一律以 HTTP 200 回傳自訂的 loading 頁面。這對「使用者直接訪問頁面」的情境沒有問題,但對「頁面已載入、背景發出的 API 寫入請求(例如建立短網址)」來說,前端的 `apiRequest()` 會把這個 200 + HTML 的回應誤判成「成功但沒有資料」,靜默吞掉,不顯示任何錯誤訊息給使用者。這是在今天的即時測試與程式碼審查中發現的真實缺陷,需要修正。

## What Changes

- `cloudflare-proxy/worker.js` 的 loading 頁面 fallback 回應狀態碼,從 `200` 改為 `503`
- `client/src/lib/api.js` 不需要修改——它既有的 `!response.ok` 錯誤處理邏輯,在狀態碼正確後就會自動正常運作
- 新增 `cloudflare-proxy/` 的自動化測試環境與測試案例,涵蓋:後端醒著時完整透傳、逾時 fallback 使用 503、非應用程式回應 fallback 使用 503、短網址 302 跳轉透傳(`redirect: 'manual'`)行為

## Capabilities

### Modified Capabilities

- `render-wake-proxy`: 「Proxy displays a fallback loading page during cold start」需求的 fallback 回應狀態碼從 200 改為 503

## Impact

- Affected specs: `render-wake-proxy`(修改)
- Affected code:
  - Modified: `cloudflare-proxy/worker.js`、`package.json`(`test` script 納入 `cloudflare-proxy/` 測試)
  - New: `cloudflare-proxy/worker.test.js`
