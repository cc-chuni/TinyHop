## 1. 代理設定與限流

- [x] 1.1 完成「Configure a numeric trusted proxy hop count」：`loadEnv()` 僅接受非負整數 `TRUST_PROXY_HOPS`，`createApp()` 在掛載路由前套用設定；以 env tests 驗證預設值與非法值。
- [x] 1.2 完成「Password attempts are rate limited」：受信任代理後的不同 client IP 使用獨立 bucket，未設定代理時不採用 forwarded IP；以 proxy rate-limit tests 驗證 `401` 與 `429 RATE_LIMITED`。

## 2. 部署與驗證

- [x] 2.1 記錄「Migration Plan」與 `TRUST_PROXY_HOPS=1` 的 Render 設定，並在 README 說明本機預設值；以文件內容檢查驗證。
- [x] 2.2 驗證「Risks / Trade-offs」與「Implementation Contract」；執行相關後端測試、完整回歸及 `spectra validate harden-proxy-rate-limiting`。
