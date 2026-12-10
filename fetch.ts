// Optional maintenance fetch. It does not update the frozen snapshot contract.
import { access, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const root = new URL('./', import.meta.url);
const file = new URL('archive/pink-sheet-monthly.xlsx', root);
const source = 'https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx';
let exists = false;
try { await access(file); exists = true; } catch {}
if (exists && !process.argv.includes('--refresh')) {
  console.log('Reusing archived source. Pass --refresh only when preparing a reviewed new snapshot.');
} else {
  let bytes: Buffer | undefined;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(source, {headers: {'User-Agent': 'DataPressr/1.0 (+https://github.com/datasets/datapressr)'}, signal: AbortSignal.timeout(60000)});
      if (!response.ok) throw new Error(`Fetch failed: HTTP ${response.status}`);
      bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length < 1000 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error('Expected an XLSX ZIP archive');
      break;
    } catch (error) {
      if (attempt === 2) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }
  await mkdir(new URL('archive/', root), {recursive: true});
  await writeFile(file, bytes!);
  await writeFile(new URL('archive/manifest.json', root), JSON.stringify({source, retrieved: new Date().toISOString(), file: 'pink-sheet-monthly.xlsx', bytes: bytes!.length, sha256: createHash('sha256').update(bytes!).digest('hex')}, null, 2) + '\n');
  console.log('Archived download. Review coverage, source anchors, provenance and frozen metadata before publishing.');
}
