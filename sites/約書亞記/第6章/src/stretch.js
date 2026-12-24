// 先隔幾個取樣找相似的波形，再逐格找最合的接點
function match(mono, previous, center, hop, radius, step) {
  let best = center, score = -Infinity;
  for (let pos = center - radius; pos <= center + radius; pos += step) {
    if (pos < 0 || pos + 2 * hop > mono.length) continue;
    let dot = 0, energy = 0;
    for (let i = 0; i < hop; i += step * 2 + 4) {
      const x = mono[pos + i];
      dot += x * mono[previous + i];
      energy += x * x;
    }
    const value = dot / Math.sqrt(energy + 1e-12) - Math.abs(pos - center) * 1e-8;
    if (value > score) { score = value; best = pos; }
  }
  return best;
}

export function stretch(channels, sampleRate, speed) {
  if (speed === 1) return channels;
  const length = channels[0]?.length || 0, size = Math.round(length / speed);
  const output = channels.map(() => new Float32Array(size));
  if (!size) return output;
  const hop = Math.max(1, Math.min(Math.round(sampleRate * 0.02), Math.floor(length / 2)));
  let mono = channels[0];
  if (channels.length > 1) {
    mono = new Float32Array(length);
    for (const channel of channels) {
      for (let i = 0; i < length; i++) mono[i] += channel[i];
    }
  }
  const window = Float32Array.from({ length: hop }, (_, i) => (1 - Math.cos(Math.PI * i / hop)) / 2);
  const step = Math.max(1, Math.round(sampleRate / 8000));
  const radius = Math.round(sampleRate * 0.012 / step) * step;
  for (let c = 0; c < channels.length; c++) output[c].set(channels[c].subarray(0, Math.min(size, 2 * hop)));
  let previous = 0;
  for (let at = hop; at < size && length >= 2 * hop; at += hop) {
    const center = Math.min(length - 2 * hop, Math.round(at * speed));
    const coarse = match(mono, previous + hop, center, hop, radius, step);
    const pos = match(mono, previous + hop, coarse, hop, step, 1);
    for (let c = 0; c < channels.length; c++) {
      const src = channels[c], dst = output[c];
      for (let i = 0; i < hop && at + i < size; i++) {
        const a = dst[at + i];
        dst[at + i] = a + (src[pos + i] - a) * window[i];
      }
      if (at + hop < size) dst.set(src.subarray(pos + hop, pos + Math.min(2 * hop, size - at)), at + hop);
    }
    previous = pos;
  }
  const edge = Math.min(Math.round(sampleRate * 0.005), Math.ceil(size / 2));
  for (const dst of output) {
    for (let i = 0; i < edge; i++) {
      dst[i] *= i / edge;
      dst[size - i - 1] *= i / edge;
    }
  }
  return output;
}
