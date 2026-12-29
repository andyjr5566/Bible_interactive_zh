import { afterEach, expect, it, vi } from 'vitest';
import { createSound } from './sound';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

function setup(fetch: () => Promise<unknown>) {
  vi.useFakeTimers();
  const sources: { start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; onended?: () => void }[] = [];
  const param = () => ({ value: 0, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {} });
  const makeBuffer = (channels: number, length: number, sampleRate: number) => {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return { numberOfChannels: channels, length, sampleRate, duration: length / sampleRate,
      getChannelData: (channel: number) => data[channel], copyToChannel: (samples: Float32Array, channel: number) => data[channel].set(samples) };
  };
  class Audio {
    currentTime = 0; destination = {}; createBuffer = makeBuffer;
    createGain() { return { gain: param(), connect: (to: unknown) => to }; }
    createBufferSource() {
      const source = { start: vi.fn(), stop: vi.fn(), connect: (to: unknown) => to };
      sources.push(source);
      return source;
    }
    decodeAudioData() { return Promise.resolve(makeBuffer(1, 22050, 22050)); }
    resume() { return Promise.resolve(); }
  }
  vi.stubGlobal('window', { AudioContext: Audio });
  const get = vi.fn(fetch);
  vi.stubGlobal('fetch', get);
  const sound = createSound();
  sound.unlock();
  return { sound, get, sources };
}

const good = { ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)) };

it('旁白第一次沒載到，會自己再要一次', async () => {
  let n = 0;
  const { sound, get } = setup(() => n++ ? Promise.resolve(good) : Promise.reject(new Error()));
  sound.ahead(['s1-1']);
  await vi.advanceTimersByTimeAsync(100);
  sound.ahead(['s1-1']);
  expect(sound.ready('s1-1')).toBe(false);
  expect(get).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(300);
  expect(sound.ready('s1-1')).toBe(true);
  expect(get).toHaveBeenCalledTimes(2);
});

it('已經過去的旁白就不再要', async () => {
  const { sound, get } = setup(() => Promise.reject(new Error()));
  sound.ahead(['s1-1']);
  await vi.advanceTimersByTimeAsync(100);
  sound.ahead([]);
  await vi.advanceTimersByTimeAsync(60000);
  expect(get).toHaveBeenCalledTimes(1);
});

it('變速以後，從句子中間接著唸同一個字', async () => {
  const { sound, sources } = setup(() => Promise.resolve(good));
  sound.ahead(['s1-1']);
  await vi.advanceTimersByTimeAsync(10);
  sound.say('s1-1', .5);
  expect(sources[0].start).toHaveBeenCalledWith(0, .5);
  sound.setRate(2);
  expect(sources[0].stop).toHaveBeenCalled();
  expect(sources[1].start.mock.calls[0][1]).toBeCloseTo((.5 + .062) / 2, 2);
});

it('唸完的句子不會把尾巴再唸一次，跳回去才重唸', async () => {
  const { sound, sources } = setup(() => Promise.resolve(good));
  sound.ahead(['s1-1']);
  await vi.advanceTimersByTimeAsync(10);
  sound.say('s1-1', 0);
  sources[0].onended!();
  sound.say('s1-1', .97);
  expect(sources).toHaveLength(1);
  sound.hush();
  sound.say('s1-1', 0);
  expect(sources).toHaveLength(2);
});
