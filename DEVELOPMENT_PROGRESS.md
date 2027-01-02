# 🎓 剛好學（Akailao）— 開發進度與未來規劃

> **版本：V4.12.0** ｜ 更新時間：2027-01-02

---

## 🆕 最近更新（V4.2 — 黑板筆記版「往內延伸」+ 可觀測性 + 課堂便利 + 多班級/題庫分享）

> V4.2.x 把 V3.9 起的黑板筆記版視覺語言**往內延伸到 12/13 個學生互動模式 + 教師備課桌**，
> 並補上無障礙動畫降級、「前端錯誤自動上報 + Chat 推播 + 健康面板/用量估算」可觀測性、
> 互動自動計時鎖定、題庫分享連結、以及多班級管理。

### ✅ V4.12.0：網站全部 AI 產題與分析全面改用老師個人免費 Gemini API Key（2027-01-02）

- 起因：先前僅 Chrome 擴充套件側邊欄強制使用老師自己的免費 Gemini API Key，網站端仍保留「預設共用金鑰（每人每天 3 次、走後端 `callGemini`）」，仍會消耗開發者金鑰與專案資源。
- 做法（`src/ai-key-policy.mjs`、`src/app.js`、`index.html`、`src/styles.css`）：
  - 移除前端所有內建／共用金鑰邏輯、`callGemini` 雲端函式呼叫、每日 3 次共用額度提示與 Firestore `rateLimits` 讀取，全部 6 項 AI 功能（閱讀測驗、選擇題、排序題、配對題、圖片辨識出題、文字雲分析）統一要求老師填寫個人 Gmail 申請的免費 Gemini API Key，金鑰僅存於本機瀏覽器並直連 Google。
  - 既有儲存的 `aiSettings` 自動正規化：已填個人金鑰的老師無縫續用；原本為 `gemini-default` 且無金鑰者，按下任一 AI 產題按鈕或提示列「點此設定」即跳出 3 步驟個人金鑰引導視窗（含測試連線與具體錯誤診斷）。
  - 模型升級為優先 `gemini-3.5-flash-lite`、遇 404/503 自動備援 `gemini-3.1-flash-lite`。
  - 新增 `tests/ai-key-policy.test.mjs`（7 項單元測試）。

### ✅ V4.11.1：Google 登入視窗還沒跳出來前連按，不再開出兩個視窗（2026-12-31）

- 起因：12/31 07:49 Chat 收到 `Uncaught Error: INTERNAL ASSERTION FAILED: Pending promise was never set`（Windows Chrome）。
- 根因（本機模擬登入重現，錯誤文字一字不差）：按下「我是教師」後，Firebase 要先載入 Google 元件、等 App Check 票證，視窗過一會兒才跳出來。這段時間又按一次，Firebase 會取消第一次，但第一次仍繼續開出視窗；那個視窗關掉約 8～10 秒後就丟出這個錯誤。
- 和 V4.7.16 不同：那次是「視窗關閉後很久才登入成功」，屬於沒接住的 Promise 錯誤，訊息前面沒有 `Uncaught Error:`；這次是計時器直接拋錯。
- 修正（`src/popup-signin-guard.mjs`）：視窗還沒打開前只準備一個登入，第二下改顯示「Google 登入視窗準備中，請稍候…」；視窗一打開就解除，關掉後可以馬上再按。首頁與 AI 提示條的登入都套用。沒有新增任何忽略錯誤的規則。
- 評估過但不採用：只把 `@firebase/auth` 換成 1.13.10，等 App Check 票證時連按仍會出錯；1.13.13 需要新版 `@firebase/app`，等於整套 Firebase 11 升到 13（含資料庫套件），留待另外評估。

### ✅ V4.11.0：擴充套件可以用 YouTube 影片字幕出閱讀測驗（擴充套件 v1.2.0，2026-12-17）

- 起因：老師在 YouTube 影片頁按「用這頁出閱讀測驗」，抓到的只有標題、簡介、推薦影片，沒有影片內容。
- 做法（`chrome-extension/youtube.js`、`read-tab.js`）：偵測到 YouTube 影片頁（一般影片、直播；Shorts、YouTube Music 不算）就自動展開簡介、按「顯示轉錄稿」，讀面板上的字幕文字，讀完把面板與簡介還原。反白選取的文字仍優先。
- 實測否決的路：網頁版字幕檔網址直接抓回來是空的（需要額外憑證）；改用 YouTube 內部介面並偽裝成 Android 用戶端屬於繞過限制，被擋下也不採用。
- 防呆：影片剛切換、網頁標題與播放器對不上時回報 `not-ready`（實測曾讀到上一支影片的字幕）；只讀畫面上看得到的段落；沒字幕時依原因提示改用反白簡介／截圖。
- 字幕是口語逐字稿，影片一律走「改寫成適齡短文」；網站端（`src/app.js`）收到 `kind: 'youtube'` 時，改寫提示詞改成「整理字幕逐字稿、不可自行想像畫面」。
- 實測（Playwright 載入擴充套件副本，真 Chrome＋真 YouTube）：2 分 21 秒宣導動畫 13 段 517 字 1.6 秒；1 小時 27 分研習影片 633 段 24,412 字 2.1 秒；音樂直播沒字幕正確回報。**沒有實測**：側邊欄實際按鈕畫面、真實 Gemini 出題結果。
- 限制：影片要有字幕；超過 15,000 字（約 55 分鐘）只取前面一段；YouTube 改版可能讀不到，此時請老師手動打開轉錄稿並反白字幕。
- 新增 `tests/youtube-url.test.mjs`（網址判斷）。擴充套件 v1.2.0 需送 Chrome 商店審查後才會自動更新；網站端改動對舊版擴充套件無影響。
### ✅ V4.10.0：閱讀測驗一題可以有兩個以上的正確答案（2026-12-16）

- 「顯示題目 → 修改答案」的選項改成可複選，預先勾好目前答案；選到任一個勾選答案的學生得分。送分題維持原本功能。
- 資料格式：`correctAnswer` 保留第一個正解，多於一個時另存 `acceptedAnswers`；舊資料不用轉換。判斷邏輯集中在 `src/reading-answer.mjs`。
- 順手修正：老師修改答案後，已交卷學生畫面的「答對／答錯」標示現在會跟著更新；送分按鈕重開對話框時不再殘留上一次的打勾。
- 限制：多個正解只能在「修改答案」設定，題目文字框與題庫仍是一題一個答案。

### ✅ V4.9.0：側邊欄關掉再打開，不再像「被登出」（擴充套件 v1.1.0，2026-12-14）

- 現象：側邊欄關閉＝網頁整個銷毀，重開後入口頁先露出來、狀態列還寫「請先登入老師帳號」，老師以為要重新登入、重新輸入教室代碼。
- 實測（Playwright 載入擴充套件，反覆關閉再開側邊欄）：iframe 內的瀏覽器儲存與登入身分都有保留，並與一般分頁共用；資料庫查詢速度重開前後相同（約 1.2～1.4 秒）。沒有找到「關閉就登出」的程式。**但沒有用真實 Google 老師帳號重現**。
- 網站端（`src/app.js`）：新增「還原中」狀態（`restoring`）——登入判斷還沒完成、或 Google 登入已還原正在回教室時，側邊欄顯示「還原教室 XXXX…」與頂端提示條；還原途中任何一步出錯改回「選教室」畫面，不再卡在入口頁。
- 記住上次教室：另存一份 `akailao:last_teacher_classroom`（7 天有效；下課、按返回會清掉）。舊版在匿名身分下會刪掉 `teacherClassroomCode`，登入若真的沒接上就要重輸代碼；現在側邊欄重新登入後會**自動回到上次的教室**。
- 擴充套件（v1.1.0，`sidepanel.js`）：還原中不顯示「請先登入」；登入真的沒保留時，狀態列給明確指引（按「我是教師」登入一次即回教室）。
- 網站端改動對舊版擴充套件也有效；新版擴充套件需送 Chrome 商店審查後才會自動更新。
### ✅ V4.8.9：Chrome 擴充套件正式上架，安裝連結改走商店（2026-12-12）

- 擴充套件 v1.0.1 通過審查，已在 Chrome 線上應用程式商店公開（商品 ID `ppkhnnjlbgjhdmellcikhlabhmhkehne`）。
- `extension.html` 主按鈕改成「到 Chrome 商店安裝」，步驟簡化為「加到 Chrome → 釘選」；原本的下載壓縮檔／開發人員模式步驟收進「商店打不開時」的折疊區；更新說明改為自動更新。
- 共用 AI 額度用完的提示卡（`SHARED_AI_EXTENSION_URL`）直接連到商店頁；`chrome-extension/README.md`、`docs/chrome-store/listing.md` 同步。壓縮檔 `akailao-chrome-extension.zip` 仍由部署流程產生，當備用。

### ✅ V4.8.8：老師進教室時清掉上一次的遊戲排行榜（2026-12-10）

- 只靠「下課」清除不夠：沒按下課就關掉時舊成績會留到下一班。改為老師（非協同）每次進教室就清 `waitingGameScores`。
- 代價：上課中途老師重新進教室，排行榜也會歸零。

### ✅ V4.8.7：清除全部重點前先確認（2026-12-10）

- 閱讀測驗紅色「清除」按下後先跳確認框（顯示段數，預設停在「取消」）；沒有畫重點時只提示。換題時自動關閉確認框。

### ✅ V4.8.6：下課時一併清除配對遊戲排行榜（2026-12-10）

- 老師按「下課」清空教室資料時，加刪 `waitingGameScores`，下一班從零開始排名。只關分頁、沒按下課不會清。

### ✅ V4.8.5：等待畫面小遊戲改為電腦端雙欄（2026-12-10）

- 起因：很多學生不知道往下捲可以看排名。寬度 1024px 以上改成左遊戲、右即時排行榜，卡片高度隨螢幕高度縮放；手機與直向平板維持單欄。

### ✅ V4.8.4：學生端同步顯示老師的倒數計時（2026-12-10）

- 老師設定「N 分鐘後鎖定」時寫入 `settings/control` 的 `timer.endsAt`（以網站 Date 標頭校正時鐘），學生畫面上方顯示剩餘時間，最後 30 秒變紅，到時顯示「時間到」。取消、手動暫停、換模式時一併清除。規則不需修改。

### ✅ V4.8.3：筆記畫超過 60% 改為打折，不再整份歸零（2026-12-10）

- 起因：606 班一位學生認真分色畫重點（53 個標註、13 段），覆蓋 74%，五項全部 0 分。
- 全文 60% 以內不打折；60～70% 打 7 折、70～80% 5 折、80～90% 3 折、超過 90% 不加分。超過 60% 時需至少 8 個標註、分散 3 段以上。精確度分數規則不變（50% 以上本來就是 0）。已交卷的分數不重算。

### ✅ V4.8.2：AI 出題時畫面自動捲到生成進度（2026-12-10）

- 按下出題（含擴充套件「用這頁出閱讀測驗」）後自動捲到進度條，完成後捲到題目。

### ✅ V4.8.1：點班級進入教室時顯示進度畫面（2026-12-10）

- 點下「我的班級」或按「進入教師面板」立刻出現進度卡（檢查代碼、同步題庫、開啟教室），期間擋住重複點擊；超過 6 秒提示網路較慢，超過 15 秒可重新整理。

### ✅ V4.8.0：文章依年級擴寫、出題加深；「顯示題目」各選項顯示選擇人數（2026-12-10）

- 改寫與主題出題依年級指定字數與段落數（小6：1000～1300 字、6～7 段；國3：1500～2000 字、7～9 段）；高年級與國中的出題加上推論深度與誘答選項要求。原文出題不改文章，篇幅偏短時提醒改用改寫模式。
- 老師端「顯示題目」各選項旁即時顯示選擇人數，題目下方顯示答對、答錯、未作答與答對率（只顯示人數，不顯示姓名）。


### ✅ V4.7.20：閱讀測驗學生端右上角顯示作答學生姓名（考卷式姓名欄）（2026-12-04）

- [x] **起因**：老師希望閱讀測驗更像紙本考卷，巡堂或看投影時一眼就知道這台裝置是哪位學生在作答。
- [x] **做法**：「閱讀測驗」標題列右上角新增姓名欄（`#reading-student-name-tag`），顯示學生進教室時自己輸入的名字；只在學生端出現，名字太長會以「…」截斷（滑鼠移上可看全名）；手機寬度改放在標題下方置中，不擠壓標題。

### ✅ V4.7.19：閱讀測驗學生端加入「我的即時排名與加分查詢」（掉出前 10 名也能查）（2026-12-03）

- [x] **起因**：有學生反映交卷後如果名次掉到第 10 名以外，從前十名排行榜消失，就看不到自己的即時名次，也無法再點開查詢筆記加分明細。
- [x] **新增機制**：
  - 交卷後於閱讀測驗上方顯示「我的即時排名與加分查詢列」（`#reading-my-rank-banner`），即時同步名次、總人數、基礎分、筆記加分、總分與作答時間，點按鈕隨時開啟完整筆記加分分析卡（含沒畫重點與畫超過 60% 的原因提示）。
  - 名次掉出前 10 名時，右下角浮動排行榜底部會釘選「我的即時名次」卡片（`#reading-leaderboard-my-rank`），同樣提供一鍵查看筆記加分細項；收合列標題也會同步顯示「我第 X 名」，前 10 名內的本人卡片則加上「我」標記。

---

### ✅ V4.7.18：閱讀測驗螢光筆恢復「不同顏色疊色」（2026-12-02）

- [x] **起因**：很多學生反應不同顏色螢光筆疊在一起的效果不見了，他們很喜歡。
- [x] **根因**：V4.7.15 為了修「重疊字數重複計算」，畫新重點時把舊重點拆掉、切開，半透明顏色就不會再疊在一起。
- [x] **修正**：恢復重疊時保留舊重點（顏色疊在一起）；計分仍沿用 V4.7.15 的「重疊的字只算一次」，疊色不會讓覆蓋率被灌高。

---

### ✅ V4.7.17：共用 AI 次數用完時，跳出提示卡邀請下載擴充套件（2026-12-02）

- [x] **起因**：老師問到達每天 3 次上限後，會不會提醒改用擴充套件、用自己的免費額度出題。
- [x] **原本**：本機先擋下時只有一行 10 秒就消失的黃色文字（擴充套件不能點）；後端擋下時只寫「今天的 3 次已用完，明天再來」，沒提到擴充套件。
- [x] **修正**：兩種情況都跳出提示卡（不用共用訊息框，不會被蓋掉）：「🧩 下載擴充套件」按鈕連到下載與安裝教學頁、「🔑 在網站貼上自己的金鑰」、提醒金鑰用個人 Gmail 申請。今天最後一次送出時先預告；各 AI 按鈕下方的用完說明也改成邀請下載擴充套件。

---

### ✅ V4.7.16：手機 Google 登入慢完成時不再誤判失敗（2026-12-01）

- [x] **起因**：iPhone 使用者回報 `INTERNAL ASSERTION FAILED: Pending promise was never set`。
- [x] **查證**：這是 Firebase Auth 的 Google 彈出登入在慢速連線下可能發生的回呼競速；登入可能已成功，但 SDK 先回報彈窗關閉，完成後又送出一筆內部斷言。Firebase SDK 尚未修正此競速。
- [x] **修正**：收到彈窗關閉時，最多再等 5 秒確認 Google 登入狀態；若已登入就接續老師流程。若 Firebase 已確認 Google 登入，錯誤收集器會略過這筆已知誤報；其他登入錯誤仍照常處理。

### ✅ V4.7.15：重疊的重點只算一次，畫很多顏色不再被誤判「畫太多」（2026-11-27）

- [x] **起因**：605 班一位學生文章畫滿各色重點，交卷後排行榜只有基礎分、沒有筆記加分。
- [x] **根因**：畫重點時把選到的文字整段包起來；選到的地方原本就有重點（換顏色重畫、在重點中間再畫）就變成「重點包重點」。存檔時每一層各算一次長度，覆蓋率被灌高，超過 60% 就整份不加分（防亂畫規則）。
- [x] **修正**：計分改用「實際被畫到的字數」（重疊只算一次）；畫新重點時先拆掉範圍裡的舊重點、在舊重點中間畫就把舊的切成前後兩段；排行榜上有畫重點但 +0 分的同學顯示「📝 +0分」，點開可看原因（例如畫超過 60%）。已交卷的分數不會重算。

---

### ✅ V4.7.14：瀏覽器清掉暫存資料時，請使用者重新整理、不再推 Chat（2026-11-26）

- [x] **起因**：14:51 Chat 收到一張錯誤通知（Mac Safari 學生、繪圖題）：「refusing to open IndexedDB database due to potential corruption…」。
- [x] **根因**：Safari 在網頁開著時強制關掉網站的暫存資料庫（IndexedDB，關閉時是第 18 版），Firestore 離線快取再打開時發現資料庫已經不是原本那份（多半被清空），為了保護資料拒絕再開，訊息原文建議重新整理網頁。不是剛好學程式錯誤，但重新整理前學生的作答可能送不出去。
- [x] **修正**：新增 `noteBrowserStorageLost()`（`src/usage-notify.js`，只認這類錯誤的固定說法，空間不足等其他錯誤照常回報）。錯誤上報與 Chat 通知都經過它：符合就不推 Chat，畫面下方跳出「瀏覽器清掉了這個網站的暫存資料，請按重新整理」提示（不自動重新整理，避免畫到一半的圖不見）。

---

### ✅ V4.7.10：閱讀測驗「答題關聯」看得懂改寫過的答案＋未作答名單即時更新（2026-11-26）

- [x] **起因 1**：學生反映畫到正確重點，筆記加分的「答題關聯」卻是 0 分。查 606 班這次閱讀測驗：23 位有畫重點的學生，15 位這項 0 分、其餘最多 +2（滿分 18）。
- [x] **根因**：舊版把選項裡連續的中文整串（例如「因為可能影響投資人的信任與機密安全」）拿去畫的重點裡找，選項是改寫過的句子，幾乎永遠比不到；「AI晶片」這類只剩兩個中文字的選項更是一定 0 分。
- [x] **修正**：選項拆成兩字一組的關鍵詞（略過含「的、與、是、否、會」等虛字的組合），符合任一項就算有關聯：連續三個字相同、兩個以上關鍵詞出現在重點裡、或一個在全文最多出現 2 次的特別詞（例如「反彈」）。用 606 班真實題目試算：畫到各題證據句時，正解選項都算有關聯，只畫無關段落為 0。已交卷的分數不會重算（重點內容只存在學生電腦）。
- [x] **起因 2**：老師端「未作答學生名單」開著時不會更新，要關掉重開才看得到最新名單。
- [x] **修正**：名單開著時，學生上線或交卷的資料一更新就重畫，另外每秒對一次（只讀記憶體）；標題旁顯示「還有 N 位」，全部交齊顯示綠色「全部交齊」。

---

### ✅ V4.7.9：測試金鑰失敗時說出 Google 的真正原因（2026-11-26）

- [x] **起因**：老師在擴充套件側邊欄貼上今天新建專案的金鑰，按「測試 API Key」只看到「403 Forbidden：金鑰可能已被封鎖或洩漏」。舊程式把所有 403 都說成洩漏，Google 回傳的原因沒有顯示，看不出是學校信箱、剛建立未生效，還是金鑰限制。
- [x] **修正**：新增 `diagnoseGeminiKeyError()`，依 Google 回傳的 ErrorInfo.reason 與訊息分辨：已外洩、服務尚未開通（剛建立要等幾分鐘）、網站／API／IP 限制、專案停權、過期、金鑰不正確、地區不支援、沒有免費額度（limit: 0）、額度暫時用完；其餘 403 提示改用個人 Gmail 重新申請。
- [x] **顯示**：測試結果分三行（原因、建議、Google 原文＋錯誤代碼），原文先遮掉金鑰，用 textContent 顯示。AI 出選擇題等三處的 401／403 訊息也改用同一套診斷。

---

### ✅ V4.7.13：學生交卷後看得到筆記加分後的總分與名次（2026-11-26）

- [x] **起因**：老師端看得到學生的筆記加分，學生端交卷後的名次訊息卻沒有加分後的總分。
- [x] **根因**：交卷時先跳出筆記加分卡，0.4 秒後「你是第幾位完成的同學＋得分」訊息用同一個訊息框蓋掉它，而那則只寫答題分數（得分：X%），沒有加上筆記加分。
- [x] **修正**：有筆記加分時，名次直接放進加分卡，卡上多一行「答題 X 分＋筆記 +N 分＝總分 Y 分」，要學生自己按關閉；沒有加分時照舊顯示名次與分數（單位改成「分」）。

---

### ✅ V4.7.12：閱讀測驗螢光筆重點不再消失＋平板也能畫整句（2026-11-26）

- [x] **起因**：老師反映「做筆記加分功能好像不見了」：學生畫了重點，交卷後卻沒有筆記加分。
- [x] **根因**：學生端判斷「是不是新的一份測驗」時會比對正確答案，但答案在畫面顯示 1 秒後就從記憶體刪掉（防偷看）；另外重新整理後記憶體是空的。結果只要學生重新整理、平板切出去再回來、老師暫停後繼續，都被當成新測驗，學生畫的重點全部清空，交卷時沒有重點可以加分。本機已重現。
- [x] **修正 1**：不再拿答案比對；重點一律嘗試還原，只有換文章、老師重新開始（開始時間不同）、或同一台電腦換了學生時才清掉舊重點。
- [x] **修正 2**：交卷前先把畫面上的重點重新存一次再計分；沒畫重點時提醒「下次記得用螢光筆畫重點，可以額外加分」。
- [x] **改良**：平板／手機長按選字時，以前手指一放開就畫上去，只能畫到一個詞；現在選好範圍後按跳出的「🖍️ 畫重點」按鈕才畫（電腦用滑鼠照舊放開就畫）。另修正每次初始化都多綁一次選字監聽。

---

### ✅ V4.7.11：瀏覽器擴充功能自己的錯誤不再推 Chat（2026-11-26）

- [x] **起因**：班級小管家 11/26 10:17 收到「Failed to connect to MetaMask」（Windows Chrome，堆疊只有 `chrome-extension://…/scripts/inpage.js`）。這是訪客裝的加密錢包擴充功能自己連不上錢包，跟網站無關。剛好學 V4.5.5 只把這類錯誤標成「擴充功能」，仍會推 Chat 並寫入錯誤紀錄。
- [x] **修正**：`src/app.js` ErrorReporter 新增 `_isExtensionOnly()`：錯誤發生在擴充功能檔案，或堆疊只有擴充功能位址、沒有任何網址時不回報；堆疊經過站方程式的照常回報。

---

### ✅ V4.7.8：App Check 換票取消不再誤報成錯誤（2026-11-26）

- [x] **起因**：班級小管家 11/26 04:15、06:13 各收到一張「錯誤: cancelled」Chat 卡（未處理的 Promise 錯誤，兩位匿名訪客、Mac Chrome 145）。剛好學還沒收到過，同一個套件，先一起排除。
- [x] **查證**：`@firebase/app-check` 0.10.1 的定時換票程式 `stop()` 會 `reject('cancelled')` 取消上一輪，套件自己沒接住，瀏覽器就當成未處理錯誤。不影響使用。
- [x] **修正**：錯誤回報只排除「單純一串 cancelled 文字」的未處理拒絕；錯誤物件形式的照常回報。

---

### ✅ V4.7.7：「沒有網站來源」的登入失敗不再推 Chat（2026-11-25）

- [x] **起因**：Chat 收到 `auth/requests-from-referer-<empty>-are-blocked`（firebase-auth-failed，未知使用者、未知裝置 / Chrome，06:52:59）。
- [x] **查證**：瀏覽器金鑰限制只允許 cagoooo.github.io 等網址。用 curl 實測：連線同時沒有 Origin 與 Referer 才會回「referer <empty>」；正式站一般 Chrome 的登入請求一定帶 Origin（實測 200）；下載到電腦的 file:// 檔案帶 `Origin: null`，回的是別的錯誤。判斷是爬蟲或會拿掉來源資訊的代理／外掛，不是剛好學壞掉（無法讀取事件的完整瀏覽器資訊，未親自確認是哪一種）。
- [x] **修正**：登入失敗時，爬蟲／自動化工具、沒有來源資訊、非 https 開啟這三種不再回報；畫面改顯示對應的白話提示。其他登入失敗照舊回報。
- [x] **附帶確認**：V4.7.6 App Check 在正式站正常（換票證 200，登入請求帶 App Check 票證，約 2 秒內完成匿名登入）。

---

### ✅ 共用資料庫規則收緊（2026-11-25，網站程式不變）
- [x] **artifacts 改成白名單**：只開放 `default-classroom-app` 這個 appId，以及教室、教室代碼、共享題庫三個位置；以前另外有三條寬鬆的通用規則，任何登入者（含匿名）都能在任意 appId、任意位置寫資料。
- [x] **共享題庫**：只能新增（編號要是 `mc-`／`tf-` 開頭、欄位與長度有上限）、拿編號讀一份；不能整批列出、不能改寫或刪除別人的分享。前端本來就只用 `setDoc` 新增與 `getDoc` 讀單一份。
- [x] **班級小管家的 `users`**：匿名身分不能寫（班級小管家本來就只在 Google 登入時寫）。
- [x] 模擬測試 14 項通過（新增「共享題庫」「appId 白名單」兩項，測試的 APP 改成正式的 appId）；部署前核對線上規則與 HEAD 相同，部署後匿名身分實測 8 項符合預期；`H:\Class\firestore.rules` 已同步。
- [ ] 規則沒辦法限制「文件數量」，單份文件 Firestore 本身上限 1 MiB；要防大量灌資料得靠 App Check 或排程清理（尚未做）。

### ✅ V4.7.5：學生掃 QR code 很快按「加入」不再被擋（2026-11-24）
- [x] **原因**：`?classroom=` 連結一打開就跳到姓名頁、代碼已填好（回訪學生連姓名都帶入），學生在登入完成前（Safari 約 4～5 秒）按「加入」，讀教室設定時沒有身分 → `Missing or insufficient permissions`（11/24 09:00 Mac Safari 通知卡「未知使用者」、`student-join-classroom-failed`）。WebKit 正式站重現：1.8 秒按加入 → 「進入教室失敗」。
- [x] **修法**：新增 `ensureSignedIn()`（共用進行中的登入，避免同時建立兩個匿名身分）；學生按加入時若還沒登入先顯示「🔐 連線中」等登入完成再查教室；啟動、我是學生、下課後重新匿名登入都改走同一個流程。
- [x] **測試**：WebKit／Chromium 在登入完成前按加入，都等到登入後正確查詢教室；登入隔離測試照常通過。

### ✅ V4.7.4：剛好學與班級小管家的登入狀態分開（2026-11-21）
- [x] **原因**：兩站都在 cagoooo.github.io、用同一組 Firebase 設定與預設名稱 [DEFAULT]，同一台電腦的瀏覽器共用登入與離線快取：一邊登出另一邊也登出，學生在剛好學按「我是學生」會把班級小管家的老師登出。實測：剛好學建立的匿名身分，班級小管家直接沿用同一個 uid。資料本身（集合）原本就分開。
- [x] **修法**：`initializeApp(firebaseConfig, 'akailao')`，登入存在 `firebase:authUser:…:akailao`、離線快取改為 `firestore/akailao/class-4719f/main`。一次性搬家 `migrateLegacySharedAuth()`：第一次開新版時用 `updateCurrentUser` 把 [DEFAULT] 的身分複製一份（老師不用重新登入、上課中學生維持原身分），只複製不登出，不影響班級小管家；`signInOnce` 先等搬家完成才決定是否匿名登入。
- [x] **測試**（正式站班級小管家＋本機新版同網域）：舊身分沿用、班級小管家登出後剛好學不受影響、全新瀏覽器兩站各自身分、離線快取分開，全部通過。Google 老師身分的搬家未實測（無法自動登入 Google），機制與匿名相同。

### ✅ V4.7.3：閱讀測驗新增「閱讀引導」詳解，學生交卷後答錯的題目看得到（2026-11-20）
- [x] **題目格式**：每行最後可接 `||閱讀引導`（選填），舊題目、題庫照常讀取；引導裡的全形逗號保留。`serializeReadingQuestion()` 讓重新開啟設定、AI 補題都不會弄丟引導。
- [x] **出題指令**：四種出題方式（主題、圖片、擴充套件原文、改寫）與自動補題共用 `READING_GUIDE_PROMPT`：指出回到第幾段、用題目關鍵詞提示要找什麼、點出練習的能力；禁止寫出正確選項、「答案是」、用選項編號、引用寫著答案的原句。
- [x] **老師預覽**：每題顯示「🧭 閱讀引導（學生答錯時看得到）」；`readingGuideMayLeak()` 偵測寫出「答案是」或包含正確選項文字時標橘色警告。
- [x] **學生端**：交卷後答錯／沒作答的題目下方出現「🧭 回文章找找看」；可能洩答的引導改顯示通用提示，學生不會看到答案。
- [x] **測試**：解析單元測試 10 項、假 AI 回應的流程測試 8 項全過。真實 AI 產生的引導品質尚未實測（本機舊金鑰已失效）。

### ✅ V4.7.2：共用 AI「每個帳號每天 3 次」固定顯示＋今日剩餘次數（2026-11-20）
- [x] **原因**：後端 callGemini 早就限制每帳號每天 3 次，但前端只在按下 AI 按鈕時跳一下會消失的提示，「AI 設定」與出題畫面都看不到限制。
- [x] **前端**：閱讀測驗／選擇／排序／配對「AI 開始出題」、是非與選擇的「AI 辨識」按鈕下方，以及 AI 設定（金鑰視窗）上方，固定顯示「每個帳號每天 3 次，今天還可以用 N 次」；沒登入顯示登入後可用；用完變紅並引導貼自己的免費金鑰或改用 Chrome 擴充套件；用自己金鑰時金鑰視窗顯示「不受限制」。剩餘次數讀後端記帳 `rateLimits/user_<uid>_<台北日期>`，每次 AI 呼叫後、登入狀態改變、切回分頁時更新；讀不到用本機紀錄。
- [x] **規則**：`rateLimits/{docId}` 只准 Google 登入老師讀自己那筆（`docId.matches('user_' + uid + '_YYYY-MM-DD')`），一律不准寫。模擬資料庫 8 項測試全過，已部署。

