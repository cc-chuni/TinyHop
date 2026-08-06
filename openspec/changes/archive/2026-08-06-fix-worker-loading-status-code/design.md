## Context

`render-wake-proxy`(`cloudflare-proxy/worker.js`)在偵測到 Render 後端還沒準備好時(逾時,或回應內容不是 TinyHop 應用程式本身),會回傳自訂的 loading HTML,狀態碼固定為 `200`。這個決定原本是為了讓使用者直接開啟網頁時,畫面呈現「等待中」而非「故障」。

實測時發現這個決定沒有考慮到另一種情境:前端(`client/src/lib/api.js` 的 `apiRequest()`)透過背景 API 呼叫(例如建立短網址)存取同一個 Worker,如果剛好撞上這個 fallback,會收到 `200` + HTML 內容。`apiRequest()` 既有的邏輯是:

```js
const body = await response.json().catch(() => ({}))
if (!response.ok) { throw new Error(...) }
return body.data
```

因為狀態碼是 `200`,`response.ok` 為真,不會進入錯誤處理分支;`response.json()` 解析 HTML 失敗,又被 `.catch(() => ({}))` 吞掉——兩者疊加,導致呼叫端拿到 `undefined`,沒有任何錯誤被拋出,使用者畫面上完全沒有反應。

`cloudflare-proxy/` 目前沒有任何自動化測試。

## Goals / Non-Goals

**Goals:**

- 讓 API 寫入請求撞上後端未就緒時,前端能收到明確、使用者看得到的錯誤,而不是靜默失敗
- 修復方式不擴大既有程式碼的變動範圍
- 建立 `cloudflare-proxy/` 的自動化測試環境,涵蓋目前 `render-wake-proxy` spec 記錄的核心行為

**Non-Goals:**

- 不重新檢討 `add-render-wake-proxy` 記錄的其他既有風險(舊網址繞過保護、loading 畫面視覺 drift、逾時門檻校準、Render 額度),留待後續獨立討論
- 不修改 `client/src/lib/api.js`——其既有的 `!response.ok` 錯誤處理邏輯已經足夠,狀態碼修正後即可正確運作
- 不導入 `@cloudflare/vitest-pool-workers` 或其他 Workers 專用執行環境模擬工具

## Decisions

### Loading 頁面 fallback 回應狀態碼改為 503,不修改前端

考慮過的替代方案:修改 `client/src/lib/api.js`,讓它在解析回應前先檢查 `content-type`,不是 JSON 就主動拋出錯誤。這個做法可行,但沒有處理到問題的根源——`200` 用在一個實際上是「服務暫時不可用」的回應上,語意本身不精確,即使這次修好了前端,未來如果有其他呼叫端(非這個 SPA)呼叫同一個 Worker,一樣會被 `200` 誤導。

改為 `503`(HTTP 標準裡「服務暫時不可用」對應的狀態碼)則是從根源修正:`api.js` 既有的 `!response.ok` 分支本來就會在非 2xx 狀態碼時拋出使用者可見的錯誤,狀態碼修正後這個既有邏輯會自動正確運作,不需要異動前端程式碼。

技術疑慮(瀏覽器在非 200 狀態碼下,直接開網頁的情境還能不能正常顯示 HTML 內容)已用專案自己既有的功能驗證過:`server/src/app.js` 的 `renderClient`(`response.status(status).sendFile(...)`)本來就是用可變的狀態碼搭配同一份 `index.html` 服務「連結不存在/已停用」的不可用頁,是已經在正式環境運作、且被 Smoke Test 涵蓋的既有行為,證明這個做法在這個專案裡技術上是可行的。

`worker.js` 裡有兩個地方共用同一段 fallback 回應(逾時、與非應用程式回應),兩者都改成 503,行為一致。

### 使用 Vitest 搭配模擬的全域 `fetch`,不導入 Workers 專用測試執行環境

