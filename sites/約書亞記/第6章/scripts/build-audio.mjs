import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, '..');
const root = resolve(here, '../../../..');
const outDir = join(site, 'public', 'audio');
const voiceDir = join(site, 'public', 'voice');
const voiceFile = join(site, 'src', 'voice.json');
const audioRoot = join(root, 'materials', 'audio');
const maker = process.env.VIDEO_MAKER || resolve(root, '..', 'video_maker');
const py = join(maker, '.venv', 'Scripts', 'python.exe');
const loudness = new Map([
  ['horn-1', -21], ['horn-2', -21], ['horn-3', -21], ['horn-4', -21], ['horn-long', -16],
  ['shout', -14], ['collapse', -15], ['wind', -34], ['march', -30], ['music', -33],
  ['knock', -20], ['gate', -17], ['runners', -24], ['straw', -25], ['rope', -25],
]);
mkdirSync(outDir, { recursive: true });
mkdirSync(voiceDir, { recursive: true });

function run(cmd, args, options = {}) {
  const result = spawnSync(cmd, args, { encoding: 'utf8', windowsHide: true, ...options });
  if (result.status !== 0) throw new Error(`${cmd} failed (${result.status}):\n${result.stderr || result.stdout}`);
  return result.stdout || '';
}
function ffmpeg(args) { return run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]); }
function src(path) { return resolve(path); }
function mp3(name) { return join(outDir, `${name}.mp3`); }