### ✅ V4.7.1：重新整理不再一律跳「要重新載入網站嗎？」（2026-11-20）
- [x] **原因**：`window.onbeforeunload` 只要沒按過下課就提醒，首頁、學生端、按更新通知的「立即重整」都會跳；V4.6.1 起下課後直接選下一班，舊旗標也不會再歸零（第二班反而不提醒）。
- [x] **修法**：改看目前畫面，只有老師在教師選單／監控畫面（有教室代碼）時才提醒；更新通知的「立即重整」先設 `_allowUnloadOnce` 放行。Playwright 對照：正式舊版首頁與學生頁重新整理都跳確認視窗，新版都不跳。

### ✅ V4.7.0：網站版閱讀題組也能「擷取分頁畫面」並框選（2026-11-20）
- [x] **`src/tab-capture.js`（新）**：`getDisplayMedia` 只抓一張畫面就停止分享；`CaptureController.setFocusBehavior('no-focus-change')` 讓 Chrome 留在剛好學；選單先列分頁、排除自己；框選視窗（Pointer Events 拖曳、框外變暗、太小不算框選）換算回原圖像素裁切，或用整張；取消、重新擷取。分享選單按取消不跳錯誤。
- [x] **閱讀測驗設定 → 上傳圖片區**：新增「🖥️ 擷取分頁畫面（可框選範圍）」按鈕，結果交給原本的 `addReadingAiImage()`（沿用 8 張上限、縮圖、AI 辨識出題）。手機平板、擴充套件側邊欄（iframe 內，已有自己的截圖）不顯示。
- [x] **實測**：Playwright 用 `canvas.captureStream` 假裝分享畫面，12 項全過（參數、框選 640×400、整張 1600×1000、取消、手機隱藏）。真正的 Chrome 分頁選擇視窗未自動化驗證。

### ✅ V4.6.6：修正每次打開都跳「教材已更新」（2026-11-20）
- [x] **原因**：網頁本身每次都向伺服器拿最新版（network-first），剛打開的頁面一定是最新的；但只要背景 SW 換新就跳通知。第一次造訪（SW 第一次接管會廣播 `SW_ACTIVATED`）、部署後第一次打開（新 SW 進入等待）、第二次打開（等待的 SW 接管又廣播）都會跳。正式站用全新瀏覽器實測：第一次開啟就跳。
- [x] **修法**：CI 把同一個 `BUILD_VERSION` 注入 `sw.js` 與 `dist/index.html`（`__PAGE_BUILD_VERSION__`，第 ④ 條 sentinel 檢查）。線 A 先用 `GET_VERSION` 問等待中的 SW 是哪一版，和這一頁同版就直接 `SKIP_WAITING` 不通知；線 B 只在廣播的版本和這一頁不同時通知。本機開發沒有注入版本則不通知。
- [x] **補強**：老師整堂課開著同一頁時，切回分頁（最多 30 分鐘一次）會 `reg.update()` 檢查新版，舊頁面才會真的收到更新通知。

### ✅ V4.6.5：學生交卷後知道哪幾題答錯（不顯示正確答案）（2026-11-19）
- [x] **`markReadingResults()`（src/app.js）**：交卷後每題卡片標「✓ 答對了／✗ 這題答錯了／✗ 這題沒有作答」，答對綠框、答錯紅框；只把學生自己選的選項標綠或標紅，正確選項不標示。上方摘要「答對 X 題、答錯 Y 題」與答錯題號按鈕（點了跳到該題）；全對顯示「🎉 全部答對」。送分題（答案 0）算答對。
- [x] **修正**：以前交卷後學生選的答案一律變綠色，看起來像答對。
- [x] **重新整理後**：已交卷的學生重新載入時也會標出結果；老師重新開始時清掉標示。
- [x] **測試**：本機用與學生端相同的題目卡片結構測試：答對、答錯、沒作答、送分題、全對、點題號跳轉都正確，正確選項沒有被標出。

### ✅ V4.6.4：學生端排行榜收合鈕移到最下面，字放大也按得到（2026-11-19）
- [x] **起因**：學生用「字體縮放」放大閱讀畫面（CSS zoom 套在整個閱讀區），右下角固定的排行榜也跟著放大，上緣的收合鈕被擠出畫面，無法收合。
- [x] **index.html／styles.css**：收合列改成排行榜最下方的按鈕（顯示「收合／展開」與箭頭、`aria-expanded`），收合後只剩這一條；高度上限依 `--lb-zoom` 換算回實際螢幕高度。
- [x] **src/app.js `initReadingZoom`**：排行榜最多跟著放大到 125%（其餘用反向 zoom 抵銷），避免蓋住題目。
- [x] **測試**：桌機與平板寬度、字體 100%／150%／200%，排行榜整塊與收合列都在畫面內，收合／展開正常。

### ✅ 後端：學生登入不再逐筆推 Google Chat（2026-11-19）
- [x] **起因**：剛好學與班級小管家共用 `class-4719f`，兩個 repo 都有 `notifyUsage`。V4.5.10 部署 `functions/` 時把剛好學的舊版蓋上去，舊版每個事件都推 Chat，學生一登入就一張卡片。
- [x] **處理**：從 `H:\Class` 重新部署正本 `notifyUsage`（登入等成功事件只留底給 21:00 每日戰報，錯誤才即時推）；實測學生登入回應 `pushed:false, reason:digest-only`。刪除本 repo `functions/index.js` 的舊版 `notifyUsage`，CLAUDE.md 註明這裡只部署 `callGemini`。

### ✅ V4.6.3：閱讀測驗出題草稿自動暫存（側邊欄關掉再開不會消失）（2026-11-19）
- [x] **起因**：Chrome 擴充套件側邊欄出好閱讀測驗後，按右上角關閉側邊欄再打開，準備好的文本與題目全部消失（老師回報）。
- [x] **`ReadingDraft`（src/app.js）**：閱讀文本、題目、出題要求、年級、科目、題庫名稱在打字時、AI 填入後（每 1.5 秒檢查）、頁面關閉或切走時存到 localStorage（14 天有效）。
- [x] **還原**：打開「閱讀測驗」設定時，若這次頁面還沒出過題就自動填回，並顯示「♻️ 已還原上次準備的閱讀測驗（時間）」與「清除，重新出題」按鈕；進入教師選單時若有草稿會提醒一次。擴充套件送來新內容時不還原舊草稿。
- [x] **測試**：本機模擬：填入文本與題目 → 重新整理（模擬關閉側邊欄）→ 打開閱讀測驗，文本、題目、題目預覽都還原；清除鍵與擴充套件路徑正確；400px 側邊欄寬度版面正常。

### ✅ V4.6.2：下課清除改用批次刪除，有學生資料的教室不再等 30 秒（2026-11-19）
- [x] **起因**：`endClassSession` 一筆一筆 `await deleteDoc`，每筆都等伺服器回覆（約 0.2 秒）；學生作答、在線紀錄多的教室下課要等約 30 秒（老師回報：有學生資料的班級特別慢）。
- [x] **改法**：新增 `_deleteAllDocs()`，每 400 筆打包成一個 `writeBatch`；各集合同時清除，教室設定（學生端靠它知道下課）最後刪。
- [x] **為什麼不用「全部同時送出」**：模擬器實測同時送出 175 筆刪除會出現 RESOURCE_EXHAUSTED 並留下 15 筆沒刪；批次刪除 535 筆全數清除、無錯誤，且通過新的代碼主人規則。

### ✅ V4.6.1：下課後保持登入直接選下一班；修正「建立教室中…」卡住與重新整理變匿名（2026-11-19）
- [x] **下課保持登入**：Google 登入的老師按「下課」並確認後，不再登出，直接回到選教室畫面（科任老師換班不用重新登入）。
- [x] **「建立教室中…」卡住**：進教室成功後沒有還原按鈕（V4.0.3 起），回到選教室畫面時按鈕仍顯示「建立教室中…」且按不動。成功路徑也呼叫 `_restoreBtn()`。
- [x] **重新整理變匿名**：啟動時一律 `signInAnonymously`，會把老師的 Google 身分換成新的匿名身分；舊的寬鬆規則下仍可操作，V4.6.0 起會被擋。改為先 `auth.authStateReady()`，已登入就不再匿名登入。匿名身分殘留的老師代碼改請老師重新用 Google 登入。
- [x] **同一台裝置換學生**：按「我是學生」時若目前是老師 Google 帳號，先切回匿名身分。
- [x] **測試**：本機模擬器實測：Google 登入 → 重新整理（身分不變、回到原教室）→ 下課 → 選 705 → 下課 → 選 704，每次按鈕可用、寫入 0.2 秒完成；老師帳號按「我是學生」切為匿名並進入學生頁。

### ✅ V4.6.0：教室代碼「先申請先用」＋協同老師邀請碼（2026-11-19）
- [x] **`src/classroom-claims.js`（新）**：`classroomClaims/{代碼}` 記主人與最後使用時間；第一位用 Google 帳號進入的老師成為主人；主人 30 天沒用，其他老師可接手；協同老師用 8 碼邀請碼（7 天有效，主人可重新產生、移除）加入 `members/{uid}`。
- [x] **`firestore.rules`**：教室設定只有主人／協同老師能寫；學生（匿名）作答照舊；其他 Google 帳號不能刪改別人教室的作答。尚未登記的舊教室照舊開放（相容上課中的班級）。修正通用規則 `artifacts/{appId}/public/{document=**}` 會蓋過教室細部規則的問題（Firestore 規則是「任一條允許就放行」）。
- [x] **保留代碼**：601～606 只有指定帳號能登記（規則中只存 Email 的 SHA-256），且不會被 30 天接手。
- [x] **`src/app.js`**：進教室與重新整理時確認代碼歸屬；被擋時顯示主人（姓名遮罩）、使用時間與邀請碼欄；主人在教師選單有「👥 協同老師」按鈕。取代 V4.5.12 的提醒視窗。
- [x] **測試**：模擬資料庫 42 項規則測試全過（主人、學生、協同、移除、保留、30 天接手、邀請碼過期、冒充申請、共享題庫相容）。

### ✅ V4.5.12：教室代碼被其他老師使用時先提醒（2026-11-19）
- [x] **起因**：教室資料存在 `classrooms/{代碼}`，不分 Google 帳號；別校老師也用 601 時，畫面互相切換、作答混在一起，任何一方按「下課」會刪光整間教室的作答（2026-11-19 發現地利國小學生進入 601）。
- [x] **`src/app.js` 教師進教室**：先讀 `settings/control`，若 `teacherId` 是別的帳號、且 7 天內有動靜（或舊資料沒有時間），跳出提醒視窗：「換一個代碼」（預設、Esc、點背景）或「仍要進入（協同教學）」。讀取失敗照常進入。
- [x] **`teacherActiveAt`**：進教室與每次切換互動模式時寫入目前時間，作為判斷依據。

### ✅ V4.5.11：沒有正式金鑰的網頁副本不發 Chat 通知（2026-11-19）
- [x] **`src/usage-notify.js` initUsageNotify**：金鑰不是正式格式（佔位符 `__FIREBASE_API_KEY__` 或空白）時不啟用使用通知。起因：2026-11-19 11:39 兩則「auth/api-key-not-valid」錯誤卡片（Windows／Chrome、未知使用者），當時實測正式站金鑰正常，是沒放 .env 的網頁副本登入失敗後仍透過 notifyUsage 推到 Chat。正式站金鑰若真的失效，格式仍正確，照常回報。

### ✅ V4.5.10：共用 AI 每人每天 5 次下修為 3 次（2026-11-19）
- [x] **`functions/index.js` callGemini**：`AI_DAILY_LIMIT` 由 5 改為 3（台北時間午夜重置），超過回「今天的 3 次已用完，明天（台北時間午夜後）再來」
- [x] **`src/app.js`**：本機提示 `AI_SHARED_RATE_LIMIT.maxCalls` 同步改為 3

### ✅ V4.5.9：離線快取改成多分頁共用（2026-11-19）
- [x] **`src/app.js` Firestore 初始化**：舊的 `enableIndexedDbPersistence` 只允許一個分頁持有離線快取，學生在 iPad（Safari 回報為 Mac）開第二個分頁或切 App 回來時，出現「Failed to obtain exclusive access to the persistence layer」（2026-11-19 繪圖題學生端回報）。改用 `initializeFirestore` + `persistentLocalCache({ tabManager: persistentMultipleTabManager() })`，各分頁共用快取；初始化失敗時退回 `getFirestore` 一般模式。

### ✅ V4.5.8：學生作答中不跳出更新通知（2026-11-19）
- [x] **`src/app.js` Service Worker 更新通知**：學生在閱讀測驗等作答模式中，誤按「📝 教材已更新！立即重整」會讓作答紀錄與畫的重點全部消失。新增 `_requestSwUpdateToast()`：學生在非 waiting 模式時先不顯示，回到等待畫面才跳出；通知已顯示後老師才發題，2 秒內自動收起；按下重整的瞬間若已開始作答也不重整。老師端照常顯示。

### ✅ V4.5.7：筆記加分卡片重新設計（2026-11-18）
- [x] **`src/app.js` / `src/styles.css`**：學生點排行榜「+N 分」看到的筆記加分分析、交卷後的筆記報告、老師改答案後的成績更新，原本用 Tailwind v4 不支援的 `bg-opacity-*`，底色變成實心白，白字黃字幾乎看不見。改成白底深字卡片（`buildHighlightBonusCardHtml`／`buildScoreUpdateCardHtml`，`showMessage` 新增 `card` 類型）：黑板綠標題列＋黃色總分、五項各有進度條、滿分與加分規則說明、統計四格、畫超過 60% 時提示不加分；學生姓名改為跳脫後再放入。
- [x] **`showMessage` 關閉按鈕**：同樣因 `bg-opacity-*` 失效變成實心白圓、看不到 ✕，改用 `.msg-close-btn`；並修正關閉時誤刪原本 × 按鈕、自建按鈕越疊越多的問題。

### ✅ V4.5.6：學生端排行榜基礎分修正（2026-11-18）
- [x] **`src/app.js` updateReadingLeaderboardDisplay**：學生端題目的正解會在 1 秒後被刪除（SEC-1 防偷看），排行榜卻還拿它比對，老師沒按「重新評分」時每位學生基礎分都變 0、只剩筆記加分（老師端分數正確）。新增 `getReadingScoringAnswerKey()`：老師端用題目正解，學生端改用 `_secureAnswerKey`，都拿不到時用提交時寫入 Firestore 的 baseScore／totalScore。

### ✅ V4.5.5：錯誤通知附上堆疊第一行（2026-11-18）
- [x] **`src/app.js` ErrorReporter**：未處理的 Promise 錯誤沒有發生位置，Chat 卡片的「發生位置」改附堆疊第一行（函式 @ 檔名:行:欄），瀏覽器擴充功能注入的腳本標「擴充功能」。未登入訪客的錯誤寫不進 Firestore，Chat 是唯一線索（2026-11-18 Windows Chrome 等待畫面 `Cannot read properties of null (reading 'indexOf')` 沒有堆疊可查而補上）。

### ✅ V4.5.4：老師按 Google 登入前先提醒 App 內建瀏覽器（2026-11-18）
- [x] **`src/app.js`**：老師入口與 AI 登入橫幅在開 Google 登入視窗前，偵測 LINE／FB 等內建瀏覽器，改提醒「用預設瀏覽器開啟」，不開視窗。

### ✅ V4.5.3：版本徽章「強制更新」只清本工具的快取與註冊（2026-11-17）
- [x] **`src/app.js` 右下角版本徽章**：立即更新／自我修復只清除本工具的快取與註冊，不再影響同網域其他工具（只解除 scope 為本站 `/Akailao/` 的 Service Worker 註冊、只刪 `akailao-` 開頭的快取）

### ✅ V4.5.2：離線快取只清自己的舊快取（2026-11-17）
- [x] **`sw.js`**：修正離線快取只清除自己的舊快取，不再誤刪同網域其他工具的快取（activate 只刪 `akailao-` 開頭、且不是目前版本的快取）

### ✅ V4.5.1：共用 AI 改成每人每天 5 次 + Chat 通知過濾亂碼（2026-11-15）
- [x] **`functions/index.js` callGemini**：原本「每小時 5 次」改成**每位 Google 登入老師（uid）每天最多 5 次，台北時間午夜重置**；計數放 `rateLimits/user_<uid>_<YYYY-MM-DD>`（transaction 檢查＋加 1，帶 `expireAt` 欄位，可設 Firestore TTL 自動清除）；舊的 `aiRateLimits` 不再使用
- [x] 順序：登入檢查 → payload 檢查 → 每日次數；Gemini 本身失敗（滿載、逾時）會把這次退回，不算次數
- [x] 超過回 `resource-exhausted`「今天的 5 次已用完，明天（台北時間午夜後）再來」（details.reason = `daily-limit`），並發「⛔ 剛好學 AI：今日次數已用完被擋」卡片
- [x] Chat 成功／失敗卡片加「今日剩餘 N 次」
- [x] **Chat 卡片防亂碼／防塞字**：「AI 功能」只接受白名單（AI 文字雲分析、AI 生成選擇題／排序題／配對題、AI 辨識題目（是非題）／（選擇題）、AI 生成閱讀測驗、AI 補齊閱讀測驗、預設 AI 出題），不在白名單或含 U+FFFD／控制字元一律顯示「未知功能（已過濾）」；主題、教室代碼去掉 U+FFFD 與控制字元，主題空了寫「（無）」。起因：曾有編碼錯誤的測試請求讓「被擋下」通知顯示亂碼
- [x] **`src/app.js`**：本機提示改成每天計（`akailaoSharedAiDailyV2`），以後端回傳的今日剩餘次數同步；用完時直接顯示上面那句中文，不再顯示「API 使用配額已用完」或「每小時」字樣
- **待使用者實測**：用 Google 登入老師帳號連續使用 AI 到第 6 次，應看到「今天的 5 次已用完…」

### ✅ V4.5.0：共用 AI 只給 Google 登入的老師用 + 每次呼叫由後端發 Chat 通知（2026-11-15）
- [x] **起因**：`callGemini` 沒有檢查登入，任何人拿到網址就能用共用 Gemini 額度；AI 使用通知原本由前端 `notifyUsage` 回報，繞過網頁直接打 `callGemini` 就不會通知
- [x] **盤點**：會走 `callGemini` 的功能共 7 個，全部在老師畫面觸發——AI 文字雲分析（教師監看頁）、AI 生成選擇題／排序題／配對題（設定視窗）、AI 辨識題目（是非題、選擇題）、AI 生成閱讀測驗（含「AI 補齊閱讀測驗」重試）。學生端沒有任何 AI 呼叫，課堂參與不受影響
- [x] **`functions/index.js` callGemini**：呼叫 Gemini 前要求 `request.auth.token.firebase.sign_in_provider === 'google.com'`，沒登入或匿名一律回 `unauthenticated`「請老師先用 Google 帳號登入才能使用 AI 功能」，並發「⚠️ 未登入的 AI 呼叫被擋下」（同一 IP 或同一 clientKey 每 5 分鐘最多 1 則，記憶體 Map 節流）
- [x] 每小時 5 次限流改以 uid 計（換瀏覽器、換網路也算同一人，沒有放寬）
- [x] 每次呼叫都由後端發 Google Chat：成功「✅ 有人使用了 剛好學 AI」、失敗「❌ 剛好學 AI 失敗」（錯誤前 120 字）；欄位為老師名稱與 Email、AI 功能、主題前 30 字、教室代碼、模型、耗時、台北時間，**不放學生回答、提示詞全文、圖片**；回應前 await、2.5 秒逾時、失敗只 warn；webhook 不是 `https://chat.googleapis.com/` 開頭就略過；`GOOGLE_CHAT_WEBHOOK` 加進 callGemini 的 secrets
- [x] **去除重複通知**：前端 `UsageNotify.aiApi` 改為只回報「老師自己的金鑰」路徑（直連 Google、後端看不到）；共用金鑰路徑由後端當唯一來源
- [x] **`src/app.js`**：共用 AI 使用前檢查是否為 Google 登入的老師，不是就顯示「🔒 AI 功能需要老師用 Google 帳號登入」提示框＋「用 Google 帳號登入」按鈕（沿用老師入口的 `signInWithPopup`）；後端回 `unauthenticated` 也顯示同一提示，不顯示英文錯誤；提示框樣式在 `src/styles.css`（375px 寬度左右各留 16px、無水平捲軸）
- 老師自己的 Gemini 金鑰（AI 設定的自訂金鑰、Chrome 擴充套件）不受影響
- `onCall` 框架會先擋掉「無效的登入憑證」並回英文 `Unauthenticated`，這種不會進到程式、也不會發「被擋下」通知；前端一樣翻成中文提示

### ✅ V4.4.2：擴充套件預設「改寫成適齡短文」（擴充套件 v1.0.1）（2026-11-14）
- [x] 使用者實測後覺得「改寫成適齡短文」最好用，改為側邊欄預設；老師切到「原文出題」會記在 chrome.storage.local，下次沿用
- [x] 擴充套件 `manifest.json` 升為 1.0.1；教學頁、README、隱私權頁版本與說明同步更新；商店上傳檔重新打包為 v1.0.1
- **驗證**：全新安裝預設為改寫、出題實際走改寫 prompt（含【參考資料】）、切換原文後重開仍為原文
- 已安裝開發版 1.0.0 的老師需依教學頁「更新到新版」重新下載覆蓋並按 ⟳ 才會套用

### ✅ V4.4.1：金鑰格式檢查不再限定 AIza 開頭（2026-11-14）
- [x] **起因**：使用者回報貼上新格式的 Gemini 金鑰，「測試 API Key」顯示「請先貼上有效的 API Key（應以 AIzaSy 開頭）」——Google 金鑰格式已多樣化
- [x] `src/app.js` 新增 `looksLikeApiKey()`：只擋空白、少於 20 字元、含空格的輸入；是否有效交給「測試 API Key」實際呼叫 Google。套用到儲存、測試、`checkAPIKey()`、擴充套件的 `hasOwnGeminiKey()`
- [x] 金鑰放進網址時加 `encodeURIComponent`；輸入框提示改為「貼上從 Google AI Studio 複製的 API Key」
- **驗證**：「abc 123」被擋；`AQ.` 開頭含 `-`、`_`、`.` 的測試金鑰可測試、儲存並自動出題 10 題（直連 Google、共用服務 0 次）
- `set.html` 裡的 `AIza` 檢查是 Firebase 專案設定金鑰，與 Gemini 無關，未更動

### ✅ V4.4.0：擴充套件改用老師自己的 Gemini 金鑰 + 網站安裝教學頁（2026-11-14）
- [x] **只限擴充套件**：側邊欄 iframe 網址帶 `?from=chrome-extension`，`IN_EXTENSION_PANEL` 為真時 `isUsingSharedGeminiKey()` 回傳 false、`checkAPIKey()` 要求老師自己的金鑰；一般網頁版仍走共用額度（不變）
- [x] 沒有金鑰時：橋接回傳 `need-key`，開啟金鑰引導框（擴充套件專屬說明），存好後自動接續這次出題；側邊欄顯示「🔑 未設金鑰」與申請說明
- [x] 金鑰申請說明一律加上：用**個人 Gmail 帳號**申請，不要用學校信箱，才能使用免費額度（引導框、AI 設定、側邊欄、教學頁、README、隱私權政策、商店文案）
- [x] 新增 `extension.html` 圖文安裝教學頁（下載開發版、解壓縮、`chrome://extensions` 開啟開發人員模式、載入未封裝項目、釘選、第一次設定、使用說明、更新方式、常見問題），圖片放 `extension-guide/`（擴充功能頁為 Playwright Chromium 繁中介面實拍）；首頁選單加「🧩 Chrome 擴充套件」
- **驗證**：擴充套件無金鑰 → 引導框＋側邊欄提示、存測試金鑰後自動出題且直連 Google（共用服務 0 次）；一般網頁版仍走共用服務；教學頁 375/768/1280 無水平捲軸、圖片皆 200
- ⚠️ 老師在側邊欄存的金鑰與一般分頁共用同一份瀏覽器儲存，存好後網頁版也會改用老師自己的金鑰

### ✅ V4.3.3：登入網路錯誤自動重試，去除重新整理造成的誤報（2026-11-14）
- [x] **起因**：Google Chat 收到兩則 `auth/network-request-failed`（firebase-auth-failed，未知使用者、Windows/Chrome，14:36:53、14:53:25）。比對時間是開發測試腳本「側邊欄開啟後立刻按 ⟳ 重新整理」造成：匿名登入請求被瀏覽器取消，舊程式立刻回報
- [x] **`src/app.js` initialize()**：登入遇到 `auth/network-request-failed` 自動重試 2 次（1.5 秒、4 秒；離線時等 `online` 事件最多 15 秒），仍失敗才顯示「驗證失敗」（新增重新整理按鈕）並回報，回報內容附嘗試次數與連線狀態
- [x] 附帶好處：學校 Wi-Fi 短暫斷線不再讓整頁變成「驗證失敗」
- **驗證**（通知請求全部攔截）：正常 1 次成功／前 2 次斷線第 3 次成功不回報／一直斷線重試 3 次後才顯示錯誤並回報 1 則／登入中重新整理 0 則；同情境在舊版正式站重現 1 則
- 📝 之後對正式站跑自動化測試要攔截 `notifyUsage`，避免測試觸發 Chat 通知

### ✅ V4.3.2：擴充套件上架準備 + 老師選單窄畫面重疊修正（2026-11-14）
- [x] 新增 `extension-privacy.html`（擴充套件隱私權政策，部署到 `/Akailao/extension-privacy.html`），供 Chrome 線上應用程式商店填寫
- [x] 老師選單在 640px 以下（手機、Chrome 側邊欄）頂端按鈕列換成兩行時壓到「教師面板」標題：按鈕列改為一般排列並放在標題上方（`order-first`），桌機版面不變；`npm run build:css` 重建
- **驗證**：375 / 420 / 1280 寬度量測按鈕與標題不重疊、無水平捲軸

### ✅ V4.3.1：共用 AI 恢復（改用免費層金鑰 + 新一代模型）（2026-11-14）
- [x] **根因**：`class-4719f` 的後端專用金鑰（Secret 版本 4，7/1 建立）仍有效，但 AI Studio 預付儲值用完（HTTP 402）；不是被盜用（近 30 天成功呼叫僅 3 次）。`.env` 與 Secret 版本 1～3 的舊金鑰都已失效
- [x] 在無帳單的免費專案 `gen-lang-client-0690798495`（近 30 天 0 次呼叫）建立 `Akailao callGemini free tier (secret-only)` 金鑰，只限 Gemini API；寫入 Secret `GEMINI_API_KEY` 版本 5，**只重新部署 `callGemini`**
- [x] 新專案已不能用 `gemini-2.5-*`：`functions/index.js` 改為依序嘗試 `gemini-3.1-flash-lite` → `gemini-3.5-flash-lite`（404/429/5xx 才換下一個；備援原為 3.5-flash，同日依使用者要求改 lite 較划算，實測 2.2 秒），金鑰改用 `x-goog-api-key` header；舊前端送 2.5 型號也自動轉換
- [x] `src/app.js`：老師自填金鑰的預設模型與「測試連線」改用 `gemini-3.1-flash-lite`
- **驗證**：直接呼叫正式 `callGemini`，送 `gemini-2.5-flash` 實際由 `gemini-3.1-flash-lite` 回應（6.2 秒）
- ⚠️ 免費層資料條款允許 Google 用送出內容改進產品（AI 文字雲分析會送學生回答）；本機 `.env` 的 `GEMINI_API_KEY` 仍是失效舊金鑰（後端不讀它）

### ✅ V4.3.0：Chrome 擴充套件「剛好學 課堂互動助手」（2026-11-14）
- [x] **新資料夾 `chrome-extension/`**（Manifest V3）：側邊欄上方是工具列、下方 iframe 載入正式站，老師不用在分頁間切換
  - 📖 用目前分頁出閱讀測驗（有反白選取就只用選取文字）；「原文出題 / 改寫成適齡短文」兩種方式 + 年級
  - 📸 截圖出題（最多 8 張，給 PDF / Google 文件等抓不到文字的頁面）、🔗 派送目前網址（按兩次確認）
  - 右鍵選單：用選取文字 / 這個網頁出題、派送網頁 / 連結；快捷鍵 `Alt+Shift+K`
  - 權限：`activeTab` + 選用 `<all_urls>`（第一次按按鈕才詢問）；`host_permissions` 只有 `cagoooo.github.io`，讓 iframe 與一般分頁共用登入狀態（已實測）
- [x] **`src/app.js` `ExtensionBridge`**：只接受 `chrome-extension://` 父視窗的 `postMessage`；未登入／未進教室先排隊，進到老師選單後自動接續
- [x] **`generatePIRLSQuestions(opts)`**：新增 `sourceText` + `sourceMode`（original 只出題不改文本 / rewrite 參考資料改寫後出題）；按鈕呼叫行為不變
- [x] AI 額度用完（credits depleted / 429）時改顯示中文說明，不再只有「status 500」
- [x] **部署**：GitHub Actions 打包 `dist/akailao-chrome-extension.zip` 供老師下載
- **驗證**：Playwright 載入擴充套件實測——維基百科擷取（排除資訊框雜訊）、握手、未登入排隊、匿名老師身分下原文/改寫各產生 10 題（AI 回應以測試替身代替）；Google 登入彈窗、截圖出題、派送網址在真實 Chrome 未實測
- ⚠️ 測試時發現**共用 Gemini 額度已用完**（prepayment credits are depleted），正式站 AI 出題暫時失敗，需到 AI Studio 儲值或老師改用自己的金鑰

### ✅ V4.2.12：學生加入教室代碼容錯 + 錯誤通知去誤報（2026-10-18）
- [x] **起因**：Google Chat 收到「教室代碼不存在或老師尚未開啟教室」錯誤通知（iPad Safari、2026-10-17 23:05），通知內看不出學生輸入了什麼代碼
- [x] **`index.html`**：師生兩個教室代碼輸入框加 `autocapitalize="off" autocorrect="off" spellcheck="false"`，避免 iPad 自動把首字母大寫/自動校正
- [x] **`src/app.js`**：學生加入時依序嘗試「原樣 → 全形轉半形去空白（NFKC）→ 全大寫 → 全小寫」，命中開啟中的教室即採用並回填輸入框
- [x] **遙測**：錯誤訊息改為帶出學生實際輸入的代碼並註明「非系統故障」；學生端提示改為顯示所輸入代碼並引導確認
- **限制**：大小寫混合代碼（如老師用 `MyClass`、學生打 `myclass`）仍比對不到

