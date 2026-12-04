import assert from 'node:assert/strict';
import test from 'node:test';
import { createRestAlarm } from '../public/rest-alarm.js';

function setup(t, playResults = []) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1000 });
  const playedAt = [];
  const playbackChanges = [];
  let completed = 0;
  const media = new EventTarget();
  media.play = () => {
    playedAt.push(media.currentTime);
    return playResults.shift()?.() ?? Promise.resolve();
  };
  media.pause = t.mock.fn();
  const alarm = createRestAlarm(() => completed++, playing => playbackChanges.push(playing), () => media);
  return { alarm, media, playedAt, playbackChanges, get completed() { return completed; } };
}

test('rest chime uses the element unlocked on a workout tap and plays once at expiry', async t => {
  const state = setup(t);
  const { alarm, media, playedAt, playbackChanges } = state;
  await alarm.unlock();
  assert.ok(playedAt[0] > 0);
  assert.equal(media.pause.mock.callCount(), 1);
  alarm.schedule(3000);
  t.mock.timers.tick(1999);
  assert.equal(playedAt.length, 1);
  t.mock.timers.tick(1);
  await Promise.resolve();
  media.dispatchEvent(new Event('ended'));
  alarm.recover();
  assert.equal(playedAt.length, 2);
  assert.equal(playedAt[1], 0);
  assert.equal(state.completed, 1);
  assert.deepEqual(playbackChanges, [true, false]);
});

test('returning to the tab retries a stalled playback without repeating the notification', async t => {
  let resolveStalled;
  const state = setup(t, [() => new Promise(resolve => { resolveStalled = resolve; })]);
  const { alarm, media, playedAt } = state;
  alarm.schedule(2000);
  t.mock.timers.tick(1000);
  assert.equal(alarm.playing, true);
  alarm.recover();
  await Promise.resolve();
  resolveStalled();
  await Promise.resolve();
  media.dispatchEvent(new Event('ended'));
  alarm.recover();
  assert.deepEqual(playedAt, [0, 0]);
  assert.equal(state.completed, 1);
});

test('a workout tap retries blocked audio and skipping cancels the next chime', async t => {
  const state = setup(t, [() => Promise.reject(new Error('Playback blocked'))]);
  const { alarm, media, playedAt } = state;
  alarm.schedule(2000);
  t.mock.timers.tick(1000);
  await Promise.resolve();
  assert.equal(alarm.playing, false);
  await alarm.unlock();
  media.dispatchEvent(new Event('ended'));
  assert.deepEqual(playedAt, [0, 0]);
  alarm.schedule(3000);
  alarm.schedule(null);
  t.mock.timers.tick(1000);
  assert.equal(playedAt.length, 2);
  assert.equal(state.completed, 1);
});
