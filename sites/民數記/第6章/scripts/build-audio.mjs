// 旁白、環境聲、配樂的建置。
//   node scripts/build-audio.mjs voice          只錄新增或改過字的旁白，並用語音辨識列出聽到的字
//   node scripts/build-audio.mjs voice --all    全部重錄
//   node scripts/build-audio.mjs listen [句子…]  把錄好的旁白轉回文字，對照有沒有唸錯
//   node scripts/build-audio.mjs sfx [名字…]     環境聲和配樂；原檔不在暫存資料夾時從 Freesound 下載
// 旁白借用相鄰的 video_maker 專案（只讀取，不寫進去）；位置可用環境變數 VIDEO_MAKER 指定。
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..'), root = resolve(site, '../../..');
const maker = process.env.VIDEO_MAKER || resolve(root, '../video_maker'), py = join(maker, '.venv/Scripts/python.exe');
const voiceDir = join(site, 'public/voice'), audioDir = join(site, 'public/audio'), voiceFile = join(site, 'src/content/voice.json');
const cache = join(tmpdir(), 'nazirite-audio');
// 配樂原檔太大，不在版本庫裡；在別的工作資料夾建置時用 MATERIALS 指到有原檔的 materials
const materials = process.env.MATERIALS || join(root, 'materials');
for (const dir of [voiceDir, audioDir, cache]) mkdirSync(dir, { recursive: true });

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', windowsHide: true, maxBuffer: 1 << 26, ...options });
  if (result.status !== 0) throw new Error(`${command} ${args.slice(0, 3).join(' ')}\n${result.stderr || result.stdout || result.error}`);
  return result.stdout;
}
const ffmpeg = args => run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
const seconds = file => +Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])).toFixed(3);
const content = name => import(pathToFileURL(join(site, 'src/content', name + '.js')));

/* ---------- 旁白 ---------- */
// 會唸錯的字換成同音的寫法，只給語音用；字幕不變。每一句的讀音用 video_maker 的注音轉換（misaki）逐字看過：
// 「為聖、以主為樂、為神所用、為民間」的為唸ㄨㄟˊ，膏油的膏唸ㄍㄠ，那地的地唸ㄉㄧˋ，難得的得唸ㄉㄜˊ，堅革哩的哩唸ㄌㄧˇ
const SOUND = { 著: '着', 為聖: '維聖', 以主為樂: '以主維樂', 為神所用: '維神所用', 為民間: '維民間', 膏油: '高油', 把那地: '把那第', 難得: '男德', 哩: '里', 應許的地: '映許的第', 全地的王: '全第的王' };
const SPEED = 1.05; // 句尾落單的下引號會被唸成一聲怪音，送去錄音前拿掉

async function lines() {
  const { story } = await content('story'), { people } = await content('people'), list = {};
  for (const part of [...story, ...people]) {
    const name = typeof part.id === 'number' ? 's' + part.id : part.id;
    part.beats.forEach((beat, i) => { list[`${name}-${i + 1}`] = beat.voice || beat.say; });
    if (part.stop) list[`${name}-stop`] = part.stop.say;
  }
  return list;
}

async function voice(all) {
  const wanted = await lines(), old = existsSync(voiceFile) ? JSON.parse(readFileSync(voiceFile, 'utf8')) : {};
  const todo = Object.keys(wanted).filter(id => all || old[id]?.text !== wanted[id] || !existsSync(join(voiceDir, id + '.mp3')));
  const result = Object.fromEntries(Object.keys(wanted).filter(id => old[id] && !todo.includes(id)).map(id => [id, old[id]]));
  if (todo.length) {
    const work = mkdtempSync(join(tmpdir(), 'nazirite-voice-'));
    try {
      const script = join(work, 'script.json');
      writeFileSync(script, JSON.stringify({ lang: 'zh', voice: 'zm_031', speed: SPEED, gap: 0, pron: SOUND, scenes: todo.map(id => ({ id, text: wanted[id].replace(/([。！？])」/g, '$1'), gap: 0 })) }));
      run(py, ['-B', join(maker, 'scripts/tts.py'), script, '--out', work], { cwd: maker, env: { ...process.env, PYTHONUTF8: '1' } });
      const trim = 'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-48dB:start_silence=0.06';
      for (const id of todo) {
        const file = join(voiceDir, id + '.mp3');
        ffmpeg(['-i', join(work, id + '.wav'), '-af', `${trim},areverse,${trim},areverse,loudnorm=I=-18:TP=-2:LRA=11`, '-ac', '1', '-ar', '24000', '-b:a', '64k', '-write_xing', '0', file]);
        result[id] = { seconds: seconds(file), text: wanted[id] };
      }
    } finally { rmSync(work, { recursive: true, force: true }); }
  }
  for (const file of readdirSync(voiceDir)) if (!wanted[file.replace('.mp3', '')]) rmSync(join(voiceDir, file));
  writeFileSync(voiceFile, JSON.stringify(Object.fromEntries(Object.keys(wanted).map(id => [id, result[id]])), null, 1) + '\n');
  console.log(`錄了 ${todo.length} 句，共 ${Object.keys(wanted).length} 句`);
  if (todo.length) listen(todo, wanted);
  return wanted;
}

