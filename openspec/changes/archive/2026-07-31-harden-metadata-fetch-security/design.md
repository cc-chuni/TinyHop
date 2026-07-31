## Context

目前流程會先用 DNS lookup 排除私人與本機位址，再交給 global `fetch`。驗證與實際連線使用不同 lookup，留下 time-of-check/time-of-use 缺口。

## Goals / Non-Goals

**Goals:**

- 將每次 HTTP/HTTPS 連線固定到安全檢查通過的公開 IP。
- Redirect 重新建立完整安全邊界。
- Timeout 涵蓋 headers 與 body。
- 維持既有 API 與 metadata parsing 行為。

**Non-Goals:**

- 不支援 JavaScript-rendered metadata。
- 不更改 API response shape 或資料庫。
- 不處理反向代理限流。
- 不加入多 IP retry 或瀏覽器自動化。

## Decisions

### Pin metadata connections with built-in HTTP clients

每個目的地只解析一次，拒絕任何非公開位址，再把驗證通過的 address 提供給 Node HTTP/HTTPS request 的自訂 lookup。Request 仍使用原始 URL，因此保留 Host 與 TLS SNI/certificate checks。

### Recreate the pin after every redirect

Redirect 維持 manual handling；每個 location 都重新驗證 protocol、credentials、DNS 與 public address，並建立新的 pinned connection。

### Bound the complete response lifetime

Abort timer 維持到 response body 讀取完成；redirect response 主動釋放，避免連線與資源滯留。

## Implementation Contract

- Metadata 連線只使用該次 safety lookup 回傳且全部通過 public-IP 檢查的 address。
- 實際連線不執行未受約束的第二次 DNS lookup。
- 每次 redirect 重複相同驗證與 pinning。
- Timeout、size、content-type、redirect limit 與既有錯誤代碼保持穩定。
- Metadata title/description extraction 與 API response shape 不變。

## Risks / Trade-offs

- [選定的第一個公開 IP 暫時無法連線] → 回傳既有 stable fetch error；多 IP retry 不在本次範圍。
- [替換 fetch 影響 streaming] → 保留 Web Response/stream contract 並執行 size、timeout、redirect regression tests。

## Migration Plan

不涉及資料庫或環境變數；通過回歸測試後直接部署。回退時恢復前一版本。

## Open Questions

(none)
