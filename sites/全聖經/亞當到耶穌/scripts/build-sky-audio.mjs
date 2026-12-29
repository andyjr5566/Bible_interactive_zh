// 星空旁白與聲音建置。
// node scripts/build-sky-audio.mjs voice [--all] [句子…]
// node scripts/build-sky-audio.mjs listen [句子…]
// node scripts/build-sky-audio.mjs sfx [名字…]
// node scripts/build-sky-audio.mjs list
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..'), root = resolve(site, '../../..');
const maker = process.env.VIDEO_MAKER || resolve(root, '../video_maker'), py = join(maker, '.venv/Scripts/python.exe');
const voiceDir = join(site, 'public/sky/voice'), audioDir = join(site, 'public/sky/audio'), voiceFile = join(site, 'src/sky/content/voice.json');
const cache = join(tmpdir(), 'adam-sky-audio');
const materials = process.env.MATERIALS || join(root, 'materials');
const SOUND = { 著: '着' };
const SPEED = 1.12;

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', windowsHide: true, maxBuffer: 1 << 26, ...options });
  if (result.status !== 0) throw new Error(`${command} ${args.slice(0, 3).join(' ')}\n${result.stderr || result.stdout || result.error}`);
  return result.stdout;
}
const ffmpeg = args => run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
const seconds = file => +Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])).toFixed(3);
async function lines() {
  const { story } = await import(pathToFileURL(join(site, 'src/sky/content/story.ts')));
  const list = {};
  for (const part of story) part.beats.forEach((beat, i) => { list[`s${part.id}-${i + 1}`] = beat.voice ?? beat.say; });
  return list;
}
function recorded(text) { return text.replace(/([。！？])」/g, '$1'); }
function estimate(text) { return Math.max(1, Math.round([...text].length / 4.4 * 10) / 10); }

async function voice(all, ids) {
  const wanted = await lines();
  const old = existsSync(voiceFile) ? JSON.parse(readFileSync(voiceFile, 'utf8')) : {};
  const selected = ids.length ? ids.filter(id => wanted[id]) : Object.keys(wanted);
  for (const id of ids) if (!wanted[id]) throw new Error(`找不到旁白：${id}`);
  mkdirSync(voiceDir, { recursive: true }); mkdirSync(dirname(voiceFile), { recursive: true });
  const todo = selected.filter(id => all || old[id]?.text !== recorded(wanted[id]) || !existsSync(join(voiceDir, id + '.mp3')));
  const result = { ...old };
  if (todo.length) {
    const work = mkdtempSync(join(tmpdir(), 'adam-sky-voice-'));
    try {
      const script = join(work, 'script.json');
      writeFileSync(script, JSON.stringify({ lang: 'zh', voice: 'zm_031', speed: SPEED, gap: 0, pron: SOUND, scenes: todo.map(id => ({ id, text: recorded(wanted[id]), gap: 0 })) }));
      run(py, ['-B', join(maker, 'scripts/tts.py'), script, '--out', work], { cwd: maker, env: { ...process.env, PYTHONUTF8: '1' } });
      const trim = 'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-48dB:start_silence=0.06';
      for (const id of todo) {
        const file = join(voiceDir, id + '.mp3');
        ffmpeg(['-i', join(work, id + '.wav'), '-af', `${trim},areverse,${trim},areverse,loudnorm=I=-18:TP=-2:LRA=11`, '-ac', '1', '-ar', '24000', '-b:a', '64k', '-write_xing', '0', file]);
        result[id] = { seconds: seconds(file), text: recorded(wanted[id]) };
      }
    } finally { rmSync(work, { recursive: true, force: true }); }
  }
  writeFileSync(voiceFile, JSON.stringify(result, null, 1) + '\n');
  console.log(`錄了 ${todo.length} 句，共選取 ${selected.length} 句`);
  if (todo.length) listen(todo, wanted);
}

