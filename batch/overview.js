'use strict';
// Four opening frames per panel, with each new title arriving in reading order.
window.createOverview = async (canvas, cards) => {
  const [logo] = await Film.images({ mark: 'marks/rezics.svg', id: 'overview', shots: [] });
  const logos = await Promise.all(cards.map((card) => Film.images({ ...card, shots: [] })));
  const ctx = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height;
  const gap = Math.round(w / 300),
    cw = w / 2 - gap / 2,
    ch = h / 2 - gap / 2;
  const cell = document.createElement('canvas');
  cell.width = w / 2;
  cell.height = h / 2;
  const pages = Math.ceil(cards.length / 4),
    period = 18 / pages;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => 1 - (1 - clamp(x)) ** 3;
  function end(x, y, width, height, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width / 1600, height / 900);
    ctx.fillStyle = '#fcfbf7';
    ctx.fillRect(0, 0, 1600, 900);
    const k = ease(t / 0.55);
    ctx.translate(800, 450);
    ctx.scale(0.925 + 0.075 * k, 0.925 + 0.075 * k);
    ctx.globalAlpha = k;
    ctx.drawImage(logo, -404, -116, 150, 150);
    ctx.font = 'bold 172px Arial';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#20191a';
    ctx.fillText('REZICS', -211, -29);
    ctx.textAlign = 'center';
    ctx.font = '500 42px "Noto Sans SC","Microsoft YaHei",sans-serif';
    ctx.globalAlpha = ease((t - 0.18) / 0.52);
    ctx.fillText('阅读    /    写作    /    研究    /    探索', 0, 121);
    ctx.restore();
  }
  return (t) => {
    if (t >= 18) {
      end(0, 0, w, h, t - 18 + 0.07);
      return;
    }
    ctx.fillStyle = '#242020';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const s = Math.max(0, t - 0.075 * i);
      const page = Math.floor(s / period),
        u = s - page * period;
      const j = page * 4 + i;
      const x = (i % 2) * (cw + gap),
        y = (i >> 1) * (ch + gap);
      if (!cards[j]) {
        end(x, y, cw, ch, u);
        continue;
      }
      Film.draw(cell, cards[j], logos[j], Math.min(3.2, 0.25 + u * (2.95 / period) ** 0.65));
      ctx.drawImage(cell, x, y, cw, ch);
    }
    if (t >= 17.72) {
      const k = clamp((t - 17.72) / 0.28);
      ctx.fillStyle = '#fcfbf7';
      ctx.fillRect(0, (1 - k) * h, w, h);
    }
  };
};
