## Context

TinyHop 是單體式部署:Express 伺服器(`server/src/app.js`)同時處理 API 邏輯與透過 `express.static` 提供 Vue/Vite 打包後的前端(`client/dist`)。部署在 Render 免費方案上,閒置約 15 分鐘後整個服務休眠,下次請求需 30-60 秒冷啟動,期間前端頁面本身也無法載入。

使用者沒有自訂網域,目前唯一的對外網址是 Render 提供的 `https://tinyhop.onrender.com/`。既有幾個機制都是基於「瀏覽器直接連到 Render,只有單一層拓樸」這個前提設計:

- 匿名擁有者 cookie(`server/src/utils/owner-token.js` 的 `ownerCookieOptions`)未設定 `domain` 屬性,是 host-only cookie
- Origin 白名單中介層 `requireTrustedMutationOrigin`(`server/src/middleware/management-security.js`)比對請求的 `Origin` header 與 `env.trustedOrigins`(來自 `APP_ORIGIN` 環境變數)
- `server/src/app.js` 的 `app.set('trust proxy', env.trustProxyHops)`,搭配 `TRUST_PROXY_HOPS` 環境變數,決定 Express 如何從 `X-Forwarded-For` 鏈解析真實使用者 IP,供 `express-rate-limit` 判斷限流對象

這次要在 Render 前面新增一層 Cloudflare Worker reverse proxy,上述三個機制都必須配合調整,否則新增的這一層會直接弄壞既有功能。

## Goals / Non-Goals

**Goals:**

- 使用者透過新入口網址訪問時,不論 Render 是否休眠,都能得到一致、可接受的體驗(後端醒著時無感透傳;冷啟動中顯示自訂等待畫面並自動重試)
- 既有的擁有者 cookie、Origin 保護、IP 限流機制,在新增一層 proxy 後依然正確運作,不因此被破壞
- 部署與維護成本控制在個人專案可負擔的範圍:免費、設定簡單、後續幾乎零持續維護負擔

**Non-Goals:**

- 不封鎖 `tinyhop.onrender.com` 的直接存取。決定接受「舊網址會繞過保護」這個限制,不額外加驗證機制阻擋直接存取後端
- 不建立跨 Vite/wrangler 的共用設計常數檔(架構級解法)。Loading 畫面視覺數值採手動複製 + 註解互相標註同步(方案 B),理由見 Decisions
- 不處理「TinyHop 是否為帳號下唯一保持喚醒的免費服務」之外的 Render 額度優化,假設此前提成立
- 不建立自動化測試涵蓋 Worker 行為,驗證方式為手動操作,見 Implementation Contract 的 Acceptance Criteria
- 不修改 `server/`、`client/` 既有業務邏輯

## Decisions

### 使用 Cloudflare Workers 作為 proxy 執行環境

Cloudflare Workers 提供免費的 `*.workers.dev` 子網址,不需要使用者擁有自訂網域即可上線。其 isolate 執行模型沒有休眠機制,啟動延遲是毫秒等級,適合擔任「自己不能也睡著」的 proxy 角色 —— 若改用另一個同樣會休眠的平台當 proxy,等於問題沒解決,只是換個地方睡著。相較 Vercel/Netlify Edge Functions 等同類型替代方案,能力相近,但對這次「單一 proxy 腳本」的規模,wrangler 的部署流程最直接、學習成本最低。

### Worker 完整轉發 request/response,而非簡化版透傳

Worker 必須轉發完整的 method、headers(含 Cookie)、body,並把後端的完整 response(含 Set-Cookie)原樣回傳給瀏覽器。若只做簡化的 GET 透傳(不轉發 method/body/cookie),`server/src/utils/owner-token.js` 的匿名擁有者 cookie 機制會在 proxy 這一層被中斷,使用者建立連結後將無法再管理自己建立的連結,寫入操作(POST/PATCH/DELETE)也無法送達後端。

### 逾時判斷門檻設 3-5 秒

