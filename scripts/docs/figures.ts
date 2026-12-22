// Builds the README cover and the figures and tables of docs/bots.md (and the
// Chinese versions) from the bot config, the app's data and seeded runs of the real engine.
//
//   npx tsx scripts/docs/figures.ts   -> docs/images/src/*.html + figures.json, and the
//                                        generated tables inside docs/bots*.md
//   node scripts/docs/render.mjs      -> screenshots the pages (light/dark, en/zh) into docs/images/
//
// Nothing here is typed in by hand: change a preset or a default, run both, and
// the docs follow.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runScenario, summarize, peakInventory, withMarketMakerDefaults, formatRun, ALL_SCENARIOS, ScenarioSummary } from '../lib/scenarioRun';
import { MatchingEngine } from '../../src/lib/matching/MatchingEngine';
import { PriceStep } from '../../src/lib/matching/PriceStep';
import { BASE_CANDLE_MS, CandleData, aggregateCandles } from '../../src/lib/matching/CandleAggregator';
import { MarketMakerBot } from '../../src/lib/bots/MarketMakerBot';
import {
    DEFAULT_BOT_MANAGER_CONFIG, DEFAULT_MARKET_MAKER_CONFIG, DEFAULT_NOISE_BOT_CONFIG,
    SCENARIO_LABELS, SCENARIO_LIFECYCLE, SHARES_PER_LOT, resolveBotConfig, effectiveInterval,
} from '../../src/lib/bots/types';
import { OrderBookSnapshot, MarketScenario, Trade } from '../../src/lib/matching/types';
import { deterministicEnv, SIM_TICK_MS } from '../../src/lib/sim/env';
import { CONFIG } from '../../src/constants/config';
import { DEFAULT_CONFIG as DEFAULT_CHART_CONFIG, calculateMA } from '../../src/components/chart/utils';
import { COURSES_DATA } from '../../src/data/learn';
import { getAvailablePatterns } from '../../src/data/practice';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const OUT = ROOT + 'docs/images/src/';
const DOCS = { en: ROOT + 'docs/bots.md', zh: ROOT + 'docs/bots_zh-tw.md' };
/** The other pages that show the `npm run sim` example */
const DEVELOPMENT_DOCS = [ROOT + 'docs/development.md', ROOT + 'docs/development_zh-tw.md'];
/** The `npm run sim` example shown in the docs, and the run on the cover */
const SIM_EXAMPLE = { scenario: 'pump_dump' as MarketScenario, seed: 2 };

/** Every figure is laid out for this page width (CSS px); render.mjs reads it from figures.json */
const PAGE_WIDTH = 960;
/** What the docs runs look like: seeds 1 … SEEDS, SECONDS each, automatic switches on */
const SEEDS = 20;
const SECONDS = 180;
/** Fewer seeds for the inventory what-if (it runs everything twice) */
const INVENTORY_SEEDS = 10;

const mm = DEFAULT_MARKET_MAKER_CONFIG;
const noise = DEFAULT_NOISE_BOT_CONFIG;
/** The market maker's levels a side at intensity 1 */
const MM_LEVELS = mm.depth + Math.floor(1 * mm.depthPerIntensity);
const pctOf = (fraction: number) => +(fraction * 100).toFixed(3);
/** Bot sizes are floor(min + U × (max − min)), so the top of the range never comes up */
const sizeSpan = ([min, max]: [number, number], dash: string) => (max - 1 > min ? `${min}${dash}${max - 1}` : `${min}`);
/** A bot acts on the first tick after its interval: round the pace up to whole ticks */
const paceMs = (interval: number) => Math.ceil(interval / SIM_TICK_MS) * SIM_TICK_MS;

// ---------------------------------------------------------------- page shell

/** Shared tokens: GitHub-like surfaces, categorical slots 1 and 2 (validated for both surfaces) */
const BASE_CSS = `
:root {
  --bg: #ffffff; --bg2: #f6f8fa; --ink: #1f2328; --muted: #59636e; --line: #d1d9e0; --grid: #eaeef2;
  --s1: #2a78d6; --s2: #eb6834; --up: #1a7f37; --down: #cf222e;
}
.dark {
  --bg: #0d1117; --bg2: #151b23; --ink: #f0f6fc; --muted: #9198a1; --line: #3d444d; --grid: #21262d;
  --s1: #3987e5; --s2: #d95926; --up: #3fb950; --down: #f85149;
}
* { box-sizing: border-box; }
html, body { margin: 0; background: transparent; }
body { font-family: Inter, "Segoe UI", "Microsoft JhengHei", "Noto Sans TC", sans-serif; color: var(--ink); }
.frame { position: relative; border-radius: 22px; overflow: hidden; border: 1px solid var(--line); background: var(--bg); padding: 26px 28px 22px; }
h1 { margin: 0; font-size: 22px; font-weight: 750; letter-spacing: -0.02em; }
.sub { margin: 6px 0 0; font-size: 13.5px; color: var(--muted); line-height: 1.45; }
.mono { font-family: "JetBrains Mono", Consolas, monospace; }
.legend { display: flex; gap: 18px; font-size: 13px; color: var(--muted); margin-top: 12px; }
.legend span { display: inline-flex; align-items: center; gap: 7px; }
.legend i { width: 18px; height: 3px; border-radius: 2px; display: inline-block; }
svg text { font-family: Inter, "Segoe UI", "Microsoft JhengHei", sans-serif; }
.foot { margin-top: 12px; font-size: 11.5px; color: var(--muted); }
`;

