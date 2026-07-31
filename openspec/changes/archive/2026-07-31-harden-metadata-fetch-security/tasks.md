## 1. 固定安全連線

- [x] 1.1 完成「Pin metadata connections with built-in HTTP clients」與「Metadata retrieval prevents SSRF」：實際連線只使用已驗證公開 IP並保留 hostname/TLS；以 safe-fetch 與 metadata service tests 驗證。
- [x] 1.2 完成「Recreate the pin after every redirect」：redirect 重新解析、驗證並固定連線；以 redirect-to-private 與 DNS answer change tests 驗證。
- [x] 1.3 完成「Bound the complete response lifetime」：timeout 涵蓋 body 且 redirect response 會釋放；以 slow body、size、content-type 與 redirect regression tests 驗證。

## 2. 文件與驗證

- [x] 2.1 維持「Implementation Contract」既有 API 與錯誤格式，並更新 README 安全說明；以 metadata route tests 與內容檢查驗證。
- [x] 2.2 驗證「Risks / Trade-offs」及「Migration Plan」無資料庫影響；執行完整回歸與 `spectra validate harden-metadata-fetch-security`。
