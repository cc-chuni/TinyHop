## Context

目前 `ShortLink` 沒有任何點擊或轉址次數欄位。無密碼連結的公開轉址（`GET /:alias`）與密碼連結驗證成功（`unlock()`）是兩個各自獨立、代表「使用者成功抵達目的地」的時機；僅檢查是否需要密碼的 `GET /api/public/links/:alias` 只是解析狀態，不代表轉址已發生。

## Goals / Non-Goals

**Goals:**

- 只在使用者實際抵達目的地時才增加累計點擊數。
- 使用資料庫原子操作累加，避免併發流量下計數遺失。
- Owner 列表顯示每個連結的累計點擊數。

**Non-Goals:**

- 不記錄唯一訪客、來源、裝置、地區或機器人過濾。
- 不建立分析儀表板或趨勢圖表。
- 不變更公開解析端點（`GET /api/public/links/:alias`）的回應內容。
- 不追溯計算既有連結在此變更前的歷史點擊。

## Decisions

### Increment only at the two success points, not inside resolvePublic()

`resolvePublic()` 被三個呼叫點共用：檢查密碼需求、直接轉址、密碼驗證。把累加放在共用函式裡會讓「檢查」也被誤算一次。改為只在 `public-links.js` 的無密碼 302 轉址、以及 `link-service.js` 的 `unlock()` 成功回傳目的網址這兩個呼叫點，各自呼叫一次原子累加。

### Atomic increment via Prisma increment operator

使用 Prisma 的原子數值運算，而不是先讀出目前數字再寫回去，避免併發轉址時發生讀取後覆寫造成的計數遺失。

### clickCount only in the owner-facing list shape

`toSafeLink()` 新增 `clickCount` 欄位，`resolvePublic()` 選取的欄位維持不變（`alias`、`originalUrl`、`passwordHash`），確保公開解析端點不會意外洩漏這個管理資料。

## Implementation Contract

- **Behavior**：每次無密碼連結成功 302 轉址、或密碼連結驗證成功回傳目的網址時，該連結的 `clickCount` 在資料庫中原子加一；僅檢查是否需要密碼、密碼錯誤、或連結不可用時不會增加。
- **Interface / data shape**：`toSafeLink()` 回傳物件新增 `clickCount: number` 欄位；`GET /api/links` 與 `POST /api/links` 回應皆含此欄位。`GET /api/public/links/:alias`、`POST /api/public/links/:alias/unlock` 回應不新增此欄位。
- **Failure modes**：累加操作失敗不應阻擋轉址或密碼驗證本身完成；轉址與解鎖的使用者體驗優先於計數更新，累加失敗不對使用者顯示錯誤。
- **Acceptance criteria**：
  - 新增測試確認成功轉址後，該連結 `clickCount` 增加為 1。
  - 新增測試確認密碼驗證成功後 `clickCount` 加一，密碼錯誤時 `clickCount` 不變。
  - 新增測試確認僅檢查密碼需求的請求不會使 `clickCount` 改變。
  - 更新既有列表測試斷言，確認回應包含 `clickCount` 欄位。
  - 手動驗證：建立連結、成功轉址一次、回到列表確認點擊數顯示為 1。
- **Scope boundaries**：只在本文件列出的兩個成功時機累加；不擴充唯一訪客、分析儀表板或既有連結的歷史回溯計算。

## Risks / Trade-offs

- [高併發下多個轉址請求同時寫入同一列] → 使用 Prisma 原子累加運算，由資料庫層保證原子性，不會遺失更新。
- [累加時機放錯導致「檢查」也被誤算] → 明確只在兩個成功時機呼叫，並以自動化測試覆蓋「檢查不算」的情境。
- [新增欄位涉及 schema 變更] → 採 additive migration，套用預設值，對既有資料無破壞性影響。

## Migration Plan

新增一筆 additive Prisma migration，為 `ShortLink` 加上 `clickCount` 欄位並設定預設值 0；既有資料列套用預設值，不需要資料回填。部署時執行既有的 migration deploy 流程，與現行流程一致。回退時只需回復前一版本程式碼；因為是 additive 欄位，不需要額外的資料還原步驟。

## Open Questions

(none)