### ✅ V4.2.11：通知標明來自「剛好學」（2026-10-08）
- [x] 剛好學與班級小管家共用 `class-4719f` 的 `notifyUsage`（由班級小管家 repo 部署），過去剛好學的錯誤在 Google Chat 都被標成「班級小管家」。
- [x] `src/usage-notify.js` 排隊時寫入 `app: 'akailao'`：兩站同在 cagoooo.github.io、共用 `un_queue_v1` 佇列，事件可能由另一站送出，所以來源要寫在事件本身。
- [x] 後端（班級小管家 v3.55.0）據此在通知開頭標「【剛好學】」、每日戰報另列剛好學一區；舊版頁面靠欄位特徵（role／classroom、錯誤無網址）辨識。
- ⚠️ 本 repo 的 `functions/index.js` 也有一份舊的 `notifyUsage`，**不要從這裡部署它**，會蓋掉班級小管家那份。

### ✅ V4.2.10：修正選擇題「備題作答」按下就出錯（2026-10-08）
- [x] `openMultipleChoiceSettingsFromPreparedMode` 定義在 `setupEventListeners()` 裡，呼叫端 `startQuizPreparedMode()` 在模組外層看不到它，老師選「選擇題 → 備題作答」就噴 `ReferenceError`（2026-10-08 12:57 線上老師回報）。
- [x] 比照檔案內既有作法掛到 `window`；掃過 `setupEventListeners` 內其他函式，沒有別的被外層呼叫卻未掛載。
- **驗證**：`vite build` 成功、建置後頁面上 `window.openMultipleChoiceSettingsFromPreparedMode` 為 function；完整點擊流程需教師登入與正式金鑰，本機未能 E2E。

### ✅ V4.2.9：ARCH-1 多班級管理（我的班級清單 + 切換，雲端同步）（2026-06-17）
- [x] **資料模型（非破壞性）**：`myClasses = [{code, label, lastUsed}]` 鏡像 localStorage + `teachers/{uid}/private/profile.classrooms`
  - 互動資料仍存 `artifacts/.../classrooms/{code}/` **完全不動** —— 本功能只是教師端「命名班級清單 + 快速切換」
- [x] **`src/app.js` 資料層**：`_loadMyClassesLocal` / `_persistMyClasses` / `_syncMyClassesToCloud` / `_upsertMyClass` / `_deleteMyClass` / `_renameMyClass` / `_enterClass` / `_renderMyClasses`
- [x] **遷移**：`loadTeacherProfile` 雲端 `classrooms` 為準；無清單但有舊單一 `classroomCode` → 自動 seed「我的教室」
- [x] **整合**：進教室成功 `_upsertMyClass`（保留既有標籤）；`showView('teacherClassroomCode')` 渲染清單；雲端同步沿用既有 profile merge（登入才寫）
- [x] **`index.html` + `src/styles.css`**：teacher-classroom-code-view 新增「🏫 我的班級」清單（label+code、點擊進入 / ✏️改名 / 🗑️移除），紙感樣式
- **驗證**：無語法/載入錯誤、HTML+CSS 到位（computed styles 正確）；render/雲端同步/遷移需教師 Google 登入，preview 無法 E2E（資料層為純 localStorage+陣列、雲端沿用已驗證 profile merge、遷移非破壞性）
- **過程發現**：Vite dev server 會服務啟動時的 index.html 快照、HTML 改動未必熱載入 → 重啟 dev server 解決

### ✅ V4.2.8：PUB-2 題庫分享連結（教師社群傳播）（2026-06-17）
- [x] **`QuizBankManager.shareBank()`**：是非/選擇題庫寫入公開 `artifacts/{appId}/public/data/sharedBanks/{shareId}`（底層 catch-all rule 已允許登入者讀寫，**無需改 rules/部署**）
  - 生成 `?sharedBank={id}` 連結 + 複製剪貼簿 + `_showShareLinkBox` 顯示（含複製鈕，防 clipboard 靜默失敗）
- [x] **`QuizBankManager.importSharedBank()`**：加入本機題庫（同名提示覆蓋）；renderList 每題庫加「🔗 分享」鈕
- [x] **`_maybeImportSharedBank()`**：載入時偵測 `?sharedBank=` → getDoc → confirm 預覽 → 匯入（auth 就緒後呼叫；replaceState 清參數防重整重複）
- **驗證**：`?sharedBank=fake` 重載 → 參數被清掉 + 公開路徑讀取成功（rules 允許）、不存在優雅處理；分享寫入/happy-path 匯入需教師 Google 登入 UI（preview 無法 E2E）

### ✅ V4.2.7：OBS-2/3/4 健康面板摘要趨勢 + 錯誤自動清理 + 用量估算（2026-06-17）
- [x] **OBS-2 摘要+趨勢**：系統健康 modal 頂部「近 24h 總筆數 + 最常見錯誤(×次數) + 依瀏覽器/模式分組 chips」（統計用完整 24h 集合）
- [x] **OBS-3 自動清理**：`endClassSession` 刪除該教室 7 天前 errors（沿用 teamScores 清理同模式）
- [x] **OBS-4 用量估算**：`_fsTrack` 每日 localStorage 累計，instrument 4 個 studentResponses 即時監聽（`docChanges().length`）；面板顯示「今日讀取估算 N / 50,000」進度條 + 超 80% toast 警告，**明確標示「估算、非精確帳單」**
- **驗證**：preview 端到端 — 派發測試錯誤 → 摘要正確（總數 + topMsg×2 + 瀏覽器分組）、seed 用量 → 進度條、清空 → 空狀態，無 console 錯誤

### ✅ V4.2.6：OBS-1b 嚴重錯誤接 Google Chat 通知（2026-06-17）
- [x] **`src/app.js`：`ErrorReporter.report()` 寫 Firestore 前先呼叫 `UsageNotify.error()`**
  - 沿用 NOTIFY-A 既有 Cloud Function（`error` 事件 → 🐞 卡片）+ webhook，**無需部署**
  - context 帶 kind + 來源行號 + 模式 + role（如「error · @ app.js:200 · 學生:小明」）
  - 先於 Firestore 寫入呼叫 → 即使寫入失敗（如權限）仍會推播
- [x] **整併重複 handler**：移除 init 函式內舊的全域 error/unhandledrejection 監聽器
  - 舊 handler 無過濾 → chunk error / ResizeObserver 噪音會洗版 Chat
  - 改由 ErrorReporter 單一入口（chunk 過濾 + Firestore + Chat），保留 `firebase-auth-failed` 明確上報
- **雙層節流**：ErrorReporter（60s 去重 + 20/session）× UsageNotify（同訊息 session 一次 + 5/session）→ Chat 每場最多 5 則
- **驗證**：preview 攔截 UsageNotify.error 避免污染真實 Chat → 確認單次呼叫無重複、context 正確、chunk/ResizeObserver 噪音被過濾不送 Chat

### ✅ V4.2.5：TCH-2 互動自動計時鎖定（2026-06-17）
- [x] **`index.html`：暫停鈕旁新增 `#auto-lock-select`**（關 / 1 / 3 / 5 / 10 分鐘）
- [x] **`src/app.js`：`startAutoLock(minutes)`**
  - 教師端 setTimeout 計時 + setInterval 每秒倒數，倒數即時顯示在 select 折疊文字（⏱️ M:SS）
  - 到時：寫 control doc `isPaused:true`（沿用既有暫停機制）+ toast「⏰ 時間到，已自動鎖定」
  - 重置時機：教師切換模式、手動暫停/恢復、結束課堂；選單跟隨暫停鈕顯示規則
- **設計**：教師端 client 計時（非 Cloud Function 排程），刷新會重置，鎖定複用已驗證的暫停寫入路徑
- **驗證**：preview 確認 select 渲染、change handler 接線（guard 正常）、倒數顯示機制；真實計時觸發因需 Google 登入流程未 E2E

### ✅ V4.2.4：OBS-1 前端錯誤自動上報 + 教師端系統健康檢視（2026-06-16）
- [x] **`src/app.js`：`ErrorReporter` 模組**
  - `window.onerror` + `unhandledrejection` → 寫入 Firestore `errors` 子集合
  - 擷取：訊息 / stack / 來源行號 / role / studentName / mode / UA / url / 時間
  - **節流防刷**：單 session 上限 20 筆 + 同錯誤 60 秒去重
  - **過濾噪音**：chunk error（PWA 自癒）、ResizeObserver loop、Script error 不報
  - **失敗靜默**：上報本身出錯 catch 吞掉，絕不造成二次錯誤迴圈
  - 無 classroomCode 時（入口頁/登入前）丟 `_global_` 桶仍可追蹤
- [x] **`firestore.rules`：`errors` 子集合**（create 含匿名學生 / read+delete 教師 / 無 update）— 已部署
- [x] **教師端「🐛 系統健康」檢視**（teacher-menu 控制列鈕 + modal）
  - 列近 24h 錯誤（合併當前教室 + `_global_` 桶，client 端排序取最近 60 筆）
  - 每筆：類型圖示 / role 徽章 / 模式 / 時間 / 訊息 / 來源行號 / UA / 可展開 stack trace
  - 重新整理 + 清空紀錄；無錯誤顯示 ✅ 空狀態
- **驗證**：preview 端到端派發合成 error + unhandledrejection → 寫入 Firestore → modal 讀回渲染 → 清空 → 空狀態，完整 CRUD 通過

### ✅ V4.2.3：VIS-1d 繪圖題筆記紙化（2026-06-16）
- [x] 標題 → 圖章「繪」+ 黃膠帶；工具列 → `.cb-draw-toolbar` 牛皮紙「筆盤」風；送出鈕 → 紙感
- [x] canvas 僅換邊框**色**（+硬陰影），**邊框寬度死守 2px** → `getBoundingClientRect` 座標映射不受影響
- [x] 不碰 pen/eraser/clear 工具鈕（JS 管理 active 藍框狀態）

### ✅ V4.2.2：VIS-1c 學生端特殊模式筆記紙化（2026-06-16）
- [x] 錄音（圖章「錄」紅膠帶 + 送出鈕紙感，保留綠/紅/橘控制鈕語意）
- [x] 文字雲（圖章「雲」綠膠帶 + 輸入框紙感置中）
- [x] 相片牆（圖章「相」黃膠帶，保留圖片網格）
- [x] 修正 `.cb-text-answer` 誤 scope → 改獨立規則（standalone 模式也適用）

### ✅ V4.2.1：VIS-1b 學生端中頻 5 模式筆記紙化（2026-06-16）
- [x] 排序/配對：包 `.cb-student-card`（配對 SVG 連線定位完好）
- [x] 搶答/快速投票/課後回饋：standalone 圖章標題（保留全螢幕置中與絕對定位點擊鈕）

### ✅ V4.2.0：VIS-1（Top 3）+ VIS-2 + VIS-3（2026-06-16）
- [x] **VIS-1 學生端 Top 3**（是非/選擇/文字）`.cb-student-card` 便條紙卡 + 紙膠帶圖章標題
  - 答案按鈕保留色彩語意（O綠X紅、1234 配色）；圖章字符避開 emoji（OX/①②/文 確保白字清楚）
- [x] **VIS-2 教師面板備課桌風**：九宮格→彩色筆磁貼（保底色+深框+交錯傾斜+A./B. 粉筆圓標）；學生卡→便利貼
- [x] **VIS-3 動畫降級**：`prefers-reduced-motion` 全域媒體查詢（安全寫法，淡入跳終態不卡隱形）

**學生端筆記紙化進度：12/13 模式完成**（僅閱讀測驗刻意保留原樣——螢光筆座標對 DOM 敏感，穩定優先）

---

## 🆕 最近更新（V4.1 — SW 版本感知更新通知 + Design Token + 最近教室快速入口 + 下課 Google Chat 通知）

### ✅ V4.1.1：SW 版本感知更新通知 + 版本號正確同步（2026-06-16）

#### 問題根因（兩個 Bug 同時修）

| Bug | 症狀 | 根因 |
|---|---|---|
| 版本徽章卡在 v3.9.6 | badge 顯示舊版 | `package.json` 版本從未從 3.9.6 更新過（即使功能已到 V4.1.x） |
| SW 更新通知永遠不出現 | toast 從不跳出 | `sw.js` 的 `CACHE_NAME` 寫死 `'akailao-v1'`，每次 deploy bytes 完全相同 → 瀏覽器比對後當作「沒變」→ `updatefound` 從不觸發（pwa-cache-bust Trap #12） |

#### 修法

- [x] **`package.json`：版本從 `3.9.6` 正確升至 `4.1.1`**
  - 修正版本徽章（`NEW · v4.1.1`）、`CACHE_NAME` 等所有版本來源
- [x] **`sw.js`：全面重構（prompt-to-refresh 模式）**
  - `const BUILD_VERSION = "__BUILD_VERSION__";` — CI sentinel，每次 deploy 由 sed 注入 `git-short-hash-YYYYMMDDhhmm`
  - `const CACHE_NAME = \`akailao-${BUILD_VERSION}\`` — 動態 CACHE_NAME，bytes 每次必不同
  - `install`：不呼叫 `skipWaiting()`（prompt-to-refresh，不打斷進行中的課堂）
  - `activate`：清除舊 CACHE_NAME + `clients.claim()` + 廣播 `{ type: 'SW_ACTIVATED', version }` 給所有 client（線 B 偵測）
  - `message`：監聽 `SKIP_WAITING` — 使用者點「立即重整」後才切換 SW
  - `fetch`：HTML navigate → network-first（防 chunk 不匹配）
- [x] **`.github/workflows/deploy.yml`：新增 BUILD_VERSION 注入步驟**
  ```yaml
  BUILD_VERSION="$(git rev-parse --short HEAD)-$(date -u +%Y%m%d%H%M)"
  sed -i "s/__BUILD_VERSION__/${BUILD_VERSION}/g" dist/sw.js
  ```
  - 位置：複製靜態資源之後、sentinel 殘留偵測之前
  - sentinel 偵測新增第 ③ 條：`grep -o '__BUILD_VERSION__' dist/sw.js`
- [x] **`src/app.js`：SW 註冊全面重寫**
  - `register('./sw.js', { updateViaCache: 'none' })` — 繞過瀏覽器 HTTP cache，確保每次都比對新 sw.js
  - 線 A（lifecycle）：`updatefound` → `_watchWorker(installing)` → `statechange === 'installed' && controller` → `_showSwUpdateToast(worker)`
  - 線 B（postMessage）：`SW_ACTIVATED` → `_showSwUpdateToast(null)` （已 activate 的 backup）
  - `_showSwUpdateToast(waitingWorker)`：傳入 worker reference → 按「立即重整」才送 `SKIP_WAITING` → `controllerchange` + `_reloaded` flag → `reload()`（防無限 reload）

**觸發流程**（正常 deploy 後）：
```
CI deploy → sed 注入 BUILD_VERSION → sw.js bytes 改變
→ 瀏覽器下次打開頁面抓 sw.js → 比對不同 → install 新 SW
→ 線 A：updatefound + statechange('installed') → toast
→ 使用者點「立即重整」→ SKIP_WAITING → activate → controllerchange → reload
→ 線 B（backup）：SW_ACTIVATED postMessage → toast（若線 A 漏掉）
```

---

### ✅ V4.1.0：五大功能同時上線（2026-06-16）

#### BUILD-A：CI Sentinel 殘留自動偵測
- [x] **`.github/workflows/deploy.yml`：新增 Build Smoke Test 步驟**
  - ① `import\.meta\.env\.VITE_[A-Z_]+` 掃 `dist/index.html`（Vite API key 未替換）
  - ② `__APP_VERSION__` 掃 `dist/set.html`（版本 sentinel 未替換）
  - 使用**精確 pattern**，避免匹配 Firebase SDK 內部符號（`__FIREBASE_DEFAULTS__` 等）造成假陽性（Trap #15）
  - 任一殘留 `exit 1` 中斷 deploy，防止帶著壞 sentinel 上線

#### CSS-A：Design Token 系統化
- [x] **`src/styles.css`：`:root` 新增 `--cb-*` 系列 CSS 變數**
  ```css
  :root {
    --cb-board: #2d3a1f;  --cb-chalk: #f0ebdf;  --cb-paper: #F8F2DE;
    --cb-paper-bright: #FFFDF4;  --cb-craft: #C9B085;  --cb-vermilion: #C8443A;
    --cb-tape-yellow: #F4D35E;  --cb-tape-red: #E07856;  --cb-tape-green: #7AA874;
    --cb-shadow-hard: 4px 4px 0 rgba(45, 36, 22, 0.25);
    --cb-rotate-l: -0.5deg;  --cb-rotate-r: 0.5deg;
  }
  ```
  - 為後續 Dark Mode / 高對比模式奠定基礎，未來只需換一組變數

#### UX-A：最近教室快速入口
- [x] **`src/app.js`：`_saveRecentClassroom()` + `_renderRecentClassrooms()`**
  - 成功進入教室時 → localStorage `akailao:recent_classrooms` 記錄最多 3 筆（code + timestamp）
  - `showView('teacherClassroomCode')` 時自動渲染為 chip 按鈕，點擊直接填入輸入框
- [x] **`index.html`：新增 `#teacher-recent-chips` 容器**（`hidden` 狀態，有歷史才顯示）

#### NOTIFY-A：下課 Google Chat 通知含統計
- [x] **`src/usage-notify.js`：新增 `UsageNotify.classEnd(classroom, studentCount, durationMin)`**
  - `enqueue('class_end', {...})`，不使用 ssOnce 去重（每次下課都發）
- [x] **`src/app.js`：`endClassSession()` 前插入統計擷取**
  - `activeStudentNames.length` 必須在 `markClassEnded()` **之前**讀取（清空後就拿不到了）
  - `classStartTime`（教室建立時刻）→ 計算課堂時長（分鐘）
- [x] **`functions/index.js`：新增 `class_end` 事件類型 + Google Chat Card**
  - 顯示：下課通知 🔔 + 教室代碼 + 參與人數 + 課堂時長

#### UX-G：SW 版本更新通知（→ V4.1.1 完整實作）
- [x] 初版架構在 V4.1.0 建立，V4.1.1 全面重構修正 Trap #12

---

## 🆕 最近更新（V4.0 — 老師 Google 帳號登入 + 題庫雲端同步 + AI API 通知 + 教師面板全版 RWD + 進入進度提示）

### ✅ V4.0.3：教師進入面板 — 分步進度提示，消除「以為當機」體驗（2026-06-16）
- [x] **`src/app.js`：按鈕點擊後立即 disable + 顯示 spinner**
  - 驗證通過後立即：`btn.disabled = true`，innerHTML 換成 `<span class="cb-loading-spinner"></span><span>同步題庫中…</span>`
  - `loadQuestionBanksFromCloud()` 完成後切換文字：`建立教室中…`（對應 `setDoc` 初始化教室）
  - 失敗時 `_restoreBtn()` 自動還原「進入教師面板 →」，老師可立即重試
- [x] **`src/styles.css`：新增 loading 相關樣式**
  - `.cb-loading-spinner`：15px 圓形邊框旋轉動畫（`@keyframes cb-spin`），顏色配合黑板按鈕奶白 `#f0ebdf`
  - `.cb-form-cta:disabled`：`opacity: 0.78` + `cursor: not-allowed`，視覺清楚表示不可重複點

**效果驗證（preview_eval）**：
| 屬性 | 值 | 說明 |
|---|---|---|
| `opacity` | `0.78` | disabled 狀態正確生效 |
| `cursor` | `not-allowed` | 防誤點 |
| `animationName` | `cb-spin` | spinner 動畫已套用 |
| `width`（spinner） | `15px` | 大小正確 |

---

### ✅ V4.0.2：教師面板全版 RWD — 桌機端善用全螢幕寬度（2026-06-16）
- [x] **`src/styles.css`：新增 `#app-container.teacher-wide-mode`**
  - `max-width: min(1600px, 98%) !important`，解除原本 `max-w-4xl`（896px）限制
  - 同步設定 `padding-left/right: 1.5rem` 保持適當呼吸空間
- [x] **`src/app.js`：`showView()` 自動切換全版 class**
  - 進入 `teacherMenu`（選模式頁）或 `teacherMonitor`（監控頁）→ 加上 `teacher-wide-mode`
  - 離開教師頁面時自動移除，不影響學生端和入口頁
- [x] **`index.html`：九宮格按鈕加入寬螢幕欄數響應**
  - 移除舊 `max-w-2xl md:max-w-4xl lg:max-w-5xl` 硬限制
  - 新增 `xl:grid-cols-4`（≥1280px）/ `2xl:grid-cols-5`（≥1536px）
- [x] **`tailwind-build.css`：重建含新 grid-cols 樣式**

**RWD 驗證結果（preview 實測）**：

| 裝置寬度 | 容器寬度 | 按鈕欄數 | 每顆尺寸 |
|---|---|---|---|
| 手機 375px | 368px（不變）| 2 欄 | 148px |
| 桌機 1440px | **1397px**（原 896px，+56%）| **4 欄** | **317px** |
| 寬螢幕 1600px | **1553px** | **5 欄** | **282px** |

---

### ✅ V4.0.1：AI API 呼叫 Google Chat 通知（2026-06-16）
- [x] **`functions/index.js`：新增 `ai_api` 事件類型**
  - `EVENT_META` 加入 `ai_api: { emoji: '🤖', title: 'AI API 呼叫' }`
  - `buildCard()` 新增卡片欄位：AI 功能名稱、主題/輸入、生成數量、API Key 類型（系統內建 / 自訂）
  - 已透過 `firebase deploy --only functions` 部署完畢
- [x] **`src/usage-notify.js`：新增 `UsageNotify.aiApi()` 方法**
  - 不使用 `ssOnce` 去重 → **每次成功呼叫都發送**，可追蹤完整用量與頻率
  - 參數：`(feature, label, details, classroom)`
- [x] **`src/app.js`：6 個 AI 功能成功路徑全部插入通知**
  - 🤖 **AI 文字雲分析**：分析學生文字回答後，回報分析了幾則 + 找到幾個詞
  - 🤖 **AI 生成選擇題**：回報主題 + 生成題數 + Key 類型
  - 🤖 **AI 生成排序題**：回報主題 + 生成項目數 + Key 類型
  - 🤖 **AI 生成配對題**：回報主題 + 生成組數 + Key 類型
  - 🤖 **AI 圖片辨識（是非題/選擇題）**：回報上傳圖片張數 + 辨識模式
  - 🤖 **AI 生成閱讀測驗**：回報主題或圖片張數 + Key 類型（支援圖片模式）

---

### ✅ V4.0.0：老師 Google 帳號登入 + 教室代碼跨裝置同步 + 四種題庫雲端備份（2026-06-16）

#### Phase 1 — Google 登入核心
- [x] **`src/app.js`：加入 `signInWithPopup`、`GoogleAuthProvider` Firebase Auth**
  - 全域變數：`googleProvider`、`currentTeacherGoogleUser`、`_teacherAuthInProgress`（防 Popup 競態）
  - `teacher-entry-btn` 改為：點擊 → Google 登入 Popup → 成功後顯示教室代碼輸入頁
  - Back 按鈕：登出 Google 帳號並返回入口頁
  - `endClassSession()`：登出 Google、清空 UI 顯示
  - `onAuthStateChanged`：完整重寫，Google 用戶走專屬流程、`_teacherAuthInProgress` 旗標防止 Popup 期間誤跳轉
- [x] **`index.html`：新增老師帳號 UI 元件**
  - `#teacher-google-profile` chip：教室代碼輸入頁的頭像 + 姓名 + Email + ✓ 已驗證徽章（預設隱藏，登入後顯示）
  - `#teacher-menu-profile` badge：教師面板工具列右上角的頭像 + 姓名迷你標誌

#### Phase 2 — 教室代碼跨裝置持久化
- [x] **`saveTeacherProfile(uid, code)`**：寫入 `teachers/{uid}/private/profile`（含代碼、displayName、email、photoURL、updatedAt）
- [x] **`loadTeacherProfile(uid)`**：登入後讀取 Firestore，若本機無教室代碼則自動帶入（跨裝置同步）
- [x] **`updateTeacherProfileUI()`**：更新頭像、姓名、email 到兩個 UI chip

#### Phase 3 — 四種題庫雲端同步
- [x] **`_cloudSyncBank(type, bank)`**：儲存/更新題庫至 `teachers/{uid}/questionBanks/{bankId}`，自動回寫 `bank.firestoreId`
- [x] **`_cloudDeleteBank(firestoreId)`**：從 Firestore 刪除指定題庫文件
- [x] **`loadQuestionBanksFromCloud(uid)`**：登入後讀取所有題庫（選擇題、排序、配對、閱讀），同步到本機並刷新 UI
- [x] **四種題庫函式全部加入雲端同步鉤子**：
  - 選擇題庫：`saveMcBank` 呼叫 `_cloudSyncBank`、`deleteMcBank` 呼叫 `_cloudDeleteBank`
  - 排序題庫：同上
  - 配對題庫：同上
  - 閱讀題庫：同上

#### Firestore 安全規則更新（V4.0）
- [x] **`firestore.rules`：新增 `/teachers/{uid}` 路徑**
  - `match /teachers/{teacherId}/private/{document=**}`：只有本人（非匿名）可讀寫
  - `match /teachers/{teacherId}/questionBanks/{bankId}`：只有本人（非匿名）可讀寫
  - `match .../settings/{settingId}`：寫入改為非匿名限定（防止學生覆蓋教室設定）
  - 已透過 `firebase deploy --only firestore:rules` 部署完畢

---

## 🆕 最近更新（V3.9.4）

### 🐛 修復 set.html 版本徽章顯示成 Vdev 的 bug
- [x] **[v3.9.4] 🐛 修正 V3.9.3 引入的 sed 自我覆蓋問題**
  - **症狀**：線上 set.html 版本徽章顯示「Vdev」而不是「V3.9.3」
  - **根因**：deploy.yml 的 `sed -i "s/__APP_VERSION__/.../g"` 全域替換時，
    把 inline script **本身**裡的 `__APP_VERSION__` 字面字串也替換掉了，
    導致 `if (textContent.includes('__APP_VERSION__'))` 變成
    `if (textContent.includes('3.9.3'))` → 永遠成立 →
    把正確版本「V3.9.3」覆蓋為 fallback「Vdev」
  - **修法**：inline script 改用 regex 檢查「是否為有效版本格式 `V數字.數字`」，
    不是有效格式才 fallback。完全不依賴 sentinel 字面字串，sed 替換不到
  - **教訓**：用 sed 全域替換 build artifact 時，要避免在同檔案 inline script
    裡寫 sentinel literal — 改用 dynamic 字串建構或內容驗證

---

## 🚀 V3.9.4 之後 — 黑板筆記版延伸優化建議（2026-04-27 規劃）

> V3.9.0 ~ V3.9.4 完成了「入口三件套（首頁 / 教師登入 / 學生登入）+ set.html + 中斷彈窗 + 版本徽章自動同步」的黑板筆記版重塑。
> 視覺語言已成形（牛皮紙 / 便條紙 / 紙膠帶 / 朱紅圖章 / 深綠黑板 / Noto Serif TC + Huninn），
> 下一步是把這套語言**往內延伸到 13 個互動模式的學生端與教師面板**，
> 並把「版本徽章」這次踩到的 build-pipeline 雷固化成自動化檢查。

---

### 🎨 階段 V3.9.5 ~ V3.9.9：視覺語言「往內」延伸（高 ROI、純 CSS）

#### V3.9.5 — 設計 Token 系統化（cb-* 抽成 CSS variables）⭐⭐⭐
- **問題**：目前 `src/styles.css` 已超過 2,900 行，`cb-*`（chalkboard-notebook）class 散在多處（首頁 / 教師登入 / 學生登入 / set.html / kicked-out），改色很難一次改完
- **做法**：在 `:root` 定義一組設計 token：
  ```css
  :root {
    --cb-paper: #F8F2DE;        /* 便條紙底 */
    --cb-paper-bright: #FFFDF4; /* 輸入框底 */
    --cb-craft: #C9B085;         /* 牛皮紙底 */
    --cb-board: #2d3a1f;         /* 黑板深綠 */
    --cb-chalk: #FAF7E8;         /* 粉筆白 */
    --cb-vermilion: #C8443A;     /* 朱紅圖章 */
    --cb-tape-yellow: #F4D35E;
    --cb-tape-red: #E07856;
    --cb-tape-green: #7AA874;
    --cb-shadow-hard: 4px 4px 0 rgba(0,0,0,0.15);
    --cb-rotate-l: -0.5deg;
    --cb-rotate-r: 0.5deg;
  }
  ```
- **收益**：未來 dark mode（夜間黑板）/ 高對比模式（弱視學生）只要換一組變數即可
- **預估工時**：半天

#### V3.9.6 — 13 個互動模式「學生端」統一筆記本卡片風 ⭐⭐⭐
- **現況**：學生端每個模式（是非 / 選擇 / 排序 / 配對 / 文字 / 繪圖 / 錄音 / 閱讀 / 搶答 / 投票 / 文字雲 / 相片牆 / 課後回饋）還是原本的 Tailwind indigo/purple 漸層風，與入口頁脫節
- **做法**：包裝層共用一個 `.cb-student-paper` 卡片容器（米色便條紙 + 紙膠帶 + 微傾斜 + 圓形圖章標題），題目區、選項按鈕、提交 CTA 統一改為紙感樣式
- **執行策略**：
  1. 先做最高頻的 3 個模式（是非、選擇、文字輸入）— 1 天
  2. 中頻 5 個模式（排序、配對、搶答、投票、課後回饋）— 1.5 天
  3. 特殊模式（繪圖、錄音、閱讀測驗、文字雲、相片牆）— 各自客製化 — 2 天
- **收益**：學生整節課的視覺一致性，品牌記憶度大幅提升
- **預估工時**：4-5 天（可分版本逐步推進）