/** 轉回文字，讓人對照有沒有唸錯。全部接成一個檔再辨識，比一句一句快十倍 */
function listen(ids, wanted) {
  const work = mkdtempSync(join(tmpdir(), 'nazirite-listen-')), gap = .7;
  try {
    const list = join(work, 'list.txt'), silence = join(work, 'gap.wav'), all = join(work, 'all.wav');
    ffmpeg(['-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', String(gap), silence]);
    const starts = []; let at = 0;
    const parts = ids.map(id => { const wav = join(work, id + '.wav'); ffmpeg(['-i', join(voiceDir, id + '.mp3'), '-ar', '24000', '-ac', '1', wav]); starts.push(at); at += seconds(wav) + gap; return `file '${wav}'\nfile '${silence}'`; });
    writeFileSync(list, parts.join('\n').replaceAll('\\', '/')); ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'pcm_s16le', all]);
    const snapshots = join(maker, 'models/whisper/models--Systran--faster-whisper-small/snapshots');
    const code = `import json,sys
from faster_whisper import WhisperModel
import opencc
m=WhisperModel(sys.argv[1],device='cpu',compute_type='int8'); c=opencc.OpenCC('s2t')
print(json.dumps([[w.start,c.convert(w.word)] for s in m.transcribe(sys.argv[2],language='zh',beam_size=3,word_timestamps=True)[0] for w in s.words],ensure_ascii=False))`;
    const words = JSON.parse(run(py, ['-B', '-c', code, join(snapshots, readdirSync(snapshots)[0]), all], { cwd: maker, env: { ...process.env, PYTHONUTF8: '1' } }));
    ids.forEach((id, i) => console.log(`${id}\n  寫 ${wanted[id]}\n  聽 ${words.filter(([t]) => t >= starts[i] - .35 && t < (starts[i + 1] ?? Infinity) - .35).map(([, word]) => word).join('')}`));
  } finally { rmSync(work, { recursive: true, force: true }); }
}

