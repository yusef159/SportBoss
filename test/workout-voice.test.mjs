import assert from 'node:assert/strict';
import test from 'node:test';
import { parseWorkoutCommand } from '../public/workout-voice.js';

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

test('voice weight commands recognize decimal and spoken halves', () => {
  for (const speech of ['30.5 kilos', 'Thirty point five kilos', 'Thirty and a half kilos', 'Weight 30 and a half', '30 1/2 kg', '30½ kg']) {
    assert.deepEqual(parseWorkoutCommand(speech), { complete: false, kg: 30.5 }, speech);
  }
  assert.deepEqual(parseWorkoutCommand('Half a kilo'), { complete: false, kg: .5 });
  assert.deepEqual(parseWorkoutCommand('Complete set, eight reps at 30 and a half kilos'), { complete: true, reps: 8, kg: 30.5 });
});
