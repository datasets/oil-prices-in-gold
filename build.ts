// Source: World Bank Commodity Price Data (Pink Sheet), Monthly Prices sheet.
// https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx
// Retrieved: 2026-12-10. License: CC-BY-4.0, World Bank dataset terms:
// https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets
// Offline build: reads only the archived source and its integrity manifest.
import ExcelJS from 'exceljs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';

const GRAMS_PER_TROY_OUNCE = 31.1034768;
const root = new URL('./', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('archive/manifest.json', root), 'utf8'));
const bytes = await readFile(new URL('archive/pink-sheet-monthly.xlsx', root));
assert.equal(bytes.length, manifest.bytes, 'Snapshot byte count changed');
assert.equal(createHash('sha256').update(bytes).digest('hex'), manifest.sha256, 'Snapshot checksum changed');
const workbook = new ExcelJS.Workbook();
await workbook.xlsx.load(bytes);
const sheet = workbook.getWorksheet('Monthly Prices');
assert.ok(sheet, 'Missing Monthly Prices worksheet');

// Formula and rich-text unwrapping from DataPressr wrangling-idioms.mjs.
function cellValue(v: any): any {
  if (v && typeof v === 'object') {
    if ('result' in v) return v.result;
    if ('richText' in v) return v.richText.map((t: any) => t.text).join('');
    if ('text' in v) return v.text;
  }
  return v;
}
const text = (v: any) => String(cellValue(v) ?? '').replace(/[\s\u00a0\u200b]+/g, ' ').trim();
const headerRows: number[] = [];
sheet.eachRow((row, index) => {
  if (row.values && Array.from(row.values).some(v => text(v) === 'Crude oil, average')) headerRows.push(index);
});
assert.equal(headerRows.length, 1, 'Expected one commodity header');
const headerRow = headerRows[0];
const column = (label: string) => {
  const matches: number[] = [];
  sheet.getRow(headerRow).eachCell((cell, index) => { if (text(cell.value) === label) matches.push(index); });
  assert.equal(matches.length, 1, `Expected one ${label} column`);
  return matches[0];
};
const oilColumn = column('Crude oil, average');
const goldColumn = column('Gold');
assert.equal(text(sheet.getCell(headerRow + 1, oilColumn).value), '($/bbl)', 'Oil units changed');
assert.equal(text(sheet.getCell(headerRow + 1, goldColumn).value), '($/troy oz)', 'Gold units changed');
assert.equal(text(sheet.getCell(headerRow - 1, 1).value), 'Updated on December 02, 2026', 'Frozen source release changed');
const columns = ['date', 'oil_usd_per_barrel', 'gold_usd_per_troy_ounce', 'gold_grams_per_barrel', 'oil_barrels_per_troy_ounce'];
const rows: Record<string, string | number>[] = [];
const seen = new Set<string>();
for (let index = headerRow + 2; index <= sheet.rowCount; index++) {
  const row = sheet.getRow(index);
  const period = text(row.getCell(1).value);
  if (!period && row.actualCellCount === 0) continue;
  const match = /^(\d{4})M(0[1-9]|1[0-2])$/.exec(period);
  assert.ok(match, `Unexpected date at row ${index}: ${period}`);
  const date = `${match[1]}-${match[2]}-01`;
  const monthIndex = Number(match[1]) * 12 + Number(match[2]) - 1;
  assert.equal(monthIndex, 1960 * 12 + rows.length, `Missing or reordered month at ${period}`);
  assert.ok(!seen.has(date), `Duplicate month ${period}`);
  seen.add(date);
  // These two selected columns are complete in this snapshot: reject rather than
  // invent a value for any new missing token or unexpected text.
  const oil = cellValue(row.getCell(oilColumn).value);
  const gold = cellValue(row.getCell(goldColumn).value);
  assert.ok(typeof oil === 'number' && Number.isFinite(oil) && oil > 0, `Invalid oil at ${period}`);
  assert.ok(typeof gold === 'number' && Number.isFinite(gold) && gold > 0, `Invalid gold at ${period}`);
  rows.push({date, oil_usd_per_barrel: oil, gold_usd_per_troy_ounce: gold,
    gold_grams_per_barrel: oil / gold * GRAMS_PER_TROY_OUNCE,
    oil_barrels_per_troy_ounce: gold / oil});
}
assert.equal(rows.length, 803, 'Frozen snapshot month count changed');
assert.equal(rows.at(-1)?.date, '2026-11-01', 'Frozen snapshot final month changed');
// Literal source anchors (Monthly Prices A/B/BR, not computed from output).
for (const [date, oil, gold] of [
  ['1960-01-01', 1.6, 35], ['1984-12-01', 26.8, 320], ['1985-01-01', 26.6, 303],
  ['1985-12-01', 26.5, 322], ['2008-06-01', 131.5, 889],
  ['2020-04-01', 21, 1683], ['2025-05-01', 62.7, 3309],
  ['2025-06-01', 69.1, 3353], ['2026-11-01', 90.8, 3821],
] as const) {
  const row = rows.find(row => row.date === date);
  assert.equal(row?.oil_usd_per_barrel, oil, `Oil source anchor ${date}`);
  assert.equal(row?.gold_usd_per_troy_ounce, gold, `Gold source anchor ${date}`);
}
// Fixed semantic digest independently derived from raw XLSX XML A/B/BR values.
// This is intentionally separate from the refreshable archive manifest: it protects
// all frozen observations, including same-type swaps between the literal anchors.
// Canonical form: ISO date|oil number|gold number, LF after every monthly row.
// Numbers use binary64 shortest decimal strings, matching Excel numeric values.
const sourceValues = rows.map(row => `${row.date}|${row.oil_usd_per_barrel}|${row.gold_usd_per_troy_ounce}`).join('\n') + '\n';
assert.equal(createHash('sha256').update(sourceValues).digest('hex'),
  '2cad493b6f250a179fa9b692cab50a15d95c080393499204d0698a51b2ac4b81',
  'Frozen source-value digest changed; independently review any new snapshot');
// All cells here are ISO dates or finite numbers, so none requires CSV quoting.
await mkdir(new URL('data/', root), {recursive: true});
await writeFile(new URL('data/monthly.csv', root), columns.join(',') + '\n' + rows.map(row => columns.map(c => row[c]).join(',')).join('\n') + '\n');
const min = rows.reduce((a,b) => a.gold_grams_per_barrel < b.gold_grams_per_barrel ? a : b);
const max = rows.reduce((a,b) => a.gold_grams_per_barrel > b.gold_grams_per_barrel ? a : b);
console.log(JSON.stringify({rows: rows.length, first: rows[0], latest: rows.at(-1), minimum: min, maximum: max}, null, 2));
