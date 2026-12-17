import { builtInLibrary, eligible, inScope, prescribe } from './catalog.mjs';
import { chooseWarmup, warmupOptions } from './warmups.mjs';

export const durationOptions = [0, 30, 40, 50, 60, 75];
export const defaults = { split: 'alternate', gear: ['Bodyweight', 'Dumbbells', 'Bench'], goal: 3, rest: 60, duration: 0, warmupMinutes: 5, excluded: [] };
const requiredMuscles = {
  upper: ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Abs'],
  lower: ['Quads', 'Hamstrings', 'Glutes', 'Calves', 'Abs'],
};
const legacySlots = {
  upper: [
    ['upper','push'], ['upper','pull'], ['upper','shoulder','arm','grip'],
    ['upper','shoulder','arm','grip'], ['upper','core'],
    ['upper','push','pull'], ['upper','shoulder','arm','grip','core'],
    ['upper','push','pull'], ['upper','shoulder','arm','grip','core'],
  ],
  lower: [
    ['lower','knee'], ['lower','hip'], ['lower','leg','knee','hip'],
    ['lower','leg','knee','hip'], ['lower','core'],
    ['lower','knee','hip','leg'], ['lower','hip','leg','core'],
    ['lower','knee','hip','leg'], ['lower','hip','leg','core'],
  ],
};
const templates = {
  upper: requiredMuscles.upper.map(muscle => ['upper', muscle]),
  lower: requiredMuscles.lower.map(muscle => ['lower', muscle]),
  full: [
    ['upper','push'], ['lower','knee'], ['upper','pull'], ['lower','hip'],
    ['upper','shoulder','arm','grip'], ['lower','core','leg'],
  ],
};
const extraSlots = {
  upper: [
    ['upper','push','pull','shoulder','arm','grip','core'],
    ['upper','push','pull'], ['upper','shoulder','arm','grip','core'],
  ],
  lower: [
    ['lower','knee','hip','leg','core'], ['lower','hip','leg','core'],
    ['lower','knee','hip','leg'], ['lower','hip','leg','core'],
  ],
  full: [
    ['upper','push','pull','shoulder','arm','grip'], ['lower','knee','hip','leg'],
    ['upper','push','pull','shoulder','arm','grip'], ['lower','knee','hip','leg'],
  ],
};

function estimatedSeconds(exercises, sets, rest, work = sets * 45) {
  // Allow five minutes to warm up and 90 seconds per exercise to set up.
  return 300 + exercises * 90 + work + Math.max(0, sets - 1) * rest;
}
export function estimatedMinutes(exercises, sets, rest) {
  return Math.round(estimatedSeconds(exercises, sets, rest) / 60);
}

function secondsPerSet(exercise, reps) {
  // A standard set takes about 45 seconds including brief transitions.
  return 45 + (reps - prescribe(exercise).reps) * (exercise.timed ? 1 : 3);
}

function estimatedWorkoutSeconds(plan, rest, byId) {
  const sets = plan.reduce((total, item) => total + item.sets, 0);
  const work = plan.reduce((total, item) => total + item.sets * secondsPerSet(byId.get(item.id), item.reps), 0);
  return estimatedSeconds(plan.length, sets, rest, work);
}

export function estimatedWorkoutMinutes(plan, rest, { byId } = builtInLibrary, warmupSeconds = 0) {
  return Math.round((estimatedWorkoutSeconds(plan, rest, byId) + warmupSeconds) / 60);
}
export function standardWorkoutCounts(gear, completed, excluded = [], library = builtInLibrary) {
  const coverage = rotation(gear, completed, excluded, library);
  return Object.fromEntries(Object.entries(templates).map(([kind, template]) => [
    kind, template.length + Number(rotationSlotChoices(kind, gear, excluded, coverage, library).length > 0),
  ]));
}
export function standardEstimates(rest, counts = standardWorkoutCounts(defaults.gear, [])) {
  return Object.fromEntries(Object.entries(counts).map(([kind, count]) =>
    [kind, estimatedMinutes(count, count * 3, rest)]));
}
function setsForExercise(sets, exercises, index) {
  return Math.floor(sets / exercises) + Number(index < sets % exercises);
}

