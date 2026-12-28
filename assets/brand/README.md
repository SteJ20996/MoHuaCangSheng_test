# 標誌原檔

《墨畫蒼生》（InkWild）的標誌。使用者畫、使用者定稿。

## 主標誌：五行的「水」（v0.9.45 起）

巨浪環抱一葉孤帆。浪就是蜃，浪頭藏著蜃眼；浪的筆勢就是「水」字：浪頂是橫撇、浪身是豎折、蜃頭是撇捺（取筆勢、不取楷書的間架）。朱紅的帆跟寫意印同一個紅，是給試玩玩家的前提提示——熬過去，可以造船渡海。理由與核對見 `docs/DAILY.md`〈三十一〉。

| 檔案 | 是什麼 |
|---|---|
| `InkWild-Water-Icon.svg` | 圖示：只有浪與帆，290 見方 |
| `InkWild-Water-TC.svg` | 字標：圖示＋直排「墨畫／蒼生」（墨畫在右、蒼生在左）＋ InkWild ＋朱印「寫意」 |
| `InkWild-Water-H.svg` | 橫版字標（v0.9.48）：同一套零件，「墨畫蒼生」一行由左往右、InkWild 在下置中、印在字的左下；由 `scripts/make-hlogo.mjs` 從直書那張排出，不是另畫的 |

- 起始頁的標題 `index.html` 的 `#title-logo` 是 `InkWild-Water-TC.svg` 內嵌的向量（拿掉 title、desc、id、aria-label），v0.9.48 起照 `make-hlogo.mjs` 的位置排成橫版；改了原檔要另抄進去、重跑 `make-hlogo.mjs --write`。
- 起始頁一筆一筆寫出水（v0.9.46）：`#title-logo` 的 `defs` 裡有遮罩 `#shui-ink`，三筆的中線是照這一版的浪手描的（字標座標）；浪的形狀改了，中線要重描，見 `docs/DAILY.md`〈三十二〉。
- 桌面版的圖示由 `scripts/make-icons.mjs`（`MARK`）從 `InkWild-Water-Icon.svg` 產生（`desktop/icon.ico`、`desktop/icon.png`），換了原檔重跑一次。墊紙色方塊、小尺寸貼著圖裁與描粗的理由見〈二十八〉〈二十九〉，水的描粗數值見〈三十一〉。
- 主標誌不輪換（v0.9.42 定、v0.9.45 照舊）：exe、視窗、起始頁、Steam 圖示都只用水。

## 五行的其他四張（2026-11-04 交）

`InkWild-Metal-*`（金：礦山與礦洞，金在礦脈岩縫裡）、`InkWild-Wood-*`（木：密林深處三雙獸眼）、`InkWild-Fire-*`（火：火字的筆畫化成燈焰，燈盆）、`InkWild-Earth-*`（土：山鷹與山字化成的峭壁）。不當主標誌；可以用在不代表身分的地方（商店頁的段落圖、社群貼文）。火與木用了漸層或濾鏡，id 內嵌前要加前綴，免得在同一頁撞名。

## 舊的主標誌：E「山鷹離峰」（v0.9.42–v0.9.44）

`InkWild-E-Shan-Icon.svg`、`InkWild-E-Shan-TC.svg`：一隻展翅的墨鷹從手寫的「山」字中峰起飛。留著當紀錄。

## 共同

- 「墨畫蒼生」「寫意」是霞鶩文楷 TC Bold（SIL OFL 1.1）轉成的外框，五行與 E 的字標右半邊一模一樣；「InkWild」是 **Latin Modern Roman Caps 10**（`lmromancaps10-regular.otf`，B. Jackowski、J. M. Nowacki，照 Knuth 的 Computer Modern）轉成的外框：2026-12-28 把字標的七個字母跟原字型逐點比過，I n k W i l d 的每一個控制點都一樣；商店圖與遊戲庫圖上的英文也是同一套（「W」的形狀比對相符）。授權是 GUST Font License（內容同 LPPL 1.3c，自由字型）：條件只管散布、修改字型檔本身，做成標誌、商用不受限；這裡沒有附字型檔。
- 墨色 `#26231f`、朱印 `#b4392a`、紙色 `#efe5cf`。
- 都是墨色畫在透明底上：深色底上看不見，Steam 遊戲庫的標誌、深色宣傳圖要另做紙底或反白的版本。
