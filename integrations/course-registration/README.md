# 課程站內報名與藍新付款

報名表位於課程頁的 `#registration-form`。伺服器確認名單已保存後，才回傳既有 NT$4,900 藍新付款連結；不使用原 chatgpt.site。

## 正式連線設定

在既有 Vercel 專案 `r722772r-progs-projects/geo-course` 設定以下伺服器環境變數，至少勾選 Production。需要測試預覽時也勾選 Preview。

- `COURSE_REGISTRATION_WEBAPP_URL`：`https://script.google.com/macros/s/AKfycbwO1NtNQ58BEIaiBAFc8Cx3boVfRLuNrnKkWOmiBlmwJKJmlvDA771FNvDdbiUlPJwp/exec`
- `COURSE_REGISTRATION_SECRET`：從下方 Google 專案的「專案設定 → 指令碼屬性 → REGISTRATION_SECRET」取得。設定為敏感值，不可加上 NEXT_PUBLIC 前綴、提交至 Git 或貼進對話。

Google 專案：
https://script.google.com/u/1/home/projects/1ll8TufluvB6QuMl3hAxE0yfALi283KZpkjLvNFBQo8RizIZAivcW-ZC5/edit

2026-11-01 已完成 initializeRegistration 與網頁應用程式第 1 版部署。名單保持私人；公開 GET 只回傳健康狀態，寫入仍須伺服器密鑰。

## 上線前確認

1. 設定兩個環境變數後重新部署，先在 Preview 驗證保存名單、同一請求重試與重複手機處理。尚未以正式個資送出報名或實際付款。
2. 藍新連結金額已確認為 NT$4,900，但付款頁目前仍顯示舊課名「AI 行銷影片實戰班」，商店簡介仍寫實體課程；由金流負責人同步更新。
3. 表單填寫成功不表示付款完成，付款由主辦人工核對。此版本沒有自動收件通知信、金流回呼或名額同步功能；請勿宣稱已自動寄信或自動確認名額。
4. 原網站的既有名單未遷移，須保留原名單核對。新名單可從上述專案指令碼屬性 REGISTRATION_SHEET_ID 找到。

缺少環境設定時 API 回覆服務未就緒，不會顯示付款連結或宣稱已保存報名。

## 2026-11-04 上線紀錄
- 站內報名表上線；Vercel 需 COURSE_REGISTRATION_WEBAPP_URL、COURSE_REGISTRATION_SECRET 兩個環境變數（Production）。

## 藍新 Notify URL 自動付款通知（2026-11-04 加）
流程：藍新付款成功 → POST `https://course.chaozhibai.ai/api/newebpay-notify`（EPG 快速收款連結格式：一般表單＋CheckCode，依 EPG 回傳參數手冊；會帶 PayerName／PayerTel／PayerEmail）→ 課程站驗 CheckCode（MPG 的 TradeInfo／TradeSha 格式保留為備用）→ ①轉送 Apps Script（kind `payment-notify`）寫入試算表「付款紀錄」分頁 ②LINE 推播給 `LINE_NOTIFY_TO`。卡號欄位一律丟棄。

Vercel 要加（Production）：
- `NEWEBPAY_HASH_KEY`、`NEWEBPAY_HASH_IV`（Secret；藍新 會員中心 → 基本資料設定／商店管理 → API 串接金鑰）
- `LINE_CHANNEL_ACCESS_TOKEN`、`LINE_CHANNEL_SECRET`（Secret；LINE Developers Messaging API）
- `LINE_NOTIFY_TO`（Config；收通知的 LINE userId，逗號分隔。由白白／玉燕自行提供，課程站不接 LINE webhook）

藍新：會員中心 → 快速收款連結 → 進階設定 → Notify URL 填 `https://course.chaozhibai.ai/api/newebpay-notify`（只對之後新建的連結生效；既有 aAXr9i 連結請在編輯頁確認有無 Notify 欄位，沒有就重建一條 4,900 連結替換）。

Apps Script：Code.gs 新增 `recordPayment_`，需「部署 → 管理部署 → 編輯 → 新版本」重新部署同一個網址。

測試：建一條 10 元測試連結，自己刷一筆，確認 LINE 收到推播、試算表「付款紀錄」多一列，再於藍新退款。
- 2026-11-04 Vercel 七個變數就緒（含 NEWEBPAY_HASH_KEY/IV、LINE_CHANNEL_ACCESS_TOKEN/SECRET、LINE_NOTIFY_TO），重新部署。

## 官網故事版申請收件（2026-11-17 加）
官網 chaozhibai.ai 的「申請免費故事版」表單，原本送到 chatgpt.site 的收件區（白白看不到）。改成送到課程站 `POST https://course.chaozhibai.ai/api/story-request`（只接受來自 chaozhibai.ai 的請求）。

收到後做兩件事，任一成功就算收件：
1. LINE 推播完整申請內容給 `LINE_NOTIFY_TO`（沿用既有環境變數，不用新設定）。
2. 轉送 Apps Script（kind `story-request`），寫進報名試算表的「故事版申請」分頁。

