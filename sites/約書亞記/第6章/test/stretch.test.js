import { describe, expect, it } from 'vitest';
import { stretch } from '../src/stretch.js';

const rate = 48000;
const tone = length => Float32Array.from({ length }, (_, i) => Math.sin(2 * Math.PI * 220 * i / rate));
const speeds = [0.75, 1, 1.5, 2];

describe('聲音變速', () => {
  it('長度、音高、峰值與頭尾', () => {
    const input = [tone(rate * 2)];
    input[0][input[0].length - 1] = 0;
    for (const speed of speeds) {
      const result = stretch(input, rate, speed);
      if (speed === 1) expect(result).toBe(input);
      const [samples] = result;
      expect(Math.abs(samples.length - input[0].length / speed) <= 1).toBeTruthy();
      let crossings = 0, peak = 0;
      for (let i = 1; i < samples.length; i++) {
        if (samples[i - 1] <= 0 && samples[i] > 0) crossings++;
        peak = Math.max(peak, Math.abs(samples[i]));
      }
      const hz = crossings * rate / samples.length;
      expect(Math.abs(hz - 220) <= 2.2, String(hz)).toBeTruthy();
      expect(peak <= 1.05).toBeTruthy();
      expect(Math.abs(samples[0]) < 0.01 && Math.abs(samples.at(-1)) < 0.01).toBeTruthy();
    }
  });

  it('雙聲道同時移動', () => {
    const left = tone(rate + 1), right = left.map(x => x * -0.5);
    for (const speed of speeds) {
      const [a, b] = stretch([left, right], rate, speed);
      expect(a.every((x, i) => b[i] === -0.5 * x)).toBeTruthy();
    }
  });

  it('空白和短聲音', () => {
    for (const length of [0, 1, 3, 480, 1921]) {
      for (const speed of speeds) {
        const [samples] = stretch([tone(length)], rate, speed);
        expect(samples.length).toBe(Math.round(length / speed));
        expect(samples.every(Number.isFinite)).toBeTruthy();
      }
    }
  });

  it('八秒單聲道耗時', () => {
    const input = [tone(rate * 8)];
    for (const speed of speeds) {
      const start = performance.now();
      stretch(input, rate, speed);
      console.log(`48 kHz 8 s × ${speed}: ${(performance.now() - start).toFixed(2)} ms`);
    }
  });
});
