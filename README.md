Monthly crude oil prices measured in gold, from January 1960 through November 2026. The CSV contains 803 months, retaining the World Bank's oil and gold prices in US dollars alongside two calculated ratios.

## What stands out

A barrel of oil cost about 4.6 grams of gold in June 2008, the highest monthly ratio in this series. It cost about 0.39 grams in April 2020, the lowest. By November 2026 it cost about 0.74 grams; one troy ounce of gold bought about 42 barrels of oil.

## Data and method

[Download the monthly CSV](https://datahub.io/core/oil-prices-in-gold/_r/-/data/monthly.csv). Each row represents one calendar month, dated on its first day. Both source-price columns are complete in this snapshot. Source precision is retained, and calculated ratios are written without display rounding.

| Column | Meaning |
| --- | --- |
| `date` | Calendar month, represented as `YYYY-MM-01` |
| `oil_usd_per_barrel` | World Bank crude oil average, nominal US dollars per barrel |
| `gold_usd_per_troy_ounce` | World Bank gold price, nominal US dollars per troy ounce |
| `gold_grams_per_barrel` | Oil price divided by gold price, multiplied by 31.1034768 grams per troy ounce |
| `oil_barrels_per_troy_ounce` | Gold price divided by oil price |

These are ratios of monthly average prices, not averages of daily ratios. They express relative commodity prices; they do not measure inflation-adjusted purchasing power across other goods or include trading costs.

The workbook describes its crude oil average as equally weighted Brent, Dubai and West Texas Intermediate prices. We use the published average directly, including early months when the separate WTI series is unavailable. The Dubai benchmark uses Saudi Arabian Light for 1960–1984. Gold is the spot average of daily rates from June 2025; before that, it is the London afternoon fixing for 99.5% fine gold, averaged over daily rates. These source definitions limit comparisons across the full history.

## Source and licence

Source: [World Bank Commodity Price Data (The Pink Sheet)](https://www.worldbank.org/en/research/commodity-markets), [monthly workbook](https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx), `Monthly Prices` sheet. The workbook is dated December 2, 2026; it was retrieved on December 10, 2026. Definitions come from its `Description` sheet.

World Bank data is provided under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), subject to its [dataset terms](https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets) and [summary terms](https://data.worldbank.org/summary-terms-of-use). Attribution: World Bank, Commodity Price Data (The Pink Sheet), December 2026 release. DataHub derived the gold ratios from the published monthly prices; the World Bank does not endorse this adaptation.

This is a **frozen snapshot** dated December 10, 2026, with observations through November 2026. It is not updated automatically. The source workbook and provenance are retained in the [GitHub repository](https://github.com/datasets/oil-prices-in-gold).

## Reproduce

Use Node.js 22.18 or newer:

```sh
npm install
node build.ts
```

The build is offline: it reads `archive/pink-sheet-monthly.xlsx`, verifies its recorded byte size and SHA-256, discovers and checks headers and units, checks consecutive months and literal source anchors, then writes `data/monthly.csv`. Exact dependency versions and the lockfile are included; use `npm ci` for a clean locked install.

`node fetch.ts` reuses the archived source. Maintainers can explicitly download again with `node fetch.ts --refresh`; a new source requires updating and independently reviewing the frozen date, coverage assertions, source anchors, provenance and headline facts before publication. Fetching alone does not silently advance the frozen dataset.