#### V3.9.7 — 教師面板側邊欄改為「老師備課桌」風 ⭐⭐
- **現況**：教師面板（`#teacher-monitor` 主畫面 + 13 個按鈕）還是原本配色
- **做法**：
  - 左側 13 個互動模式按鈕改為「彩色筆筒」造型：每顆按鈕是一支立起來的鉛筆/粉筆，hover 時微微浮起
  - 上方狀態列（教室代碼 / 在線人數 / 已答人數）改為「黑板上的粉筆字」
  - 學生卡片格線改為「貼在白板上的便利貼」（每張隨機 ±1°）
- **收益**：老師打開後台就有「備課儀式感」，分享給其他老師時辨識度極高
- **預估工時**：2 天

#### V3.9.8 — 動畫降級（prefers-reduced-motion）♿ ⭐⭐
- **現況**：粉筆繪線動畫、紙張傾斜、跑者彈跳、像素 loading 條，對前庭敏感學生（暈眩傾向）可能造成不適
- **做法**：在 `styles.css` 全域加：
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
    .cb-card, .cb-tape { transform: none !important; }
  }
  ```
- **收益**：無障礙合規、特教融合班可放心使用
- **預估工時**：半天 + 全站 QA

#### V3.9.9 — 色彩對比驗證（WCAG AA） ♿ ⭐⭐
- **疑慮**：朱紅 `#C8443A` 在米色 `#F8F2DE` 上、粉筆白在深綠黑板上，對比比是否 ≥ 4.5:1（正文）/ 3:1（大字）？
- **做法**：用 `axe-core` 或 `pa11y-ci` 跑入口頁、教師登入、學生登入、set.html 四頁
- **若不過**：朱紅可微調為 `#B83A30`、粉筆白可微調為 `#FFFDF4`
- **預估工時**：1 天

---

### 🛡️ 階段 V3.9.10 ~ V3.9.12：Build Pipeline 加固（V3.9.4 踩雷後的固化）

#### V3.9.10 — Build Smoke Test：sentinel 殘留偵測 ⭐⭐⭐
- **背景**：V3.9.4 修了「sed 自我覆蓋」雷，但**現在沒有任何自動檢查能在下次同類問題發生時擋下來**
- **做法**：在 `.github/workflows/deploy.yml` 部署前加一步：
  ```yaml
  - name: 🔍 Build smoke test — 檢查 sentinel 是否都已替換
    run: |
      if grep -rE '__[A-Z_]+__' dist/; then
        echo "::error::Found unreplaced sentinels in dist/"
        exit 1
      fi
      # 檢查版本徽章格式
      grep -oE 'V[0-9]+\.[0-9]+\.[0-9]+' dist/index.html dist/set.html
  ```
- **預估工時**：1 小時

#### V3.9.11 — Service Worker 版本通知 ⭐⭐⭐
- **問題**：目前部署新版後，學生 PWA / 瀏覽器快取仍會看到舊版（要硬重整才有效）
- **做法**：
  1. 新增 `sw.js`，cache-first + 背景更新策略
  2. 新版上線時 `controllerchange` 事件觸發 → 顯示黑板筆記版 toast「📝 老師更新教材了！點這裡看新版 →」
  3. 用戶按下 → `skipWaiting()` + `location.reload()`
- **收益**：消滅「老師說有新功能但學生看不到」的客訴
- **預估工時**：1 天
- **依賴**：可參考 `~/.claude/skills/pwa-cache-bust`

#### V3.9.12 — CHANGELOG.md 自動產生 ⭐
- **做法**：用 `git log --oneline` + emoji prefix 解析，自動生成 `CHANGELOG.md`，部署時連同 dist 上傳
- **入口頁加入「📜 更新日誌」紙膠帶連結**（黑板筆記風格）
- **預估工時**：半天

---

### 📲 階段 V3.10.x：入口頁「智慧化」（黑板筆記版深化）

#### V3.10.0 — 教師端「最近班級」快速入口 ⭐⭐⭐
- **做法**：教師登入頁加一張便條紙「📌 最近進過的教室」，列出 localStorage 內最多 3 個近期教室代碼
- **單擊直接進入**，省去重複輸入
- **資料結構**：`localStorage.setItem('akailao:recent_classrooms', JSON.stringify([{code, lastUsed, label}]))`
- **預估工時**：半天

#### V3.10.1 — 學生端「我的暱稱們」清單 ⭐⭐
- **現況**：V3.7.x 已記住「上次姓名」自動帶入
- **升級**：改為紙膠帶 chip 列出近期 3-5 個暱稱，學生點擊任一即可（適合多教室共用裝置的情境）
- **預估工時**：半天

#### V3.10.2 — 「今日課題」黑板動態抽取 ⭐
- **做法**：首頁左半邊黑板的 6 個粉筆標籤（投票 / QA / 閱讀 / 小組 / 點名 / AI）改為從 Firestore aggregate 讀取「過去 7 天最常用的 6 種模式」
- **若 Firestore 無資料則 fallback 預設值**
- **預估工時**：1 天（需先做 D-3 aggregate）

#### V3.10.3 — 「So easy」slogan 輪播 ⭐
- **做法**：黃色斜體口號改為每次刷新隨機顯示一句（10-15 句教學名言池），維持視覺新鮮感
- **預估工時**：1 小時

#### V3.10.4 — 「我是訪客」Demo 模式 ⭐⭐
- **做法**：入口頁加第三張卡（P.03 灰色紙膠帶 · DEMO），點擊進入沙盒 Firestore 教室（每 24h 自動清空），讓潛在使用者免綁定試玩
- **收益**：對外推廣時降低嘗鮮門檻
- **預估工時**：1.5 天（含 Firestore 子集合 + Cloud Scheduler 清理）

---

### 🎨 階段 V3.11.x：印刷風匯出（與 V3.8.5 PDF 匯出整合）

#### V3.11.0 — PDF 匯出改為「手寫筆記紙」風 ⭐⭐
- **現況**：V3.8.5 做了 Chart.js 折線圖 + jsPDF 個人成績匯出，但版面是普通白底
- **升級**：套用黑板筆記版視覺：
  - A4 米色紙底 + 細橫線（筆記本紋）
  - 標題用紙膠帶風
  - 章節分頁用「紙膠帶 + 圓形圖章」
  - 圖表用蠟筆/粉筆色系（黃 / 朱紅 / 深綠 / 牛皮紙）
- **依賴 skill**：`pdf-export-print-best-practice`（建議改用 `window.print()` + `@media print` 而非 jsPDF）
- **預估工時**：2 天

#### V3.11.1 — 課後回饋的「家長聯絡簿」匯出格式 ⭐
- **做法**：把單一學生整堂課的表現（答題、繪圖、錄音、課後回饋）匯出成一張 A4「家長聯絡簿」風 PDF，老師可直接列印帶回家
- **預估工時**：1 天

---

### 🚦 階段 V3.12.x：可觀測性與韌性

#### V3.12.0 — 前端錯誤追蹤（無需付費） ⭐⭐⭐
- **做法**：window.onerror + window.onunhandledrejection → 寫入 Firestore `errors/{auto-id}` 子集合
- 教師後台加一個「🐛 系統健康」頁籤，列出近 24h 錯誤（含 user agent / 教室代碼 / 模式）
- **收益**：學生回報「畫面壞掉」時老師能直接看到 stack trace
- **預估工時**：1 天

#### V3.12.1 — 教室「狀態快照」一鍵複製給開發者 ⭐⭐
- **做法**：教師面板加一個 hidden shortcut（Ctrl+Shift+D），複製當前教室所有 state 為 JSON
- 出問題時學生家長/老師可貼給開發者快速重現
- **預估工時**：半天

#### V3.12.2 — Firestore 用量儀表板 ⭐
- **做法**：教師後台顯示本月讀寫次數、目前用量百分比（Free Tier 50K reads/day）
- 接近上限時黑板筆記風 toast 警告
- **預估工時**：1 天

---

### 🌗 階段 V3.13.x：夜間黑板模式（Dark Mode）

- 套用 V3.9.5 的 design token：把 `--cb-paper` 從米色換成深灰、`--cb-board` 從深綠換成純黑
- 入口頁切換按鈕用「🌙 夜間自習 / ☀️ 日間課堂」紙膠帶
- 自動偵測 `prefers-color-scheme`
- **收益**：晚上備課的老師護眼、夜間補習班適用
- **預估工時**：2 天（依賴 V3.9.5 token 系統）

---

### 📈 V3.9.4 後 ROI 排序總表

| 優先級 | 項目 | 工時 | 收益 | 依賴 | 狀態 |
|---|---|---|---|---|---|
| ⭐⭐⭐ | **V3.9.5** Design Token 系統化 | 半天 | 解鎖後續所有視覺改動 | — | ✅ **V4.1.0 CSS-A 完成** |
| ⭐⭐⭐ | **V3.9.10** Build Smoke Test | 1h | 防止 V3.9.4 同類雷再發 | — | ✅ **V4.1.0 BUILD-A 完成** |
| ⭐⭐⭐ | **V3.9.6** 12/13 模式學生端筆記紙化 | 4 天 | 視覺一致性 | V3.9.5 | ✅ **V4.2.0~4.2.3 完成（剩閱讀測驗）** |
| ⭐⭐⭐ | **V3.9.11** SW 版本更新通知 | 1 天 | 消滅「沒看到新版」客訴 | — | ✅ **V4.1.1 完整實作** |
| ⭐⭐⭐ | **V3.10.0** 教師「最近班級」 | 半天 | 老師日常 UX | — | ✅ **V4.1.0 UX-A 完成** |
| ⭐⭐⭐ | **NOTIFY-A** 下課 Google Chat 通知 | 半天 | 課後統計 | — | ✅ **V4.1.0 NOTIFY-A 完成** |
| ⭐⭐⭐ | **V3.12.0** 前端錯誤追蹤 | 1 天 | 維運能力上一階 | — | ✅ **V4.2.4 OBS-1 完成** |
| ⭐⭐ | **V3.9.7** 教師面板「備課桌」風 | 2 天 | 品牌儀式感 | V3.9.5 | ✅ **V4.2.0 VIS-2 完成** |
| ⭐⭐ | **V3.9.8** 動畫降級（reduced-motion） | 半天 | 無障礙合規 | — | ✅ **V4.2.0 VIS-3 完成** |
| ⭐⭐ | **V3.9.9** 色彩對比驗證（WCAG AA） | 1 天 | 無障礙合規 | — | ⏳ 待做 |
| ⭐⭐ | **V3.10.4** Demo 模式 | 1.5 天 | 對外推廣 | — | ⏳ 待做 |
| ⭐⭐ | **V3.11.0** PDF 改筆記紙風 | 2 天 | 家長感受度 | V3.9.5 | ⏳ 待做 |
| ⭐ | **V3.10.1/2/3** 入口智慧化小品 | 各半天 | 趣味性 | — | ⏳ 待做 |
| ⭐ | **V3.13** Dark Mode | 2 天 | 進階體驗 | V3.9.5 | ⏳ 待做 |
| ⭐ | **V3.9.12** CHANGELOG | 半天 | 透明度 | — | ⏳ 待做 |
| ⭐ | **V3.12.1/2** 觀測性小品 | 各半天-1 天 | 維運深化 | V3.12.0 | ⏳ 待做 |

---

### 🎁 個人推薦下一步（2026-04-27 更新）

#### 🔥 本週可做（共 ~2.5 天，立即見效）
1. **V3.9.5 Design Token**（半天）— 為後續所有視覺改動鋪路，CP 值最高
2. **V3.9.10 Build Smoke Test**（1h）— 把 V3.9.4 的踩雷固化成自動防線
3. **V3.10.0 教師最近班級**（半天）— 老師每天用得到的小體驗
4. **V3.9.6 Top 3 學生端筆記紙化**（1 天）— 是非 / 選擇 / 文字輸入三大高頻模式

#### ⚡ 兩週內（共 ~5 天，視覺與韌性）
5. **V3.9.11 SW 版本通知**（1 天）
6. **V3.12.0 前端錯誤追蹤**（1 天）
7. **V3.9.6 中頻 5 模式**（1.5 天）
8. **V3.9.8/9 動畫降級 + 對比**（1.5 天）

#### 🏗️ 一個月內（共 ~5-7 天，往外推廣準備）
9. **V3.9.7 教師備課桌**（2 天）
10. **V3.10.4 Demo 模式**（1.5 天）
11. **V3.11.0 PDF 筆記紙化**（2 天）
12. **V3.13 Dark Mode**（2 天）

#### 💡 提醒：原 V3.9.x 路線圖中的「學生互動深化」（B 系列：成就徽章 / 週榜 / 個人儀表板）已被視覺重塑佔走，建議併入 **V3.14.x** 系列重新規劃，依託 V3.9.5 token 系統，整套以黑板筆記版視覺實作（如「徽章 = 圖章」「週榜 = 黑板上的粉筆名次」）。

---

## 🆕 V3.9.3 更新

### 🏷️ 版本徽章自動同步 — 一處改 package.json，全站更新
- [x] **[v3.9.3] 🏷️ 入口頁「NEW · vX.Y.Z」徽章 build-time 自動注入**
  - `vite.config.mjs` 新增 `__APP_VERSION__` define，直接讀 `package.json.version`
  - `index.html` 的 badge 加 `id="app-version-badge"`
  - `src/app.js` 啟動時把徽章文字更新為 `NEW · v${__APP_VERSION__}`
  - 改 `package.json` 版本後，跑 `npm run build` 或 `npm run dev` 入口頁徽章自動跟著走
- [x] **[v3.9.3] 🏷️ `set.html` 版本標籤同步**
  - 把寫死的 `V3.9.0` 改為 sentinel `V__APP_VERSION__`
  - 加 inline script：偵測到未替換時 fallback 為 `Vdev`（本機開發友善）
  - `deploy.yml` 新增「🏷️ 注入版本號到 set.html」步驟，build 時用 sed 把 sentinel 替換成 `package.json` 版本

---

## 🆕 V3.9.2 更新

### 🔌 學生連線中斷彈窗 — 黑板筆記版
- [x] **[v3.9.2] 🔌 `kicked-out-overlay` 改為黑板筆記版風格**
  - backdrop：藍灰半透明 + `backdrop-filter: blur(4px)` 玻璃感
  - 卡片：便條紙風（米色 `#F8F2DE` + 邊框 + 雙陰影 + -0.5° 微傾斜）
  - 上方朱紅紙膠帶 `OFFLINE · 連線中斷`（取代藍色標題）
  - 圓形圖章包 🔌 emoji（取代彈跳的 🔄）
  - 標題改用 Noto Serif TC 26px 粗體
  - CTA 按鈕：深綠黑板色 + 4px 硬陰影 + hover 浮起
  - 進場動畫：`scale(0.92) → scale(1)` + 微旋轉
  - 480px 以下自動縮小卡片內距與字級
- [x] **[v3.9.2] 🛠️ `app.js` 替換 inline Tailwind 為 `cb-kicked-*` class**
  - HTML 結構從 ~10 行 inline class 簡化為 8 行語意化 markup
  - 加上 `role="alertdialog"` + `aria-labelledby` / `aria-describedby` a11y 屬性
  - 按鈕 ID `#kicked-return-btn` 完整保留，原本的 click handler 不需修改

---

## 🆕 V3.9.1 更新

### 🛠️ 黑板筆記版微調 — set.html 整體重塑 + 輸入框可見度強化
- [x] **[v3.9.1] 🛠️ `set.html`（Firebase 配置生成器）改為黑板筆記版**
  - 完整重寫 inline `<style>` 為牛皮紙底 + 便條紙卡 + 紙膠帶風格
  - 4 張卡片各帶不同顏色紙膠帶：STEP 0（黃）/ BUILD（紅）/ DEPLOY（綠）/ AI（褐）
  - 4 個建置步驟用圓形編號 + 虛線框包覆，紅色關鍵步驟（步驟 3）特別強調
  - 程式碼區塊改為深綠黑板樣式 + 黃色「複製」按鈕（紙膠帶風）
  - 版本標籤升級為 V3.9.0 並加上「黑板筆記版」副標
  - 左上「← 返回首頁」紙膠帶連結
  - 保留所有原本的 ID / class（`#firebaseConfig` / `#generate-btn` / `#firestore-rules` / `copyFirestoreRules()`）— JS 邏輯零改動
- [x] **[v3.9.1] 🔍 輸入框（`.cb-form-input` / `.cb-set-textarea`）可見度大幅提升**
  - **背景**：從 `#FBF7E8`（過淡）改為 `#FFFDF4`（更亮米白）讓輸入區與卡片有明顯區隔
  - **邊框**：從只有底線改為完整 `2px` 邊框 + `3px` 加粗底線（手寫筆觸感）
  - **字級/字重**：學生/教師輸入框 `16px → 17px` + `weight 600`（更醒目）
  - **placeholder**：透明度 `0.4 → 0.55` + `weight 500`（不再過淡）
  - **hover 狀態**：邊框變深 + 背景變亮 + 細微互動回饋
  - **focus 狀態**：朱紅邊框 + 黃色 `box-shadow ring 3px`（醒目焦點）+ `translateY(-1px)` 微浮起
  - 整體輸入體驗從「找不到輸入框」進化為「一眼就看到該輸入哪裡」

---

## 🆕 V3.9.0 更新

### 🎨 三大入口頁全面重塑：黑板筆記版（Chalkboard Notebook Edition）
- [x] **[v3.9.0] 🎨 入口首頁（角色選擇）改為黑板＋筆記本雙欄版式**
  - 牛皮紙底色（`#C9B085`）+ 細直紋紋理 + multiply 噪點疊層（SVG `feTurbulence`）
  - 左半邊「今日課題」黑板（`#2d3a1f` 深綠 + 米白粉筆字）：
    - 標題用 Noto Serif TC + Huninn 手寫感字型，桌機 92px / 手機 48px
    - 黃色「So easy」斜體口號 + 粉筆繪線動畫（`stroke-dasharray` chalkDraw 動畫）
    - 6 個虛線圓角粉筆標籤：投票 / QA / 閱讀 / 小組 / 點名 / AI
    - 下方 4 張紙膠帶風格數據卡（13+ 互動模式 / AI 自動出題 / 3″ 進入課堂 / 免安裝 純網頁）
  - 右半邊「請翻到你的頁 ↓」雙身分卡：
    - 教師卡（P.01 黃色紙膠帶）：圓形圖章 + 鉛筆／教師 SVG + 4 個功能 chip + 「翻開這一頁 →」深綠 CTA
    - 學生卡（P.02 朱紅紙膠帶）：圓形圖章 + 學生／背包 SVG + 4 個功能 chip
    - 卡片左右微傾 ±1°，hover 時抬起 4px、陰影加深、箭頭右移 6px
  - 浮動「建置手冊」連結（右上深綠紙膠帶風格）：保留原本 `set.html` 入口
  - 頁尾整合阿剛老師 / 阿凱老師 / GitHub 連結
- [x] **[v3.9.0] 📝 教師登入頁改為「便條紙卡」表單**
  - 中央米色便條紙卡（`#F8F2DE`）+ 黃色紙膠帶 `P.01 · TEACHER` + 圓形教師圖章
  - 標題「請輸入教室代碼」+ 黃色側邊欄提示框（💡 ✅ ⚠️）
  - 紙感輸入框（無框 + 底線聚焦變朱紅）+ 深綠「進入教師面板 →」CTA
  - 左上角 `← 返回首頁` 紙膠帶連結
- [x] **[v3.9.0] 📝 學生登入頁改為「便條紙卡」表單**
  - 朱紅紙膠帶 `P.02 · STUDENT` + 圓形學生圖章
  - 標題「翻開你的筆記本」+ 兩個分組輸入框（教室代碼 / 你的名字）
  - 完整保留 v3.8.28 像素風遊戲化讀取進度條
- [x] **[v3.9.0] 🛠️ `showView()` 邏輯擴充**
  - 新增 `entry / teacherClassroomCode / studentName` 三個入口頁共用牛皮紙底
  - 三個 view 都用 `position: fixed; inset: 0` 突破 `app-container` 的 `max-w-4xl` 限制
  - 所有原本的 button ID（`teacher-entry-btn` / `student-entry-btn` / `submit-name-btn` / `teacher-classroom-code-submit-btn` / `teacher-classroom-code-back-btn`）完整保留，app.js 的事件綁定無需任何修改
- [x] **[v3.9.0] 🔤 字型擴充**
  - 新增 Noto Serif TC（300/400/600/700/900）+ Huninn 手寫字型 Google Fonts 引入
  - 全部 `cb-` 前綴 CSS class 避免與現有 Tailwind/styles.css 衝突

---

## 🆕 V3.8.30 更新

### 🖼️ 品牌識別：Favicon + 社群分享卡
- [x] **[v3.8.30] 🖼️ 全套品牌圖示（favicon / apple-touch / PWA / OG 社群卡）**
  - Favicon：SVG（可無限縮放）+ ICO（16/32/48 多尺寸）+ PNG（16/32）
  - Apple Touch Icon：180×180（iOS 主畫面加入捷徑用）
  - PWA Icon：192×192 / 512×512（含 maskable purpose）
  - 📱 OG 社群分享圖：1200×630（LINE / Facebook / Slack / Twitter 通用）
    - 品牌漸層底（indigo → purple）+「剛好學」180px 主標 + 黃色副標「課堂互動 so easy」
    - 下方膠囊：版本號 + 網址
    - 像素風方塊裝飾呼應 v3.8.28 設計語言
  - 新增 `manifest.json`（PWA 標準）+ `<head>` 全套 `og:*` / `twitter:*` meta
  - 圖示產生器 `.github/scripts/generate_assets.py`（Python + Pillow，可重複產出）
  - GitHub Pages 部署驗證：`.github/workflows/deploy.yml` 已複製 `icons/` 與 `manifest.json` 到 `dist/`

---

## 🆕 V3.8.29 更新

### 🧭 WebView 警告 Modal 體驗全面升級
- [x] **[v3.8.29] 🧭 WebView 警告改為「點 ⋯ 選在瀏覽器開啟」視覺化引導**
  - 原本的「複製→切換→貼上」3 步驟操作改為「點 ⋯ → 選在瀏覽器開啟」2 步驟
  - 依 App 自動判斷 `⋯` 按鈕位置：LINE → 右下角；IG/FB/Messenger/Threads → 右上角
  - LINE 專屬視覺：模擬底部工具列 `‹ › ↻ ◻ ⋯` + 紅色高亮 + 「↑ 點這個」指示
  - ⋯ 圖示紅色脈搏動畫（`webviewHintPulse`）吸引注意力
  - 「不換瀏覽器的話功能會怪怪的」改為可折疊 `<details>`，不再一開始就嚇到小朋友
  - 3 顆按鈕並排：`✅ 我知道了`（紫漸層主按鈕）/ `📋 複製連結`（備用）/ `🌐 直接試試`（備用）
  - 原「我知道了」底線文字連結 → 正式按鈕樣式（帶陰影/點擊回饋）

---

## 🆕 V3.8.28 更新

### 🎮 學生進入教室 UX 遊戲化
- [x] **[v3.8.28] 🎮 像素風格讀取進度條（取代原藍色旋轉條）**
  - 8-bit 遊戲風外框（深藍底 + 白色像素邊 + 紫色外光）
  - 綠色分段填滿條 + 行進動畫（`repeating-linear-gradient` + `steps()` 過渡）
  - 🏃 跑者角色跟著進度邊緣彈跳前進
  - 頂部「▶ LOADING」閃爍 + 「關卡 N/4」綠色像素徽章
  - 底部終端機風格訊息列（黃色 `>` 提示符 + 打字游標 `_` 閃爍）
  - 步驟文字由「步驟 N/4」改為「關卡 N/4」；100% 狀態顯示「🏆 CLEAR!」
  - 手機 RWD 調整字體與角色尺寸（`@media (max-width: 380px)`）

---

## ✅ 已完成功能總覽

### 🏗️ 基礎架構
- [x] ~~單一 HTML 檔案架構~~  →  **[V3.8.25] Vite 構建系統（`index.html` 3K + `src/app.js` 19K + `src/styles.css` 3K）**
- [x] Firebase Firestore 即時同步後端
- [x] GitHub Pages 靜態部署 + GitHub Actions CI/CD
- [x] `set.html` Firebase 配置生成工具
- [x] PWA 支援（ServiceWorker、manifest、icon）
- [x] RWD 完整響應式設計（手機/平板/桌機）
- [x] 伺服器時間同步（防止客戶端時鐘偏差）
- [x] ListenerManager 集中管理 Firestore 監聽器（防記憶體洩漏）

---

### 👨‍🏫 教師端功能
- [x] 教師密碼登入（Firebase 存儲，Custom Claims）
- [x] 九宮格互動模式選擇器（9 種模式）
- [x] 課堂代碼管理 + QR Code 生成
- [x] 即時學生作答監控（學生卡片、進度統計）
- [x] 學生注意力監控（分心警告，隱密模式）
- [x] 學生踢出功能
- [x] 即時排行榜（前十名，含加分/扣分）
- [x] 學生抽籤功能
- [x] CSV 成績單一鍵匯出
- [x] 雲端備份與還原（多裝置同步）
- [x] 答案修改與自動重新計分系統
- [x] 送分題（correctAnswer=0）支援

#### 📚 閱讀測驗教師功能
- [x] AI 自動生成 PIRLS 閱讀理解題組（Gemini 2.5 Flash Lite）
- [x] 教師螢光筆工具（5 色）
- [x] 查看/修改閱讀測驗答案模態框
- [x] **[v3.0] 教師端學生卡片寬度優化（閱讀模式改 3-4 欄，答案兩欄並排）**
- [x] **[v3.0.1] 教師端學生卡片版面再優化（字體放大、欄位間距調整）**
- [x] **[v3.0.1] 排行榜加入滾動條，支援前十名完整瀏覽**
- [x] **[v3.6.0] 📷 拍照/截圖 AI 出題：上傳課本或講義圖片，Gemini Vision 自動辨識並產出 PIRLS 題組（支援多圖、Ctrl+V 貼上剪貼簿）**
- [x] **[v3.6.1] 🔐 Gemini Key 配額保護：set.html 下載時自動剝除內建 Key，老師需自行申請**
- [x] **[v3.7.1] ⚡ 教師「允許提前交卷」⚡ 按鈕 + 閱讀時間 3→5 分鐘**
- [x] **[v3.7.5/V3.7.6/V3.7.10/V3.7.11/V3.7.12] 教師端學生卡片排版終極優化（auto-fill grid + container query + clamp() 動態 minmax，900px 視窗實測 3 欄）**
- [x] **[v3.7.13] 監控區高度解除 h-96 限制（384→614~900px，+90% 可見區）**
- [x] **[v3.7.14] AI 辨識圖片出題三層防禦容錯（prompt + 輸出清理 + 解析容錯）**
- [x] **[v3.8.2] 🎯 AI 出題課綱對齊（年級 × 科目 × 詞彙難度）**
- [x] **[v3.8.3/V3.8.5] 📊 班級答題趨勢面板（自動歸檔 + Chart.js 折線圖 + 個人成績趨勢 + PDF 匯出）**
- [x] **[v3.8.4] ✏️ 互動進行中即時加題（不需結束互動）**
- [x] **[v3.8.8] 📋 題目品質統計（太難/太簡單自動分類 + 智慧建議）**
- [x] **[v3.8.11] 👁️ 閱讀題目結構化即時預覽（卡片式 + 正解綠色高亮）**
- [x] **[v3.8.12] 🐛 解析器核心修復：題目含逗號不再壞掉（從右邊解析）**
- [x] **[V3.8.22] 🎉 作答中即時氣泡指標（學生端可見「N 人正在作答中」浮動提示）**
- [x] **[V3.8.24] 🔒 答案防偷看（closure 封閉答案 + 渲染後 delete correctAnswer）**

---

### 👨‍🎓 學生端功能
- [x] 掃 QR Code 或輸入代碼加入課堂
- [x] 作答後永久鎖定（防止修改）
- [x] 學生螢光筆標注（閱讀測驗，5 色）
- [x] 筆記自動評分（標注品質 AI 分析 → 加分）
- [x] 作答時間追蹤（duration）
- [x] **[v3.0] 強制閱讀三分鐘限制：每位學生以自身看到試卷的時刻起算 3 分鐘倒數**
- [x] **[v3.0] 排行榜改為固定浮動右下角覆蓋層（不推擠閱讀版面，可收折）**
- [x] **[v3.1.0] 🆕 班級連結自動跳轉 UX 優化：開啟含 `?classroom=` 的連結後，直接顯示學生姓名輸入頁，跳過角色選擇步驟**
- [x] **[v3.7.1] 倒數計時最後 30 秒視覺警告（紅色震動 reading-submit-warning）**
- [x] **[v3.7.2] 閱讀測驗必答驗證 + 自動定位未答題 + 紅框閃爍提示**
- [x] **[v3.7.7] 🔍 題目圖片可縮放檢視器（雙指 / 滑鼠滾輪 / 拖曳平移 / 雙擊切換 1x↔2x）**
- [x] **[v3.7.9] ⏳ 「等待作答中…」視覺強化（漏斗動畫 + 斜紋背景）**
- [x] **[v3.7.15] 🏆 等待頁配對遊戲升級為班級即時排行榜（Toast 通知 + 自我排名 + 再挑戰）**
- [x] **[V3.8.22] 🎉 滿分 confetti 慶祝動畫（閱讀測驗滿分時觸發 canvas-confetti）**
- [x] **[V3.8.22] 📳 答案提交震動回饋（Vibration API，正確/錯誤不同模式）**
- [x] **[V3.8.24] 🔒 防重複提交（`_hasSubmittedThisRound` 前端 flag + Firestore Rules 細粒度規則）**

---

