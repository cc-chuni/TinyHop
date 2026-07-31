## Why

TinyHop 部署在 Render 反向代理之後，但目前的 IP 限流沒有明確信任代理來源，可能把所有訪客視為同一個 IP，或錯誤採用未受信任的 forwarded address。

## What Changes

- 讓正式環境依已確認的反向代理層數取得真實訪客 IP。
- 將代理信任設定改為明確且可由環境變數控制。
- 驗證不同訪客的密碼嘗試使用獨立 rate-limit bucket。

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `public-link-resolution`: 密碼驗證限流在受信任的反向代理後仍依實際訪客 IP 分流。

## Impact

- Affected specs: `public-link-resolution`
- Affected code:
  - Modified: `server/src/app.js`
  - Modified: `server/src/config/env.js`
  - Modified: `server/src/server.js`
  - Modified: `server/tests/env.test.js`
  - Modified: `.env.example`
  - Modified: `README.md`
  - New: `server/tests/proxy-rate-limit.test.js`
  - Removed: none
