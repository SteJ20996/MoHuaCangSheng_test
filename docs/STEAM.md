# 墨畫蒼生 · 上 Steam 的工作清單

> v0.9.38 起。使用者定：第一章的前面一點點做成 Steam 上的**免費試玩**，第一章是**付費的本體**，第二章打算做 **DLC**（先放一邊，先把試玩與第一章做好）。
> 標「已做」的是做好了的；「待定」要使用者決定；其餘是還沒做的工作。討論與出處見 `docs/DAILY.md`〈二十五〉。**Steamworks 上一步一步怎麼做（英文介面的名詞）在 `docs/STEAM-RELEASE.md`。**

## 一、已定與已做

- **名字**：《墨畫蒼生》，使用者查過沒有重名（v0.9.37 改名）。**英文名 InkWild**（使用者定，2026-11-03）：Steam 的基本名稱用 `InkWild`，繁中、簡中設本地化名稱「墨畫蒼生」。
- **原始碼**：兩個 GitHub 庫先轉私有（使用者已轉）。庫名現在是 `SteJ20996/MoHuaCangSheng_test`（測試）與 `SteJ20996/Qidofun_Xieyi_MoHuaCangSheng`（正式）。
- **試玩的範圍**（已做，v0.9.38；v0.9.73 使用者定甲）：只有本島，玩到魄來的頭一夜過完、次日天亮停在「待續」——照難度，逍遙第十八、初履第十五、人間第十二、宗師第九夜（v0.9.100 起一日一律 480 息：約 2 小時 24 分、2 小時、1 小時 36 分、1 小時 12 分；v0.9.73–v0.9.99 約 2 小時、1 小時 45 分、1 小時 12 分、45 分；睡覺跳過的夜不算在內）；造船、放船、落水撐船、上船都擋。`python3 scripts/build-single.py --demo` 出 `dist/xieyi-demo.html`。
- **回饋信箱**（使用者設好，2026-11-03；v0.9.39 接進遊戲；**v0.9.40 起改用 `stejoy.com`**，跟 exe 的公司名 SteJoy 對得上，`gambitaura.com` 那兩個地址照舊收得到、不再對外寫）：網域的 DNS 在 Cloudflare，用 **Cloudflare Email Routing** 收信、轉到開發的人的信箱（只收不發）。`hello@stejoy.com` **公開給玩家**：Steam 商店頁的支援信箱、遊戲裡「吐槽」的「寫信」鈕、網站；`admin@stejoy.com` **不公開**：Steamworks、網域、寄信服務這些帳號用。DNS 有 MX、SPF、DKIM（`cf2024-1`）、DMARC（`p=none`，報告寄 admin@）；Catch-all 關著。要用 hello@ 的名義回信，另接寄信的 SMTP（Brevo 免費方案之類），還沒做。
- **能上 Steam 的只有試玩版與正式版**（使用者定，2026-11-03）：測試服（測試庫、帶測試格的那一份）不能給到 Steam。兩份都在**正式庫**打：測試庫的改動先「上線」到正式庫，再從那裡打 Steam 的版本。`desktop/copy-game.mjs --steam` 擋住測試服（`npm run pack:steam:*`、`pack:steam-demo:*`），測試庫 Actions 的成品名字標 `-TEST-SERVER-not-for-Steam`（v0.9.39）。
- **Steam 的兩份從 GitHub 網頁下載**（v0.9.41 上線時使用者定）：正式庫每次合進 main，Actions 在 Windows 上打好正式版 `InkWild-full-win64-版號`、試玩版 `InkWild-demo-win64-版號`，各跑一次冒煙測試，Artifacts 下載、保留三十天，可按 Run workflow 重打（`docs/STEAM-RELEASE.md` 2.7 第 5 步）。
- **試玩的存檔帶到完整版**（已做）：格式不變；「匯出這一局」→ 完整版「匯入存檔」。桌面版的存檔資料夾固定 `xieyi-shanhai`，同一台電腦試玩與完整版共用。

## 二、待定

1. ~~英文名~~：定了，**InkWild**。
2. ~~**簡單難度的試玩**~~：已定（v0.9.73 使用者選甲）——試玩照難度玩到魄來的頭一夜過完，魄的頭一夜同時改成 18／15／12／9。
3. **網頁正式服換成試玩**：換了以後，測試的朋友過了試玩範圍（照難度，第九到第十八夜）的存檔只能匯出（不會刪）。上線前先請他們匯出。
4. **新品節（Next Fest）**：2027 年 2 月那場報名到 2027-01-10，6 月那場到 2027-04-25；報名前商店頁要公開。建議 6 月那場。

## 三、桌面版（Steam 的本體與試玩都靠它）

