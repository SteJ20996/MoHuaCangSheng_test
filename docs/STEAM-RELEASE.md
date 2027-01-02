# InkWild（墨畫蒼生）· 上架 Steam 的流程

> 寫於 2026-11-03（v0.9.38 之後）。使用者的 Steam 是英文介面，所以畫面上的按鈕、欄位、頁面名稱一律寫英文原文。
> 規劃：**免費 Demo**（第一章的前面一點點：只有本島、玩到魄來的頭一夜過完——v0.9.73 起照難度，逍遙十八、初履十五、人間十二、宗師九夜）→ **付費本體**（第一章）→ 第二章做 DLC（先放著）。
> 遊戲這邊還要做的工程在 `docs/STEAM.md`；這份只講 Steamworks 上的流程與時程。
>
> **出處說明**：Steamworks 官方文件（partner.steamgames.com）在寫這份的雲端環境裡連不上，以下是用搜尋引擎只搜那個網域、讀它給的摘要整理的，每一段都附了原頁網址。數字（天數、尺寸、比例）照摘要抄，**送出前請在 Steamworks 後台對一次原頁**；摘要彼此矛盾的地方另外標出來了。

---

## 0. 名詞對照

| 英文（Steamworks 上看到的） | 意思 |
|---|---|
| **Steamworks** | 開發者後台，網址 partner.steamgames.com |
| **Steam Direct Fee** | 每上架一款產品付一次的 100 美元 |
| **App ID** | 每款產品的編號；本體、Demo、DLC 各一個 |
| **App Landing Page** | 一款 App 的總頁面，所有設定從這裡進 |
| **Store Page** / **Edit Store Page** | 商店頁與它的編輯頁 |
| **Basic Info** | 商店頁的基本資料（名稱、類型、開發商、發售日等） |
| **Short Description** / **About This Game** | 頁首的短介紹／下面的長介紹 |
| **Content Survey** | 內容問卷（暴力、成人內容、**AI 生成內容**等） |
| **Coming Soon** | 「即將推出」頁，公開後玩家可以加 **Wishlist**（願望清單） |
| **Store Page Review** / **Build Review** | Valve 審商店頁／審遊戲本身 |
| **Release** button | 審過以後要自己按的發售鈕（不會自動發售） |
| **Build** / **Depot** / **SteamPipe** / **steamcmd** | 上傳的遊戲檔案／檔案分組／上傳系統／上傳用的命令列工具 |
| **Branch**（**default** branch） | 版本分支；玩家預設拿到的是 default |
| **Set Build Live** | 把某個 Build 設成某分支的現行版 |
| **Steam Cloud** / **Auto-Cloud** / **Root Path** | 雲端存檔／不寫程式的自動雲端／要同步的資料夾 |
| **Demo** / **Associated Demos** / **Download Demo** button | 試玩 App／本體設定裡連結試玩的欄位／商店頁上的試玩鈕 |
| **Steam Next Fest** | 新品節（Demo 的大型活動） |
| **Launch Discount** | 發售首週的折扣 |
| **Capsule**（Header / Small / Main / Vertical） | 商店用的各種封面圖 |
| **Library Capsule / Library Hero / Library Logo** | 遊戲庫用的封面、橫幅、標誌 |
| **Steam Deck Compatibility Review** | Steam Deck 相容性審查（Verified / Playable / Unsupported） |

---

## 1. 時程總表（以 2027 年 6 月新品節為目標）

| 時間 | 做什麼 | 根據 |
|---|---|---|
| 2026-11 起 | 註冊 Steamworks、付 Steam Direct Fee、填稅務銀行身分 | 文書審核要 15–30 天；付費到能發售之間有 **30 天**等待期 |
| 2026-12 ～ 2027-01 | 桌面版的工程（`docs/STEAM.md` 第三節）、做商店圖與預告片 | — |
| 2027-01 ～ 02 | 送 **Store Page Review**，過了就公開 **Coming Soon**，開始累積願望清單 | 審 3–5 個工作天，建議提前 7 個工作天送 |
| 2027-03 ～ 04 | 建 **Demo** App、上傳 Demo 的 Build | — |
| **2027-04-25** 前 | 報名 **Steam Next Fest: June 2027** | 官方截止日 |
| **2027-05-10** 前 | Demo 的 Build 與商店頁送審（想在媒體預覽期就上線的話） | 官方日期（有的語言版寫 5/17，以英文版為準） |
| 2027-06-14 ～ 06-21 | 新品節進行中（太平洋時間 10:00 開始、結束） | 官方日期 |
| **2027-06-21 之後** | 第一章本體發售：Build Review 至少提前 7 個工作天送，審過自己按 **Release** | 新品節規定本體要在 6/21 之後發售 |

> 想更早一點：2027 年 2 月那場新品節報名到 **2027-01-10**，那就得在年底前把商店頁公開，時間很緊。上一份建議是 6 月那場，這裡照 6 月排。

---

## 2. 帳號與文書（Onboarding）

> 這一段照使用者 2026-11-03 截圖的 **Steam Direct — Joining The Steamworks Distribution Program** 頁面原文核過。頁面上方寫：驗證新開發者的流程**最長可能要 30 天**。

### 2.1 精靈的七步（頁面上方的分頁）
**Introduction** → **Enter Name & Address** → **Sign NDA** → **Sign SDA** → **Pay Fee** → **Enter Payment & Tax Info** → **Welcome to Steamworks**

| 步驟 | 要做什麼 | 注意 |
|---|---|---|
| **Enter Name & Address** | 法定名稱與聯絡資料；選用**個人（individual）**或**公司（company）**名義 | 名稱要跟**銀行戶名**、**身分證件**上的寫法**一字不差**（中文名的英文拼法照護照與銀行） |
| **Sign NDA** | 簽 Valve 的保密協議（Washington 州法） | 簽了以後，Valve 標為機密的資料、**Valve 任何合約與合約範本的條款**（含 SDA）都不能給第三方，見 2.5 |
| **Sign SDA** | 簽 **Steam Distribution Agreement**（發行合約） | 上架的內容有權使用、不違法、跟宣傳相符，都是在這份合約裡保證的；**條款受 NDA 保密，不抄進這個庫、不截圖外傳** |
| **Pay Fee** | **Steam Direct Fee** 100 美元 | 可用你地區支援的付款方式，**不能用 Steam Wallet**；**30 天等待期從這一天起算** |
| **Enter Payment & Tax Info** | 銀行、稅務問卷、身分驗證 | 見 2.2；這一段要 **15–30 天**審完 |
| **Welcome to Steamworks** | 拿到後台權限 | 可以開始做商店頁、上傳 Build、設功能與價格 |

### 2.2 先準備好的資料（頁面「Information you should have handy」）
- **Legal name and identification**：個人用個人的、公司用公司的；名字要跟銀行收款人、證件完全一致。
- **Payment information**：**routing number、bank account number、bank address**；**戶名要跟上面的法定名稱一樣**。用公司名義卻還沒有公司帳戶的，要先開戶才能往下。
- **Tax information**：一份簡短的稅務問卷，決定稅務身分與**扣繳比例**：
  1. 美國公民與美國公司：資料同 **Form W-9**；
  2. 其他國家的個人與公司：資料同 IRS 的 **W-8 系列表格**（個人多半是 W-8BEN；頁面請你自己找法律意見確認哪一張）；
  3. 所在國跟美國有**租稅協定（US tax treaty status）**的，要準備**本國的稅籍編號（foreign TIN）**。
- **Identity Verification Information**：稅務問卷填完以後才會要證件；**上傳前把整段說明讀完**，證件不對只會拖長審核。
- **Steam Direct Fee**：一款 100 美元，不退；Steam 商店與遊戲內購買的**調整後收入到 1,000 美元**後隨撥款退回；付款被退刷、退款或認定詐欺的，退費可能被扣住。

### 2.3 頁面寫的整體時程（「What To Expect」）
1. 簽電子文件。
2. 付 App 的 deposit fee。
3. 銀行、稅務、身分驗證——**15–30 天**。
4. 拿到 Steamworks：做商店頁、上傳 Build、設 Steamworks 功能、填價格。
5. 商店頁或 Build 上線前各有一次簡短的審核——**1–5 天**（別頁寫 3–5 個工作天，見 4.4、8.3）。
6. **前幾款作品**發售前的額外規定：
   - 付 App 費用之後要等 **30 天**才能發售（讓 Valve 核對你是誰）；
   - **Coming Soon** 頁要公開**至少兩週**（累積願望清單、試著跟玩家溝通）。
7. 之後發售與更新由你自己控制。

### 2.4 稅務表：W-9（2026-11-04 使用者定；11-03 原本照 W-8BEN 寫，填問卷時照實際身分改成 W-9）
> 以下是 IRS 表格的一般結構，不是稅務建議。Steam 的 **Tax Interview** 是問答式的（**Start → Profile → Consents → Status → Review → Sign & Submit**），會把這些欄位一題一題問。

