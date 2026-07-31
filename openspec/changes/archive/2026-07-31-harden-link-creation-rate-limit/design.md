## Context

`server/src/routes/links.js` 的 `POST /` 只掛了 `protectMutation`（Origin/JSON 檢查），沒有 rate limit；`public-links.js` 的密碼解鎖（5 次/15 分）與 `metadata.js` 的頁面資訊擷取（10 次/分）都已使用 `express-rate-limit`。

## Goals / Non-Goals

**Goals:**

- 為 `POST /api/links` 加上 rate limit，比照既有兩個端點的實作模式。
- 門檻需同時支援合理的正常使用（例如短時間內建立多筆連結），也能限制自動化濫用。
- 超過門檻時回傳與既有限流端點一致的錯誤格式。

**Non-Goals:**

- 不調整既有密碼解鎖與 metadata 端點的限流門檻。
- 不導入 Redis 或分散式 limiter。
- 不限制 `PATCH /api/links/:id/status`、`DELETE /api/links/:id`（這兩者需要 owner cookie，濫用門檻天然較高）。
- 不新增可設定的環境變數；門檻沿用既有端點的寫法，直接寫在路由檔案。

## Decisions

### Reuse express-rate-limit with a per-route limiter instance

沿用 `metadata.js`、`public-links.js` 已經在用的 `express-rate-limit` 套件與寫法，在 `links.js` 建立獨立的 limiter 實例，掛在 `POST /` 路由上，維持與現有兩個端點一致的實作風格。

### Threshold: 20 requests per 15 minutes per IP

建立短網址是正常使用情境下可能短時間內重複多次的操作（例如一次建立好幾筆），門檻需比密碼解鎖（5 次/15 分，防止密碼猜測）寬鬆，但仍要能限制自動化大量灌入。採 20 次/15 分鐘，window 長度與密碼解鎖端點一致，方便未來比較與調整。

## Implementation Contract

- **Behavior**：同一來源 IP 在 15 分鐘內成功送出超過 20 次 `POST /api/links` 請求後，第 21 次起的請求不會建立連結，直接回傳 `429 RATE_LIMITED`。
- **Interface / data shape**：沿用既有限流端點的錯誤格式 `{ error: { code: 'RATE_LIMITED', message: '...' } }`，狀態碼 `429`。
- **Failure modes**：達到門檻時不觸發任何資料庫寫入；限流判斷本身不影響其他既有錯誤處理路徑。
- **Acceptance criteria**：
  - 新增測試：同一來源連續送出超過門檻次數的建立請求，門檻內的請求正常建立連結，超過門檻後回傳 `429 RATE_LIMITED` 且未建立新連結。
  - 既有的建立測試不受影響，不因新增限流而改變原有回應格式或成功建立的行為。
  - README 補充建立短網址端點的限流說明，與既有密碼解鎖、metadata 端點的說明並列。
- **Scope boundaries**：只加在 `POST /api/links`；不改動 `PATCH`/`DELETE` 端點、既有兩個限流端點的門檻，或新增可設定環境變數。

## Risks / Trade-offs

- [門檻設太低影響正常使用者一次建立多筆連結的情境] → 採 20 次/15 分鐘，明顯寬於密碼解鎖，同時仍能限制自動化濫用。
- [限流以記憶體內計數，Render 重啟後計數會重置] → 與既有兩個限流端點相同的既知限制，不在本次變更範圍內處理。

## Migration Plan

不涉及資料庫或環境變數變更，純程式碼與測試異動；部署後立即生效，無需額外遷移步驟。回退時恢復前一版本程式碼即可。

## Open Questions

(none)
