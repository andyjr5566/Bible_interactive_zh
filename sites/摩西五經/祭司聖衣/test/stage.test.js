import test from 'node:test';
import assert from 'node:assert/strict';
import { shotPose, mixPose, darkJoin, joinFrame } from '../src/story/camera.js';
import { dressParts, donPart } from '../src/story/cast.js';
import { clipTime } from '../src/story/video.js';

const pose = (x, distance = 1, yaw = 0) => ({ x, y: 1, z: 0, distance, yaw, pitch: 4 });
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8);

test('鏡頭平滑插值，距離用對數、角度取短路', () => {
  const middle = mixPose(pose(0, 1, 170), pose(4, 9, -170), .5);
  near(middle.x, 2);
  near(middle.distance, 3);
  near(middle.yaw, 180);
  const a = { x: 0, y: 1, h: 1, w: 1, yaw: 0, pitch: 0 }, b = { ...a, x: 8, h: 4, w: 4 };
  const shot = [[0, a], [4, b]];
  const start = shotPose(shot, 0, 4, 0, 800, 800, {});
  const mid = shotPose(shot, 2, 4, 0, 800, 800, {});
  near(mid.x, 4);
  near(mid.distance, start.distance * 2);
  near(shotPose(shot, 1, 4, 0, 800, 800, {}).x, 8 * .15625);
  assert.ok(shotPose(shot, 0, 4, 0, 800, 800, { left: 400 }).distance > start.distance);
});

test('同秒切鏡頭，回捲仍得到相同取景', () => {
  const a = { x: 0, y: 1, h: 1, w: 1, yaw: 0, pitch: 0 }, b = { ...a, x: 2 }, c = { ...a, x: 10 };
  const shot = [[0, a], [2, b], [2, c, 'cut']];
  const at = t => shotPose(shot, t, 4, 0, 800, 800, {});
  assert.equal(at(1).x, 1);
  assert.equal(at(2).x, 10);
  assert.equal(at(1).x, 1);
  assert.equal(shotPose((t,D,h) => ({ ...a, x: t + D + h }), 2, 4, 3, 800, 800, {}).x, 9);
});

test('轉場在兩側各暗 .45 秒，相近取景平滑連接 .8 秒', () => {
  const court = { set: 'court' }, shop = { set: 'shop' };
  assert.equal(darkJoin(court, court, pose(0), pose(2)), false);
  assert.equal(darkJoin(court, court, pose(0), pose(2.01)), true);
  assert.equal(darkJoin(court, shop, pose(0), pose(0)), true);
  const at = t => joinFrame({ t, D: 8, pose: pose(1), before: pose(0), darkBefore: true, darkAfter: true });
  near(at(0).dim, 1);
  near(at(.225).dim, .5);
  near(at(.45).dim, 0);
  near(at(7.775).dim, .5);
  near(at(8).dim, 1);
  const close = t => joinFrame({ t, D: 8, pose: pose(1), before: pose(0), darkBefore: false, darkAfter: false });
  near(close(0).pose.x, 0);
  near(close(.4).pose.x, .5);
  near(close(.8).pose.x, 1);
  near(close(.4).dim, 0);
});

test('外衣完成前，底衣按外衣穿上的進度遮蔽', () => {
  const wear = ['trousers', 'check', 'sash', 'robe', 'bells'];
  assert.deepEqual(dressParts({ wear }).covered, { sash: { outer: 'robe', p: 1 }, trousers: { outer: 'check', p: 1 } });
  const partial = dressParts({ wear, don: { check: .25, robe: .3 } }).covered;
  near(partial.trousers.p, .25);
  near(partial.sash.p, .3 * 3.1 / 2.2);
  near(dressParts({ wear, don: { robe: .8 } }).covered.sash.p, 1);
  assert.deepEqual(dressParts({ wear: ['trousers', 'sash'] }).covered, {});
  assert.equal(dressParts({ wear, parts: { 'robe.robe': 0 } }).covered.sash.p, 0);
  assert.equal(dressParts({ wear: ['trousers', 'tunic'] }).covered.trousers.outer, 'tunic');
  assert.equal(dressParts({ wear: ['sash'], parts: { 'body.body': 0 } }).models.includes('body'), false);
});

test('依 don 順序顯示零件，零件另有指定時優先', () => {
  const opts = { don: { sash: .85, robe: .5, ephod: .25 }, ephod: 'vest' };
  near(donPart(opts, 'sash', 'sash').p, 1);
  near(donPart(opts, 'sash', 'sashknot').p, 0);
  near(donPart(opts, 'robe', 'robe').p, 1.55 / 2.2);
  near(donPart(opts, 'bells', 'bells').p, 0);
  near(donPart(opts, 'ephod', 'apron').p, 0);
  near(donPart(opts, 'vest', 'vest').p, .25 * 2.3 / 1.6);
  assert.deepEqual(donPart({ parts: { 'breast.stone3': ['set', .4] } }, 'breast', 'stone3'), { mode: 'set', p: .4 });
  assert.equal(donPart({ parts: { 'body.body': 0 } }, 'body', 'body').p, 0);
  near(donPart({ don: { bells: .5 } }, 'bells', 'bells').p, .5);
});

test('兩段影片連播、來回定位與停在最後', () => {
  const clips = ['36c', '36'], lengths = [3.667, 6];
  assert.deepEqual(clipTime(clips, lengths, 2), { clip: '36c', time: 2, ended: false });
  assert.deepEqual(clipTime(clips, lengths, 3.667), { clip: '36', time: 0, ended: false });
  assert.deepEqual(clipTime(clips, lengths, 12), { clip: '36', time: 6, ended: true });
  assert.deepEqual(clipTime(clips, lengths, 0), { clip: '36c', time: 0, ended: false });
});
