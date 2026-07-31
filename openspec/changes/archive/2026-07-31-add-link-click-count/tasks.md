## 1. 資料庫與計數邏輯

- [x] 1.1 完成「Successful resolution increments click count」與「Increment only at the two success points, not inside resolvePublic()」：在 `prisma/schema.prisma` 為 `ShortLink` 新增 `clickCount` 欄位並產生對應 migration；在無密碼連結成功轉址與密碼驗證成功這兩個呼叫點分別呼叫原子累加，`resolvePublic()` 本身不累加；以 `public-resolution.integration.test.js` 與 `password-unlock.integration.test.js` 新增測試驗證成功轉址與密碼驗證成功時累加，僅檢查密碼需求與密碼錯誤時不累加。
- [x] 1.2 完成「Atomic increment via Prisma increment operator」：使用 Prisma 原子累加運算子更新 `clickCount`，不使用先讀取再寫回的方式；新增併發轉址測試，驗證多次同時成功轉址後計數正確累加、不遺失更新。

## 2. API 與前端顯示

- [x] 2.1 完成「List responses include click count」與「clickCount only in the owner-facing list shape」：`toSafeLink()` 新增 `clickCount` 欄位，`resolvePublic()` 選取欄位維持不變；更新 `link-list.integration.test.js` 斷言驗證列表與建立回應含 `clickCount`，並新增測試確認公開解析與密碼驗證回應不含此欄位。
- [x] 2.2 「我的短網址」列表新增「點擊數」欄位顯示，桌面版表格與手機版卡片皆顯示對應數值；以瀏覽器手動驗證建立連結、成功轉址一次後列表顯示點擊數為 1。

## 3. 驗證與文件

- [x] 3.1 驗證「Risks / Trade-offs」與「Migration Plan」：執行完整回歸測試（`npm run check`）確認新舊測試全數通過、production build 與 Prisma schema validation 成功；執行 `spectra validate add-link-click-count`。
