# TinyHop

TinyHop 是一個以前端工程師面試題為基礎開發的簡易縮網址服務。專案目前處於需求與設計階段，預計支援匿名管理、短網址建立、密碼保護、啟用控制、UTM 參數辨識與公開轉址。

## 專案狀態

目前進行至資料模型與 API contract 設計，功能尚未完成，README 將隨實作進度持續更新。

## 預計功能

- 透過匿名 Cookie 區分不同使用者的短網址
- 建立自訂或自動產生的短碼
- 辨識並完整保留 UTM campaign parameters
- 使用密碼保護短網址
- 查看、搜尋與篩選短網址
- 複製、開啟、啟用或停用短網址
- 以退役式軟刪除停用不再使用的 alias
- 記錄短網址點擊次數

## 技術棧

- 前端：Vue 3、Vite、Tailwind CSS
- 後端：Node.js、Express
- ORM：Prisma
- 資料庫：PostgreSQL
- 部署：規劃使用 Render

## 專案結構

```text
TinyHop/
├── client/              # Vue 前端
├── prisma/              # Prisma schema 與 migration
├── docs/                # 專案設計與 AI 協作紀錄
├── .env.example         # 環境變數範例
└── README.md
```

## 本機開發

### 環境需求

- Node.js
- npm
- PostgreSQL

### 安裝套件

```bash
npm install
npm --prefix client install
```

### 啟動前端

```bash
npm --prefix client run dev
```

後端啟動、資料庫 migration 與完整環境設定將在基礎建設完成後補入。

## 環境變數

複製 `.env.example` 為 `.env`，再填入本機資料庫連線資訊：

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/tinyhop?schema=public"
PORT=3000
```

請勿將 `.env` 或任何真實密鑰提交至 Git。

## AI 協作說明

本專案使用 Claude 與 Codex 協助需求分析、方案比較、UI 設計、實作、測試與除錯。AI 提供的內容會經過人工判斷與驗證，公開版 AI 使用紀錄將在內容確認後補上。

## 目前範圍限制

- 不提供註冊與登入系統
- 匿名身份清除 Cookie 後無法復原管理權
- 不支援跨裝置同步短網址
- 不提供短網址編輯功能
- 不讀取或顯示目的網站的 Google Analytics 報表
