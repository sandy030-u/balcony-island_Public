# 小陽台島｜專屬帳號 + 雲端資料（Firebase）設定步驟

做完一次就好，大約 10 分鐘。全部用免費方案（Spark），**不用綁信用卡**。

## 1. 建立 Firebase 專案
1. 打開 <https://console.firebase.google.com/>，用 Google 帳號登入。
2. 按「建立專案」，名字隨便取（例：`balcony-island`）。Google Analytics 可以關掉。

## 2. 開啟「電子郵件/密碼」登入
1. 左邊選單 →「建構」→「Authentication」→「開始使用」。
2. 「登入方式」分頁 → 選「電子郵件/密碼」→ 開啟第一個開關 → 儲存。

> 帳號不用真的是 Email：輸入 `mom` 這種帳號，程式會自動當成 `mom@balcony-island.local`。

## 3. 建立 Firestore 資料庫
1. 左邊選單 →「建構」→「Firestore Database」→「建立資料庫」。
2. 位置選 `asia-east1（台灣）`，模式選「**正式版模式**」。
3. 建好後到「規則」分頁，把整個內容換成這個 repo 的 [`firestore.rules`](firestore.rules)，按「發布」。

> 這份規則保證：只有島上的成員讀寫得到資料，只有管理者能新增或移除家人。

## 4. 把設定貼進 index.html
1. 專案首頁 → 齒輪「專案設定」→ 往下找「你的應用程式」→ 按 `</>`（網頁）圖示新增應用程式，名字隨便取，**不用**勾 Firebase Hosting。
2. 會看到一段 `const firebaseConfig = { apiKey: "...", ... }`。
3. 打開 `index.html`，找到 `<script>` 最上面這行：
   ```js
   const FB_CONFIG=null;
   ```
   改成（換成你自己的值）：
   ```js
   const FB_CONFIG={apiKey:"AIza…",authDomain:"balcony-island.firebaseapp.com",projectId:"balcony-island",appId:"1:…:web:…"};
   ```
   （`apiKey` 不是秘密，本來就會放在網頁裡，安全靠第 3 步的規則。）

## 5. 開始使用
1. 把 `index.html` 放上 GitHub Pages（或任何網址），用手機打開。
2. **管理者**：按「🌱 第一次使用？建立新的島」→ 設帳號密碼。
   - 這支手機原本的資料會自動搬上去；如果原本有連 Google 試算表，會直接從試算表搬。
3. 「📖 日記 → ⚙️ 設定 → 🔑 帳號 → ➕ 新增家人帳號」幫每位家人開帳號。
   - 家人以前就有島民卡的話，在「接續舊島民卡」選他，紀錄就會接過去。
4. 家人在自己的手機用你給的帳號密碼登入就好。登入後可以自己改密碼。

## 常見問題
- **忘記密碼**：帳號不是真的 Email，沒辦法寄重設信。請管理者幫他重開一個新帳號，再選「接續舊島民卡」；舊帳號可以在帳號頁按「移除」。
  （管理者自己用真的 Email 註冊比較保險。）
- **移除家人**：帳號頁按「移除」兩次，對方手機會立刻被登出，看不到資料。
- **照片**：存在 Firestore 裡（每張約 100KB），免費額度 1GB 大約可以放上萬張。以前存在 Google 雲端硬碟的照片照常顯示。
- **離線**：沒網路時一樣可以澆水記錄，有網路後自動上傳。
- **不想用帳號了**：把 `FB_CONFIG` 改回 `null`，就回到原本的模式（本機 / Google 試算表）。
- **免費額度**：每天讀取 5 萬次、寫入 2 萬次。程式只抓有變動的資料，一般家庭用不完。
