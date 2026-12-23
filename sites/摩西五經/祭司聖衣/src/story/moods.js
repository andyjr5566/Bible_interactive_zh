// 光線。key 的方向是相對鏡頭看的那一點。
export const MOODS = {
  dark: { bg: '#080504', fog: [5, 16], key: { color: '#ffc98a', i: .55, pos: [-1.6, 2.2, 2.4] }, fill: { color: '#6f86b8', i: .12 }, env: .22, exposure: 1 },
  work: { bg: '#dccbab', fog: [16, 90], key: { color: '#fff0da', i: 3.3, pos: [-2.6, 3.0, 4.2] }, fill: { color: '#c3d0e4', i: .85 }, env: .55, exposure: 1 },
  stand: { bg: '#120d09', fog: [8, 24], key: { color: '#ffe6c4', i: 2.4, pos: [-3.6, 5, 3.2] }, fill: { color: '#a6c6ff', i: .7 }, env: .8, exposure: 1.08 },
  rake: { bg: '#120d09', fog: [8, 24], key: { color: '#ffe0b8', i: 3.4, pos: [-5, 1.9, .9] }, fill: { color: '#a6c6ff', i: .3 }, env: .35, exposure: 1.08 },
  morning: { bg: '#d9b896', fog: [45, 130], key: { color: '#ffd9a6', i: 2.6, pos: [10, 5, 5] }, fill: { color: '#a9bfe0', i: .8 }, env: .5, exposure: 1 },
  day: { bg: '#d9cfb8', fog: [50, 140], key: { color: '#fff1d8', i: 3.1, pos: [5, 9, 6] }, fill: { color: '#b8cbe6', i: .9 }, env: .55, exposure: 1 },
  dusk: { bg: '#8a5f52', fog: [35, 120], key: { color: '#ffab70', i: 1.9, pos: [-9, 3.4, 5] }, fill: { color: '#7f90c4', i: .7 }, env: .4, exposure: 1 },
  night: { bg: '#101624', fog: [25, 90], key: { color: '#9fb6e6', i: .75, pos: [6, 8, 6] }, fill: { color: '#48598a', i: .35 }, env: .22, exposure: 1 },
  lamp: { bg: '#0d0805', fog: [18, 60], key: { color: '#ffb765', i: 1.9, pos: [3, 2.4, 1.8] }, fill: { color: '#7280aa', i: .3 }, env: .48, exposure: 1.1 },
  inner: { bg: '#0f0b08', fog: [18, 60], key: { color: '#ffe7c6', i: 2.3, pos: [8, 2.6, .8] }, fill: { color: '#a9b4d0', i: .4 }, env: .5, exposure: 1.1 },
  hor: { bg: '#a77a62', fog: [40, 160], key: { color: '#ffc08c', i: 2.4, pos: [-8, 4, 5] }, fill: { color: '#8c9ccc', i: .8 }, env: .45, exposure: 1 },
};
