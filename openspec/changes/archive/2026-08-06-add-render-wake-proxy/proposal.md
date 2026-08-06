## Why

TinyHop 部署在 Render 免費方案上,閒置約 15 分鐘後服務會休眠,下次訪問需等待 30-60 秒冷啟動。因為前端(Vue/Vite)是由同一個 Express 伺服器發送(單體式部署,`server/src/app.js` 用 `express.static` 提供 `client/dist`),休眠時整個網站(含前端畫面)都無法載入,使用者只會看到 Render 平台的預設佔位畫面。需要補上一層保護,讓冷啟動情境下的使用者體驗有底線保障,同時降低冷啟動實際發生的頻率。

## What Changes

- 新增 Cloudflare Worker reverse proxy,部署在 Render 後端前面,成為對外的新入口網址
- Worker 在逾時門檻(3-5 秒)內收到後端回應時,完整轉發回應給使用者(含 method、headers、body、Set-Cookie)
- Worker 逾時未收到回應(代表後端在冷啟動)時,回傳自訂 loading 畫面並自動重試;畫面視覺移植自既有 `LoadingScreen.vue` 的設計(背景色、橘色圓點環繞動畫、文字樣式)
- Worker 轉發請求給後端時,把 Cloudflare 提供的 `CF-Connecting-IP` 併入 `X-Forwarded-For` header,保留使用者真實 IP,讓後端既有的限流機制(`express-rate-limit`)能正確判斷來源
- 設定 UptimeRobot 定時(5 分鐘一次)直接 ping Render 後端網址,降低冷啟動發生機率(外部服務設定,不涉及程式碼變更,使用者已完成)
- 更新 Render 環境變數:`APP_ORIGIN` 加入 Worker 的新網址、`TRUST_PROXY_HOPS` 數值加 1,確保既有的 Origin 檢查中介層(`requireTrustedMutationOrigin`)與 IP 判斷鏈在新增一層 proxy 後依然正確運作
- 以後對外分享的網址改用 Worker 提供的網址;原本的 `tinyhop.onrender.com` 保留作為內部後端,不主動封鎖直接存取(此為已知且接受的限制,詳細取捨記錄於 design.md)

## Capabilities

### New Capabilities

- `render-wake-proxy`: Cloudflare Worker reverse proxy,在 Render 後端前面提供請求轉發與冷啟動期間的自訂等待畫面,並確保 cookie、Origin、使用者真實 IP 等既有機制所需的資訊在轉發過程中被正確保留

### Modified Capabilities

(none — 現有的短網址建立、擁有權、metadata、公開解析等能力的既定行為不變,新 proxy 只是在其前面增加一層必須正確透傳既有機制所需資訊的轉發層)

## Impact

- Affected specs: `render-wake-proxy`(新增)
- Affected code:
  - New: `cloudflare-proxy/worker.js`, `cloudflare-proxy/wrangler.toml`
  - Modified: `client/src/components/LoadingScreen.vue`(僅新增視覺數值同步提醒的註解,不變更元件行為)
- Affected systems: Render 服務環境變數(`APP_ORIGIN`、`TRUST_PROXY_HOPS`)需同步更新;新建 Cloudflare Workers 部署;UptimeRobot 監控項目(已由使用者完成設定)