**試算表這一步要重新部署 Apps Script 才會生效**：把 Code.gs 的 `recordStoryRequest_`、`STORY_HEADERS`，以及 doPost 裡 `story-request` 那一行貼進 Google 專案，「部署 → 管理部署 → 編輯 → 新版本」。沒重新部署之前，只有 LINE 推播，試算表不會有資料。

照片不再上傳檔案：表單只收照片連結（選填），沒附的話推播會寫「要跟對方要」。
改用之前的舊申請留在 chatgpt.site 的收件區，沒有搬過來。

## 藍新付款頁文字（2026-11-18 更新，連結 6ccU9q）
- 商品名稱：AI IP 兩日班｜2026/12/12–12/13 線上直播
- 商品說明：兩天線上直播，從零做出一個 AI 角色、一組帳號、第一支影片。不用露臉，不用會拍、會剪。含 12/16 線上回顧、課後 LINE 群、30 天錄影回看。工具積分另自購約 NT$1,500。退費規則見 course.chaozhibai.ai/refund
- 商店簡介（全商店共用，所有收款連結都會顯示）：超直白行銷股份有限公司｜AI 行銷影片製作與 AI IP 課程。販售內容為單次線上直播課程，一次付款，沒有訂閱或自動扣款。課程網站：course.chaozhibai.ai
- 有效期間：2026/11/4–12/11（欄位只能選日期）。金額 NT$2,900、Notify URL、連結代碼、付款方式都沒動。
- 付款頁不寫接案池：付款頁的文字等於買到的東西，接案池的說明與條件留在課程站。
- 上面「上線前確認」第 2 點說的舊課名與實體課程，已在這次改掉。


## 2026-12-17 第二期換期（2027/1/23–24，NT$4,900）

### 改了什麼
- **期別資訊改由課程站帶入**：課程站送報名資料給 Apps Script 時多帶一個 `term`（課程名稱、金額、付款截止時間），加上原本的 `version`（同意版本）。Code.gs 不再寫死期別，只檢查格式：`version` 要符合 `YYYY-MM-DD-ai-ip-vN`；`term.name` 1–60 字、`term.amount` 1–200000 的整數、`term.closesAt` 要是看得懂的時間。
- **截止判斷**用課程站帶來的 `term.closesAt`；試算表「課程」「金額」「同意版本」三欄寫的也是帶進來的值。
- **重複手機只在同一期裡比**（第 14 欄「同意版本」相同才算重複）。第一期填過表的人，第二期可以再報。
- `doGet` 改回 `{"ok":true,"service":"course-registration","accepts":"term-from-site"}`，看到 `accepts` 這一項就代表新版已經部署。
- `recordPayment_`（付款紀錄）、`recordStoryRequest_`（故事版申請）、表頭欄位、指令碼屬性都沒動。第一、二期的報名寫在同一個「報名名單」分頁，用「課程」欄分。

### 部署步驟（Google 這邊，只有這一次要做）
1. 打開上面那個 Google 專案，把 `Code.gs` 整個換成本資料夾的 `Code.gs`，存檔。
2. 右上「部署 → 管理部署作業 → 編輯（鉛筆）→ 版本選『新版本』→ 部署」。**不要選「新增部署作業」**，那樣網址會變。
3. 指令碼屬性（`REGISTRATION_SECRET`、`REGISTRATION_SHEET_ID`）不要動。

### 順序
**Google 先部署，課程站後上線。** 反過來的話，課程站送出的新版本代號舊程式不認得，報名表會一直顯示「暫時無法確認收件結果」。
先部署 Google 沒有風險：第一期已經在 2026/12/11 截止，舊版課程站不會再送報名進來；付款通知和故事版申請走的是另外兩條，不受影響。

另外有一道保險：`src/lib/course-registration.ts` 的 `paymentUrl` 還是 `TODO_NEW_LINK` 佔位字樣時，正式站（Vercel production）的建置會直接失敗、網站留在上一版。先把藍新新連結換進去再推。

### 怎麼確認
- 瀏覽器打開網頁應用程式網址（上面 `COURSE_REGISTRATION_WEBAPP_URL` 那一條），畫面上那一行字要有 `"accepts":"term-from-site"`。
- 課程站上線後，用一筆測試資料填報名表：試算表「報名名單」最下面多一列，「課程」是 `AI IP 兩日班｜2027/1/23–24`、「金額」4900、「同意版本」`2027-01-23-ai-ip-v2`。測完把那一列的付款狀態改成「已作廢」。
- 本機測試：`node tests/course-registration-receiver.test.mjs`、`node tests/course-registration-api.test.mjs`、`node tests/course-registration.test.mjs`。

