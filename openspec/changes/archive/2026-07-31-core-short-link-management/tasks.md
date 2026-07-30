## 1. 執行環境與資料持久化基礎

- [x] 1.1 Establish **Use one same-origin Express application with a Vue client** by adding the Express runtime, Vue history fallback, fixed-route ordering, Vite development proxy, environment validation, and unified start/build scripts; verify with server smoke tests plus `npm run build` and a manual check that `/`, `/links`, and `/api` are routed correctly.

  中文摘要：已建立同源 Express + Vue 執行骨架、Vue history fallback、固定路由順序、Vite proxy、環境驗證與統一指令；已由 server smoke tests 與 `npm run build` 驗證。

- [x] 1.2 建立 Prisma owner/link schema（**Persist anonymous ownership with a hashed browser token**、**Model retired aliases as irreversible soft deletion**）：包含 1:N 關聯、全域唯一 alias、Restrict owner deletion、timestamps、`expiresAt`、`deletedAt` 與列表索引；以 `prisma validate`、實際套用 PostgreSQL migration 及 constraint tests 驗證。

## 2. 輸入驗證與匿名所有權

- [x] 2.1 使用 Zod 建立 API request/query schemas（**Validate aliases and destinations at the API boundary**），涵蓋目的網址、alias 正規化與保留字、備註、密碼、狀態、搜尋、頁碼與每頁筆數；以大小寫正規化、錯誤 URL、密碼規則及分頁邊界的參數化 unit tests 驗證。
- [x] 2.2 完成「第一次成功建立才以 transaction 建立 owner」與安全 Token Cookie（**Anonymous owner is created transactionally**、**Owner credentials are protected**）；以首次建立成功、失敗 rollback、空列表、不洩漏明文 Token 及 Cookie flags integration tests 驗證。
- [x] 2.3 完成 owner-scoped 授權、365 天管理操作滑動續期與跨站 mutation 防護（**Management authorization is owner-scoped**、**Ownership uses sliding expiry**、**Management mutations resist cross-site requests**）；以 owner 隔離、期限續期、公開點擊不續期、缺少 Token 與不可信 Origin tests 驗證。

## 3. 短網址管理 API

- [x] 3.1 完成建立短網址、alias 規則與自動產生、密碼雜湊及最終備註保存（**Owner can create a short link**、**Aliases follow one canonical format**、**System can generate an alias**、**Passwords and notes are stored safely**）；包含最多 5 次碰撞重試、資料庫唯一限制與完整 UTM query 保存，並以 creation service/API tests 驗證。
- [x] 3.2 完成限定 owner 的列表、搜尋、啟用狀態篩選、穩定排序與頁碼 metadata（**Owner can list owned links**、**Keep management endpoints owner-scoped and response shapes uniform**）；預設每頁 20、最多 100，對外 DTO 不含 hash，並以 multi-owner seeded API tests 驗證。
- [x] 3.3 完成獨立的啟停與退役式刪除 endpoints 及統一 JSON envelope（**Owner can change activation status**、**Owner can retire a link**、**API responses use a uniform envelope**）；以狀態轉換、重複刪除、跨 owner、alias 重用與回應格式 tests 驗證。

## 4. 公開轉址與 Metadata 安全

- [x] 4.1 完成無密碼直接轉址與不可區分的不存在／停用／刪除狀態（**Active unprotected links redirect**、**Unavailable states are indistinguishable**、**Public access does not expose management data**、**Resolve public links without disclosing internal state**）；以完整 query redirect 及相同 `404 LINK_UNAVAILABLE` integration tests 驗證。
- [x] 4.2 完成密碼驗證與嘗試次數限制（**Protected links require password verification**、**Password attempts are rate limited**），保留 `/:alias` 並只在成功時回傳 destination；以正確／錯誤密碼、頁面 routing、rate limit 與敏感資料 tests 驗證。
- [x] 4.3 完成具 SSRF 防護及資源上限的 Metadata fetcher（**Retrieve page metadata through an SSRF-resistant service**、**Owner can retrieve metadata for note assistance**、**Metadata retrieval prevents SSRF**、**Metadata resource usage is bounded**）；以 mocked DNS/HTTP 驗證安全 HTML、私人 IP、redirect-to-private、timeout、size、content-type、redirect count、不執行 script 及 rate limit。

## 5. Vue 使用流程與核准設計

- [x] 5.1 依核准設計完成共用導覽、首頁、建立表單與 UTM 預覽；使用者能正規化／驗證輸入、取得可編輯備註、提交並看到欄位或 server feedback。以 Vue component tests 與 `docs/design/01-home.png`、`docs/design/03-create-link.png` 的桌機／手機 Playwright screenshots 驗證。
- [x] 5.2 完成列表頁後端頁碼分頁（**Implement page-number pagination in the list interface**）、debounced 搜尋、篩選、複製、開啟、啟停、刪除確認、穩定 loading、空白與錯誤狀態；先更新 `docs/design/02-my-links.png`，再以 component tests、responsive screenshots 與互動 checks 驗證。
- [x] 5.3 完成公開密碼、轉址過渡與不可用頁，保留原 alias URL 且不顯示管理導覽；以 `location.assign`、錯誤密碼、共用不可用狀態及 `docs/design/04-password.png`、`05-redirecting.png`、`06-unavailable.png` responsive screenshots 驗證。

## 6. 整合、Migration 與文件

- [x] 6.1 執行 **Migration 計畫**並驗證完整**實作契約**，包含**介面與資料形狀**、**失敗模式**、**驗收條件**與**範圍邊界**；完成 production migration、前後端 tests、production build、本機建立至轉址流程與 Render smoke-test checklist，並在 README 記錄風險、設定、匿名所有權限制、API、測試與 rollback，不擴張登入、復原、編輯、alias 重用或分析功能。

## 設計決策對照

- **使用同源 Express 應用程式提供 Vue 前端**：Task 1.1。
- **以雜湊瀏覽器 Token 保存匿名所有權**：Task 1.2、2.2、2.3。
- **以不可逆軟刪除永久保留 alias**：Task 1.2、3.3。
- **在 API 邊界驗證 alias 與目的網址**：Task 2.1、3.1。
- **管理 API 限定所有者並統一回應格式**：Task 2.3、3.2、3.3。
- **公開解析不洩漏內部狀態**：Task 4.1、4.2。
- **使用 SSRF 防護服務取得網頁資訊**：Task 4.3。
- **列表使用後端頁碼分頁**：Task 3.2、5.2。
- **使用者可觀察行為**：Task 3.1 至 5.3，最終由 Task 6.1 端到端驗收。
