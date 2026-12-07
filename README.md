# Beybladeluan

LINE 即入口的購物平台，架構參照 mg-apps（菜市通）。使用者從 LINE 官方帳號的圖文選單開啟 LIFF 頁面：

1. **商品**（`/shop`）：瀏覽商品、加入購物車、下單（`/cart`）
2. **估價**（`/quote`）：填寫估價表單 → 存入資料庫 → 以 Flex 卡片傳到 LINE 聊天室，老闆在聊天室評估並回覆價格
3. **訂單**（`/orders`）：查看自己的所有訂單與估價單

下單成功後，訂單摘要也會傳到聊天室讓老闆看到。

## 架構

```
apps/
├── api/   NestJS 11 + Prisma 6 + PostgreSQL     → 部署到 Railway
│   ├── prisma/schema.prisma   Member / Category / Product / Order / OrderItem / Quote
│   └── src/
│       ├── auth/              POST /auth/liff/session（LINE ID Token → API JWT）
│       ├── products/          商品目錄（公開）
│       ├── orders/            會員訂單（需 LIFF JWT）
│       ├── quotes/            會員估價單（需 LIFF JWT）
│       └── common/liff-auth/  LIFF JWT guard（沿用 mg-apps）
└── web/   Next.js 16 + Tailwind 4 + React Query + Zustand + LIFF SDK
    ├── app/(liff)/            shop、cart、quote、orders 頁面
    ├── lib/line-chat.ts       liff.sendMessages() 與 Flex 卡片樣板
    ├── lib/liff-*.ts          LINE 登入與 session（沿用 mg-apps）
    └── store/                 購物車、LIFF 狀態
```

所有 API 前綴 `/api/v1`，回應統一為 `{ "data": ... }`。Swagger：`/docs`。

| Method | Path | 驗證 | 說明 |
| --- | --- | --- | --- |
| GET | `/ping` | – | 健康檢查 |
| POST | `/auth/liff/session` | – | LINE ID Token 換 API JWT |
| GET | `/categories` | – | 分類 |
| GET | `/products`、`/products/:id` | – | 已上架商品 |
| GET / POST | `/members/me/orders` | LIFF JWT | 我的訂單／下單 |
| GET | `/members/me/orders/:id` | LIFF JWT | 訂單明細 |
| GET / POST | `/members/me/quotes` | LIFF JWT | 我的估價單／送出估價 |

會員身分只來自 JWT；body 帶 `memberId`、`lineUid` 等欄位會被拒絕。下單金額一律由後端依資料庫價格計算，庫存以條件式扣減避免超賣。

## 本機開發

需要 Node 22+、pnpm 10、PostgreSQL。

```bash
pnpm install
cp apps/api/.env.example apps/api/.env    # 修改 DATABASE_URL
cp apps/web/.env.example apps/web/.env

make migrate    # 建立資料表
make seed       # 建立範例分類與商品
pnpm dev        # API :3001、Web :3000
```

開發模式（API `LIFF_AUTH_BYPASS=true` + Web `NEXT_PUBLIC_ENV=development`）會略過 LINE 登入，固定用「開發測試用戶」，也不會真的傳訊息到聊天室（會印在瀏覽器 console）。

改 schema 後執行 `make migrate`，會在 `apps/api/prisma/migrations/` 產生新 migration，記得一起 commit。

## 部署 API 到 Railway

> Railway 的新服務已不支援 `railway.toml`（config-as-code 已棄用），以下設定直接填在 Service Settings。

1. Railway 專案新增 **PostgreSQL**。
2. 新增 Service 連到這個 repo，Settings 填：

   | 欄位 | 值 |
   | --- | --- |
   | Root Directory | 留空（repo 根目錄，pnpm workspace 才裝得到依賴） |
   | Builder | Railpack（Node 版本讀 `.nvmrc`） |
   | Custom Build Command | `pnpm --filter @beybladeluan/api db:generate && pnpm --filter @beybladeluan/api build` |
   | Pre-deploy Command | `pnpm --filter @beybladeluan/api db:deploy`（每次部署前套用 migration） |
   | Custom Start Command | `pnpm --filter @beybladeluan/api start` |
   | Healthcheck Path | `/api/v1/ping` |
   | Watch Paths | `/apps/api/**`、`/pnpm-lock.yaml`（只有 API 變動才重新部署） |

3. Service 環境變數：

   | 變數 | 值 |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
   | `LIFF_JWT_SECRET` | 隨機長字串（例如 `openssl rand -hex 32`） |
   | `LINE_LOGIN_CHANNEL_ID` | LINE Login channel ID |
   | `CORS_ORIGIN` | 前端網址，例如 `https://shop.example.com` |

4. 第一次部署後要放範例資料，在本機執行（內網的 `DATABASE_URL` 從本機連不到，要用 Postgres 的 `DATABASE_PUBLIC_URL`）：

   ```bash
   DATABASE_URL="<DATABASE_PUBLIC_URL>" pnpm --filter @beybladeluan/api db:seed
   ```

## LINE 設定

1. **LINE Login channel** 建立 LIFF app：
   - Endpoint URL：前端**根網址**（例如 `https://shop.example.com`，不要加路徑，`liff.line.me/{LIFF ID}/quote` 才會對到 `/quote`）
   - Scopes：`openid`、`profile`、**`chat_message.write`**（傳訊息到聊天室必需）
   - LIFF ID 填到 Web 的 `NEXT_PUBLIC_LIFF_ID`；channel ID 填到 API 的 `LINE_LOGIN_CHANNEL_ID`
2. **Messaging API channel**（官方帳號）和 LINE Login channel 放在同一個 Provider。
3. 官方帳號的**圖文選單**連結到 `https://liff.line.me/{LIFF ID}/shop`、`/quote`、`/orders`。

傳訊息到聊天室使用 `liff.sendMessages()`，訊息以使用者的身分送進他與官方帳號的聊天室，老闆在 LINE Official Account Manager 看得到並可直接回覆。**只有在 LINE App 內、從聊天室開啟的頁面才能傳送**；用外部瀏覽器開啟時，訂單／估價單仍會建立，畫面會提示沒有傳到聊天室。

## 目前老闆端怎麼操作

還沒有後台。老闆在聊天室看到訂單／估價單、在聊天室回覆即可。要更新訂單狀態、填入報價（`Quote.quotedPrice` / `status`）、新增商品，暫時用 Prisma Studio：

```bash
# DATABASE_URL 改成 Railway Postgres 的 DATABASE_PUBLIC_URL
make studio
```