### 下次換期要改哪些地方（Google 不用再動）
1. `src/lib/course-registration.ts`：`registrationVersion`（日期換成新一期開課日、v 加一）、`paymentUrl`（藍新新連結）、`registrationClosesAt`、`registrationTerm` 的名稱與金額。
2. `src/data/course.ts`：`refundRules`、`getPricing()` 的金額與標示、`days`、`poolSteps` 和 `faqs` 裡的日期。
3. `src/components/CourseRegistration.tsx`：`STORE_KEY` 和報名區開頭那兩行日期文字（金額會自己跟著 `registrationTerm.amount`）。
4. 寫死日期的頁面文字：`src/app/page.tsx`（首頁標籤、上課時間、費用說明、課程結構化資料的日期）、`src/app/refund/page.tsx`、`src/app/terms/page.tsx`、`src/app/llms.txt/route.ts`、`src/data/site.ts`、`src/components/GuideShell.tsx`、`src/components/CourseFit.tsx`。
5. `src/content/guides/*.mdx` 裡寫到上課日期、時間、費用、回顧日、LINE 群期限的句子（全站搜尋上一期的日期最快）。

## 2026-12-17 付款成功後自動對帳、寄確認信

### 做什麼
藍新付款成功 → 課程站 `/api/newebpay-notify` 驗章後轉送 Code.gs（多帶 `term`：這一期的同意版本、名稱、金額；`mail`：確認信的寄件名稱、主旨、內文）→ Code.gs 到「報名名單」找**同一期、金額相同、狀態還是「待付款」**的那一列（先比手機，對不到再比 Email）→ 找到就把那一列標成「已付款」、填藍新交易編號與付款日期，並用 `MailApp` 寄確認信到**報名表填的 Email**。

- 信從擁有這個 Apps Script 專案的 Google 帳號寄出（就是擁有報名試算表的那個信箱），學員直接回信會回到那裡。
- 信的內容在課程站 `src/lib/course-registration.ts` 的 `paidMail()`（2026-12-18 起含課前工具包，最前面先請學員加入課程 LINE 社群）。改信只要改課程站、推上線，**Google 不用重新部署**。
- 課程 LINE 社群的加入連結和參加密碼**不寫明文**（這個倉庫是公開的）：加密成一串放在 `src/lib/course-community.ts`，鑰匙從正式站的 `LINE_CHANNEL_ACCESS_TOKEN` 算出來。換連結、換密碼或 LINE 權杖重發後，照 `scripts/seal-course-community.mjs` 開頭的說明重新產生。打開 `/api/newebpay-notify` 看到 `community:on` 才算對上；`off` 時信裡會改寫「另外傳給你」，LINE 付款通知會多一行提醒手動傳。`{{name}}`、`{{amount}}`、`{{course}}`、`{{tradeNo}}` 會被換掉。
- 對不到（別的課程走同一個通知網址、付款時填了不同的手機和 Email、同一個人重複付款）：付款紀錄照記，報名名單不動、不寄信。
- 「付款紀錄」分頁多一欄「確認信」：`已寄`、`報名名單對不到`、`寄信失敗`、`今天的寄信額度用完了`……。
- LINE 付款通知最後一行會寫結果：已自動寄出／對到了但信沒寄出／對不到要人工處理。LINE 最多等試算表 9 秒，等不到就先發。
- 取號完成、交易失敗不寄信。藍新重送同一筆通知不會重複記、重複寄（順手修掉原本比對事件名稱永遠對不上的問題）。
- 「付款紀錄」的交易編號到 Email 那幾欄改成純文字，免得長數字被四捨五入、手機開頭的 0 不見。

### 部署（Google 這邊）
寄信多了一個權限（以帳號身分傳送電子郵件）。**先授權、再部署**，順序反了整支程式（含報名表）會停擺：
1. Code.gs 整個換成本資料夾的版本，存檔。
2. 編輯器上方函式選單選 `authorizeMail` → 執行 → 照畫面授權（未驗證的警告：進階 → 前往 → 允許）。執行記錄出現「寄信權限正常，今天還可以寄 N 封」。
3. 「部署 → 管理部署作業 → 編輯 → 新版本 → 部署」。不要新增部署作業。
4. 打開網頁應用程式網址，那一行字要同時有 `"accepts":"term-from-site"` 和 `"mail":"on-paid"`。看到授權或錯誤畫面就回到第 2 步。

Gmail 一般帳號用 `MailApp` 一天可寄 100 封，夠用。

### 測試
`node tests/payment-confirmation-receiver.test.mjs`（假的試算表與 MailApp）、`node tests/newebpay-notify-route.test.mjs`（假的 fetch）。
真的流程只能用一筆真的付款驗：上線後用自己的手機和 Email 填報名表、刷 4,900，看信有沒有到、LINE 通知最後一行、報名名單那一列，再到藍新後台退款。

### 下次換期
`src/lib/course-registration.ts` 的 `paidMail()`（主旨和內文裡的日期、時間、工具價格說明）跟著期別一起改；新一期的 LINE 社群連結和密碼照上面的方式重新加密，換掉 `src/lib/course-community.ts` 那一串。
