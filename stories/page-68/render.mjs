import { chromium } from 'playwright';
import { resolve, join } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
const root = import.meta.dirname;
const [job = 'proof', destination] = process.argv.slice(2);
if (!['wide', 'portrait', 'proof'].includes(job)) throw Error('node render.mjs [proof|wide|portrait] [OUTPUT]');
const dir = destination ? resolve(destination) : join(root, 'exports');
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.FILM_CHROME === '1' || (process.env.FILM_CHROME !== '0' && process.platform === 'win32')
    ? { channel: 'chrome' }
    : {}),
});
let ff;
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log(e.message));
  const base = 'http://127.0.0.1:19711';
  const local = [
    'film.html',
    'story.js',
    'film.js',
    'mix.m4a',
    'frames/rezics.svg',
    ...['step', 'phone'].flatMap((size) => [0, 1, 2].map((i) => 'frames/' + size + i + '.png')),
  ];
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    const name = u.pathname.slice(1);
    return u.origin === base && local.includes(name) ? r.fulfill({ path: join(root, name) }) : r.abort();
  });
  await page.goto(base + '/film.html?render&wide');
  await page.evaluate(() => window.ready);
  const { duration, fps } = await page.evaluate(() => ({ duration: story.duration, fps: story.fps }));
  async function frame(time, vertical) {
    const raw = await page.evaluate(
      ([t, v]) => {
        paint(t, v);
        return canvas.toDataURL('image/jpeg', 0.966).split(',')[1];
      },
      [time, vertical],
    );
    return Buffer.from(raw, 'base64');
  }
  if (job === 'proof') {
    for (const v of [false, true]) {
      const result = await page.evaluate((v) => {
        const card = document.createElement('canvas');
        card.width = v ? 1555 : 1800;
        card.height = v ? 1106 : 1014;
        const c = card.getContext('2d');
        const w = card.width / (v ? 5 : 3),
          h = card.height / (v ? 2 : 3);
        const times = v
          ? [0.94, 2.4, 5.3, 7.4, 9.34, 10.55, 12.35, 14.65, 16.86, 19.17]
          : [0.75, 2.4, 5.3, 7.4, 9.34, 10.55, 12.35, 16.86, 19.17];
        times.forEach((t, i) => {
          paint(t, v);
          c.drawImage(canvas, (i % (v ? 5 : 3)) * w, Math.floor(i / (v ? 5 : 3)) * h, w - 2, h - 2);
        });
        return card.toDataURL('image/jpeg', 0.94).split(',')[1];
      }, v);
      await writeFile(join(dir, v ? 'portrait.jpg' : 'wide.jpg'), Buffer.from(result, 'base64'));
    }
  } else {
    const n = Math.round(duration * fps);
    ff = spawn(
      'ffmpeg',
      [
        '-n',
        '-v',
        'error',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-vcodec',
        'mjpeg',
        '-i',
        'pipe:0',
        '-i',
        join(root, 'mix.m4a'),
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-map_metadata',
        '-1',
        '-c:v',
        'libx264',
        '-threads',
        '6',
        '-preset',
        'veryfast',
        '-crf',
        '16',
        '-vf',
        'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-colorspace',
        'bt709',
        '-c:a',
        'copy',
        '-t',
        String(duration),
        '-movflags',
        '+faststart',
        join(dir, 'REZICS-' + job + '.mp4'),
      ],
      { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true },
    );
    const done = once(ff, 'close');
    for (let i = 0; i < n; i++) {
      const data = await frame(i / fps, job === 'portrait');
      if (!ff.stdin.write(data)) await once(ff.stdin, 'drain');
      if (i % 150 === 0) console.log(job, i, '/', n);
    }
    ff.stdin.end();
    const [code] = await done;
    if (code !== 0) throw Error('Encoder exited with ' + code);
    console.log(job, n, 'frames');
  }
} finally {
  if (ff && ff.exitCode === null) ff.kill();
  await browser.close();
}
