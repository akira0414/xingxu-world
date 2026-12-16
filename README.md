# 星序 XINGXU｜遊戲品牌展示與玩家社群

![Node.js 24+](https://img.shields.io/badge/Node.js-24%2B-43853d?logo=node.js&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-f7df1e?logo=javascript&logoColor=black)
![SQLite](https://img.shields.io/badge/Database-SQLite-07405e?logo=sqlite&logoColor=white)
![Test and deploy GitHub Pages](https://github.com/akira0414/xingxu-world/actions/workflows/pages.yml/badge.svg)

使用 HTML、CSS、原生 JavaScript 與 Node.js 建立的遊戲主題作品集，包含風格不同、互相連結的品牌展示站與玩家社群，以及以 SQLite 保存資料的會員與管理功能。

品牌站以全螢幕概念美術、世界探索與角色切換呈現遊戲氛圍；社群站則以明亮的圖文卡片，提供創作交流、內容搜尋與會員互動。

**[開啟品牌展示站](https://akira0414.github.io/xingxu-world/) · [開啟玩家社群展示](https://akira0414.github.io/xingxu-world/community.html) · [查看 API 文件](docs/API.md)**

> GitHub Pages 提供互動試用。選擇「體驗會員」即可發文、收藏、留言與檢舉。切換「體驗管理員」可處理檢舉並查看統計。重新整理即還原，請勿輸入真實個資。品牌與角色皆為概念企劃，尚無遊戲下載。

![雲境之間：原創 AI 概念主視覺，非實機截圖](assets/hero.png)

## 目錄

- [功能特色](#功能特色)
- [系統架構](#系統架構)
- [使用版本](#使用版本)
- [快速開始](#快速開始)
- [會員與管理員](#會員與管理員)
- [專案結構](#專案結構)
- [API 使用範例](#api-使用範例)
- [資料與權限設計](#資料與權限設計)
- [自動化測試](#自動化測試)
- [GitHub Pages 部署](#github-pages-部署)
- [展示限制與後續開發](#展示限制與後續開發)
- [素材與文件](#素材與文件)

## 功能特色

### 遊戲品牌展示站

- 全螢幕原創概念美術、兩個場景定時輪播、手動切換與暫停。
- 桌面滑鼠微視差、章節導覽、手機版選單。
- 雲境之間／夜航紀事的世界介紹視窗與指定社群入口。
- 白璃／墨舟的角色檔案切換、故事與對應社群連結。
- 概念美術動態展示、播放控制及減少動態效果偏好支援。
- 最新三篇官方消息與社群資料同步。
- 下載狀態說明，尚無遊戲時不提供虛構安裝程式。

### 玩家社群

- 圖像貼文、分類與世界篩選、關鍵字搜尋及分頁。
- 電子信箱／密碼註冊、登入、登出與登入狀態保存。
- 純文字貼文、選擇概念封面、留言、喜歡與收藏。
- 個人貼文、個人收藏、貼文與留言檢舉。
- 管理員審查檢舉、隱藏／恢復內容與管理紀錄。
- 會員、官方編輯與管理員由伺服器驗證權限。

### 公開展示與開發流程

- 靜態互動作品集提供訪客、會員、管理員三種身分，支援草稿、個人資料、追蹤、通知與管理模擬。
- 使用 Sharp 處理玩家上傳圖片，SQLite 由 Node.js 內建提供。
- GitHub Actions 在 Push／Pull Request 時執行測試，main 通過後發布 Pages。
- 公開試用以七篇原創文章和新增的場景故事組成 36 篇貼文、12 個虛構身分、72 則留言。不讀取本機會員或資料庫。

## 系統架構

```mermaid
flowchart LR
    Brand["品牌展示站<br/>index.html"] --> API["Node.js HTTP API"]
    Community["玩家社群<br/>community.html"] --> API
    Admin["社群管理<br/>admin.html"] --> API
    API --> Auth["會員工作階段與角色驗證"]
    Auth --> DB[("SQLite<br/>會員／貼文／留言／互動／檢舉")]
    API --> DB
    Brand <-->|"世界／角色／指定貼文入口"| Community
    Build["Pages 建置腳本"] --> Seed["全新記憶體資料庫<br/>只取原創範例內容"]
    Seed --> Demo["GitHub Pages<br/>靜態互動作品集"]
```

兩站各自使用獨立的 CSS 與互動程式，本機模式共用 API 與資料庫。公開展示模式透過獨立的資料轉接層讀取範例 JSON，不向不存在的後端發送登入或發文請求。

### 內容審查流程

```mermaid
flowchart LR
    Report["會員檢舉貼文／留言"] --> Pending["pending：待審查"]
    Pending --> Hide["隱藏內容"]
    Hide --> Resolved["resolved：已處理"]
    Pending --> Dismissed["dismissed：不予處置"]
    Hide --> Restore["管理員恢復顯示"]
    Restore --> Visible["前台重新可見"]
```

恢復顯示會留下獨立的管理紀錄，原檢舉保留已處理狀態。

## 使用版本

| 技術 | 版本／用途 |
| --- | --- |
| Node.js | 24 以上，內建 HTTP、Crypto、SQLite 與測試執行器 |
| JavaScript | 原生瀏覽器 API，無前端框架或打包器 |
| HTML／CSS | 響應式雙站、Dialog、動畫與減少動態效果 |
| SQLite | 由 Node.js 的 node:sqlite 提供，首次啟動自動建立資料表 |
| GitHub Actions | 自動化測試、建置與發布 |
| GitHub Pages | HTML、CSS、JavaScript 與範例 JSON 展示 |

建議使用近期 Chrome、Edge、Firefox 或 Safari。請使用最新 Node.js 24 LTS 修訂版本；部分小版本可能顯示 SQLite 實驗性提示。

## 快速開始

### Windows PowerShell

```powershell
git clone https://github.com/akira0414/xingxu-world.git
Set-Location xingxu-world
node --version
npm ci
npm start
```

### macOS／Linux

```bash
git clone https://github.com/akira0414/xingxu-world.git
cd xingxu-world
node --version
npm ci
npm start
```

本機瀏覽無須 API 金鑰。手機測試與獨立測試資料庫請見 [App 串接指南](docs/mobile.md)。首次啟動會在 `data/xingxu.sqlite` 建立資料庫及七篇範例貼文。

| 頁面 | 本機網址 |
| --- | --- |
| 品牌展示站 | <http://127.0.0.1:4173/> |
| 互動作品集 | <http://127.0.0.1:4173/trial.html> |
| 世界與美術館 | <http://127.0.0.1:4173/atlas.html> |
| 玩家社群 | <http://127.0.0.1:4173/community.html> |
| 社群管理 | <http://127.0.0.1:4173/admin.html> |

請統一使用 127.0.0.1，避免與 localhost 混用而產生不同的 Cookie 登入狀態。按 Ctrl+C 停止服務。

若 4173 已被占用，可更換連接埠：

```powershell
$env:PORT = '4174'
npm start
```

```bash
PORT=4174 npm start
```

## 會員與管理員

1. 開啟本機社群，按「登入／註冊」，輸入信箱並寄送驗證碼。
2. 填入六位數驗證碼、設定並確認密碼，閱讀並勾選同意使用條款與隱私說明。填寫暱稱，註冊成功後會登入。忘記密碼時可由登入畫面寄送重設驗證碼。
3. 登入後可發布貼文、編輯自己的文章、刪除自己的文章與留言、收藏、喜歡與檢舉。

前端會在欄位下即時顯示錯誤。新密碼需 **10～128 個字元，包含英文大寫、小寫、數字及特殊符號，且不可有空白或控制字元**，後端使用相同規則驗證。

寄信需要在啟動伺服器前設定 `XINGXU_MAIL_WEBHOOK` 與 `XINGXU_MAIL_TOKEN`。Webhook 須以 HTTPS 接收帶有 Bearer token 的 JSON POST，欄位為 `to`、`subject`、`text`，並於受理寄信後回傳 2xx。第三方登入尚未啟用，入口已隱藏。

既有帳號可繼續使用原密碼登入。更新啟動時會自動補上名稱唯一性索引；舊資料若原本有重名帳號，保留既有顯示名稱與帳號，不再允許新註冊使用該名稱。

沒有預設管理員密碼。需要管理功能時，先註冊會員，再在專案資料夾執行：

```bash
node server.cjs --promote your-test-email@example.com
```

請替換成實際註冊的測試信箱。重新整理後會出現「社群管理」入口；直接開啟 admin.html 仍會由 API 驗證管理員身分。

管理員在發布視窗可選「官方消息」，品牌首頁會自動顯示最新三篇官方消息。

## 專案結構

```text
xingxu-world/
├── index.html                    # 品牌展示站
├── community.html                # 玩家社群
├── admin.html                    # 管理後台
├── server.cjs                    # HTTP API、會員、資料庫及權限
├── assets/
│   ├── brand.css / brand.js      # 品牌站設計與互動
│   ├── community.css / community.js
│   ├── shared.css / shared.js    # 共用介面、Dialog 與 API 客戶端
│   ├── demo.js                   # Pages 唯讀資料轉接層
│   ├── admin.js                  # 社群管理互動
│   └── *.png / mark.svg          # 原創概念素材與圖示
├── scripts/build-pages.cjs        # 隔離本機資料的靜態建置
├── tests/                        # API 與 Pages 自動化測試
├── docs/API.md                   # 路由、欄位與錯誤碼
├── .github/workflows/pages.yml   # CI 與 Pages 發布
├── data/                         # 本機資料，Git 忽略
└── dist/                         # Pages 產物，Git 忽略
```

## API 使用範例

查詢雲境之間的內容：

```bash
curl "http://127.0.0.1:4173/api/posts?world=sky&sort=latest"
```

查詢單篇貼文與留言：

```bash
curl http://127.0.0.1:4173/api/posts/1
```

登入後，瀏覽器會以 HttpOnly Cookie 保存工作階段。以下為已登入會員在瀏覽器可執行的發文請求：

```javascript
fetch('/api/posts', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'same-origin',
  body: JSON.stringify({
    title: '我想像中的第一座天空島',
    body: '在雲海的另一端，有一座只在清晨出現的城市。',
    category: '玩家創作',
    world: 'sky',
    image: 'hero'
  })
});
```

請求、角色限制與回應格式請參考 [API 文件](docs/API.md)。

## 資料與權限設計

| 項目 | 實作方式 |
| --- | --- |
| 密碼保存 | 每個帳號獨立隨機 salt，以 scrypt 雜湊，不保存明文密碼 |
| 登入狀態 | 隨機工作階段 Token；資料庫只存 Token 的 SHA-256，Cookie 使用 HttpOnly、SameSite=Strict |
| 操作權限 | 從資料庫載入角色，會員不能自行發布官方消息或操作管理 API |
| 資料一致性 | 喜歡／收藏以複合主鍵避免重複；隱藏內容與檢舉狀態在交易中更新 |
| 內容顯示 | 純文字及 HTML 跳脫，封面限定隨附素材，不執行貼文 HTML |
| 跨站寫入 | 驗證 Origin／Sec-Fetch-Site，寫入使用 JSON |
| 頻率限制 | 本機登入／註冊與寫入操作有每分鐘限制 |
| 本機資料 | data/、SQLite、環境設定與建置產物均由 Git 忽略 |
| 公開展示 | 從全新記憶體資料庫取範例，不讀取實際會員資料 |

資料會保留在本機 SQLite。備份時先停止服務，再複製完整 data/ 資料夾。

## 自動化測試

```bash
npm test
```

測試涵蓋：

- 品牌／社群／管理頁面與素材可用性。
- 分類、世界、關鍵字搜尋與分頁。
- 註冊、重複帳號、登入失敗、登出與工作階段。
- 共用密碼規則、安全度、名稱即時查詢、大小寫／全形重複與並行註冊。
- 舊資料庫名稱索引遷移與舊密碼登入相容性。
- 會員與管理員權限、官方消息發布限制。
- 貼文、留言、喜歡與收藏切換。
- 檢舉、隱藏／恢復內容及管理紀錄。
- 跨來源寫入拒絕。
- Pages 建置隔離、唯讀查詢與寫入阻擋。

API 測試使用獨立記憶體資料庫，不會更改實際帳號與貼文。測試尚未包含完整瀏覽器截圖與手機操作驗收。

## GitHub Pages 部署

內建 GitHub Actions 工作流程：

1. 每次 Push 或 Pull Request 執行測試。
2. 建立 dist/，只複製三個頁面、前端素材與全新範例貼文。
3. main 的測試與建置通過後，發布到 GitHub Pages。

第一次設定時，到儲存庫 **Settings → Pages → Build and deployment → Source** 選擇 **GitHub Actions**。之後 Push 到 main 即可自動更新。

本機產生展示檔案：

```bash
npm run build:pages
```

Pages 建置時以 `trial.html` 取代社群和後台入口。試用中的角色、貼文、檢舉、圖片與草稿僅保留於當前分頁記憶體。重新整理或離開會還原。語言與外觀偏好另由瀏覽器保留。官網新聞使用唯讀範例，後台試改世界角色僅反映在當前試用的「世界與角色」。本機 `community.html` 和 `admin.html` 繼續使用 SQLite 和真正的權限檢查。

選用的 Chrome 驗收腳本需要可載入的 Playwright 與已安裝的 Chrome。先執行 `npm run build:pages`，再執行 `node scripts/check-ui.cjs`。測試以記憶體資料庫與模擬寄信執行，不會使用本機會員。

## 展示限制與後續開發

- 遊戲、角色、活動與下載入口為概念展示，尚無實機遊戲或遊戲預告影片。
- 本機伺服器只綁定 127.0.0.1，不是直接公開營運的部署設定。
- 圖片上傳預覽、草稿、個人檔案修改、追蹤、通知、會員停權與世界管理目前僅提供試用。正式版仍需儲存服務、持久化與相應權限驗證。
- 首頁世界與角色設定由 HTML／JavaScript 維護；官方消息可由管理員發文更新。
- 正式上線需另外設定 HTTPS、寄信服務、素材管理、備份與公開服務流量保護。

後續方向見 [上線規劃](後續上線規劃.md)。

## 素材與文件

- [美術來源與完整生成提示詞](美術生成紀錄.md)：三張圖片以內建 image_gen 生成。
- [API 文件](docs/API.md)：後端路由與角色限制。
- [GitHub Pages 設定文件](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

README 參考 [Laravel 電商交易平台](https://github.com/akira0414/laravel-commerce-platform) 的組織方式，以本專案實際功能重新撰寫。網站參考大型遊戲品牌與社群的產品呈現，與 HoYoverse／HoYoLAB 無隸屬關係，也不使用其原始碼或遊戲素材。

目前尚未指定開源授權；儲存庫的公開展示不代表已授予任意再散布權利。
