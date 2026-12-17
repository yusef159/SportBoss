import { readFileSync } from 'node:fs';

export const warmupMinutesOptions = [0, 3, 5, 8, 10];
const pulseRaisers = [
  'full_body_marching_in_place',
  'full_body_step_jacks',
  'full_body_shadow_boxing',
  'full_body_standing_mountain_climbers',
  'full_body_skater_steps',
];

const patterns = [
  [/push-up|chest|arm hugs/i, ['Horizontal push', 'Horizontal adduction']],
  [/wall slides|wall angels|overhead arm|arm circles|shoulder.*rotation/i, ['Vertical push', 'Shoulder raise', 'Vertical pull']],
  [/scapular|prone [ytwi] raises|reverse snow angels/i, ['Horizontal pull', 'Vertical pull', 'Shoulder raise']],
  [/shrugs|shoulder rolls/i, ['Scapular elevation']],
  [/thoracic|open book|thread the needle|torso rotations/i, ['Trunk rotation', 'Horizontal pull']],
  [/bird dog|plank|dead bug/i, ['Trunk stability']],
  [/hip hinges|good mornings|deadlifts|hamstring sweeps/i, ['Hip hinge']],
  [/bridges|frog pumps|donkey kicks|kickbacks|hip extensions/i, ['Hip extension', 'Hip hinge']],
  [/squat|lunge|ankle dorsiflexion|quad stretch/i, ['Knee-dominant']],
  [/calf raises|toe walks|calf stretch/i, ['Plantar flexion']],
  [/hip abduction|clamshells|fire hydrants|lateral steps/i, ['Hip abduction']],
  [/hamstring curls|heel-to-glute/i, ['Knee flexion']],
  [/wrist|forearm/i, ['Grip and wrist']],
  [/elbow/i, ['Elbow flexion', 'Elbow extension']],
];
const movementFamilies = [
  /arm circles/i, /arm hugs|chest openers|chest fly motion|horizontal arm swings/i,
  /scapular push-ups|scapular protractions/i, /squats|squat pulses/i, /lunges|lunge with|lunge to/i,
  /hip hinges|good mornings|romanian deadlifts/i, /glute bridges|frog pumps/i,
];
const muscles = {
  Shoulders: ['Shoulders', 'Traps'],
  Chest: ['Chest', 'Triceps'],
  'Back and scapula': ['Back', 'Traps'],
  'Thoracic spine': ['Back', 'Obliques'],
  'Arms, elbows and wrists': ['Biceps', 'Triceps', 'Forearms'],
  'Compound upper body movements': ['Shoulders', 'Abs'],
  'Hips and hip flexors': ['Glutes', 'Quads'],
  Glutes: ['Glutes', 'Glutes & Hamstrings'],
  'Quadriceps and knees': ['Quads'],
  Hamstrings: ['Hamstrings', 'Glutes & Hamstrings'],
  'Adductors and abductors': ['Glutes'],
  'Lunges and functional movements': ['Quads', 'Glutes'],
  'Calves, ankles and feet': ['Calves'],
};

const details = JSON.parse(readFileSync(new URL('./warmup-details.json', import.meta.url), 'utf8'));
export const warmupExercises = JSON.parse(readFileSync(new URL('./warmup-exercises.json', import.meta.url), 'utf8'))
  .map(entry => {
    const detail = details[entry.id];
    const region = entry.bodyRegion.replace('_body', '');
    const name = entry.name;
    return {
      ...entry, ...detail, region, warmup: true, gear: ['Bodyweight'], muscle: entry.targetArea, pattern: 'Warm-up',
      movementPatterns: patterns.filter(([match]) => match.test(name)).flatMap(([, tags]) => tags),
      family: movementFamilies.findIndex(match => match.test(name)),
      timed: entry.measurementType === 'duration',
      pulseRaiser: pulseRaisers.includes(entry.id),
      demanding: /^(?:standard push-ups|knee push-ups|inchworm|plank up-down|bear crawl|jogging|jumping|high knees|butt kicks|mountain climbers|skater hops|lateral shuffles|seal jacks|cross jacks|pogo hops|jump squats|burpees)/i.test(name),
    };
  });

function matches(item, exercise) {
  const rehearsal = (exercise.pattern === 'Horizontal push' && item.name === 'Wall Push-Ups') ||
    (exercise.pattern === 'Knee-dominant' && item.name === 'Bodyweight Squats') ||
    (exercise.pattern === 'Hip hinge' && item.name === 'Bodyweight Hip Hinges') ||
    (exercise.pattern === 'Horizontal pull' && item.name === 'Scapular Retractions');
  return (rehearsal ? 3 : 0) + (item.movementPatterns.includes(exercise.pattern) ? 6 : 0) +
    (muscles[item.targetArea]?.includes(exercise.muscle) ? 3 : 0) +
    (item.region === exercise.region ? 1 : 0);
}

