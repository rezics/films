'use strict';
// An illustrated draft keeps the story readable before a screen capture is available.
window.Boards = (() => {
  const stories = {
    studio: ['雾港来信 · 第十九章', '回看第七章的伏笔', '交稿 · 第一至十九章'],
    worlds: ['雾港 · 旧港区', '码头 · 18 时 20 分', '约在日落时见'],
    rank: ['年度小说 · 分组', '把《雾港》调到第一位', '我的年度十佳'],
    notes: ['末班车上多了一封信', '星期五 · 22 时 10 分', '短篇构想 · 末班车'],
    dialogue: ['一段写作讨论', '两个版本的开头', '只分享选中的回答'],
    research: ['同一段堤岸的两份记录', '从脚注回到航海日志', '潮位记录相差一小时'],
    compare: ['初版与修订版', '新增一章 · 渡口', '章节变更清单'],
    cite: ['修订版 · 第 67 页', '按正文出现的顺序', '参考文献 · 12 条'],
    lists: ['海边的故事', '从第一篇读到第三篇', '周日 · 共读第二章'],
    launcher: ['夏日航线 · 本地安装', '灯塔前的存档', '第二条路线 · 码头'],
    browser: ['找到昨天的地图', '记下渡轮出发时间', '把航班表附在旁边'],
    'local-editor': ['第一章 · 预览排版', '跳到灯塔的注释', '核对三处地名'],
    connect: ['摘录 · 旧港来信', '灯塔与港口 · 三段', '导出已选片段'],
    desktop: ['并排核对两个版本', '记下作者的新序言', '离线读完序章'],
    mobile: ['旅途随读 · 第六章', '本机已保存三章', '继续读第七章'],
    vault: ['工作与个人', '按标签筛选', '找到收藏的条目'],
    web: ['选择写作工作区', '浏览海洋文学', '从本地文件开始'],
    scripts: ['阅读计时器', '调整计时周期', '核对两行改动'],
    library: ['我有两个版本', '借出一本 · 周五归还', '继续读上次的章节'],
    reader: ['海风吹过了堤岸', '记住这段关于风的描写', '书签复习 · 第三张'],
    wiki: ['《雾港》里的船长', '核对第八章的人名', '提交姓名修订'],
    zones: ['海洋文学', '本月新增的作品', '周末读书会'],
    feeds: ['三位作者的新文章', '还剩两篇没有读', '下次从这里开始'],
    tables: ['三组观察记录', '按地点核对样本数', '等待核对 · 已完成'],
  };

  function panel(film, shot, step) {
    const [ink, dark, light, paper, text] = Film.themes[film.theme];
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 900;
    const g = canvas.getContext('2d');
    function block(x, y, w, h, r, color) {
      g.fillStyle = color;
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      g.fill();
    }
    function label(value, y, size, color, weight = 600) {
      g.fillStyle = color;
      g.font = weight + ' ' + size + 'px "Noto Sans SC", "Microsoft YaHei", Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(value, 600, y, 1030);
    }
    block(0, 0, 1200, 900, 0, paper);
    for (let i = 0; i < 1200; i += 42) for (let j = 0; j < 900; j += 42) block(i, j, 3, 3, 1, ink + '35');
    const colors = [dark, ink, light];
    g.save();
    g.translate(600, 393);
    if (film.motif === 'steps') {
      for (let i = 0; i < 5; i++) {
        const height = 85 + ((i * (step + 2) + 1) % 5) * 44;
        block(-278 + i * 116, 115 - height, 92, height, 18, i === step + 1 ? dark : ink + '68');
      }
      block(-299, 135, 598, 3, 1, dark);
    } else if (film.motif === 'orbit') {
      g.strokeStyle = ink;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(-425, 72);
      g.bezierCurveTo(-270, -132, -182, 107, 0, -39);
      g.bezierCurveTo(183, -185, 212, 155, 425, -68);
      g.stroke();
      [
        [-425, 72],
        [0, -39],
        [425, -68],
      ].forEach(([x, y], i) => {
        if (i === step) {
          block(x - 80, y - 80, 160, 160, 80, ink + '28');
          block(x - 55, y - 55, 110, 110, 55, dark);
        }
        block(x - 24, y - 24, 48, 48, 24, i === step ? 'white' : ink);
      });
    } else {
      for (let i = -1; i <= 1; i++) {
        g.save();
        g.translate(218 * i, Math.abs(i) * 13);
        g.rotate(i * 0.14);
        const focus = i + 1 === step;
        block(-116, -133, 232, 266, 18, colors[i + 1]);
        if (focus) block(-108, -125, 216, 250, 12, '#fffefa');
        const pen = focus ? ink : 'white';
        for (let j = 0; j < 4; j++) block(-74, -77 + 39 * j, j === 3 ? 77 : 148, 11, 5, pen);
        g.restore();
      }
    }
    g.restore();
    label(film.name + '     /     0' + (step + 1), 116, 42, dark);
    label(stories[film.id]?.[step] || shot.title, 617, 58, text);
    label('概 念 分 镜', 682, 27, dark, 500);
    return canvas;
  }
  async function images(film, illustrated) {
    if (!illustrated) return Film.images(film);
    const [mark] = await Film.images({ ...film, shots: [] });
    return [
      mark,
      ...film.shots.map((s, i) => {
        const c = panel(film, s, i);
        return Object.assign(c, { naturalWidth: c.width, naturalHeight: c.height });
      }),
    ];
  }
  function layout(film, illustrated) {
    if (!illustrated) return film;
    return { ...film, shots: film.shots.map((shot) => ({ ...shot, x: 0.5, y: 0.5, zoom: 1 })) };
  }
  return { images, layout };
})();
