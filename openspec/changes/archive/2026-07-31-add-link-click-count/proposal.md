## Why

「點擊數的價值與實作優先級」已定案為核心流程完成後的加分功能：讓無法查看目的網站 GA4 的使用者，也能透過 TinyHop 自己的成功轉址總次數得到基本成效回饋。核心功能與兩項安全強化都已完成，現在時間允許實作這項加分功能。

## What Changes

- `ShortLink` 新增 `clickCount` 欄位，預設為 0。
- 無密碼連結成功 302 轉址時，以資料庫原子操作將該連結的 clickCount 加一。
- 密碼連結驗證成功、回傳目的網址時，以資料庫原子操作將該連結的 clickCount 加一。
- 僅檢查是否需要密碼的公開解析端點（不轉址、不代表使用者已抵達目的地）不增加點擊數。
- 管理端列表回應新增每個連結的累計點擊數；公開解析端點不回傳此欄位。
- 「我的短網址」列表新增「點擊數」欄位顯示。

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `public-link-resolution`: 無密碼連結成功轉址與密碼連結驗證成功時，以資料庫原子操作增加該連結的累計點擊數。
- `short-link-management`: Owner 列表回應新增每個連結的累計點擊數欄位。

## Impact

- Affected specs: `public-link-resolution`, `short-link-management`
- Affected code:
  - Modified: `prisma/schema.prisma`
  - Modified: `server/src/services/link-service.js`
  - Modified: `server/src/routes/public-links.js`
  - Modified: `server/tests/link-service.test.js`
  - Modified: `server/tests/public-resolution.integration.test.js`
  - Modified: `server/tests/password-unlock.integration.test.js`
  - Modified: `server/tests/link-list.integration.test.js`
  - Modified: `client/src/views/LinksView.vue`
  - New: `prisma/migrations/`（新增一筆 additive migration，加入 clickCount 欄位）
