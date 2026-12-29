'use strict';
// Film space is always 1080 units along the short edge. Screenshots have their own framing.
const canvas = document.querySelector('canvas');
const score = document.querySelector('audio');
const context = canvas.getContext('2d', { alpha: false });
const ink = '#0a2237',
  cream = '#f9f0dd',
  copper = '#eab675',
  red = '#df3d35';
const serif = '"Noto Serif SC","STSong","SimSun",serif',
  sans = '"Noto Sans SC","Microsoft YaHei",sans-serif';
const roman = 'Baskerville,"Baskerville Old Face",Georgia,serif';
const tau = 2 * Math.PI;
const bound = (v) => Math.min(1, Math.max(0, v));
const out = (v) => 1 - (1 - bound(v)) ** 4;
const ease = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v < 0.5 ? 8 * v ** 4 : 1 - 8 * (1 - v) ** 4);
const lerp = (a, b, k) => a + (b - a) * k;
const noise = (i) => {
  const a = Math.sin(i * 243.121 + 1.339) * 31571;
  return a - Math.floor(a);
};
let ctx = context,
  W = 0,
  H = 0,
  V = false,
  mark,
  frames,
  blue,
  gold,
  leaf,
  grain,
  water;
function layer(x, y, draw, angle = 0, scale = 1, alpha = 1) {
  if (alpha <= 0 || !scale) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.globalAlpha *= bound(alpha);
  draw();
  ctx.restore();
}
function rect(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
}
function stroke(d, c, n = 1) {
  ctx.lineWidth = n;
  ctx.strokeStyle = c;
  ctx.stroke(new Path2D(d));
}
function fill(d, c) {
  ctx.fillStyle = c;
  ctx.fill(new Path2D(d));
}
function circle(x, y, r, c, l = 0) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  if (l) {
    ctx.strokeStyle = c;
    ctx.lineWidth = l;
    ctx.stroke();
  } else {
    ctx.fillStyle = c;
    ctx.fill();
  }
}
function grad(x, y, u, v, stops) {
  const a = ctx.createLinearGradient(x, y, u, v);
  for (const [n, c] of stops) a.addColorStop(n, c);
  return a;
}
function glow(x, y, r, c) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c);
  g.addColorStop(1, '#00000000');
  rect(x - r, y - r, 2 * r, 2 * r, g);
}
function type(s, x, y, sz, col = cream, weight = 600, face = serif, align = 'center', spacing = 0) {
  ctx.font = weight + ' ' + sz + 'px ' + face;
  ctx.fillStyle = col;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = spacing + 'px';
  ctx.fillText(s, x, y);
  ctx.letterSpacing = '0px';
}
function lit(s, x, y, sz, k, col, weight, face, align = 'center', spacing = 0) {
  const a = out(k);
  layer(x, y + (1 - a) * 45, () => type(s, 0, 0, sz, col, weight, face, align, spacing), 0, 1, a);
}
function surface(w, h, fn, s = 1) {
  const c = document.createElement('canvas');
  c.width = w * s;
  c.height = h * s;
  const old = ctx;
  ctx = c.getContext('2d');
  ctx.scale(s, s);
  fn();
  ctx = old;
  return c;
}
function shadow(size, y, alpha = 0.36) {
  ctx.shadowColor = 'rgba(1,10,19,' + alpha + ')';
  ctx.shadowBlur = size;
  ctx.shadowOffsetY = y;
}
function oval(x, y, w, h, c, n = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, tau);
  if (n) {
    ctx.strokeStyle = c;
    ctx.lineWidth = n;
    ctx.stroke();
  } else {
    ctx.fillStyle = c;
    ctx.fill();
  }
}
function sparkle(x, y, r, c) {
  layer(x, y, () => fill('M0 -1 Q.07 -.07 .78 0 Q.07 .07 0 1 Q-.07 .07 -.78 0 Q-.07 -.07 0 -1Z', c), 0, r);
}
// A cut-paper seascape. The horizon is y=0. Each hatch is deterministic.
function sea(col, w = 900) {
  for (let i = 0; i < 620; i++) {
    const d = noise(i + 1000);
    const x = (noise(i) - 0.5) * w;
    const y = 4 + d * 290;
    const length = 3 + noise(i + 87) * 45 * (1 - d * 0.7);
    const a = 1.3 + 3 * d;
    stroke(
      'M' + x + ' ' + y + 'q' + length / 4 + ' ' + -a + ' ' + length / 2 + ' 0t' + length / 2 + ' 0',
      col,
      0.7 + 2 * noise(i + 23),
    );
  }
  rect(-w / 2, 0, w, 2, col);
}
function beacon(col, bg, beam) {
  fill(
    'M-300 1Q-253 -36 -208 -25 L-190 -52 -137 -39 -104 -63 -94 -58 -70 -71 -57 -67 -25 -82 11 -67 40 -71 113 -27 142 -35 242 1Z',
    col,
  );
  fill('M-35 -60 L-19 -250H19L35 -60Z', col);
  fill('M-24 -93L-12 -240H5L12 -88Z', bg);
  for (let i = 0; i < 12; i++) rect(-15, -229 + i * 11, 15 + i * 0.7, 1, col);
  rect(-30, -254, 60, 7, col);
  rect(-20, -288, 40, 35, col);
  rect(-14, -283, 26, 26, beam);
  rect(-4, -283, 3, 26, col);
  fill('M-29 -288L0 -312 29 -288Z', col);
  rect(-1, -328, 2, 20, col);
  circle(0, -329, 4, col);
  for (let i = 0; i < 5; i++) rect(-28 + 14 * i, -266, 2, 12, col);
  rect(-30, -267, 60, 2, col);
  for (let i = 0; i < 3; i++) rect(-6, -209 + 41 * i, 8, 13, col);
  fill('M36 -66 V-103 H69 L84 -90 V-48Z', col);
  rect(47, -94, 8, 12, beam);
}
function pageArt() {
  const p = '#efe1bf';
  rect(0, 0, 850, 1160, p);
  const light = grad(0, 0, 850, 210, [
    [0, '#7b542c66'],
    [0.07, '#fff8e911'],
    [0.38, '#fffbef88'],
    [1, '#fcf3db22'],
  ]);
  rect(0, 0, 850, 1160, light);
  type('铜  钟', 425, 94, 31, ink, 700, serif, 'center', 6);
  rect(96, 135, 658, 2, ink);
  type('VII', 425, 224, 74, ink, 400, roman);
  layer(425, 690, () => {
    ctx.beginPath();
    ctx.arc(0, -82, 304, 0, tau);
    ctx.clip();
    circle(0, -82, 301, ink, 3);
    circle(0, -82, 292, ink, 1);
    circle(-46, -110, 180, '#ca543b');
    for (let i = 0; i < 110; i++) {
      const y = -293 + i * 2.7;
      rect(-300, y, 610, noise(i + 2) * 1.35, p);
    }
    fill('M-320 -120L56 -206 -320 -220Z', '#ffedba');
    for (let i = 0; i < 7; i++) {
      layer(
        -210 + noise(i) * 150,
        -247 - noise(i + 30) * 60,
        () => stroke('M-15 -3 Q-6 -5 0 3 Q7 -4 14 -2', ink, 2),
        -0.4 + noise(i) * 0.6,
        0.4 + noise(i + 39),
      );
    }
    layer(82, 0, () => beacon(ink, p, copper), 0, 0.76);
    fill('M-330 0L-330 -42 Q-152 -76 -78 -6 L-5 0Z', ink);
    sea(ink, 660);
  });
  type('67', 425, 1046, 79, red, 600, roman);
  rect(240, 1043, 108, 1, ink);
  rect(502, 1043, 108, 1, ink);
  sparkle(204, 1044, 10, red);
  sparkle(646, 1044, 10, red);
  rect(0, 0, 850, 1160, grain);
}
// The same bell appears as a foil stamp and as an animated object.
function bell(col, accent, flat = false, t = 0) {
  const body = flat
    ? col
    : grad(-120, 0, 115, 0, [
        [0, '#936038'],
        [0.18, '#f0b564'],
        [0.34, '#ffe9a6'],
        [0.54, '#c78339'],
        [0.8, '#9f5a2a'],
        [1, '#ecbd75'],
      ]);
  circle(0, -15, 20, col, 9);
  fill('M-112 153Q-75 126 -72 71Q-66 5 -17 -1L-17 -7H17V-1Q66 5 72 71Q75 126 112 153L112 160H-112Z', body);
  oval(0, 158, 113, 12, col);
  oval(0, 159, 101, 7, accent);
  stroke('M-84 120Q0 105 84 120M-91 133Q0 116 91 133M-66 45Q0 32 66 45', accent, 3);
  for (let j = -4; j <= 4; j++) sparkle(j * 15, 121 + j * j * 0.26, j === 0 ? 5 : 3, accent);
  stroke('M-43 90Q-43 54 -27 48', flat ? accent : '#fff5ce', 4);
  sparkle(0, 77, 20, accent);
  const offset = 135 * Math.sin(t);
  layer(offset, -5 * Math.abs(t), () => {
    rect(-4, 157, 8, 16, col);
    circle(0, 176, 18, col);
    oval(0, 179, 8, 6, flat ? accent : '#ffd994');
  });
}
function cover(ed) {
  const { cover: c, ink: a } = ed;
  rect(0, 0, 520, 730, c);
  for (let i = 0; i < 2; i++) {
    ctx.strokeStyle = a;
    ctx.lineWidth = i ? 1 : 2;
    ctx.strokeRect(40 + i * 8, 26 + i * 8, 453 - i * 16, 676 - i * 16);
  }
  for (const x of [57, 476]) for (const y of [43, 685]) sparkle(x, y, 11, a);
  type(story.book, 276, 135, 76, a, 600, serif, 'center', 23);
  type('T H E   B R O N Z E   B E L L', 266, 204, 13, a, 600, roman, 'center', 1);
  layer(266, 405, () => {
    for (let i = 0; i < 96; i++) {
      const b = (i * tau) / 96;
      const r = 126 + Math.sin(i * 29.8) * 12;
      stroke(
        'M' + r * Math.cos(b) + ' ' + r * Math.sin(b) + 'L' + 161 * Math.cos(b) + ' ' + 161 * Math.sin(b),
        a,
        i % 3 === 0 ? 2.8 : 1,
      );
    }
    circle(0, 0, 169, a, 1.8);
    circle(0, 0, 176, a, 1);
    layer(0, -54, () => bell(a, c, true), 0, 0.66);
  });
  type(ed.name, 268, 638, 32, a, 600, serif, 'center', 6);
  rect(130, 638, 68, 1, a);
  rect(335, 638, 68, 1, a);
  rect(
    0,
    0,
    520,
    730,
    grad(0, 0, 520, 0, [
      [0, '#0006'],
      [0.013, '#fff2'],
      [0.037, '#0003'],
      [0.054, '#fff2'],
      [0.1, '#0000'],
      [0.95, '#fff1'],
      [1, '#0002'],
    ]),
  );
  rect(0, 0, 520, 730, grain);
}
function prepare() {
  const tile = surface(256, 256, () => {
    const pix = ctx.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) {
      let a = noise(i);
      pix.data.fill(a > 0.5 ? 254 : 20, i * 4, i * 4 + 3);
      pix.data[i * 4 + 3] = Math.abs(a - 0.5) * 34;
    }
    ctx.putImageData(pix, 0, 0);
  });
  grain = context.createPattern(tile, 'repeat');
  leaf = surface(850, 1160, pageArt, 1.5);
  [blue, gold] = story.editions.map((ed) => surface(520, 730, () => cover(ed), 1.75));
  water = surface(2500, 330, () => layer(1250, 0, () => sea('#edce8c', 2500)));
}