/** `#dark` picks the dark tokens; `#zh` swaps every [data-zh] text (once the page has loaded) */
const SWITCH_JS = `
const flags = location.hash.slice(1).split(',');
if (flags.includes('dark')) document.documentElement.className = 'dark';
if (flags.includes('zh')) document.addEventListener('DOMContentLoaded', () => {
  document.documentElement.lang = 'zh-Hant';
  for (const el of document.querySelectorAll('[data-zh]')) el.textContent = el.getAttribute('data-zh');
});`;

function page(title: string, body: string, comment: string): string {
    return `<!doctype html>
<!--
  ${comment}
  Generated by scripts/docs/figures.ts from the bot config and seeded runs of the real engine; do not edit by hand.
  Rendered by scripts/docs/render.mjs (headless Edge/Chrome, #dark, #zh or #dark,zh).
-->
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=block" rel="stylesheet">
<style>${BASE_CSS}
body { width: ${PAGE_WIDTH}px; }
</style>
</head>
<body>
<script>${SWITCH_JS}</script>
${body}
</body>
</html>
`;
}

/** SVG text with an English default and a Chinese alternative */
function t(en: string, zh: string, attrs = ''): string {
    return `<tspan ${attrs} data-zh="${esc(zh)}">${esc(en)}</tspan>`;
}
function h(tag: string, en: string, zh: string, attrs = ''): string {
    return `<${tag} ${attrs} data-zh="${esc(zh)}">${esc(en)}</${tag}>`;
}
function esc(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
const fmtPct = (v: number, digits = 1) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(digits)}%`;

function path(points: [number, number][]): string {
    return points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
}

// ---------------------------------------------------------------- figure: one tick (template + config)

function tickLoopPage(): string {
    const values: Record<string, string | number> = {
        tickMs: SIM_TICK_MS,
        mmRefreshMs: mm.refreshInterval,
        mmLevels: MM_LEVELS,
        mmSpreadPct: pctOf(mm.spreadPercent),
        noiseEveryS: noise.tradeInterval / 1000,
        noiseLots: sizeSpan(noise.sizeRange, '–'),
        noiseLotsZh: sizeSpan(noise.sizeRange, '～'),
        noiseMarketPct: pctOf(noise.marketOrderProbability),
        noiseBandPct: pctOf(noise.limitBand),
        reactionS: DEFAULT_BOT_MANAGER_CONFIG.reactionDelay / 1000,
        baseCandleS: BASE_CANDLE_MS / 1000,
        bookLevels: CONFIG.ORDER_BOOK_DEPTH,
    };
    const template = readFileSync(ROOT + 'scripts/docs/templates/tick-loop.html', 'utf8');
    return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
        if (!(key in values)) throw new Error(`tick-loop template: no value for {{${key}}}`);
        return String(values[key]);
    });
}

// ---------------------------------------------------------------- figure: twelve scenarios, twenty seeds

function scenariosFigure(): string {
    const RANGE = 25; // ±25 %, one scale for every panel
    const cols = 4;
    const W = PAGE_WIDTH - 56;
    const gap = 14;
    const pw = (W - gap * (cols - 1)) / cols;
    const ph = 150;
    const pad = { l: 34, r: 50, t: 30, b: 22 };
    const rows = Math.ceil(ALL_SCENARIOS.length / cols);

    const panels = ALL_SCENARIOS.map((scenario, idx) => {
        const runs = Array.from({ length: SEEDS }, (_, i) => runScenario({ scenario, seed: i + 1, seconds: SECONDS }));
        const series = runs.map(run => run.prices.map(p => (p / run.prices[0] - 1) * 100));
        const median = series[0].map((_, s) => {
            const v = series.map(xs => xs[s]).sort((a, b) => a - b);
            return (v[Math.floor((v.length - 1) / 2)] + v[Math.ceil((v.length - 1) / 2)]) / 2;
        });
        const up = series.filter(xs => xs[xs.length - 1] > 0).length;
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const iw = pw - pad.l - pad.r;
        const ih = ph - pad.t - pad.b;
        const X = (s: number) => pad.l + (s / SECONDS) * iw;
        const Y = (pct: number) => pad.t + ih / 2 - (Math.max(-RANGE, Math.min(RANGE, pct)) / RANGE) * (ih / 2);
        const name = SCENARIO_LABELS[scenario];
        const ticks = [-20, -10, 0, 10, 20];

        const grid = ticks.map(v => `<line x1="${pad.l}" x2="${pad.l + iw}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--${v === 0 ? 'line' : 'grid'})" ${v === 0 ? '' : 'stroke-dasharray="3 4"'}/>`).join('');
        const yLabels = col === 0 ? [-20, 0, 20].map(v => `<text x="${pad.l - 6}" y="${Y(v) + 3.5}" font-size="10" fill="var(--muted)" text-anchor="end">${v > 0 ? '+' : ''}${v}%</text>`).join('') : '';
        const xLabels = row === rows - 1 ? [0, 60, 120, 180].map(s => `<text x="${X(s)}" y="${ph - 6}" font-size="10" fill="var(--muted)" text-anchor="middle">${s}s</text>`).join('') : '';
        const switches = runs[0].phases.slice(1).map(([s, sc], k) => `
          <line x1="${X(s)}" x2="${X(s)}" y1="${pad.t - 2}" y2="${pad.t + ih}" stroke="var(--muted)" stroke-width="1" stroke-dasharray="2 3"/>
          <text x="${X(s) + 3}" y="${pad.t + 9 + k * 11}" font-size="9.5" fill="var(--muted)">${t('→ ' + SCENARIO_LABELS[sc].en, '→ ' + SCENARIO_LABELS[sc].zh)}</text>`).join('');
        const lines = series.map(xs => `<path d="${path(xs.map((v, s) => [X(s), Y(v)]))}" fill="none" stroke="var(--s1)" stroke-opacity="0.22" stroke-width="1"/>`).join('');
        const med = median.map((v, s) => [X(s), Y(v)] as [number, number]);
        const last = med[med.length - 1];

        return `<g transform="translate(${col * (pw + gap)},${row * (ph + gap)})">
          <rect x="0.5" y="0.5" width="${pw - 1}" height="${ph - 1}" rx="12" fill="var(--bg2)" stroke="var(--line)"/>
          <text x="12" y="19" font-size="13" font-weight="700" fill="var(--ink)">${t(name.en, name.zh)}</text>
          <text x="${pw - 12}" y="19" font-size="10.5" fill="var(--muted)" text-anchor="end">${t(`${up}/${SEEDS} up`, `${up}/${SEEDS} 收高`)}</text>
          ${grid}${yLabels}${xLabels}${switches}${lines}
          <path d="${path(med)}" fill="none" stroke="var(--s1)" stroke-width="2.2" stroke-linejoin="round"/>
          <text x="${last[0] + 5}" y="${last[1] + 3.5}" font-size="10.5" font-weight="700" fill="var(--ink)">${fmtPct(median[median.length - 1])}</text>
        </g>`;
    }).join('');

    const svgH = rows * ph + (rows - 1) * gap;
    const body = `<div class="frame">
  ${h('h1', 'The twelve scenarios, twenty seeds each', '12 種劇本，各跑 20 個亂數種子')}
  ${h('p', `Last price vs. the start over ${SECONDS / 60} minutes, one ${SIM_TICK_MS} ms tick at a time. Thin lines: seeds 1–${SEEDS}; bold: the median. One ±${RANGE}% scale for every panel, so the sizes compare directly. Dotted lines: the page switching to the next scenario by itself.`,
        `相對起點的漲跌，每次跑 ${SECONDS / 60} 分鐘、每 ${SIM_TICK_MS} 毫秒一個 tick。細線是種子 1～${SEEDS}，粗線是中位數。每張小圖都用同一個 ±${RANGE}% 刻度，可以直接比大小。虛線：頁面自動切到下一個劇本。`, 'class="sub"')}
  <svg width="${W}" height="${svgH}" viewBox="0 0 ${W} ${svgH}" style="margin-top:16px;display:block">${panels}</svg>
  ${h('div', 'Generated with scripts/docs/figures.ts from seeded runs of MarketSimulation (the same code the app runs).',
        '由 scripts/docs/figures.ts 用固定種子跑 MarketSimulation 產生（和 App 跑的是同一套程式）。', 'class="foot"')}