const maxSets = 4;
const adjustments = [0, -1, 1, -2, 2, -3, 3];
const compoundPatterns = new Set(['Horizontal push', 'Vertical push', 'Horizontal pull', 'Vertical pull',
  'Knee-dominant', 'Hip hinge', 'Hip extension']);
const accessoryExceptions = new Set(['dumbbell-pullover', 'straight-arm-cable-pulldown', 'seated-leg-extension',
  'wall-sit', 'cable-glute-kickback']);
const relatedMuscles = new Map([
  ['Chest', 'push'], ['Shoulders', 'push'], ['Triceps', 'push'],
  ['Back', 'pull'], ['Biceps', 'pull'], ['Forearms', 'pull'],
  ['Glutes & Hamstrings', 'posterior'], ['Hamstrings', 'posterior'], ['Glutes', 'posterior'],
]);

function sequenceStage(exercise) {
  if (exercise.pattern === 'Explosive hip extension') return 0;
  if (exercise.region === 'core') return 3;
  if (exercise.id === 'close-grip-dumbbell-press' ||
      (compoundPatterns.has(exercise.pattern) && !accessoryExceptions.has(exercise.id))) return 1;
  return 2;
}

function sequenceOptions(kind, plan, byId) {
  const entries = plan.map(({ id }, slot) => {
    const exercise = byId.get(id);
    const group = kind === 'full' ? exercise.region : (relatedMuscles.get(exercise.muscle) ?? exercise.muscle);
    return { slot, group, gear: exercise.gear.join('+'), stage: sequenceStage(exercise) };
  });
  const mainFirst = entries.sort((a, b) => a.stage - b.stage);
  const equipmentFlow = [...mainFirst].sort((a, b) => a.stage - b.stage || a.gear.localeCompare(b.gear));
  const remaining = [...mainFirst];
  const spreadEffort = [];
  const lastUsed = new Map();
  while (remaining.length) {
    remaining.sort((a, b) => a.stage - b.stage || (lastUsed.get(a.group) ?? -1) - (lastUsed.get(b.group) ?? -1));
    const entry = remaining.shift();
    lastUsed.set(entry.group, spreadEffort.length);
    spreadEffort.push(entry);
  }
  const options = new Map();
  const seen = new Set();
  for (const [name, order] of [['main_first', mainFirst], ['spread_effort', spreadEffort], ['equipment_flow', equipmentFlow]]) {
    const slots = order.map(({ slot }) => slot);
    const signature = slots.join(',');
    if (!seen.has(signature)) options.set(name, slots);
    seen.add(signature);
  }
  return options;
}

function volumeFor(plan, targetMinutes, rest, adjustReps, byId) {
  const count = plan.length;
  if (!targetMinutes) return { sets: count * 3, adjustment: 0, cost: 0 };
  const exercises = plan.map(({ id }) => byId.get(id));
  let best = { cost: Infinity };
  for (const adjustment of adjustReps ? adjustments : [0]) {
    const setTimes = exercises.map(exercise => secondsPerSet(exercise, prescribe(exercise, adjustment).reps));
    for (let sets = count * 2; sets <= count * maxSets; sets++) {
      const work = setTimes.reduce((total, seconds, index) => total + seconds * setsForExercise(sets, count, index), 0);
      const timeError = Math.abs(estimatedSeconds(count, sets, rest, work) - targetMinutes * 60);
      const cost = timeError + Math.abs(sets / count - 3) * 120 + Math.abs(adjustment) * 12;
      if (cost < best.cost) best = { sets, adjustment, cost };
    }
  }
  return best;
}

export function recommendation(settings, completed) {
  if (settings.split === 'full') return 'full';
  const lastSplit = completed.find(workout => workout.kind !== 'full');
  return lastSplit?.kind === 'upper' ? 'lower' : 'upper';
}

export function rotation(gear, completed, excluded = [], library = builtInLibrary) {
  const pool = eligible(gear, excluded, library.items);
  return Object.fromEntries(['upper','lower'].map(scope => {
    const ids = new Set(pool.filter(exercise => inScope(scope, exercise)).map(exercise => exercise.id));
    const used = new Set();
    const last = new Map();
    let cycles = 0;
    for (const [index, workout] of [...completed].reverse().entries()) {
      if (workout.kind !== scope && workout.kind !== 'full') continue;
      for (const { id } of workout.plan) {
        if (!ids.has(id)) continue;
        used.add(id);
        last.set(id, index);
      }
      if (ids.size && used.size === ids.size) {
        cycles++;
        used.clear();
      }
    }
    return [scope, { total: ids.size, used, last, cycles }];
  }));
}
function matchesTarget(exercise, target) {
  return exercise.bucket === target || exercise.muscle === target ||
    (target === 'Hamstrings' && exercise.pattern === 'Hip hinge');
}