用 `AbortController` 對後端請求設定逾時,超過門檻視為「後端在冷啟動中」,回傳自訂 loading 畫面。門檻需在「太短導致後端明明醒著也常被誤判成冷啟動」與「太長導致使用者要空等較久才看到任何回饋」之間取捨。3-5 秒是後端正常醒著時回應時間的合理保守估計值,部署後應以實測數據校準。

### 轉發時把 `CF-Connecting-IP` 併入 `X-Forwarded-For`,並將 Render 的 `TRUST_PROXY_HOPS` 加 1

`app.set('trust proxy', env.trustProxyHops)` 依賴正確的 `X-Forwarded-For` 鏈長度來判斷真實使用者 IP。新增 Worker 這一層 hop 後,若不手動把 Cloudflare 提供的 `CF-Connecting-IP` 併入 `X-Forwarded-For` 轉發給後端,且同步把 `TRUST_PROXY_HOPS` 加 1,後端會把所有使用者都判斷成同一個來源(Cloudflare 的出口 IP),導致 `express-rate-limit` 的限流機制失準 —— 要嘛所有使用者共用同一份限流額度,要嘛失去個別限流保護。

### 更新 Render 的 `APP_ORIGIN` 環境變數納入 Worker 網址

`requireTrustedMutationOrigin` 會拒絕不在白名單內的 Origin。使用者改用 Worker 網址存取後,瀏覽器對寫入端點發出請求時夾帶的 `Origin` header 會是 Worker 的網址,而非原本的 Render 網址。若不更新 `APP_ORIGIN` 白名單,所有建立/編輯/刪除連結、解鎖密碼連結的寫入操作都會被直接拒絕。

### Loading 畫面視覺採方案 B:手動複製核心數值 + 註解互相標註,不建立共用常數檔

考慮過的替代方案:建立 `shared/loading-theme.js`,讓 `worker.js`(wrangler/esbuild 打包)與 `LoadingScreen.vue`(Vite 打包)共同 import 同一份顏色/動畫秒數常數。此方案能杜絕視覺 drift,但代價是要在兩套完全獨立、各自演進的建置工具之間建立跨資料夾的共用模組路徑。這條路徑會因為與 loading 畫面無關的變動(例如資料夾重構、其中一方建置工具版本升級、`wrangler dev` 與 `wrangler deploy` 的模組解析行為不一致)而在無預警的情況下失效,且失效時是建置層級報錯(部署失敗),難以排查根源,還會連帶擋住當下想部署的不相干改動。

相較之下,方案 B 的失敗模式是視覺層級的顏色/動畫不一致,肉眼容易發現、修復成本是幾秒鐘等級,且不需要額外搭建置基礎設施(workspace 設定、CI 建置檢查等)來防範。對這個專案規模(個人維護、loading 畫面設計改動頻率趨近於零),方案 B 的風險投報比更划算。

具體做法:在 `cloudflare-proxy/worker.js` 的 loading HTML 樣式區塊、以及 `client/src/components/LoadingScreen.vue` 的 `<style>` 區塊,各自加上註解,標明對方檔案路徑與需保持同步的具體數值(背景色 `#fdfdfc`、圓點色 `#e8a83c`、環繞動畫週期 2s)。

### 偵測後端是否真的準備好,不只依賴逾時判斷

實作過程中透過真實測試發現:Render 的冷啟動行為並非單一固定模式。直接對後端連續 curl 測試觀察到,某次嘗試整整 6 秒沒有收到任何位元組(符合逾時假設),但另一次透過瀏覽器經過 Worker 訪問時,Render 很快就回應了,只是回應內容是 Render 自己品牌的「WAKING UP」佔位頁面,不是真正的 TinyHop 應用程式 —— 這個情況完全不會觸發 `AbortController` 逾時,因為它根本沒有逾時,只是回應內容不對。

