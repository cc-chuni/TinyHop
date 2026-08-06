## 1. Worker fallback 狀態碼修正

- [x] 1.1 依設計決策「Loading 頁面 fallback 回應狀態碼改為 503,不修改前端」,把 `cloudflare-proxy/worker.js` 裡 loading HTML 的 `Response` 建構(目前 `status: 200`)改為 `status: 503`。驗證:符合 spec render-wake-proxy 的「Proxy displays a fallback loading page during cold start」與「Proxy replaces any non-application HTML response with its own loading page」兩項需求 —— 檢視程式碼確認回傳的 Response 狀態碼為 503

## 2. 測試環境與測試案例

- [x] 2.1 依設計決策「使用 Vitest 搭配模擬的全域 `fetch`,不導入 Workers 專用測試執行環境」,新增 `cloudflare-proxy/worker.test.js`,模擬全域 `fetch` 並匯入呼叫 `worker.js` 的 `fetch(request)` handler。驗證:測試檔案能被 `npx vitest run cloudflare-proxy` 正確發現並執行
- [x] 2.2 撰寫測試案例:後端在逾時門檻內回應含 `<title>TinyHop</title>` 的內容時,Worker 完整透傳回應(狀態碼、headers、body 不變)。驗證:對應 spec 的「Proxy forwards warm backend responses unchanged」需求,測試通過
- [x] 2.3 撰寫測試案例:模擬 fetch 逾時(AbortController 觸發)與 fetch 拋出網路例外兩種情境,Worker 均回傳狀態碼 503 的 loading HTML。驗證:對應 spec 的「Proxy displays a fallback loading page during cold start」需求的兩個 Scenario,測試通過
- [x] 2.4 撰寫測試案例:後端在逾時門檻內回應 HTML,但內容不含 `<title>TinyHop</title>` 時,Worker 回傳狀態碼 503 的自訂 loading HTML,而非轉發後端的原始回應。驗證:對應 spec 的「Proxy replaces any non-application HTML response with its own loading page」需求,測試通過
- [x] 2.5 撰寫測試案例:模擬後端對短網址請求回傳 3xx 狀態碼與 `Location` header,Worker 原樣轉發(不跟隨、不吞掉)。驗證:對應 spec 的「Proxy forwards warm backend responses unchanged」需求裡「後端回應原封不動轉發」的行為,測試通過
- [x] 2.6 更新 `package.json` 的 `test` script,納入 `cloudflare-proxy/` 的測試執行。驗證:執行 `npm test` 時,`cloudflare-proxy/worker.test.js` 的測試案例會被一併跑到

## 3. 部署與人工驗證

- [x] 3.1 執行 `npx vitest run cloudflare-proxy`,確認 2.2-2.5 新增的測試案例全數通過。驗證:終端機輸出顯示所有測試案例 pass,無失敗項目
- [x] 3.2 依設計決策的 Migration Plan,把更新後的 `worker.js` 內容部署到 Cloudflare(貼上網頁編輯器並 Deploy)。驗證:Cloudflare 部署介面顯示部署成功,取得最新版本的部署識別碼
- [x] 3.3 依 Implementation Contract 的 Acceptance Criteria 第 2 點,人工重現「後端未就緒時呼叫建立短網址 API」的情境,確認前端顯示明確錯誤訊息而非無反應。驗證:模擬冷啟動情境下呼叫 `POST /api/links`,確認收到的回應狀態碼為 503 且不再是靜默的 `undefined`
- [x] 3.4 依 Implementation Contract 的 Acceptance Criteria 第 3 點,人工確認直接開啟 Worker 網址、後端冷啟動中的情境,loading 畫面與背景輪詢行為與修改前一致。驗證:訪問 Worker 網址時畫面正常顯示自訂 loading 動畫,背景輪詢後最終正確載入頁面,行為與 `add-render-wake-proxy` 驗收時一致
