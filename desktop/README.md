# 《墨畫蒼生》桌面版（Electron）

把單檔遊戲 `dist/xieyi.html` 用 Electron 包成可以直接執行的程式，為上 Steam 做準備。殼負責開視窗、帶字型、把存檔寫成檔案（v0.9.43）。

`npm start` 與打包前，`copy-game.mjs` 會把單檔遊戲包成完整的頁面（加上 doctype 與 `<meta charset="utf-8">`）再放進 `app/index.html`。單檔遊戲是給 Artifact 的片段，本身沒宣告編碼；殼直接開本機檔案時，Chromium 只能用猜的，v0.8.3 起猜成了俄文的編碼，畫面上的中文全成亂碼，Actions 的冒煙測試也因此連三次失敗（v0.8.5 修好，冒煙測試多一項查頁面是不是照 UTF-8 讀）。

## 下載試玩（Windows）

1. 到 GitHub 專案頁的 **Actions** → 左邊選「桌面版（Electron）」→ 點最上面那次執行（綠色勾）。
2. 頁面最下面的 **Artifacts** 有 `InkWild-win32-x64`（測試庫的名字後面帶 `-TEST-SERVER-not-for-Steam`；v0.9.42 以前叫 `MoHuaCangSheng-win32-x64`），下載下來是一個 zip（約一百多 MB）。要登入 GitHub 才看得到；檔案保留三十天，過期了到同一頁按「Run workflow」重打一份。
3. 解壓縮，執行裡面的 `InkWild.exe`。程式沒有簽章，Windows 會跳「Windows 已保護您的電腦」：按「其他資訊」→「仍要執行」。

Linux 版（`InkWild-linux-x64`）同一頁下載。

- **全螢幕**：按 F11，或用起始頁最下一行、暫停面板「設定」的開關（v0.9.219）；下回打開照這回的樣子（記在 `window.json`，不同步）。從 Steam Deck 開（Steam 會設 `SteamDeck=1`）或帶 `--fullscreen` 啟動就直接全螢幕。
- **離開遊戲**：起始頁選單最後一項，或暫停面板左欄最下面（先存檔再關；v0.9.219）。
- **存檔**在 `%APPDATA%\xieyi-shanhai`（Linux：`~/.config/xieyi-shanhai`）。跟瀏覽器版的存檔是分開的兩份。v0.9.43 起另寫成檔案：`saves/` 裡一個 `xieyi.*` 鍵一個 `.sav`（內容就是那一格的原文），給 Steam Cloud 同步；開機時以這些檔為準（`preload.js` → `main.js` 讀寫、頁面那邊是 `src/disk.js`）。第一次對檔時被檔案蓋掉的本機存檔抄在 `saves-backup/`。v0.9.146 起一個 Steam 帳號一格：`saves/<64 位 SteamID>/`（`acct.js`），第一個登入的帳號用預設那一份 localStorage、別的帳號各用一個分區；Steam 沒開時放第一個登入的帳號那一格，升級前的 `saves/*.sav` 也交給它。冒煙測試用 `XIEYI_TEST_STEAMID` 假裝登入（Steam 開著時不看它）。
- **字型**：v0.9.43 起自帶霞鶩文楷、思源宋體 TC／SC（`copy-game.mjs` 從 Fontsource 的 npm 套件抄進 `app/fonts`，SIL OFL 1.1，授權全文同資料夾），沒網路也一樣，不連 Google Fonts。
- 同時只能開一個視窗，免得兩個視窗互相蓋存檔。

## 手柄

手柄支援在 v0.5.8 封存了，桌面版目前只有鍵盤與滑鼠。原本「用 Steam 測手柄」的步驟收在 [`archive/gamepad/README.md`](../archive/gamepad/README.md)，恢復手柄時照著做。

## 自己打包（開發用）

```bash
python3 scripts/build-single.py      # 在專案根目錄先產出 dist/xieyi.html
cd desktop
npm ci                               # 裝 Electron 與打包工具（只在打包時需要，遊戲本身零依賴）
npm start                            # 開發版：直接開視窗
npm run pack:win                     # 打包 Windows 版到 out/（@electron/packager 20 改用純 JS 的 resedit 寫 exe 資訊，在 mac／Linux 上打不用 Wine；2026-11-03 在沒有 Wine 的 Linux 上實測過）
npm run pack:linux                   # 打包 Linux 版（要在 mac 或 Linux 上打：Windows 的檔案系統記不住可執行位元，InkWild、chrome_crashpad_handler 會失去 +x）
node smoke.mjs                       # 冒煙測試：開起來、照 UTF-8 讀、字型自帶、開新島、存檔寫成檔、關掉重開存檔還在、雲端帶來與刪掉的檔；Linux 沒螢幕用 xvfb-run -a
XIEYI_EXE=out/InkWild-linux-x64/InkWild node smoke.mjs   # 測打包好的執行檔
```

