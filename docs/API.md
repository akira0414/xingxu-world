# 星序 HTTP API

適用於 npm start 啟動的本機完整版。GitHub Pages 只提供範例展示，沒有實際會員與寫入 API。

基本網址：`http://127.0.0.1:4173/api`。寫入請求使用 `Content-Type: application/json`，瀏覽器以同源 Cookie 驗證身分。

## 角色

| 角色 | 能力 |
| --- | --- |
| 訪客 | 讀取已公開貼文與留言、搜尋與分頁 |
| member | 發文、留言、喜歡、收藏與檢舉 |
| editor | 另可發布官方消息，目前僅作為範例內容作者 |
| admin | 另可審查檢舉、隱藏／恢復內容及發布官方消息 |

管理員透過本機 `node server.cjs --promote <email>` 設定，不能在註冊請求中指定。

## 手機與媒體

見 [手機串接、上傳及部署](mobile.md)。

## 會員

| 方法 | 路徑 | 說明 |
| --- | --- | --- |
| GET | /me | user 為 null 或目前會員的 id／nickname／role |
| GET | /nickname-availability?nickname=名稱 | 即時查詢帳號名稱，回傳 available 與 message |
| POST | /registration-code | 寄發六位數驗證碼，成功 200 |
| POST | /register | 建立會員並登入，成功 201 |
| POST | /login | 登入，成功 200 |
| POST | /password/forgot | 傳入 email，已啟用寄信時統一回覆 200，重寄需間隔 60 秒 |
| POST | /password/reset | 傳入 email、code、password，成功後撤銷該帳號所有登入狀態。驗證碼有效十分鐘、最多五次驗證，與註冊碼分開 |
| POST | /logout | 清除目前工作階段 |

先以 `{ "email": "traveler@example.test" }` 呼叫 `/registration-code`。驗證碼綁定信箱，十分鐘內有效，成功註冊後失效。驗證失敗回傳 422。暱稱由伺服器產生，也可提交選填的 `nickname`。

註冊範例

```json
{ "email": "traveler@example.test", "password": "Sky!River83@Cloud", "code": "654321", "acceptedTerms": true }
```

登入僅需 email 與 password。信箱最長 254 字元，不分英文大小寫且不可重複。帳號名稱需 2～24 字元，以 NFKC、首尾空白移除、內部連續空白合併及英文小寫產生唯一鍵，資料庫索引也會阻止並行重複註冊。名稱查詢無需登入，不回傳會員資料；重複名稱註冊回傳 409。

新註冊密碼 10～128 字元，須同時包含英文大寫、小寫、數字與特殊符號，不能包含空白或控制字元。伺服器不會先去除新密碼的空白後再接受；規則不符回傳 400。確認密碼是前端表單檢查，不是 API 必填欄位。前端與後端共用 assets/account-rules.js。

既有帳號登入沿用先前的長度／首尾空白處理，不強制舊密碼符合新註冊規則。工作階段保存七天。重設密碼會撤銷所有網站與 App 工作階段。

## 貼文與互動

| 方法 | 路徑 | 權限／結果 |
| --- | --- | --- |
| GET | /posts | 公開貼文列表 |
| GET | /posts/:id | post 與 comments，不存在或隱藏時 404 |
| POST | /posts | 會員發布，回傳 201 與 id |
| POST | /posts/:id/comments | 會員留言，回傳 201 |
| PATCH | /posts/:id | 僅作者可更新可見的非範例貼文，欄位同新增 |
| DELETE | /posts/:id | 僅作者可刪除自己的可見貼文，清空內文並標記為不可恢復 |
| DELETE | /comments/:id | 僅作者可刪除自己的可見留言 |
| POST | /posts/:id/like | 切換喜歡，回傳 active |
| POST | /posts/:id/bookmark | 切換收藏，回傳 active |

列表參數：

| 參數 | 可用值 |
| --- | --- |
| category | 攻略、討論、玩家創作、活動、官方消息；省略或 all 為全部 |
| world | sky、night；省略或 all 為全部 |
| q | 標題與內容關鍵字，最多 120 字元 |
| sort | latest（預設）、popular（喜歡數優先） |
| page | 從 1 開始，每頁 12 筆 |
| view | mine、bookmarks（需登入）；省略為全部 |

列表回應：

```json
{ "posts": [], "total": 0, "page": 1, "pages": 0 }
```

貼文包含 id、title、body、category、world、image、created_at、nickname、role、likes、comments、liked、bookmarked 等欄位。本機 API 另含作者編號、範例及隱藏標記，不含信箱、密碼或工作階段資料。

發布範例：

```json
{ "title": "我的天空想像", "body": "一段至少五個字元的創作內容。", "category": "玩家創作", "world": "sky", "image": "hero" }
```

標題 3～100 字元，內容 5～10000 字元。world 為 sky／night／all，image 為 hero／city／character；官方消息只允許 editor／admin。

留言使用 `{ "body": "留言內容" }`，長度 1～2000 字元。喜歡與收藏使用空 JSON 物件 `{}`。JSON 請求上限為 32 KiB，超過回傳 413；長篇中文可能先達到此位元組上限。

## 檢舉與管理

| 方法 | 路徑 | 說明 |
| --- | --- | --- |
| POST | /reports | 會員檢舉貼文或留言，成功 201 |
| GET | /admin | 管理員讀取 reports、hidden、stats 與最近 50 筆 logs |
| POST | /admin/reports/:id | 管理員隱藏內容或不予處置 |
| POST | /admin/restore | 管理員恢復顯示 |

檢舉：

```json
{ "targetType": "post", "targetId": 1, "reason": "素材來源需要進一步確認" }
```

targetType 為 post／comment，reason 3～500 字元。同一會員對同一內容重複檢舉回傳 409。

審查使用 `{ "action": "hide" }` 或 `{ "action": "dismiss" }`。恢復使用 `{ "type": "post", "id": 1 }`，type 為 post／comment。

## 錯誤與限制

```json
{ "error": "請先登入，再進行這個操作。" }
```

| 狀態碼 | 意義 |
| --- | --- |
| 400 | 欄位、編號或資料格式不正確 |
| 401 | 未登入或帳號密碼錯誤 |
| 403 | 權限不足、跨站寫入或不接受的主機名稱 |
| 404 | 內容不存在或已隱藏 |
| 409 | 重複帳號或重複檢舉 |
| 413 | 請求超過 32 KiB |
| 415 | 寫入不是 JSON |
| 429 | 超過每分鐘頻率限制 |
| 500 | 未預期的伺服器錯誤 |

登入／註冊每個來源合計每分鐘 12 次，所有寫入每個來源合計每分鐘 60 次；名稱可用性查詢每個來源每分鐘 120 次。限制使用程序記憶體，重啟會重設，尚非多節點公開服務的限流方案。
