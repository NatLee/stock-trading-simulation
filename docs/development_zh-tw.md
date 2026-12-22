[English](development.md) | 繁體中文 · [回到 README](../README_zh-tw.md)

# 開發

## 開始使用

需要 [Node.js](https://nodejs.org/) 22 以上。

```bash
git clone https://github.com/NatLee/stock-trading-simulation.git
cd stock-trading-simulation
npm install
npm run dev
```

打開 <http://localhost:3000>。要換連接埠：`npm run dev -- -p 8080`。

### 指令

```bash
npm run dev          # 開發伺服器
npm run build        # 產生靜態網站到 out/（GitHub Pages 用的就是這個）
npx serve out        # 預覽 build 出來的網站（靜態匯出不能用 npm start）
npm test             # 單元測試（Vitest）
npm run lint         # ESLint
npm run typecheck    # TypeScript 型別檢查
npm run sim -- --scenario crash --seed 7   # 不開瀏覽器跑一個劇本，見 docs/bots_zh-tw.md
```

`npm run sim` 會印出一次固定種子執行的價格走勢和摘要：

<!-- generated:sim-example -->
```text
pump_dump (seed 2, 180 s)  0s pump_dump -> 15s crash -> 40s dead_cat -> 50s bear
  50.00 ▄▅▅▆▇██▇▆▆▅▅▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▅▅▄▄▄▄▄▄▄▄▃▃▃▃▂▂▂▂▂▂▂▂▂▂▂▂▂▁▁▁▁▁▁▁ 47.05
  change -5.90%  high +11.00%  low -6.00%  1 s move 0.37%  spread 0.56%  54 trades/min
```
<!-- /generated:sim-example -->

## 專案結構

```
src/
├── app/                      # Next.js 頁面：交易（/）、學習、練習
├── components/
│   ├── trading/              # 交易頁：下單、委託簿、持股、紀錄
│   ├── chart/                # Canvas K 線圖
│   ├── learn/, practice/, ai/, ui/
├── hooks/
│   ├── useMarketSimulator.ts # 每 100 毫秒為 React 執行一次 MarketSimulation
│   └── usePracticeEngine.ts  # 實戰練習
├── lib/
│   ├── sim/                  # MarketSimulation（一個 tick）、固定種子亂數與時鐘
│   ├── matching/             # 撮合引擎、委託簿、K 棒彙整、升降單位
│   ├── bots/                 # BotManager、三個機器人、劇本設定
│   ├── portfolio.ts          # 一筆成交對持股、現金、手續費、稅的影響
│   └── aiAnalysis.ts         # 規則式市場分析
├── data/                     # 課程與練習資料（JSON）
scripts/
├── simulate.ts               # npm run sim
└── docs/                     # 用固定種子跑引擎，產生封面和 docs/images 裡的圖
docs/
├── features_zh-tw.md         # 功能說明
├── bots_zh-tw.md             # 機器人怎麼讓價格動起來
├── development_zh-tw.md      # 這一頁
└── images/                   # 圖片（src/ 是它們的 HTML 原始檔）
```

## 技術

[Next.js](https://nextjs.org/) 16（App Router、靜態匯出）、[React](https://react.dev/) 19、TypeScript、[Tailwind CSS](https://tailwindcss.com/) 4、[Lucide](https://lucide.dev/) 圖示，測試用 [Vitest](https://vitest.dev/)。CI 在 Node 22 和 24 上跑 lint、型別檢查、測試和 build；每次推到 `main` 都會部署到 GitHub Pages。
