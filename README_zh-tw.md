[English](README.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/cover-zh-dark.png">
  <img src="docs/images/cover-zh-light.png" alt="Stonk! 股票交易模擬器：一次固定種子的拉高出貨走勢 K 線圖（先拉高、崩盤、反彈一次，再一路走低），旁邊是 App 裡市場劇本、課程和 K 線型態練習的數量。">
</picture>

# Stonk! 股票交易模擬器

<p>
  <a href="https://github.com/NatLee/stock-trading-simulation/actions/workflows/ci.yml"><img src="https://github.com/NatLee/stock-trading-simulation/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/NatLee/stock-trading-simulation/actions/workflows/deploy.yml"><img src="https://github.com/NatLee/stock-trading-simulation/actions/workflows/deploy.yml/badge.svg" alt="部署到 GitHub Pages"></a>
  <a href="https://natlee.github.io/stock-trading-simulation/"><img src="https://img.shields.io/badge/demo-live-2a78d6" alt="線上試玩"></a>
</p>

一個完全在瀏覽器裡執行的股票交易模擬器。中間是一個真的撮合引擎，三個機器人每 100 毫秒互相交易，也跟你交易，所以價格、委託簿和 K 線都是真實成交出來的。

另外還有 19 堂課的學習中心，以及練習 K 線型態的實戰練習。不用註冊、不用真的錢，也不用安裝。

**線上試玩：** <https://natlee.github.io/stock-trading-simulation/>

## 可以做什麼

- **跟會動的市場交易**：市價單和限價單，支援 GTC、IOC、FOK；可以做多做空，損益計入手續費和證交稅。
- **挑一齣戲**：12 種市場劇本，從冷清沒人的市場到拉高出貨，有些還會自己接到下一齣。
- **看懂盤面**：15 秒到 30 分鐘的 K 線、均線、即時委託簿，加上規則式的市場分析面板。
- **學習**：19 堂課，從 K 線基礎到選擇權，有圖解、互動測驗和學習進度。
- **練習**：先認出型態，再拿它來交易，最後一根一根回放檢討。
- **照台股的習慣**：台股升降單位、整股與零股，也可以切換紅漲綠跌或綠漲紅跌。

完整清單和每種劇本的走勢，見[功能說明](docs/features_zh-tw.md)。

## 畫面

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/simulation.png"><img src="docs/images/gallery/simulation.webp" alt="主交易介面，包含即時委託簿、K 線圖表與交易面板" width="100%"></a>
      <br><b>交易</b><br>K 線、委託簿和下單，全部即時
    </td>
    <td width="50%" valign="top">
      <a href="docs/simulation-settings.png"><img src="docs/images/gallery/simulation-settings.webp" alt="市場情境與機器人設定" width="100%"></a>
      <br><b>市場設定</b><br>選劇本，調熱絡度和手續費
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/learn-center.png"><img src="docs/images/gallery/learn-center.webp" alt="19 堂課、4 個類別的學習中心" width="100%"></a>
      <br><b>學習中心</b><br>4 個類別，共 19 堂課
    </td>
    <td width="50%" valign="top">
      <a href="docs/k-chart-practice.png"><img src="docs/images/gallery/k-chart-practice.webp" alt="K 線型態辨識練習" width="100%"></a>
      <br><b>實戰練習</b><br>一次練一種 K 線型態
    </td>
  </tr>
</table>

## 市場怎麼運作

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/tick-loop-zh-dark.png">
  <img src="docs/images/tick-loop-zh-light.png" alt="一個 tick：每 100 毫秒的計時器讓機器人下單，撮合引擎成交，最後一筆成交價變成新現價；成交進入 K 棒和你的帳戶，畫面再更新。">
</picture>

沒有價格公式，價格就是最後一筆成交價。造市機器人圍著現價掛出一排報價，雜訊機器人和趨勢機器人來吃這些報價，每成交一次價格就走一步。劇本只是換掉機器人的參數（價差、活躍程度、趨勢機器人多快跟進）。

**[機器人怎麼讓價格動起來](docs/bots_zh-tw.md)** 用公式說明每個機器人、12 種劇本各改了什麼、每個劇本 20 次固定種子執行的結果，以及造市機器人怎麼管理庫存。

## 自己執行

需要 [Node.js](https://nodejs.org/) 22 以上。

```bash
git clone https://github.com/NatLee/stock-trading-simulation.git
cd stock-trading-simulation
npm install
npm run dev
```

打開 <http://localhost:3000>。

## 文件

| 文件 | 內容 |
|---|---|
| [功能說明](docs/features_zh-tw.md) | 下單、機器人、12 種劇本、課程、練習模式、設定 |
| [機器人怎麼讓價格動起來](docs/bots_zh-tw.md) | 公式、劇本設定，以及每種劇本 20 次固定種子執行的結果 |
| [開發](docs/development_zh-tw.md) | 指令、不開瀏覽器跑模擬、專案結構、技術 |

## 貢獻者

- [NatLee](https://github.com/NatLee)
