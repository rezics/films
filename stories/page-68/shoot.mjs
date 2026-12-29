import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, join, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const [repo, dest, layout] = process.argv.slice(2);
const narrow = layout === 'portrait';
if (!dest || !['wide', 'portrait'].includes(layout)) throw Error('Use node shoot.mjs REZICS NEW_OUTPUT wide|portrait');
const web = resolve(repo, 'apps/web');
const require = createRequire(join(web, 'package.json'));
const { build } = await import(pathToFileURL(require.resolve('vite')));
const { default: tailwind } = await import(pathToFileURL(require.resolve('@tailwindcss/vite')));
const messages = join(web, 'src/paraglide/messages').replaceAll('\\', '/');
const selectedMessages = {
  name: 'only-referenced-messages',
  enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('tsx') && !id.endsWith('.ts')) return;
    const line = /import \{ m \} from ['"][^'"]*paraglide\/messages\.js['"];/;
    if (!line.test(code)) return;
    const ids = [...new Set([...code.matchAll(/\bm\.([\w]+)/g)].map((m) => m[1]))];
    return code.replace(
      line,
      ids.map((x) => 'import {' + x + ' as film_' + x + "} from '" + messages + '/' + x + ".js'").join(';\n') +
        ';\nconst m={' +
        ids.map((x) => x + ':film_' + x).join(',') +
        '};',
    );
  },
};
const data = JSON.parse(await readFile(resolve(repo, 'examples/opportunities/host.research-table.json'), 'utf8'));
const labels = ['共读日期', '版本 A 读到', '版本 B 读到', '准备情况'];
data.properties.forEach((item, i) => {
  item.name = labels[i];
});
const second = data.rows[1];
assert.equal(second.source, 'The bell rings twice');
second.title = '铜钟 · 第二次共读';
second.source = '钟响两次';
second.finding = 'Excluded example note';
second.answers.p2 = '蓝版 · 第五章';
second.answers.p3 = '金版 · 第七章 · 第 67 页';
second.answers.p1 = '2027-03-21';
const expected =
  '"title","source","共读日期","版本 A 读到","版本 B 读到"\n"铜钟 · 第二次共读","钟响两次","2027-03-21","蓝版 · 第五章","金版 · 第七章 · 第 67 页"';
await mkdir(dest, { recursive: false });
const entry = join(web, 'src/film-entry.js').replaceAll('\\', '/');
const app = `
import {createElement as h} from 'react';
import {createRoot} from 'react-dom/client';
import {CsvExport} from './knowledge/table/csv-export.tsx';
import {tableCopy} from './knowledge/table/copy.ts';
import {overwriteGetLocale} from './paraglide/runtime.js';
import './styles.css';
overwriteGetLocale(()=>'zh-Hans');
const table=${JSON.stringify(data)};
const props={table, checked:new Set([2]), matches:table.rows,view:table.views[0].view,copy:tableCopy['zh-Hans'],close:()=>{}};
createRoot(document.getElementById("app")).render(h(CsvExport,props));
`;
console.log('Bundling the export component');
const { output } = await build({
  root: web,
  configFile: false,
  envFile: false,
  publicDir: false,
  logLevel: 'error',
  resolve: { dedupe: ['react', 'react-dom', 'valibot'] },
  plugins: [
    {
      name: 'local-film-entry',
      resolveId(id) {
        if (id === entry) return entry;
      },
      load(id) {
        if (id === entry) return app;
      },
    },
    selectedMessages,
    tailwind(),
  ],
  build: { write: false, minify: false, rolldownOptions: { input: entry } },
});
console.log('Starting isolated browser');
const js = output.find((x) => x.isEntry).fileName,
  css = output.find((x) => x.fileName.endsWith('.css')).fileName;
const shell =
  '<html lang="zh-Hans"><meta charset="utf-8"><link rel="stylesheet" href="/' +
  css +
  '"><body><main class="@container" id="app" style="width:' +
  (narrow ? 330 : 688) +
  'px;margin:auto"></main><script type="module" src="/' +
  js +
  '"></script></body></html>';
const base = 'http://127.0.0.1:19677';
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FILM_CHROME === '1' || (process.env.FILM_CHROME !== '0' && process.platform === 'win32')
    ? { channel: 'chrome' }
    : {}),
});
const page = await browser.newPage({
  viewport: { width: narrow ? 390 : 768, height: 1240 },
  deviceScaleFactor: 3,
  locale: 'zh-CN',
  colorScheme: 'light',
  reducedMotion: 'reduce',
});
const button = (name) => page.getByRole('button', { name, exact: true });
const shot = async (name) => page.screenshot({ path: join(dest, name + '.png'), animations: 'disabled' });
page.setDefaultTimeout(7500);
page.on('pageerror', (e) => console.log(e.message.slice(0, 190)));
try {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== base) return route.abort();
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: shell });
    const item = output.find((x) => x.fileName === url.pathname.slice(1));
    if (!item) return route.abort();
    const type = { '.js': 'application/javascript', '.css': 'text/css', '.woff2': 'font/woff2' }[
      extname(item.fileName)
    ];
    return route.fulfill({ contentType: type, body: item.code ?? Buffer.from(item.source) });
  });
  await page.goto(base);
  const section = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: '导出 CSV', exact: true }) })
    .last();
  const entry = (key) => section.getByRole('checkbox', { name: key, exact: true });
  await entry('年份').click();
  await entry('来源或页码').click();
  await entry('属性 · 共读日期').click();
  console.log('Opened the column picker');
  const a = entry('属性 · 版本 A 读到'),
    b = entry('属性 · 版本 B 读到');
  const first = entry('属性 · 共读日期');
  const last = entry('属性 · 准备情况');
  await first.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(5, 5);
  await shot('full');
  const row = (entry) => entry.locator('../..');
  const t = await row(first).boundingBox(),
    bottom = await row(last).boundingBox();
  const clip = {
    x: Math.floor(t.x),
    y: Math.floor(t.y + (await page.evaluate(() => scrollY))),
    width: Math.ceil(t.width),
    height: Math.ceil(bottom.y - t.y),
  };
  const anchor = async (item) => {
    const b = await item.boundingBox();
    return [(b.x + b.width / 2 - clip.x) / clip.width, (b.y + b.height / 2 - t.y) / clip.height];
  };
  const positions = { a: await anchor(a), b: await anchor(b), clip };
  await writeFile(join(dest, 'crop.json'), JSON.stringify(positions, null, 2));
  console.log(positions);
  for (const [i, item] of [null, a, b].entries()) {
    if (item) await item.click();
    await page.mouse.move(5, 5);
    await page.waitForTimeout(260);
    await page.screenshot({ path: join(dest, 'step' + i + '.png'), animations: 'disabled', clip });
  }
  await button('预览 CSV').click();
  const preview = await page.locator('pre').filter({ hasText: '钟响两次' }).innerText();
  assert.ok(!preview.includes(second.finding) && preview.includes('67 页'));
  const download = page.waitForEvent('download');
  await button('下载 CSV').click();
  const path = await (await download).path();
  const content = await readFile(path, 'utf8');
  const normalize = (s) => s.replaceAll('\r', '').trim();
  assert.equal(normalize(content), normalize(expected));
  console.log('Verified the five exported columns and the selected meeting.');
} catch (e) {
  console.log((await page.locator('body').innerText()).slice(0, 780));
  await shot('error');
  throw e;
} finally {
  await browser.close();
}