- **W-9 還是 W-8BEN**：問卷問「For tax purposes, are you a U.S. citizen, U.S. resident, U.S. partnership, or U.S. corporation?」。美國公民、綠卡持有人、照實質居留測試（substantial presence test）算是居民外國人的，都是 U.S. person，答 Yes、填 **W-9**；其他個人答 No、填 **W-8BEN**（公司等實體是 W-8BEN-E）。最後是電子簽名、在偽證罰則下聲明，**照實際身分答，不是挑偏好**；也要跟自己報美國個人所得稅用的身分一致（1040 是居民、1040-NR 是非居民）。
- **Federal Tax Classification**：選 **Sole Proprietor**，跟 Enter Name & Address 選的 sole proprietorship 一致（W-9 紙本上個人與獨資是同一格）。沒有成立 LLC 就不選 Single Member LLC。名字照法定名稱；事業名稱（DBA）只有登記過才填，exe 上的 SteJoy 只是著作權標示、沒登記就不填。
- **稅號**：SSN；獨資另外申請了 EIN 的也可以填 EIN。號碼只填在問卷裡，不寫進這個庫、不傳給 AI。
- **地址**：W-9 的地址是 Valve 寄年度報表（1099 之類）的地方，填**現在住、收得到信的地址**，美國的就填美國的；「永久居住地址要填稅務居住國」是 W-8BEN 才有的規定。問卷前面（Profile）、入職的 Enter Name & Address、銀行資料最好用同一個地址，對不上會拖長驗證。
- **I am subject to Backup Withholding（BWHT）**：**不要勾**。只有收過 IRS 的通知、說你目前因為少報利息或股利要被備用扣繳，才勾（紙本 W-9 是劃掉 Part II 第 2 條）；勾了 Valve 會從撥款預扣。
- **Exemption codes**（exempt payee、FATCA）：個人空著。
- **W-8BEN**（非美國人才用）：Part I 身分（永久地址要填主張稅務居住那國的地址，美國住址填通訊地址）、Part II 租稅協定（要照協定第 4 條仍算那國居民才主張，不確定就不主張）、Part III 簽名。
- 填錯或資料對不上會拖長驗證；這一題中途可能不能存，往回改用 **Previous**，少按 Exit。

### 2.5 NDA 之後，什麼不能外傳
- NDA 定義的機密：Valve 指定為機密、或照情況應當保密的資料，**包括 Valve 未發表的產品，以及 Valve 任何合約、合約範本的條款**；不能給第三方，只能為了跟 Valve 的生意用；不能逆向 Valve 給的軟體。
- 後台頁面底下寫 **Valve Confidential** 的，都照機密對待。**不要截圖給 AI、不要寫進 GitHub、不要貼到公開的地方**；有問題用自己的話描述。
- partner.steamgames.com/doc 的**公開文件**不在此限（不登入也看得到）。
- 這份文件只寫公開文件與流程，**不收錄 SDA 的條款**。

### 2.6 頁面列的「不能上 Steam 的內容」，對本作逐條看過
仇恨言論、真人的裸露與色情、沒標示的成人內容、誹謗、**沒有權利使用的內容**、違法內容、刻意噁心冒犯的內容、剝削兒童、惡意程式、騙取帳號或金融資料、與上架產品無關的影片、非互動的 360 VR 影片、**區塊鏈／NFT**、**靠廣告賺錢的應用**——本作都沒有。要留意的只有「有權使用」：字型（霞鶩文楷、Noto Serif TC 是 OFL）、星表（d3-celestial，BSD-3-Clause，授權全文在 `src/stars.js`）、AI 協作寫的文案（Content Survey 要申報，見 4.3）。