第一次嘗試改用「比對 Render 佔位頁面的特徵字串(`SERVICE WAKING UP`、`APPLICATION LOADING`)」來偵測,實測仍然失敗:該頁面上的時間戳記會即時跳動更新,代表這些文字是瀏覽器載入後由 JavaScript 動態畫出來的,不在伺服器回傳的原始 HTML 裡,Worker 讀不到 JS 執行後才產生的內容,比對永遠不會命中。

最終做法反過來:不去猜測 Render 佔位頁面長什麼樣子(不透明、可能隨時改版),而是**檢查回應內容是不是真的是 TinyHop 自己的 App**——確認 HTML 內容含有 `<title>TinyHop</title>`(App 自己的 `index.html` 一定會有的固定標記)。只要對 HTML 類型的回應檢查不到這個標記,一律視為「後端還沒準備好」,回傳我們自己的 loading 頁面,不管對方實際回傳的是什麼內容。這是在逾時判斷之外新增的第二道判斷,兩者任一成立都會觸發我們自己的 loading 頁面。

### Loading 畫面改用背景輪詢重試,不用整頁重新整理

原本用 `<meta http-equiv="refresh" content="5">` 讓瀏覽器每 5 秒整頁重新載入一次。實際使用後發現體驗不佳:每次觸發都是整頁 hard reload,畫面會明顯閃一下、卡一下,使用者反映感覺像 lag,不流暢。

改用背景輪詢:loading 頁面內嵌一段 JavaScript,每 2 秒用 `fetch` 打自己這個網址一次,不做整頁導航;檢查回應內容裡有沒有我們自己 loading 頁面專屬的標記 `<meta name="tinyhop-wake-proxy" content="loading" />`——**還在**代表拿到的還是我們自己的 loading 頁面,繼續等;**不在**了才代表這次拿到的是真正的後端內容,這時才呼叫 `location.reload()` 做唯一一次真正的整頁重新整理。這個標記是我們自己 loading 頁面專屬的,不會跟後端真正的 `<title>TinyHop</title>` 混淆(兩者標題文字剛好相同,不能拿來當作前端判斷依據,只能用這個額外標記區分)。spinner 動畫在等待期間持續播放不中斷,只有真正拿到內容時才會整頁刷新一次。

### UptimeRobot 直接 ping Render 後端網址,不 ping Worker 網址

讓「降低冷啟動發生機率」(UptimeRobot 的職責)與「冷啟動發生時的使用者體驗保障」(Worker 的職責)分離、互不耦合。兩者任一失效都不影響另一者運作,邏輯上也更直觀:keep-alive 直接對它要保護的目標(Render)生效,不需要繞過 Worker 這層額外邏輯。

## Implementation Contract

**Behavior**:

- 訪問 Worker 網址時,若 Render 後端在逾時門檻(3-5 秒)內回應,使用者收到與直接訪問 Render 完全相同的內容(狀態碼、headers、body,包含 Set-Cookie)。
- 訪問 Worker 網址時,若 Render 後端在逾時門檻內未回應,**或**回應內容是 Render 自己的冷啟動佔位頁面(HTML 內容含 `SERVICE WAKING UP` 或 `APPLICATION LOADING` 字樣),使用者收到自訂 loading HTML(視覺對照 `LoadingScreen.vue`),頁面內建 `<meta http-equiv="refresh" content="5">`,5 秒後自動重新請求同一個網址。
- 透過 Worker 網址送出的任何請求,Render 後端收到的 `X-Forwarded-For` header 鏈中包含真實使用者 IP(來源於原始請求的 `CF-Connecting-IP` header)。

**Interface / data shape**:

- `cloudflare-proxy/worker.js`:匯出符合 Cloudflare Workers fetch handler 介面的模組(`export default { async fetch(request) { ... } }`)
- `cloudflare-proxy/wrangler.toml`:定義 Worker 名稱、進入點(`main = "worker.js"`)與 `compatibility_date`

**Failure modes**:

