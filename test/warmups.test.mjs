import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { builtInLibrary, eligible } from '../lib/catalog.mjs';
import { candidates, defaults, selectPlan } from '../lib/planner.mjs';
import { chooseWarmup, warmupExercises, warmupMinutesOptions, warmupOptions } from '../lib/warmups.mjs';

test('all supplied warm-up movements are available without entering the working exercise pool', () => {
  assert.equal(warmupExercises.length, 167);
  assert.equal(new Set(warmupExercises.map(item => item.id)).size, 167);
  assert.equal(warmupExercises.filter(item => item.region === 'upper').length, 64);
  assert.equal(warmupExercises.filter(item => item.region === 'lower').length, 85);
  assert.equal(warmupExercises.filter(item => item.region === 'full').length, 18);
  assert.ok(warmupExercises.every(item => item.instruction && item.prescription));
  assert.ok(eligible(defaults.gear, [], builtInLibrary.items).every(item => !item.warmup));
});

test('each warm-up has a movement illustration that is shared only by the same exercise', () => {
  const illustratedExercises = new Map();
  for (const { name, image, referenceImage } of warmupExercises) {
    assert.match(image, /^\/exercises\/(?:warmups\/)?[a-z0-9_-]+\.jpg$/, name);
    assert.equal(referenceImage, undefined, name);
    const bytes = readFileSync(new URL('../public' + image, import.meta.url));
    const hash = createHash('sha256').update(bytes).digest('hex');
    assert.equal(illustratedExercises.get(hash) ?? name, name, image);
    illustratedExercises.set(hash, name);
  }
});

test('warm-up options respect duration, repetitions per side, session region, and exclusions', () => {
  for (const kind of ['upper', 'lower', 'full']) {
    const [plan] = candidates(kind, defaults.gear, [], [], defaults);
    const excluded = ['full_body_marching_in_place', 'upper_body_wall_push_ups'];
    assert.deepEqual(warmupOptions(kind, plan, 0, builtInLibrary, excluded), []);
    for (const minutes of warmupMinutesOptions.slice(1)) {
      const options = warmupOptions(kind, plan, minutes, builtInLibrary, excluded);
      assert.ok(options.length);
      for (const { seconds, exercises } of options) {
        const items = exercises.map(({ id }) => builtInLibrary.byId.get(id));
        assert.ok(items[0].pulseRaiser);
        assert.ok(exercises[0].seconds >= 30);
        assert.ok(items.every(item => item.warmup && !item.demanding && !excluded.includes(item.id)));
        assert.ok(kind === 'full' || items.every(item => [kind, 'full'].includes(item.region)));
        if (kind === 'full') {
          assert.ok(items.some(item => item.region === 'upper'));
          assert.ok(items.some(item => item.region === 'lower'));
        }
        assert.equal(seconds, exercises.reduce((sum, exercise) => sum + exercise.seconds, 0) + (exercises.length - 1) * 8);
        assert.ok(seconds <= minutes * 60);
        for (const [index, exercise] of exercises.entries()) {
          const item = items[index];
          const range = item.timed ? item.durationSeconds : item.reps;
          assert.ok(exercise.amount >= range.min && exercise.amount <= range.max);
          assert.ok(exercise.seconds >= exercise.amount * (item.perUnit ? 2 : 1));
        }
      }
    }
  }
});

test('a remaining cardio opener starts the warm-up and no warm-up is suggested if every opener is excluded', () => {
  const pulseRaisers = warmupExercises.filter(item => item.pulseRaiser).map(item => item.id);
  const [plan] = candidates('full', defaults.gear, [], [], defaults);
  const options = warmupOptions('full', plan, 3, builtInLibrary, pulseRaisers.slice(0, -1));
  assert.ok(options.length);
  assert.ok(options.every(option => option.exercises[0].id === pulseRaisers.at(-1)));
  assert.deepEqual(warmupOptions('full', plan, 3, builtInLibrary, pulseRaisers), []);
});

test('warm-up suggestions distinguish squats from hinges within the same body region', () => {
  const squatPlan = [{ id: 'bulgarian-split-squat' }];
  const hinge = builtInLibrary.items.find(item => !item.warmup && item.pattern === 'Hip hinge');
  const hingePlan = [{ id: hinge.id }];
  const names = plan => warmupOptions('lower', plan, 3, builtInLibrary)[0].exercises.map(({ id }) => builtInLibrary.byId.get(id).name);
  assert.equal(names(squatPlan)[1], 'Bodyweight Squats');
  assert.equal(names(hingePlan)[1], 'Bodyweight Hip Hinges');
});

test('Jev can choose an eligible warm-up in the existing request, with an invalid choice falling back', async () => {
  const plans = candidates('upper', defaults.gear, [], [], defaults);
  const settings = { ...defaults, warmupMinutes: 3 };
  const results = [];
  for (const choice of ['option_2', 'out_of_range']) {
    let calls = 0;
    const selected = await selectPlan('upper', defaults.gear, plans, 'test-key', async (_, request) => {
      calls++;
      const { questions } = JSON.parse(request.body);
      const answers = Object.fromEntries(Object.entries(questions).map(([key, value]) => [key,
        value.type === 'noul' ? { type: 'noul', noul: .9 } : { type: 'choice', choice: key.startsWith('warmup') ? choice : 'main_first' }]));
      assert.ok(questions.warmup0_main_first);
      return { ok: true, json: async () => ({ answers, model: 'jev-test' }) };
    }, builtInLibrary, settings);
    assert.equal(calls, 1);
    results.push(selected.review.warmup);
  }
  const fallback = chooseWarmup(warmupOptions('upper', plans[0], 3, builtInLibrary));
  assert.equal(results[0].source, 'jev');
  assert.notDeepEqual(results[0].exercises, fallback.exercises);
  assert.deepEqual(results[1], fallback);
});