function warmupDose(item, useUpperRange) {
  const range = item.timed ? item.durationSeconds : item.reps;
  const amount = useUpperRange ? range.max : range.min;
  const repetitions = { 'Ankle Circles': 4, 'Multidirectional Lunges': 6 };
  const units = repetitions[item.name] ?? (item.perUnit ? 2 : 1);
  return { id: item.id, amount, seconds: amount * units * (item.timed ? 1 : 3) };
}

function availableForWarmup(item, omitted, gear) {
  return item.warmup && !item.deleted && !item.demanding && !omitted.has(item.id) &&
    item.gear.every(piece => gear.includes(piece));
}

export function warmupBudget({ warmupMinutes, excluded, gear }, library) {
  const omitted = new Set(excluded);
  return warmupMinutes && pulseRaisers.some(id => {
    const item = library.byId.get(id);
    return item && availableForWarmup(item, omitted, gear);
  }) ? warmupMinutes : 0;
}

export function warmupOptions(kind, plan, minutes, library, excluded = [], gear = ['Bodyweight']) {
  if (!minutes) return [];
  const omitted = new Set(excluded);
  const available = library.items.filter(item => availableForWarmup(item, omitted, gear) &&
    (kind === 'full' || item.region === kind || item.region === 'full'));
  const working = plan.map(slot => library.byId.get(slot.id)).filter(Boolean);
  const score = (item, priority) => Math.max(0, ...working.map((exercise, index) =>
    matches(item, exercise) * (priority ? [2, 1.35, 1.35][index] ?? 1 : 1)));
  const availableById = new Map(available.map(item => [item.id, item]));
  const openers = pulseRaisers.map(id => availableById.get(id))
    .filter(item => item && item.durationSeconds.min <= minutes * 60).slice(0, 3);
  const options = [];
  for (const [index, opener] of openers.entries()) {
    const priority = index !== 1;
    const useUpperRange = index < 2 && minutes >= 5;
    let seconds = 0;
    const exercises = [];
    const used = new Set();
    const families = new Set();
    const areas = new Map();
    const doses = new Map(available.map(item => [item.id, warmupDose(item, useUpperRange)]));
    const pick = item => {
      if (!item) return;
      const dose = doses.get(item.id);
      seconds += dose.seconds + (exercises.length ? 8 : 0);
      exercises.push(dose);
      used.add(item.name);
      if (item.family >= 0) families.add(item.family);
      areas.set(item.targetArea, (areas.get(item.targetArea) ?? 0) + 1);
    };
    const pickBest = region => {
      const eligible = available.filter(item => item.region === region && !used.has(item.name) &&
        !families.has(item.family) &&
        (areas.get(item.targetArea) ?? 0) < 2 && seconds + doses.get(item.id).seconds + (exercises.length ? 8 : 0) <= minutes * 60);
      const balance = item => score(item, priority) - 4 * (areas.get(item.targetArea) ?? 0);
      eligible.sort((a, b) => balance(b) - balance(a) ||
        (areas.get(a.targetArea) ?? 0) - (areas.get(b.targetArea) ?? 0));
      pick(eligible[0]);
      return Boolean(eligible.length);
    };
    const openerDose = warmupDose(opener, opener.durationSeconds.max <= minutes * 60 && minutes >= 5);
    doses.set(opener.id, openerDose);
    pick(opener);
    const firstRegion = kind === 'full' ? working.find(item => ['upper', 'lower'].includes(item.region))?.region ?? 'upper' : kind;
    const secondRegion = firstRegion === 'upper' ? 'lower' : 'upper';
    const limit = Math.min(8, minutes + 2);
    while (exercises.length < limit) {
      const count = exercises.length;
      pickBest(firstRegion);
      if (kind === 'full' && exercises.length < limit) pickBest(secondRegion);
      if (exercises.length === count) break;
    }
    if (exercises.length && !options.some(option => JSON.stringify(option.exercises) === JSON.stringify(exercises))) {
      options.push({ minutes, seconds, exercises });
    }
  }
  return options;
}

export function chooseWarmup(options, answer) {
  const chosen = options.length > 1 && answer?.type === 'choice' &&
    typeof answer.choice === 'string' && /^option_[1-9]\d*$/.test(answer.choice) ?
    options[Number(answer.choice.slice(7)) - 1] : undefined;
  const selected = chosen ?? options[0];
  return selected ? { ...selected, source: chosen ? 'jev' : 'rules' } : null;
}
