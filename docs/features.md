English | [繁體中文](features_zh-tw.md) · [Back to the README](../README.md)

# Features in detail

## Trading simulation

![Trading Simulation](simulation.png)
*Main trading interface with real-time order book, candlestick chart, and trading panel*

- **Matching engine**: price-time priority, fills at the resting order's price, partial fills
- **Order types**: market and limit orders
- **Order conditions**: GTC (Good Till Cancel), IOC (Immediate Or Cancel), FOK (Fill Or Kill)
- **Order book**: live bid/ask depth, with bot orders shown or hidden
- **Candlestick charts**: 15 s, 1 m, 5 m and 30 m, with moving averages and volume
- **24 h statistics**: high, low, volume and change
- **Holdings**: lot-by-lot positions (long and short) with P&L, commission and Taiwan's transaction tax
  (day-trade rate included)
- **Trade history**: every fill of your orders

![Simulation Settings](simulation-settings.png)
*Market scenario configuration and bot settings*

## Bot-driven market

- **Market maker**: re-quotes a ladder of 12 levels on each side around the last price, and shifts it
  down when it holds too much stock (up when it is short)
- **Trend bot**: follows the last second's momentum, with a lean set by the scenario
- **Noise bot**: random 1–2 lot orders, market or limit, like a crowd of small traders

**Twelve scenarios**: 強勢多頭 Bull, 弱勢空頭 Bear, 盤整 Sideways, 劇烈震盪 Volatile, 冷清 Calm,
盤整突破 Breakout, 恐慌崩盤 Crash, 主力吸籌 Accumulation, 主力出貨 Distribution, 拉高出貨 Pump & dump,
死貓反彈 Dead cat bounce and 盤整待變 Squeeze. Each one is the defaults plus a small preset, tuned with
seeded runs so it does what its name says: bull rises, a crash is a clear fall, pump & dump pumps and then
dumps. Five of them hand over to the next one by themselves (pump & dump → crash → dead cat bounce → bear,
squeeze → breakout → bull).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/scenarios-dark.png">
  <img src="images/scenarios-light.png" alt="Twelve small charts, one per scenario, 20 seeded runs of 3 minutes each with their median: bull rises, bear and crash fall, pump & dump rises and then drops, calm is flat.">
</picture>

## Learning center

19 courses across 4 categories:

| Category | Courses |
|----------|---------|
| **Beginner** | Trading Basics, Candlestick Charts, Technical Indicators, Fundamental Analysis |
| **Intermediate** | Trading Strategies, Risk Management, Chart Patterns, Trading Psychology |
| **Advanced** | Day Trading, Market Microstructure, Trading Scenarios, Stock Picking, Options, Sector Analysis |
| **Investment** | ETF Investing, Dividend Investing, Portfolio Management, US Stocks, Taiwan vs US Markets |

Interactive quizzes, visual charts and progress tracking.

![Learning Center](learn-center.png)
*Interactive learning center with 19 courses across 4 categories*

![Learning Sub Page](learn-sub-page.png)
*Detailed course content with visual charts and interactive quizzes*

## Practice center

- **Pattern recognition**: a quiz on chart patterns (head & shoulders, wedges, triangles, …)
- **Trading practice**: trade a specific pattern or a random one, risk-free
- **Rewind & replay**: step through the candles again and review your decisions

The practice charts are hand-made candle sequences (`src/data/practice/scenarios/*.json`), not the bot
market.

![K-Chart Practice](k-chart-practice.png)
*Pattern recognition practice with candlestick charts*

![Guess Practice](guess-practice.png)
*Interactive quiz mode for identifying chart patterns*

## Market analysis

A rule-based "AI" panel reads the live market: trend direction and strength, order book pressure,
RSI-style momentum and candle patterns, each with a confidence score.

## Also

- Taiwan Stock Exchange tick sizes
- Color theme toggle: Asian (red = up) or Western (green = up)
- Whole-lot and odd-lot modes
- Configurable commission, minimum fee and tax rates
- Market intensity slider
