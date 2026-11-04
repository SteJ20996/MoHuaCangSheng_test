# 墨畫蒼生 · 上 Steam 的工作清單

> v0.9.38 起。使用者定：第一章的前面一點點做成 Steam 上的**免費試玩**，第一章是**付費的本體**，第二章打算做 **DLC**（先放一邊，先把試玩與第一章做好）。
> 標「已做」的是做好了的；「待定」要使用者決定；其餘是還沒做的工作。討論與出處見 `docs/DAILY.md`〈二十五〉。**Steamworks 上一步一步怎麼做（英文介面的名詞）在 `docs/STEAM-RELEASE.md`。**

## 一、已定與已做

- **名字**：《墨畫蒼生》，使用者查過沒有重名（v0.9.37 改名）。**英文名 InkWild**（使用者定，2026-11-03）：Steam 的基本名稱用 `InkWild`，繁中、簡中設本地化名稱「墨畫蒼生」。
- **原始碼**：兩個 GitHub 庫先轉私有（使用者已轉）。庫名現在是 `SteJ20996/MoHuaCangSheng_test`（測試）與 `SteJ20996/Qidofun_Xieyi_MoHuaCangSheng`（正式）。
- **試玩的範圍**（已做，v0.9.38）：只有本島，玩到第十三夜過完、第十四日天亮停在「待續」；造船、放船、落水撐船、上船都擋。`python3 scripts/build-single.py --demo` 出 `dist/xieyi-demo.html`。
- **回饋信箱**（使用者設好，2026-11-03；v0.9.39 接進遊戲；**v0.9.40 起改用 `stejoy.com`**，跟 exe 的公司名 SteJoy 對得上，`gambitaura.com` 那兩個地址照舊收得到、不再對外寫）：網域的 DNS 在 Cloudflare，用 **Cloudflare Email Routing** 收信、轉到開發的人的信箱（只收不發）。`hello@stejoy.com` **公開給玩家**：Steam 商店頁的支援信箱、遊戲裡「吐槽」的「寫信」鈕、網站；`admin@stejoy.com` **不公開**：Steamworks、網域、寄信服務這些帳號用。DNS 有 MX、SPF、DKIM（`cf2024-1`）、DMARC（`p=none`，報告寄 admin@）；Catch-all 關著。要用 hello@ 的名義回信，另接寄信的 SMTP（Brevo 免費方案之類），還沒做。
- **能上 Steam 的只有試玩版與正式版**（使用者定，2026-11-03）：測試服（測試庫、帶測試格的那一份）不能給到 Steam。兩份都在**正式庫**打：測試庫的改動先「上線」到正式庫，再從那裡打 Steam 的版本。`desktop/copy-game.mjs --steam` 擋住測試服（`npm run pack:steam:*`、`pack:steam-demo:*`），測試庫 Actions 的成品名字標 `-TEST-SERVER-not-for-Steam`（v0.9.39）。
- **Steam 的兩份從 GitHub 網頁下載**（v0.9.41 上線時使用者定）：正式庫每次合進 main，Actions 在 Windows 上打好正式版 `InkWild-full-win64-版號`、試玩版 `InkWild-demo-win64-版號`，各跑一次冒煙測試，Artifacts 下載、保留三十天，可按 Run workflow 重打（`docs/STEAM-RELEASE.md` 2.7 第 5 步）。
- **試玩的存檔帶到完整版**（已做）：格式不變；「匯出這一局」→ 完整版「匯入存檔」。桌面版的存檔資料夾固定 `xieyi-shanhai`，同一台電腦試玩與完整版共用。

## 二、待定

1. ~~英文名~~：定了，**InkWild**。
2. **簡單難度的試玩**：簡單第二十一夜才有魄，試玩到第十三夜碰不到。要不要改成「各難度第一個有魄的夜過完」？
3. **網頁正式服換成試玩**：換了以後，測試的朋友過了第十三夜的存檔只能匯出（不會刪）。上線前先請他們匯出。
4. **新品節（Next Fest）**：2027 年 2 月那場報名到 2027-01-10，6 月那場到 2027-04-25；報名前商店頁要公開。建議 6 月那場。

## 三、桌面版（Steam 的本體與試玩都靠它）