</div>`;
    return page('Scenarios', body, `Twelve scenarios, ${SEEDS} seeds each.`);
}

// ---------------------------------------------------------------- figure: the ladder

/** The noise bot's market buy in the ladder figure, in lots */
const LADDER_BUY_LOTS = 2;

interface LadderStep { book: OrderBookSnapshot; last: number; taken?: number }

function ladderData(): LadderStep[] {
    const env = deterministicEnv(4, Date.UTC(2026, 10, 3, 1, 0, 0));
    const engine = new MatchingEngine(CONFIG.BASE_PRICE, env);
    const maker = new MarketMakerBot({ ...mm, intensity: 1 }, env);
    const quote = (price: number) => {
        engine.cancelOrdersBySource('bot');
        for (const q of maker.generateQuotes(price, 1, 1)) {
            // BotManager.processOrders at intensity 1: lots × SHARES_PER_LOT shares
            engine.submitOrder(q.side, 'limit', Math.max(1, Math.round(q.quantity)) * SHARES_PER_LOT, q.price, 'bot');
        }
    };
    const steps: LadderStep[] = [];
    quote(CONFIG.BASE_PRICE);
    steps.push({ book: engine.getOrderBookSnapshot(5), last: engine.getLastPrice() });
    const bestAsk = engine.getOrderBookSnapshot(1).bestAsk!;
    engine.submitOrder('buy', 'market', LADDER_BUY_LOTS * SHARES_PER_LOT, null, 'bot', 'IOC'); // a noise bot's market buy
    steps.push({ book: engine.getOrderBookSnapshot(5), last: engine.getLastPrice(), taken: bestAsk });
    quote(engine.getLastPrice());
    steps.push({ book: engine.getOrderBookSnapshot(5), last: engine.getLastPrice() });
    return steps;
}

function ladderFigure(): string {
    const steps = ladderData();
    const W = PAGE_WIDTH - 56;
    const gap = 16;
    const cw = (W - 2 * gap) / 3;
    const rowH = 21;
    const top = 86;
    const maxQty = Math.max(...steps.flatMap(s => [...s.book.asks, ...s.book.bids].map(l => l.quantity)));
    const spread = pctOf(mm.spreadPercent);
    const step = pctOf(mm.levelStepPercent);
    const refreshS = mm.refreshInterval / 1000;
    const titles = [
        { en: '1 · Quotes around the last price', zh: '1 · 圍著現價掛出報價', en2: `${MM_LEVELS} levels a side: ${spread}% away, then ${step}% apart`, zh2: `每邊 ${MM_LEVELS} 層：離現價 ${spread}%，之後每層再隔 ${step}%` },
        { en: '2 · Someone takes the best ask', zh: '2 · 有人吃掉最低賣價', en2: `A noise bot market-buys ${LADDER_BUY_LOTS} lots: it fills at the ask`, zh2: `雜訊機器人市價買 ${LADDER_BUY_LOTS} 張：以賣一價成交` },
        { en: '3 · Next re-quote follows', zh: '3 · 下一次重掛跟著走', en2: `Within ${refreshS} s it rebuilds around the new price`, zh2: `${refreshS} 秒內整排報價改圍著新現價重掛` },
    ];
    const rowsUsed = Math.max(...steps.map(st => st.book.asks.length + st.book.bids.length + 1));
    const boxH = top + rowsUsed * rowH + 22;

    let svg = '';
    steps.forEach((st, i) => {
        const x0 = i * (cw + gap);
        const asks = [...st.book.asks].reverse(); // highest first, best ask at the bottom
        const priceX = 70;
        const barX = 84;
        const barW = cw - barX - 64;
        let y = top;
        const levelRow = (l: { price: number; quantity: number }, side: 'ask' | 'bid', highlight: boolean) => {
            const w = Math.max(2, (l.quantity / maxQty) * barW);
            const color = side === 'ask' ? 'var(--down)' : 'var(--up)';
            const row = `<g>
              ${highlight ? `<rect x="6" y="${y - 14}" width="${cw - 12}" height="${rowH - 2}" rx="6" fill="none" stroke="var(--s2)" stroke-width="1.6" stroke-dasharray="4 3"/>` : ''}
              <text x="${priceX}" y="${y}" font-size="12.5" text-anchor="end" fill="var(--ink)" class="mono" font-weight="${highlight ? 700 : 500}">${l.price.toFixed(2)}</text>
              <rect x="${barX}" y="${y - 10}" width="${w}" height="12" rx="3" fill="${color}" fill-opacity="0.28"/>
              <rect x="${barX}" y="${y - 10}" width="3" height="12" rx="1.5" fill="${color}"/>
              <text x="${barX + w + 6}" y="${y}" font-size="11" fill="var(--muted)" class="mono">${(l.quantity / SHARES_PER_LOT).toFixed(0)}${t(' lots', ' 張')}</text>
              ${highlight ? `<text x="${cw - 16}" y="${y}" font-size="11" font-weight="700" fill="var(--s2)" text-anchor="end">${t(`−${LADDER_BUY_LOTS} lots`, `−${LADDER_BUY_LOTS} 張`)}</text>` : ''}
            </g>`;
            y += rowH;
            return row;
        };
        let rows = asks.map(l => levelRow(l, 'ask', l.price === st.taken)).join('');
        const lastY = y - 4;
        rows += `<line x1="8" x2="${cw - 8}" y1="${lastY}" y2="${lastY}" stroke="var(--s1)" stroke-width="2" stroke-dasharray="6 4"/>
                 <rect x="${cw - 112}" y="${lastY - 11}" width="104" height="21" rx="10.5" fill="var(--s1)"/>
                 <text x="${cw - 60}" y="${lastY + 4}" font-size="11.5" font-weight="700" fill="#fff" text-anchor="middle">${t('last ', '現價 ')}${st.last.toFixed(2)}</text>`;
        y += rowH - 2;
        rows += st.book.bids.map(l => levelRow(l, 'bid', false)).join('');

        svg += `<g transform="translate(${x0},0)">
          <rect x="0.5" y="0.5" width="${cw - 1}" height="${boxH}" rx="14" fill="var(--bg2)" stroke="var(--line)"/>
          <text x="14" y="24" font-size="13.5" font-weight="700" fill="var(--ink)">${t(titles[i].en, titles[i].zh)}</text>
          <text x="14" y="42" font-size="11" fill="var(--muted)">${t(titles[i].en2, titles[i].zh2)}</text>
          <text x="14" y="${top - 24}" font-size="10" fill="var(--muted)" letter-spacing="0.08em">${t('ASKS (SELL)', '賣方掛單')}</text>
          ${rows}
          <text x="14" y="${boxH - 12}" font-size="10" fill="var(--muted)" letter-spacing="0.08em">${t('BIDS (BUY)', '買方掛單')}</text>
          <text x="${cw - 14}" y="${boxH - 12}" font-size="10.5" fill="var(--muted)" text-anchor="end">${t('spread ', '價差 ')}${(st.book.bestAsk! - st.book.bestBid!).toFixed(2)}</text>
        </g>`;
    });

    const below = PriceStep.getTickSize(CONFIG.BASE_PRICE - 1);
    const at = PriceStep.getTickSize(CONFIG.BASE_PRICE);
    const html = `<div class="frame">
  ${h('h1', 'How a price moves one step', '價格怎麼走一步')}
  ${h('p', 'The price is simply the last trade. The market maker never trades on its own; it waits around the last price. Each time someone takes one of its quotes, the last price jumps to that quote, and the next re-quote centres on it. Real numbers from the engine, 5 levels shown per side.',
        '價格就是最後一筆成交價。造市機器人自己不會主動成交，只是圍著現價掛單等人來吃。每當有人吃掉它的報價，現價就跳到那個價位，下一次重掛就改圍著新現價。數字都是引擎實際算出來的，每邊只畫 5 層。', 'class="sub"')}
  <svg width="${W}" height="${boxH + 2}" viewBox="0 0 ${W} ${boxH + 2}" style="margin-top:16px;display:block">${svg}</svg>
  ${h('div', `Several of the ${MM_LEVELS} levels round to the same tick, so some prices hold several quotes and the walls get thick. Ticks follow the TWSE table: ${below} below ${CONFIG.BASE_PRICE}, ${at} from ${CONFIG.BASE_PRICE}, which is why bids step by ${below} and asks by ${at} here.`,
        `${MM_LEVELS} 層裡有好幾層會進位到同一個價位，所以有些價位疊了好幾張單，掛單牆很厚。升降單位照台股：${CONFIG.BASE_PRICE} 元以下每檔 ${below}，${CONFIG.BASE_PRICE} 元起每檔 ${at}，所以這裡買方每檔差 ${below}、賣方每檔差 ${at}。`, 'class="foot"')}