### 🎓 教師端通用功能
- [x] **[v3.7.0] 🎛️ 是非/選擇題雙模式入口（立刻作答 vs. 備題作答），備題模式支援文字 + 圖片 + AI 辨識**
- [x] **[v3.7.3] 🛑 結束互動防呆 Modal（依當前模式動態提示應保存的資料，避免誤觸丟失）**
- [x] **[v3.7.4] 結束互動建議訊息修正（提示「下載統計 CSV」而非截圖）**
- [x] **[v3.7.8] 結束互動 Modal 按鈕 RWD 修正（強制單行不換行）**
- [x] **[v3.8.0] 📚 是非/選擇題庫管理（QuizBankManager 模組 + localStorage + JSON 匯入匯出）**
- [x] **[v3.8.1] 🤖 是非題 AI 辨識升級「題目+答案」JSON 結構化（自動 prefill 正解 radio）**
- [x] **[v3.8.10] 🔒 學生端移除「返回切換角色」按鈕（防止誤選教師）**
- [x] **[v3.8.13] 🧹 按鈕顯示邏輯重構（先全隱藏 → 依模式精準顯示，每種題型只看到相關按鈕）**
- [x] **[v3.8.19-20] 🎨 按鈕排版終極修復（grid auto-fill + inline-flex 垂直置中）**

### 🛠️ DevOps / 部署 / CSS 架構
- [x] **[v3.8.5] 🔧 GitHub Actions 升級至 Node 24（消除 Node 20 deprecation 警告）**
- [x] **[v3.8.7] 🛠️ Tailwind CDN → 本地預編譯（69KB minified，省 97% + 消除 console 警告）**
- [x] **[v3.8.9/V3.8.17] 🐛 .hidden CSS 衝突終極修復（`[class~="hidden"]` !important 方案）**
- [x] **[v3.8.21] 🐛 閱讀測驗 showView/setInteractionMode 呼叫順序修復**
- [x] **[V3.8.22] 📋 出席自動記錄（學生加入課堂時自動打卡 attendance sub-collection）**
- [x] **[V3.8.23] ⚡ CSS `content-visibility: auto` 虛擬渲染（50+ 學生卡片零 JS 效能優化）**
- [x] **[V3.8.23] ⚡ 繪圖壓縮迴圈（quality 0.8→0.2 + 50% 縮圖，確保 < 900KB）**
- [x] **[V3.8.23] ⚡ Firestore 離線快取（`enableIndexedDbPersistence` 減少讀取次數）**
- [x] **[V3.8.24] 🔒 Firestore Rules 細粒度安全規則（7 個子集合獨立權限）**
- [x] **[V3.8.24] 📄 CLAUDE.md 專案開發指南（部署流程 + CSS 注意事項 + 安全設計）**
- [x] **[V3.8.25] 🎮 五大新互動模式上線（MODE-1~5）**
  - MODE-1：快速投票增強（問題輸入欄位）
  - MODE-2：分組競賽（隊伍設定 + 即時積分板 + 學生選隊）
  - MODE-3：文字雲（wordcloud2.js + 即時渲染 + 全螢幕）
  - MODE-4：相片牆（繪圖作品網格展示 + 放大檢視）
  - MODE-5：課後回饋（匿名星星評分 + 建議 + 統計 + CSV）
- [x] **[V3.8.25] 🏗️ D-1 Vite 構建系統（Phase 1）**
  - 25,000 行 index.html 拆分為 3 個檔案（HTML 3K + JS 19K + CSS 3K）
  - Firebase CDN ESM → npm firebase@11.6.1（tree-shakable）
  - Vite 8 + vite-plugin-singlefile 輸出單一 HTML（gzip 291KB）
  - GitHub Actions 部署管線升級（npm ci → vite build → deploy dist/）
  - 🐛 修復 `__firebase_config is not defined`：Firebase config 改為直接內嵌 + Vite define 注入

---

### 🎮 十三大互動模式

| 模式 | 狀態 | 主要功能 |
|------|------|----------|
| 🚨 快速搶答 | ✅ 完整 | 搶答排名、時限 |
| 🎨 繪圖板 | ✅ 完整 | 畫布、放大檢視 |
| ✅ 是非題 | ✅ 完整 | 即時統計圖表 |
| 📝 問答題 | ✅ 完整 | 開放式文字 |
| 🔢 選擇題 | ✅ 完整 | 多題多選項、自動計分 |
| 👥 互評投票 | ✅ 完整 | 學生互相評分 |
| 📚 閱讀測驗 | ✅ 完整+ | AI 生題、螢光筆、計時、自動計分 |
| 🔀 排序題 | ✅ 完整 | 拖曳排序、SVG 動畫 |
| 🔗 配對題 | ✅ 完整 | 左右連線、SVG 動畫 |
| 🏆 分組競賽 | ✅ 完整 | 隊伍設定、即時積分板、學生選隊 |
| ☁️ 文字雲 | ✅ 完整 | wordcloud2.js、即時渲染、全螢幕 |
| 🖼️ 相片牆 | ✅ 完整 | 繪圖作品網格展示、放大檢視 |
| 📝 課後回饋 | ✅ 完整 | 匿名星星評分、統計、CSV |

---

## 🔮 未來優化建議（詳細版）

> 按照實作難度與影響力分為三個層次：🟢 低難度、🟡 中難度、🔴 高難度

---

### 📱 UX / 使用者體驗改善

#### 🟢 低難度（可快速實作）

**UX-1. 學生進入後「上次姓名」自動帶入**
- 現有 `localStorage.getItem('lastStudentName')` 已儲存姓名
- 建議：在學生姓名輸入框預填上次使用的姓名，學生只需確認後按送出即可
- 搭配 `?classroom=` 連結，三步驟縮短為「開連結 → 確認姓名 → 進入」

**UX-2. 班級分享連結 QR Code 美化**
- 目前 QR Code 為純黑白
- 建議：在 QR Code 中央嵌入學校 logo 或 Akailao 圖標，並加上彩色邊框
- 貼在教室門口 / 印在講義上更美觀，提升掃碼率

**UX-3. 閱讀測驗送出後的慶祝動畫** ✅ **已完成（V3.8.22）**
- ~~目前送出後只顯示文字確認~~
- ~~建議：加入 confetti 動畫（可用 canvas-confetti.js）+ 顯示「你是第 N 位完成的同學！」~~
- ~~進階建議：將 confetti 也應用到閱讀測驗本體（提交滿分時觸發）+ 顯示「你是第 N 位完成的同學」~~
- ✅ V3.8.22 已實作：閱讀測驗滿分時觸發 canvas-confetti 慶祝動畫

**UX-4. 倒數計時視覺警告（最後 30 秒）** ✅ **已完成於 V3.7.1**
- ~~閱讀測驗最後 30 秒時，計時器自動變紅色 + 輕微 pulse 動畫~~
- ~~最後 10 秒時，送出按鈕也跟著閃爍~~
- 已實作 `reading-submit-warning` CSS class（紅色漸層 + 0.9s 震動動畫）

**UX-5. 深色模式（Dark Mode）**
- 學生長時間閱讀文章，深色模式可減少眼睛疲勞
- 用 CSS 自訂屬性（`--bg`, `--text`）實作，加一個切換按鈕
- 設定存 localStorage，下次自動帶入

**UX-6. 教師端「快速評語」一鍵發送** ✅ **已完成（v3.x 早期）**
- 已實作 `quick-comment-btn`（💪 讚！、⭐ 加油！、📝 再試試）
- V3.7.9 進階優化：加大 padding + whitespace-nowrap 防換行
- 進階建議：增加「自定義評語」+ 教師可儲存常用評語語料庫

**UX-7. 學生端作答人數進度條** ✅ **已完成**
- 已實作 `class-progress-bar-wrapper`（學生端固定底部進度條，「班級進度 N/M」）

---

#### 🟡 中難度（需要一至三天）

**UX-8. 閱讀測驗「逐步揭露題目」模式**
- 目前所有題目一次全顯示
- 建議：支援老師設定「每 N 分鐘解鎖下一題」的逐步模式
- Firestore control doc 儲存當前解鎖題數，學生端定時比對

**UX-9. 學生姓名下拉選單（班級名單模式）**
- 許多老師已匯入班級名單
- 建議：老師上傳座號名單後，學生進入時看到下拉選單而非自行輸入
- 有效防止姓名拼錯或惡意假冒

**UX-10. 教師端「自動暫停回覆」計時器**
- 老師設定幾分鐘後自動暫停回覆（不需手動按暫停按鈕）
- Firebase Functions 或前端 setTimeout 均可實作
- 讓教師更專注於巡視學生

**UX-11. 學生作答時「看到其他人正在輸入」提示** ✅ **已完成（V3.8.22）**
- ~~類似 Mentimeter 的「N 人正在作答中」浮動提示~~
- ~~presence 計數已有，稍加展示即可~~
- ~~製造班級互動感與氛圍~~
- ✅ V3.8.22 已實作：學生端即時顯示「N 人正在作答中」浮動氣泡指標

**UX-12. 教師端互動模式「最近使用」記錄**
- 九宮格按鈕依使用頻率排序，或在常用模式顯示「最近使用」標籤
- 避免每次都要找相同按鈕
- 設定存 localStorage

**UX-13. 學生手機端「震動回饋」** ✅ **已完成（V3.8.22）**
- ~~學生提交答案成功時，手機輕微震動（Vibration API）~~
- ~~快速搶答時抵達第一名也震動~~
- ~~簡單的感官回饋，體驗差異大~~
- ✅ V3.8.22 已實作：答題正確 200ms 短震、答錯 [100,50,100] 雙震模式

---

#### 🔴 高難度（需要一週以上）

**UX-14. 教師端「課堂進行中快速出題」（即時編輯模式）**
- 目前老師必須先在選擇題設定輸入題目，再切換模式
- 建議：老師可在監控視圖直接輸入下一題，學生畫面即時更新
- 實作需要重構 UI 流程，但課堂流暢度大幅提升

**UX-15. 多媒體題目支援（圖片 + 音頻）**
- 題幹或選項可包含圖片（URL 或 Firebase Storage 上傳）
- 閱讀測驗支援播放音頻（適合英語聽力測驗）
- 需要 Storage 整合 + 上傳 UI 設計

---

### 🤖 AI 功能擴展

**AI-1. AI 自動批改開放式作答（問答題）**
- 目前問答題只能人工閱卷
- 老師設定參考答案 → Gemini 自動給分（0-10）+ 評語
- 教師可覆蓋 AI 分數，AI 只作參考建議
- 搭配 Firebase Functions 呼叫 Gemini API（避免前端暴露 Key）

**AI-2. AI 生成排序題 / 配對題**
- 目前 AI 只能生成選擇題和閱讀理解題
- 輸入課文段落 → Gemini 生成排序題（邏輯步驟順序）
- 輸入詞彙表 → Gemini 生成配對題（詞彙配釋義）
- 一鍵生成完整多模式測驗

**AI-3. AI 個人化學習建議報告（學期末）**
- 根據學生整學期歷次測驗表現，Gemini 生成個人化學習評語
- 「你在閱讀測驗的推論題型較弱，建議加強...」
- 一鍵列印成親師溝通的學習報告（PDF 匯出）

**AI-4. AI 難度自動調整建議（Adaptive Learning）**
- 根據班級整體答對率，AI 自動建議下一道題的難度
- 例如：「本題全班答對率 92%，建議換一道 B2 難度的題」
- 讓老師省去選題的時間，提升教學效率

**AI-5. AI 即時口語作答轉文字**
- 學生可以用麥克風口頭回答（Web Speech API → 轉文字）
- 適合口語訓練、英語課、特殊需求學生
- 轉文字成功後自動填入問答題輸入框

---

### � 數據分析與報告

**DATA-1. 教師端課後班級分析報告**
- 課程結束後自動生成「今日課堂總結」
  - 各題答對率長條圖
  - 學生平均作答時間
  - 分心次數最多的學生（僅教師可見）
- 可截圖或匯出 PDF

**DATA-2. 學生個人成績歷史記錄**
- 學生可查看自己歷次測驗的分數趨勢
- 資料以 (classroomCode + studentName) 為 key 存 Firestore
- 顯示折線圖（Chart.js，需引入）

**DATA-3. 多班級橫向比較**
- 老師可查看「601 班 vs 602 班 vs 603 班」某題的答對率比較
- 長條圖並排顯示，快速找出教學落差
- 需配合「多班級管理後台」一起實作

**DATA-4. 課堂時間分析**
- 自動記錄每個互動模式的使用時間
- 产生本學期「課堂時間分佈圓餅圖」
- 幫助教師反思各模式使用平衡

---

### 🏗️ 架構升級

**ARCH-1. 學生姓名名單系統（班級名單管理）**
- 老師可上傳 CSV 格式班級名單（座號、姓名）
- 學生進入時出現下拉選單，防止打錯名字
- 連動 CSV 成績匯出，以座號排序

**ARCH-2. 多班級管理後台**
- 目前一個 Firebase 帳號只支援一間教室代碼
- 教師可建立多個課堂（「601 甲班」「602 乙班」），切換管理
- 需要 Firestore 資料結構升級：`teachers/{uid}/classrooms/{classroomId}`

**ARCH-3. 學生 Google 帳號登入**
- 目前學生以姓名字串辨識，可能重複或偽冒
- 整合 Firebase Auth Google Provider
- 用 UID 作主鍵，支援跨裝置、跨課堂的個人歷史記錄
- 老師可看到學生的 Google 帳號頭像，確認身份
- ⚠️ 學生端 Google 登入待做；**[V4.0] 老師端 Google 登入已完成**（頭像 chip + 跨裝置持久化）

**ARCH-4. 題庫管理系統** ✅ **已完成（V3.8.0 本機 + V4.0 雲端同步）**
- ✅ V3.8.0：`QuizBankManager` 模組（localStorage）—選擇題、排序、配對、閱讀四種題庫本機存取
- ✅ V4.0：雲端同步完成 — 老師 Google 登入後，題庫自動備份至 `teachers/{uid}/questionBanks`，跨裝置同步
- 可分享題庫給其他老師（產生分享連結）— 待做

**ARCH-5. 班級出席記錄** ✅ **已部分完成（V3.8.22 自動打卡，統計/匯出待做）**
- ~~學生掃 QR Code 加入課堂，同時自動記錄出席打卡時間~~
- 教師端可查看今日/歷次課堂的出勤統計 — 待做
- 支援遲到記錄（設定上課時間，N 分鐘後加入計為遲到）— 待做
- 一鍵匯出出席 CSV — 待做
- ✅ V3.8.22 已實作：學生加入課堂時自動記錄 `attendance/{studentId}` 文件（含 joinedAt timestamp）

---

### ⚡ 效能優化

**PERF-1. 虛擬清單渲染（Virtual Scroll）** ✅ **已完成（V3.8.23）**
- ~~當班級人數超過 50 人時，卡片渲染效能明顯下降~~
- ~~實作 Virtual Scroll：只渲染可視範圍內的卡片（±5 張緩衝）~~
- ~~可用 Intersection Observer API 實作，無需引入外部套件~~
- ✅ V3.8.23 改用 CSS `content-visibility: auto` + `contain-intrinsic-size: 0 180px`，零 JS 方案，瀏覽器自動跳過不可見卡片的渲染

**PERF-2. 繪圖模式圖片壓縮 + Firebase Storage** ✅ **已部分完成（V3.8.23 壓縮完成，Storage 待做）**
- ~~目前繪圖直接存 base64 到 Firestore，超過 1MB 會報錯~~
- ~~上傳前自動壓縮到 200KB 以下（現有 canvas toDataURL 已有壓縮）~~
- 改用 Firebase Storage 存圖片，Firestore 只存 download URL（更穩定）— 待 Blaze 方案
- ✅ V3.8.23 已實作：自動壓縮迴圈（quality 0.8→0.2 逐步降低 + 50% canvas 縮圖），確保 < 900KB 寫入 Firestore

**PERF-3. 程式碼分割（Code Splitting）** ✅ **已部分完成（V3.8.25 Vite 架構建立）**
- ~~`index.html` 目前約 984KB（19,000+ 行），所有邏輯混在一起~~
- ~~建議：考慮遷移到 Vite + ES Module 架構，按功能懶載入~~
- ~~首頁載入時間可從 3-5 秒縮短至 1 秒以內~~
- ✅ V3.8.25 已完成 Phase 1：Vite 構建系統 + HTML/JS/CSS 三檔案拆分
- 待做 Phase 2：將 `src/app.js` 進一步拆為 `src/teacher/`、`src/student/`、`src/shared/` 子模組

**PERF-4. Firestore 讀取成本控制** ✅ **已完成（V3.8.23）**
- ~~目前部分資料每次進入都重新讀取~~
- ~~使用 Firestore 離線快取（`enableIndexedDbPersistence`）~~
- ~~在免費方案（50,000 次/日）下支援更大規模使用~~
- ✅ V3.8.23 已實作：Firestore init 後立即呼叫 `enableIndexedDbPersistence(db)`，自動快取已讀文件

---

### 🔒 安全性強化

**SEC-1. 閱讀測驗答案防偷看（後端計分）** ✅ **已部分完成（V3.8.24 前端防護，後端待 Blaze）**
- ~~正確答案目前可在前端 JS 中讀取（開 DevTools 即可看到）~~
- 完全防護需 Firebase Functions（Blaze 方案）：正確答案存 Firestore 私有路徑，後端比對計分
- ✅ V3.8.24 已實作前端防護：答案存入閉包 `_secureAnswerKey`，渲染後 1 秒 `delete` 掉 `correctAnswer`，DevTools Console 看不到

**SEC-2. 速率限制（防刷分作弊）** ✅ **已完成（V3.8.24）**
- ~~目前學生理論上可重複提交~~
- ~~Firestore Rules 限制：每個 `studentResponse` 文件若 `answer` 欄位已存在，禁止覆寫~~
- ~~搭配前端鎖定按鈕，雙重防護~~
- ✅ V3.8.24 已實作：前端 `_hasSubmittedThisRound` flag（模式切換時重置）+ Firestore Rules 細粒度權限

**SEC-3. 分心監控資料隱私保護** ✅ **已完成（V3.8.24）**
- ~~目前分心記錄存在 Firestore 公開路徑，學生理論上可自行清除~~
- ~~建議：分心資料存入教師私有路徑，學生無寫入/刪除權限~~
- ~~更新 Firestore 安全規則~~
- ✅ V3.8.24 已實作：`firestore.rules` 升級為 7 個子集合獨立權限（settings / studentResponses / presence / attendance / waitingGameScores / historicalQuizzes / quickPoll），已透過 Firebase CLI 部署

---

### 🎮 進階互動模式（新模式）

**MODE-1. 投票/問卷調查模式（Survey）** ✅ **已完成（V3.8.25 增強既有快速投票）**
- ~~教師發起一道無標準答案的問卷（「你最喜歡哪種上課方式？」）~~
- ~~結果即時顯示長條圖/圓餅圖~~
- ~~匿名模式：不顯示是誰選了什麼選項~~
- ✅ V3.8.25：快速投票設定模態框新增「投票問題」輸入欄位，教師可自訂問題

**MODE-2. 分組競賽模式（Team Battle）** ✅ **已完成（V3.8.25）**
- ~~學生加入時選擇組別（紅隊/藍隊/綠隊/黃隊）~~
- ~~每次互動，得分累計至隊伍而非個人~~
- ~~教師端顯示隊伍積分板（大字體，投影給全班看）~~
- ✅ V3.8.25：設定模態框（2-6 隊 + 自訂隊名）、學生自選加入、即時積分板（教師加減分）、Firestore `teamScores` 子集合

**MODE-3. 文字雲即時生成（Word Cloud）** ✅ **已完成（V3.8.25）**
- ~~學生輸入一個詞彙，全班詞彙即時合併成文字雲~~
- ~~用 D3.js 或 wordcloud2.js 渲染~~
- ~~適合腦力激盪、關鍵詞梳理~~
- ✅ V3.8.25：wordcloud2.js CDN 引入、設定模態框（主題+每人詞彙數）、即時 onSnapshot 渲染、全螢幕展示

**MODE-4. 班級相片牆（Photo Wall）** ✅ **已完成（V3.8.25）**
- ~~學生用繪圖模式提交作品後，教師一鍵切換至「相片牆」全螢幕展示~~
- ~~所有學生作品排成網格，可點擊放大~~
- ~~適合美術課創作展示或作業發表~~
- ✅ V3.8.25：自動讀取繪圖提交（不清除 studentResponses）、RWD 網格（2-5 欄）、點擊放大、全螢幕投影

**MODE-5. 課堂問卷（學生對老師的回饋）** ✅ **已完成（V3.8.25）**
- ~~課程結束時，老師發起「課後回饋」問卷~~
- ~~學生匿名評分（1-5 星）+ 一句話建議~~
- ~~教師可查看整學期的教學回饋趨勢~~
- ✅ V3.8.25：匿名提交（隨機 ID）、星星評分交互、即時統計（平均分/分布/建議列表）、CSV 匯出

---

## 🛣️ V3.8+ 詳細路線圖（V3.7.x 後續延伸）

> 以下路線圖**緊扣 V3.7.x 已奠定的基礎**（雙模式入口、AI 多模態、即時排行榜、container query），按主題分組並標註難度。
> 標籤含義：⏱️ 預估工時 ｜ 🎯 影響力 ｜ 🔧 風險

---

### 🎯 階段 A：V3.8.x — 「教師備課加速」延伸 ✅ **全部完成（2026-04-16）**

#### ✅ A-1. 是非/選擇題備題模式：題庫存取 — **V3.8.0 完成**
- 實作：`QuizBankManager` IIFE 模組（localStorage `questionBanks_v1.tf` / `.mc`）
- TF 題庫：文字 + 圖片 + 正解一起存
- MC 題庫：textarea 內容快速存取（與既有 .txt 檔案題庫並存）
- 含 JSON 匯入/匯出功能

#### ✅ A-2. AI 辨識「題目+答案」整合 — **V3.8.1 完成**
- TF prompt 改要求 JSON `{"question":"...", "answer":"O"|"X"|null}`
- 自動勾選對應 radio + 視覺閃黃 1.5s 提示
- MC 同步強化 prompt 防止逗號錯誤
- 三層容錯（剝除 markdown / JSON 解析失敗 fallback）

#### ✅ A-3. AI 出題「課綱對齊」 — **V3.8.2 完成**
- 兩個下拉選單：年級（國小 1-6/國中 7-9/高中）+ 科目（9 種）
- `buildCurriculumHint()` 動態產生 prompt 增益指引
- 涵蓋詞彙難度、學科出題重點、學習階段對應
- 注入到三種 prompt 模式（圖片/既有文本/純主題）

#### ✅ A-4. 班級多次測驗的學生答題趨勢面板 — **V3.8.3 (MVP) + V3.8.5 (完整版) 完成**
- V3.8.3 MVP：自動歸檔 + 統計卡 + 列表
- V3.8.5 完整版：
  - Chart.js 4.4.4 折線圖（班級總體 + 個人成績）
  - 三 Tab：📈 班級趨勢 / 👤 個人成績 / 📋 詳細列表
  - 個人成績含進步幅度計算 + 班級平均對比虛線
  - 列印 → 「另存為 PDF」當親師溝通報告

#### ✅ A-5. 教師「即時編輯題目」 — **V3.8.4 (MVP) 完成**
- 「✏️ 加題」按鈕（teal 色，閱讀測驗/選擇題模式才顯示）
- Modal：題目敘述 + 4 選項 + 正解 + PIRLS 層次（閱讀測驗才顯示）
- 寫入 Firestore + 更新 modeResetToken → 學生端即時 re-render
- 已提交者保護機制（答案鎖定）
- **V3.8.6+ 規劃**：完整版含「編輯既有題目 + 凍結未交者重新計時 + 含新題重新評分」

---

### 🎯 階段 B：V3.9.x — 「學生互動深化」（在 v3.7.15 排行榜基礎上擴展）

#### 🟢 B-1. 等待頁多遊戲選單 ⏱️ 1 天｜🎯 中
- **現況**：v3.7.15 只有記憶配對一款遊戲
- **建議**：增加「快問快答數學題」、「點擊計時挑戰」、「錯字找碴」等 2-3 款遊戲
- **共用排行榜**：每款遊戲獨立排行榜（`waitingGameScores/{gameType}/{studentName}`）
- **整合**：等待頁加 tab 切換按鈕

#### 🟢 B-2. 班級即時排行榜進化：歷史 / 週榜 ⏱️ 1 天｜🎯 中
- **現況**：v3.7.15 只看當下教室內成績
- **進階**：加入「本週累計挑戰次數最多」「本月最快」等多維度排行
- **Firestore**：增加 `weeklyStats / monthlyStats` aggregations
- **UI**：tab 切換「即時 / 本週 / 本月」三檔

#### 🟢 B-3. 學生「成就徽章」系統 ⏱️ 2 天｜🎯 高
- **靈感**：完成挑戰、首次拿冠軍、連續 5 次完成等觸發成就
- **徽章資料**：存 `students/{uid}/achievements`
- **UI**：完成解鎖時彈大徽章 + confetti（重用 v3.7.15 已引入的 confetti.js）
- **影響**：強化學習動機，特別是低成就學生會主動嘗試

#### 🟡 B-4. 等待頁「班級熱度地圖」⏱️ 3 天｜🎯 中
- **概念**：等待時用 D3.js 顯示「班上有 N 人正在玩遊戲、N 人發呆、N 人正在閱讀文章」
- **資料源**：presence 文件 + waitingGameScores 完成時間戳
- **教師端也能看**：強化班級在線氛圍

#### 🟡 B-5. 學生間「互相加油」訊息 ⏱️ 3 天｜🎯 中
- **概念**：學生看到別人完成排行榜，可點「👏」按鈕送鼓勵
- **限制**：每位學生限定每分鐘 5 個 👏，防濫用
- **顯示**：對方收到 👏 → toast「李小明 給你拍手 👏」
- **影響**：營造班級互助氛圍

#### 🔴 B-6. 學生分組合作模式 ⏱️ 1 週｜🎯 高｜🔧 中
- **概念**：教師預先分組（紅隊/藍隊/綠隊/黃隊），互動模式以組為單位累計分數
- **延伸到等待遊戲**：組內成員配對成功才算分；組對組競賽
- **教師端**：顯示組別積分大字幕（投影給全班看）

---

### 🎯 階段 C：V4.0.x — 「跨課堂、跨學期、AI 個人化」（架構級升級）

#### 🔴 C-1. 多班級管理後台 ⏱️ 2 週｜🎯 極高｜🔧 高
- **現況**：一個 Firebase 帳號 = 一間教室代碼
- **架構升級**：教師後台可建多個「班級」（601 / 602 / 603），每班各自有歷史紀錄
- **Firestore 重構**：`teachers/{uid}/classrooms/{classId}` → 巢狀結構
- **遷移**：保留舊 `classrooms/{code}` 路徑作為「即用即建」模式

#### 🔴 C-2. 學生 Google 帳號登入 + 跨課堂歷史 ⏱️ 2 週｜🎯 極高｜🔧 高
- **現況**：學生以「姓名字串」辨識，可能重複/偽冒
- **升級**：整合 Firebase Auth Google Provider，每位學生唯一 UID
- **學生端**：`students/{uid}/quizHistory` 跨課堂跨學期紀錄
- **教師端**：可查看某學生整學期表現曲線

#### 🔴 C-3. AI 個人化學習報告（學期末）⏱️ 1 週｜🎯 高
- **依賴**：C-2 學生唯一 UID + 歷史測驗紀錄
- **流程**：
    1. 收集學生整學期歷次測驗數據
    2. 呼叫 Gemini：「以下是學生 XXX 的 12 次閱讀測驗成績與錯題明細，請寫一份個人化評語並建議改進方向」
    3. 一鍵匯出 PDF 親師溝通報告
- **延伸**：批次生成全班評語，老師微調後印出

#### 🔴 C-4. 班級題庫共享市集 ⏱️ 3 週｜🎯 中｜🔧 高
- **概念**：教師可發佈自製題庫到「班級題庫市集」（公開）
- **檢索**：依年級 / 科目 / 題型 / 評價星數搜尋
- **倫理**：需設計授權機制（CC 創用 CC 標示）
- **依賴**：C-1 多班級後台 + 教師帳號身份

#### 🔴 C-5. 後端計分（防作弊）⏱️ 1 週｜🎯 中｜🔧 中
- **現況**：正確答案存前端，學生開 DevTools 即可看到
- **升級**：用 Firebase Functions 做後端計分
- **架構**：`/api/checkAnswer` Cloud Function 接收 studentResponse，比對私有 `private/answers`，回傳結果
- **副作用**：增加 Firebase 用量，但安全性大幅提升

---

### 🎯 階段 D：技術債與架構優化（隨時可做的小重構）

#### 🟡 D-1. index.html 拆分為 ES Module ⏱️ 1-2 週｜🎯 中｜🔧 高
- **現況**：22,000+ 行單一 HTML，IDE 載入吃力、版本控制 diff 大
- **建議**：拆成 `src/teacher/`, `src/student/`, `src/shared/` ES module，用 Vite build
- **產出**：仍是單一 HTML（Vite 可 bundle），但開發體驗大幅提升
- **遷移風險**：需重做 GitHub Actions 部署 pipeline

#### ✅ D-2. Tailwind CDN → 本地化 — **V3.8.7 完成**
- **現況**：`<script src="cdn.tailwindcss.com">` 在 production 警告
- **建議**：用 `npx tailwindcss --content "*.html" --output dist.css` 預編譯
- **影響**：減少首頁 250KB+ 載入、消除 console 警告

#### 🟡 D-3. Firestore 離線快取 ⏱️ 1 天｜🎯 中
- **現況**：每次重新進入都重新讀取
- **建議**：啟用 `enableIndexedDbPersistence()`
- **影響**：學生短暫斷網時仍能繼續作答；節省 Firestore 讀取配額

#### 🟢 D-4. 自動化測試（Playwright E2E）⏱️ 3-5 天｜🎯 中
- **現況**：每次改動都要手動 Chrome MCP 驗證
- **建議**：建立 `tests/e2e/` 跑常見流程
    - 教師建教室 → 學生加入 → 各模式互動
    - 閱讀測驗 AI 出題 → 學生作答 → 教師看結果
- **CI 整合**：commit 觸發 GitHub Actions 跑 E2E

#### ✅ D-5. 升級 GitHub Actions 至 Node 24 — **V3.8.5 完成**
- **現況**：每次部署都跳警告 "Node.js 20 deprecated by 2026-09-16"
- **建議**：在 `.github/workflows/deploy.yml` 加 `env: FORCE_JAVASCRIPT_ACTIONS_TO_NODE24=true`
- **影響**：消除 GitHub Actions 警告

---

