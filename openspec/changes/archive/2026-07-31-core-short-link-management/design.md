## 背景

TinyHop 已有確認過的產品範圍、Vue/Vite 基礎、Prisma PostgreSQL datasource 與設計稿，但尚未具備縮網址執行功能。本次變更橫跨 Vue UI、Express REST API、Prisma 持久化、匿名授權、公開轉址及受控的伺服器對外請求。主要使用者是匿名短網址管理者、公開訪客，以及需要驗證完整流程的面試官。

## 目標與不實作範圍

**目標：**

- 完成可持久保存的建立、列表、搜尋、篩選、分頁、啟停、刪除與公開轉址流程。
- 不建立帳號系統，仍能讓瀏覽器管理自己的資料。
- 完整保留目的網址 query 與 UTM，UTM 解析只作 UI 提示。
- 讓密碼、停用、刪除及不存在等公開狀態安全且可測試。
- 明確定義 Vue 與 Express 的資料及錯誤契約。

**不實作：**

- 註冊登入、跨裝置復原、Recovery Key 或平台管理後台。
- 編輯既有連結、恢復已刪除連結或重新使用已退役 alias。
- 點擊數、唯一訪客、GA4 報表或分析儀表板。
- 將 UTM、取得的 metadata、明文 owner token 或明文密碼另存為資料庫欄位。

## 技術決策

### 使用同源 Express 應用程式提供 Vue 前端

Express 提供 `/api` REST endpoints、公開 alias 解析及建置後 Vue 靜態檔；開發環境由 Vite proxy API。單一 Render Web Service 能降低 Cookie、CORS 與部署複雜度。`api`、`links`、`unlock`、`redirecting`、`unavailable`、`admin`、`login` 為保留路由，必須先於 `/:alias` catch-all 註冊。

### 以雜湊瀏覽器 Token 保存匿名所有權

`AnonymousOwner 1:N ShortLink`。瀏覽器第一次成功建立連結時，owner 與 link 在同一 transaction 建立；Cookie 保存高熵 Token，資料庫只保存 Hash。Cookie 使用 HttpOnly、SameSite=Lax，production 加上 Secure。單純開啟空列表不建立 owner。

Cookie 與 `expiresAt` 採 365 天滑動期限，只有成功的管理讀取或變更才續期；公開點擊不續期。期限屆滿只失去管理權，不刪除連結或釋放 alias。

### 以不可逆軟刪除永久保留 alias

`ShortLink` 保存內部 `id`、唯一小寫 `alias`、`originalUrl`、可選備註、可選 `passwordHash`、`isActive`、timestamps、`deletedAt` 與 `ownerId`。刪除會設定 `deletedAt` 並停用，列表與公開解析都排除該資料，但 alias 永久保留，避免舊 Email、QR Code 或印刷品被新申請者接管。

### 在 API 邊界驗證 alias 與目的網址

Zod 驗證 request body 與 query。alias 轉小寫，只能包含 `a-z`、`0-9`、`-`，長度 3–40，不可開頭／結尾為 `-`、不可連續 `--`、不可使用保留路由。自動 alias 為 7 位小寫英數，碰撞最多重試 5 次，最後由資料庫 unique constraint 保證。

目的網址必須是最長 4096 字元的絕對 HTTP/HTTPS URL，完整保存 query 與 UTM。UTM 僅在前端動態解析預覽，不重複存進資料庫。

### 管理 API 限定所有者並統一回應格式

管理 API 使用內部 `id`，每次讀寫都同時限制 `ownerId`。列表支援 `search`、`status`、`page`、`pageSize`，預設每頁 20，最多 100；搜尋涵蓋 alias、目的網址與備註。狀態使用 `PATCH /api/links/:id/status`，刪除使用 `DELETE /api/links/:id`。

成功 JSON 為 `{ "data": ... }`；失敗為 `{ "error": { "code": "...", "message": "...", "fields"?: {...} } }`。

### 公開解析不洩漏內部狀態

啟用且無密碼的 `GET /:alias` 直接 redirect。啟用且有密碼時，保留瀏覽器原本 `/:alias`，顯示 Vue 密碼頁；驗證成功只回傳目的網址，再由 `location.assign` 前往。

不存在、停用與已刪除連結都使用相同的 `404 LINK_UNAVAILABLE` 與不可用畫面。密碼錯誤有明確錯誤並套用 rate limit；本次不建立 unlock Cookie。

### 使用 SSRF 防護服務取得網頁資訊

