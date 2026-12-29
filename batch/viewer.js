'use strict';
const $ = (id) => document.getElementById(id);
const captures = new Set(window.captureNames),
  exportsAvailable = new Set(window.exportNames);
const illustrated = (film) => !film.shots.some((s) => captures.has(s.src));
const items = Film.parse(window.productSheet).map((f) => Boards.layout(f, illustrated(f)));
const player = $('music'),
  canvas = $('stage');
const two = (n) => String(n).padStart(2, '0');
const label = (t) => '00:' + two(Math.floor(t));
const buttons = new Map(),
  thumbs = new Map();
let current,
  media,
  shape = 'wide',
  frame = 0,
  active = -1,
  request = 0,
  visible = items;
const message = $('message');
const error = (e) => {
  message.textContent = '无法加载素材，请检查同目录中的文件。 ' + e.message;
};
const mobile = () => matchMedia('(max-width:800px)').matches;

async function makeThumbnails() {
  const temp = document.createElement('canvas');
  temp.width = 480;
  temp.height = 270;
  const symbol = new Image();
  symbol.src = 'marks/rezics.svg';
  await symbol.decode();
  for (const film of items) {
    const box = thumbs.get(film.id);
    Film.draw(temp, film, [symbol], 1.85);
    const ctx = box.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(temp, 253, 23, 225, 225, 0, 0, box.width, box.height);
  }
}
function makeButtons() {
  for (const film of items) {
    const entry = document.createElement('button');
    entry.className = 'entry';
    const box = document.createElement('canvas');
    box.width = box.height = 108;
    box.setAttribute('aria-hidden', 'true');
    const text = document.createElement('span');
    const title = document.createElement('strong'),
      headline = document.createElement('small');
    title.textContent = film.name;
    headline.textContent = film.headline;
    text.append(title, headline);
    entry.append(box, text);
    entry.onclick = () => pick(film, !player.paused, true);
    buttons.set(film.id, entry);
    thumbs.set(film.id, box);
  }
  $('query').placeholder = '搜索 ' + items.length + ' 部影片或用途';
  makeThumbnails().catch(error);
}
function filter() {
  const q = $('query').value.trim().toLowerCase();
  visible = items.filter((film) =>
    [film.name, film.id, film.headline, Film.groupLabel[film.group], ...film.shots.map((s) => s.title + s.detail)]
      .join(' ')
      .toLowerCase()
      .includes(q),
  );
  const nav = $('list');
  nav.replaceChildren();
  for (const [id, name] of Object.entries(Film.groupLabel)) {
    const matches = visible.filter((f) => f.group === id);
    if (!matches.length) continue;
    const h = document.createElement('h2');
    h.className = 'group';
    h.textContent = name;
    const n = document.createElement('span');
    n.textContent = matches.length;
    h.append(n);
    nav.append(h, ...matches.map((f) => buttons.get(f.id)));
  }
  if (!visible.length) {
    const empty = document.createElement('div');
    empty.className = 'group';
    empty.textContent = '没有匹配的影片';
    const clear = document.createElement('button');
    clear.textContent = '清空搜索';
    clear.onclick = () => {
      $('query').value = '';
      filter();
      $('query').focus();
    };
    empty.append(clear);
    nav.append(empty);
  }
  navigation();
}
function navigation() {
  const n = visible.indexOf(current);
  $('prev').disabled = n <= 0;
  $('next').disabled = visible.length === 0 || n === visible.length - 1;
}
function selectRelative(step) {
  const film = visible[visible.indexOf(current) + step];
  if (film) pick(film, !player.paused);
}
function updateFile() {
  const file = current.id + (illustrated(current) ? '.board-' : '-') + shape + '.mp4';
  $('file').href = 'exports/' + file;
  $('file').style.display = exportsAvailable.has(file) ? '' : 'none';
  $('file').title = current.name + ' · ' + (shape === 'wide' ? '16∶9' : '9∶16');
}
function draw() {
  if (!media) return;
  const t = Math.min(20, player.currentTime);
  Film.draw(canvas, current, media, player.paused && t === 0 ? 1.85 : t);
  $('bar').value = t;
  $('time').textContent = label(t) + ' / 00:20';
  const chapter = Film.cuts.findLastIndex((n) => t >= n) - 1;
  if (chapter === active) return;
  active = chapter;
  Array.from($('chapters').children).forEach((node, i) => node.toggleAttribute('aria-current', i === chapter));
}
function tick() {
  draw();
  if (!player.paused) frame = requestAnimationFrame(tick);
}
function playback() {
  const paused = player.paused;
  $('play').setAttribute('aria-label', paused ? '播放' : '暂停');
  $('icon').setAttribute('d', paused ? 'M6 3L21 12L6 21Z' : 'M5 3H10V21H5ZM14 3H19V21H14Z');
  cancelAnimationFrame(frame);
  tick();
}
async function play() {
  if (!media) return;
  if (player.ended || player.currentTime >= 19.99) player.currentTime = 0;
  try {
    await player.play();
  } catch (e) {
    if (e.name !== 'AbortError') error(e);
  }
}
function toggle() {
  if (player.paused) play();
  else player.pause();
}
function seek(t) {
  player.currentTime = Math.min(20, Math.max(0, t));
  draw();
}
function layout(next) {
  shape = next;
  const tall = shape === 'tall';
  $('screen').classList.toggle('portrait', tall);
  $('wide').setAttribute('aria-pressed', String(!tall));
  $('tall').setAttribute('aria-pressed', String(tall));
  canvas.width = tall ? 720 : 1280;
  canvas.height = tall ? 1280 : 720;
  updateFile();
  draw();
}
async function pick(film, autoplay = false, fromList = false) {
  const ticket = ++request;
  player.pause();
  media = null;
  active = -1;
  seek(0);
  if (current) buttons.get(current.id).removeAttribute('aria-current');
  current = film;
  const button = buttons.get(film.id);
  button.setAttribute('aria-current', 'true');
  if (mobile() && fromList) window.scrollTo(0, 0);
  if (!mobile() && !fromList) button.scrollIntoView({ block: 'nearest' });
  document.documentElement.style.setProperty('--accent', Film.themes[film.theme][0]);
  document.documentElement.style.setProperty('--pale', Film.themes[film.theme][3]);
  document.title = film.name + ' · REZICS 产品片库';
  $('number').textContent =
    Film.groupLabel[film.group] + '  ·  ' + two(items.indexOf(film) + 1) + ' / ' + two(items.length);
  $('title').textContent = film.name;
  $('chapters').replaceChildren(
    ...film.shots.map((s, i) => {
      const b = document.createElement('button');
      b.className = 'chapter';
      const timestamp = document.createElement('b');
      const point = Film.cuts[i + 1] + 0.87;
      timestamp.textContent = label(point);
      const title = document.createElement('strong');
      title.textContent = s.title;
      const detail = document.createElement('small');
      detail.textContent = s.detail;
      b.append(timestamp, title, detail);
      b.onclick = () => seek(point);
      return b;
    }),
  );
  $('play').disabled = true;
  message.textContent = '正在准备预览…';
  navigation();
  updateFile();
  if (location.hash.slice(1) !== film.id) history.replaceState(null, '', '#' + film.id);
  try {
    $('source').textContent = illustrated(film)
      ? '概念分镜 · 放入三张本地截图后重新生成即可预览实际界面。'
      : '开发预览 · 使用本地示例界面。';
    const result = await Boards.images(film, illustrated(film));
    if (ticket !== request) return;
    media = result;
    message.textContent = '';
    draw();
    $('play').disabled = false;
    if (autoplay) await play();
  } catch (e) {
    if (ticket === request) error(e);
  }
}