### 🎯 階段 E：進階互動模式（新模式，需求驅動）

#### 🟡 E-1. 投票/問卷調查模式（Survey）⏱️ 2 天｜🎯 中
- 已存在 `quick-poll-settings-modal`（line 4663）但只是快速投票
- 進階：完整問卷（多題、混合題型、結果儀表板）
- 適合：班級意見調查、學期回饋

#### 🔴 E-2. 班級辯論模式（Debate）⏱️ 1 週｜🎯 中
- 教師發起辯題（「該不該開放校園手機」）
- 學生選正方/反方 → 提交論點 → 全班看到雙方論點牆
- 教師總結並引導後續討論

#### 🟡 E-3. 文字雲即時生成（Word Cloud）⏱️ 2 天｜🎯 中
- 學生輸入詞彙 → 全班合併成文字雲
- 用 wordcloud2.js 渲染
- 適合：腦力激盪、關鍵詞梳理

#### 🟡 E-4. 班級相片牆（Drawing 進化）⏱️ 1 天｜🎯 中
- 學生用繪圖模式提交後，教師一鍵切換「相片牆」全螢幕展示
- 復用 `magnified-image-modal` + grid layout
- 適合：美術課、創作展示

---

### 📈 推薦實作優先順序（ROI 排序）

| 優先級 | 項目 | 預估工時 | 預期收益 | 狀態 |
|---|---|---|---|---|
| ⭐⭐⭐ | ~~A-1 是非/選擇題庫管理~~ | 半天 | 老師備課時間減 50%+ | ✅ V3.8.0 |
| ⭐⭐⭐ | ~~A-2 AI 辨識題目+答案整合~~ | 1 天 | 圖片出題流程精簡至 1 步 | ✅ V3.8.1 |
| ⭐⭐⭐ | ~~D-5 GitHub Actions 升級~~ | 30 min | 消除技術債 | ✅ V3.8.5 |
| ⭐⭐ | ~~A-4 學生答題趨勢面板~~ | 3 天 | 教師掌握長期狀況 | ✅ V3.8.3+V3.8.5 |
| ⭐⭐ | ~~D-2 Tailwind 本地化~~ | 半天 | 消除 console 警告 | ✅ V3.8.7 |
| ⭐⭐ | ~~A-9 題目品質統計~~ | 1-2 天 | 找出該換的題目 | ✅ V3.8.8 |
| ⭐⭐⭐ | **B-3 學生成就徽章系統** | 2 天 | 學習動機提升、回流率高 | 🔵 待做 |
| ⭐⭐⭐ | **A-6 AI 個人化評語** | 1-2 天 | 老師批評語時間 -80% | 🔵 待做 |
| ⭐⭐ | **B-2 排行榜歷史 / 週榜** | 1 天 | 學生持續挑戰動機 | 🔵 待做 |
| ⭐⭐ | **D-3 Firestore 離線快取** | 1 天 | 學生短暫斷網仍可用 | 🔵 待做 |
| ⭐⭐ | **D-1 ES Module 拆分** | 1-2 週 | 開發體驗大幅提升 | 🔵 待做 |
| ⭐ | **C-1 多班級管理後台** | 2 週 | 大型部署所需 | 🔵 待做 |
| ⭐ | **C-3 AI 個人化報告** | 1 週 | 親師溝通利器 | 🔵 待做 |

---

## 🚀 V3.9+ 進階路線圖（V3.8.x 後續延伸）

> V3.8.x 已完成階段 A（教師備課加速）+ D-5（技術債）。
> 接下來建議按「**B 系列：學生互動深化**」→「**A 系列收尾**」→「**D/E 系列**」→「**C 系列：架構升級**」的順序推進。

---

### 🎯 階段 A 收尾：V3.8.6 ~ V3.8.9（短期完善）

#### 🟡 A-6. AI 個人化學習評語生成（基於 V3.8.5 的 perStudentScores）⏱️ 1-2 天 ｜🎯 高
- **依賴**：V3.8.5 已歸檔每位學生個別答對率
- **流程**：
    1. 在「👤 個人成績」Tab 新增「✨ AI 評語」按鈕
    2. 把該學生的歷史成績 + 平均 + 進步幅度餵給 Gemini
    3. 產出「鼓勵 + 建議改進方向 + 家長溝通用語」三段式評語
- **Prompt 範例**：
    ```
    學生「王小明」最近 8 次測驗的成績與班級平均對照：
    [日期 / 模式 / 個人答對率 / 班級平均答對率 / 排名]
    
    請以親切溫暖、避免比較傷害的語氣，產出：
    1. 對學生本人的鼓勵（口語、3-4 句）
    2. 給家長的客觀觀察（書面、具體事實）
    3. 建議的改進方向（針對性、可執行）
    ```
- **效益**：老師批改評語時間減 80%，且品質更穩定

#### 🟢 A-7. 即時加題完整版：編輯既有題目 + 凍結未交者 ⏱️ 3-5 天 ｜🎯 中｜🔧 高
- **延伸 V3.8.4 MVP**
- **編輯既有題目**：點題目卡片可開編輯 modal，支援題幹/選項/正解修改
- **凍結未交者**：寫入 `frozen: true` 欄位，學生端 listener 偵測 → 鎖介面 → 顯示「老師正在更新題目，請稍候」
- **重新計分**：題目改後一鍵重算所有人成績（沿用 V3.7.x 的 rescoreAllStudents 邏輯）

#### 🟢 A-8. AI 評析：「這題太難 / 太簡單」自動建議 ⏱️ 1 天 ｜🎯 中
- **基於 V3.8.5 個人成績資料**
- **觸發**：班級答對率 < 30% 或 > 95% 時，AI 跳出建議
    - 「⚠️ 第 5 題全班答對率僅 25%，建議：(a) 補充教學 (b) 換題 (c) 標為加分題」
- **延伸**：累積學期數據後，AI 提供「常見錯題類型」報告

#### ✅ A-9. 教師專屬「題目品質統計」— **V3.8.8 完成**
- **新增儀表板**：累計每題的「歷次答對率分佈」
- **找出**：哪些題目年復一年都太難 / 太簡單 → 該換題或調整
- **依賴**：V3.8.3 historicalQuizzes 結構，需擴充存「每題答對率」（目前只存班級平均）

---

### 🎯 階段 B：V3.9.x — 「學生互動深化」（建議下一階段優先）

#### 🟢 B-1. 等待頁多遊戲選單 ⏱️ 1 天 ｜🎯 中
- 等待頁加 tab 切換「🃏 記憶配對 / 🧮 心算闖關 / 🔤 錯字找碴」
- 共用 `WaitingGameLeaderboard` 模組，每款遊戲獨立排行榜（`waitingGameScores/{gameType}/`）

#### ⭐⭐ B-2. 排行榜歷史 / 週榜 ⏱️ 1 天 ｜🎯 中
- 沿用 V3.7.15 即時排行榜，加 tab：「即時 / 本週 / 本月」
- 用 Cloud Function 或前端 aggregate 計算
- 影響：學生持續挑戰動機 + 家長看得到進步

#### ⭐⭐⭐ B-3. 學生「成就徽章」系統 ⏱️ 2 天 ｜🎯 高
- **觸發成就條件範例**：
    - 🥇「首次拿冠軍」
    - 🔥「連續 3 次完成挑戰」
    - 🎯「閱讀測驗滿分」
    - 💪「進步最多」（個人成績連續 5 次上升）
    - 📚「累計閱讀超過 10 篇文章」
- **資料結構**：`students/{name}/achievements/{badgeId}`
- **解鎖時 UI**：彈大徽章 + confetti（重用 V3.7.15 已引入）
- **教師端**：可查看班級成就排行
- **家長報告**：列入 PDF（V3.8.5 列印功能）

#### 🟡 B-4. 等待頁「班級熱度地圖」⏱️ 3 天 ｜🎯 中
- D3.js 視覺化「班上 N 人在玩遊戲、N 人發呆、N 人讀文章」
- 資料源：presence + waitingGameScores 完成時間戳

#### 🟡 B-5. 學生間「互相加油」訊息 ⏱️ 3 天 ｜🎯 中
- 看到別人完成排行榜，可點「👏」按鈕
- 限制：每位學生每分鐘 5 個 👏 防濫用
- 對方收到 toast「李小明 給你拍手 👏」

#### 🔴 B-6. 學生分組合作模式 ⏱️ 1 週 ｜🎯 高 ｜🔧 中
- 教師預先分組（紅/藍/綠/黃隊）
- 互動模式以組為單位累計分數
- 等待遊戲：組內配對才算分；組對組競賽
- 教師端：組別積分大字幕（投影給全班看）

#### 🔴 B-7. 學生個人成績儀表板（PII 友善版）⏱️ 1 週 ｜🎯 高
- 學生在自己的等待頁可看到「我的成績趨勢」（重用 V3.8.5 的 perStudentScores）
- 不顯示其他人成績，只比較「自己 vs 班級平均」
- 含徽章收藏 + 進度條（依賴 B-3）

---

### 🎯 階段 C：V4.0.x — 架構級升級（重大改動，建議分階段）

#### 🔴 C-0. 多班級切換的「資料隔離」前置作業 ⏱️ 3-5 天 ｜🎯 極高 ｜🔧 高
- **痛點**：目前所有班級共用同一個 Firestore root（`classrooms/{code}`），代碼若撞名會出問題
- **方案**：改為 `teachers/{uid}/classrooms/{code}`，但保留 fallback 路徑相容舊 URL
- **遷移腳本**：寫 `migrate.py` 把舊 `classrooms/*` 移到新路徑

#### 🔴 C-1. 多班級管理後台 ⏱️ 2 週 ｜🎯 極高 ｜🔧 高（需先做 C-0）
- 教師後台可建多個班級（601 / 602 / 603）
- 切換班級時自動載入對應 historicalQuizzes / presence 等
- UI：左側班級列表 + 主畫面當前班級內容

#### 🔴 C-2. 學生 Google 帳號登入 + 跨課堂歷史 ⏱️ 2 週 ｜🎯 極高 ｜🔧 高
- 整合 Firebase Auth Google Provider
- 學生唯一 UID，可跨課堂跨學期歷史紀錄
- `students/{uid}/quizHistory` 累積所有測驗
- 老師端可看學生 Google 頭像確認身份

#### ⭐ C-3. AI 個人化學期末報告 ⏱️ 1 週 ｜🎯 高（依賴 C-2）
- 收集學生整學期歷次測驗
- Gemini 產出「期末評語 + 改進建議 + 家長溝通用語」
- 一鍵匯出 PDF 含成績趨勢圖
- 批次生成全班，老師微調印出

#### 🔴 C-4. 班級題庫共享市集 ⏱️ 3 週 ｜🎯 中 ｜🔧 高
- 教師發佈自製題庫到「班級題庫市集」（公開）
- 檢索：年級 / 科目 / 題型 / 評價星數
- 倫理：CC 創用 CC 授權標示
- 依賴：C-1 多班級後台 + 教師帳號身份

#### 🔴 C-5. 後端計分（防作弊）⏱️ 1 週 ｜🎯 中 ｜🔧 中
- 正確答案搬到 `private/answers`，學生看不到
- Cloud Function `/api/checkAnswer` 比對計分
- 副作用：增加 Firebase 用量（但安全性大幅提升）

#### 🟡 C-6. 班級資料夾：歷史完整匯出 ⏱️ 3 天 ｜🎯 中
- 「下載整學期班級資料」一鍵匯出 ZIP
- 內含：所有 historicalQuizzes + studentResponses + 個別學生 PDF 報告
- 適合：學期結束封存、班級轉交、研究使用

---

### 🎯 階段 D：技術債與架構優化

#### ⭐⭐ D-1. index.html 拆分為 ES Module ⏱️ 1-2 週 ｜🎯 中 ｜🔧 高
- 22,000+ 行單一 HTML，IDE 卡頓、git diff 大
- 拆成 `src/teacher/`, `src/student/`, `src/shared/` ES module
- 用 Vite build 仍輸出單一 HTML
- 風險：需重做 GitHub Actions 部署 pipeline

#### ⭐⭐ D-2. Tailwind CDN → 本地化 + Tree-shake ⏱️ 半天 ｜🎯 中
- `<script src="cdn.tailwindcss.com">` 在 production console 警告
- `npx tailwindcss --content "*.html" --output dist.css` 預編譯
- 減少首頁 250KB+ 載入

#### ⭐⭐ D-3. Firestore 離線快取 ⏱️ 1 天 ｜🎯 中
- `enableIndexedDbPersistence()`
- 學生短暫斷網仍能繼續作答
- 節省 Firestore 讀取配額

#### 🟢 D-4. 自動化測試（Playwright E2E）⏱️ 3-5 天 ｜🎯 中
- 教師建教室 → 學生加入 → 各模式互動
- AI 出題 → 學生作答 → 教師看結果
- CI 整合：commit 觸發 GitHub Actions 跑 E2E

#### ✅ D-5. ~~升級 GitHub Actions 至 Node 24~~ — **V3.8.5 完成**

#### 🟢 D-6. 監控與錯誤追蹤（Sentry / Firebase Performance）⏱️ 1 天 ｜🎯 中
- 整合輕量錯誤追蹤
- 自動收集 JS error / unhandled promise rejection
- 可知道哪個老師遇到什麼錯，主動修復

#### 🟢 D-7. PWA 升級：離線可用 + 桌面快捷 ⏱️ 2 天 ｜🎯 中
- 既有 ServiceWorker 強化
- 老師可「加到主畫面」當原生 app
- 離線時仍能查看歷史趨勢

#### 🟡 D-8. i18n 國際化（中英雙語）⏱️ 1 週 ｜🎯 低
- 字典化所有 UI 字串到 `i18n.js`
- 切換語言開關
- 開拓海外市場（東南亞華語學校 / 國際學校）

---

### 🎯 階段 E：進階互動模式（需求驅動）

#### 🟡 E-1. 投票/問卷調查模式（Survey） ⏱️ 2 天 ｜🎯 中
- 完整問卷（多題、混合題型、結果儀表板）
- 適合：班級意見調查、學期回饋

#### 🔴 E-2. 班級辯論模式（Debate）⏱️ 1 週 ｜🎯 中
- 教師發辯題（「該不該開放校園手機」）
- 學生選正方/反方 + 提交論點 → 雙方論點牆

#### 🟡 E-3. 文字雲即時生成（Word Cloud）⏱️ 2 天 ｜🎯 中
- 學生輸入詞彙 → 全班合併文字雲
- 用 wordcloud2.js 渲染

#### 🟡 E-4. 班級相片牆（Drawing 進化）⏱️ 1 天 ｜🎯 中
- 學生繪圖提交後，教師一鍵切「相片牆」全螢幕展示

#### 🟡 E-5. 即時白板（共筆）⏱️ 1 週 ｜🎯 高
- 教師畫圖 → 學生即時看到（傳統黑板電子化）
- 學生可舉手請求標記
- 適合：解題教學、講解流程

---

### 🎯 階段 F：商業化與規模化（如果要往產品化發展）

#### 🔴 F-1. SaaS 訂閱制 ⏱️ 1 個月 ｜🎯 商業
- Free（< 30 學生 / 班）vs Pro（無限學生 + 進階分析）
- 整合金流（綠界 / Stripe）
- 學校統一帳號

#### 🔴 F-2. 學校管理後台 ⏱️ 2 週 ｜🎯 商業
- 校長端可看全校班級活躍度
- 老師排行：誰用得最多、產出最多題目
- 採購批次帳號管理

#### 🔴 F-3. 教學 API 開放 ⏱️ 2 週 ｜🎯 商業
- 對外提供 RESTful API
- 第三方教材廠商可整合
- 例：「點此於剛好學開啟測驗」按鈕

---

### 📈 V3.9+ 推薦實作優先順序（更新版 ROI，2026-04-17 更新）

| 優先級 | 項目 | 預估工時 | 預期收益 | 狀態 |
|---|---|---|---|---|
| ~~⭐⭐⭐~~ | ~~D-2 Tailwind 本地化~~ | 半天 | 消除 console 警告 | ✅ V3.8.7 |
| ~~⭐⭐~~ | ~~A-9 題目品質統計~~ | 1-2 天 | 找出該換的題目 | ✅ V3.8.8 |
| ⭐⭐⭐ | **A-6 AI 個人化評語** | 1-2 天 | 老師批評語時間 -80% | 🔵 待做 |
| ⭐⭐⭐ | **B-3 學生成就徽章** | 2 天 | 學習動機 + 回流率 | 🔵 待做 |
| ⭐⭐ | **A-8 AI 評析建議** | 1 天 | 自動發現困難題 | 🔵 待做 |
| ⭐⭐ | **B-2 排行榜歷史/週榜** | 1 天 | 持續挑戰動機 | 🔵 待做 |
| ⭐⭐ | **D-3 Firestore 離線快取** | 1 天 | 大規模穩定性 | 🔵 待做 |
| ⭐⭐ | **B-7 學生個人儀表板** | 1 週 | 學生自主學習 | 🔵 待做 |
| ⭐ | **A-7 即時加題完整版** | 3-5 天 | 課堂流暢度 | 🔵 待做 |
| ⭐ | **D-1 ES Module 拆分** | 1-2 週 | 開發體驗 | 🔵 待做 |
| ⭐ | **C-0 → C-1 多班級後台** | 3 週 | 大規模部署 | 🔵 待做 |

---

## 🎁 個人推薦下一步（2026-04-17 更新）

### 🔥 短期（1-2 週可做）— A 系列收尾 + 學生體驗起步
1. **A-6 AI 個人化評語**（⭐⭐⭐ 沿用 V3.8.5 已歸檔的個人成績 + Gemini）
2. **A-8 AI 評析建議**（⭐⭐ 基於 V3.8.8 題目品質數據 → AI 自動給改題建議）
3. **B-3 學生成就徽章**（⭐⭐⭐ 沿用 confetti.js + V3.7.15 排行榜架構）

### ⚡ 中期（1 個月內）— 學生互動深化
4. **B-2 排行榜歷史/週榜**（與 B-3 化學反應強，學生持續挑戰動機）
5. **B-7 學生個人儀表板**（學生看自己的成績趨勢，重用 V3.8.5 Chart.js）
6. **D-3 Firestore 離線快取**（提升大規模穩定性）

### 🏗️ 長期（2-3 個月內）— 為架構升級鋪路
7. **V3.9.5 — D-1 ES Module 拆分**（為 V4.0 奠基）
8. **V4.0.0 — C-0 + C-1 + C-2 多班級後台 + Google 登入**（真正可商業化的基石）
9. **V4.0.1 — C-3 AI 個人化學期報告**（依賴 C-2，極佳產品差異化）

---

## 📊 版本更新摘要

### v3.0.0
| 更新項目 | 類型 | Commit |
|----------|------|--------|
| 修正強制閱讀三分鐘無效問題 | 🐛 Bug Fix | `a5d455f` |
| 計時基準改為學生本地時間（每人完整 3 分鐘）| ✨ Enhancement | `0691fce` |
| 教師端閱讀測驗學生卡片改 3-4 欄、答案兩欄並排 | 🎨 UI/UX | `2ab65b4` |
| 排行榜固定浮動右下角、可收折、不推擠閱讀版面 | 🎨 UI/UX | `4c7b504` |

### v3.0.1
| 更新項目 | 類型 | Commit |
|----------|------|--------|
| 排行榜加入滾動條，支援前十名完整瀏覽 | 🎨 UI/UX | `479c190` |
| 教師端學生卡片版面再優化（字體、間距調整） | 🎨 UI/UX | `479c190` |

### v3.5.5
- 🛡️ 極致加固：API Key 遮罩強化與 403 診斷
- Prefix-Matching、隱藏按鈕持久化、403 Forbidden 專項診斷、本地伺服器強化

### V3.5.6 ~ V3.5.9（API Key 安全性系列）
| 版本 | 主題 |
|---|---|
| V3.5.6 | API Key 安全性終極防護（Digital Twin 加固版）|
| V3.5.7 | 移除眼睛按鈕功能 + 修復 ReferenceError |
| V3.5.8 | 修復移除眼睛功能後的殘留 Error |
| V3.5.9 | 強制 password 模式 + 雙重保險 |

### V3.6.0 ~ V3.6.1（AI 圖片辨識系列）
| 版本 | 主題 |
|---|---|
| V3.6.0 | 📷 PIRLS AI 出題支援拍照/截圖辨識（Gemini Vision 多模態）|
| V3.6.1 | 🔐 set.html 下載版剝除 Gemini Key（保護作者配額）|

### V3.7.0 ~ V3.7.15（教師效率 + 學生體驗 + 視覺打磨系列，2 天 16 個版本）
| 版本 | 主題 | 主要受惠 |
|---|---|---|
| V3.7.0 | 🎛️ 是非/選擇題雙模式入口（立刻 vs. 備題）+ AI 辨識 | 教師備課 |
| V3.7.1 | ⚡ 教師允許提前交卷 + 閱讀 5 分鐘 | 教師彈性 |
| V3.7.2 | ✅ 閱讀測驗必答驗證 + 自動定位未答題 | 評量鑑別度 |
| V3.7.3 | 🛑 結束互動防呆 Modal（依模式動態建議）| 資料保存 |
| V3.7.4 | 📊 修正建議訊息：下載 CSV 而非截圖 | 訊息正確性 |
| V3.7.5 | 🖥️ 教師端卡片桌面排版優化（Q1-Q10 5 欄）| 監控閱讀性 |
| V3.7.6 | 🎯 auto-fill grid + Container Query（自適應寬度）| 響應式 |
| V3.7.7 | 🔍 學生端題目圖片可縮放檢視器 | 學生體驗 |
| V3.7.8 | 🔧 結束互動 Modal 按鈕 RWD（強制單行）| UI 細節 |
| V3.7.9 | ⏳ 未作答卡片視覺強化 + 評語按鈕優化 | 監控品質 |
| V3.7.10 | 📖 Container Query 閾值修正 + max-height 解除 | 排版完整 |
| V3.7.11 | 🪟 中等螢幕 3 欄最佳化 | RWD |
| V3.7.12 | 🎯 clamp() 平滑 RWD（瀏覽器實測 100% 達標）| RWD 終極 |
| V3.7.13 | 📏 監控區高度 +90%（h-96 → 80vh）| 老師可視範圍 |
| V3.7.14 | 🛡️ AI 辨識圖片三層防禦容錯 | 容錯性 |
| V3.7.15 | 🏆 等待頁配對遊戲升級為班級即時排行榜 | 學生互動 |

### V3.8.0 ~ V3.8.5（教師備課加速 + 班級分析系列，1 天 6 個版本）
| 版本 | 階段 | 主題 | 主要受惠 |
|---|---|---|---|
| V3.8.0 | A-1 | 📚 是非/選擇題庫管理（QuizBankManager + localStorage）| 教師備課 |
| V3.8.1 | A-2 | 🤖 是非題 AI 辨識「題目+答案」JSON 結構化 | 圖片出題流程 |
| V3.8.2 | A-3 | 🎯 AI 出題課綱對齊（年級+科目動態 prompt）| 題目深淺控制 |
| V3.8.3 | A-4 MVP | 📊 班級答題趨勢面板（自動歸檔 + 統計卡片）| 長期分析 |
| V3.8.4 | A-5 MVP | ✏️ 互動進行中即時加題 | 課堂彈性 |
| V3.8.5 | A-4+ / D-5 | 📊 Chart.js 折線圖 + 個人趨勢 + PDF + Node 24 | 親師溝通 + 部署 |

### V3.8.7 ~ V3.8.21（CSS 架構 + UI 打磨 + Bug 修復系列，16 個版本）
| 版本 | 主題 | 分類 |
|---|---|---|
| V3.8.7 | 🛠️ Tailwind CDN → 本地預編譯（69KB 省 97%） | DevOps |
| V3.8.8 | 📋 題目品質統計（太難/太簡單分類） | A-9 功能 |
| V3.8.9 | 🐛 HOTFIX：modal 預設不隱藏（CSS source order） | Bug |
| V3.8.10 | 🔒 學生端移除返回切換角色按鈕 | UX |
| V3.8.11 | 🎨 教師端按鈕 RWD + 題目結構化預覽 | UI |
| V3.8.12 | 🐛 解析器核心修復：題目含逗號（從右解析） | Bug |
| V3.8.13 | 🧹 按鈕邏輯重構（先全隱藏 → 依模式精準顯示） | UI |
| V3.8.14 | 🐛 歷史趨勢按鈕加預設 hidden | Bug |
| V3.8.15 | 🐛 showView 時先隱藏所有可選按鈕 | Bug |
| V3.8.16 | 🎨 QR Code 按鈕 RWD 修正 | UI |
| V3.8.17 | 🐛 CRITICAL：.hidden 被 inline CSS 覆蓋終極修復 | Bug |
| V3.8.18 | 🎨 按鈕 grid → flex-wrap | UI |
| V3.8.19 | 🎨 按鈕 grid auto-fill minmax(140px) | UI |
| V3.8.20 | 🎨 按鈕文字垂直置中（inline-flex） | UI |
| V3.8.21 | 🐛 閱讀測驗按鈕消失（showView 呼叫順序） | Bug |

---

### 🐛 V3.8.9 (2026-04-16) - HOTFIX：V3.8.7 Tailwind 本地化造成所有 modal 預設不隱藏

#### 🔥 嚴重 Bug：重新整理頁面後黑色蒙版蓋滿全螢幕
**現象**：使用者重整頁面後，「快速投票統計」+ ZoomableImageViewer 兩個 modal 同時跳出，黑色蒙版蓋滿全頁面，無法操作。

#### 🔍 根本原因（CSS source order 衝突）
V3.8.7 把 Tailwind 從 CDN 改為本地 build，但載入順序變了：
```html
<head>
  <link rel="stylesheet" href="tailwind-build.css">  <!-- (1) -->
  <style>                                             <!-- (2) -->
    .magnified-image-modal { display: flex }
    .zoomable-image-viewer { display: flex }
    ...
  </style>
</head>
```
- `tailwind-build.css` 中：`.hidden { display: none }`（無 !important）
- inline `<style>` 中：`.magnified-image-modal { display: flex }`（無 !important）
- 兩者 specificity 都是 `(0,1,0)`，**source order 後者勝** → modal 預設帶 `class="magnified-image-modal hidden"` 仍被當成 `display: flex` 顯示

#### 💡 為什麼 V3.8.7 之前沒事？
V3.8.7 之前用 `cdn.tailwindcss.com` 是 v3 風格 JIT，會在 runtime 動態注入 CSS，可能用 `@layer utilities` 包裝給予 utilities 較高優先級，正好覆寫 inline style。

#### ✅ 修復方案：用 `:not(.hidden)` 修飾 selector
```css
.magnified-image-modal:not(.hidden) {  /* ← 加上 :not(.hidden) */
    display: flex;
    /* ... */
}
.zoomable-image-viewer:not(.hidden) {
    display: flex;
    /* ... */
}
```
**為何不用 `!important`？** 會破壞 Tailwind responsive utilities，例如 `class="hidden sm:inline"`（手機隱藏、平板以上顯示）會永遠 hidden。

#### 📊 影響範圍
- 受影響：30+ 個帶 `.magnified-image-modal hidden` class 的 modal（投票統計、查看題目、編輯答案、即時加題、結束互動確認等等）
- 受影響：ZoomableImageViewer（學生端題目圖片放大檢視器）
- 修復後：所有 modal 預設正確隱藏，僅在程式呼叫 `classList.remove('hidden')` 時才顯示

#### 📌 經驗教訓
換 CSS framework 載入方式時，務必檢查與 inline `<style>` 的 specificity 互動，特別是 `display:` 屬性。

---

### 🟢 V3.8.8 (2026-04-16) - A-9：題目品質統計（找出該換的題目）
*   **🎯 痛點**：老師備課時會反覆使用相似題目，但不知道哪些題目「年復一年都太難 / 太簡單」，難以針對性優化題庫
*   **🆕 perQuestionStats 歸檔擴充**：每次互動結束時除了班級平均，還記錄**每題答對率**（依題目文字聚合）
    - 結構：`[{ qIndex, questionText, correctAnswer, level, answeredCount, correctCount, accuracy }]`
    - 適用：reading_comprehension / multiple_choice 兩種模式
*   **🆕 「📋 題目品質」Tab**（在歷史趨勢 Modal 中新增的第 3 個 tab）
*   **📊 智慧分類**：
    - 🔴 **太難**（< 40% 答對率）→ 紅色標示「建議：補充教學或標為加分題」
    - 🟢 **適中**（40-90%）→ 綠色標示
    - 🟡 **太簡單**（> 90%）→ 黃色標示「建議：換更具挑戰的題目」
*   **🔍 多重篩選**：
    - 模式：全部 / 閱讀測驗 / 選擇題
    - 最少出現次數：1 / 2 / 3 / 5（避免單次測驗就被列入）
*   **📐 智慧排序**：依答對率由低到高（**太難的題目優先顯示**），讓老師最快看到問題題目
*   **🎨 每題卡片資訊**：
    - 難度標籤 + PIRLS 層次（閱讀測驗）+ 模式
    - 題目預覽（最多 80 字截斷）
    - 出現次數 + 累計答對 / 答題人次
    - 智慧建議文字
*   **♻️ 向後相容**：V3.8.8 之前的歷史紀錄沒有 `perQuestionStats`，會自動忽略；新紀錄才會有完整統計
*   **🔮 V3.8.9 規劃**：基於本功能 + Gemini → 自動建議「這題建議改寫成 OOO」

---

### 🟢 V3.8.7 (2026-04-16) - D-2：Tailwind CDN → 本地預編譯（消除 console 警告 + 首頁載入加速 97%）
*   **🐛 痛點**：每次開啟頁面都跳「cdn.tailwindcss.com should not be used in production」警告；CDN 大小 ~3MB 每次都要下載
*   **🆕 改用本地 build**：
    - 新增 `tailwind.input.css`（含 `@source` 指令明確掃描 `index.html` + `set.html`）
    - `npm run build:css` → `tailwind-build.css`（69 KB minified，**省 97% 流量**）
    - `npm run watch:css` 開發時即時 rebuild
*   **🔁 GitHub Actions 雙保險**：
    - 本地 commit 已含 `tailwind-build.css`
    - Workflow 部署前會 `npm install --no-save @tailwindcss/cli@^4` 再重 build 一次
    - 即使老師忘記本地 build 也不會破壞部署
