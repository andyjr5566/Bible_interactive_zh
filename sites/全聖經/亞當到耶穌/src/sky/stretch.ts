export function stretch(samples: Float32Array, sampleRate: number, rate: number): Float32Array {
  if (rate === 1 || samples.length === 0) return samples;
  const length = Math.max(1, Math.round(samples.length / rate));
  const window = Math.max(32, Math.round(sampleRate * 0.03));
  const hop = Math.max(16, Math.floor(window / 2));
  const search = Math.round(sampleRate * 0.01);
  const output = new Float32Array(length);
  const weights = new Float32Array(length);
  const hann = Float32Array.from({ length: window }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (window - 1)));
  for (let outAt = 0; outAt < length; outAt += hop) {
    const expected = Math.round(outAt * rate);
    let best = Math.max(0, Math.min(samples.length - window, outAt === 0 ? 0 : expected));
    if (outAt) {
      let scoreBest = -Infinity;
      const lo = Math.max(0, expected - search), hi = Math.min(samples.length - window, expected + search);
      for (let candidate = lo; candidate <= hi; candidate += 4) {
        let score = 0;
        for (let i = 0; i < window - hop; i += 8) score += output[outAt + i] * samples[candidate + i];
        if (score > scoreBest) { scoreBest = score; best = candidate; }
      }
    }
    for (let i = 0; i < window && outAt + i < length && best + i < samples.length; i++) {
      const weight = hann[i];
      output[outAt + i] += samples[best + i] * weight;
      weights[outAt + i] += weight;
    }
  }
  for (let i = 0; i < length; i++) if (weights[i]) output[i] /= weights[i];
  let inputPeak = 0, outputPeak = 0;
  for (let i = 0; i < samples.length; i++) inputPeak = Math.max(inputPeak, Math.abs(samples[i]));
  for (let i = 0; i < length; i++) outputPeak = Math.max(outputPeak, Math.abs(output[i]));
  if (outputPeak > inputPeak * 1.05 && outputPeak) {
    const scale = inputPeak * 1.05 / outputPeak;
    for (let i = 0; i < length; i++) output[i] *= scale;
  }
  return output;
}
