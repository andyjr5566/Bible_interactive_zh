import { lamps } from '../content/pictures.js';

/** 抓畫、放進顯示卡；只留最近用的十四張 */
export function createPictures(stage) {
  const list = new Map();
  let clock = 0;
  const grab = async url => { const reply = await fetch(url); if (!reply.ok) throw new Error(url); return reply.blob(); };

  function load(name) {
    let entry = list.get(name);
    if (!entry) {
      entry = { name, lamps: lamps[name], aspect: 1672 / 941, ready: false };
      list.set(name, entry);
      entry.done = Promise.all([grab(`./pictures/${name}.webp`), grab(`./pictures/${name}.far.webp`)])
        .then(blobs => stage.add(name, blobs))
        .then(aspect => { entry.aspect = aspect; entry.ready = true; trim(); })
        .catch(() => { list.delete(name); }); // 斷線時下一次再抓
    }
    entry.used = ++clock;
    return entry;
  }
  function trim() {
    const ready = [...list.values()].filter(entry => entry.ready).sort((a, b) => a.used - b.used);
    for (const { name } of ready.slice(0, Math.max(0, ready.length - 14))) { stage.drop(name); list.delete(name); }
  }
  return { load, clear() { list.clear(); } };
}