Metadata API 只回傳遠端 HTML 的 title 與 description，使用者仍能編輯最後的 note，且只保存 note。服務必須限制 HTTP/HTTPS、阻擋 loopback/private/link-local IP、每次 redirect 重新驗證、限制 redirect 次數、timeout、response size 與 HTML content-type，不執行 JavaScript並套用 rate limit。失敗不能阻止手動填寫備註或建立連結。

### 列表使用後端頁碼分頁

API 回傳 items 與 `page`、`pageSize`、`totalItems`、`totalPages`。搜尋與狀態篩選會回到第 1 頁，搜尋輸入 debounce；換頁時維持表格尺寸並顯示 loading。桌機與手機規則依 `docs/design/README.md`，列表實作前先更新 `docs/design/02-my-links.png`。

## 實作契約

### 使用者可觀察行為

- 不登入也能建立第一筆連結，之後只能管理綁定目前 Cookie 的資料。
- 建立支援目的網址、可選 alias、備註、密碼與啟用狀態；未填 alias 時自動產生。
- 列表支援搜尋、狀態篩選、頁碼、複製、開啟、啟停與不可逆刪除。
- 公開訪客會被直接轉址、要求密碼，或看到不洩漏原因的共用不可用狀態。
- Metadata 只協助備註，不是建立連結的必要條件。

### 介面與資料形狀

- 管理：`GET /api/links`、`POST /api/links`、`PATCH /api/links/:id/status`、`DELETE /api/links/:id`。
- 公開：`GET /:alias`、`POST /api/public/links/:alias/unlock`；若 Vue routing 需要，可新增不洩漏內部狀態的唯讀 resolver。
- Metadata：`POST /api/metadata`，成功回傳 `{ data: { title, description } }`。
- 對外 DTO 不得包含 owner token hash 或 password hash。
- Prisma migration 建立兩個 model、1:N foreign key、alias unique、owner list indexes，owner 刪除採 Restrict。

### 失敗模式

- 輸入或 query 錯誤：`400 VALIDATION_ERROR`，必要時附欄位資訊。
- alias 已存在或保留：`409 ALIAS_UNAVAILABLE`，不得留下部分資料。
- owner 缺少、失效或過期：`401 OWNER_AUTH_REQUIRED`；存取其他 owner 的 id：`404 LINK_NOT_FOUND`。
- 公開 alias 不存在、停用或刪除：統一 `404 LINK_UNAVAILABLE`。
- 密碼錯誤：`401 INVALID_LINK_PASSWORD`；超過次數：`429 RATE_LIMITED`。
- Metadata 安全拒絕、timeout、非 HTML 或過大：穩定錯誤格式，建立表單仍可手動操作。

### 驗收條件

- API tests 涵蓋 alias 邊界、URL、owner 隔離與續期、transaction、分頁、狀態、軟刪除、公開狀態遮蔽、密碼及 SSRF。
- Vue tests 涵蓋表單與 UTM、列表載入／空白／錯誤／分頁、刪除確認及公開頁。
- Prisma validate、production build、自動測試與本機建立至轉址流程全部通過。

### 範圍邊界

包含核心資料、API、管理 UI、公開頁、metadata、測試與文件；不包含登入、Recovery Key、編輯、alias 復原／重用及點擊分析。

## 風險與取捨

- [清除 Cookie 或期限屆滿會永久失去管理權] → UI 與 README 說明限制；連結與 alias 仍保留以保障訪客。
- [Alias catch-all 遮蔽應用路由] → 保留固定名稱並在 `/:alias` 前註冊。
- [Cookie mutation 遭跨站請求] → SameSite=Lax、檢查 mutation Origin、只接受 JSON、避免寬鬆 credentialed CORS。
- [Metadata 觸及內部網路] → 每次 request/redirect 驗證 DNS/IP，限制 timeout、size、type 與 rate。
- [軟刪除資料持續增加] → 資料保持最小，接受它作為永久保留 alias 的安全成本。
- [單一服務耦合前後端發布] → 模組與環境設定保持分離，保留日後拆分能力。

## Migration 計畫

1. 建立 Prisma models，將 migration 套用到本機 PostgreSQL 並驗證。
2. 先完成 API/service tests 與 server 行為，再串接 Vue。
3. 更新列表分頁設計、完成 UI 並跑完整測試與 build。
4. 將 migration 套用至 Render PostgreSQL、部署同源服務並 smoke test。
5. 若需 rollback，先回退應用程式版本；初始 schema 為 additive，保留資料表，僅透過另一個經審核 migration 移除。

## 尚待部署時確認

- Production Cookie 名稱與 Render hostname 由環境設定提供。