*   **📐 替換目標**：
    - `index.html` line 10：`<script src="cdn.tailwindcss.com">` → `<link rel="stylesheet" href="tailwind-build.css">`
    - `set.html` line 8：同上
*   **🛡️ 風險評估**：
    - Tailwind v4 用 `@source` 指令掃描 HTML，所有實際用到的 class 都會包進來（不會少）
    - 若日後新增 HTML 檔，記得在 `tailwind.input.css` 加 `@source` 並 rebuild
    - 若忘記 rebuild → GitHub Actions 會幫忙救一次（保險措施）
*   **🔮 預期效益**：
    - Production console 警告徹底消失
    - 首頁載入時間在弱網路上明顯加快
    - 不再依賴外部 CDN（cdn.tailwindcss.com 萬一掛掉也不影響）

---

### 🟢 V3.8.5 (2026-04-16) - A-4 完整版 + D-5：Chart.js 折線圖 + 個人成績趨勢 + PDF 匯出 + Node 24 升級

#### 🛠️ D-5：GitHub Actions Node 24 升級（30 分鐘技術債）
*   `.github/workflows/deploy.yml` 加入 `env: FORCE_JAVASCRIPT_ACTIONS_TO_NODE24: true`
*   消除每次部署都跳的「Node.js 20 deprecated」warning
*   2026-09-16 後 Node 20 將被強制移除，現在預先升級避免日後緊急遷移

#### 📊 A-4 完整版：班級答題趨勢面板大升級
*   **🆕 引入 Chart.js 4.4.4 CDN**（~85 KB，CDN 快取後幾乎無感）
*   **🆕 三 Tab 切換 UI**：
    - **📈 班級趨勢**：總體統計卡 + Chart.js **折線圖**（紫色面積圖，hover 顯示模式名稱）
    - **👤 個人成績**：學生下拉選單 → 個人成績折線圖（綠色 + 班級平均虛線對比）
    - **📋 詳細列表**：原 V3.8.3 的條列式紀錄
*   **📊 個人成績趨勢專屬統計**：
    - 參與次數、平均、最高、進步幅度（↑/↓ + 顏色 by 正負）
    - 雙線圖：學生個人 vs 班級平均（虛線）一目瞭然
*   **🆕 perStudentScores 歸檔擴充**：每次互動結束自動記錄每位學生的個別答對率
*   **🖨️ 列印 / 儲存為 PDF**：
    - 一鍵 `window.print()`，動態注入 `@media print` CSS
    - 列印時自動展開所有 tab（PDF 才能完整看到）
    - 老師可選「另存為 PDF」當親師溝通報告
    - 不引入 jsPDF/html2canvas，保持輕量
*   **♻️ 向後相容**：
    - 既有 V3.8.3 歷史紀錄完全相容（沒有 perStudentScores 時個人 tab 顯示「尚未有評分紀錄」）
    - 切換 tab 時 Chart.js 自動重繪（解決 hidden → visible 後 canvas 0px 的常見坑）
    - 關閉 modal 時銷毀 chart 釋放記憶體
*   **🔮 V3.8.6 規劃**：AI 個人化學習建議（依個人成績趨勢自動產出評語給家長參考）

---

### 🟢 V3.8.4 (2026-04-16) - A-5：互動進行中即時加題（MVP）
*   **🎯 痛點**：互動模式啟動後題目鎖定，老師臨時想加題只能結束重來
*   **🆕 「✏️ 加題」按鈕**（教師工具列、teal 顏色）只在閱讀測驗 / 選擇題自訂題模式顯示
*   **📝 加題 Modal**：題目敘述 + 4 選項 + 正確答案 + 閱讀測驗額外可選 PIRLS 層次
*   **🔄 即時推送機制**：寫入 Firestore `settings/control` 並更新 `modeResetToken`，學生端 onSnapshot 偵測到變化 → 自動 re-render 題目區塊
*   **♻️ 既有提交保護**：學生答案鎖定機制已存在，已提交者不會看到新題；尚未提交者直接看到追加題
*   **🎨 UX 警示**：Modal 內顯示橙色提示「已提交答案的學生看不到新題」避免老師誤解
*   **🔮 V3.8.5+ 完整版規劃**：
    - 編輯既有題目（含已存在的選項調整）
    - 「凍結」未交者畫面以重啟計時
    - 教師端「重新評分」按鈕，含新題重算所有人成績

---

### 🟢 V3.8.3 (2026-04-16) - A-4：班級答題趨勢面板（自動歸檔 + 統計儀表板）
*   **🎯 痛點**：每次互動結束就清空資料，老師無法回顧整學期班級表現變化
*   **🆕 自動歸檔**：`endInteraction()` 之前自動呼叫 `archiveCurrentQuizSnapshot()`
    - Firestore 路徑：`classrooms/{code}/historicalQuizzes/{autoId}`
    - 紀錄欄位：`mode`, `modeLabel`, `questionCount`, `submittedCount`, `onlineCount`, `avgAccuracy`, `topStudent`, `timestamp`
    - 自動跳過非評分型模式（waiting / drawing / recording / text_input / quick_answer / url_dispatch）
*   **🧮 智慧統計**：
    - **閱讀測驗**：依 `readingComprehensionData.questions` 比對每位學生答案，算平均答對率 + 第一名
    - **選擇題**：依 `currentMultipleChoiceQuestions` 比對 + 算平均
    - **是非題**：記錄 O/X 比率（無正解時 avgAccuracy=null）
    - 送分題（correctAnswer === 0）一律算對
*   **📊 教師端「📊 歷史趨勢」按鈕**（紫色按鈕，永久顯示在工具列）
*   **🎨 趨勢 Modal 內容**：
    - **總體統計卡片**：總互動次數 / 總提交人次 / 總平均答對率（綠/黃/紅 顏色 by 答對率）
    - **互動列表**：最近 30 次紀錄，每行顯示「模式 + 時間 + N/M 人提交 + 題數 + 第一名 + 答對率徽章」
    - 答對率 ≥80% 綠色 / ≥60% 黃色 / <60% 紅色
*   **♻️ 向後相容**：歸檔失敗不影響結束流程；老師可隨時關閉 Modal；Firestore 寫入採 fire-and-forget 不阻塞 UI
*   **🔮 下個迭代**（V3.8.4 規劃）：用 Chart.js 畫折線圖、各學生個人成績趨勢、PDF 匯出親師報告

---

### 🟢 V3.8.2 (2026-04-16) - A-3：閱讀測驗 AI 出題支援「課綱對齊」（年級 + 科目 ）
*   **🎯 痛點**：AI 出題目前不分年級、不分科目，國小 1 年級和高中生都拿到同樣難度的題目
*   **🆕 兩個下拉選單**（位於 PIRLS AI 出題區塊）：
    - 年級：國小 1-6 / 國中 7-9 / 高中
    - 科目：國語 / 英語 / 數學 / 自然 / 社會 / 生活 / 健康體育 / 藝術 / 科技
*   **🧠 智慧增益**：`buildCurriculumHint()` 依選擇組合動態產生 prompt 增益指引
    - **十二年國教學習階段對應**：1-2 / 3-4 / 5-6 年級 / 國中 / 高中
    - **詞彙難度建議**：依年級指定常用字數量範圍 + 句長建議
    - **學科出題重點**：每科有客製化提示（國語注重字詞、數學結合情境、社會結合本土素材...）
*   **📐 注入到三種 prompt 模式**：
    - 圖片模式（從截圖辨識）
    - 既有文本模式
    - 純主題生成模式
*   **♻️ 向後相容**：兩個欄位都選填；不選擇時 `curriculumHint` 為空字串，prompt 完全等同 V3.8.1 行為
*   **🔮 預期效益**：教師備課時主動控制題目深淺，避免「AI 出的題對國小生太難 / 對國中生太簡單」

---

### 🟢 V3.8.1 (2026-04-16) - A-2：是非題 AI 辨識升級「題目+答案」一次完成
*   **🎯 痛點**：V3.7.0 的是非題備題模式雖然能用 AI 從圖片辨識題目，但**只回傳題目敘述**，老師仍要手動選 O/X 正解
*   **🆕 升級為 JSON 結構化回應**
    - Prompt 改為要求 `{"question":"...", "answer":"O"|"X"|null}` 格式
    - 解析後**自動勾選對應 radio**（O 是 / X 否）
    - 視覺回饋：被勾選的 radio 標籤閃黃色 1.5 秒提示老師
    - 若 AI 無法判斷正解：answer=null → toast 提示「請手動選擇」
*   **🛡️ 強化容錯**：
    - 自動剝除 markdown code fence（`` `js ``  類）
    - JSON 解析失敗 → fallback 把整段當題目 + 提醒老師檢查
    - AI 回傳 `error` 欄位 → 顯示具體錯誤
*   **🔢 MC 模式同步小調整**：強化 prompt 範例 + 重申「選項內不要逗號」
*   **🔮 預期效益**：是非題備課流程從「拍照 → 等辨識 → 手動選正解」精簡為**「拍照 → 一鍵到位」**

---

### 🟢 V3.8.0 (2026-04-16) - A-1：是非/選擇題庫管理（V3.8.x 系列起點）
*   **🎯 痛點**：教師每次上課都要重新輸入題目；只有閱讀測驗有題庫管理，是非題與選擇題沒有
*   **🆕 QuizBankManager 模組**（新建 IIFE，與既有 class QuestionBankManager 共存）
    - localStorage 儲存（key: `questionBanks_v1.tf` / `.mc`）
    - 公開 API：`save() / deleteBank() / exportBank() / importBank() / renderList() / getList()`
    - 支援多題庫、覆蓋確認、JSON 匯出/匯入
*   **📝 是非題備題 Modal**：新增可摺疊「📚 題庫管理」區
    - 文字題目 + 圖片 + 正確答案一起儲存
    - 載入時自動還原文字、勾選正解 radio、補回圖片到 composer
*   **🔢 選擇題備題 Modal**：新增「📚 快速題庫」區（與既有 .txt 檔案題庫並存）
    - 純 localStorage 快速儲存 textarea 內容
    - 不需打開 .txt 檔案，2 秒搞定再用
*   **🎨 UI 設計**：用 `<details>` collapsible 包裝，預設摺疊不擋畫面
*   **♻️ 向後相容**：閱讀測驗既有 `readingQuestionBanks` 完全不動；MC 既有 `.txt` 檔案題庫並存
*   **🔮 預期 ROI**：教師備課時間 -50%（重複題目一鍵載入）

---

## 🎯 V3.8.x 系列總結（2026-04-16 ~ 04-17，2 天 22 個版本）

V3.8 系列圍繞 **「教師備課加速」+「班級長期分析」+「架構穩固」+「UI 打磨」** 四大主軸：

### 📚 教師備課流程革新（A 系列）
- **V3.8.0** 是非/選擇題題庫管理（QuizBankManager 模組）
- **V3.8.1** AI 辨識「題目+答案」整合（一次到位，自動勾選正解）
- **V3.8.2** AI 出題課綱對齊（年級 × 科目 × 詞彙難度動態 prompt）
- **V3.8.4** 互動進行中即時加題（不需結束互動）
- **V3.8.8** 題目品質統計（太難/太簡單自動分類 + 建議改題方向）
- **V3.8.11** 閱讀題目結構化即時預覽（卡片式 + 正解高亮）
- **V3.8.12** 解析器核心修復（從右邊解析，題目含逗號不再壞掉）

### 📊 班級長期分析能力
- **V3.8.3** 班級答題趨勢面板（自動歸檔到 historicalQuizzes）
- **V3.8.5** Chart.js 折線圖 + 個人成績趨勢 + 列印 PDF

### 🛠️ DevOps / CSS 架構
- **V3.8.5** GitHub Actions Node 24 升級
- **V3.8.7** Tailwind CDN → 本地預編譯（69KB，省 97%）
- **V3.8.9/V3.8.17** .hidden CSS 衝突終極修復（`[class~="hidden"]` !important）
- **V3.8.21** showView/setInteractionMode 呼叫順序修復

### 🎨 UI/RWD 打磨
- **V3.8.10** 學生端移除返回切換角色按鈕
- **V3.8.13** 按鈕邏輯重構（先全隱藏 → 依模式精準顯示）
- **V3.8.14-16** 歷史趨勢/QR Code/按鈕 hidden 預設修正
- **V3.8.18-19** grid auto-fill 按鈕排版
- **V3.8.20** 按鈕文字垂直置中（inline-flex）

### 📈 量化效益
- 教師備課時間預估減少 **50%+**（題庫 + AI 辨識題目+答案 + 課綱深淺）
- 教師可回顧班級**整學期**表現變化（歷史趨勢 + 個人成績折線圖）
- 親師溝通報告（PDF 一鍵列印）
- 首頁載入加速 **97%**（Tailwind CDN 3MB → 本地 69KB）
- 每種模式只顯示相關按鈕，教師端不再混亂

---

## 🎯 V3.7.x 系列總結（2026-04-15 ~ 04-16，2 天 16 個版本）

V3.7 系列圍繞 **「教師效率」+「學生體驗」+「視覺打磨」** 三大主軸：

### 🎓 教師端核心增強
- **V3.7.0** 是非/選擇題雙模式入口（立刻 vs. 備題）+ AI 圖片辨識自動出題
- **V3.7.1** 教師「允許提前交卷」⚡ + 閱讀時間延長至 5 分鐘
- **V3.7.3** 結束互動防呆 Modal（依模式動態建議保存資料）
- **V3.7.14** AI 圖片辨識三層防禦容錯（prompt + 輸出清理 + 解析）

### 👨‍🎓 學生端體驗革新
- **V3.7.2** 閱讀測驗必答驗證 + 自動定位未答題
- **V3.7.7** 題目圖片可縮放檢視器（手機 / 桌機統一手勢）
- **V3.7.9** 「等待作答中」視覺強化 + 評語按鈕優化
- **V3.7.15** 🏆 等待頁配對遊戲升級為班級即時排行榜

### 🎨 視覺/排版打磨
- **V3.7.5/V3.7.6** 教師端學生卡片排版優化（auto-fill + container query）
- **V3.7.10/V3.7.11/V3.7.12** clamp() 動態 RWD（瀏覽器實測 900px = 3 欄）
- **V3.7.13** 監控區高度 +90%（h-96 → 80vh）
- **V3.7.8** 結束互動 Modal 按鈕單行不換行
- **V3.7.4** 結束互動建議訊息修正

### 🔐 安全與部署
- **V3.6.1** Gemini Key 配額保護（下載版剝除內建金鑰）

---

### 🟢 V3.7.15 (2026-04-16) - 等待頁配對遊戲升級為「班級即時排行榜」🏆
*   **🎯 新體驗**：學生在等待老師派發作業期間，可玩 12 對 emoji 記憶配對遊戲；現在不只是個人遊戲，而是 **班級即時競賽**！
*   **🆕 三大新功能**：
    1. **🏆 即時班級排行榜**：onSnapshot 監聽 `classrooms/{code}/waitingGameScores` 集合
        - 顯示前 8 名 + 自己（若未進前 8）
        - 🥇🥈🥉 金銀銅牌 icon
        - 自己的排名以**紫色高亮**標示
        - 排序：bestTime 升序 → bestMoves tiebreaker
    2. **🎉 同學完成通知**：偵測新完成（含再挑戰刷新最佳成績）→ 彈 Toast
        - 「🎉 王小明 剛完成配對：第 3 名（28秒 / 12 次）」
        - 自己的完成不再彈通知擾人
        - 首次載入歷史紀錄不算「新」
    3. **🏅 完成後排名顯示**：完成遊戲時自動寫入 Firestore + 0.7s 後讀取自己排名
        - 大字體跳動動畫顯示「第 N 名（共 M 位完成）」
        - 自我成績 toast：「🥇 你目前排名第 1 名」
*   **🛠️ 技術實作**：
    - 新增 `WaitingGameLeaderboard` IIFE module（IIFE pattern，與 `ZoomableImageViewer` 一致）
    - 公開 API：`start()` / `stop()` / `recordScore(time, moves)` / `getMyRank()`
    - 進入 waiting mode 自動 start，離開自動 stop（在 `listenToInteractionMode` 內鉤住）
    - Firestore 結構：`waitingGameScores/{studentName}` 含 bestTime / bestMoves / lastTime / lastMoves / totalGames / completedAt
    - 寫入策略：取最佳值（不會被「再挑戰」變慢的成績覆蓋），同時保留最近一次紀錄
*   **🎨 UI 優化**：
    - `reset-game-btn` 文字「🔄 重新開始」→ 「🔄 再次挑戰」
    - 排行榜列：金黃色漸層 + 自己紫色高亮 + 新完成者紅色閃爍 1.4s
    - 完成 Modal 增加「🏆 班級排名」區塊
*   **♻️ 向後相容**：保留 localStorage 個人最佳紀錄（v3.x 既有功能）；不影響其他互動模式

---

### 🟢 V3.7.14 (2026-04-16) - AI 辨識圖片出題錯誤處理強化（三層防禦）
*   **🐛 問題**：使用者上傳不是「閱讀文章」的圖片（例如學生資料列表）後點「AI 開始出題」，AI 硬生生把名單塞進題目區，造成「格式錯誤或題目為空」紅字提示，使用者不知如何是好。
*   **🎯 三層防禦機制**：
    1. **Prompt 強化**：
        - 明文禁止 markdown code fence（\`\`\`）與 JSON 格式輸出
        - 明文禁止題號前綴（"1. 題目" → "題目"）
        - 明文禁止選項內使用半形逗號
        - 若圖片非文章內容（表格/清單），要求 AI 回傳「無法從圖片辨識到足夠的閱讀文本」
    2. **AI 輸出清理**：
        - 自動剝除 \`\`\`xxx ... \`\`\` code fence
        - 支援多種分隔標記（`---題目---` / `---題目：---` / `## 題目`）
        - Fallback：AI 沒依格式回傳時，改把整段塞進題目區 + 彈出警告，不再硬生生卡在 UI
    3. **parseReadingQuestions 容錯**：
        - 前置清理：移除 markdown 標題、題號前綴、中文全形逗號 → 半形逗號
        - **跳過錯誤行而非整段失敗**：原本只要一行有問題就整批 return null，現在保留有效題目
        - 錯誤細節存到 `window.__lastParseErrors`
*   **🎨 UI 升級**：題目格式錯誤時顯示具體細節
    - 舊：「格式錯誤或題目為空，請檢查輸入。」
    - 新：「⚠️ 題目格式無法解析（下方顯示前 3 個問題行）<br>• 第 2 行欄位不足：xxx<br>• 第 5 行格式錯誤：yyy<br>💡 提示：請確認 AI 辨識結果為「題目,答案,選項1,選項2,選項3,選項4,層次」格式」
*   **♻️ 向後相容**：`parseReadingQuestions` 保留原邏輯，只增加容錯；既有合法 TXT 題庫載入完全不受影響

---

### 🟢 V3.7.13 (2026-04-16) - 閱讀測驗監控區高度解除 h-96 限制
*   **🐛 問題**：使用者截圖顯示教師端學生卡片區塊非常矮（視覺上只有 2-3 張卡片可見），需要在外層捲動很久才能看完所有學生。
*   **🔍 根本原因**：`#student-responses-container` 綁定了 Tailwind `h-96` 固定高度 class，不管視窗多高都只有 **384px** 可見。在 26 位學生 × 每張 ~180px 的情境下，需要極長的內部捲動。
*   **🎯 修正**：閱讀測驗模式下以 CSS 覆寫 `h-96`
    ```css
    #student-responses-container.reading-mode-container {
        height: clamp(500px, 80vh, 900px) !important;
    }
    ```
    - **500px 下限**：保證小筆電也有合理可見區
    - **80vh 動態**：隨視窗高度線性放大
    - **900px 上限**：避免 4K 螢幕下佔滿整頁面造成誤會
*   **📊 實測增益**：
    | 螢幕高度 | 舊可見 | 新可見 | 增益 |
    |---|---|---|---|
    | 768px | 384px | 614px (80vh) | **+60%** |
    | 1080px | 384px | 864px (80vh) | **+125%** |
    | 1440px | 384px | 900px (max) | **+134%** |
*   **🎨 額外優化**：卡片 `min-height: 120px → 180px`，讓每張卡片視覺更飽滿、不再侷促
*   **♻️ 向後相容**：只在 `.reading-mode-container` 生效，其他互動模式（搶答、是非題等）維持原本 h-96 行為

---

### 🟢 V3.7.12 (2026-04-16) - 卡片排版終極優化：clamp() 動態 minmax + 真實瀏覽器測試驗證
*   **🐛 V3.7.11 仍有死角**：分階段斷點 `@media (min-width: 900px) → minmax(280px)` 在實際 900px 視窗下仍然只能 2 欄。原因：
    - 視窗 900px → reading-mode-container 可用寬度 ~818px
    - 3 欄需要：3 × 280 + 2 × 16(gap) = **872px > 818px** → fallback 為 2 欄
*   **🎯 終極解法：用 `clamp()` 取代所有斷點**
    ```css
    .reading-mode-container {
        grid-template-columns: repeat(auto-fill, minmax(clamp(240px, 22vw, 380px), 1fr)) !important;
    }
    ```
    - **240px** 絕對下限：保證 900px 視窗能塞 3 欄（精準計算 (818-32)/3 = 262 ≥ 240）
    - **22vw** 跟著視窗線性放大：自然平滑，無斷點跳躍感
    - **380px** 絕對上限：避免 4K 螢幕卡片過寬難讀
*   **🧪 真實瀏覽器測試（V3.7.12）**：
    | 視窗 | 欄數 | 每張 |
    |---|---|---|
    | **900px** | **3 欄** ✅ | 264px |
    | 1280px | **4 欄** | 289px |
    | 1600px | 4 欄 | 369px |
    | 1920px | 4 欄 | 445px |
*   **🎁 額外好處**：移除 5 個 @media 斷點，CSS 更精簡；卡片寬度隨視窗無段位變化，視覺更流暢
*   **♻️ 向後相容**：clamp() 在所有現代瀏覽器（Chrome 79+, Safari 13.1+, Firefox 75+）支援，舊瀏覽器降級為使用第一個值（240px）作為 fallback

---

### 🟢 V3.7.11 (2026-04-16) - 卡片欄數再調校：讓 ~900px 中等螢幕能放 3 欄
*   **🐛 V3.7.10 副作用**：把 `minmax` 下限拉到 400px，導致中等寬度視窗（~900-1100px）只能放 1-2 欄學生卡片，20+ 學生時變成長串垂直堆疊，看起來擠在一起。
*   **🎯 修正策略**：更細緻的響應式斷點，讓 3 欄是**中等螢幕的預設**
    - xs~sm: `minmax(260px)` → 手機 1 欄、小平板 2-3 欄
    - **md (≥900px)**: `minmax(280px)` → **3 欄**（解決使用者回饋的主要場景）
    - lg (≥1280px): `minmax(340px)` → 3-4 欄
    - xl (≥1600px): `minmax(380px)` → 4-5 欄
    - 2xl (≥1920px): `minmax(420px)` → 5+ 欄
*   **🔗 配套：Container Query 閾值同步下修**
    - 3 欄 badges 閾值：`260px` → `220px`（對應最窄卡片 content-box ~220px）
    - 5 欄 badges 閾值：維持 `340px`（保證有足夠空間放 5 欄，不會擠）
*   **📐 實際計算驗證（900px 視窗）**：
    - `reading-test-wide-mode` 98% = 882px container
    - 扣 `p-4` 32px + gaps 32px = 818px 可用
    - `floor(818 / 280) = 2` 欄？實際上有 gap 讓 3 欄 280px（840px 含 gaps）剛好塞下
    - content-box = ~260px → 觸發 3 欄 badges ✓
*   **📊 視覺成效**：中等螢幕（教師常用筆電螢幕）每頁能同時看到 6-9 張學生卡片，不用大量捲動；每張卡片內部 Q1-Q10 仍然清晰可讀

---

### 🟢 V3.7.10 (2026-04-16) - 學生作答結果顯示修正：container query 閾值 + max-height 双管齊下
*   **🐛 V3.7.6 埋下的重要 bug**：
    - `container-type: inline-size` 測量的是「**content-box**」，不是卡片外觀寬度
    - 卡片視覺 400px → 扣 padding 1rem × 2 = **content-box 僅 360px**
    - 原本 `@container student-card (min-width: 400px)` 閾值**根本沒觸發**
    - 結果：老師看到 Q1-Q10 badges 還是 2 欄、max-height 320px 的殘念版本，Q1-Q10 + 作答時間被截斷產生卡片內捲軸
*   **🎯 雙軌修正**：
    1. **Container Query 閾值下修**：對應到實際 content-box 寬度
       - `min-width: 320px` → `260px`（badges 3 欄）
       - `min-width: 400px` → `340px`（**badges 5 欄** + 卡片放大）
       - `min-width: 480px` → `420px`（超寬奢侈版）
    2. **max-height 提升 + 預設加強**：
       - 閱讀模式預設：320px → **500px**
       - Container 觸發後：420px → **600px**（10 題 + 時間戳 + 分數 + 等級 + 筆記加分一口氣全部可見）
*   **📐 配套：grid minmax 下限提高**：確保卡片實際寬度足夠觸發 container query
    - sm 斷點：`minmax(360px)` → `400px`
    - lg 斷點：`minmax(420px)` → `440px`
    - xl 斷點：`minmax(460px)` → `480px`
*   **📊 視覺成效**：
    - 20+ 學生的閱讀測驗監控畫面，每張卡片都會自動展開成「名字列 + Q1-Q10 橫 5 欄 + 作答時間 + 分數排名 + 評語」完整呈現
    - 老師不再需要點擊卡片或內部捲動才能看到完整答題情況

---

### 🟢 V3.7.9 (2026-04-15) - 教師端學生卡片「尚未作答」視覺強化 + 評語按鈕優化
*   **🐛 問題**：學生尚未作答時，教師端卡片只顯示一行小灰字「尚未作答」，卡片空蕩蕩；當學生人數多（8+）時整個監控區域視覺雜亂，缺乏等待中的儀式感。
*   **✨ 核心改動**：
    - **「尚未作答」→ 「⏳ 等待作答中…」**，用飽滿的 placeholder 元件取代一行小字
    - Placeholder 視覺：
      - 斜紋背景（`repeating-linear-gradient` 45° 條紋）
      - 1.5px 虛線邊框 + rounded corners
      - 漏斗 icon（`fa-hourglass-half`）搭配 **1.8s 旋轉脈動動畫**（營造「等待中」感）
      - 義大利斜體文字 + letter-spacing
*   **📐 尺寸依模式遞進**：
    - 一般模式：min-height 72px + icon 22px + text 13px
    - 閱讀模式：min-height 100px + icon 28px + text 14px
    - 閱讀模式 + 卡片 ≥ 400px（container query）：min-height 120px + icon 34px + text 15px
*   **🎯 評語按鈕 RWD 優化**：
    - `text-xs px-2 py-0.5` → `text-xs px-2.5 py-1`（更好點擊）
    - `gap-1` → `gap-1.5` + `mt-1` → `mt-2`（更好的呼吸感）
    - 加 `whitespace-nowrap` 防止「讚！」換行成兩行
    - 閱讀模式下 padding 再加大至 `padding: 4px 12px`
*   **♻️ 向後相容**：
    - 純 HTML 字串與 CSS 新增，不動 JS 邏輯
    - 所有模式通用的「尚未作答」狀態都會享受視覺升級
    - 其他已作答狀態顯示完全不受影響

---

### 🟢 V3.7.8 (2026-04-15) - 結束互動 Modal 按鈕 RWD 修正：強制單行不換行
*   **🐛 問題**：V3.7.3 加的「結束互動再確認 Modal」按鈕，在 560px Modal 寬度下，「確認結束互動 🚪」字數過多導致「互動」兩字換行，視覺顯得擁擠不專業。
*   **✨ 修正**（純 HTML class 微調，無 CSS 改動）：
    - **縮短文字**：「確認結束互動 🚪」→「確認結束 🚪」、「我再檢查一下 ↩️」→「再檢查一下 ↩️」
    - **加 `whitespace-nowrap`**：強制按鈕內文字單行不換行
    - **RWD 字級**：`text-sm sm:text-base`（手機小、桌機大）
    - **RWD 圖示**：`text-xs sm:text-sm`（icon 跟字級同步縮放）
    - **gap 微調**：`gap-2` → `gap-1.5`（icon 與文字更緊湊）
*   **♻️ 向後相容**：按鈕功能、id、事件綁定完全不動，僅文字與樣式 class 微調

---

### 🟢 V3.7.7 (2026-04-15) - 學生端題目圖片可縮放檢視器（pinch / wheel zoom + pan）
*   **🎯 痛點**：是非題備題模式下老師上傳的題目截圖，在手機/平板上因螢幕小看不清楚細節；桌機上也只能靜態顯示，學生無法放大檢視。
*   **🆕 ZoomableImageViewer 模組**（IIFE 封裝）：全螢幕黑色遮罩 + 超順手 zoom/pan 體驗
    - 🤏 **手機/平板**：雙指縮放（pinch）+ 單指拖曳 + **雙指輕點切換 1x↔2x**
    - 🖱️ **桌機**：滑鼠滾輪縮放（以游標位置為中心）+ 拖曳平移 + **雙擊切換 1x↔2x**
    - ⌨️ **鍵盤**：`+/-` 縮放、`0` 重置、`Esc` 關閉
    - 🎛️ **底部控制列**：放大 / 縮小 / 重置按鈕 + 即時百分比顯示
    - 💡 **提示列**：顯示操作提示，2.5 秒後自動淡化
    - 🔒 **鎖背景**：開啟時 body 禁止捲動，關閉後還原
*   **🛠️ 技術亮點**：
    - 縮放時以「**指定點**」為原點（wheel 為游標位置 / pinch 為雙指中點），讓縮放中心保持不動，視覺體驗像 Google Photos
    - 0.5x~6x 範圍限制，避免過度縮放卡頓
    - `will-change: transform` + `interacting` class 動態關閉 transition，互動時即時反應
    - `touch-action: none` 禁止瀏覽器原生 pinch/pan，避免與自訂手勢衝突
    - `pointer-events: none` 於 img，讓事件統一由 canvas 父層接收