/* ---------- 環境聲與配樂 ---------- */
// 全部是 CC0。from：Freesound 編號和預覽檔；file：專案裡已有的檔。at、long：從第幾秒取多長；loud：響度
const free = (id, user) => `https://cdn.freesound.org/previews/${Math.floor(id / 1000)}/${id}_${user}-hq.mp3`;
const feasts = join(root, 'sites/摩西五經/耶和華的節期/public/audio');
export const sounds = {
  chatter: { by: 'JonnyThePonny', id: 253069, at: 104, long: 18, loud: -26, how: 'highpass=f=120,lowpass=f=6500' },
  banquet: { by: 'Pfannkuchn', id: 457606, at: 84, long: 16, loud: -25, how: 'highpass=f=110,lowpass=f=7000' },
  harbour: { by: 'Further_Roman', id: 208074, at: 50, long: 16, loud: -27, how: 'highpass=f=70' },
  steps: { by: 'timothyd4y', id: 473792, at: 2, long: 16, loud: -26, how: 'highpass=f=80,lowpass=f=5500' },
  river: { by: 'AugustSandberg', id: 677397, file: 'materials/audio/candidates/river-1-677397.mp3', at: 20, long: 14, loud: -28 },
  wind: { by: 'Globofonia', id: 553733, file: 'materials/audio/candidates/valley-wind-1-553733.mp3', at: 20, long: 18, loud: -30 },
  court: { by: 'kyles', id: 405000, file: 'materials/audio/candidates/crowd-murmur-1-405000.mp3', at: 15, long: 14, loud: -28 },
  night: { by: 'felix.blume', id: 651241, file: join(feasts, 'night-wind.mp3'), at: 3, long: 18, loud: -30 },
  fire: { by: 'HECKFRICKER', id: 729395, file: join(feasts, 'fire.mp3'), at: 2, long: 14, loud: -29 },
  field: { by: 'Uganda', id: 38976, file: join(feasts, 'field-wind.mp3'), at: 0, long: 8, loud: -30 },
  lamb: { by: 'swiftoid', id: 182509, file: join(feasts, 'lamb.mp3'), at: 0, long: 3.5, loud: -26, how: 'apad=pad_dur=7' },
  bees: { by: 'Audeption', id: 528265, url: free(528265, 8323418), at: 12, long: 12, loud: -31 },
  bells: { by: 'venaportae', id: 163454, url: free(163454, 2881353), at: 20, long: 12, loud: -29 },
  pour: { by: 'AugustSandberg', id: 677397, file: 'sites/利未記/第1章/public/film/audio/pour.mp3', at: 0, long: 2.8, loud: -22, once: true },
  bowl: { by: 'kessir', id: 264760, at: 12.4, long: 2.4, loud: -22, how: 'highpass=f=150', once: true },
  cut: { by: 'deleted_user_4233930', id: 234679, file: 'sites/摩西五經/祭司聖衣/public/audio/cut.mp3', at: 0, long: .55, loud: -22, once: true },
  mill: { by: '本站合成', loud: -26 },
  music: { by: 'Kistol〈Waiting II〉，OpenGameArt', file: 'materials/audio/bgm-more/raw/waiting-ii/Waiting II_0.ogg', at: 2, long: 94, loud: -30, music: true },
};

async function source(name, { file, url, id }) {
  if (file) return file.startsWith('materials/') ? join(materials, file.slice(10)) : resolve(root, file);
  const path = join(cache, id + '.mp3');
  if (!existsSync(path)) {
    if (!url) {
      const page = await (await fetch(`https://freesound.org/s/${id}/`, { headers: { 'User-Agent': 'Mozilla/5.0' } })).text();
      url = page.match(new RegExp(`https://cdn\\.freesound\\.org/previews/\\d+/${id}_\\d+-hq\\.mp3`))?.[0];
    }
    writeFileSync(path, Buffer.from(await (await fetch(url)).arrayBuffer()));
  }
  return path;
}

async function sfx(names) {
  for (const name of names.length ? names : Object.keys(sounds)) {
    const s = sounds[name], out = join(audioDir, name + '.mp3');
    if (name === 'mill') run('python', ['-X', 'utf8', join(site, 'scripts/mill.py'), join(cache, 'mill.wav')]);
    const input = name === 'mill' ? join(cache, 'mill.wav') : await source(name, s);
    const fade = s.music ? `,afade=t=in:d=2,afade=t=out:st=${s.long - 3}:d=3` : s.once ? '' : ',afade=t=in:d=0.05';
    ffmpeg(['-ss', String(s.at || 0), '-t', String(s.long || 60), '-i', input, '-af', `${s.how || 'anull'},loudnorm=I=${s.loud}:TP=-3:LRA=9${fade}`, ...(s.music ? ['-ac', '2', '-ar', '44100', '-b:a', '96k'] : ['-ac', '1', '-ar', '32000', '-b:a', '64k']), out]);
    console.log(name.padEnd(9), String(seconds(out)).padStart(7), '秒', (statSync(out).size / 1000).toFixed(0).padStart(5), 'KB');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, ...rest] = process.argv.slice(2);
  if (mode === 'voice') await voice(rest.includes('--all'));
  else if (mode === 'listen') { const wanted = await lines(); listen(rest.length ? rest : Object.keys(wanted), wanted); }
  else if (mode === 'sfx') await sfx(rest);
  else console.log('用法：node scripts/build-audio.mjs voice [--all] | sfx [名字…]');
}
