English | [繁體中文](development_zh-tw.md) · [Back to the README](../README.md)

# Development

## Getting started

You need [Node.js](https://nodejs.org/) 22 or newer.

```bash
git clone https://github.com/NatLee/stock-trading-simulation.git
cd stock-trading-simulation
npm install
npm run dev
```

Open <http://localhost:3000>. To use another port: `npm run dev -- -p 8080`.

### Scripts

```bash
npm run dev          # development server
npm run build        # static site in out/ (what GitHub Pages serves)
npx serve out        # preview the built site (npm start does not work with a static export)
npm test             # unit tests (Vitest)
npm run lint         # ESLint
npm run typecheck    # TypeScript
npm run sim -- --scenario crash --seed 7   # run a scenario headless, see docs/bots.md
```

`npm run sim` prints a price sparkline and a summary for one seeded run:

<!-- generated:sim-example -->
```text
pump_dump (seed 2, 180 s)  0s pump_dump -> 15s crash -> 40s dead_cat -> 50s bear
  50.00 ▄▅▅▆▇██▇▆▆▅▅▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▅▅▄▄▄▄▄▄▄▄▃▃▃▃▂▂▂▂▂▂▂▂▂▂▂▂▂▁▁▁▁▁▁▁ 47.05
  change -5.90%  high +11.00%  low -6.00%  1 s move 0.37%  spread 0.56%  54 trades/min
```
<!-- /generated:sim-example -->

## Project structure

```
src/
├── app/                      # Next.js pages: trading (/), learn, practice
├── components/
│   ├── trading/              # Trading page: order form, order book, holdings, records
│   ├── chart/                # Canvas candlestick chart
│   ├── learn/, practice/, ai/, ui/
├── hooks/
│   ├── useMarketSimulator.ts # Runs MarketSimulation on a 100 ms timer for React
│   └── usePracticeEngine.ts  # Practice center
├── lib/
│   ├── sim/                  # MarketSimulation (one tick), seeded random + clock
│   ├── matching/             # MatchingEngine, OrderBook, CandleAggregator, tick sizes
│   ├── bots/                 # BotManager, MarketMakerBot, TrendBot, NoiseBot, scenario presets
│   ├── portfolio.ts          # What a fill does to lots, cash, fees and tax
│   └── aiAnalysis.ts         # Rule-based market analysis
├── data/                     # Course and practice content (JSON)
scripts/
├── simulate.ts               # npm run sim
└── docs/                     # Builds the cover and the figures in docs/images from seeded runs
docs/
├── features.md               # Features in detail
├── bots.md                   # How the bots move the price
├── development.md            # This page
└── images/                   # Figures (src/ holds their HTML sources)
```

## Tech stack

[Next.js](https://nextjs.org/) 16 (App Router, static export), [React](https://react.dev/) 19,
TypeScript, [Tailwind CSS](https://tailwindcss.com/) 4, [Lucide](https://lucide.dev/) icons and
[Vitest](https://vitest.dev/) for tests. CI runs lint, type-check, tests and the build on Node 22 and 24;
every push to `main` deploys to GitHub Pages.