function command() {
  const group = $('scope').value,
    format = $('format').value,
    mode = $('mode').value;
  const count =
    group === 'single' ? 1 : group === 'group' ? items.filter((f) => f.group === current.group).length : items.length;
  let cmd = 'node batch.mjs --shape ' + format;
  if (group === 'single') cmd += ' --only ' + current.id;
  if (group === 'group') cmd += ' --group ' + current.group;
  if (mode === 'proof') cmd += ' --proof';
  else cmd += ' --jobs 3' + (mode === '1080' ? ' --size 1080 --out exports-1080' : '');
  $('command').value = cmd;
  $('estimate').textContent =
    mode === 'proof'
      ? '检查 ' + count + ' 部影片的关键画面，刷新页面可看最新预览。'
      : '共 ' + count * (format === 'both' ? 2 : 1) + ' 个 MP4，自动跳过素材和设置未变的文件。';
  $('copy').textContent = '复制命令';
}
$('batch').onclick = () => {
  $('scope').options[1].textContent = '本组 · ' + Film.groupLabel[current.group];
  $('scope').options[2].textContent = '当前 · ' + current.name;
  command();
  $('options').showModal();
};
$('close').onclick = () => $('options').close();
$('options').onchange = command;
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('command').value);
    $('copy').textContent = '已复制';
  } catch {
    $('command').select();
    $('copy').textContent = '已选中，请手动复制';
  }
};
$('bar').oninput = () => seek(+$('bar').value);
$('prev').onclick = () => selectRelative(-1);
$('next').onclick = () => selectRelative(1);
$('wide').onclick = () => layout('wide');
$('tall').onclick = () => layout('tall');
$('play').onclick = canvas.onclick = toggle;
$('query').oninput = filter;
player.onplay = player.onpause = playback;
player.onended = () => {
  if ($('auto').checked && !$('next').disabled) pick(visible[visible.indexOf(current) + 1], true);
};
player.onseeked = draw;
addEventListener('hashchange', () => {
  const f = items.find((it) => it.id === location.hash.slice(1));
  if (f) pick(f);
});
addEventListener('keydown', (e) => {
  if ($('options').open || e.target.matches('input,select,textarea') || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.code === 'Space' && !e.target.matches('button,a')) {
    e.preventDefault();
    toggle();
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    seek(player.currentTime + (e.key === 'ArrowRight' ? 1 : -1));
  }
});
for (let i = 0; i < items.length; i += 24) {
  const link = document.createElement('a');
  const number = two(1 + i / 24);
  const reel = number + '-overview-wide.mp4';
  if (!exportsAvailable.has(reel)) continue;
  link.href = 'exports/' + reel;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = '系列速览' + (items.length > 24 ? ' ' + number : '') + ' ↗';
  $('reels').append(link);
}
makeButtons();
filter();
pick(items.find((it) => it.id === location.hash.slice(1)) || items[0]);