- 後端逾時未回應:靜默回傳 loading HTML(HTTP 200,非錯誤頁),對使用者呈現為「等待中」而非「故障」
- Worker 對後端的 fetch 呼叫本身拋出例外(網路層級失敗,非逾時):視同逾時情況處理,回傳相同的 loading HTML,不讓例外外洩成瀏覽器看到的錯誤畫面

**Acceptance criteria**:

1. 手動將 Render 服務從後台 suspend(或等待自然休眠)後訪問 Worker 網址,應先看到自訂 loading 畫面,5 秒後自動重試,最終成功載入正常頁面
2. 透過 Worker 網址建立一筆短網址,回應應為成功(非 Origin 拒絕的錯誤),驗證 `APP_ORIGIN` 已正確更新且生效
3. 建立連結後重新整理頁面,「我的連結」列表仍顯示該筆連結,驗證擁有者 cookie 已透過 proxy 正確雙向轉發
4. Render 後端醒著時,透過 Worker 網址訪問的回應時間應與直接訪問 `tinyhop.onrender.com` 相近,不應有明顯的額外延遲

**Scope boundaries**:

- In scope:`cloudflare-proxy/` 目錄下新增的 Worker 程式碼與部署設定;`client/src/components/LoadingScreen.vue` 新增同步提醒註解;Render 環境變數(`APP_ORIGIN`、`TRUST_PROXY_HOPS`)的更新指引
- Out of scope:修改 `server/`、`client/` 既有業務邏輯程式碼;封鎖 `tinyhop.onrender.com` 直接存取;建立跨建置工具的共用常數檔;自動化測試 Worker 行為;UptimeRobot 帳號設定(使用者已於 UptimeRobot 後台自行完成,不屬於本次程式碼變更範圍)

## Risks / Trade-offs

- [風險] 使用者透過舊網址 `tinyhop.onrender.com` 直接存取,完全繞過 Worker 保護,冷啟動時仍會看到 Render 原始佔位畫面 → [緩解] 已知並接受此限制,不額外加驗證機制;若未來造成實際困擾,可另立變更讓 Render 只接受帶有 Worker 已知密鑰的請求,不在本次範圍內處理
- [風險] Loading 畫面視覺數值以手動複製 + 註解方式維護,未來若修改其中一處卻忘記同步更新另一處,兩個畫面會出現顏色/動畫不一致 → [緩解] 註解明確標註對方檔案路徑與需同步的具體數值;此為視覺層級問題,肉眼可見、修復成本低,不影響功能正確性
- [風險] 逾時門檻(3-5 秒)若設定不當,可能在後端明明醒著時仍被誤判為冷啟動,不必要地顯示 loading 畫面 → [緩解] 部署後以後端醒著的正常狀態實測回應時間,校準門檻至略高於實測值
- [風險] Render 免費方案每月 750 小時額度,若帳號下有其他免費服務同時保持喚醒,可能提前用罄 → [緩解] 已與使用者確認 TinyHop 為帳號下唯一保持喚醒的免費服務;此風險屬於帳號層級的資源規劃,不在本次程式碼變更可控範圍內

## Migration Plan

1. 部署 `cloudflare-proxy/worker.js` 到 Cloudflare Workers,取得新的 `*.workers.dev` 網址
2. 更新 Render 環境變數(`APP_ORIGIN` 加入 Worker 新網址、`TRUST_PROXY_HOPS` 加 1),觸發 Render 重新部署使設定生效
3. 依 Implementation Contract 的 Acceptance Criteria 逐項手動驗證
4. 驗證通過後,以後對外分享的連結一律改用 Worker 新網址
5. **Rollback**:若驗證失敗或發現重大問題,直接停止使用 Worker 網址、恢復分享舊有的 `tinyhop.onrender.com` 網址即可。不需要回退 Render 端的環境變數 —— `APP_ORIGIN` 多一個允許來源、`TRUST_PROXY_HOPS` 多信任一層,兩者都是向後相容的變更,即使 Worker 不再被使用也不影響舊網址的既有行為