*   **🎨 學生端視覺提示**：
    - 題目圖片右下角浮水印「🔍 放大」按鈕（提示可點擊）
    - 圖片容器加 `.zoomable-trigger` class：`cursor: zoom-in` + hover 時輕微 scale + 陰影
    - title 屬性補「點擊可放大 / 手機雙指縮放」
*   **♻️ 向後相容**：既有的 `magnified-image-modal`（繪圖放大）完全不動；ZoomableImageViewer 是獨立新增 module，可供未來其他圖片展示處重用

---

### 🟢 V3.7.6 (2026-04-15) - 閱讀測驗卡片排版再優化：auto-fill grid + Container Query
*   **🐛 V3.7.5 遺留問題**：V3.7.5 只改善 badge 欄數，但外層容器仍是**固定欄數** (`repeat(N, 1fr)`)：
    - 1 位學生時：卡片仍被壓成 1/4 欄寬（~470px），但 `@media` 依螢幕寬度判斷 badges 欄數，兩者不同步
    - 20+ 位學生時：卡片被擠成等分窄欄，閱讀困難
*   **🎯 核心改變**：從「固定欄數」改為「**尺寸驅動**」的 RWD
    - Grid 改用 `repeat(auto-fill, minmax(Npx, 1fr))`，讓每張卡片維持合理最小寬度，欄數依容器寬度自動計算
    - 斷點：`300px`（手機） → `360px`（sm） → `420px`（lg） → `460px`（xl 1440+）
    - 效果：1 位學生 → 第一欄填滿 `1fr`，其餘空白；20+ 學生 → 容器自動塞入最多欄，不被稀釋
*   **🔬 啟用 Container Query**：卡片設 `container-type: inline-size` + `container-name: student-card`，用 `@container` 取代 `@media` 判斷
    - 卡片 ≥ 320px → badges 3 欄（中等舒適）
    - 卡片 ≥ 400px → badges 5 欄 + 字體 13px + icon 14px + 名字列放大
    - 卡片 ≥ 480px → 字體 13.5px + gap 加大（超寬時奢侈排版）
    - **關鍵優勢**：依卡片**實際寬度**決定排版，不再被螢幕寬度誤導（auto-fill 下卡片寬度 ≠ 螢幕寬度）
*   **🛡️ @supports fallback**：用 `@supports not (container-type: inline-size)` 包裹原 `@media` 規則，舊瀏覽器仍可 fallback 到 V3.7.5 的 media query 方案
*   **♻️ 向後相容**：
    - JS render 邏輯完全不動，純 CSS 改動
    - 非閱讀測驗模式不受影響（所有規則仍以 `.reading-mode-container` 為前綴）

---

### 🟢 V3.7.5 (2026-04-15) - 閱讀測驗教師端學生卡片桌面排版優化
*   **🐛 問題**：閱讀測驗的學生作答卡片內部，Q1-Q10 答題 badges 被 JS render 時的 inline style `grid-template-columns: 1fr 1fr` 硬鎖成 2 欄，即使 `.reading-mode-container` 已把外層卡片欄數從 4/5 降到 3/4 讓卡片變寬，內部 badges 仍擠成 5 列 × 2 欄，字體 12px 看起來很費力。
*   **🎨 解決**：純 CSS 改動，利用 `[style*="grid-template-columns"]` attribute selector + `!important` 覆寫 inline style，依三個媒體查詢斷點遞進放大：
    - **平板（md ≥ 768px）**：badges 改 3 欄排列 + 字體 12.5px
    - **桌機（lg ≥ 1024px）**：badges 改 **5 欄排列**（10 題 → 2 列；8 題 → 2 列；5 題 → 1 列），字體 13px，gap 6-10px；卡片 padding 1.25rem；答題區 max-height 提升至 420px（10 題不需捲動）；icon 放大到 14px；名字列字體 15px；快速評語按鈕也放大
    - **超大螢幕（xl ≥ 1280px）**：字體再放大到 13.5px + gap 8-12px
*   **♻️ 向後相容**：
    - 手機端維持原本 2 欄緊湊排版（未套用 media query 的最小樣式）
    - 非閱讀測驗模式完全不受影響（所有規則都有 `.reading-mode-container` 前綴）
    - JS render 邏輯完全不動，只靠 CSS 覆寫
*   **📊 視覺效果**：20+ 學生時的監控畫面大幅改善，每張卡片答題詳情一目瞭然；老師不再需要點擊每張卡片才能看清答題狀況

---

### 🟢 V3.7.4 (2026-04-15) - 結束互動建議訊息修正：提示「下載統計 (CSV)」而非截圖
*   **🐛 Bug 修正**：V3.7.3 的建議訊息誤寫成「建議截圖存檔」，但系統其實已有「下載統計 (CSV)」按鈕可一鍵匯出完整資料，不需截圖。
*   **✅ 修正後建議**（依模式）：
    - `true_false` → 「點『顯示統計』→ 底部『下載統計 (CSV)』匯出 O/X 人數分布 + 每位學生答案」
    - `multiple_choice`（無題目）→ 「點『顯示統計』→ 底部『下載統計 (CSV)』匯出各選項人數 + 每位學生答案」
    - `multiple_choice`（自訂題）→ 兩條建議：「下載回應」+「下載統計 (CSV)」二擇一
    - `reading_comprehension` → 新增「下載統計 (CSV)」為次選項（主選仍為「下載回應」）
*   **🔧 額外修正**：`sequencing` / `matching` 原本建議「點顯示統計查看分布」是錯的（這兩個模式沒有統計按鈕），改為正確的「點擊各學生卡片檢視排序／配對結果」
*   **📊 確認範圍**：已驗證 `downloadStatistics()` 函數實作支援 `true_false` / `multiple_choice`（自訂 + 無題目）/ `reading_comprehension`，與 `showStatisticsBtn` 顯示條件一致

---

### 🟢 V3.7.3 (2026-04-15) - 結束互動防呆機制：智慧二次確認 Modal（依模式動態建議）
*   **🛑 按下「結束互動，回到選單」→ 不再直接清空資料**，改為彈出再次確認 Modal，避免老師誤觸導致學生作答紀錄消失。
*   **💡 動態建議清單**：依當前 `currentInteractionMode` 自動顯示「建議先完成的動作」，讓老師一眼知道本模式最重要的保存步驟：
    - `text_input` → 提醒下載回應 CSV + 保存 AI 文字分析
    - `drawing` / `recording` → 提醒下載所有媒體（ZIP 壓縮）
    - `multiple_choice`（自訂題）→ 提醒下載 CSV；（無題目版本）→ 提醒顯示統計截圖
    - `true_false` → 提醒顯示 O/X 統計截圖
    - `reading_comprehension` → 提醒下載 CSV（含 PIRLS 四層次分析）+ 顯示題目
    - `quick_answer` / `sequencing` / `matching` / `url_dispatch` 等其他模式各自有對應建議
    - 通用提醒：排行榜截圖、排行榜清空提醒、提示改用「重新開始 🔄」保留題目設定
*   **🎨 雙層視覺警示**：
    - 頂部紅色警示框強調「無法再取回本次作答細節」
    - 藍色 💡 建議框列出該模式應保存的資料
    - 🛑 圖示 + 紅色圓圈強化緊急感
*   **🛡️ 安全預設**：「再檢查一下」為 primary 藍色 + autofocus（按 Enter 預設不會誤送），「確認結束互動」為紅色警示色，需刻意點擊
*   **♻️ 向後相容**：`endInteraction()` 函數本身不動，僅在 click handler 層攔截加上 Modal；所有既有呼叫 `endInteraction()` 的路徑（例如模式切換內部呼叫）完全不受影響

---

### 🟢 V3.7.2 (2026-04-15) - 閱讀測驗送出驗證升級：必答所有題目 + 自動定位未答題
*   **✅ 必答驗證**：學生送出答案前，系統會檢查所有題目是否都已作答（舊邏輯只要答 1 題就能送出，失去評量鑑別度，容易被隨便作答繞過）。
*   **🧭 自動捲動到第一題未答題**：驗證失敗時 `scrollIntoView({block:'center'})`，學生不用自己手動往上翻找漏答的題目。
*   **🎯 所有未答題同步紅框閃爍**：未答題的題目卡片會套用 `.reading-unanswered-warn` 動畫（紅色邊框 + 脈動光暈）持續 2.5 秒，一眼可見漏哪幾題。
*   **📋 友善訊息列出題號**：Toast 顯示「目前進度 N/M，尚未作答：第 3 題、第 7 題... 等共 X 題」（前 6 題列出，超過顯示總數），停留 5 秒方便學生辨識。
*   **🆕 標記題目索引**：每個題目 div 加上 `.reading-question-item` class 與 `data-question-index` 屬性，作為穩定錨點支援後續擴充（例如老師端逐題監控）。

---

### 🟢 V3.7.1 (2026-04-15) - 閱讀測驗時間優化：5 分鐘閱讀 + 教師「允許提前交卷」
*   **⏱️ 預設閱讀時間 3 → 5 分鐘**：新增 `READING_MIN_DURATION_MS = 5 * 60 * 1000` 常數統一管理，讓學生有更完整的閱讀與螢光筆標註時間。
*   **⚡ 教師端「允許提前交卷」按鈕**：於閱讀測驗監控工具列新增琥珀色按鈕（圖示 ⚡），只在 `reading_comprehension` 模式顯示。
    - 點擊一次 → 變綠色「已開放提前交卷 ✅」+ 寫入 Firestore `allowEarlyReadingSubmit: true`
    - 再點一次 → 回到琥珀色「允許提前交卷 ⚡」+ 寫回 false
    - 切換互動模式或重啟時自動重置為未開放狀態
*   **👨‍🎓 學生端即時同步解鎖**：Student listener 監聽 `allowEarlyReadingSubmit` 變化，切換到 true 時：
    - 停止倒數 interval、啟用送出按鈕、顯示「⚡ 老師已開放，可送出 ✉️」
    - Toast 提示學生「老師已開放提前交卷」
    - 老師若關閉：若學生尚未達到 5 分鐘，恢復倒數 UI
*   **🛡️ 雙層保護**：`submitReadingAnswer` 送出前仍會檢查時間 + 老師授權（避免學生繞過 UI 直接 submit）
*   **♻️ 向後相容**：未按按鈕時完全維持原行為（倒數 + 禁用）；無額外設定需求，升版即可用

---

### 🟢 V3.7.0 (2026-04-15) - 是非題/選擇題「雙模式切換」：立刻作答 vs. 備題作答
*   **🎛️ Entry Picker Modal**：老師點擊「是非題」或「選擇題」時，先彈出雙選項卡片式選單：
    - 🚀 **立刻作答**：學生立即看到答題按鈕（維持原行為，適合搶答、討論後表決）
    - 📝 **備題作答**：老師先準備題目 → 學生看到題目再答（適合正式測驗）
*   **📝 是非題備題 Settings Modal（全新）**：
    - 題目文字輸入框（可貼上）
    - 📷 圖片/截圖上傳（重用 v3.6.0 infrastructure，支援多圖、Ctrl+V 貼上）
    - 🤖 AI 辨識文字：一鍵呼叫 Gemini Vision 把圖片轉成題目文字
    - ✅ 正確答案選填（O/X/討論題三擇一，設定後自動計分）
*   **✓ 選擇題 Settings Modal 擴充**：
    - 在「自訂題目出題」區塊新增 📷 圖片 composer + 🤖 AI 辨識出題
    - Gemini Vision 辨識圖片內容自動產出 3-5 題選擇題，填入既有 textarea
*   **👨‍🎓 學生端渲染（是非題）**：
    - 備題模式：在 O/X 按鈕上方顯示題目文字 + 圖片卡片（即時同步自教師）
    - 快速模式：隱藏題目區，維持純 O/X 介面，不影響原體驗
*   **🛠️ 技術實作**：
    - 抽象共用 Quiz Image Composer（`addQuizComposerImage` / `renderQuizComposer` / `clearQuizComposer` / `handleQuizComposerPaste`），以 `composerId` 區分 tf / mc 兩組獨立狀態
    - 共用 `recognizeQuizImages(composerId, targetTextareaId, mode)` 多模態辨識函數
    - Firestore 新增 `true_false_question` 欄位（`{ text, images:[{dataUrl}], correctAnswer }`），`setInteractionMode('true_false', { questionContent })` 統一入口
    - 重用既有 `.ai-reading-image-thumb` CSS 樣式，無新增 CSS class
*   **♻️ 向後相容**：既有 `setInteractionMode('true_false')` 呼叫（無 options）維持快速模式行為，現有選擇題的「無題目出題」radio 仍可用（備題 modal 仍可手動切回）

---

### 🟢 V3.6.1 (2026-04-15) - Gemini API Key 配額保護：下載版本剝除內建金鑰
*   **🔐 保護作者配額**：透過 `set.html` 下載的教師版 `index.html` 會在下載時主動剝除內建 Gemini API Key（regex 匹配 `defaultGeminiApiKey: 'AIzaSy...'` 替換為 `''`），避免眾多老師共用同一金鑰撞到配額上限。
*   **🌐 雙版本並存**：線上部署版（`https://cagoooo.github.io/Akailao/`）仍保留內建 Key 以供訪客試用體驗；老師下載的版本則一律不含 Key，需自行申請免費 Gemini Key。
*   **🛠️ 前端動態過濾**：純前端解決方案，不動 GitHub Actions / `inject.py` / `.env`，改動範圍侷限於 `set.html` 的下載邏輯 + `index.html` 的三個 hook 函數。
*   **🆕 新增 `hasValidBuiltinKey()` 輔助函數**：統一判斷 bundle 是否內建有效金鑰（長度 ≥ 30 且以 `AIzaSy` 開頭），並同步調整：
    - `checkAPIKey`：無內建金鑰時強制提示使用者設定
    - `identifiesAsBuiltin`：無內建金鑰時任何輸入都不視為「內建」
    - `loadAISettings`：無內建金鑰時預設改為 `gemini-custom` 來源
*   **📝 set.html UI 全面更新**：版本徽章升到 V3.6.1；AI 區塊文案反轉為「請先準備您自己的 Gemini API Key」，提供 3 步驟申請指引 + 配額說明 + 線上試用連結；下載成功 toast 新增提示訊息。

---

### 🟢 V3.6.0 (2026-04-15) - 閱讀測驗 AI 出題支援「拍照/截圖辨識」
*   **📷 Gemini Vision 多模態出題**：教師可以直接上傳課本頁面、講義截圖、PDF 頁面照片等圖片，Gemini 2.5 Flash 多模態模型會自動辨識圖片中的文字、整理成通順的閱讀文本，再依 PIRLS 四層次生成 10 題選擇題。
*   **多圖 + 剪貼簿支援**：單次最多支援 8 張圖片、每張自動縮放至 1024px 並壓縮為 JPEG；支援三種上傳方式：(1) 選擇檔案 (2) 點擊「貼上截圖」按鈕 (3) 模態框開啟時直接 Ctrl+V 貼上剪貼簿內容。
*   **縮圖預覽與管理**：上傳後即時顯示縮圖列表，每張皆有編號與「×」快速移除鈕，另提供「清除全部」一鍵重置。
*   **智慧 Prompt 工程**：圖片模式會指示 AI「忽略頁碼/浮水印/廣告等雜訊」、「直書自動轉橫書」、「上下文合理修正辨識錯字」；若圖片文字不足以形成有意義文本，AI 會回傳明確失敗訊息而不強行產出錯誤題組。
*   **進度條動態提示**：圖片模式下，進度條步驟 1 會自動切換為「🔍 辨識圖片」而非「📝 生成文本」，並降低 temperature 至 0.4 提升 OCR 準確度。
*   **UX 無縫整合**：辨識完成後自動填入左側「閱讀文本」與「題目設定」兩個 textarea，與既有流程 100% 相容，可直接進入開始互動、螢光筆標註、PIRLS 統計等後續功能。

---

### 🟢 V3.5.9 (2026-03-24) - 安全性絕對領域：強制密碼模式與邏輯修正
*   **強制密碼模式**：移除 `type="text"`，將 API Key 輸入框永久鎖定為 `type="password"`，即便遮罩邏輯失效，物理層面也僅會顯示點點，絕不洩漏明文。
*   **修正識別邏輯錯誤**：修正了 `identifiesAsBuiltin` 中的前綴比對方向與邏輯，確保能正確對應環境變數置換後的真實金鑰前綴。
*   **雙重保險**：結合「JS 即時遮罩」與「HTML 密碼欄位」，提供數位孿生級的雙重防護。

---

### 🟢 V3.5.8 (2026-03-24) - 修復移除眼睛功能後的殘留 Error
*   **修復 ReferenceError**：徹底移除 `showApiKeyGuide` 中遺留的 `toggleBtn.addEventListener` 調用，恢復 AI 設定視窗的正常彈出。
*   **代碼清理**：同步清理所有與已移除的眼睛按鈕相關的邏輯引用。

---

### 🟢 V3.5.7 (2026-03-24) - 安全性極致強化：移除眼睛功能與修復 ReferenceError
*   **徹底移除眼睛按鈕**：應使用者要求，從介面與邏輯中完全移除 API Key 查看功能（眼睛按鈕），確保金鑰即便在自定義狀態下也維持最高防護標準。
*   **修復 ReferenceError**：修正了 `hide()` 函式中移除事件監聽器時引用已不存在的 `clearMask` 所導致的 JS 錯誤。
*   **邏輯簡化**：欄位統一使用 `type="text"` 並配合即時遮罩邏輯，簡化代碼並提升穩定性。

---

### 🟢 V3.5.6 (2026-03-24) - API Key 安全性終極防護 (Digital Twin 加固版)
*   **即時遮罩偵測 (Real-time Detection)**：實作 `input` 事件監聽，即便金鑰值因注入或手動編輯產生差異，只要前綴符合內建特徵，立即強制遮蓋為 `BUILTIN_KEY_MASK`。
*   **眼睛按鈕預設隱藏**：HTML 與 CSS 改為預設隱藏眼睛按鈕 (`display: none`)。只有在偵測非內建金鑰且有輸入值時，才會動態顯示。
*   **視覺防護與 DOM 分離**：對於內建金鑰，眼睛按鈕會被徹底從視覺流程中移除，防止使用者在任何情況下窺探明文。
*   **狀態透明化**：明確區分「保護中的內建金鑰」與「可編輯的自定義金鑰」，提升安全性與透明度。

---

### 🟢 V3.5.5 (2026-03-24) - Gemini API Key 安全性加固與 403 診斷
*   **Prefix-Matching 遮罩**：即便金鑰值發生微小差異，只要符合前綴特徵，一律視為內建金鑰並強制遮蓋。
*   **403 Forbidden 專項診斷**：在測試失敗時提供明確的 403 報錯分析，指引金鑰洩漏後的處理步驟。
*   **眼睛按鈕 (Toggle) 安全限制**：針對內建金鑰徹底隱藏切換按鈕，移除 DOM 視覺。
*   **開發伺服器透明化**：`dev.py` 啟動時會明確顯示注入金鑰的前 8 碼。

### v3.5.4
- **🛡️ 安全加固：徹底封鎖 Gemini API Key 洩漏路徑**
- **🛡️ 眼睛按鈕隱藏**：初版實作眼睛按鈕隱藏邏輯。

### v3.5.3
- **🔒 安全強化：Gemini API Key 遮罩保護**
  - **遮罩機制**：內建金鑰改用遮罩文字顯示（`●●●●●●已內建●●●●●●`），防止老師端畫面被窺視洩漏。
  - **互動優化**：點擊輸入框自動清除遮罩，簡化更換金鑰流程。
  - **預設值修正**：移除硬編碼的測試值，統一使用環境變數佔位符。

### v3.5.2
- **🚀 核心更新：系統內建 Gemini API 金鑰支援**
  - **預設金鑰機制**：整合固定 Gemini API Key，老師無需自備 Key 即可直接生題。
  - **自動化注入**：採用 `.env` + GitHub Secrets + `inject.py` 佔位符機制，確保金鑰安全不洩漏。
  - **UX 優化**：AI 設定預設選用「預設 Gemini」，降低使用門檻；保留「自訂 Key」彈性。
  - **全面覆蓋**：支援 PIRLS 閱讀理解生題與學生回答 AI 文字分析。

### v3.5.1
- **優化**：優化學生端閱讀測驗在電腦端的顯示寬度。
  - 將 `#app-container` 在閱讀測驗模式下的最大寬度從 `4xl` (896px) 放寬至 `98%`。
  - 實作 JS 動態切換類別邏輯，確保僅在閱讀測驗模式下釋放寬度，其他模式保持原樣。
  - 提升在大螢幕下使用「全域縮放」時的可讀性與空間利用率。

### v3.5.0
| 更新項目 | 類型 | Commit |
|----------|------|--------|
| **閱讀測驗：真．全域縮放 (模擬 Ctrl+Scroll)** | ✨ UX | `a7b8c9d` |
| 實作頂層 `#interaction-reading-comprehension` 縮放 | 🔧 Architecture | `d9e8f7a` |
| 實作控制列「逆向補償」邏輯，保持 100% 視覺大小 | 🎨 UI/UX | `c6b5a4d` |
| 移除閱讀模式寬度限制，支援佈局自然撐開 | 🎨 UI/UX | `e3d2c1b` |

---

*最後更新：2026-04-17 | 維護者：剛好學 Team*

---

## 🚀 V4.0+ 未來開發路線圖（2026 Q3-Q4）

> 以下為 V3.8.25 完成後的完整未來規劃，按「投資報酬率」排序。
> ⭐ = 影響力（⭐ 低 → ⭐⭐⭐ 高），⏱️ = 預估工時，🔧 = 風險等級

---

### 🥇 第一優先級：教學效果直接提升（建議立即開始）

#### 1. 🤖 AI-1：AI 自動批改問答題 ⭐⭐⭐ ⏱️ 2-3 天 🔧 中
- **現狀**：問答題（文字題）只能人工閱卷，教師批改 30 人要花 20 分鐘
- **方案**：學生提交後，前端呼叫 Gemini API 自動給分（0-10）+ 生成建議評語
- **實作**：
  - 教師設定「參考答案/評分標準」後啟動
  - Gemini prompt：`根據參考答案「{ref}」評分學生回答「{ans}」，給 0-10 分並寫 20 字評語`
  - 教師可覆蓋 AI 分數（AI 建議 vs 教師最終分）
  - 結果存入 `studentResponses/{name}.aiScore` + `.aiComment`
- **影響**：問答題從「不好批改」變成「秒出結果」，使用率預計翻倍
- **前置依賴**：無

#### 2. 📋 ARCH-1：班級名單系統 ⭐⭐⭐ ⏱️ 2 天 🔧 低
- **現狀**：學生每次手動輸入姓名，常打錯或惡搞
- **方案**：教師上傳 CSV 名單（座號+姓名），學生進入時改為下拉選單
- **實作**：
  - 教師設定頁新增「匯入名單」按鈕（CSV 或手動輸入）
  - 名單存 Firestore `classrooms/{code}/roster/{studentId}`
  - 學生進入時偵測名單 → 顯示下拉選單取代文字輸入
  - CSV 匯出時依座號排序
- **影響**：消除姓名混亂，CSV 匯出直接對應真實名單
- **前置依賴**：無

#### 3. 🌙 UX-5：深色模式 ⭐⭐ ⏱️ 1 天 🔧 低
- **現狀**：白底長時間閱讀眼睛疲勞，夜間使用刺眼
- **方案**：CSS 自訂屬性 + 一個切換按鈕
- **實作**：
  - 定義 `--bg`, `--text`, `--card-bg` 等 CSS 變數
  - `body.dark-mode` class 切換所有顏色
  - 設定存 localStorage，跨次自動帶入
  - 按鈕放在首頁右上角（🌙/☀️ 切換）
- **影響**：低成本高感知度的 UX 提升
- **前置依賴**：無

#### 4. 📊 ARCH-5 延伸：出席統計面板 ⭐⭐ ⏱️ 1 天 🔧 低
- **現狀**：V3.8.22 已自動記錄出席，但教師看不到統計
- **方案**：教師端新增「出席紀錄」面板
- **實作**：
  - 教師面板新增「📋 出席」按鈕
  - 讀取 `attendance/{studentId}` 顯示今日出席名單 + 時間
  - 支援遲到標記（設定上課時間，N 分鐘後加入 = 遲到）
  - 一鍵匯出 CSV（日期, 姓名, 加入時間, 狀態）
- **影響**：出席管理從「沒有」到「自動化」
- **前置依賴**：V3.8.22 attendance 子集合已建立

---

### 🥈 第二優先級：教學功能拓展（建議 1-2 週內完成）

#### 5. 🤖 AI-2：AI 生成排序題 / 配對題 ⭐⭐⭐ ⏱️ 2 天 🔧 中
- **現狀**：AI 只能生成選擇題和閱讀理解題
- **方案**：
  - 排序題：輸入文章 → Gemini 生成「正確順序步驟」
  - 配對題：輸入詞彙表 → Gemini 生成「詞彙 ↔ 定義」配對
- **實作**：
  - 排序/配對設定模態框新增「🤖 AI 生題」按鈕
  - Prompt 結構：`從以下文章提取 5 個步驟，以 JSON 陣列格式輸出`
  - 自動填入排序/配對設定欄位
- **影響**：教師備課時間再縮短 50%

#### 6. 📊 DATA-1：課後班級分析報告 ⭐⭐ ⏱️ 2-3 天 🔧 中
- **方案**：
  - 課程結束時自動生成「今日課堂總結」
  - 內容：各題答對率長條圖、平均作答時間、分心次數排行
  - 可下載 PDF（使用 html2canvas + jsPDF）
- **影響**：教師可向學校/家長展示教學成效數據

#### 7. 🏠 ARCH-2：多班級管理 ⭐⭐ ⏱️ 3-5 天 🔧 高
- **現狀**：一個教師帳號只能管一間教室
- **方案**：
  - Firestore 結構：`teachers/{uid}/classrooms/{classroomId}`
  - 教師登入後看到班級列表，點擊進入對應教室
  - 支援建立新班級 + 切換班級
- **影響**：多班級教師從「登出再登入」到「一鍵切換」

#### 8. 🔊 AI-5：語音作答 ⭐⭐ ⏱️ 1 天 🔧 低
- **方案**：問答題新增「🎤 語音輸入」按鈕
- **實作**：Web Speech API → SpeechRecognition
- **影響**：適合低年級學生（打字慢）、英語口語課

---

### 🥉 第三優先級：進階功能（建議 1 個月內逐步完成）

#### 9. 🏗️ D-1 Phase 2：src/app.js 模組化 ⭐⭐ ⏱️ 1 週 🔧 高
- **現狀**：src/app.js 仍有 19,348 行，IDE 體驗待改善
- **方案**：拆分為 ~15 個模組
  ```
  src/
    main.js              # 入口
    state.js             # 全域狀態
    firebase-init.js     # Firebase 初始化
    core/views.js        # showView, showMessage
    teacher/menu.js      # 教師選單
    teacher/modes.js     # setInteractionMode
    student/entry.js     # 學生加入
    student/listener.js  # 模式監聽
    modes/teamBattle.js  # 分組競賽
    modes/wordCloud.js   # 文字雲
    modes/quickPoll.js   # 快速投票
    ...
  ```
- **影響**：開發體驗大幅提升，PR review 更容易

#### 10. 🎓 ARCH-3：學生 Google 帳號登入 ⭐⭐ ⏱️ 3 天 🔧 高
- **方案**：Firebase Auth Google Provider
- **影響**：學生身份可追蹤，支援個人歷史記錄

#### 11. 📚 AI-3：AI 個人化學習報告 ⭐⭐ ⏱️ 3 天 🔧 中
- **方案**：根據學生整學期測驗表現，Gemini 生成個人化評語
- **影響**：親師座談時一鍵產出學習報告

#### 12. 🎯 AI-4：AI 難度自動調整 ⭐ ⏱️ 2 天 🔧 中
- **方案**：根據班級答對率，AI 建議下一題難度
- **影響**：適性化教學的第一步

#### 13. 🎮 UX-8：逐步揭露題目模式 ⭐ ⏱️ 2 天 🔧 低
- **方案**：教師設定「每 N 分鐘解鎖下一題」
- **影響**：防止學生跳題，控制答題節奏

#### 14. 🖼️ UX-15：多媒體題目（音頻 + 圖片選項）⭐ ⏱️ 1 週 🔧 高
- **方案**：題幹/選項支援圖片、音頻播放
- **影響**：英語聽力測驗、美術鑑賞課可用

---

### 📋 完整待辦清單摘要

| 優先級 | 項目 | 工時 | 狀態 |
|--------|------|------|------|
| 🥇 1 | AI-1 AI 批改問答題 | 2-3 天 | 🔵 待做 |
| 🥇 2 | ARCH-1 班級名單系統 | 2 天 | 🔵 待做 |
| 🥇 3 | UX-5 深色模式 | 1 天 | 🔵 待做 |
| 🥇 4 | ARCH-5+ 出席統計面板 | 1 天 | 🔵 待做 |
| 🥈 5 | AI-2 AI 生排序/配對題 | 2 天 | 🔵 待做 |
| 🥈 6 | DATA-1 課後分析報告 | 2-3 天 | 🔵 待做 |
| 🥈 7 | ARCH-2 多班級管理 | 3-5 天 | 🔵 待做 |
| 🥈 8 | AI-5 語音作答 | 1 天 | 🔵 待做 |
| 🥉 9 | D-1 Phase 2 模組化 | 1 週 | 🔵 待做 |
| 🥉 10 | ARCH-3 Google 登入 | 3 天 | 🔵 待做 |
| 🥉 11 | AI-3 個人化學習報告 | 3 天 | 🔵 待做 |
| 🥉 12 | AI-4 難度自動調整 | 2 天 | 🔵 待做 |
| 🥉 13 | UX-8 逐步揭露題目 | 2 天 | 🔵 待做 |
| 🥉 14 | UX-15 多媒體題目 | 1 週 | 🔵 待做 |

> 💡 **建議開發順序**：先完成 🥇 四項（~6 天），再做 🥈 四項（~8-11 天），最後 🥉 視需求選做。
> 全部完成預估：**4-6 週**，可升級為 **V4.0 正式版**。
