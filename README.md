[繁體中文](README_zh-tw.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/cover-dark.png">
  <img src="docs/images/cover-light.png" alt="Stonk! Stock Trading Simulator: a candlestick chart of one seeded pump & dump run (it pumps, crashes, bounces once and drifts lower), next to how many market scenarios, courses and chart patterns the app has.">
</picture>

# Stonk! Stock Trading Simulator

<p>
  <a href="https://github.com/NatLee/stock-trading-simulation/actions/workflows/ci.yml"><img src="https://github.com/NatLee/stock-trading-simulation/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/NatLee/stock-trading-simulation/actions/workflows/deploy.yml"><img src="https://github.com/NatLee/stock-trading-simulation/actions/workflows/deploy.yml/badge.svg" alt="Deploy to GitHub Pages"></a>
  <a href="https://natlee.github.io/stock-trading-simulation/"><img src="https://img.shields.io/badge/demo-live-2a78d6" alt="Live demo"></a>
</p>

A stock trading simulator that runs entirely in your browser. A real order-matching engine sits in the middle, and three bots trade against each other and against you every 100 ms, so the price, the order book and the candles all come out of actual trades.

Around it there is a learning center with 19 courses and a practice center for chart patterns. No account, no real money, nothing to install.

**Try it:** <https://natlee.github.io/stock-trading-simulation/>

## What you can do

- **Trade against a live market.** Market and limit orders with GTC, IOC and FOK, long and short positions, P&L, commission and Taiwan's transaction tax.
- **Pick the drama.** Twelve market scenarios, from a calm, empty market to a pump and dump; some hand over to the next one by themselves.
- **Read the market.** Candles from 15 seconds to 30 minutes, moving averages, live order book depth and a rule-based analysis panel.
- **Learn.** 19 courses from candlestick basics to options, with visual charts, quizzes and progress tracking.
- **Practice.** Name the chart pattern, trade it risk-free, then rewind and review your decisions.
- **Make it feel local.** Taiwan Stock Exchange tick sizes, whole and odd lots, and red-up or green-up colors.

[Features in detail](docs/features.md) lists everything, including what each scenario looks like.

## Screenshots

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/simulation.png"><img src="docs/images/gallery/simulation.webp" alt="Main trading interface with real-time order book, candlestick chart, and trading panel" width="100%"></a>
      <br><b>Trading</b><br>Chart, order book and orders, all live
    </td>
    <td width="50%" valign="top">
      <a href="docs/simulation-settings.png"><img src="docs/images/gallery/simulation-settings.webp" alt="Market scenario configuration and bot settings" width="100%"></a>
      <br><b>Market settings</b><br>Choose a scenario, set the intensity and the fees
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/learn-center.png"><img src="docs/images/gallery/learn-center.webp" alt="Interactive learning center with 19 courses across 4 categories" width="100%"></a>
      <br><b>Learning center</b><br>19 courses in four categories
    </td>
    <td width="50%" valign="top">
      <a href="docs/k-chart-practice.png"><img src="docs/images/gallery/k-chart-practice.webp" alt="Pattern recognition practice with candlestick charts" width="100%"></a>
      <br><b>Practice center</b><br>Trade one chart pattern at a time
    </td>
  </tr>
</table>

## How the market works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/tick-loop-dark.png">
  <img src="docs/images/tick-loop-light.png" alt="One tick: a 100 ms timer runs the bots, the matching engine fills their orders and the last fill becomes the new price; trades go into the candles and your account, then the screen redraws.">
</picture>

There is no price formula: the price is the last trade. The market maker quotes a ladder around it,
the noise bot and the trend bot take those quotes, and every fill moves the price one step.
Scenarios only change the bots' settings (spread, activity, how eagerly the trend bot joins a move).

**[How the bots move the price](docs/bots.md)** explains every bot with its formulas, what each of the
twelve scenarios changes, how each one behaves over 20 seeded runs, and how the market maker manages its
inventory.

## Run it yourself

You need [Node.js](https://nodejs.org/) 22 or newer.

```bash
git clone https://github.com/NatLee/stock-trading-simulation.git
cd stock-trading-simulation
npm install
npm run dev
```

Open <http://localhost:3000>.

## Documentation

| Document | What's in it |
|---|---|
| [Features in detail](docs/features.md) | Orders, bots, the twelve scenarios, courses, practice modes, settings |
| [How the bots move the price](docs/bots.md) | Formulas, scenario presets and 20 seeded runs of each scenario |
| [Development](docs/development.md) | Scripts, headless simulation runs, project structure, tech stack |

## Contributors

- [NatLee](https://github.com/NatLee)
