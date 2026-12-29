import { expect, it } from 'vitest';
import { stretch } from './stretch';

const sampleRate = 22050;
const tone = (seconds: number) => Float32Array.from({ length: sampleRate * seconds }, (_, i) => Math.sin(2 * Math.PI * 220 * i / sampleRate) * 0.7);
const crossings = (samples: Float32Array) => {
  let count = 0;
  for (let i = 1; i < samples.length; i++) if (samples[i - 1] <= 0 && samples[i] > 0) count++;
  return count / (samples.length / sampleRate);
};

it.each([0.75, 1.25, 1.5, 2])('保留音高並符合長度，速度 %f', rate => {
  const input = tone(1);
  const output = stretch(input, sampleRate, rate);
  expect(output.length).toBeCloseTo(input.length / rate, -1);
  expect(Math.abs(crossings(output) - 220) / 220).toBeLessThan(0.01);
  let peak = 0;
  for (const sample of output) peak = Math.max(peak, Math.abs(sample));
  expect(peak).toBeLessThanOrEqual(0.735);
});

it('速度一倍直接回傳原音，靜音段維持安靜', () => {
  const input = new Float32Array(sampleRate);
  input.set(tone(.5), 0);
  const output = stretch(input, sampleRate, 1.5);
  expect(stretch(input, sampleRate, 1)).toBe(input);
  expect(Math.max(...output.slice(Math.floor(.55 * sampleRate / 1.5)).map(Math.abs))).toBeLessThan(1e-6);
});

it('十秒錄音可在六十毫秒內處理', () => {
  const input = tone(10);
  const start = performance.now();
  stretch(input, sampleRate, 1.5);
  expect(performance.now() - start).toBeLessThan(60);
});
