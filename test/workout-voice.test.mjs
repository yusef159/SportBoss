import assert from 'node:assert/strict';
import test from 'node:test';
import { parseWorkoutCommand, resolveWorkoutCommand } from '../public/workout-voice.js';

test('voice commands log a set or update its weight, reps, or duration', () => {
  assert.deepEqual(parseWorkoutCommand('End the set.'), { complete: true });
  assert.deepEqual(parseWorkoutCommand('Weight twenty-two point five kilos'), { complete: false, kg: 22.5 });
  assert.deepEqual(parseWorkoutCommand('20 kilos.'), { complete: false, kg: 20 });
  assert.deepEqual(parseWorkoutCommand('Twenty kilos'), { complete: false, kg: 20 });
  assert.deepEqual(parseWorkoutCommand('20kg'), { complete: false, kg: 20 });
  assert.deepEqual(parseWorkoutCommand('Set the reps to 8'), { complete: false, reps: 8 });
  assert.deepEqual(parseWorkoutCommand('Complete set, eight reps at 22 point 5 kilos.'), { complete: true, reps: 8, kg: 22.5 });
  assert.deepEqual(parseWorkoutCommand('Complete the set with 30 seconds'), { complete: true, seconds: 30 });
  assert.deepEqual(parseWorkoutCommand('one hundred and five seconds'), { complete: false, seconds: 105 });
});

test('ambiguous or incomplete speech cannot log a set', () => {
  for (const speech of [
    'Do not complete the set', 'Complete set with', 'Complete set 8 reps or 9 reps',
    'Complete set 8 reps and 9 reps', 'Complete set 10 reps and 30 seconds',
    'Complete set at -5 kg', 'Complete set with 45 pounds', 'Complete set 8 reps and',
  ]) assert.equal(parseWorkoutCommand(speech), null, speech);
});

test('a standalone completion word logs the current set', () => {
  for (const speech of ['Complete', 'Completed.', '  COMPLETING  ']) {
    assert.deepEqual(resolveWorkoutCommand([speech], false), { complete: true }, speech);
    assert.deepEqual(resolveWorkoutCommand([speech], true), { complete: true }, speech);
  }
  assert.equal(parseWorkoutCommand('completed my workout'), null);
  assert.equal(parseWorkoutCommand('completing this later'), null);
});

test('natural completion and rep phrases preserve the difference between editing and saving', () => {
  for (const speech of ['Complete set', 'Completed set', 'Set complete', 'Finish the set', 'Log this set']) {
    assert.deepEqual(parseWorkoutCommand(speech), { complete: true }, speech);
  }
  for (const speech of ['Eight reps', 'Reps eight', 'Set reps to eight', 'Change reps to eight']) {
    assert.deepEqual(parseWorkoutCommand(speech), { complete: false, reps: 8 }, speech);
  }
  for (const speech of ['Complete set with eight reps', 'Log this set with eight reps']) {
    assert.deepEqual(parseWorkoutCommand(speech), { complete: true, reps: 8 }, speech);
  }
  assert.equal(parseWorkoutCommand('Set complete or eight reps'), null);
});

test('alternate transcriptions can only supply valid standalone rep edits', () => {
  assert.deepEqual(resolveWorkoutCommand(['eight wraps', 'eight reps'], false), { complete: false, reps: 8 });
  assert.deepEqual(resolveWorkoutCommand(['20 kilos', 'eight reps'], false), { complete: false, kg: 20 });
  assert.deepEqual(resolveWorkoutCommand(['completed set', 'eight reps'], false), { complete: true });
  assert.equal(resolveWorkoutCommand(['eight wraps', 'eight reps'], true), null);
  for (const alternative of ['completed set', 'complete set with eight reps', '20 kilos', 'eight reps at 20 kilos',
    '101 reps', 'zero reps', 'eight and a half reps']) {
    assert.equal(resolveWorkoutCommand(['unmatched speech', alternative], false), null, alternative);
  }
});

test('voice weight commands recognize decimal and spoken halves', () => {
  for (const speech of ['30.5 kilos', 'Thirty point five kilos', 'Thirty and a half kilos', 'Weight 30 and a half', '30 1/2 kg', '30½ kg']) {
    assert.deepEqual(parseWorkoutCommand(speech), { complete: false, kg: 30.5 }, speech);
  }
  assert.deepEqual(parseWorkoutCommand('Half a kilo'), { complete: false, kg: .5 });
  assert.deepEqual(parseWorkoutCommand('Complete set, eight reps at 30 and a half kilos'), { complete: true, reps: 8, kg: 30.5 });
});
