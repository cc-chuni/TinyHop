## Why

`POST /api/links` 是唯一沒有 rate limit 的公開可觸及端點：密碼解鎖與 metadata 擷取都已在先前的安全強化加上限流，唯獨核心的建立短網址端點沒有，任何人可無限量建立短網址，可能被用於灌垃圾連結或耗盡資料庫資源。

## What Changes

- `POST /api/links` 加上 rate limit，比照密碼解鎖與 metadata 端點的既有模式。
- 限流以每個來源 IP 為準，超過門檻回傳既有的 `429 RATE_LIMITED` 錯誤格式。
- 門檻設定為合理支援正常使用者短時間內建立多筆連結，同時限制自動化濫用。

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `short-link-management`: 建立短網址端點新增 rate limit，超過門檻的請求不會建立連結。

## Impact

- Affected specs: `short-link-management`
- Affected code:
  - Modified: `server/src/routes/links.js`
  - Modified: `server/tests/link-creation.integration.test.js`
  - Modified: `README.md`