function night(t) {
  rect(0, 0, W, H, ink);
  glow(W * 0.66, H * 0.56, W * 0.76, '#27719282');
  for (let i = 0; i < 95; i++) {
    const x = noise(i + 29) * W,
      y = noise(132 + i) * H * 0.93;
    circle(x, y, 0.65 + 1.2 * noise(i), 'rgba(255,237,182,' + (0.25 + 0.19 * Math.sin(t * 2 + i)) + ')');
    if (i % 9 === 1) sparkle(x, y, 4 + 3 * noise(i + 21), '#edbb736b');
  }
}
function brand(x, y, scale = 1, tag = false) {
  layer(
    x,
    y,
    () => {
      ctx.drawImage(mark, 0, -31, 63, 63);
      type('REZICS', 83, 4, 57, ink, 800, 'Arial', 'left', 1);
      if (tag) {
        rect(325, -22, 2, 44, '#947d6066');
        type(story.product, 354, 0, 36, ink, 600, sans, 'left', 2);
      }
    },
    0,
    scale,
  );
}
function title(s, y, size, progress, col = ink) {
  lit(s, W / 2, y, size, progress, col, 650, serif);
}
function kicker(x, y, align = 'center') {
  type('读 书 会     /     《 ' + [...story.book].join(' ') + ' 》', x, y, 29, copper, 550, sans, align, 2);
}
function opening(t) {
  night(t);
  const a = out((t + 0.18) / 1.35);
  const X = V ? W * 0.5 : W * 0.713,
    Y = V ? H * 0.657 : H * 0.504;
  const zoom = (V ? 0.956 : 0.85) * (1.1 - 0.11 * a + 0.03 * Math.sin(0.6 * t));
  layer(
    X + (1 - a) * 110,
    Y + (1 - a) * 145,
    () => {
      const bx = -425,
        by = -580;
      layer(bx, by, () => {
        layer(0, 0, () => {
          shadow(70, 42, 0.65);
          rect(-28, -24, 924, 1232, '#bb7e34');
        });
        for (let i = 13; i > 0; i--) {
          rect(i * 2, i * 2.1, 855, 1161, i % 2 === 0 ? '#dcc79f' : '#ebd9b3');
        }
        rect(-20, 0, 20, 1161, '#63381f');
        ctx.drawImage(leaf, 0, 0, 850, 1160);
        layer(
          690,
          -27,
          () => {
            shadow(9, 3, 0.2);
            fill('M0 0H53V319L27 293 0 319Z', red);
            rect(4, 0, 2, 307, '#ffe1bf40');
            rect(46, 0, 2, 307, '#a0231244');
          },
          0.028 * Math.sin(t * 1.5),
        );
        // A curled corner to suggest the page just before the spoiler.
        const bend = out((t - 1.46) / 0.73) * (1 - 0.83 * ease((t - 2.49) / 0.89));
        layer(850, 1160, () => {
          shadow(19, -4, 0.32);
          const x = 127 + 133 * bend,
            y = 98 + 144 * bend;
          fill(
            'M0 0H-' + x + 'Q-72 -17 0 -' + y + 'Z',
            grad(-x, 0, 0, y, [
              [0, '#aa895a'],
              [0.3, '#fff4d8'],
              [1, '#a8895a'],
            ]),
          );
        });
      });
    },
    -0.133 + 0.068 * (1 - a) + 0.018 * t,
    zoom,
  );
  const tx = V ? 104 : 146,
    ty = V ? 174 : 243;
  kicker(tx, ty, 'left');
  lit(story.opening[0], tx, ty + (V ? 137 : 166), V ? 114 : 121, (t + 0.31) / 0.82, cream, 660, serif, 'left');
  lit(story.opening[1], tx, ty + (V ? 287 : 339), V ? 139 : 155, (t - 0.17) / 0.71, copper, 760, serif, 'left');
  const k = out((t - 1.15) / 0.7);
  rect(tx, ty + (V ? 389 : 472), 61 * k, 4, copper);
  lit(story.opening[2], tx + 91, ty + (V ? 391 : 473), V ? 39 : 42, (t - 1.25) / 0.8, cream, 450, sans, 'left');
}
function book(t, i) {
  const a = out((t - 0.09 - 0.29 * i) / 0.92),
    dir = i ? 1 : -1;
  const b = i ? gold : blue;
  const x = W / 2 + dir * lerp(V ? 104 : 127, V ? 245 : 419, a);
  const zoom = (V ? 0.805 : 0.742) * (1 + 0.024 * Math.sin(t * 0.8)) * (0.7 + 0.3 * a);
  const y = (V ? H * 0.469 : 510) + (1 - a) * 250;
  layer(
    x,
    y,
    () => {
      layer(0, 0, () => {
        shadow(42, 32, 0.35);
        rect(-257, -342, 532, 729, story.editions[i].cover);
      });
      for (let j = 16; j >= 0; j -= 2) rect(-260 + j * 0.57, -365 + j, 520, 730, j % 4 ? '#e1ca9c' : '#f7ebd2');
      ctx.drawImage(b, -260, -365, 520, 730);
      rect(
        -260,
        -365,
        520,
        730,
        grad(-610 + t * 210, 0, 165 + t * 210, 132, [
          [0, '#fff0'],
          [0.52, '#ffecc22b'],
          [1, '#fff0'],
        ]),
      );
    },
    dir * (0.076 - 0.37 * (1 - a) + 0.011 * Math.sin(t * 2)),
    zoom,
    a,
  );
  const k = out((t - 0.87 - i * 0.96) / 0.58);
  const tx = W / 2 + dir * (V ? 245 : 418),
    ty = V ? 1355 : 925;
  layer(
    tx,
    ty + 24 * (1 - k),
    () => {
      const color = i ? '#945621' : ink;
      type(story.editions[i].chapter, 0, 0, V ? 77 : 72, color, 680, serif);
      stroke('M-111 62 q93 -12 225 -5', i ? '#b67835' : '#284f6b', 4);
    },
    0,
    1,
    k,
  );
}
function two(t) {
  rect(0, 0, W, H, cream);
  glow(W * 0.52, H * 0.51, W * 0.78, '#ffe1aa88');
  if (V) {
    const split = story.question.indexOf('，') + 1;
    title(story.question.slice(0, split), 256, 87, t / 0.65);
    title(story.question.slice(split), 379, 87, (t - 0.1) / 0.67);
  } else title(story.question, 119, 77, t / 0.71);
  book(t, 0);
  book(t, 1);
}
function product(t, clock) {
  const a = out(t / 0.7),
    b = out((t - 0.27) / 0.72);
  rect(0, 0, W, H, '#fcfaf4');
  layer(W / 2, V ? 280 : 123, () => brand(-276, 0, 1, true), 0, V ? 1.14 : 1, a);
  const y = V ? 476 : 266;
  title(story.action[0], y, V ? 75 : 83, t / 0.76);
  const crop = V ? 330 : 519,
    height = V ? 219 : 159,
    width = V ? 862 : 1497,
    h = (width * height) / crop;
  const left = (W - width) / 2,
    top = (V ? 665 : 395) + (1 - b) * 50;
  const frame = Number(clock >= story.taps[0]) + Number(clock >= story.taps[1]);
  layer(
    left,
    top,
    () => {
      layer(0, 0, () => {
        shadow(52, 14, 0.14);
        rect(-37, -32, width + 74, h + 64, 'white');
      });
      ctx.drawImage(frames[frame + (V ? 3 : 0)], 0, 0, crop * 3, height * 3, 0, 0, width, h);
      const x = (width * 16) / crop;
      const field = (i) => (h * ((V ? 99 : 79) + i * (V ? 73 : 53))) / height;
      for (let i = 0; i < 2; i++) {
        const u = clock - story.taps[i],
          cy = field(i);
        if (u >= 0 && u < 0.64) {
          const k = out(u / 0.68);
          layer(x, cy, () => circle(0, 0, 17 + 51 * k, red, 5), 0, 1, 1 - k * 0.99);
        }
      }
      const pointer = out((clock - story.taps[0] + 0.91) / 0.76);
      const settle = ease((clock - story.taps[0] - 0.26) / 0.84);
      const p = Math.max(...story.taps.map((r) => Math.exp(-Math.pow((clock - r) * 16, 2))));
      layer(
        x + 6 + (1 - pointer) * (V ? 160 : 227) + 44 * Math.sin(settle * Math.PI),
        field(settle) + 4 + 53 * (1 - pointer),
        () => {
          shadow(4, 3, 0.19);
          const path = 'M0 0L4 49L16 37L27 57L36 52L25 33L43 32Z';
          stroke(path, 'white', 6);
          fill(path, '#202227');
        },
        0.03,
        (V ? 0.85 : 1.05) * (1 - 0.25 * p),
        pointer * (1 - ease((clock - story.taps[1] - 0.26) / 0.34)),
      );
    },
    0,
    1,
    b,
  );
  lit(
    story.action[1],
    W / 2,
    V ? 1421 : 978,
    V ? 66 : 54,
    (clock - story.taps[1] - 0.07) / 0.64,
    '#b0342d',
    630,
    serif,
  );
}
function resolution(t, clock) {
  night(t);
  const x = V ? W * 0.5 : W * 0.278,
    y = V ? H * 0.309 : H * 0.44;
  layer(
    0,
    H * (V ? 0.836 : 0.858),
    () => ctx.drawImage(water, -242 + Math.sin(t * 0.62) * 50, 0, 2500, 330),
    0,
    1,
    0.46,
  );
  layer(V ? 865 : 1670, H * (V ? 0.836 : 0.858), () => beacon('#456473', ink, '#ffdc87'), 0, V ? 0.49 : 0.44);
  const s = V ? 1.53 : 1.65;
  layer(
    x,
    y,
    () => {
      for (let i = 0; i < 3; i++) circle(0, 0, 166 + i * 9, '#ddb5797a', i === 0 ? 1.3 : 0.5);
      let tilt = 0;
      for (let j = 0; j < 2; j++) {
        const u = clock - story.strikes[j];
        if (u < -0.28) continue;
        tilt += (j ? -1 : 1) * 0.26 * Math.sin((u + 0.28) * 5.6) * Math.exp(-Math.max(u, 0) * 2.15);
        if (u > 0) {
          const k = 1 - (1 - bound(u / 1.75)) ** 2;
          layer(
            0,
            0,
            () => {
              circle(0, 0, 152 + k * 151, copper, 2 - k);
              circle(0, 0, 159 + k * 167, copper, 1);
            },
            0,
            1,
            1 - k,
          );
        }
      }
      layer(0, -77, () => bell(copper, '#673815', false, tilt * -1.8), tilt, 1.006);
      for (let i = 0; i < 10; i++)
        sparkle(203 * Math.sin((i * tau) / 10), 203 * Math.cos((i * tau) / 10), 5 + 2 * Math.sin(i + t * 4), copper);
    },
    0,
    s * (0.85 + 0.15 * out(t / 0.84)),
    out(t / 0.6),
  );
  const cx = V ? W * 0.5 : W * 0.712,
    cy = V ? 1035 : 319;
  lit(story.ending, cx, cy, V ? 92 : 91, (t - 0.21) / 0.68, cream, 650, serif);
  for (let i = 0; i < 2; i++) {
    const a = out((clock - story.strikes[i] + 0.05) / 0.54);
    layer(
      cx,
      cy + (V ? 210 : 179) + i * (V ? 145 : 113) + 26 * (1 - a),
      () => {
        const w = V ? 355 : 337;
        type(story.editions[i].name, -w, 0, V ? 48 : 44, copper, 620, sans, 'left', 4);
        type(story.editions[i].position, w, 0, V ? 57 : 53, cream, 550, serif, 'right');
        rect(-w, 55, 2 * w, 1, '#eccd9480');
      },
      0,
      1,
      a,
    );
  }
}
function closing(t) {
  rect(0, 0, W, H, cream);
  const k = out(t / 0.68);
  const scale = V ? 2.13 : 2.32;
  const y = H / 2 - (V ? 143 : 91);
  layer(W / 2, y + (1 - k) * 22, () => brand(-153, 0), 0, scale * (0.94 + 0.06 * k), k);
  lit(story.product, W / 2, y + (V ? 175 : 156), V ? 57 : 54, (t - 0.14) / 0.62, ink, 600, sans, 'center', 6);
  lit(story.signoff, W / 2, y + (V ? 327 : 275), V ? 45 : 46, (t - 0.33) / 0.75, '#704932', 550, serif);
}
const scenes = [opening, two, product, resolution, closing];
function paint(clock, vertical = V) {
  if (!W || vertical !== V) {
    V = vertical;
    W = canvas.width = V ? 1080 : 1920;
    H = canvas.height = V ? 1920 : 1080;
  }
  const i = story.cuts.findLastIndex((c) => clock >= c);
  scenes[i](clock - story.cuts[i], clock);
  if (i !== 2) layer(0, 0, () => rect(0, 0, W, H, grain), 0, 1, 0.55);
  // A fast page wipe covers each cut and leaves the frame clear on the beat.
  for (let j = 1; j < story.cuts.length; j++) {
    const z = clock - story.cuts[j];
    if (z < -0.245 || z > 0.31) continue;
    const k = z < 0 ? ease((z + 0.245) / 0.245) : ease(z / 0.31);
    const x = z < 0 ? lerp(-W - 233, 0, k) : lerp(0, W + 210, k);
    layer(x, 0, () => {
      const d = 'M-192 0H' + (W + 7) + 'L' + (W + 210) + ' ' + H + 'H0Z';
      fill(d, j % 2 ? cream : ink);
      fill('M-192 0h17L17 ' + H + 'H0Z', j % 2 ? red : copper);
    });
  }
}
function asset(url) {
  const img = new Image();
  img.src = url;
  return img.decode().then(() => img);
}
const query = new URLSearchParams(location.search);
window.ready = Promise.all([asset(story.mark), ...story.frames.map(asset), ...story.phone.map(asset)]).then(
  async (images) => {
    await document.fonts.ready;
    [mark, ...frames] = images;
    prepare();
    paint(0, query.has('portrait') || (!query.has('wide') && innerHeight > innerWidth));
    if (query.has('render')) return;
    let tick;
    function update() {
      paint(score.currentTime);
      if (!score.paused) tick = requestAnimationFrame(update);
    }
    function play() {
      if (score.paused) score.play();
      else score.pause();
    }
    score.onplay = () => {
      cancelAnimationFrame(tick);
      update();
    };
    score.onseeked = () => {
      if (score.paused) update();
    };
    canvas.onclick = play;
    window.onkeydown = (e) => {
      if (e.key === ' ') {
        e.preventDefault();
        play();
      }
      if (e.key.toLowerCase() === 'v') paint(score.currentTime, !V);
      if (e.key.startsWith('Arrow')) score.currentTime += e.key === 'ArrowLeft' ? -1 : 1;
    };
  },
);
