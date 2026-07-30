## 為什麼要做

TinyHop 需要一條完整且可持久保存的縮網址流程：匿名瀏覽器能建立並管理自己的連結，公開訪客則能安全地使用短網址。產品範圍與 UI 已確認，因此實作前必須固定資料、API、安全性與驗證契約。

## 會改變什麼

- 使用高熵 HttpOnly Cookie 與伺服器端 Token Hash 建立綁定瀏覽器的匿名所有權。
- 持久保存短網址，支援自訂或自動 alias、網址與密碼驗證、備註、啟用狀態及退役式軟刪除。
- 提供限定所有者、可搜尋、可依狀態篩選並使用頁碼分頁的管理 API。
- 提供公開連結解析、密碼驗證、直接轉址及不洩漏內部狀態的共用不可用畫面。
- 解析並完整傳遞 UTM，不另外建立重複的 campaign 資料庫欄位。
- 提供具 SSRF 防護的伺服器端網頁資訊取得功能，協助填入可編輯備註。
- 補齊短網址列表的分頁與載入狀態設計規則。

## 能力範圍

### 新增能力

- `anonymous-link-ownership`：瀏覽器匿名所有權、滑動式期限與限定所有者的管理授權。
- `short-link-management`：短網址建立、驗證、列表、分頁、啟停與退役式軟刪除。
- `public-link-resolution`：公開 alias 解析、密碼驗證、轉址與不可區分的不可用狀態。
- `page-metadata-retrieval`：具 SSRF 防護的網頁標題及描述取得功能。

### 修改既有能力

（無）

## 影響範圍

- 受影響規格：`anonymous-link-ownership`、`short-link-management`、`public-link-resolution`、`page-metadata-retrieval`
- 新增：`server/src/app.js`、`server/src/routes/`、`server/src/services/`、`server/src/middleware/`、`server/src/validators/`、`server/src/utils/`、`server/tests/`、`prisma/migrations/`、`client/src/router/`、`client/src/views/`、`client/src/components/`、`client/src/services/`、`client/src/utils/`
- 修改：`package.json`、`package-lock.json`、`client/package.json`、`client/package-lock.json`、`client/vite.config.js`、`prisma/schema.prisma`、`docs/design/README.md`、`docs/design/02-my-links.png`、`README.md`
- 移除：`client/src/components/HelloWorld.vue`、`client/src/assets/vite.svg`、`client/src/assets/vue.svg`
- 外部系統：Render Web Service、Render PostgreSQL，以及轉址與網頁資訊取得所存取的公開 HTTP/HTTPS 網址。