</div>`;
    return page('Ladder', html, 'Market maker ladder before/after one market buy (seeded).');
}

// ---------------------------------------------------------------- figure: the cover

/** 2:1 like GitHub's social preview (1280×640); render.mjs shoots it at 2× (1920×960) */
const COVER_HEIGHT = PAGE_WIDTH / 2;

/** One fill as a one-trade candle, so aggregateCandles buckets fills the way the app buckets candles */
const fillCandle = (f: Trade, start: number): CandleData => ({
    open: f.price, high: f.price, low: f.price, close: f.price, volume: f.quantity, timestamp: f.timestamp - start, tradeCount: 1,
});

/** 1, 2, 2.5 or 5 times a power of ten: the smallest such step of at least `raw` */
function niceStep(raw: number): number {
    const power = 10 ** Math.floor(Math.log10(raw));
    return [1, 2, 2.5, 5, 10].map(m => m * power).find(v => v >= raw)!;
}

/** The docs' `npm run sim` run as the app would chart it: as many candles as the chart shows by default */
function coverChart(w: number, h: number): string {
    const run = runScenario({ ...SIM_EXAMPLE, seconds: SECONDS });
    const candleMs = (SECONDS * 1000) / CONFIG.DEFAULT_VIEW_COUNT;
    const candles = aggregateCandles(run.fills.map(f => fillCandle(f, run.start)), candleMs);
    const closes = candles.map(c => c.close);
    const p0 = run.prices[0];
    const last = run.prices[run.prices.length - 1];

    const head = 58;
    const foot = 40;
    const pad = { l: 16, r: 58 };
    const plotW = w - pad.l - pad.r;
    const volH = 42;
    const priceTop = head + 22;
    const priceH = h - priceTop - foot - volH - 14;
    const volTop = priceTop + priceH + 14;
    const slot = plotW / CONFIG.DEFAULT_VIEW_COUNT;
    const X = (index: number) => pad.l + (index + 0.5) * slot;
    const lo = Math.min(...candles.map(c => c.low));
    const hi = Math.max(...candles.map(c => c.high));
    const Y = (p: number) => priceTop + (1 - (p - lo) / (hi - lo)) * priceH;
    const maxVol = Math.max(...candles.map(c => c.volume));
    const up = (c: CandleData) => c.close >= c.open;

    const lastY = Y(last);
    // Round prices for the axis, at most four; a label the last-price tag would cover is left out
    const step = niceStep((hi - lo) / 4);
    const ticks = Array.from({ length: Math.floor(hi / step) - Math.ceil(lo / step) + 1 }, (_, k) => (Math.ceil(lo / step) + k) * step);
    const gridLines = ticks.map(p => `
      <line x1="${pad.l}" x2="${pad.l + plotW}" y1="${Y(p)}" y2="${Y(p)}" stroke="var(--grid)" stroke-dasharray="3 4"/>
      ${Math.abs(Y(p) - lastY) < 16 ? '' : `<text x="${w - pad.r + 8}" y="${Y(p) + 3.5}" font-size="10" fill="var(--muted)" class="mono">${p.toFixed(2)}</text>`}`).join('');
    const body = candles.map(c => {
        const i = c.timestamp / candleMs;
        const color = up(c) ? 'var(--up)' : 'var(--down)';
        const top = Y(Math.max(c.open, c.close));
        const bodyH = Math.max(2, Math.abs(Y(c.open) - Y(c.close)));
        const vh = (c.volume / maxVol) * volH;
        return `<line x1="${X(i)}" x2="${X(i)}" y1="${Y(c.high)}" y2="${Y(c.low)}" stroke="${color}" stroke-width="1.2"/>
      <rect x="${X(i) - slot * 0.34}" y="${top}" width="${slot * 0.68}" height="${bodyH}" rx="1" fill="${color}"/>
      <rect x="${X(i) - slot * 0.34}" y="${volTop + volH - vh}" width="${slot * 0.68}" height="${vh}" fill="${color}" fill-opacity="0.35"/>`;
    }).join('');
    const ma = DEFAULT_CHART_CONFIG.maPeriods.map((period, k) => {
        const points = calculateMA(closes, period).flatMap((v, i) => (v === null ? [] : [[X(candles[i].timestamp / candleMs), Y(v)] as [number, number]]));
        return `<path d="${path(points)}" fill="none" stroke="var(--s${k + 1})" stroke-width="1.7" stroke-linejoin="round"/>`;
    }).join('');
    const maLegend = DEFAULT_CHART_CONFIG.maPeriods.map((period, k) => `<tspan fill="var(--s${k + 1})" dx="${k ? 10 : 0}">MA${period}</tspan>`).join('');
    const lastLine = `<line x1="${pad.l}" x2="${w - pad.r}" y1="${lastY}" y2="${lastY}" stroke="var(--s1)" stroke-width="1.2" stroke-dasharray="5 4"/>
      <rect x="${w - pad.r + 3}" y="${lastY - 10}" width="${pad.r - 9}" height="20" rx="5" fill="var(--s1)"/>
      <text x="${w - pad.r + 3 + (pad.r - 9) / 2}" y="${lastY + 4}" font-size="10.5" font-weight="700" fill="#fff" text-anchor="middle" class="mono">${last.toFixed(2)}</text>`;

    // The scenario switches the page made by itself, numbered at the top of each phase
    const phaseX = (second: number) => pad.l + ((second * 1000) / candleMs) * slot;
    const phaseMarks = run.phases.map(([second], k) => {
        const next = run.phases[k + 1]?.[0] ?? SECONDS;
        const cx = (phaseX(second) + phaseX(next)) / 2;
        return `${k ? `<line x1="${phaseX(second)}" x2="${phaseX(second)}" y1="${priceTop - 14}" y2="${volTop + volH}" stroke="var(--muted)" stroke-opacity="0.7" stroke-dasharray="2 3"/>` : ''}
      <circle cx="${cx}" cy="${priceTop - 8}" r="7.5" fill="var(--bg)" stroke="var(--muted)"/>
      <text x="${cx}" y="${priceTop - 4.5}" font-size="9.5" font-weight="700" fill="var(--ink)" text-anchor="middle">${k + 1}</text>`;
    }).join('');
    const phaseLegend = run.phases.map(([, sc], k) => `${k ? '<tspan fill="var(--muted)"> → </tspan>' : ''}<tspan font-weight="700">${k + 1}</tspan> ${t(SCENARIO_LABELS[sc].en, SCENARIO_LABELS[sc].zh)}`).join('');

    const change = (last / p0 - 1) * 100;
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block">
      <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="16" fill="var(--bg2)" stroke="var(--line)"/>
      <text x="${pad.l + 2}" y="36" font-size="17" font-weight="800" fill="var(--ink)">${CONFIG.DEFAULT_SYMBOL}<tspan font-size="12" font-weight="500" fill="var(--muted)" dx="7" class="mono">${CONFIG.DEFAULT_SYMBOL_CODE}</tspan></text>
      <text x="${pad.l + 120}" y="37" font-size="20" font-weight="700" fill="${change >= 0 ? 'var(--up)' : 'var(--down)'}" class="mono">${last.toFixed(2)}<tspan font-size="12.5" dx="8">${fmtPct(change, 2)}</tspan></text>
      <text x="${w - 16}" y="35" font-size="11" fill="var(--muted)" text-anchor="end">${t(`${candleMs / 1000} s candles · seed ${SIM_EXAMPLE.seed}`, `${candleMs / 1000} 秒 K · 種子 ${SIM_EXAMPLE.seed}`)}</text>
      <line x1="0" x2="${w}" y1="${head}" y2="${head}" stroke="var(--line)"/>
      ${gridLines}${phaseMarks}${body}${ma}${lastLine}
      <line x1="0" x2="${w}" y1="${h - foot}" y2="${h - foot}" stroke="var(--line)"/>
      <text x="${pad.l + 2}" y="${h - foot / 2 + 4}" font-size="11.5" fill="var(--ink)">${phaseLegend}</text>
      <text x="${w - 16}" y="${h - foot / 2 + 4}" font-size="10.5" text-anchor="end" class="mono">${maLegend}</text>
    </svg>`;
}

