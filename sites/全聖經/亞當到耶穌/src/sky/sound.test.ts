import { afterEach, expect, it, vi } from 'vitest';
import { createSound } from './sound';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

function setup(fetch: () => Promise<unknown>) {
  vi.useFakeTimers();
  const param = () => ({ value: 0, setTargetAtTime() {} });
  class Audio {
    currentTime = 0; destination = {};
    createGain() { return { gain: param(), connect: (to: unknown) => to }; }
    decodeAudioData() { return Promise.resolve({ duration: 1 }); }
    resume() { return Promise.resolve(); }
  }
  vi.stubGlobal('window', { AudioContext: Audio });
  const get = vi.fn(fetch);
  vi.stubGlobal('fetch', get);
  const sound = createSound();
  sound.unlock();
  return { sound, get };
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