`npm run pack:*` 都是叫 `pack.mjs`（v0.9.43）：先跑 `copy-game.mjs`（同樣的 `--steam`／`--demo` 檢查），再用 @electron/packager 的 API 打包——執行檔叫 **InkWild**，exe 的版本號讀 `src/game.js` 的 `GAME_VER`（不再用 `package.json` 的 version）。

## 要上 Steam 的那一份（v0.9.39 使用者定：能上線的只有試玩版與正式版，測試服不能給到 Steam）

只在**正式庫**打（`src/server.js` 是 `{ name: '正式服', test: [] }`）：

```bash
python3 scripts/build-single.py && python3 scripts/build-single.py --demo
cd desktop
npm run pack:steam:win               # 正式版 → out/steam/
npm run pack:steam-demo:win          # 試玩版 → out/steam-demo/（Linux 版把 :win 換成 :linux）
```

`copy-game.mjs --steam` 先查三樣，不合就停下、不打包：這個庫的 `src/server.js` 是正式服且沒有測試格（測試庫一律不給打，連試玩也不行——測試庫的程式還沒上線）；包進去的那一份是正式服（`--demo` 時是試玩服）；沒有測試格。平常的 `pack:win`／`pack:linux` 不查，給測試用；測試庫的 Actions 成品名字後面帶 `-TEST-SERVER-not-for-Steam`。

每次合進 `main`、動到遊戲或殼時，GitHub Actions（`.github/workflows/desktop.yml`）會自動打包 Windows 與 Linux 版，各跑兩次冒煙測試（開發版、打包好的執行檔）。

**從 GitHub 網頁下載**（v0.9.41 上線時起）：正式庫的 Actions（`.github/workflows/desktop.yml`）在 Windows 機器上跑 `pack:steam:win` 與 `pack:steam-demo:win`，兩個執行檔各開一次跑 `smoke.mjs`（`XIEYI_EXPECT=full`／`demo` 另查包進去的是正式服還是試玩服、沒有測試格），成品叫 `InkWild-full-win64-版號`、`InkWild-demo-win64-版號`，保留三十天。正式庫的 Linux 版照舊打包、跑測試，但不上傳（zip 不保留可執行權限，Linux 版要在 mac 上打）。測試庫跑同一份檔，照舊打 `pack:win`／`pack:linux`、名字帶 `-TEST-SERVER-not-for-Steam`。

## 上 Steam 之前還缺的

- **字型**：現在從 Google Fonts 線上載，離線時會退回系統字型。上架版要把霞鶩文楷 TC、思源宋體打包進去（都是 SIL OFL 授權，可以商用，要附授權檔）。
- **圖示**：v0.9.42 起有了（v0.9.42–v0.9.44 是標誌 E「山鷹離峰」，v0.9.45 起是五行的「水」；`icon.ico`／`icon.png` 由專案根目錄的 `scripts/make-icons.mjs` 從 `assets/brand/` 產生；換了原檔重跑一次）。Windows 的檔案資訊：公司名 SteJoy；版本號 v0.9.43 起照 `GAME_VER`。
- **簽章**：不簽也能上 Steam，但直接下載 exe 會被 SmartScreen 擋一下。
- **Steamworks**：v0.9.209 起裝了 steamworks.js 0.4.0 與 koffi 2.16.4（成就、世界榜、Steam Deck 的鍵盤與字級；`dependencies` 照版號釘死，打包只帶目標平台的原生檔）。雲端存檔走 Auto-Cloud，不靠它。還沒有 App ID：沒給 App ID 時殼回 `no-appid`、Steam 沒開時回 `no-steam`，遊戲都照玩。Electron 裡的 Steam 覆蓋層有已知的問題，拿到 App ID 後要實測（`docs/STEAM-RELEASE.md` 5.3、5.3a）。
- **離開遊戲**的鈕：現在要關視窗；Steam Deck 上用 Steam 鍵 →「結束遊戲」。
- **mac 版**：要簽章與公證才開得順，先不做。
