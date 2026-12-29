// Times in seconds. The three screenshots show the same crop before and after each check.
const story = {
  duration: 20,
  fps: 30,
  cuts: [0, 3.75, 8.125, 13.125, 17.5],
  taps: [9.98, 11.22],
  strikes: [14.05, 15.38],
  opening: ['第 68 页，', '先别翻。', '再翻一页，就剧透了。'],
  question: '同一声钟，你读到第几章？',
  book: '铜钟',
  editions: [
    { name: '蓝版', chapter: '第五章', position: '第 5 章', cover: '#173c5b', ink: '#f7d694' },
    { name: '金版', chapter: '第七章', position: '第 7 章 · 第 67 页', cover: '#d59f54', ink: '#1b2c38' },
  ],
  action: ['勾选两版的停读位置', '导出一份共读表。'],
  product: '研究数据表',
  ending: '钟响两次，就停。',
  signoff: '为你的读书会，做一张共读表。',
  frames: ['frames/step0.png', 'frames/step1.png', 'frames/step2.png'],
  phone: ['frames/phone0.png', 'frames/phone1.png', 'frames/phone2.png'],
  mark: 'frames/rezics.svg',
};