來源：使用者截圖的 Steamworks 頁面（Steam Direct 精靈的 Introduction）；另見 [Onboarding](https://partner.steamgames.com/doc/gettingstarted/onboarding)、[FAQ](https://partner.steamgames.com/doc/gettingstarted/faq)、[Steam Direct Fee](https://partner.steamgames.com/doc/gettingstarted/appfee)

---

## 2.7 付了錢之後：從建 App 到把兩份遊戲傳上去（2026-11-03 使用者問）

照順序做；每一步的細節在後面幾節。

1. **Enter Payment & Tax Info**：銀行帳戶、W-9（非美國人是 W-8BEN）、身分驗證（2.2、2.4）。文書審核 15–30 天。**入職流程沒走完以前建不了 App**：2026-11-04 使用者的主控台只有 SDK 下載與「Continue the Onboarding Process」，寫著要先辦完 Steam Direct 的文書才拿得到 appID（「所有應用程式」會送回首頁）；送出文書後是審核期間就能建、還是要等審完，還沒核到，走完再補。**2026-11-04 稅務問卷（W-9）與身分資料已送出**：由第三方服務 TaxIdentity（Lilaham 公司）審，頁面寫最長 **30 個工作天**；審核中資料不能改，找 Valve 客服也不能加快；要補件時 Steamworks 會發訊息、主控台會出現後續步驟。**當天就要了 KYC 補件**（主控台黃條「Your tax information requires attention」）：證件的彩色照片（護照的個人資料頁；駕照或身分證要正反面），原件拍、四角完整、不裁切、沒有反光；另加一張**拿著同一份證件的自拍**（整張臉、不戴帽子眼鏡、證件看得清楚、JPEG）。用頁面給的 Dropbox 上傳連結（三十天內有效）或郵寄。每個檔各自最多 15 天處理，整體最多 30 個工作天；**黃條要等審核方核准才消失**，處理完以前重傳或重填稅務問卷會排到隊尾，別重傳。
2. **建本體的 App**：付的費用會變成一張可以建 App 的額度。Steamworks 首頁建一個新 App，名字 `InkWild`，拿到 **App ID**（第 3 節）。
3. **建試玩**：本體的 App Landing Page → **All associated packages, DLC, demos and tools** → **Add Demo**，拿到試玩的 App ID（第 6 節）。
4. **設 Depot 與啟動方式**：兩個 App 各在 **SteamPipe → Depots** 建一個 Windows 的 Depot（之後要 Linux 再加一個）；**Installation → General → Launch Options** 填執行檔 `InkWild.exe`（v0.9.43 起的名字；v0.9.42 以前叫 `MoHuaCangSheng.exe`）。
5. **拿到要上傳的檔案**（只在正式庫打，5.1 第 0 條）。**平常從 GitHub 網頁下載**（v0.9.41 上線時使用者定）：正式庫每次合進 main，Actions 的「桌面版（Electron）」就在 Windows 機器上打好兩份、各開一次執行檔跑冒煙測試；到正式庫的 **Actions → 桌面版（Electron）→ 最新一次執行 → Artifacts** 下載 `InkWild-full-win64-版號`（正式版）與 `InkWild-demo-win64-版號`（試玩版）兩個 zip，各自解壓，資料夾裡就是要傳的內容（有 `InkWild.exe`；v0.9.42 以前是 `MoHuaCangSheng.exe`）。保留三十天；過期了或要重打，在同一頁按 **Run workflow**（分支 main）。電腦上什麼都不用裝。
   要在自己電腦上打也行（要裝 Python 3、Node.js 22、Git）：
   ```bash
   # 正式庫的根目錄
   python3 scripts/build-single.py && python3 scripts/build-single.py --demo
   cd desktop && npm ci
   npm run pack:steam:win        # 正式版 → desktop/out/steam/InkWild-win32-x64/
   npm run pack:steam-demo:win   # 試玩版 → desktop/out/steam-demo/InkWild-win32-x64/
   ```
   這兩個資料夾裡的東西，跟網頁下載的一樣。
6. **上傳**：從 Steamworks 下載 **Steamworks SDK**，用裡面的 `tools/ContentBuilder`：把上面的資料夾放進 `content/`，照 App ID、Depot ID 寫 `app_build_*.vdf` 與 `depot_build_*.vdf`，跑 `steamcmd +login <帳號> +run_app_build <vdf> +quit`（5.1）。正式版、試玩各傳各的。mac 或 Windows 都能傳（mac 用 `builder_osx/steamcmd.sh`，Apple Silicon 先裝 Rosetta 2，見 5.1）。
7. **先上私人分支測**：在 **Builds** 頁把剛傳的 Build 設到一個 beta 分支，用 Windows 筆電從 Steam 裝來玩一遍（存檔、中文、全螢幕、覆蓋層），沒問題再設到 default（5.1 第 4 條：default 要在網頁上手動設）。
8. **商店頁與送審**：商店頁（第 4 節）至少公開「即將推出」兩週；試玩先發售，再到本體掛上 Demo（第 6 節）。

**傳之前還要補的工程**：字型打包、存檔改成檔案給 Steam Cloud、exe 的版本號 v0.9.43 都做了。B4（裝 steamworks.js 與 koffi）v0.9.209 做了，等拿到 App ID 實測；A3（匯出、寫生、截圖在桌面版存到哪裡）v0.9.208 改成直接存進「下載」資料夾，等你在 Windows 實機按一次確認。

## 3. 建立 App 與名稱

- **App name**：`InkWild`（英文介面、商店網址、搜尋用的基本名稱）。
- **Localized name**：在 Steamworks Settings 為 **Traditional Chinese** 與 **Simplified Chinese** 各設「墨畫蒼生」／「墨画苍生」。官方說 Steamworks Settings 裡的本地化名稱會蓋過 Store Page 那邊同語言的名稱，商店與遊戲庫看到的會一致；沒設的語言退回基本名稱。
- **注意**：商店頁**過了審核就不能改名**（除非解鎖 Profile Features），本地化名稱受同樣的限制，所以送審前定好。
- Steam 上有兩個名稱欄位：**Basic Info** 裡的商店名稱（商店、搜尋用），與 **General Application Settings** 裡的名稱（遊戲庫、社群用），兩邊都要填。

來源：[Store Name](https://partner.steamgames.com/doc/store/editing/name)、[Localization](https://partner.steamgames.com/doc/store/localization)、[Languages Supported on Steam](https://partner.steamgames.com/doc/store/localization/languages)

---

## 4. 商店頁（Store Page → Coming Soon）

### 4.1 要填的
- **Basic Info**：名稱、開發商與發行商（建議都寫 **SteJoy**，跟 exe 的公司名一致；收款與稅務照你的法定名字，兩者不衝突）、類型（Survival / Sandbox / Exploration 之類）、預定發售日（可以先寫 "Coming soon" 或一個季度）。
- **Short Description**：頁首的一小段，幾百字元以內、純文字。**About This Game**：長介紹，可放圖與粗體。
- **Support Info**（商店頁的支援資訊；欄位名照後台為準）：**Support Email** 填 `hello@stejoy.com`（網站等 `stejoy.com` 架了再填）。Steamworks 帳號自己的聯絡信箱用 `admin@stejoy.com`，不要跟公開的混在一起。兩個地址都是 Cloudflare Email Routing 轉進開發的人的信箱（`docs/STEAM.md` 一）。
- **Supported Languages**：勾 **Traditional Chinese**、**Simplified Chinese**、**English**（v0.9.81–v0.9.92 做完、2026-11-17 上線）、**Japanese**（v0.9.93–v0.9.98 做完、2026-11-17 上線）的 Interface 與 Subtitles（沒有配音就不勾 Full Audio）。四種都在 **Full Platform Support** 那一級，API 代碼是 `tchinese`、`schinese`、`english`、`japanese`。別的語言不要勾（商店頁只能寫發售時有的東西）。
- **System Requirements**：Windows（之後加 Linux）最低與建議配置。
- **Content Survey**：見 4.3。

### 4.2 圖（尺寸以官方目前的模板為準，官方說舊尺寸已不收）
| 欄位 | 尺寸 | 必要 |
|---|---|---|
| **Header Capsule** | 920×430 | 必要 |
| **Small Capsule** | 462×174（標誌縮小也要看得清） | 必要 |
| **Main Capsule** | 1232×706 | 必要 |
| **Vertical Capsule** | 748×896 | 必要 |
| **Screenshots** | 至少 **5 張**、1920×1080 以上、16:9；**只能是遊戲畫面**，不能放概念圖、得獎標誌、宣傳文字；全部截圖加 GIF 總共 15MB 以下；至少 4 張標「適合所有年齡」 | 必要 |
| **Trailer** | 至少 **1 支**，最高 1920×1080，30 或 60 fps，5,000 Kbps 以上，.mp4／.mov／.wmv | 必要 |
| **Page Background** | 1438×810 | 選填 |
| **Library Capsule** | 600×900 | 必要 |
| **Library Hero** | 3840×1240 | 必要 |
| **Library Logo** | 寬 1280 或高 720 的 PNG | 必要 |
| **Library Header Capsule** | 920×430（沒給就用商店的） | 必要 |

> 本作的畫面全是字，截圖要選「看得出在玩什麼」的：砌屋、夜裡魄在外面、鼎、大地圖、第一隻虎。概念圖、標題畫不能算截圖。
>
> 2026-11-20 起，要上傳的圖都在 `assets/steam/`（README 寫了每一張對哪一欄、哪些是定稿）。

### 4.3 Content Survey 的 AI 那一題
- 官方把 AI 內容分兩類：**Pre-Generated**（開發時用 AI 做、隨遊戲出貨的內容）與 **Live-Generated**（遊戲執行時才產生的）。
- 本作：碑文、結語、說明文字、程式多是 AI 協作寫成 → 屬 **Pre-Generated**，要勾並說明；遊戲執行時不產生 AI 內容 → **Live-Generated 不勾**。
- 2026 年 Valve 改寫規則（新聞報導）：只有**玩家會接觸到的內容**要申報，寫程式、修 bug 這類只用在開發上的工具不用。
- 勾了以後要保證有權使用、內容不違法也不侵權；Valve 審的時候跟一般內容一樣審。

### 4.4 送審與公開
1. 填好後按 **Submit for Review**（Store Page Review）。**一般 3–5 個工作天**，官方建議比想公開的日子**至少早 7 個工作天**送。
2. 過了以後自己按公開，頁面變成 **Coming Soon**，開始有人加 **Wishlist**。
3. **規定：新產品發售前，Coming Soon 頁至少要公開滿兩週。**發售日排進 14 天以內後，要改發售日得聯絡 Valve。
4. 公開與發售需要 **Publish app changes to Steam**、**Manage pricing and discounts** 兩項權限（個人帳號是 Admin 就有）。

來源：[Store Page Written Description](https://partner.steamgames.com/doc/store/page/description)、[Store Graphical Assets](https://partner.steamgames.com/doc/store/assets/standard)、[Graphical Assets - Overview](https://partner.steamgames.com/doc/store/assets)、[Library Assets](https://partner.steamgames.com/doc/store/assets/libraryassets)、[Trailers](https://partner.steamgames.com/doc/store/trailer)、[Content Survey](https://partner.steamgames.com/doc/gettingstarted/contentsurvey)、[Coming Soon](https://partner.steamgames.com/doc/store/coming_soon)、[Review Process](https://partner.steamgames.com/doc/store/review_process)、[Release Process](https://partner.steamgames.com/doc/store/releasing)

---

## 5. 遊戲檔案（Build）：上傳、雲端、Steam Deck

### 5.1 上傳（SteamPipe）
- **在哪台電腦做**（2026-11-03 查與試的結果）：
  - **Windows 版的打包**：mac、Windows 都行。`@electron/packager` 20 用純 JS 的 resedit 寫 exe 的資訊，不用 Wine；在沒有 Wine 的 Linux 上打過四次、exe 的 ProductName 寫進去了（mac 跟 Linux 同一類）。
  - **Linux 版的打包與上傳**：要在 **mac 或 Linux** 上。Windows 的檔案系統記不住可執行位元，`InkWild`、`chrome_crashpad_handler` 會失去 +x，Steam 那邊會不會補上沒查到原文，不要賭。GitHub Actions 的成品下載回來也一樣（upload-artifact 的 zip 不保留權限，要改傳 tar）。
  - **上傳（steamcmd）**：**mac 傳得了 Windows 的 Depot**（Depot 裡只是檔案，給哪個作業系統是後台設的）。2026-11-04 下載 Valve 的 `steamcmd_osx.tar.gz` 拆開查過：`steamcmd` 只有 **x86_64**、帶 Valve Corporation 的 Developer ID 簽章、最低 macOS 10.7——**Apple Silicon 要先裝 Rosetta 2**（`softwareupdate --install-rosetta --agree-to-license`），沒裝會報 `bad CPU type in executable`。它第一次執行會自我更新，更新後是不是原生 arm64 沒試（這個環境沒有 mac）。Valve 的文件頁（partner.steamgames.com、developer.valvesoftware.com）這個環境連不上：SDK 裡 mac 的資料夾叫 `builder_osx` 是照第三方教學寫的，沒有的話把上面那個 tar 解到 `ContentBuilder/builder_osx/` 一樣用。mac 上要注意的兩個坑：Finder 打開過的資料夾會多 `.DS_Store`，上傳前刪掉；文字編輯（TextEdit）預設存 RTF，VDF 用終端機寫。Apple 說過 macOS 27 之後 Rosetta 只留一部分（給舊遊戲），到時 mac 的 steamcmd 若還是 x86_64，就改用 Windows 筆電傳 **Windows 的 Depot**（Linux 的 Depot 仍從 mac 傳）。
  - **測試**：Windows 版發售前一定要在 **Windows 筆電**上從 Steam 裝來玩一遍（先上傳到私人的 beta 分支）：存檔資料夾、中文字型與輸入法、全螢幕、Steam 覆蓋層。mac 跑不了 Windows 版。
  - **打包時偶爾失敗**：這次試了十次，兩次在下載 Electron 時失敗（訊息只看得到 AssertionError），重跑就過；碰到時重跑一次。
0. **只上傳正式版與試玩版，測試服不能給到 Steam**（使用者定，v0.9.39）。上傳的檔案一律在**正式庫**打：`npm run pack:steam:win`（正式版）、`npm run pack:steam-demo:win`（試玩版），它們先查這個庫是正式服、包進去的沒有測試格，不合就不打（`desktop/README.md`）。測試庫 Actions 打出來的成品名字帶 `-TEST-SERVER-not-for-Steam`，不要拿去傳。
1. 在 App Admin 設 **Depots**：建議 Windows、Linux 各一個 Depot（Electron 打包的兩個資料夾）。
2. 用 **steamcmd** 跑 `+run_app_build <app_build.vdf>`，VDF 裡寫 **AppID** 與 **DepotID**、各 Depot 對應的資料夾。
3. 上傳完在 **Builds** 頁看得到這個 Build。
4. **default** 分支**不能用腳本自動 Set Live**，要在 App Admin 的 Builds 頁手動設；遊戲發售後，設 default 的現行版還要多一步驗證（手機 Steam Guard 或簡訊）。測試用的分支（beta branch）可以用 VDF 的 `SetLive` 自動設。
5. 安裝時出現「Invalid content configuration」，通常是那個分支還沒有現行的 Build。

### 5.2 Steam Cloud（Auto-Cloud）
- **存檔已經是檔案了**（v0.9.43）：桌面版把每個 `xieyi.*` 鍵寫成 `userData/saves/鍵.sav`（Windows：`%APPDATA%\xieyi-shanhai\saves\`；Linux：`~/.config/xieyi-shanhai/saves/`），開機時檔案為準（`src/disk.js`、`desktop/main.js`）。「繼續遊戲」`xieyi.live.sav` 每十息寫一次，八格 `xieyi.save.v5*.sav` 只在「存到」與落筆時寫。
- **一個 Steam 帳號一格**（v0.9.146，使用者 2026-11-25 定；`docs/CHANGELOG.md` v0.9.146）：存檔放在 `saves/<64 位 SteamID>/`，同一台電腦換一個 Steam 帳號開，看到的是那個帳號自己的存檔與成就（原本一台電腦只有一份，換帳號會把前一個帳號的成就補報給新帳號、連衝榜的開關也打開）。Steam 沒開著（直接點 exe）時放**第一格**＝這台電腦第一個用 Steam 登入的帳號；升級前的 `saves/*.sav` 交給第一個登入的帳號（`desktop/acct.js`；誰是第一個記在 `userData/steam-first.json`，不上雲）。
- 在 **Steam Cloud Settings** 開 Auto-Cloud，加一條 **Root Path**：
  - Windows：根目錄 `WinAppDataRoaming`、**Subdirectory** `xieyi-shanhai/saves/{64BitSteamID}`、**Pattern** `*.sav`、不要遞迴（`saves-backup` 是本機的備份，不同步；寫到一半的暫存檔是 `.sav.tmp`，樣式抓不到）。
  - `{64BitSteamID}` 是 Valve 給的代號：照 [Steam Cloud](https://partner.steamgames.com/doc/features/cloud) 的 Auto-Cloud 一節，Subdirectory 那一欄可以用玩家的 Steam 識別碼，`{64BitSteamID}` 填 64 位的 SteamID、`{Steam3AccountID}` 填 Steam3 帳號 ID，例子是 `SavesDir/{64BitSteamID}`。遊戲這邊用的是 steamworks.js 的 `localplayer.getSteamId().steamId64`，跟 `{64BitSteamID}` 是同一個數。
  - 之後出 Linux 版：Electron 在 Linux 的 userData 是 `~/.config`，根目錄要選 **XDG 設定資料夾**那一個（`LinuxXdgConfigHome`），**不是** `LinuxXdgDataHome`（那是 `~/.local/share`，原本這裡寫錯）；後台沒有這個選項就用 `LinuxHome`、子資料夾寫 `.config/xieyi-shanhai/saves/{64BitSteamID}`。Steam Deck 跑 Windows 版（Proton）時走 Windows 那一條。
  - Windows 的根目錄名 `WinAppDataRoaming`（`%USERPROFILE%\AppData\Roaming\`）v0.9.146 對過 Valve 的文件頁；Linux 那幾個名字還是照記得的寫的，設的時候以後台下拉選單為準。文件頁沒寫 Root Override 怎麼帶 `{64BitSteamID}`：照它的說法，Add/Replace Path 插在新根目錄與原本的子資料夾之間、勾了 Replace Path 才換掉整個子資料夾，所以不勾 Replace Path 應該會留著代號，設跨平台時要實測。
  - 文件頁也沒說 Steam 沒開時怎麼辦：Auto-Cloud 只在遊戲開、關時同步，Steam 沒開寫的那幾格（第一格）等那個帳號下回從 Steam 開遊戲時才上雲。
- **Quota**：存檔一格多半幾十 KB 到幾百 KB，九個存檔加幾個小設定檔；容量給 50 MB、檔數給 50 很寬裕。
- 新建的 Root Path 預設是否跨平台，官方摘要彼此矛盾，設的時候看清楚。
- 兩台電腦各自改了同一格：Steam 用戶端開遊戲時會問玩家要留哪一邊；遊戲本身只保證開機時以檔案為準（`docs/DAILY.md`〈二十九〉缺口）。
- **試玩開 Steam Cloud，共用完整版的雲端**（v0.9.78 使用者定；v0.9.77 原本建議不開）：試玩的 **Steam Cloud Settings** 照上面同一條 Root Path（`WinAppDataRoaming`、`xieyi-shanhai/saves/{64BitSteamID}`、`*.sav`、不遞迴，Quota 一樣），**Shared cloud APP ID** 填**完整版**的 App ID；完整版那一欄留 0。
  - 為什麼：試玩是另一個 App ID。不共用時兩個 App 的雲端各存一份，卻都寫本機同一個資料夾 `xieyi-shanhai`，可能互相蓋掉、把完整版刪掉的格帶回來——v0.9.77 建議不開就是怕這個。共用以後試玩寫進的就是完整版那一份雲端，只有一份。
  - 結果：同一台電腦本來就共用 `xieyi-shanhai`，完整版打開就看得到試玩的格；換電腦（含 Steam Deck 跟電腦之間）買了完整版，雲端把試玩的存檔帶過來。
  - **完整版還沒發售時不同步**：照 Valve 的說明，共用的那個 App 還沒發售，共用的雲端不同步。試玩比完整版先上（新品節）那段時間等於沒開；完整版發售後，玩家要在玩試玩的那台電腦上再開一次試玩或完整版，存檔才傳上去。
  - **要驗一次**：社群有人回報試玩存檔沒帶到完整版。完整版發售後，用兩台電腦走一遍「試玩存一格 → 另一台開完整版 → 那一格在」。
  - **後路**：雲端沒帶過去的，在原來那台「匯出」、放進完整版的 import 資料夾（`%APPDATA%\xieyi-shanhai\import`，不跟雲端；「存檔」裡有「打開 import 資料夾」鈕，v0.9.78），重開遊戲讀進第一個空格。
  - 「Shared cloud APP ID」這個欄位名與上面的限制是照搜尋到的摘要寫的（Valve 的文件頁這個環境連不上），設的時候以後台與 [Steam Cloud](https://partner.steamgames.com/doc/features/cloud) 原文為準。

### 5.3 成就（v0.9.54：遊戲這頭做好了，Steam 那頭等 App ID）
遊戲這頭：五十二條成就在 `src/ach.js`，紀錄跟著人（localStorage 的 `xieyi.ach`，桌面版寫成 `saves/xieyi.ach.sav`，跟著 Steam Cloud）。桌面版的殼（`desktop/main.js`）收到頁面的 `XIEYI_STEAM.unlock(id)` 就叫 steamworks.js 的 `achievement.activate(id)`；開遊戲時 `sync` 把本機記著的全報一次（離線、網頁版、試玩裡拿到的在這時補上）。沒裝 steamworks.js、沒有 App ID、Steam 沒開著，殼都只是不做事（`XIEYI_STEAM.state()` 回 `no-module`／`no-appid`／`no-steam`／`on`）。

拿到 App ID 以後照這個順序：
1. **後台建成就**：App Admin → Stats & Achievements → Achievements，按頁面上方的橫幅進新的成就編輯器，在 **Bulk Import/Export** 整批匯入（2026-12-28 照[官方教學](https://partner.steamgames.com/doc/features/achievements/ach_guide)）：先按 **Configure Languages** 設英、繁、簡、日，跑 `NODE_PATH=$(npm root -g) node scripts/make-ach-csv.mjs` 產出兩個 CSV 與 104 張圖（`dist/steam-ach/`，圖照 `_ACHIEVED`／`_UNACHIEVED` 命名），全部拖進上傳框、看過 Pending Changes 再按 **Save imported data**，最後到 Publish 分頁發布。新編輯器把 Hidden 叫 **Spoiler**。手動建的話照 `docs/ACHIEVEMENTS.md` 一條一條建。**API Name 照表抄、大小寫一樣、定了別改**（遊戲用它報；改了已經拿到的玩家對不上）。顯示名與說明分語言填：english、tchinese（繁中）、schinese（簡中），表上三欄都有。三條隱藏的：`FU` **不勾 Hidden**（v0.9.59 使用者定：要露一點提示；Steam 的 Hidden 解鎖前什麼都不顯示），說明欄填表上的那句提示、不填真正的條件；`LOCUST`、`BOLT` **勾 Hidden**（v0.9.60 使用者定：這兩條的名字「飛蝗」「雷擊不死」解鎖前就看得到、等於說了答案），說明欄照填真正的條件，提示只在遊戲裡。
2. **圖示**：`assets/achievements/<API名>.png` 是拿到的、`<API名>_locked.png` 是沒拿到的，都是 256×256 PNG（Valve 建議 256 的 PNG、最小 64；沒拿到的那張後台也能自動轉灰，我們給的是自己畫的雙鉤，隱藏的寫「？」、旁邊一點提示的圖）。改了清單就重跑 `NODE_PATH=$(npm root -g) node scripts/make-ach-icons.mjs`。
3. **Publish**：成就跟商店頁一樣要到 Publish 那頁發佈才生效（這一步我沒能在後台核對：這次的工作環境連不上 partner.steamgames.com，照 Steamworks 一般的流程寫，到時候看後台的提示）。
4. **裝 steamworks.js**（**v0.9.209 裝好了**，接手清單 B4；v0.9.104 起連 koffi 一起裝、都要進 `dependencies`，見 5.3a）：`cd desktop && npm i steamworks.js`（會進 `package.json` 與 lockfile，CI 的 `npm ci` 跟著裝）。它帶的是 Steam 可轉發的 `steam_api` 函式庫，不是 Steamworks SDK（SDK 照舊不進 GitHub）。裝了以後先在 Windows 上跑一次桌面冒煙測試：`XIEYI_STEAM.state()` 沒有 App ID 時應該是 `no-appid`（v0.9.209 起冒煙測試查 `no-appid`，另給一個 App ID、Steam 沒開時查 `no-steam`）。
5. **本機試**：Steam 開著、執行檔旁邊放一個 `steam_appid.txt`（內容只有 App ID；**上架的包裡不放**，從 Steam 啟動時 Steam 會給 `SteamAppId`）。也可以設環境變數 `XIEYI_STEAM_APPID`。拿一條成就看 Steam 的覆蓋層跳不跳；後台的 Stats & Achievements 有重設自己帳號成就的工具，或用 steamworks.js 的 `achievement.clear(id)`。
6. **試玩不設成就**：試玩是另一個 App，`src/ach.js` 在試玩裡不報 Steam、只記在本機；同一台電腦開完整版時一併補報。

steamworks.js 的函式照它 GitHub 上的型別檔（`client.d.ts`）核過：`init(appId?)`（不給 App ID 就讀 `steam_appid.txt`）、`achievement.activate(name)`／`isActivated(name)`／`clear(name)`／`names()`，都回布林或清單；覆蓋層是 `electronEnableSteamOverlay()`，README 說放在 `main.js` 最後。它的 README 範例為了在畫面那一層呼叫，開了 `nodeIntegration`、關了 `contextIsolation`，跟我們的安全設定相反；**我們只在 main process 用它，經 preload 的 IPC 開三個函式給遊戲**，不放寬安全設定。`activate` 會不會自己把成績存上 Steam（StoreStats）README 沒寫，第 5 步實測時看覆蓋層跳不跳就知道。

Valve 對還沒建立信任（「Steam is learning about this game」）的新遊戲，成就上限 100 條；我們五十二條。

### 5.3a 龍虎榜與 Steam 世界榜（v0.9.103 本機的榜；v0.9.104 接上 Steam，等 App ID 實測）

遊戲裡的龍虎榜（斃共工的那一刻停錶；四個難度各一榜，一局記在它開過的最低難度）記在 `xieyi.lhb`，桌面版寫成 `.sav` 跟著 Steam Cloud（5.2 的 `*.sav` 規則已經涵蓋）。完整版另報上 Steam 的世界榜：`desktop/main.js` 的 `lbApi()` 用 koffi 叫 steamworks.js 帶的 steam_api 函式庫（steamworks.js 0.4.0 的 JS 介面沒有排行榜，函式庫裡有）。

拿到 App ID 那天，跟 5.3 第 4 步一起做：

1. **裝兩個套件，都要進 `dependencies`**（**v0.9.209 裝好了**，見接手清單 B4）：`cd desktop && npm i steamworks.js@0.4.0 koffi@2.16.4`（koffi 用 2.x：原生檔在套件裡，3.x 拆成另外的套件，打包規則沒算進去）。`desktop/pack.mjs`（v0.9.104 起）只把這兩個套件包進遊戲、原生檔放在 asar 外面；沒寫進 `dependencies` 的話，打包時的修剪會把它們刪掉。v0.9.104 以前的打包整個 `node_modules` 都不收，5.3 的成就照那時的寫法也報不上去，已一起修了。
2. **後台建四個排行榜**（App Admin → Stats & Achievements → Leaderboards；不建也行，遊戲第一次報時 `FindOrCreateLeaderboard` 會照下面的設定建）：

   | 名稱（照抄、定了別改） | 排序 | 顯示 |
   |---|---|---|
   | `CLEAR_STORY` | Ascending（越小越前） | Time (milliseconds) |
   | `CLEAR_EASY` | Ascending | Time (milliseconds) |
   | `CLEAR_NORMAL` | Ascending | Time (milliseconds) |
   | `CLEAR_HARD` | Ascending | Time (milliseconds) |

   顯示名分語言填（v0.9.105 起外文另取名）：繁中「龍虎榜・宗師」、簡中「龙虎榜・宗师」、英文「Hall of Legends — Grandmaster」、日文「天下番付・宗師の部」，其他三個難度照換（逍遙 Carefree、初履 First Steps、人間 Mortal Realm）。**Writes 不要勾 Trusted**：Trusted 只收伺服器經 Web API 寫的分數，本作沒有伺服器，勾了遊戲就報不上去。代價是分數可以被改，看到離譜的成績在後台刪。
3. **本機實測**（Steam 開著、`steam_appid.txt` 或 `XIEYI_STEAM_APPID`；試玩不報，用完整版）：
   - 開遊戲，起始頁黃榜要多一頁「Steam 世界榜」，點開不是「這一版還沒接上」——是的話看主控台的 `lbWhy`（`no-koffi` 沒裝 koffi、`no-api` 找不到介面、`no-lib` 函式庫載不進來）。
   - 用一局測試用的存檔斃共工（或在主控台叫 `LHB.upload({ d: 'hard', t: 3600, day: 30, seed: 1 })`），過一會兒重開黃榜，世界榜上要有自己、名次對、時間寫 1:00:00；Steam 社群頁的排行榜也看得到。
   - 再報一次比較慢的時間，榜上要留著快的那一次（KeepBest）。
   - **2026-12-28 實測（v0.9.219，從 Steam 開）**：四個榜都建好了，遊戲卻說「連不上 Steam 的排行榜」。原因是 steamworks.js 自己每秒三十次的回呼迴圈會把每一個非同步呼叫的結果取走、不是它發的就丟掉。v0.9.220 改成等世界榜的回覆時讓那個迴圈停著，另外有自己跑回呼佇列的備援；`desktop/smoke-steam.mjs` 用模擬的 steam_api 重現過、修完全過。
   - 還是「連不上」的話，看句子最後的代碼：`find`／`list` 是卡在找榜或讀榜；`T` 是等了十五秒沒回，`X`＋數字是 Steam 說失敗（1 是連線、2 是取過了、3 是種類不對），`N` 是沒有這個榜。
4. **試玩**是另一個 App，不建排行榜、不報。

### 5.3b 第二章是 DLC（v0.10.8：遊戲這頭的打包與擁有權做好了，Steam 那頭等 App ID；`docs/DAILY.md`〈一百四十五〉〈一百六十〉）

- **檔案怎麼分**：`python3 scripts/build-single.py` 另外寫兩塊：
  - `dist/xieyi-base.html`：本體，第二章的腳本換成一小段載入；
  - `dist/ch2/ch2.js`：第二章。

  `desktop/copy-game.mjs` 拿本體當 `app/index.html`，把第二章抄成 `app/ch2/ch2.js`；`desktop/pack.mjs` 把它放到 asar 外面。打好的資料夾是：
  - `InkWild-win32-x64/resources/app.asar`（本體）
  - `InkWild-win32-x64/resources/ch2/ch2.js`（第二章）
- **兩個 Depot**：
  1. 本體的 Depot 收整個資料夾，但不收 `resources/ch2/`。在 depot 的 VDF 用 `FileExclusion "resources\ch2\*"`。
  2. 在 Steamworks 開一個 DLC（**DLC 是一個自己的 App ID**），給它一個 Depot，只收 `resources/ch2/`。沒買 DLC 的人，Steam 不會下載這個 Depot。
- **擁有權**：遊戲每次開，殼都問一次 Steam 有沒有這個 DLC。用的是 steamworks.js 的 `apps.isDlcInstalled(DLC 的 App ID)`，寫在 `desktop/main.js` 的 `steam:dlc`。它要「擁有而且裝好了」才回 true；買了、還在下載時另問 `apps.isSubscribedApp`（`dlc:state`，v0.10.143，`docs/DAILY.md`〈二百九十八〉）。
  - Steam 說沒有：不載第二章，跟沒有那個檔一樣，地縫說第二章要另外取得。
  - Steam 沒開、還沒有 App ID、沒裝 steamworks.js：只要檔案在就照玩，不加 DRM（〈一百四十五〉）。
- **拿到 DLC 的 App ID 當天**：
  1. 填進 `desktop/main.js` 的 `CH2_DLC_APPID`。開發時也可以用環境變數 `XIEYI_CH2_DLC`，或執行檔旁邊的 `ch2_dlc_appid.txt`。
  2. 實測四種情形：買了（第二章在）、沒買（Depot 沒下載）、解除安裝 DLC（`isDlcInstalled` 回 false），以及**遊戲開著時買**（先寫「已經買了，等 Steam 裝好」，裝好了點一下就接上，不必關遊戲）。
  3. 上傳的那一套（`InkWild-upload`）現在只傳本體、看到 `resources/ch2` 就停；要改成兩個 Depot：本體不收 `resources/ch2/`，DLC 只收它。
- **網頁版**：`dist/xieyi.html` 照舊整份內嵌（測試服發佈這一份，`Game.ch2Mode()` 是 `full`）。正式服新連結暫時不放第二章（2026-11-26 使用者定，`docs/DAILY.md`〈一百九十〉七）：發佈的是不帶第二章的 `dist/xieyi-base.html`，地縫說「這一份沒有第二章」；試玩版沒有第二章。第二章上線那天（1.0）網頁版放到哪裡，到時再問使用者。

### 5.4 Steam Deck
- 要先過一般的 **Build Review**，才能申請 **Steam Deck Compatibility Review**；Valve 一週左右測完，結果先給你看，約一週後自動公開。
- 評等是 **Verified**／**Playable**／**Unsupported**。Linux 版有問題時 Valve 改用 Windows 版跑 Proton 測。
- 本作要注意：字小。v0.9.74 起有重寫的手柄（`src/pad.js`，見下面 5.5）；v0.9.118 起提示與說話視窗裡的按鍵字跟著手柄換、面板標題的按鍵說明換成手柄的說法，要打字的地方（生存之道的檢索框、世界種子）在 Steam Deck 上叫 Steam 的浮動鍵盤、別處開遊戲自己的螢幕鍵盤（`docs/DAILY.md`〈一百一十四〉）。浮動鍵盤要 steamworks.js 與 App ID，**拿到 App ID 後在 Deck 上實測一次**（B4 之後）。

### 5.5 手柄與 Steam 輸入（v0.9.74 試做；研究在 `docs/DAILY.md`〈五十九〉）
- 遊戲讀的是瀏覽器的 Gamepad API：標準對應的手柄（Xbox、Switch Pro、DualSense，以及 **Steam 輸入轉出來的 Xbox 手柄**）直接用；第三方的非標準手柄照 Switch 的鍵序讀、帽子軸當十字鍵；認不準時遊戲裡有「手柄」頁。走路歸左搖桿、十字鍵是 ↑觀天 ↓睡 ←→遠近（v0.9.79）；右搖桿按下切換走路與選裝備（v0.9.80，選裝備時方向鍵挑囊格、武器、農具）；讀不到左搖桿的非標準手柄十字鍵先管走路——Steam 輸入轉成 Xbox 以後左搖桿一定讀得到，這也是勾「使用 Steam 輸入」的理由之一。
- **一定要在真的 Steam 上試**：Electron 27 起，Windows 上從 Steam 啟動、開著 Steam 輸入時 `getGamepads()` 會是空的（electron#45732、#45989）；後者說 Steam 2025-09-09 的更新修好了，但 2026-04 仍有人回報沒好。我們是 Electron 44.5.1。不用等 App ID：「新增非 Steam 遊戲」選 InkWild.exe，內容 → 控制器 → 開與關 Steam 輸入各試一次，從 Steam 按開始，看遊戲裡「手柄」頁寫的是哪一支、幾支。
- **實例**：使用者自己的第三方 Switch 2 無線手柄（`0e6f:0193`，Turtle Beach Afterglow／Rematch Wireless RGB；Chrome 只替任天堂與 PowerA 的 Switch 手柄握手）在 Chrome 裡只讀得到按鍵、十字鍵與右搖桿上下，左搖桿完全讀不到（另開的手柄測試網頁也一樣）——這類手柄不靠 Steam 輸入，遊戲只能用十字鍵走。下一條勾「使用 Steam 輸入」的時候，一般手柄與 Switch 這兩類尤其要勾。
- 拿到 App ID 後，後台「Steam 輸入」：PlayStation、Switch、一般手柄要不要勾「使用 Steam 輸入」看上一條的結果——讀得到就勾（Steam 把它們轉成 Xbox，第三方手柄的毛病就交給 Steam），讀不到就先不勾、靠遊戲自己的對應；每種手柄給一份預設設定（官方說不給的話玩家一開就要自己挑）。
- 更徹底的做法是接 Steam 輸入 API（動作集，steamworks.js 有 `input.getControllers()`、`getDigitalAction()`、`getAnalogActionVector()`），按鍵圖示也照 Steam 給的；要 App ID 與動作清單檔，這一版沒做。
- 商店頁的「手把支援」先不要勾「完整支援」：衣甲脫下、船艙點選還碰不到（打字 v0.9.118 接上了螢幕鍵盤），勾「部分支援」比較老實。

來源：[Uploading to Steam](https://partner.steamgames.com/doc/sdk/uploading)、[Builds](https://partner.steamgames.com/doc/store/application/builds)、[Branches](https://partner.steamgames.com/doc/store/application/branches)、[Steam Cloud](https://partner.steamgames.com/doc/features/cloud)、[Steam Deck Compatibility Review](https://partner.steamgames.com/doc/steamhardware/compat)、steamworks.js 的說明轉引自 [Summer Engine 的教學](https://www.summerengine.com/de/make-great-games/threejs-game-on-steam.md)；成就：[steamworks.js](https://github.com/ceifa/steamworks.js)（README 與 `client.d.ts`）、[Steamworks 成就指南](https://partner.steamgames.com/doc/features/achievements/ach_guide)（圖示 256 建議、64 最小，轉引自搜尋摘要）、[Godot Steam 的成就圖示說明](https://godotsteam.com/tutorials/achievement_icons/)、新遊戲成就上限 100 條見 [Kotaku 2018](https://kotaku.com/valve-adds-limits-to-steam-achievements-to-fight-rise-o-1826873740)

---

## 6. Demo

1. 進本體的 **App Landing Page** → **All associated packages, DLC, demos and tools** → 頁頂 **Add Demo**。
2. 新的 App 在 **General Application Settings** 把類型設成 **Demo**，填本體的 App ID。
3. 上傳 Demo 的 Build：在**正式庫**跑 `python3 scripts/build-single.py --demo`，再 `npm run pack:steam-demo:win`（見 5.1 第 0 條；試玩預覽的 Artifact 是測試庫打的，只給人看，不上 Steam）。
4. **要不要另開 Demo 的商店頁**（二選一）：
   - **另開**：可以寫試玩自己的介紹、語言、功能；要另給**至少 1 支試玩的預告片與至少 5 張試玩的截圖**；有自己的頁就能收**使用者評論**（但沒有自己的社群中心）。
   - **不另開**（在 Basic Info 關掉）：只給圖，Demo 只出現在本體頁上的按鈕。**就算不另開，Demo 的商店資料還是要送審。**
5. **Demo 先發售**，再到本體的 **Special Settings** → **Associated Demos** 填 Demo 的 App ID，**重新 Publish 本體的商店頁**，本體頁上才會出現 **Download Demo** 鈕。
6. Demo 不收 Steam Direct Fee（從本體底下建立）。
7. **雲端**：照 5.2 設試玩的 Steam Cloud——同一條 Root Path，**Shared cloud APP ID** 填本體的 App ID（v0.9.78）。

來源：[Demos](https://partner.steamgames.com/doc/store/application/demos)、[Applications](https://partner.steamgames.com/doc/store/application)

---

## 7. Steam Next Fest: June 2027

- **日期**：2027-06-14 10:00 PDT ～ 06-21 10:00 PDT。
- **報名**：從**本體**的 App Landing Page 報，**2027-04-25 23:59 PDT 截止**。
- **資格**：
  - 開發者帳號狀況良好；
  - **本體的商店頁已公開**（Coming Soon）；
  - 活動開始時 **Demo 已公開可玩**（建議至少提早 30 分鐘上線）；
  - 報名的作品**不能是已上架內容的 Prologue、Chapter 1 或類似試玩版**——我們的 Demo 掛在未發售的本體底下，沒問題；**不要另開一個免費的「Chapter 1」或「序章」當獨立遊戲**；
  - 本體要在 **2027-06-21 之後**發售；
  - **一款遊戲只能參加一次新品節。**
- **媒體預覽**：想在媒體預覽期就上線，Demo 的 Build 與商店資料要在 **2027-05-10** 前送審。
- **官方預告片**：想被剪進官方預告片，本體商店頁要有至少一支公開的預告片。

來源：[Steam Next Fest: June 2027](https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest/june_2027)、[Steam Next Fest](https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest?language=english)

---

## 8. 定價與發售

### 8.1 定價
- 填一個 **USD 基本價**，用 Steamworks 內建的三種換算方式產生各幣別的價格，也可以自己調；Steam 沒有本地價格的地區（如 USD_LATAM、USD_SASIA）可以另給較低的美元價。
- 最低價不能低於 0.99 美元那一檔的換算；有任何幣別低於 Steam 的最低交易價，就排不了折扣。

### 8.2 折扣規則
- **Launch Discount**：發售時開始，7–14 天；官方建議 10–15%，**最多 40%**；**只能在發售前設好**。
- 一般折扣 10–95%、1–14 天；**發售後 30 天內**、**任何幣別漲價後 30 天內**都不能打折（Launch Discount 除外）。季節特賣不受冷卻期擋，但發售與漲價後的 30 天照樣不行。
- 官方提醒：剛發售幾週就打五折、七五折，對原價買的人不好。

### 8.3 發售
1. Build 要接近最終版、商店頁寫的功能都要有、**商店頁列的每個作業系統都要開得起來**。
2. **商店頁要先送審，Build 才能送審**。Build Review 一般 3–5 個工作天，官方要你**至少預留 7 個工作天**。
3. 兩份檢查清單（Store Presence、Build & Configuration）都綠了、發售日到了，**自己按 Release**——審過不會自動發售。

來源：[Pricing](https://partner.steamgames.com/doc/store/pricing)、[Discounting](https://partner.steamgames.com/doc/marketing/discounts)、[Release Process](https://partner.steamgames.com/doc/store/releasing)、[Review Process](https://partner.steamgames.com/doc/store/review_process)、[Release Options](https://partner.steamgames.com/doc/store/types)

---

## 接手清單（2026-11-11 整理、2026-12-06 對過現況；拿到 App ID 前後照著勾）

全部卡在 Onboarding（入職、稅務、KYC，最長 30 個工作天）審完、拿到 App ID 上。下面分「現在就做」「拿到 App ID 當天」「送審前」「新品節前」四段，每一條寫誰做（我＝遊戲與文件、你＝帳號與後台）。

### A. 現在就能做（不用等 App ID）
- [ ] A1（你）商店頁文案：Short Description、About This Game，繁中、簡中各一份。網站的介紹頁可以當底稿。**2026-12-10 起草了繁中、簡中、英文、日文四份**（`assets/steam/copy/`，Steam 的 BBCode，事實都對過原始碼）：等你改，定了照語言貼進 Steamworks。
- [ ] A2（你＋我）**商店圖**：Header、Small、Main、Vertical 膠囊圖，Library 的 Capsule／Hero／Logo（4.2 的尺寸）；截圖至少五張、**1920×1080 以上**；深色底用的標誌（現在的都是墨色畫在透明底上）。**2026-11-20 收進 `assets/steam/`**（細目與哪些是定稿見那裡的 README）：Header（夜裡一盞燈）、Main（蜃字與孤帆）、頁面背景與 Library Hero（使用者的高處海景）使用者看過說可以；Small、Vertical、Library Capsule、Library Logo、Main 的繁中版是候選；截圖九張是遊戲引擎畫的實機畫面，1920×1080 JPG 共 6.5MB（15MB 以內）。還缺：海景 3840 寬以上的原圖（現在的 Hero 是放大 2.3 倍）。**2026-12-13 Header 的繁中、簡中定了**（你在思源宋體與霞鶩文楷兩組裡選乙）；商店圖上的中文字標一律換成霞鶩文楷（Main 與 Library Logo 的繁中，Small、Vertical、Library Capsule、英文 Library Logo 底下那行小字），Main 與 Library Logo 另做了簡中版；定稿的英文版頁首與輪播封面底下那行小字，你說好以後也換了（做法與程式見 `assets/steam/README.md`）。**2026-12-10 截圖九張照 v0.9.207 的介面重拍了**（正式版、一格 56 點，JPG 共 5.7MB），擷取腳本收進 `assets/steam/capture-shots.mjs`；之後介面再大改，送審前照那支腳本重拍。
- [ ] A3（你，v0.9.75 使用者說自己測）桌面版的匯出、寫生、`\` 截圖：**v0.9.208 起殼不跳存檔視窗，直接存進 Windows 的「下載」資料夾**（檔名照遊戲給的中文名，同名加「 (2)」、不蓋舊檔；遊戲裡的提示寫檔名與「在「下載」資料夾」；頁面裡萬一還有別的 `<a download>`，`will-download` 也照這樣存）。請在 Windows 實機各試一次（匯出一格存檔、吐槽的「存成檔案」、寫生、按 `\` 截圖），看「下載」資料夾裡的檔名對不對、中文有沒有亂碼、圖與存檔打不打得開（存檔再匯入一次）；不對告訴我再補。Linux 的殼在測試裡量過（`desktop/smoke.mjs` v0.9.208 三項）。
- [ ] A4（你）**權利**：InkWild 西文字母用的字型與授權（`assets/brand/README.md` 第 30 行等你補）；「墨畫蒼生」「InkWild」「SteJoy」到智慧局、USPTO、WIPO 查一次商標（目前只做過網路搜尋）。SDA 要你保證有權使用。 **v0.9.75 查過**：字標上「InkWild」的西文字母不是霞鶩文楷，也不是思源宋體（拿「I」的輪廓對過：原檔是帶托線的古典襯線體、大寫高 683），找不出出處；請確認是哪套字型、授權是否允許商用與做標誌，否則建議用已知授權的字型（例如霞鶩文楷或 Noto Serif 的西文，都是 OFL）重排 InkWild。
- [ ] A5（你）定價、系統需求（README 的表是 v0.6.4 的估計，要在實機量一次）。
- [ ] A6（你＋我）**真人試玩**：試玩照難度跑完（v0.9.100 起宗師約 1 小時 12 分、人間 1 小時 36 分、初履 2 小時、逍遙 2 小時 24 分，睡覺跳過的夜不算），再找人完整玩一輪第一章。
- [ ] A7（你）**手柄**（v0.9.74 測試服）：USB 線接上那支 Switch 2 第三方手柄，先在 Chrome 開測試服走一走，不對就在「手柄」頁按「複製讀數」貼給我；再用桌面版從 Steam 啟動、開／關 Steam 輸入各試一次（5.5）。

### B. 拿到 App ID 當天
- [ ] B1（你）建本體 App `InkWild`、Localized name 設繁中「墨畫蒼生」、簡中「墨画苍生」（第 3 節）。
- [ ] B2（你）建試玩：Add Demo，拿第二個 App ID（第 6 節）；試玩執行檔要不要另取名一起定。
- [ ] B3（你）兩個 App 各建 Windows Depot、Launch Options 填 `InkWild.exe`（2.7 第 4 步）。
- [x] B4（我）**裝 steamworks.js**：**v0.9.209 做了**（2026-12-11）。`desktop/package.json` 的 `dependencies` 加 `steamworks.js` 0.4.0、`koffi` 2.16.4（照版號釘死，lockfile 跟著，CI 的 `npm ci` 照裝）；`main.js` 的橋接照 steamworks.js 的型別檔（`client.d.ts`）對過函式名，世界榜要直接叫的 steam_api 符號（`SteamUserStats_v012`、`SteamUtils_v010`、`SteamFriends_v017` 與八個函式）用 Windows、Linux 兩份函式庫的匯出表對過；打包只帶目標平台的原生檔（`pack.mjs`，koffi 從 26 MB 剩 1.6 MB）。桌面冒煙測試：沒有 App ID 時驗 `no-appid`；給了 App ID、Steam 沒開時驗 `no-steam`，並在打包好的程式裡載入 koffi 與 steam_api、宣告世界榜的函式（`XIEYI_TEST_LIBS=1` 才開的檢查）。Linux 版在開發環境打包實測過；Windows 版由 Actions 打包後跑同一套。拿到 App ID 以後照 5.3 第 5 步、5.3a 第 3 步實測成就與世界榜，第二章的擁有權照 5.3b 實測。
- [ ] B5（你）後台照 `docs/ACHIEVEMENTS.md` 建五十二條成就（第一章那份表；`main` 這份表是七十條，第 53–70 條是第二章的，DLC 上架時再加，見 E3）、上傳 `assets/achievements/` 的圖、Publish（5.3）。**照最新的表建**：待旦（v0.9.73 改成「熬過魄來的頭一夜」）、容膝／安居／乘桴／八荒（v0.9.63）、擎天／服了（v0.9.67）的說明改過；`FU` 不勾 Hidden，`LOCUST`、`BOLT` 勾。
- [ ] B5a（你建榜、我實測）龍虎榜的 Steam 世界榜：後台建 `CLEAR_STORY`／`CLEAR_EASY`／`CLEAR_NORMAL`／`CLEAR_HARD` 四個榜（升冪、毫秒、不勾 Trusted），B4 那一步連 koffi 一起裝，照 5.3a 第 3 步實測（v0.9.104）。
- [ ] B6（你）Steam Cloud：Auto-Cloud，Windows `WinAppDataRoaming`、子資料夾 `xieyi-shanhai/saves/{64BitSteamID}`（v0.9.146 起一個 Steam 帳號一格）、`*.sav`（5.2；設的時候對畫面）。
- [ ] B6a（你）試玩的 Steam Cloud：同一條 Root Path，**Shared cloud APP ID** 填完整版的 App ID、完整版那一欄留 0（5.2，v0.9.78）。完整版發售後用兩台電腦驗一次試玩存檔帶得過去。
- [ ] B7（你）從正式庫 Actions 下載 `InkWild-full-win64-版號`、`InkWild-demo-win64-版號`，照 2.7 第 6 步用 ContentBuilder 傳。

### C. 送審前
- [ ] C1（你）先傳到 beta 分支，用 Windows 筆電從 Steam 裝來玩：存檔與雲端、中文輸入法、全螢幕、覆蓋層、成就跳不跳、`mailto:` 開不開得了信箱。
- [ ] C2（你）Content Survey 的 AI 那一題照實填（4.3）。
- [ ] C3（你＋我）商店頁的功能標示與網站一致：平台 Windows、試玩免費、試玩存檔帶得到完整版、52 條成就（第二章上架後 70 條）、雲端存檔。
- [ ] C4（我）網站接上 Steam：`tools/site/build-site.py` 的 `STEAM_URL`，首頁卡片的「即將登上 Steam」也要跟著它換（現在寫死），預告最後一條字幕。
- [ ] C5（你）商店頁送審、公開 Coming Soon，**至少公開滿兩週**才能進新品節。
- [ ] C6（你）審過了、公開 Coming Soon 以前：商店頁勾成就、雲端、排行榜三項（都在真的 Steam 上測過）；[Accessibility](https://partner.steamgames.com/doc/accessibility_features) 勾 Adjustable Difficulty、Save Anytime、Adjustable Text Size。**Custom Volume Controls、Camera Comfort** 要等 v0.9.225（音效大小、畫面震動）以後的檔傳上 Steam 才勾（`docs/DAILY.md`〈三百零一〉）。
- [ ] C6a（你）商店頁的字跟著現在的遊戲改（2027-01-02 逐句對過，四種語言的定稿在 `assets/steam/copy/`）：**公開 Coming Soon 以前**改兩句——取經的順序寫反了（遊戲是先見玄武、再打大魔王），「作物的字一筆一筆長出來」改成「一天一天長全」；這兩句對送審的那一版（v0.9.221）也對。**新版遊戲傳上去以後**再加一條「撲空歪倒、拆字」（v0.9.224 才有），同時換截圖九張與兩支預告（正式庫的 `steam-trailers` 分支）。Short Description、價格、語言、AI 申報不用動。

### D. 新品節（2027 年 6 月；報名 4 月 25 日截止）前
- [ ] D1（你）報名、試玩先發售、本體掛上 Demo。
- [ ] D2（你＋我）英文介面（2026-12-06 對過：工程做完，之後新的字都是中英日一起寫；剩母語者校對、做完再在後台勾 English）：**v0.9.80 使用者定要做；方案在 `docs/DAILY.md`〈六十六〉（使用者答「照推薦」）；v0.9.81 第一步做完（框架、起始頁、暫停面板，〈六十七〉）；v0.9.82 第二步之一（名字、HUD、提示列，〈六十八〉）；v0.9.83 第二步之二（提示與橫幅，〈六十九〉）；v0.9.84 第二步之三（面板、說話、見聞錄與農書、資料表，〈七十〉）；v0.9.85 生存之道與古籍地名（〈七十一〉）；v0.9.86 英文試玩做完、打開非中文系統預設英文（〈七十二〉）；v0.9.87 全本（冒煙測試替我玩一遍、記下英文時還露出的漢字，〈七十三〉）；v0.9.88 校對第一輪（機器逐句讀、347 條，〈七十四〉；EAGLE 改名 Eagle on the Arm、十三條成就英文說明改了，B5 建成就時照新的 `docs/ACHIEVEMENTS.md`）；v0.9.89 起始頁英文的印章寫全 Achievements、題簽 Survival Notes（〈七十五〉）；母語者校對使用者自己定；下一步請母語者看一遍，最好 2027-03 前做完、留時間給母語者校對，趕 5 月 10 日送審；Steam 的 Supported Languages 等那一份做完才勾 English。~~預設語言照 Steam 的遊戲語言猜（`steam:lang` 用 steamworks.js 的 `apps.currentGameLanguage()`，接上 App ID 後在 Steam 裡換語言實測一次）~~ v0.9.156 使用者改定：所有版本沒選過語言的一律繁體中文，不照 Steam 或系統語言猜（`src/en.js` 的 `AUTO` 關著），這一步不用測**（基本名稱是英文 InkWild，做好之前商店頁只能勾繁中、簡中）；**已定**：試玩開 Steam Cloud、Shared cloud APP ID 填完整版（5.2，v0.9.78；原本建議不開）；中文系統預設繁體，起始頁「文字：繁體｜简体｜English」自己換（v0.9.75；v0.9.86 起非中文系統預設英文；**v0.9.156 起一律繁體**）；Steam 開著時遊戲裡不另跳成就通知、「無經」說明寫明代價（v0.9.76，後台那一條的說明要照 `docs/ACHIEVEMENTS.md` 改）；存檔搬家照甲——Steam 版沒有匯入鈕、改用 import 資料夾，網頁版照舊（v0.9.77）；手柄 v0.9.74 測試服試做，等使用者實測再說。
- [ ] D2a（你）日文介面：v0.9.93–v0.9.98 做完、2026-11-17 上線正式服（`docs/DAILY.md`〈八十〉–〈八十六〉）。Steam 後台 **Supported Languages** 勾 **Japanese** 的 Interface 與 Subtitles；成就的日文名稱與說明照 `docs/ACHIEVEMENTS.md` 的日文欄填（**Achievements** 每一條的語言下拉選 Japanese）；商店頁的日文說明可以照 SteJoy 介紹頁日文那一頁改寫；日文母語者校對你安排。
- [x] D3（我）**Steam 第二支宣傳片**（2026-11-14 使用者定：英文做完再做）：最多 75 秒、配樂恢宏一些、主要是打鬥場面、節奏比網頁上那支快。錄影腳本在 SteJoy 庫的 `tools/capture/`。**做好了**：「戰」五種語言（2026-11-17 跟介紹頁一起上線），檔在 SteJoy 庫的 `assets/media/trailer2*.mp4`；上傳 Steam 時照 4.2 的 Trailer 規格（最高 1920×1080、5,000 Kbps 以上）——**網站那份的畫面碼率只有約 3,400 Kbps**（第一支約 2,200 Kbps；都是為了網頁壓小），給 Steam 要另出一份高碼率的（2026-11-20 量的）；**2026-11-22 出好了**：兩支、繁簡英日四種、畫面碼率 5,800–9,120 Kbps，放在正式庫的 `steam-trailers` 分支（不合進 `main`，網頁上一支一支下載），上傳時英文當基本那支、其餘在 Advanced Settings 設語言（那一分支的 README）。（2026-12-06：兩支都是 v0.9.190 改畫風以前錄的介面；要不要照新介面重錄你定。）**2026-12-14 照新畫風重錄了**（使用者：網站的兩組視頻需要重新渲染繪畫）：遊戲正式庫 ch1 v0.9.211，介紹頁的五種語言與 `steam-trailers` 的八個檔都換了（Steam 版第一支畫面約 6,200–6,300 Kbps、第二支約 7,600–7,700 Kbps）；「戰」的配樂照使用者的意思拿掉風聲般的墊底長音，只留激昂的鼓、弦樂斷奏與銅管。做法在 SteJoy 庫的 `README.md`。


### E. 第二章（DLC）上架前（2026-12-06 補；細節在 5.3b）
- [ ] E1（你）本體的 App Landing Page → **All associated packages, DLC, demos and tools** 建 DLC，拿 DLC 的 App ID；給它一個 Depot、只收 `resources/ch2/`；本體的 Depot 加 `FileExclusion "resources\ch2\*"`。
- [ ] E2（我）把 DLC 的 App ID 填進 `desktop/main.js` 的 `CH2_DLC_APPID`，實測買了、沒買、解除安裝、遊戲開著時買四種情形（5.3b；要先做完 B4）；上傳的那一套改成兩個 Depot。
- [ ] E3（你）後台加第二章的十八條成就（`docs/ACHIEVEMENTS.md` 第 53–70 條，`YD_` 開頭），照表勾 Hidden。能用 Achievement Sets（測試中）就另開一組、只算擁有 DLC 的人，本體的完成度與文案的「五十二個」不受影響。
- [ ] E4（你＋我）DLC 自己的商店頁：文案四種語言與截圖九張 v0.10.143 起草好了（`assets/steam/dlc/`，等你看過）；圖還沒做（DLC 要哪幾種圖，建的時候照後台對一次）。
- [ ] E5（我）DLC 的商店頁開了以後：**v0.10.128 已經做進遊戲、等 App ID 自己亮**（`src/peek.js`），E2 填了 App ID 那天實測這幾樣——起始頁翻起的紙角、地縫那句旁邊的圖與「取得第二章」，點了用 steamworks.js 的 `overlay.activateToStore` 開 DLC 的商店頁（疊加層在 Electron 要 `electronEnableSteamOverlay()`，開不了退回 `steam://store/<App ID>`）。只在 Steam 版、沒裝 DLC 時出現；試玩與網頁版不放；圖不劇透（`docs/DAILY.md`〈二百八十六〉，2026-12-14 使用者定甲加丙，樣稿先給使用者看）。

---

## 9. 你現在可以先做的（不用等程式）

1. 註冊 Steamworks、跑 Onboarding、付 InkWild 的 Steam Direct Fee（30 天等待期從付費起算，越早付越好）。
2. 開始想商店頁：Short Description、About This Game（繁中、簡中各一份）、要放哪幾張截圖、預告片要剪什麼。
3. 確認稅務身分（W-9 或 W-8BEN）與收款銀行。
4. ~~回饋信箱~~：做好了（`hello@stejoy.com` 公開、`admin@stejoy.com` 帳號用；2026-11-03 先在 gambitaura.com 設、同一天改到 stejoy.com）。

桌面版的字型打包、存檔改成檔案、試玩版 v0.9.43 前都做了；還沒做的工程收在上面的接手清單。

---

## 10. 缺口

- **原頁沒讀到**：以上都是搜尋引擎對官方頁的摘要；在 Claude 的雲端環境設定裡把 `partner.steamgames.com` 加進 Allowed domains，我就能逐頁對原文。
- **矛盾的數字**：文書審核時間，精靈頁寫 15–30 天、最長 30 天，FAQ 摘要寫 2–7 個工作天；審核時間，精靈頁寫 1–5 天，Release Process 寫 3–5 個工作天；新品節媒體預覽的送審日（英文版 5/10、有的語言版 5/17）；Auto-Cloud 新 Root Path 預設是否跨平台。都以後台與英文原頁為準。
- ~~30 天等待期~~：使用者截圖的精靈頁原文核過了——付 App 費用之後要等 30 天才能發售，適用於前幾款作品。
- **steamworks.js** 的用法是從第三方教學轉引，函式名稱要對它的 GitHub README。
- **稅**：扣繳比例看你的稅務居住地，這份沒寫，也不該由我判斷。
