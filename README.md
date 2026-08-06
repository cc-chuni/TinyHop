# TinyHop

![TinyHop 首頁](docs/screenshots/home.png)

TinyHop 是一個縮網址服務網站。匿名使用者不需註冊即可建立及管理自己的短網址；公開訪客則會被直接轉址、要求輸入密碼，或看到不洩漏內部狀態的共用不可用頁。

TinyHop網站：[https://tinyhop.t-w.workers.dev/](https://tinyhop.t-w.workers.dev/)


## 功能

- 建立自訂或系統自動產生的短碼
- 以匿名 HttpOnly Cookie 管理目前瀏覽器建立的短網址
- 搜尋、啟用狀態篩選及後端頁碼分頁
- 複製、開啟、啟用／停用及不可逆刪除
- 密碼保護與公開密碼驗證
- 每組短網址的累計點擊數統計（成功轉址與密碼解鎖都會計入）
- 完整保留目的網址 query，並在建立頁預覽 UTM 活動參數
- 安全取得目的頁面的標題與描述，作為可編輯備註
- 不存在、停用及刪除連結共用相同的不可用狀態

## 技術架構

- 前端：Vue 3、Vue Router、Vite、Tailwind CSS、Lucide
- 後端：Node.js、Express、Zod、REST API
- 資料：PostgreSQL、Prisma ORM、Prisma Migrate
- 測試：Vitest、Vue Test Utils、Supertest
- 部署：單一 Render Web Service 提供 API 與 Vue 靜態檔，搭配 Render PostgreSQL；前方由 Cloudflare Worker reverse proxy 作為對外入口，緩解免費方案冷啟動

前後端採同源部署，降低 Cookie、CORS 與環境設定複雜度。開發環境由 Vite 將 `/api` 代理至 Express，production 則由 Express 提供 `client/dist`。

## 專案結構

```text
TinyHop/
├── client/              # Vue 介面、路由與 component tests
├── server/              # Express routes、services、middleware 與 API tests
├── prisma/              # Prisma schema 與 migrations
├── docs/design/         # 核准 UI 與響應式實作規則
├── docs/screenshots/    # README 用的目前畫面截圖
├── docs/AI_USAGE.md     # 經確認的公開 AI 協作紀錄
├── openspec/            # Spectra 規格與變更文件
└── .env.example         # 不含密鑰的環境變數範例
```

## 本機開發

### 需求

- Node.js 20+
- npm
- 可連線的 PostgreSQL

### 安裝與設定

```bash
npm install
npm --prefix client install
cp .env.example .env
```

設定 `.env`：

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/tinyhop?schema=public"
NODE_ENV="development"
PORT=3000
TRUST_PROXY_HOPS=0
APP_ORIGIN="http://localhost:5173,http://localhost:3000"
OWNER_COOKIE_NAME="tinyhop_owner"
```

套用 migration 並啟動前後端：

```bash
npx prisma migrate deploy
npm run dev
```

- Vue：`http://localhost:5173`
- Express：`http://localhost:3000`
- Health check：`GET http://localhost:3000/api/health`

## 常用指令

```bash
npm run dev                 # 同時啟動 Express 與 Vite
npm test                    # server 與 Vue 自動測試
npm run build               # 建立 Vue production bundle
npm run prisma:validate     # 驗證 Prisma schema
npm run check               # tests、build、Prisma validate
npx prisma migrate deploy   # 套用已提交的 migration
```

## API

成功回應統一使用 `{ "data": ... }`，錯誤回應使用 `{ "error": { "code", "message", "fields"? } }`。

| Method | Path | 用途 |
| --- | --- | --- |
| `GET` | `/api/health` | 服務健康檢查 |
| `GET` | `/api/links` | 取得目前匿名 owner 的列表、搜尋、篩選與分頁 |
| `POST` | `/api/links` | 建立短網址；第一次成功建立時一併建立匿名 owner |
| `PATCH` | `/api/links/:id/status` | 啟用或停用 owner 自己的短網址 |
| `DELETE` | `/api/links/:id` | 不可逆退役 owner 自己的短網址 |
| `POST` | `/api/metadata` | 暫時取得 HTML title 與 description |
| `GET` | `/api/public/links/:alias` | 取得不含敏感資料的公開解析狀態 |
| `POST` | `/api/public/links/:alias/unlock` | 驗證受密碼保護的短網址 |
| `GET` | `/:alias` | 無密碼時直接 302；有密碼時顯示 Vue 驗證頁 |

列表 query：`search`、`status=all|active|inactive`、`page`、`pageSize`。預設每頁 20 筆，最多 100 筆。

## 匿名所有權與安全限制

瀏覽器保存高熵 owner Token 的 HttpOnly Cookie；資料庫只保存 SHA-256 hash。Cookie 使用 `SameSite=Lax`，production 加上 `Secure`。管理權採 365 天滑動期限，成功讀取列表或執行管理操作時續期，公開點擊不會續期。

這是為了在面試題範圍內避免加入完整帳號系統的取捨，因此有以下限制：

- 清除 Cookie、Cookie 到期或更換裝置後，無法復原原本的管理權。
- 管理權失效不會刪除短網址，也不會釋放 alias。
- 刪除採軟刪除且不可恢復；alias 永久保留，避免舊 Email、QR Code 或印刷品被新使用者接管。
- 不實作登入、Recovery Key、既有連結編輯、alias 重用、點擊分析或 GA4 報表。

其他防護包含 Zod 輸入驗證、owner-scoped 查詢、密碼與 Token 雜湊、可信 Origin 與 JSON mutation 檢查、建立短網址（20 次/15 分鐘）、密碼解鎖（5 次/15 分鐘）及 metadata（10 次/分鐘）rate limit。Metadata 服務會限制 HTTP/HTTPS、阻擋私有／loopback／link-local IP，並把實際連線固定到已驗證的公開 IP；每次 redirect 都會重新解析、檢查與固定連線。服務同時限制逾時、回應大小、HTML 類型與轉址次數，且不執行遠端 JavaScript。

## Render 部署

1. 在 Render 建立 PostgreSQL，保存其 External Database URL。
2. 建立連接此 GitHub repository 的 Web Service。
3. Build Command：`npm ci && npm --prefix client ci && npx prisma generate && npm run build`
4. Start Command：`npx prisma migrate deploy && npm start`
5. 設定環境變數：
   - `DATABASE_URL`：Render PostgreSQL connection string
   - `NODE_ENV=production`
   - `TRUST_PROXY_HOPS=1`：Render Web Service 前方的一層受信任反向代理
   - `APP_ORIGIN=https://<your-service>.onrender.com`
   - `OWNER_COOKIE_NAME=tinyhop_owner`
6. 部署後依下方清單執行 smoke test。

請勿將 `.env`、資料庫連線字串、Cookie Token 或任何真實密鑰提交到 Git。

## Cloudflare Worker Wake Proxy

Render 免費方案閒置約 15 分鐘後會休眠，下次請求需 30-60 秒冷啟動。TinyHop 目前在 Render 前方加了一層 Cloudflare Worker reverse proxy 緩解這個問題，對外網址也已改用 Worker 提供的網址（見上方連結）。部署方式：

1. 在 Cloudflare 建立 Worker，部署 [`cloudflare-proxy/worker.js`](cloudflare-proxy/worker.js)，取得 `*.workers.dev` 網址（目前使用：[https://tinyhop.t-w.workers.dev/](https://tinyhop.t-w.workers.dev/)）
2. 回 Render 更新環境變數：
   - `APP_ORIGIN`：加入 Worker 網址，例如 `https://<your-service>.onrender.com,https://<your-worker>.workers.dev`
   - `TRUST_PROXY_HOPS`：在上方基本設定的 `1` 之上再 `+1`（Worker 對後端來說多了一層轉發）
3. 目前搭配 UptimeRobot 每 5 分鐘 ping Render 後端網址（不是 Worker 網址），降低休眠發生機率

加了這層 proxy 後，後端醒著時完整透傳請求；後端還在冷啟動時，會顯示自訂 loading 畫面並在背景輪詢，直到準備好才整頁刷新一次。設計細節與取捨記錄於 [`openspec/changes/archive/2026-08-06-add-render-wake-proxy/design.md`](openspec/changes/archive/2026-08-06-add-render-wake-proxy/design.md)。

## 驗收與 Smoke Test

- [ ] `/api/health` 回傳 `200` 與 `{ data: { status: "ok" } }`
- [ ] 首頁、列表與建立頁重新整理後仍能開啟
- [ ] 建立自動 alias 與自訂 alias 均成功，重複 alias 顯示欄位錯誤
- [ ] 包含 UTM 的目的網址能預覽參數且轉址後 query 完整保留
- [ ] 關閉、刪除及不存在的 alias 顯示相同不可用頁
- [ ] 密碼錯誤不洩漏目的網址，正確密碼可前往目的地
- [ ] 第二個瀏覽器無法管理第一個瀏覽器建立的資料
- [ ] 桌機與手機沒有水平溢出或控制項重疊

## Migration 與 Rollback

部署只執行已提交的 `prisma/migrations/`，不在 production 使用 `prisma db push`。若應用程式部署失敗，先在 Render 回退到上一個可用版本；目前初始 schema 為 additive，因此保留資料表與資料。若未來必須移除或改寫欄位，應新增一個經審核、可備份資料的後續 migration，不直接修改已執行的 migration。

## AI 協作

本專案使用 Claude 與 Codex 協助需求分析、方案比較、UI、實作、測試與除錯。公開紀錄只收錄影響需求、範圍與工程決策的代表性對話，並清楚區分 AI 建議與最終人工判斷，詳見 [`docs/AI_USAGE.md`](docs/AI_USAGE.md)。