function slots(kind, gear, excluded, library, legacy = false) {
  const pool = eligible(gear, excluded, library.items);
  const template = legacy ? legacySlots[kind] : [...templates[kind], ...extraSlots[kind]];
  return template.map(([scope, ...targets]) => ({
    scope,
    choices: pool.filter(exercise => inScope(scope, exercise) &&
      targets.some(target => matchesTarget(exercise, target))),
  }));
}

function rotationSlotChoices(kind, gear, excluded, coverage, library) {
  const muscles = requiredMuscles[kind];
  if (!muscles) return [];
  const remaining = eligible(gear, excluded, library.items).filter(exercise =>
    inScope(kind, exercise) && !coverage[kind].used.has(exercise.id));
  // Give accessory exercises a slot when they are all that remains in the rotation.
  return remaining.some(exercise => muscles.some(muscle => matchesTarget(exercise, muscle))) ? [] : remaining;
}

function novelty(exercise, scope, coverage, kind) {
  const primary = Number(!coverage[scope].used.has(exercise.id));
  if (kind !== 'full' || exercise.region !== 'core') return primary;
  const other = scope === 'upper' ? 'lower' : 'upper';
  return primary + Number(!coverage[other].used.has(exercise.id));
}
function ranked(slot, coverage, kind, used = new Set()) {
  const { scope, choices } = slot;
  const progress = coverage[scope];
  return choices.filter(exercise => !used.has(exercise.id)).sort((a, b) =>
    novelty(b, scope, coverage, kind) - novelty(a, scope, coverage, kind) ||
    (progress.last.get(a.id) ?? -1) - (progress.last.get(b.id) ?? -1) ||
    a.name.localeCompare(b.name));
}

