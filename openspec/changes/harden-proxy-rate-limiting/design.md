## Context

`express-rate-limit` 使用 `request.ip` 建立 bucket；Express 必須知道受信任的 proxy hop 數，才能在 Render 後方正確取得訪客 IP。

## Goals / Non-Goals

**Goals:**

- 以明確、可設定的 proxy hop count 取得訪客 IP。
- 讓不同訪客的密碼嘗試彼此隔離。
- 拒絕不合法的環境設定。

**Non-Goals:**

- 不調整限流門檻。
- 不導入 Redis 或分散式 limiter。
- 不處理 metadata 擷取與 SSRF。
- 不修改 UI。

## Decisions

### Configure a numeric trusted proxy hop count

`TRUST_PROXY_HOPS` 解析為非負整數並傳給 Express；Render 使用一層受信任代理。本機預設為零。採數值而非無條件 `true`，避免信任邊界不明時接受任意 forwarded address。

## Implementation Contract

- `loadEnv()` 回傳 `trustProxyHops`，預設為零並拒絕負數、小數與非數字。
- `createApp()` 在掛載 rate-limited routes 前設定代理信任。
- 同一受信任代理後的不同 forwarded client IP 使用獨立 bucket。
- 未設定受信任代理時，forwarded address 不作為訪客身分。
- 既有 `429 RATE_LIMITED` response 與限流門檻不變。

## Risks / Trade-offs

- [Render proxy hop 數改變] → 以環境變數調整並保留驗證測試。
- [無條件信任 forwarded headers 造成偽造] → 僅接受明確數值，不使用 `true`。

## Migration Plan

在 Render Web Service 設定 `TRUST_PROXY_HOPS=1` 後部署；不涉及資料庫 migration。回退時恢復前一版本並移除該環境變數。

## Open Questions

(none)