function normalize(name) {
  const target = loudness.get(name), path = mp3(name), temp = `${path}.norm.mp3`;
  const result = spawnSync('ffmpeg', ['-hide_banner', '-i', path, '-af', `loudnorm=I=${target}:TP=-1.5:LRA=11:print_format=json`, '-f', 'null', '-'], { encoding: 'utf8', windowsHide: true });
  const log = `${result.stdout || ''}\n${result.stderr || ''}`;
  const measured = JSON.parse(log.match(/\{\s*"input_i"[\s\S]*?\n\}/)?.[0] || '{}');
  if (result.status !== 0 || !measured.input_i) throw new Error(`loudnorm analysis failed: ${name}`);
  ffmpeg(['-i', path, '-af', `loudnorm=I=${target}:TP=-1.5:LRA=11:measured_I=${measured.input_i}:measured_TP=${measured.input_tp}:measured_LRA=${measured.input_lra}:measured_thresh=${measured.input_thresh}:offset=${measured.target_offset}:linear=true`, '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '128k', '-write_xing', '0', temp]);
  renameSync(temp, path);
}

function buildHorn(name) {
  const hornA = join(audioRoot, 'shofar', 'shofar-479310.mp3');
  const hornB = join(audioRoot, 'shofar', 'shofar-223368.mp3');
  if (name.startsWith('horn-') && name !== 'horn-long') {
    const parts = [[hornA, 1.76, 1.76, 0], [hornB, 13.51, 1.72, 0], [hornB, 21.42, 1.96, 0.7], [hornB, 38.42, 2.55, -0.5]];
    const [file, start, duration, cents] = parts[Number(name.slice(-1)) - 1];
    const pitch = 2 ** (cents / 1200);
    ffmpeg(['-ss', String(start), '-i', src(file), '-t', String(duration), '-af', `silenceremove=start_periods=1:start_duration=0.035:start_threshold=-42dB:stop_periods=1:stop_duration=0.05:stop_threshold=-42dB,asetrate=44100*${pitch},aresample=44100,atempo=${1 / pitch},afade=t=in:d=0.02,afade=t=out:st=${Math.max(0.2, duration - 0.18)}:d=0.18,aecho=0.8:0.88:36:0.08`, '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', mp3(name)]);
    return;
  }
  const starts = [38.45, 40.85, 43.3, 45, 0.2, 13.5, 21.42];
  const args = [], filters = [];
  starts.forEach((at) => args.push('-ss', String(at), '-i', src(hornB)));
  starts.forEach((_, i) => {
    const delay = [0, 47, 101, 158, 214, 275, 338][i], cents = [-49, -31, -14, 0, 17, 36, 55][i], rate = 2 ** (cents / 1200);
    filters.push(`[${i}:a]atrim=0:3.7,asetrate=44100*${rate},aresample=44100,atempo=${1 / rate},adelay=${delay}|${delay},afade=t=out:st=3.2:d=0.5,volume=0.24,pan=stereo|c0=c0*${i < 3 ? 1 : 0.45}|c1=c0*${i > 3 ? 1 : 0.45}[h${i}]`);
  });
  args.push('-filter_complex', `${filters.join(';')};${starts.map((_, i) => `[h${i}]`).join('')}amix=inputs=7:normalize=0,alimiter=limit=0.95[out]`, '-map', '[out]', '-t', '7.8', '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '128k', mp3(name));
  ffmpeg(args);
}

function buildSfx(names) {
  const crowdA = join(audioRoot, 'candidates', 'crowd-surge-1-764323.mp3');
  const crowdB = join(audioRoot, 'processed', 'crowd-surge-processed-1.mp3');
  const stone = join(audioRoot, 'processed', 'stone-thud-processed-1.mp3');
  const wind = join(audioRoot, 'candidates', 'desert-wind-1-827840.mp3');
  const music = join(audioRoot, 'bgm-candidates', 'ruins_of_an_ancient_culture_.wav');
  const oak = join(audioRoot, 'candidates', 'oak-leaves-1-435206.mp3');
  const selected = (name) => names.has(name);
  for (const name of ['horn-1', 'horn-2', 'horn-3', 'horn-4', 'horn-long']) if (selected(name)) buildHorn(name);
  if (selected('shout')) ffmpeg(['-stream_loop', '-1', '-i', src(crowdA), '-stream_loop', '-1', '-i', src(crowdB), '-filter_complex', '[0:a]atrim=0:7,asetrate=44100*0.94,aresample=44100,atempo=1.064,afade=t=in:d=0.23,afade=t=out:st=4.5:d=2.5,volume=0.42,pan=stereo|c0=c0*0.85|c1=c0*0.4[a];[1:a]atrim=0:7,asetrate=44100*1.035,aresample=44100,atempo=0.966,afade=t=in:d=0.25,afade=t=out:st=4.5:d=2.5,volume=0.48,pan=stereo|c0=c0*0.4|c1=c0*0.85[b];[a][b]amix=inputs=2:normalize=0,alimiter=limit=0.95[out]', '-map', '[out]', '-t', '7', '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '128k', mp3('shout')]);
  if (selected('collapse')) {
    const args = [], times = [0, 0.31, 0.62, 0.91, 1.19, 1.47, 1.74, 2, 2.25, 2.49, 2.72, 2.95], filters = [];
    times.forEach(() => args.push('-i', src(stone)));
    times.forEach((at, i) => { const pan = i / (times.length - 1) * 2 - 1; filters.push(`[${i}:a]atrim=0:0.75,afade=t=out:st=0.48:d=0.27,volume=${0.32 + i * 0.052},adelay=${Math.round(at * 1000)}|${Math.round(at * 1000)},pan=stereo|c0=c0*${(1 - pan) / 2}|c1=c0*${(1 + pan) / 2}[t${i}]`); });
    args.push('-filter_complex', `${filters.join(';')};anoisesrc=color=brown:sample_rate=44100:duration=5.4:seed=4729,lowpass=f=1800,volume=0.035,afade=t=in:d=2.5,afade=t=out:st=3.6:d=1.8[debris];${times.map((_, i) => `[t${i}]`).join('')}[debris]amix=inputs=13:normalize=0,alimiter=limit=0.95[out]`, '-map', '[out]', '-t', '5.4', '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '128k', mp3('collapse'));
    ffmpeg(args);
  }
  if (selected('wind')) ffmpeg(['-stream_loop', '-1', '-i', src(wind), '-filter_complex', '[0:a]atrim=0:22,aformat=sample_rates=44100:channel_layouts=stereo,afade=t=in:d=2,afade=t=out:st=20:d=2[out]', '-map', '[out]', '-t', '20', '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '96k', mp3('wind')]);
  if (selected('music')) ffmpeg(['-stream_loop', '-1', '-i', src(music), '-filter_complex', '[0:a]atrim=0:53,aformat=sample_rates=44100:channel_layouts=stereo,afade=t=in:d=3,afade=t=out:st=50:d=3[out]', '-map', '[out]', '-t', '50', '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '96k', mp3('music')]);
  if (selected('march')) {
    const args = [], filters = [], refs = [], count = 36;
    for (let i = 0; i < count; i++) { args.push('-f', 'lavfi', '-i', `anoisesrc=color=pink:sample_rate=44100:duration=11.12:seed=${8101 + i}`); const jitter = (i * 37) % 181 - 90; filters.push(`[${i}:a]highpass=f=350,lowpass=f=5200,volume=0.014,volume='if(lt(mod(t+${((i % 7) * 0.011).toFixed(3)},0.556),0.09),1,0)',adelay=${Math.max(0, jitter + 90)}|${Math.max(0, jitter + 90)}[g${i}]`); refs.push(`[g${i}]`); }
    ffmpeg([...args, '-filter_complex', `${filters.join(';')};${refs.join('')}amix=inputs=${count}:normalize=0,afade=t=in:d=0.15,afade=t=out:st=10.9:d=0.21[out]`, '-map', '[out]', '-t', String(20 / 1.8), '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '96k', mp3('march')]);
  }
  if (selected('knock')) ffmpeg(['-i', src(stone), '-filter_complex', '[0:a]asplit=3[a][b][c];[a]atrim=0:0.18,lowpass=f=600,volume=0.72,adelay=80|80[x];[b]atrim=0.1:0.28,lowpass=f=850,volume=0.55,adelay=410|410[y];[c]atrim=0.02:0.18,lowpass=f=520,volume=0.66,adelay=760|760[z];[x][y][z]amix=inputs=3:normalize=0,afade=t=in:d=0.025,afade=t=out:st=1.13:d=0.12,pan=stereo|c0=c0|c1=c0[out]', '-map', '[out]', '-t', '1.25', '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '96k', mp3('knock')]);
  if (selected('gate')) ffmpeg(['-i', src(stone), '-i', src(oak), '-filter_complex', '[1:a]atrim=0:2.35,lowpass=f=220,volume=0.12,afade=t=in:d=0.08,afade=t=out:st=0.63:d=0.08[a];[1:a]atrim=0:2.35,bandpass=f=780:width_type=h:w=520,volume=0.035,afade=t=in:d=0.1,afade=t=out:st=0.59:d=0.08[b];[a][b]amix=inputs=2:normalize=0[creak];[0:a]atrim=0:0.62,lowpass=f=390,volume=0.95,afade=t=in:d=0.01,afade=t=out:st=0.46:d=0.16,adelay=770|770[slam];[0:a]atrim=0.22:0.36,lowpass=f=1300,volume=0.42,adelay=1060|1060[latch];[creak][slam][latch]amix=inputs=3:normalize=0,alimiter=limit=0.84,afade=t=in:d=0.02,afade=t=out:st=2.2:d=0.15[out]', '-map', '[out]', '-t', '2.35', '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '96k', mp3('gate')]);
  if (selected('runners')) ffmpeg(['-f', 'lavfi', '-i', 'anoisesrc=color=pink:sample_rate=44100:duration=4.9:seed=7631', '-i', src(oak), '-filter_complex', '[0:a]highpass=f=100,lowpass=f=1800,volume=0.13,volume=\'if(lt(mod(t,0.24),0.10),1,0.12)\':eval=frame,afade=t=in:d=0.03,afade=t=out:st=3.75:d=1.15,pan=stereo|c0=c0|c1=c0[out]', '-map', '[out]', '-t', '4.9', '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '96k', mp3('runners')]);
  if (selected('straw')) ffmpeg(['-i', src(oak), '-filter_complex', '[0:a]atrim=0:1.6,highpass=f=700,lowpass=f=9000,volume=0.55,asetrate=44100*0.9,aresample=44100,afade=t=in:d=0.04,afade=t=out:st=1.42:d=0.18,pan=stereo|c0=c0|c1=c0[out]', '-map', '[out]', '-t', '1.6', '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '96k', mp3('straw')]);
  if (selected('rope')) ffmpeg(['-f', 'lavfi', '-i', 'anoisesrc=color=pink:sample_rate=44100:duration=3.9:seed=9211', '-i', src(stone), '-filter_complex', '[0:a]highpass=f=180,lowpass=f=3600,volume=0.18,volume=\'if(lt(mod(t,0.68),0.36),1,0.32)\':eval=frame[a];[1:a]bandpass=f=360:width_type=h:w=220,volume=0.04,volume=\'if(lt(mod(t+0.19,1.1),0.14),1,0.18)\':eval=frame[b];[a][b]amix=inputs=2:normalize=0,afade=t=in:d=0.06,afade=t=out:st=3.62:d=0.25,pan=stereo|c0=c0|c1=c0[out]', '-map', '[out]', '-t', '3.9', '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '96k', mp3('rope')]);
  for (const name of names) normalize(name);
  report(names);
}

function readLines() {
  const source = readFileSync(join(site, 'src', 'lines.js'), 'utf8'), lines = {};
  for (const match of source.matchAll(/^\s*(\w+):\s*\{\s*voice:\s*'([njr])',\s*text:\s*'((?:\\.|[^'])*)'\s*\}/gm)) lines[match[1]] = { voice: match[2], text: match[3].replaceAll("\\'", "'") };
  if (!Object.keys(lines).length) throw new Error('Could not read LINES from src/lines.js');
  return lines;
}
function encodeVoice(input, output) {
  ffmpeg(['-i', input, '-af', 'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-48dB:start_silence=0.06,areverse,silenceremove=start_periods=1:start_duration=0.02:start_threshold=-48dB:start_silence=0.06,areverse,loudnorm=I=-18:TP=-2:LRA=11', '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '64k', '-write_xing', '0', output]);
}
function whisper(files, ids) {
  const models = join(maker, 'models', 'whisper', 'models--Systran--faster-whisper-small'), snapshots = join(models, 'snapshots'), snapshot = join(snapshots, readdirSync(snapshots)[0]);
  const code = `import json,sys; from faster_whisper import WhisperModel; m=WhisperModel(${JSON.stringify(snapshot)},device='cpu',compute_type='int8'); print(json.dumps({i: ''.join(s.text for s in m.transcribe(p,language='zh',beam_size=3)[0]) for i,p in zip(json.loads(sys.argv[1]),json.loads(sys.argv[2]))},ensure_ascii=False))`;
  return JSON.parse(run(py, ['-B', '-c', code, JSON.stringify(ids), JSON.stringify(files)], { cwd: maker, env: { ...process.env, PYTHONUTF8: '1' } }).trim());
}
function buildVoice(missingOnly) {
  const all = readLines(), prior = JSON.parse(readFileSync(voiceFile, 'utf8'));
  const lines = Object.fromEntries(Object.entries(all).filter(([id]) => !missingOnly || !statSync(join(voiceDir, `${id}.mp3`), { throwIfNoEntry: false })));
  if (!Object.keys(lines).length) { console.log('沒有缺少的旁白。'); return; }
  const work = mkdtempSync(join(tmpdir(), 'jericho-voice-'));
  try {
    const pron = { '繫': '記', '麻稈': '麻趕', '著': '着', '快快地去': '快快的去', '關得': '關的', '待在': '呆在' };
    for (const voice of ['n', 'j', 'r']) {
      const entries = Object.entries(lines).filter(([, line]) => line.voice === voice); if (!entries.length) continue;
      const voiceName = { n: 'zm_031', j: 'zm_029', r: 'zf_001' }[voice], folder = join(work, voice); mkdirSync(folder, { recursive: true });
      const script = join(work, `${voice}.json`);
      writeFileSync(script, JSON.stringify({ lang: 'zh', voice: voiceName, speed: voice === 'j' ? 1 : 0.95, gap: 0, pron, scenes: entries.map(([id, line]) => ({ id, text: line.text, gap: 0 })) }, null, 2), 'utf8');
      run(py, ['-B', join(maker, 'scripts', 'tts.py'), script, '--out', folder], { cwd: maker, env: { ...process.env, PYTHONUTF8: '1' } });
      for (const [id] of entries) encodeVoice(join(folder, `${id}.wav`), join(voiceDir, `${id}.mp3`));
    }
    const durations = { ...prior };
    for (const id of Object.keys(lines)) durations[id] = { duration: Number(JSON.parse(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', join(voiceDir, `${id}.mp3`)] )).format.duration) };
    writeFileSync(voiceFile, `${JSON.stringify(durations, null, 2)}\n`, 'utf8');
    const ids = Object.keys(lines), heard = whisper(ids.map((id) => join(voiceDir, `${id}.mp3`)), ids);
    for (const [id, line] of Object.entries(lines)) console.log(`旁白 ${id}\n  原文：${line.text}\n  聽到的：${heard[id] || ''}\n  秒數：${durations[id].duration.toFixed(2)}`);
  } finally { rmSync(work, { recursive: true, force: true }); }
}
function report(names) {
  console.log('\n檔名                 長度(s)  LUFS   峰值(dBFS)');
  for (const name of names) {
    const path = mp3(name), duration = Number(JSON.parse(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', path])).format.duration);
    const result = spawnSync('ffmpeg', ['-hide_banner', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', windowsHide: true }), text = `${result.stdout || ''}\n${result.stderr || ''}`;
    const lufs = [...text.matchAll(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/g)].at(-1)?.[1] || '—', peak = [...text.matchAll(/Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/g)].at(-1)?.[1] || '—';
    console.log(`${name}.mp3`.padEnd(20) + `${duration.toFixed(2).padStart(7)}  ${String(lufs).padStart(6)}  ${String(peak).padStart(10)}`);
  }
}
function usage() { console.log('用法：node scripts/build-audio.mjs sfx <名字…> | sfx --all | voice --missing | voice --all'); }

const [, , mode, ...options] = process.argv;
if (!mode) usage();
else if (mode === 'sfx') {
  if (options.length === 1 && options[0] === '--all') buildSfx(new Set(loudness.keys()));
  else if (options.length && !options.some((arg) => arg.startsWith('--'))) {
    const names = options.map((arg) => arg.replace(/\.mp3$/i, ''));
    const unknown = names.filter((name) => !loudness.has(name));
    if (unknown.length) throw new Error(`未知音效：${unknown.join('、')}`);
    buildSfx(new Set(names));
  } else usage();
} else if (mode === 'voice' && options.length === 1 && ['--missing', '--all'].includes(options[0])) buildVoice(options[0] === '--missing');
else usage();