export function candidates(kind, gear, completed, excluded = [], { duration = 0, rest = defaults.rest } = {}, library = builtInLibrary) {
  const { byId } = library;
  const coverage = rotation(gear, completed, excluded, library);
  const baseCount = templates[kind].length;
  const available = slots(kind, gear, excluded, library);
  const missing = available.slice(0, baseCount).flatMap((slot, index) => slot.choices.length ? [] : [index]);
  if (missing.length) {
    if (requiredMuscles[kind]) {
      const muscles = missing.map(index => requiredMuscles[kind][index]).join(', ');
      throw new Error('No eligible exercises for ' + muscles + '. Restore exercises in the library or update your equipment in Settings.');
    }
    throw new Error('This workout is missing a movement pattern. Restore exercises in the library or update your equipment in Settings.');
  }
  const rotationChoices = duration ? [] : rotationSlotChoices(kind, gear, excluded, coverage, library);
  const minimumCount = baseCount + Number(rotationChoices.length > 0);
  const adjustReps = Boolean(requiredMuscles[kind]);
  const spec = duration ? available : available.slice(0, minimumCount);
  if (rotationChoices.length) spec[baseCount] = { scope: kind, choices: rotationChoices };
  let beam = [{ plan: [], score: 0, unseen: 0, used: new Set() }];
  let selected;
  for (const [index, slot] of spec.entries()) {
    const next = [];
    for (const candidate of beam) {
      const ordered = ranked(slot, coverage, kind, candidate.used);
      const bestByBucket = new Map();
      for (const exercise of ordered) {
        if (!bestByBucket.has(exercise.bucket)) bestByBucket.set(exercise.bucket, exercise);
      }
      const options = new Set([...bestByBucket.values(), ...ordered.slice(0, 8)]);
      for (const exercise of options) {
        const overlaps = candidate.plan.filter(item => byId.get(item.id).bucket === exercise.bucket).length;
        const repeatMuscle = candidate.plan.filter(item => byId.get(item.id).muscle === exercise.muscle).length;
        const orderPenalty = Math.min(ordered.indexOf(exercise), 8) * 2;
        const repeats = overlaps * 22 + repeatMuscle * 12;
        const unseen = candidate.unseen + novelty(exercise, slot.scope, coverage, kind);
        const plan = [...candidate.plan, prescribe(exercise)];
        next.push({ plan, score: candidate.score - repeats - orderPenalty, unseen, used: new Set([...candidate.used, exercise.id]) });
      }
    }
    beam = next.sort((a, b) => (b.score + 34*b.unseen) - (a.score + 34*a.unseen)).slice(0, 48);
    if (!beam.length) break;
    const exerciseCount = index + 1;
    if (exerciseCount >= minimumCount) {
      const volume = volumeFor(beam[0].plan, duration, rest, adjustReps, byId);
      if (!selected || volume.cost < selected.volume.cost) selected = { beam, volume };
      if (duration && adjustReps && exerciseCount === baseCount) {
        // Add exercises only when the required ones cannot fill the target with sets and reps alone.
        const longestBase = beam[0].plan.map(({ id }) => ({
          ...prescribe(byId.get(id), adjustments.at(-1)), sets: maxSets,
        }));
        if (estimatedWorkoutSeconds(longestBase, rest, byId) >= duration * 60) break;
      }
    }
  }
  if (!selected) throw new Error('Too few distinct exercises are available. Restore exercises in the library or update your equipment in Settings.');
  beam = selected.beam;
  const best = beam[0];
  const alternatives = [best];
  const signatures = new Set([[...best.used].sort().join('|')]);
  for (const item of beam) {
    if (item.unseen !== best.unseen || item.score < best.score - 8) continue;
    const signature = [...item.used].sort().join('|');
    if (signatures.has(signature)) continue;
    signatures.add(signature);
    alternatives.push(item);
    if (alternatives.length === 4) break;
  }
  return alternatives.map(({ plan }) => {
    const { sets, adjustment } = volumeFor(plan, duration, rest, adjustReps, byId);
    return plan.map(({ id }, index) => ({
      ...prescribe(byId.get(id), adjustment), sets: setsForExercise(sets, plan.length, index),
    }));
  });
}

export function swapOptions(kind, plan, index, gear, completed, excluded = [], originalSlots, library = builtInLibrary) {
  const { byId } = library;
  if (originalSlots) {
    // Coverage slots are independent of the saved training order.
    const originalPlan = [];
    for (const [position, slot] of originalSlots.entries()) originalPlan[slot] = plan[position];
    plan = originalPlan;
    index = originalSlots[index];
  }
  const muscles = requiredMuscles[kind];
  const legacy = muscles && !muscles.every((muscle, position) => {
    const exercise = byId.get(plan[position]?.id);
    return exercise && matchesTarget(exercise, muscle);
  });
  const spec = slots(kind, gear, excluded, library, legacy);
  const used = new Set(plan.map(item => item.id));
  const options = ranked(spec[index], rotation(gear, completed, excluded, library), kind, used);
  if (muscles && !legacy && index < muscles.length) return options;
  return options.filter(exercise => {
    const current = byId.get(plan[index].id);
    const others = plan.filter((_, position) => position !== index).map(item => byId.get(item.id));
    const count = bucket => others.filter(item => item.bucket === bucket).length;
    return count(exercise.bucket) <= count(current.bucket);
  });
}