function coverFigure(): string {
    const chartW = 492;
    const stats = [
        { n: ALL_SCENARIOS.length, en: 'market scenarios', zh: '種市場劇本' },
        { n: COURSES_DATA.length, en: 'courses', zh: '堂課程' },
        { n: getAvailablePatterns().length, en: 'chart patterns to practise', zh: '種 K 線型態練習' },
    ];
    // Three candles, rising: the mark next to the name
    const mark = `<svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
      <rect x="0.5" y="0.5" width="45" height="45" rx="12" fill="var(--bg2)" stroke="var(--line)"/>
      <line x1="13" x2="13" y1="19" y2="36" stroke="var(--up)" stroke-width="2"/><rect x="9.5" y="23" width="7" height="10" rx="1.5" fill="var(--up)"/>
      <line x1="23" x2="23" y1="14" y2="31" stroke="var(--down)" stroke-width="2"/><rect x="19.5" y="17" width="7" height="10" rx="1.5" fill="var(--down)"/>
      <line x1="33" x2="33" y1="8" y2="27" stroke="var(--up)" stroke-width="2"/><rect x="29.5" y="11" width="7" height="13" rx="1.5" fill="var(--up)"/>
    </svg>`;
    const body = `<div class="cover">
  <div class="intro">
    <div class="brand">${mark}<span class="name">Stonk<span class="bang">!</span></span></div>
    ${h('div', 'Stock Trading Simulator', '股票交易模擬器', 'class="what"')}
    ${h('p', `A real matching engine and three bots trading every ${SIM_TICK_MS} ms, right in your browser. Every price is a real fill, not a formula.`,
        `真正的撮合引擎，三個機器人每 ${SIM_TICK_MS} 毫秒下單，直接在瀏覽器裡跑。每一個價格、每一根 K 線都來自實際成交，不是公式算出來的。`, 'class="pitch"')}
    <div class="stats">${stats.map(s => `<div class="stat"><b class="mono">${s.n}</b>${h('span', s.en, s.zh)}</div>`).join('')}</div>
  </div>
  <div class="chart">${coverChart(chartW, COVER_HEIGHT - 2 * 28)}</div>
</div>`;
    const css = `<style>
.cover { position: relative; width: ${PAGE_WIDTH}px; height: ${COVER_HEIGHT}px; border-radius: 22px; overflow: hidden; border: 1px solid var(--line); background: var(--bg);
  display: grid; grid-template-columns: 1fr ${chartW}px; gap: 34px; padding: 28px 28px 28px 46px; }
.intro { display: flex; flex-direction: column; justify-content: center; }
.brand { display: flex; align-items: center; gap: 14px; }
.name { font-size: 64px; font-weight: 800; letter-spacing: -0.045em; line-height: 1; }
.bang { color: var(--up); }
.what { margin-top: 12px; font-size: 22px; font-weight: 650; letter-spacing: -0.01em; }
.pitch { margin: 14px 0 0; font-size: 15px; line-height: 1.55; color: var(--muted); text-wrap: pretty; }
.stats { display: flex; gap: 10px; margin-top: 26px; }
.stat { flex: 1; border: 1px solid var(--line); background: var(--bg2); border-radius: 12px; padding: 10px 12px 11px; }
.stat b { display: block; font-size: 24px; font-weight: 700; line-height: 1.1; }
.stat span { display: block; margin-top: 3px; font-size: 11.5px; line-height: 1.3; color: var(--muted); }
</style>`;
    return page('Cover', css + body, `Repository cover: the docs' \`npm run sim\` run (${SIM_EXAMPLE.scenario}, seed ${SIM_EXAMPLE.seed}) charted like the app, plus counts from the app's data.`);
}

