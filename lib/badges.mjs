import { exerciseLibrary } from './exercise-library.mjs';

const milestones = [
  ['first-session', 'First Session', 'workouts', 1],
  ['momentum', 'Momentum', 'workouts', 3, ['ember']],
  ['double-digits', 'Double Digits', 'workouts', 10, ['glacier', 'orchid']],
  ['25-sessions', '25 Sessions', 'workouts', 25, ['spotlight']],
  ['showing-up', 'Showing Up', 'goalWeeks', 4],
  ['on-a-roll', 'On a Roll', 'streak', 2],
  ['four-week-streak', 'Four-Week Streak', 'streak', 4],
  ['eight-week-streak', 'Eight-Week Streak', 'streak', 8],
  ['twelve-week-streak', 'Twelve-Week Streak', 'streak', 12],
  ['moving-up', 'Moving Up', 'weights', 1],
  ['getting-stronger', 'Getting Stronger', 'weights', 3],
  ['stronger-across-the-board', 'Stronger Across the Board', 'weights', 5],
  ['50-sessions', '50 Sessions', 'workouts', 50],
  ['century-club', 'Century Club', 'workouts', 100],
  ['250-sessions', '250 Sessions', 'workouts', 250],
  ['half-year-streak', 'Half-Year Streak', 'streak', 26],
  ['52-goal-weeks', '52 Goal Weeks', 'goalWeeks', 52],
  ['strength-mastery', 'Strength Mastery', 'weights', 12],
];

function weightMilestones(db, now) {
  const { byId } = exerciseLibrary(db);
  const baselines = new Map();
  const improved = new Map();
  for (const set of db.prepare(
    'SELECT s.workout, s.exercise, s.kg, s.reps, w.finished FROM sets s JOIN workouts w ON w.id=s.workout ' +
    'WHERE w.finished <= ? AND s.kg > 0 ORDER BY w.finished, w.id, s.ordinal'
  ).iterate(now)) {
    if (improved.has(set.exercise) || !byId.has(set.exercise)) continue;
    if (!baselines.has(set.exercise)) {
      baselines.set(set.exercise, { workout: set.workout, prior: new Map(), current: new Map() });
    }
    const baseline = baselines.get(set.exercise);
    if (baseline.workout !== set.workout) {
      for (const [reps, kg] of baseline.current) {
        baseline.prior.set(reps, Math.min(kg, baseline.prior.get(reps) ?? Infinity));
      }
      baseline.current.clear();
      baseline.workout = set.workout;
    }
    const heavier = [...baseline.prior].some(([reps, kg]) => set.reps >= reps && set.kg > kg);
    if (heavier) improved.set(set.exercise, set.finished);
    else baseline.current.set(set.reps, Math.min(set.kg, baseline.current.get(set.reps) ?? Infinity));
  }
  return [...improved.values()];
}

export function badgesFor(db, now, { dayOf, goalWeeks, currentStreak, previousWeek }) {
  const workouts = db.prepare('SELECT finished FROM workouts WHERE finished <= ? ORDER BY finished, id').all(now);
  const streakDates = [];
  let streak = 0;
  let previous;
  for (const week of goalWeeks) {
    streak = previous === previousWeek(week) ? streak + 1 : 1;
    streakDates[streak - 1] ??= week;
    previous = week;
  }
  const dates = {
    workouts: workouts.map(({ finished }) => finished),
    goalWeeks,
    streak: streakDates,
    weights: weightMilestones(db, now),
  };
  return milestones.map(([id, name, category, target, styles = []]) => {
    const date = dates[category][target - 1];
    return {
      id, name, category, target, styles,
      progress: date != null ? target : category === 'streak' ? currentStreak : dates[category].length,
      earnedOn: typeof date === 'number' ? dayOf(date) : date ?? null,
    };
  });
}

export function newBadges(before, after) {
  const earned = new Set(before.filter(badge => badge.earnedOn).map(badge => badge.id));
  return after.filter(badge => badge.earnedOn && !earned.has(badge.id));
}
