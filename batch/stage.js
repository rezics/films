'use strict';
window.Film = (() => {
  const themes = {
    ember: ['#e23f30', '#861d2d', '#ff8966', '#fbece3', '#230d12'],
    jade: ['#028162', '#014e54', '#7ae5ae', '#e6f4eb', '#042725'],
    grape: ['#6541cd', '#381590', '#c4abff', '#f0ebfa', '#1a1032'],
    azure: ['#225be4', '#08349b', '#75ccff', '#eaf2ff', '#071b41'],
    amber: ['#bd520d', '#8c3010', '#ffbd50', '#fff2dc', '#2c1709'],
    coral: ['#ce266a', '#821747', '#ff9198', '#ffecee', '#300d22'],
  };
  const marks = new Set(['reader', 'vault', 'browser', 'launcher']);
  const groupLabel = { workspace: '工作区', app: '应用', tool: '专题工具' };
  const cuts = [0, 3.5, 7.75, 12, 16.25, 20];
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const mix = (x, y, k) => x + (y - x) * k;
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const enter = (x) => 1 - (1 - clamp(x)) ** 4;
  const pi = Math.PI;
  const sans = 'Arial,"Noto Sans SC","Microsoft YaHei",sans-serif';
  const han = '"Noto Sans SC","Microsoft YaHei",Arial,sans-serif';
  const columns =
    'id group name headline closing theme motif shot1 title1 detail1 shot2 title2 detail2 shot3 title3 detail3'.split(
      ' ',
    );
  function parse(tsv) {
    const [header, ...lines] = tsv.trim().split(/\r?\n/);
    if (header !== columns.join('\t') || !lines.length)
      throw Error('Expected the 16 columns in products.tsv and at least one film.');
    const ids = new Set();
    return lines.map((line, n) => {
      const cols = line.split('\t').map((s) => s.trim());
      if (cols.length !== columns.length || cols.some((s) => !s)) throw Error('Incomplete film on line ' + (n + 2));
      const [id, group, name, headline, closing, theme, motif] = cols;
      if (!/^[a-z][a-z0-9-]{0,48}$/.test(id) || ids.has(id)) throw Error('Invalid or duplicate ID on line ' + (n + 2));
      ids.add(id);
      if (
        !Object.hasOwn(themes, theme) ||
        !Object.hasOwn(groupLabel, group) ||
        !['fold', 'orbit', 'steps'].includes(motif)
      )
        throw Error('Unknown group, theme or motif for ' + id);
      const shots = [7, 10, 13].map((i) => {
        const m = cols[i].match(/^([a-zA-Z0-9_-]+)@(\d{1,3})\/(\d{1,3})\/(\d{2,3})$/);
        if (!m || m[2] > 100 || m[3] > 100 || m[4] < 100 || m[4] > 250)
          throw Error('Invalid image or crop for ' + id + ': ' + cols[i]);
        return {
          src: 'frames/' + m[1] + '.png',
          x: m[2] / 100,
          y: m[3] / 100,
          zoom: m[4] / 100,
          title: cols[i + 1],
          detail: cols[i + 2],
        };
      });
      if (
        name.length > 22 ||
        [headline, closing].some((s) => s.length > 22) ||
        shots.some((s) => s.title.length > 9 || s.detail.length > 24)
      )
        throw Error('Shorten display copy for ' + id);
      return {
        id,
        group,
        name,
        headline,
        closing,
        theme,
        motif,
        shots,
        mark: 'marks/' + (marks.has(id) ? id : 'rezics') + '.svg',
      };
    });
  }
  function sources(f) {
    return [f.mark, ...f.shots.map((s) => s.src)];
  }
  async function images(f) {
    return Promise.all(
      sources(f).map(async (u) => {
        const i = new Image();
        i.src = u;
        try {
          await i.decode();
        } catch {
          throw Error('Could not load ' + u + ' for ' + f.id);
        }
        return i;
      }),
    );
  }
  function draw(canvas, f, media, time) {
    const c = canvas.getContext('2d', { alpha: false });
    const tall = canvas.height > canvas.width,
      W = tall ? 900 : 1600,
      H = tall ? 1600 : 900;
    const [accent, deep, lit, pale, black] = themes[f.theme];
    const density = canvas.width / W;
    c.setTransform(density, 0, 0, density, 0, 0);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    function layer(x, y, scale, angle, alpha, fn) {
      if (alpha <= 0 || scale <= 0) return;
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(scale, scale);
      c.globalAlpha *= clamp(alpha);
      fn();
      c.restore();
    }
    function box(x, y, w, h, col, r = 0) {
      c.fillStyle = col;
      if (r) {
        c.beginPath();
        c.roundRect(x, y, w, h, r);
        c.fill();
      } else c.fillRect(x, y, w, h);
    }
    function text(s, x, y, size, weight, color, w, align = 'left', face = han, track = 0) {
      c.letterSpacing = track + 'px';
      c.font = weight + ' ' + size + 'px ' + face;
      const factor = Math.min(1, w / Math.max(1, c.measureText(s).width));
      if (factor < 1) {
        c.letterSpacing = track * factor + 'px';
        c.font = weight + ' ' + size * factor + 'px ' + face;
      }
      c.textAlign = align;
      c.textBaseline = 'middle';
      c.fillStyle = color;
      c.fillText(s, x, y);
      c.letterSpacing = '0px';
    }
    function reveal(s, x, y, size, weight, color, w, p, align = 'left', face = han, track = 0) {
      const k = enter(p);
      layer(x, y + (1 - k) * size * 0.66, 1, 0, k, () => text(s, 0, 0, size, weight, color, w, align, face, track));
    }
    function gradient(x, y, a, b, colors) {
      const g = c.createLinearGradient(x, y, a, b);
      colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
      return g;
    }
    function light(x, y, r, color) {
      let g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, color.slice(0, 7) + '00');
      box(x - r, y - r, r * 2, r * 2, g);
    }
    function mark(x, y, scale, color, product = false) {
      layer(x, y, scale, 0, 1, () => {
        if (color === '#ffffff') box(-9, -29, 58, 58, '#ffffff', 13);
        c.drawImage(media[0], 0, -20, 40, 40);
        text('REZICS', 55, 2, 34, 800, color, 153, 'left', sans, 0.35);
        if (product) {
          box(212, -13, 1.5, 27, color + '60');
          text(f.name, 232, 2, 30, 600, color, 309, 'left', sans, -0.6);
        }
      });
    }
    function footer(color) {
      text('开发预览', W - (tall ? 58 : 76), H - (tall ? 89 : 52), tall ? 22 : 17, 500, color, 160, 'right', han, 1.5);
    }
    // Solid strips rotate about a shared axis. Front and back colours depend on their angle.
    function art(t, x, y, s, rotation = 0, alpha = 1) {
      layer(x, y, s, rotation, alpha, () => {
        if (f.motif === 'orbit') {
          for (let i = 0; i < 35; i++) {
            const z = i / 34,
              u = 2 * z - 1,
              a = t * 0.36 + z * 1.84;
            const w = 333 + 24 * Math.cos(a + 1.1),
              h = 150 + 70 * Math.sin(a - 0.3);
            layer(u * 91, u * -141, 1, a, 1, () => {
              c.beginPath();
              c.ellipse(0, 0, w, h, 0, 0, pi * 2);
              c.ellipse(0, 0, w - 34, h - 28, 0, 0, pi * 2, true);
              c.fillStyle = gradient(-w, -h, w, h, [deep, accent, lit, accent, deep]);
              c.fill();
              c.beginPath();
              c.ellipse(0, 0, w, h, 0, 0, pi * 2);
              c.strokeStyle = '#ffffff99';
              c.lineWidth = 1.7;
              c.stroke();
            });
          }
        } else if (f.motif === 'fold') {
          for (let i = 0; i < 27; i++) {
            const z = i / 26,
              q = t * 0.56 + z * 2.61;
            const u = -1 + 2 * z;
            layer(175 * u + 60 * Math.sin(q), -138 * u + 66 * Math.cos(q), 1, -0.48 + Math.sin(q) * 0.8, 1, () => {
              const w = 215 + 43 * Math.cos(q + 0.7),
                h = 283 + 21 * Math.sin(q);
              const g = gradient(-w, -h, w, h, [lit, accent, deep, accent, lit]);
              c.beginPath();
              c.roundRect(-w, -h, w * 2, h * 2, 47);
              c.fillStyle = g;
              c.fill();
              c.lineWidth = 2.2;
              c.strokeStyle = '#ffffff99';
              c.stroke();
              c.beginPath();
              c.roundRect(-w + 9, -h + 8, w * 2 - 18, h * 2 - 16, 42);
              c.fillStyle = gradient(-40, -h, 80, h, ['#ffffff32', '#ffffff00', '#00000020']);
              c.fill();
            });
          }
        } else {
          for (let i = 0; i < 21; i++) {
            const z = i / 20,
              q = z * 5.1 + t * 1.4;
            layer((z - 0.5) * 685, -(z - 0.5) * 136 + 75 * Math.sin(q), 1, 0.368 + Math.sin(q) * 0.14, 1, () => {
              const h = 200 + 114 * Math.cos(q + 0.4);
              const fill = gradient(-33, -h, 44, h, [lit, accent, deep, accent]);
              box(-46, -h, 92, 2 * h, fill, 42);
              c.lineWidth = 1.7;
              c.strokeStyle = '#ffffffb0';
              c.stroke();
              box(-29, -h + 20, 9, Math.max(9, h * 0.58), '#ffffff33', 5);
            });
          }
        }
      });
    }
    function intro(u) {
      box(0, 0, W, H, '#fcfbf7');
      light(W * 0.84, H * 0.72, 920, pale);
      const a = enter((u + 0.26) / 1.44);
      art(
        u,
        tall ? 456 : 1282,
        tall ? 603 : 433,
        (tall ? 0.817 : 1.015) * (0.76 + 0.24 * a),
        -0.7 * (1 - a) + 0.062 * u,
        a,
      );
      mark(tall ? 65 : 91, tall ? 126 : 104, 1.12, black);
      const x = tall ? 61 : 83,
        y = tall ? 1132 : 437;
      reveal(f.name, x, y, tall ? 148 : 170, 750, black, tall ? 795 : 731, (u + 0.22) / 0.91, 'left', sans, -7.5);
      reveal(
        f.headline,
        x + 7,
        y + (tall ? 139 : 137),
        tall ? 47 : 45,
        530,
        black,
        tall ? 762 : 721,
        (u - 0.26) / 0.85,
      );
      footer(black + '9a');
    }
    function panel(img, shot, x, y, w, h, t, show, reverse) {
      const ratio = img.naturalWidth / img.naturalHeight,
        phone = ratio < 0.9;
      if (phone) {
        w = Math.min(w, h * ratio * 1.04);
        h = Math.min(h, w / ratio);
      }
      const cx = x + (reverse ? -1 : 1) * (1 - show) * W * 0.22,
        cy = y + (1 - show) * H * 0.1;
      layer(cx, cy, 0.91 + show * 0.09, 0, show, () => {
        const r = phone ? 32 : 21,
          edge = phone ? 8 : 3;
        const fit = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        const crop = w / h;
        const initialZoom = phone ? 1 : Math.min(1.055, shot.zoom);
        const finalZoom = phone
          ? Math.min(shot.zoom, 1.15)
          : Math.min(shot.zoom, Math.max(1, shot.zoom * Math.min(1, crop / 1.36)));
        const z = fit * mix(initialZoom, finalZoom, enter(Math.min(t, 3.75) / 4));
        const iw = img.naturalWidth * z,
          ih = img.naturalHeight * z;
        const px = Math.min(iw - w, Math.max(0, shot.x * iw - w / 2));
        const py = Math.min(ih - h, Math.max(0, shot.y * ih - h / 2));
        c.shadowColor = '#040e2433';
        c.shadowOffsetY = 20 * density;
        c.shadowBlur = 60 * density;
        box(-w / 2 - edge, -h / 2 - edge, w + 2 * edge, h + 2 * edge, phone ? '#20212c' : '#ffffffc9', r + edge);
        c.shadowColor = 'transparent';
        c.shadowOffsetY = 0;
        c.shadowBlur = 0;
        c.beginPath();
        c.roundRect(-w / 2, -h / 2, w, h, r);
        c.clip();
        c.drawImage(img, -w / 2 - px, -h / 2 - py, iw, ih);
      });
    }

    function chapter(i, t) {
      const shot = f.shots[i],
        img = media[i + 1],
        phone = img.naturalWidth / img.naturalHeight < 0.9;
      const reversed = i === 1,
        cinematic = i === 2 && !tall && !phone;
      const bg = i === 0 ? pale : i === 1 ? black : '#faf9f5';
      const fg = i === 1 ? '#ffffff' : black;
      const color = i === 1 ? lit : deep;
      const a = enter(t / 0.81);
      box(0, 0, W, H, bg);
      if (i === 1) light(tall ? 150 : 210, 520, 910, accent + 'b0');
      if (i === 2) light(W / 2, H, 1120, lit + '68');
      if (phone && !tall)
        art(t * 0.76 + 1, reversed ? 120 : 1480, reversed ? 577 : 438, 0.96, reversed ? -0.45 : 0.28, 0.68);
      const textX = tall ? 65 : reversed ? 927 : 80;
      mark(tall ? 64 : 77, tall ? 116 : 79, tall ? 0.98 : 0.86, fg, true);
      const tx = cinematic ? W / 2 : textX;
      const ty = tall ? 323 : cinematic ? 182 : 426;
      const length = tall ? 761 : cinematic ? 1010 : phone ? 612 : 570;
      const align = cinematic ? 'center' : 'left';
      const num = cinematic ? 79 : ty - (tall ? 99 : 124);
      const start = cinematic ? 1317 : tx;
      text('0' + (i + 1), start, num, 31, 650, color, 90, 'left', sans, -1);
      for (let n = 0; n < 3; n++) box(start + 59 + n * 52, num - 2, 43, 4, n === i ? color : color + '30', 2);
      reveal(shot.title, tx, ty, cinematic ? 71 : tall ? 86 : 80, 690, fg, length, (t - 0.03) / 0.66, align);
      reveal(
        shot.detail,
        tx + 1,
        ty + (cinematic ? 81 : tall ? 103 : 102),
        tall ? 42 : 35,
        450,
        fg,
        length,
        (t - 0.21) / 0.62,
        align,
      );
      if (tall)
        panel(
          img,
          shot,
          450,
          phone ? 976 : 931,
          787,
          phone ? 892 : Math.min(802, Math.max(588, (787 * img.naturalHeight) / img.naturalWidth)),
          t,
          a,
          reversed,
        );
      else if (cinematic) panel(img, shot, 800, 617, 1218, 552, t, a, false);
      else panel(img, shot, reversed ? 449 : 1154, 474, phone ? 530 : 807, phone ? 685 : 593, t, a, reversed);
      footer(fg + '9e');
    }
    function outro(u) {
      box(0, 0, W, H, '#fbfaf6');
      const a = enter((u + 0.07) / 0.83);
      const x = W / 2,
        y = tall ? 752 : 437;
      layer(x, y, 1, 0, a, () => {
        mark(-97 * 1.12, tall ? -262 : -160, 1.12, black);
        reveal(
          f.name,
          0,
          tall ? -73 : -14,
          tall ? 128 : 115,
          750,
          black,
          W * 0.85,
          (u + 0.07) / 0.74,
          'center',
          sans,
          -5,
        );
        reveal(f.closing, 0, tall ? 86 : 125, tall ? 51 : 46, 560, deep, W * 0.84, (u - 0.16) / 0.87, 'center');
      });
      const k = 1 + (1 - a) * 0.24;
      art(2 + u * 0.57, tall ? -10 : -128, tall ? H + 80 : 883, 0.925 * k, 0.21);
      art(5 - u * 0.49, tall ? 900 : 1743, tall ? -92 : 66, 0.92 * k, 2.87);
      if (!tall) footer(black + '99');
    }
    const t = Math.min(20, Math.max(0, time));
    const index = cuts.slice(0, 5).findLastIndex((x) => x <= t);
    const u = t - cuts[index];
    if (index === 0) intro(u);
    else if (index === 4) outro(u);
    else chapter(index - 1, u);
    for (let j = 1; j <= 4; j++) {
      const dt = t - cuts[j];
      if (dt < -0.24 || dt > 0.32) continue;
      const k = dt < 0 ? smooth((dt + 0.24) / 0.24) : 1 + smooth(dt / 0.32);
      const dir = j % 2 ? 1 : -1;
      layer(W / 2, H / 2, 1, 0, 1, () => {
        c.scale(dir, 1);
        const edge = (k - 1) * (W + H * 0.25);
        c.transform(1, 0, -0.157, 1, 0, 0);
        box(edge - W / 2 - H * 0.09, -H / 2, W + H * 0.18, H, accent);
        box(edge - W / 2 - H * 0.09, -H / 2, 33, H, lit);
      });
    }
  }
  return { parse, images, draw, sources, cuts, groupLabel, themes };
})();
