## 1. Worker 核心邏輯(cloudflare-proxy/worker.js)

- [x] 1.1 實作「Worker 完整轉發 request/response,而非簡化版透傳」:Worker 對 Render 後端發出的請求需帶入原始 method、headers(含 Cookie)、body,並將後端完整 response(含狀態碼、headers、Set-Cookie、body)原樣回傳給瀏覽器。驗證:對照 spec render-wake-proxy 的「Proxy forwards the complete request to the backend」與「Proxy forwards warm backend responses unchanged」需求手動測試 —— 在後端醒著時,透過 Worker 網址送出一筆建立短網址的 POST 請求,確認回應狀態碼/body/Set-Cookie 與直接打 Render 網址一致
- [x] 1.2 實作「逾時判斷門檻設 3-5 秒」的邏輯:用 AbortController 對後端 fetch 設定逾時,超過門檻視為冷啟動中。驗證:符合 spec「Proxy displays a fallback loading page during cold start」的 Scenario「Backend does not respond within timeout」—— 手動將後端請求目標暫時改成一個會逾時不回應的位址,確認 Worker 在門檻秒數後回傳 loading 頁面而非無限掛起
- [x] 1.3 撰寫 loading fallback HTML,並依設計決策「Loading 畫面改用背景輪詢重試,不用整頁重新整理」內嵌背景輪詢 script(每 2 秒 `fetch` 自身網址,偵測不到 `tinyhop-wake-proxy` 標記時才執行一次 `location.reload()`)。驗證:瀏覽器開發者工具檢視回應內容含正確的標記 meta tag 與輪詢 script;實測後端冷啟動時畫面不會整頁閃爍重載,僅在真正拿到內容時整頁刷新一次
- [x] 1.4 實作「轉發時把 `CF-Connecting-IP` 併入 `X-Forwarded-For`,並將 Render 的 `TRUST_PROXY_HOPS` 加 1」的 Worker 端部分:把請求的 `CF-Connecting-IP` header 值併入送往後端的 `X-Forwarded-For` header。驗證:符合 spec「Proxy preserves the real client IP for backend rate limiting」—— 在 Render 端加上暫時性 log 或用既有 log 確認收到的 `X-Forwarded-For` 內含使用者真實公網 IP,而非只有 Cloudflare 的出口 IP
- [x] 1.5 處理 fetch 呼叫本身拋出例外(網路層失敗,非逾時)的情況,視同逾時回傳 loading HTML,不將例外內容外洩給使用者。驗證:符合 spec 的 Scenario「Backend request fails with a network error」—— 手動將後端目標網址改成不存在的網域觸發 fetch 例外,確認瀏覽器收到的是 loading 頁面而非未處理例外的錯誤畫面
- [x] 1.6 依設計決策「偵測後端是否真的準備好,不只依賴逾時判斷」,對 HTML 回應內容檢查是否含 `<title>TinyHop</title>` 標記,沒有的話一律回傳自訂 loading 頁面而非轉發該回應。驗證:符合 spec「Proxy replaces any non-application HTML response with its own loading page」的兩個 Scenario —— 實測時對 Render 觸發 Suspend/Resume,透過 Worker 網址訪問,確認看到的是自訂 loading 畫面而非 Render 的佔位頁面;後端醒著後訪問,確認正常看到 TinyHop 真實內容

## 2. 部署設定與視覺同步

- [x] 2.1 建立 `cloudflare-proxy/wrangler.toml`,對應設計決策「使用 Cloudflare Workers 作為 proxy 執行環境」,設定 Worker 名稱、`main` 進入點指向 `worker.js`、`compatibility_date`。驗證:執行 `wrangler deploy` 成功完成部署,取得可訪問的 `*.workers.dev` 網址,過程無設定錯誤
- [x] 2.2 依設計決策「Loading 畫面視覺採方案 B:手動複製核心數值 + 註解互相標註,不建立共用常數檔」,在 `client/src/components/LoadingScreen.vue` 的 `<style>` 區塊加入註解,標明 `cloudflare-proxy/worker.js` 的路徑與需保持同步的數值(背景色 `#fdfdfc`、圓點色 `#e8a83c`、環繞動畫週期 2s)。驗證:目視檢查兩個檔案是否互相標註對方路徑與具體同步數值

## 3. Render 環境變數更新與整體驗證

- [x] 3.1 依設計決策「更新 Render 的 `APP_ORIGIN` 環境變數納入 Worker 網址」,在 Render 後台將 Worker 部署後取得的網址加入 `APP_ORIGIN` 環境變數。驗證:透過 Worker 網址呼叫建立短網址的 API,確認回應不再是 Origin 白名單拒絕的錯誤
- [x] 3.2 將 Render 環境變數 `TRUST_PROXY_HOPS` 的數值加 1,完成設計決策「轉發時把 `CF-Connecting-IP` 併入 `X-Forwarded-For`,並將 Render 的 `TRUST_PROXY_HOPS` 加 1」的後端設定部分。驗證:Render 重新部署後,以兩個不同來源 IP 分別對同一個限流端點發出請求,確認各自的限流額度獨立計算,而非被合併判定為同一個來源
- [x] 3.3 覆核設計決策「UptimeRobot 直接 ping Render 後端網址,不 ping Worker 網址」的實際設定狀態。驗證:登入 UptimeRobot 後台,確認 Monitor 的 URL 欄位為 `https://tinyhop.onrender.com/`、Monitor interval 為 5 分鐘,且該 Monitor 已啟用
- [x] 3.4 依 design.md 的 Acceptance Criteria 逐項執行整體行為驗證。驗證:(a) 從 Render 後台 suspend 服務後訪問 Worker 網址,確認顯示自訂 loading 畫面並在後端恢復後自動載入正常頁面;(b) 透過 Worker 網址建立短網址成功;(c) 建立連結後重新整理頁面,「我的連結」列表仍顯示該筆連結;(d) 後端醒著時,透過 Worker 網址訪問的回應時間與直接訪問 `tinyhop.onrender.com` 相近,無明顯額外延遲
