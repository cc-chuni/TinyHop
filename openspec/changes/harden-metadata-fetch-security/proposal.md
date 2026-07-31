## Why

Metadata 服務雖先驗證 DNS 解析結果，原本的 `fetch` 仍會在實際連線時重新解析，攻擊者可能利用 DNS rebinding 將請求導向內網；response body 的讀取也需要維持既有 timeout 上限。

## What Changes

- 讓 metadata HTTP/HTTPS 連線只使用已驗證的公開 IP。
- 保留原始 hostname、Host header 與 TLS certificate verification。
- 每次 redirect 重新解析、驗證並固定連線。
- 讓 timeout 涵蓋 response body 讀取並釋放 redirect response。
- 補上 DNS pinning、redirect 與 body timeout 測試。

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `page-metadata-retrieval`: 實際 metadata 連線只能使用該次安全檢查通過的公開 IP。

## Impact

- Affected specs: `page-metadata-retrieval`
- Affected code:
  - Modified: `server/src/services/metadata-service.js`
  - Modified: `server/tests/metadata-service.test.js`
  - Modified: `README.md`
  - New: `server/src/services/safe-fetch.js`
  - New: `server/tests/safe-fetch.test.js`
  - Removed: none