function listen(ids, wanted) {
  const work = mkdtempSync(join(tmpdir(), 'adam-sky-listen-')), gap = .7;
  try {
    const list = join(work, 'list.txt'), silence = join(work, 'gap.wav'), all = join(work, 'all.wav');
    ffmpeg(['-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', String(gap), silence]);
    const starts = []; let at = 0;
    const parts = ids.map(id => { const wav = join(work, id + '.wav'); ffmpeg(['-i', join(voiceDir, id + '.mp3'), '-ar', '24000', '-ac', '1', wav]); starts.push(at); at += seconds(wav) + gap; return `file '${wav}'\nfile '${silence}'`; });
    writeFileSync(list, parts.join('\n').replaceAll('\\', '/')); ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'pcm_s16le', all]);
    const snapshots = join(maker, 'models/whisper/models--Systran--faster-whisper-small/snapshots');
    const code = `import json,sys\nfrom faster_whisper import WhisperModel\nimport opencc\nm=WhisperModel(sys.argv[1],device='cpu',compute_type='int8'); c=opencc.OpenCC('s2t')\nprint(json.dumps([[w.start,c.convert(w.word)] for s in m.transcribe(sys.argv[2],language='zh',beam_size=3,word_timestamps=True)[0] for w in s.words],ensure_ascii=False))`;
    const words = JSON.parse(run(py, ['-B', '-c', code, join(snapshots, readdirSync(snapshots)[0]), all], { cwd: maker, env: { ...process.env, PYTHONUTF8: '1' } }));
    ids.forEach((id, i) => console.log(`${id}\n  寫 ${wanted[id]}\n  聽 ${words.filter(([t]) => t >= starts[i] - .35 && t < (starts[i + 1] ?? Infinity) - .35).map(([, word]) => word).join('')}`));
  } finally { rmSync(work, { recursive: true, force: true }); }
}

const feasts = join(root, 'sites/摩西五經/耶和華的節期/public/audio');
export const sounds = {
  night: { by: 'felix.blume', id: 651241, file: join(feasts, 'night-wind.mp3'), at: 3, long: 18, loud: -30 },
  fire: { by: 'HECKFRICKER', id: 729395, file: join(feasts, 'fire.mp3'), at: 2, long: 14, loud: -29 },
  water: { by: 'AugustSandberg', id: 677397, file: 'materials/audio/candidates/river-1-677397.mp3', at: 20, long: 14, loud: -31 },
  music: { by: 'Yoiyami，OpenGameArt，CC0', file: 'materials/audio/bgm-more/raw/first-light-particles-%E2%80%93-cc0-atmospheric-pianoambient-track/first_light_particles_0.wav', at: 0, long: 129, loud: -30, music: true },
};
async function source({ file }) { return file.startsWith('materials/') ? join(materials, file.slice(10)) : resolve(root, file); }
async function sfx(names) {
  mkdirSync(audioDir, { recursive: true });
  for (const name of names.length ? names : Object.keys(sounds)) {
    const s = sounds[name]; if (!s) throw new Error(`找不到聲音：${name}`);
    const out = join(audioDir, name + '.mp3'), input = await source(s);
    const fade = s.music ? `,afade=t=in:d=2,afade=t=out:st=${s.long - 4}:d=4` : ',afade=t=in:d=0.05';
    ffmpeg(['-ss', String(s.at), ...(s.long ? ['-t', String(s.long)] : []), '-i', input, '-af', `${s.how || 'anull'},loudnorm=I=${s.loud}:TP=-3:LRA=9${fade}`, ...(s.music ? ['-ac', '2', '-ar', '44100', '-b:a', '96k'] : ['-ac', '1', '-ar', '32000', '-b:a', '64k']), out]);
    console.log(name.padEnd(9), String(seconds(out)).padStart(7), '秒', (statSync(out).size / 1000).toFixed(0).padStart(5), 'KB');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, ...rest] = process.argv.slice(2);
  if (mode === 'voice') await voice(rest.includes('--all'), rest.filter(x => x !== '--all'));
  else if (mode === 'listen') { const wanted = await lines(), ids = rest.length ? rest : Object.keys(wanted); listen(ids, wanted); }
  else if (mode === 'sfx') await sfx(rest);
  else if (mode === 'list') { const wanted = await lines(); for (const [id, text] of Object.entries(wanted)) console.log(`${id}\t${estimate(text)} 秒\t${text}`); }
  else console.log('用法：node scripts/build-sky-audio.mjs voice [--all] [句子…] | listen [句子…] | sfx [名字…] | list');
}
