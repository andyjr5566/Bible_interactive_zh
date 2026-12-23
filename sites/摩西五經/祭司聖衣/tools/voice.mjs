// 旁白：narration.js → public/voice/*.mp3 和 src/data/voice.json（每一句的時間）。只重錄改過的。node tools/voice.mjs [聲音]
// 用 C:/Obsidian/video_maker 的錄音程式；那個專案只讀，產出都放在這裡。
import { mkdirSync, writeFileSync, readFileSync, existsSync, statSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { SAY as RAW, GUIDE, WARDROBE, PRON, VOICE } from '../src/data/narration.js';
import { plain } from '../src/story/say.js';
const SAY = Object.fromEntries(Object.entries({ ...RAW, ...GUIDE, ...WARDROBE }).map(([id, t]) => [id, plain(t)]));
const MAKER = process.env.VIDEO_MAKER || 'C:/Obsidian/video_maker', voice = process.argv[2] || VOICE, dir = resolve('_voice', voice), GAIN = 5.5;
mkdirSync(dir, { recursive: true }); mkdirSync('public/voice', { recursive: true });
const hash = (t) => createHash('sha1').update(JSON.stringify([t, Object.entries(PRON).filter(([k]) => t.includes(k))])).digest('hex').slice(0, 12), book = existsSync(`${dir}/book.json`) ? JSON.parse(readFileSync(`${dir}/book.json`, 'utf8')) : {};
// 結尾句號後面落單的下引號會被當成一句，唸出一聲怪音，所以下面把引號移到句號前面
const todo = Object.entries(SAY).filter(([id, t]) => book[id]?.hash !== hash(t)), groups = [[], []]; todo.sort((a, b) => b[1].length - a[1].length).forEach((x, i) => groups[i % 2].push(x));
await Promise.all(groups.filter((g) => g.length).map((g, k) => new Promise((ok, no) => {
  const file = `${dir}/_script${k}.json`, out = `${dir}/_out${k}`; writeFileSync(file, JSON.stringify({ lang: 'zh', voice, speed: 1, gap: 0, pron: PRON, scenes: g.map(([id, text]) => ({ id, text: text.replace(/([。！？；])」$/, '」$1') })) }));
  spawn(`${MAKER}/.venv/Scripts/python.exe`, ['-B', `${MAKER}/scripts/tts.py`, file, '--out', out], { cwd: MAKER, env: { ...process.env, PYTHONUTF8: '1' }, stdio: ['ignore', 'ignore', 'inherit'] }).on('exit', (c) => {
    if (c) return no(new Error('錄音失敗'));
    for (const s of JSON.parse(readFileSync(`${out}/timeline.json`, 'utf8')).scenes) {
      const t = s.subtitles.map((x) => [x.start - s.start, x.end - s.start].map((v) => +v.toFixed(2)));
      const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${out}/${s.file}`, '-af', `volume=${GAIN}dB,alimiter=limit=.7`, '-ac', '1', '-ar', '24000', '-b:a', '56k', `${dir}/${s.id}.mp3`]); if (r.status) return no(new Error(String(r.stderr)));
      book[s.id] = { hash: hash(SAY[s.id]), dur: +s.duration.toFixed(2), t };
    }
    ok();
  });
})));
writeFileSync(`${dir}/book.json`, JSON.stringify(book));
const items = {}; let bytes = 0;
for (const id of Object.keys(SAY)) { writeFileSync(`public/voice/${id}.mp3`, readFileSync(`${dir}/${id}.mp3`)); bytes += statSync(`${dir}/${id}.mp3`).size; items[id] = book[id]; }
writeFileSync('src/data/voice.json', JSON.stringify({ voice, items }) + '\n');
console.log(voice, '重錄', todo.length, '段；共', Object.keys(items).length, '段', Object.values(items).reduce((a, x) => a + x.dur, 0).toFixed(0), '秒', Math.round(bytes / 1024), 'KB');
