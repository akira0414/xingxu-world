# 星序手機與網站共用後端

## 本機驗收

使用 Node.js 24，在網站專案執行 `npm ci` 和 `npm run start:mobile`。開啟 http://127.0.0.1:4183/community.html 。Android 模擬器開發版預設使用 http://10.0.2.2:4183 ，iOS 模擬器使用本機回送位址。只有開發版允許這兩個 HTTP 位址。

本機測試模式只接受 @example.test 測試信箱，在後端視窗顯示註冊與重設密碼的驗證碼。資料留在使用者家目錄的 .xingxu-local，和正常啟動的資料庫分開。若要用既有網站帳號，請改用 `npm start`。一般網站仍使用 4173，若要讓 App 連線到此網站，請在手機開發環境設定 EXPO_PUBLIC_SITE_URL=http://10.0.2.2:4173（Android 模擬器）。

## 手機合約

- `POST /api/mobile/register` 和 `POST /api/mobile/login` 沿用網站欄位，另外回傳 token 與 expires（Unix 毫秒）。使用 `Authorization: Bearer <token>` 存取既有 API。手機工作階段只有玩家權限，七天後到期。不可把手機憑證當 Cookie，反之亦然。
- `POST /api/uploads` 接受 multipart/form-data 的一個 image 欄位，最大 5 MiB。限單張靜態 JPEG、PNG、WebP，最多 2500 萬像素。成功回傳 201 與 imageId。上傳後尚未綁定的圖片無法公開讀取。
- 發文仍需傳入原有 image 封面代碼，另可傳 imageId。編輯時省略會保留，null 恢復預設封面。每張圖片只可綁定一篇自己的文章。讀取貼文優先使用 imageUrl（站內相對路徑），空值表示使用原封面。
- 伺服器啟動及每小時清除已上傳超過一天且未綁定的檔案。被管理員隱藏的文章保留關聯，恢復後圖片重新可讀。作者刪除後解除關聯。

## HTTPS 小規模測試

使用單一 Node 行程，透過 Caddy 將 HTTPS 轉到一般網站的回送位址（4173）。網站與 API 使用同一網域。將實際測試網域解析到主機，設定以下環境變數。不要將金鑰放進手機或 Git。

| 變數 | 範例或用途 |
|---|---|
| XINGXU_HOST | test.example.org，供 Caddy 使用 |
| XINGXU_ORIGIN | https://test.example.org，不含結尾斜線 |
| XINGXU_DB | D:\XingxuTest\data\community.sqlite，使用獨立持久化目錄 |
| XINGXU_BACKUPS | D:\XingxuTest\backups |
| XINGXU_MAIL_WEBHOOK | HTTPS 郵件服務，接受 JSON 的 to、subject、text |
| XINGXU_MAIL_TOKEN | 寄信服務所需的 Bearer 金鑰 |
| EXPO_PUBLIC_SITE_URL | 手機專案建置時設成 XINGXU_ORIGIN 相同的值 |

執行 `npm start`，另一視窗執行 `caddy run --config docs/Caddyfile.example --adapter caddyfile`。限定測試人員網路可連線。不要使用 WAMP 靜態目錄公開資料庫、備份、App 專案或上傳原檔。寄信服務未設定時註冊碼與密碼重設回傳 503，既有帳號仍可登入。

首次更新前停止舊服務，保留原資料庫及圖片。第一次遷移會自動在原資料庫旁建立 before-mobile 備份。每日執行 `npm run snapshot`，僅將具有 COMPLETE 的整份目錄複製到受保護的異地儲存。還原時停止服務，使用新的空目錄，複製 community.sqlite 和 uploads，更新 XINGXU_DB 後重新啟動。觀察服務錯誤日誌、磁碟空間、備份時間與 /api/me 回應。

## 雙平台驗收

1. 訪客搜尋、篩選、下拉更新並開啟貼文，按讚時應出現登入頁。
2. 以同一測試帳號登入網頁和 App，在手機發布相簿圖片，網站更新後應看到相同內容。
3. 在網站收藏該篇，在手機更新收藏，確認可留言、取消收藏和分享網頁連結。
4. 換帳號後不可看到前一位玩家的收藏、編輯操作或未發布內容。
5. 從另一帳號檢舉，網站後台隱藏貼文，確認詳情與圖片都無法讀取。恢復後應重新可見。
6. 測試拒絕相簿權限、取消選圖、斷線、登入過期、重設密碼及切換前景。