// ---------------------------------------------------------------- tables for the docs

type Lang = 'en' | 'zh';

/** A markdown table; `text` marks the columns that hold words (left-aligned), the rest are numbers */
function table(head: string[], rows: string[][], text: number[] = [0]): string {
    const align = head.map((_, i) => (text.includes(i) ? '---' : '---:'));
    return [`| ${head.join(' | ')} |`, `| ${align.join(' | ')} |`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n');
}

const label = (s: MarketScenario, lang: Lang) => `${lang === 'zh' ? SCENARIO_LABELS[s].zh : `${SCENARIO_LABELS[s].zh} ${SCENARIO_LABELS[s].en}`} \`${s}\``;

function presetTable(lang: Lang): string {
    const head = lang === 'en'
        ? ['Scenario', 'Volatility', 'Liquidity', 'Intensity', 'MM spread', 'MM levels/side', 'MM re-quote', 'Trend bias', 'Trend buy / sell strength', 'Trend every', 'Noise every', 'Noise market %', 'Then']
        : ['劇本', '波動率', '流動性', '熱絡度', '造市價差', '每邊層數', '重掛間隔', '趨勢偏向', '趨勢 買／賣強度', '趨勢間隔', '雜訊間隔', '雜訊市價單', '接著'];
    const rows = ALL_SCENARIOS.map(s => {
        const c = resolveBotConfig(s);
        const tr = c.trend;
        const lc = SCENARIO_LIFECYCLE[s];
        const bias = tr.biasJitter > 0 ? `${tr.bias ? tr.bias + ' ' : ''}±${tr.biasJitter}` : `${tr.bias > 0 ? '+' : tr.bias < 0 ? '−' : ''}${Math.abs(tr.bias)}`;
        return [
            label(s, lang),
            String(c.volatility), String(c.liquidity), String(c.intensity),
            `${pctOf(c.marketMaker.spreadPercent * c.volatility).toFixed(2)}%`,
            String(c.marketMaker.depth + Math.floor(c.intensity * c.marketMaker.depthPerIntensity)),
            `${paceMs(effectiveInterval(c.marketMaker.refreshInterval, c))} ms`,
            tr.enabled ? bias : '–',
            tr.enabled ? `${tr.buyStrength ?? tr.aggressiveness} / ${tr.sellStrength ?? tr.aggressiveness}` : (lang === 'en' ? 'off' : '關閉'),
            tr.enabled ? `${paceMs(effectiveInterval(tr.tradeInterval, c))} ms` : '–',
            `${paceMs(effectiveInterval(c.noise.tradeInterval, c))} ms`,
            `${pctOf(c.noise.marketOrderProbability)}%`,
            lc ? (lang === 'en' ? `\`${lc.next}\` after ${lc.duration / 1000} s` : `${lc.duration / 1000} 秒後 \`${lc.next}\``) : '',
        ];
    });
    return table(head, rows, [0, 7, 8, 12]);
}

function statsTable(lang: Lang, summaries: ScenarioSummary[]): string {
    const head = lang === 'en'
        ? ['Scenario', 'Avg change', 'Ended up', 'Own phase (before the switch)', 'Avg high–low range', 'Typical 1 s move', 'Avg spread', 'Trades/min']
        : ['劇本', '平均漲跌', '收高次數', '自己那段（切換前）', '平均高低差', '典型 1 秒波動', '平均價差', '每分鐘成交筆數'];
    const rows = summaries.map(s => {
        const lc = SCENARIO_LIFECYCLE[s.scenario];
        const own = s.firstPhase === null ? '' : `${fmtPct(s.firstPhase)} ${lang === 'en' ? `in ${lc!.duration / 1000} s, ${s.seeds - s.firstPhaseDown!}/${s.seeds} up` : `（${lc!.duration / 1000} 秒，${s.seeds - s.firstPhaseDown!}/${s.seeds} 收高）`}`;
        return [label(s.scenario, lang), fmtPct(s.change), `${s.endedUp}/${s.seeds}`, own, `${s.range.toFixed(1)}%`, `${s.move1s.toFixed(2)}%`, `${s.spread.toFixed(2)}%`, s.tradesPerMinute.toFixed(0)];
    });
    return table(head, rows, [0, 3]);
}

function inventoryTable(lang: Lang, peaks: { scenario: MarketScenario; on: number; off: number }[]): string {
    const head = lang === 'en'
        ? ['Scenario', 'Peak inventory, skew on', 'Peak inventory, skew off']
        : ['劇本', '最大庫存（有調整）', '最大庫存（關掉調整）'];
    const unit = lang === 'en' ? ' lots' : ' 張';
    return table(head, peaks.map(p => [label(p.scenario, lang), `${Math.round(p.on)}${unit}`, `${Math.round(p.off)}${unit}`]));
}

/** Replace the text between <!-- generated:NAME --> and <!-- /generated:NAME --> */
function fillMarkers(doc: string, parts: Record<string, string>): string {
    let out = doc;
    for (const [name, content] of Object.entries(parts)) {
        const re = new RegExp(`(<!-- generated:${name} -->)[\\s\\S]*?(<!-- /generated:${name} -->)`);
        if (!re.test(out)) throw new Error(`docs: marker generated:${name} not found`);
        out = out.replace(re, `$1\n${content}\n$2`);
    }
    return out;
}

// ---------------------------------------------------------------- main

mkdirSync(OUT, { recursive: true });
const figures: Record<string, string> = {
    cover: coverFigure(),
    'tick-loop': tickLoopPage(),
    ladder: ladderFigure(),
    scenarios: scenariosFigure(),
};
for (const [name, html] of Object.entries(figures)) writeFileSync(`${OUT}${name}.html`, html);
writeFileSync(`${OUT}figures.json`, JSON.stringify({ width: PAGE_WIDTH, figures: Object.keys(figures) }, null, 2) + '\n');

const summaries = ALL_SCENARIOS.map(s => summarize(s, SEEDS, SECONDS));
const peaks = ALL_SCENARIOS.map(scenario => ({
    scenario,
    on: peakInventory(scenario, INVENTORY_SEEDS, SECONDS),
    off: withMarketMakerDefaults({ inventorySkew: 0 }, () => peakInventory(scenario, INVENTORY_SEEDS, SECONDS)),
}));
const simExample = ['```text', ...formatRun(runScenario({ ...SIM_EXAMPLE, seconds: SECONDS })), '```'].join('\n');
for (const lang of ['en', 'zh'] as Lang[]) {
    const file = DOCS[lang];
    writeFileSync(file, fillMarkers(readFileSync(file, 'utf8'), {
        'scenario-presets': presetTable(lang),
        'scenario-stats': statsTable(lang, summaries),
        'inventory': inventoryTable(lang, peaks),
        'sim-example': simExample,
    }));
}
for (const file of DEVELOPMENT_DOCS) writeFileSync(file, fillMarkers(readFileSync(file, 'utf8'), { 'sim-example': simExample }));
console.log(`wrote ${Object.keys(figures).join(', ')} and the tables in docs/bots.md, docs/bots_zh-tw.md`);
