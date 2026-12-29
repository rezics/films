import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { chromium } from 'playwright';

const cwd = resolve(import.meta.dirname, '..');

test(
  'the public tree excludes local footage, generated files and render outputs',
  { skip: !existsSync(resolve(cwd, '.git')) },
  () => {
    const paths = [
      'sample.mp4',
      'custom/clip.MP4',
      'custom/clip.webm',
      'custom/clip.MOV',
      'batch/exports/proofs/one.jpg',
      'batch/frames/example.png',
      'batch/catalog.js',
      'stories/page-68/exports/preview.jpg',
      'local/source.png',
      'captures/full.png',
    ];
    const git = (args, input) =>
      execFileSync('git', args, { cwd, encoding: 'utf8', input }).split('\0').filter(Boolean);
    assert.deepEqual(git(['check-ignore', '-z', '--stdin', '--no-index'], paths.join('\0') + '\0'), paths);
    const forbidden = git(['ls-files', '-z']).filter((file) =>
      /(?:^|\/)(?:exports(?:-[^/]*)?|captures|proofs|local|node_modules)\/|^batch\/(?:frames\/|catalog\.js$)|\.(?:mp4|mov|m4v|avi|webm|mkv|mpg|mpeg|ogv|mxf|gif)$/i.test(
        file,
      ),
    );
    assert.deepEqual(forbidden, []);
  },
);

test('a new catalogue previews a product in both layouts and preserves each story cue', async () => {
  execFileSync(process.execPath, ['batch/batch.mjs', '--catalog'], { cwd });
  const chrome = process.env.FILM_CHROME === '1' || (process.platform === 'win32' && process.env.FILM_CHROME !== '0');
  const browser = await chromium.launch(chrome ? { channel: 'chrome' } : {});
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL(resolve(cwd, 'batch/index.html')).href);
    await page.waitForSelector('#play:enabled');
    assert.ok((await page.locator('.entry').count()) > 0);
    for (const shape of ['wide', 'tall']) {
      await page.click('#' + shape);
      const dimensions = await page.locator('#stage').evaluate((c) => [c.width, c.height]);
      assert.deepEqual(dimensions, shape === 'wide' ? [1280, 720] : [720, 1280]);
      await page.locator('#chapters button').nth(1).click();
      assert.ok(await page.locator('audio').evaluate((a) => a.currentTime > 8));
      const link = page.locator('#file');
      if (await link.isVisible()) assert.ok(existsSync(resolve(cwd, 'batch', await link.getAttribute('href'))));
    }
    await page.goto(pathToFileURL(resolve(cwd, 'stories/page-68/film.html')).href + '?render');
    const sizes = await page.evaluate(async () => {
      await window.ready;
      return [false, true].map((portrait) => {
        for (const t of [1, 5, 9, 10.4, 11.8, 15, 19]) paint(t, portrait);
        return [canvas.width, canvas.height];
      });
    });
    assert.deepEqual(sizes, [
      [1920, 1080],
      [1080, 1920],
    ]);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