- [ ] **字型打包**：現在從 Google Fonts 載入；Steam 版要離線能玩，中國大陸也常載不到。霞鶩文楷 TC、Noto Serif TC 都是 OFL，可以打包，裁成只留用到的字。
- [ ] **存檔改成檔案**（v0.9.41 起多一份「繼續遊戲」`xieyi.live`，一併改、一併給 Steam Cloud 同步）：現在在 Electron 的 localStorage（LevelDB）裡；要開 Steam Cloud，先改成 `xieyi-shanhai` 資料夾裡一格一個 JSON 檔，再讓 Auto-Cloud 同步那個資料夾。舊的 localStorage 存檔第一次開時搬過去。
- [ ] **跟 claude.ai 綁著的**：匯出（`downloads`）在桌面版換成存檔對話框。吐槽已經有「寫信」鈕（v0.9.39 起，v0.9.40 是 `mailto:hello@stejoy.com`，桌面版的殼交給系統的郵件程式）；留言框只在 claude.ai 上出現，桌面版自然不顯示。以後可再加 Steam 討論區的連結。
- [x] **試玩的桌面版打包**（v0.9.39）：`copy-game.mjs --demo` 讀 `dist/xieyi-demo.html`，`npm run pack:steam-demo:win`／`:linux` 打到 `out/steam-demo/`。還沒定：試玩的執行檔要不要另取名；兩個 App ID。
- [ ] **成就**（可以後做）：接 steamworks.js；`p.feats` 已經有一套成就可以對過去。
- [ ] **語言**：Steam 用戶端是簡體時，預設簡體（現在預設繁體、可切）。
- [x] **exe 的公司名**（使用者定，2026-11-03）：**SteJoy**（備選 SteJoyLab，SteJoy 查不到衝突就用 SteJoy）。`desktop/package.json` 的 `author` 給 exe 的 CompanyName、每個打包指令帶 `--app-copyright="Copyright © 2026 SteJoy"` 給 LegalCopyright；打出來讀過 exe 的資訊對了。查名字的結果在 `docs/DAILY.md`〈二十六〉。
- [x] **exe 的圖示**（v0.9.42，標誌 E「山鷹離峰」）：`desktop/icon.ico` 七個尺寸、紙色圓角方塊墊底，打包時寫進執行檔；`scripts/make-icons.mjs` 從 `assets/brand/` 的原檔產生。Steam 後台要的用戶端圖示、Library Logo、膠囊圖還沒做（要橫排版，「寫意」小印見 `docs/DAILY.md`〈二十八〉）。
- [ ] **exe 的版本號**：exe 的 FileVersion／ProductVersion 還是 `desktop/package.json` 的 `0.26.0`（很早以前的舊號），上 Steam 前改成遊戲的版號。
- [x] **Windows 版實機測過**（使用者，2026-11-03）：介面與遊戲流程沒問題。
- [x] **從 GitHub 下載的兩份實機測過**（使用者，2026-11-04）：`InkWild-full-win64-v0.9.41`、`InkWild-demo-win64-v0.9.41` 在 Windows 筆電上解壓雙擊，兩份都能正常玩。
- [ ] **執行檔名**：`MoHuaCangSheng` 要不要改成 `InkWild`（`desktop/package.json`、`.github/workflows/desktop.yml`）；存檔資料夾 `xieyi-shanhai` 不動。

## 四、Steam 後台

- [ ] Steam Direct 一款 100 美元（賣到 1,000 美元調整後收入退回）；試玩從本體底下建立，不另收。
- [ ] **AI 內容申報**：標誌（v0.9.42）的出處也照實填。寫程式的工具不用申報；玩家看得到的文案（碑文、結語、說明）多是 AI 擬的稿，應該要勾「預先生成的內容」並確認有權使用。Valve 的條文要在後台再讀一次。
- [ ] 商店頁：膠囊圖、截圖、預告片、簡介（繁中、簡中、英文）。
- [ ] 試玩要掛在本體底下當 demo，不要另開一個免費的「序章」或「第一章」（新品節排除那種）。

## 五、第一章本體還要補的

- 照 `docs/DAILY.md`〈十一〉以後的「還沒做」清單；DLC（第二章、地維）先放著。「閒遊」的規則寫明第二章上線時要再問使用者一次。