export async function selectPlan(kind, gear, plans, key = process.env.TYPESAFE_API_KEY, request = fetch,
  library = builtInLibrary, { warmupMinutes = 0, excluded = [] } = {}) {
  const { byId } = library;
  const sequences = plans.map(plan => sequenceOptions(kind, plan, byId));
  const warmups = sequences.map((orders, index) => new Map([...orders].map(([order, slots]) =>
    [order, warmupOptions(kind, slots.map(slot => plans[index][slot]), warmupMinutes, library, excluded, gear)])));
  const warmupQuestion = (index, order) => 'warmup' + index + '_' + order;
  const result = (index, source, review, answers = {}) => {
    const options = sequences[index];
    const answer = answers['sequence' + index];
    const chosen = answer?.type === 'choice' && options.size > 1 && options.has(answer.choice);
    const strategy = chosen ? answer.choice : 'main_first';
    const slots = options.get(strategy);
    const warmup = chooseWarmup(warmups[index].get(strategy), answers[warmupQuestion(index, strategy)]);
    return {
      plan: slots.map(slot => plans[index][slot]), source,
      review: { ...review, sequence: { source: chosen ? 'jev' : 'rules', strategy, slots }, ...(warmup && { warmup }) },
    };
  };
  const fallback = review => result(0, 'rules', review);
  if (!key) return fallback({ status: 'disabled' });
  const questions = {};
  for (const index of plans.keys()) {
    questions['balance' + index] = { type: 'noul', instructions: 'Does candidate ' + index + ' distribute muscular work well for the requested session?' };
    questions['compatibility' + index] = { type: 'noul', instructions: 'Can candidate ' + index + ' be performed with the listed equipment?' };
    if (sequences[index].size > 1) {
      questions['sequence' + index] = {
        type: 'choice',
        instructions: 'Which of these exercise orders is best for candidate ' + index + '? Read each option from first to last. ' +
          'Prioritize explosive and multi-joint movements before fatigue, space out work that uses the same muscles when practical, ' +
          'and use fewer equipment changes when the training order is otherwise similar. Consider the listed sets and targets.',
        criteria: Object.fromEntries([...sequences[index]].map(([name, slots]) => [name,
          slots.map(slot => byId.get(plans[index][slot].id).name).join(' → '),
        ])),
      };
    }
    for (const [order, options] of warmups[index]) {
      if (options.length < 2) continue;
      const opening = sequences[index].get(order).slice(0, 3).map(slot => byId.get(plans[index][slot].id).name);
      questions[warmupQuestion(index, order)] = {
        type: 'choice',
        instructions: 'Choose the best low-fatigue warm-up for candidate ' + index + ' in this order. ' +
          'Its opening working exercises are ' + opening.join(', ') + '. ' +
          'Each option starts with low-impact cardio and fits the ' + warmupMinutes + '-minute budget. Favor matching muscles, joints, and movement patterns, ' +
          'especially the first exercise. Cover both regions in full-body sessions.',
        criteria: Object.fromEntries(options.map((option, optionIndex) => ['option_' + (optionIndex + 1),
          option.exercises.map(({ id, amount }) => {
            const item = byId.get(id);
            return item.name + ' (' + [item.muscle, ...item.movementPatterns].join(', ') +
              '; ' + amount + (item.timed ? ' sec' : ' reps') +
              (item.perUnit ? ' per ' + item.perUnit : '') + ')';
          }).join(' → ')])),
      };
    }
  }
  const state = {
    session: kind, equipment: gear,
    candidates: plans.map((plan, index) => ({
      index,
      exercises: plan.map(({ id, sets, reps }) => {
        const { name, muscle, pattern, region, gear, timed } = byId.get(id);
        return { name, muscle, pattern, region, gear, sets, target: reps, unit: timed ? 'seconds' : 'reps' };
      }),
    })),
  };
  try {
    const response = await request('https://api.typesafe.ai/v1/systemone', {
      method: 'POST', signal: AbortSignal.timeout(4000),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({ model: process.env.TYPESAFE_MODEL || 'jev-latest', state, questions }),
    });
    if (!response.ok) throw new Error('Evaluation unavailable');
    const { answers, model } = await response.json();
    const probability = name => {
      const answer = answers?.[name];
      return answer?.type === 'noul' && Number.isFinite(answer.noul) && answer.noul >= 0 && answer.noul <= 1
        ? answer.noul : null;
    };
    const scores = plans.map((_, index) => ({
      index, balance: probability('balance' + index), compatibility: probability('compatibility' + index),
    }));
    if (scores.some(score => score.balance === null || score.compatibility === null)) {
      return fallback({ status: 'unavailable' });
    }
    const selection = scores.filter(score => score.balance >= .7 && score.compatibility >= .85)
      .sort((a, b) => b.balance - a.balance || b.compatibility - a.compatibility)[0];
    const review = { model: typeof model === 'string' ? model : null, scores, selected: selection?.index ?? 0 };
    if (selection) return result(selection.index, 'jev', { ...review, status: 'selected' }, answers);
    return fallback({ ...review, status: 'below-threshold' });
  } catch {
    // A provider error leaves the deterministic workout available.
  }
  return fallback({ status: 'unavailable' });
}
