import { describe, expect, it } from 'vitest';
import { createPlayer } from '../src/player.js';

function film(still = false) {
  const events = [];
  const acts = ['a', 'b'].map(id => ({
    id, T: { end: 2, wait: id === 'a' ? 1 : undefined },
    ask: id === 'a' ? '呼喊' : null,
    says: [[0.5, id], [1.5, id + '2']],
    sounds(cue) { cue(0, () => events.push(id + '0')); },
  }));
  const player = createPlayer(acts, {
    still, sound: { say: id => events.push(id) },
    enter: act => events.push(act.id),
  });
  player.playing = true;
  return { player, events };
}

describe('播放器', () => {
  it('等待、回答與暫停', () => {
    const { player, events } = film();
    player.advance(1.8);
    expect(player.t).toBe(1);
    expect(player.waiting).toBe(true);
    player.advance(1);
    expect(events).toEqual(['a', 'a0', 'a']);
    player.answer();
    player.advance(0.5);
    expect(player.t).toBe(1.5);
    expect(player.answered).toBe(true);
    player.playing = false;
    player.advance(1);
    expect(player.t).toBe(1.5);
  });

  it('淡入、換段、淡出時凍結故事時間', () => {
    const { player, events } = film();
    player.advance(1);
    player.answer();
    player.advance(1);
    player.advance(0.225);
    expect(player.opacity).toBe(0.5);
    expect(player.t).toBe(2);
    player.playing = false;
    player.advance(1);
    expect(player.opacity).toBe(0.5);
    player.playing = true;
    player.advance(0.225);
    expect(player.act.id).toBe('b');
    expect(player.t).toBe(0);
    expect(player.opacity).toBe(1);
    expect(player.answered).toBe(false);
    expect(events.slice(-2)).toEqual(['b', 'b0']);
    player.advance(0.6);
    expect(player.opacity).toBe(0);
    expect(player.t).toBe(0);
    player.advance(0.5);
    expect(events.at(-1)).toBe('b');
  });

  it('拍照直接換段，從頭看依結束狀態決定段落', () => {
    const { player } = film(true);
    player.advance(1);
    player.answer();
    player.advance(1);
    expect(player.index).toBe(1);
    expect(player.t).toBe(0);
    player.advance(1);
    player.again();
    expect(player.index).toBe(1);
    expect(player.t).toBe(0);
    player.advance(2);
    expect(player.ended).toBe(true);
    player.again();
    expect(player.index).toBe(0);
    expect(player.ended).toBe(false);
    expect(player.t).toBe(0);
  });

  it('跳段清掉等待和舊旁白，定位跳過先前的時刻', () => {
    const { player, events } = film();
    player.advance(1);
    player.jump(1);
    expect(player.t).toBe(0);
    expect(player.waiting).toBe(false);
    player.advance(0.1);
    expect(events.slice(-2)).toEqual(['b', 'b0']);
    player.seek(1.4);
    player.advance(0.2);
    expect(events.slice(-3)).toEqual(['b', 'b0', 'b2']);
  });

  it('兩倍速度走半秒，正好停在等待點', () => {
    const { player } = film();
    player.rate = 2;
    player.advance(0.5);
    expect(player.t).toBe(1);
    expect(player.waiting).toBe(true);
    player.advance(1);
    expect(player.t).toBe(1);
  });

  it('兩倍速度跨過等待點仍停準，換段照原時間淡入淡出', () => {
    const { player } = film();
    player.rate = 2;
    player.advance(0.7);
    expect(player.t).toBe(1);
    player.answer();
    player.advance(0.5);
    player.advance(0.225);
    expect(player.opacity).toBe(0.5);
    player.advance(0.225);
    expect(player.index).toBe(1);
    player.advance(0.3);
    expect(player.opacity).toBe(0.5);
    player.advance(0.3);
    expect(player.opacity).toBe(0);
    expect(player.t).toBe(0);
    expect(player.rate).toBe(2);
  });

  it('中途和暫停時改速度，時間接著走', () => {
    const { player } = film();
    player.advance(0.25);
    player.rate = 1.5;
    expect(player.t).toBe(0.25);
    player.advance(0.25);
    expect(player.t).toBe(0.625);
    player.playing = false;
    player.rate = 0.75;
    player.advance(1);
    expect(player.t).toBe(0.625);
    player.playing = true;
    player.advance(0.25);
    expect(player.t).toBe(0.8125);
  });
});