- [x] **字型打包**（v0.9.43）：桌面版自帶霞鶩文楷 TC、思源宋體 TC／SC（Fontsource 的 woff2 分片，原檔未改，OFL 授權全文一起包），離線也顯示得出來、不連 Google Fonts；網頁版照舊。沒有裁字（16.4 MB），見 `docs/DAILY.md`〈二十九〉。
- [x] **存檔改成檔案**（v0.9.43：`userData/saves/鍵.sav`，一個 `xieyi.*` 鍵一個檔，含「繼續遊戲」`xieyi.live`；`src/disk.js` 開機時檔案為準。Steam Cloud 的後台設定等 App 建好再做，見 `docs/STEAM-RELEASE.md` 5.2。以下是原本的記事）：現在在 Electron 的 localStorage（LevelDB）裡；要開 Steam Cloud，先改成 `xieyi-shanhai` 資料夾裡一格一個 JSON 檔，再讓 Auto-Cloud 同步那個資料夾。舊的 localStorage 存檔第一次開時搬過去。
- [ ] **跟 claude.ai 綁著的**：匯出（`downloads`）在桌面版換成存檔對話框。吐槽已經有「寫信」鈕（v0.9.39 起，v0.9.40 是 `mailto:hello@stejoy.com`，桌面版的殼交給系統的郵件程式）；留言框只在 claude.ai 上出現，桌面版自然不顯示。以後可再加 Steam 討論區的連結。
- [x] **試玩的桌面版打包**（v0.9.39）：`copy-game.mjs --demo` 讀 `dist/xieyi-demo.html`，`npm run pack:steam-demo:win`／`:linux` 打到 `out/steam-demo/`。還沒定：試玩的執行檔要不要另取名；兩個 App ID。
- [x] **成就**（v0.9.54）：遊戲裡五十二條做好了（`src/ach.js`、`docs/ACHIEVEMENTS.md`、圖示 `assets/achievements/`），桌面版的橋也接好（`desktop/main.js`、`preload.js`）。還沒做的只剩 Steam 那頭：拿到 App ID 後在 Steamworks 後台照表建、`npm i steamworks.js`（`docs/STEAM-RELEASE.md` 5.3）。
- [ ] **語言**：Steam 用戶端是簡體時，預設簡體（現在預設繁體、可切）。
- [x] **exe 的公司名**（使用者定，2026-11-03）：**SteJoy**（備選 SteJoyLab，SteJoy 查不到衝突就用 SteJoy）。`desktop/package.json` 的 `author` 給 exe 的 CompanyName、每個打包指令帶 `--app-copyright="Copyright © 2026 SteJoy"` 給 LegalCopyright；打出來讀過 exe 的資訊對了。查名字的結果在 `docs/DAILY.md`〈二十六〉。
- [x] **exe 的圖示**（v0.9.42 標誌 E「山鷹離峰」；v0.9.45 起是五行的「水」，見 `docs/DAILY.md`〈三十一〉）：`desktop/icon.ico` 七個尺寸、紙色圓角方塊墊底，打包時寫進執行檔；`scripts/make-icons.mjs` 從 `assets/brand/` 的原檔產生。Steam 後台要的用戶端圖示、Library Logo、膠囊圖還沒做（要橫排版，「寫意」小印見 `docs/DAILY.md`〈二十八〉）。
- [x] **exe 的版本號**（v0.9.43）：`desktop/pack.mjs` 讀 `src/game.js` 的 `GAME_VER`，FileVersion／ProductVersion 跟著遊戲的版號（v0.9.43 → 0.9.43），桌面冒煙測試會查。
- [x] **Windows 版實機測過**（使用者，2026-11-03）：介面與遊戲流程沒問題。
- [x] **從 GitHub 下載的兩份實機測過**（使用者，2026-11-04）：`InkWild-full-win64-v0.9.41`、`InkWild-demo-win64-v0.9.41` 在 Windows 筆電上解壓雙擊，兩份都能正常玩。
- [x] **執行檔名**（使用者定，v0.9.43）：改成 **InkWild**（`InkWild.exe`、`InkWild-win32-x64`）；存檔資料夾 `xieyi-shanhai` 不動，舊存檔讀得到。Steam 後台的 Launch Options 填 `InkWild.exe`。
- [x] **16 點的小圖示**（v0.9.43）：48 以下貼著鷹與山裁、描粗，24 以下不畫細邊。
- [x] **起始頁 720p**（v0.9.43）：1100／900／760 以下分段收緊，720p、768、Steam Deck 的 800 都不用捲動。

## 四、Steam 後台

- [ ] Steam Direct 一款 100 美元（賣到 1,000 美元調整後收入退回）；試玩從本體底下建立，不另收。
- [ ] **AI 內容申報**：標誌（v0.9.42）的出處也照實填。寫程式的工具不用申報；玩家看得到的文案（碑文、結語、說明）多是 AI 擬的稿，應該要勾「預先生成的內容」並確認有權使用。Valve 的條文要在後台再讀一次。
- [ ] 商店頁：膠囊圖、截圖、預告片、簡介（繁中、簡中、英文）。
- [ ] 試玩要掛在本體底下當 demo，不要另開一個免費的「序章」或「第一章」（新品節排除那種）。

## 五、第一章本體還要補的

- 照 `docs/DAILY.md`〈十一〉以後的「還沒做」清單；DLC（第二章、地維）先放著。「閒遊」的規則寫明第二章上線時要再問使用者一次。