`worker.js` 只使用標準 Web API(`Request`、`Response`、`Headers`、`AbortController`),沒有用到任何 Cloudflare Workers 專屬的執行環境功能(KV、Durable Objects 等綁定)。專案 root 已經有 `vitest` 這個 devDependency,`vitest.config.js` 也沒有限制特定目錄,可以直接對 `cloudflare-proxy/` 執行測試,不需要額外安裝 `@cloudflare/vitest-pool-workers` 這種更貼近真實 Workers 執行環境、但設定更重的工具。測試方式是模擬全域 `fetch`,直接呼叫 `worker.js` 匯出的 `fetch(request)` handler,驗證回傳的 `Response`。

## Implementation Contract

**Behavior**:

- Worker 逾時(後端未在門檻內回應)時,回傳的 loading HTML 回應狀態碼為 `503`,而非 `200`
- Worker 收到後端在門檻內的 HTML 回應、但內容不含 `<title>TinyHop</title>` 時,回傳的 loading HTML 回應狀態碼同樣為 `503`
- 後端在門檻內回應且內容含 `<title>TinyHop</title>` 時,行為不變(原樣轉發,狀態碼、headers、body 均不變)
- 透過 Worker 發出的 API 寫入請求(例如建立短網址),若撞上上述兩種 fallback 情境,前端 `apiRequest()` 既有邏輯會拋出使用者可見的錯誤(不需修改 `api.js`)

**Interface / data shape**:

- `cloudflare-proxy/worker.js`:`fetch(request)` handler 的對外介面不變,僅回傳的 `Response` 物件狀態碼從 `200` 改為 `503`
- `cloudflare-proxy/worker.test.js`(新增):Vitest 測試檔,模擬全域 `fetch`,匯入並呼叫 `worker.js` 的 `fetch(request)` handler

**Failure modes**:

- 沒有新增失敗模式;既有的「逾時」「非應用程式回應」兩種 fallback 情境,行為從「靜默視為成功」改為「明確視為失敗」,對使用者更清楚

**Acceptance criteria**:

1. 對 `worker.js` 執行 `npx vitest run cloudflare-proxy`,新增的測試套件涵蓋:後端醒著時完整透傳(狀態碼、headers、body 不變)、逾時 fallback 回傳 503、非應用程式回應 fallback 回傳 503、短網址 302 跳轉的 `redirect: 'manual'` 透傳行為
2. 手動重現本次發現的情境(模擬後端未就緒時呼叫建立短網址的 API):前端應顯示明確錯誤訊息,不再是無聲無息沒有反應
3. 手動確認直接開啟 Worker 網址、後端冷啟動中的情境,loading 畫面與背景輪詢行為與修改前一致,只有狀態碼不同

**Scope boundaries**:

- In scope:`cloudflare-proxy/worker.js` 的 fallback 回應狀態碼;`cloudflare-proxy/worker.test.js` 新增測試;`package.json` 的 `test` script 納入 `cloudflare-proxy/`
- Out of scope:`client/src/lib/api.js`;`add-render-wake-proxy` 記錄的其他既有風險;Workers 專用測試執行環境的導入

## Risks / Trade-offs

- [風險] 狀態碼變更會牽動已歸檔的 `render-wake-proxy` spec 裡明確記錄的 200 行為,需要同步修改 spec,不只是改程式碼 → [緩解] 這次變更本身就包含 spec 的 MODIFIED Requirements,會在 specs 階段一併處理
- [風險] Worker 目前是透過 Cloudflare 網頁編輯器手動貼上程式碼部署,新的測試只驗證本機邏輯正確,不保證貼上部署的版本跟本機測試的版本一致 → [緩解] 部署後仍需依 Acceptance Criteria 第 2、3 點手動實測確認,不能只信任自動化測試結果

## Migration Plan

1. 修改 `cloudflare-proxy/worker.js` 的 fallback 狀態碼
2. 新增 `cloudflare-proxy/worker.test.js`,執行 `npx vitest run cloudflare-proxy` 確認全數通過
3. 手動把更新後的 `worker.js` 內容貼到 Cloudflare 網頁編輯器,重新 Deploy
4. 依 Implementation Contract 的 Acceptance Criteria 第 2、3 點手動驗證
5. **Rollback**:若驗證失敗,回到 Cloudflare 編輯器貼回修改前的 `worker.js` 內容重新 Deploy 即可,不涉及 Render 環境變數或其他外部系統設定,回退成本低
