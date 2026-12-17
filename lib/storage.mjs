import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { exerciseLibrary } from './exercise-library.mjs';
import { badgesFor } from './badges.mjs';
import { defaults, durationOptions, estimatedWorkoutMinutes, rotation, recommendation, standardEstimates, standardWorkoutCounts } from './planner.mjs';
import { chooseWarmup, warmupBudget, warmupMinutesOptions, warmupOptions } from './warmups.mjs';

export const zone = 'Asia/Jerusalem';
const israelClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
export function localTime(now = Date.now()) {
  const parts = Object.fromEntries(israelClock.formatToParts(now).map(part => [part.type, part.value]));
  return { day: parts.year + '-' + parts.month + '-' + parts.day, time: parts.hour + ':' + parts.minute };
}
export function offsetDay(day, offset) {
  return new Date(Date.parse(day + 'T00:00:00Z') + offset * 86400000).toISOString().slice(0, 10);
}
function weekStart(day) {
  const weekday = new Date(day + 'T00:00:00Z').getUTCDay();
  return offsetDay(day, -weekday);
}
export function openDatabase(location = process.env.DATA_DIR || 'data') {
  mkdirSync(location, { recursive: true });
  const db = new DatabaseSync(resolve(location, 'fitness.sqlite'));
  db.exec(
    "PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;" +
    "CREATE TABLE IF NOT EXISTS library_exercises (id TEXT PRIMARY KEY, details TEXT, image BLOB," +
    " deleted INTEGER NOT NULL DEFAULT 0 CHECK(deleted IN (0,1)));" +
    "CREATE TABLE IF NOT EXISTS preferences (id INTEGER PRIMARY KEY CHECK(id=1), content TEXT NOT NULL);" +
    "CREATE TABLE IF NOT EXISTS workouts (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, plan TEXT NOT NULL," +
    " source TEXT NOT NULL, started INTEGER, finished INTEGER, rest_until INTEGER);" +
    "CREATE UNIQUE INDEX IF NOT EXISTS single_pending ON workouts((1)) WHERE finished IS NULL;" +
    "CREATE TABLE IF NOT EXISTS sets (workout INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE," +
    " ordinal INTEGER NOT NULL, exercise TEXT NOT NULL, kg REAL NOT NULL, reps INTEGER NOT NULL," +
    " PRIMARY KEY(workout, ordinal));" +
    "CREATE INDEX IF NOT EXISTS exercise_sets ON sets(exercise, workout);" +
    "CREATE TABLE IF NOT EXISTS workout_reviews (workout INTEGER PRIMARY KEY REFERENCES workouts(id) ON DELETE CASCADE, content TEXT NOT NULL);" +
    "CREATE TABLE IF NOT EXISTS reminders (day TEXT PRIMARY KEY, state TEXT NOT NULL, attempted INTEGER NOT NULL);"
  );
  transaction(db, () => {
    const existing = db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='weekly_goal_achievements'").get();
    if (existing && db.prepare('PRAGMA user_version').get().user_version >= 1) return;
    db.exec('CREATE TABLE IF NOT EXISTS weekly_goal_achievements (week TEXT PRIMARY KEY, goal INTEGER NOT NULL)');
    const savedGoal = getSettings(db).goal;
    // Keep the goal saved for each previously earned week, following its Monday into the new week.
    const previousGoals = new Map(db.prepare('SELECT week, goal FROM weekly_goal_achievements').all()
      .map(({ week, goal }) => [weekStart(week), goal]));
    const counts = new Map();
    for (const { finished } of db.prepare('SELECT finished FROM workouts WHERE finished <= ?').iterate(Date.now())) {
      const week = weekStart(localTime(finished).day);
      counts.set(week, (counts.get(week) ?? 0) + 1);
    }
    db.exec('DELETE FROM weekly_goal_achievements');
    const insert = db.prepare('INSERT INTO weekly_goal_achievements (week, goal) VALUES (?, ?)');
    for (const [week, count] of counts) {
      const goal = previousGoals.get(week) ?? savedGoal;
      if (count >= goal) insert.run(week, goal);
    }
    db.exec('PRAGMA user_version=1');
  });
  return db;
}
export function transaction(db, operation) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = operation();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
const unpack = row => row && { ...row, plan: JSON.parse(row.plan) };
export const getSettings = db => ({ ...defaults, ...JSON.parse(db.prepare('SELECT content FROM preferences WHERE id=1').get()?.content || '{}') });
export function saveSettings(db, settings) {
  db.prepare('INSERT OR REPLACE INTO preferences VALUES(1, ?)').run(JSON.stringify(settings));
}
export const completedWorkouts = db => db.prepare('SELECT * FROM workouts WHERE finished IS NOT NULL ORDER BY finished DESC, id DESC').all().map(unpack);
export const pendingWorkout = db => unpack(db.prepare('SELECT * FROM workouts WHERE finished IS NULL').get());
export const workoutById = (db, id) => unpack(db.prepare('SELECT * FROM workouts WHERE id=?').get(id));
function weeklyWorkoutCount(db, week, now) {
  const nextWeek = offsetDay(week, 7);
  // Include the preceding UTC day because Sunday starts earlier in Jerusalem.
  const earliest = Date.parse(offsetDay(week, -1) + 'T00:00:00Z');
  const latest = Math.min(now, Date.parse(nextWeek + 'T00:00:00Z'));
  return db.prepare('SELECT finished FROM workouts WHERE finished BETWEEN ? AND ?').all(earliest, latest)
    .filter(({ finished }) => {
      const day = localTime(finished).day;
      return day >= week && day < nextWeek;
    }).length;
}
export function awardWeeklyGoal(db, goal, now) {
  const week = weekStart(localTime(now).day);
  if (db.prepare('SELECT 1 FROM weekly_goal_achievements WHERE week=?').get(week)) return false;
  if (weeklyWorkoutCount(db, week, now) < goal) return false;
  return db.prepare('INSERT OR IGNORE INTO weekly_goal_achievements (week, goal) VALUES (?, ?)').run(week, goal).changes > 0;
}
export function deleteCompletedWorkout(db, workout, now) {
  db.prepare('DELETE FROM workouts WHERE id=? AND finished IS NOT NULL').run(workout.id);
  const week = weekStart(localTime(workout.finished).day);
  const achievement = db.prepare('SELECT goal FROM weekly_goal_achievements WHERE week=?').get(week);
  if (achievement && weeklyWorkoutCount(db, week, now) < achievement.goal) {
    db.prepare('DELETE FROM weekly_goal_achievements WHERE week=?').run(week);
    if (week === weekStart(localTime(now).day)) awardWeeklyGoal(db, getSettings(db).goal, now);
  }
}
const setsFor = (db, id) => db.prepare('SELECT ordinal, exercise, kg, reps FROM sets WHERE workout=? ORDER BY ordinal').all(id);
export const strength = (set, timed) => {
  if (timed || set.kg === 0) return set.reps;
  return set.kg * (1 + (Math.min(set.reps, 30) - 1) / 30);
};

export function describeWorkout(db, workout) {
  if (!workout) return null;
  const sets = setsFor(db, workout.id);
  const schedule = workout.plan.flatMap(item => Array.from({ length: item.sets }, (_, index) => ({ ...item, set: index + 1 })));
  const next = schedule[sets.length];
  const previousSets = next ? db.prepare(
    'SELECT s.kg, s.reps FROM sets s WHERE s.exercise=? AND s.workout=(' +
    'SELECT w.id FROM workouts w JOIN sets prior ON w.id=prior.workout WHERE prior.exercise=? AND w.finished IS NOT NULL ' +
    'ORDER BY w.finished DESC, w.id DESC LIMIT 1) ORDER BY s.ordinal'
  ).all(next.id, next.id) : [];
  const previous = previousSets.at(-1);
  const priorSet = next && sets.findLast(set => set.exercise === next.id);
  const recent = priorSet ?? previous;
  const prefill = recent ? { kg: recent.kg, reps: priorSet?.reps ?? previousSets[0].reps } : null;
  const saved = db.prepare('SELECT content FROM workout_reviews WHERE workout=?').get(workout.id);
  const review = saved ? JSON.parse(saved.content) : null;
  const library = exerciseLibrary(db);
  const settings = getSettings(db);
  const warmup = review?.warmup;
  const unavailableWarmup = warmup?.exercises.some(({ id }) => {
    const item = library.byId.get(id);
    return !item?.warmup || item.deleted || settings.excluded.includes(id);
  });
  const startsWithPulseRaiser = warmup && library.byId.get(warmup.exercises[0]?.id)?.pulseRaiser;
  if (!workout.started && warmup && (unavailableWarmup || !startsWithPulseRaiser)) {
    review.warmup = chooseWarmup(warmupOptions(workout.kind, workout.plan, warmup.minutes, library, settings.excluded, settings.gear));
  }
  return {
    ...workout, sets, totalSets: schedule.length, next: next || null,
    estimatedMinutes: estimatedWorkoutMinutes(workout.plan, settings.rest, library, review?.warmup?.seconds),
    warmingUp: Boolean(workout.started && review?.warmupActive),
    previous: previous ?? null, prefill,
    review,
  };
}

function weeklyProgress(db, now) {
  const today = localTime(now).day;
  const sunday = weekStart(today);
  const earned = new Map(db.prepare('SELECT week, goal FROM weekly_goal_achievements WHERE week <= ? ORDER BY week').all(sunday)
    .map(({ week, goal }) => [week, goal]));
  const reached = earned.has(sunday);
  let streak = 0;
  for (let week = reached ? sunday : offsetDay(sunday, -7); earned.has(week); week = offsetDay(week, -7)) streak++;
  return { today, sunday, earned, reached, streak };
}

export function trainingBadges(db, now, { earned, streak } = weeklyProgress(db, now)) {
  return badgesFor(db, now, {
    dayOf: finished => localTime(finished).day,
    goalWeeks: [...earned.keys()],
    currentStreak: streak,
    previousWeek: day => offsetDay(day, -7),
  });
}

export function progress(db, settings, completed, now = Date.now()) {
  const library = exerciseLibrary(db);
  const { byId } = library;
  const weekly = weeklyProgress(db, now);
  const { today, sunday, earned, reached, streak } = weekly;
  const days = Array.from({ length: 7 }, (_, index) => offsetDay(sunday, index));
  const counts = new Map();
  const history = completed.map(({ id, kind, started, finished, plan }) => {
    const day = localTime(finished).day;
    counts.set(day, (counts.get(day) || 0) + 1);
    return { id, kind, day, started, finished, duration: finished - started, count: plan.length };
  });
  const coverage = rotation(settings.gear, completed, settings.excluded, library);
  const records = new Map();
  const metricValue = item => strength(item, byId.get(item.exercise)?.timed);
  for (const item of db.prepare(
    'SELECT s.exercise, s.kg, s.reps, w.finished FROM sets s JOIN workouts w ON w.id=s.workout ' +
    'WHERE w.finished IS NOT NULL ORDER BY w.finished, w.id, s.ordinal'
  ).iterate()) {
    const exercise = byId.get(item.exercise);
    if (!exercise) continue;
    const key = item.exercise + (item.kg ? '-weighted' : '-unweighted');
    if (!records.has(key) || metricValue(item) > metricValue(records.get(key))) records.set(key, item);
  }
  return {
    today, week: days.map(day => ({ day, count: counts.get(day) || 0 })),
    weeklyGoal: { target: earned.get(sunday) ?? settings.goal, reached, streak },
    badges: trainingBadges(db, now, weekly),
    history, records: [...records.values()].sort((a, b) => b.finished - a.finished)
      .map(item => ({ ...item, day: localTime(item.finished).day })),
    rotation: Object.fromEntries(Object.entries(coverage).map(([scope, state]) => [
      scope, { total: state.total, used: [...state.used], cycles: state.cycles },
    ])),
  };
}

export function overview(db, now = Date.now()) {
  const settings = getSettings(db);
  const completed = completedWorkouts(db);
  const library = exerciseLibrary(db);
  const standardCounts = standardWorkoutCounts(settings.gear, completed, settings.excluded, library);
  const warmupMinutes = warmupBudget(settings, library);
  return {
    settings, recommendation: recommendation(settings, completed), durationOptions, warmupMinutesOptions, standardCounts,
    standardEstimates: Object.fromEntries(Object.entries(standardEstimates(settings.rest, standardCounts))
      .map(([kind, minutes]) => [kind, minutes + warmupMinutes])),
    pending: describeWorkout(db, pendingWorkout(db)), progress: progress(db, settings, completed, now),
  };
}

export function exerciseTrend(db, exerciseId) {
  const exercise = exerciseLibrary(db).byId.get(exerciseId);
  const points = new Map();
  function keepBest(key, point) {
    if (!points.has(key) || points.get(key).value < point.value) points.set(key, point);
  }
  for (const row of db.prepare(
    'WITH recent AS (SELECT w.id, w.finished FROM workouts w WHERE w.finished IS NOT NULL AND EXISTS ' +
    '(SELECT 1 FROM sets WHERE workout=w.id AND exercise=?) ORDER BY w.finished DESC, w.id DESC LIMIT 20) ' +
    'SELECT w.id, w.finished, s.kg, s.reps FROM recent w JOIN sets s ON s.workout=w.id ' +
    'WHERE s.exercise=? ORDER BY w.finished, w.id, s.ordinal'
  ).iterate(exerciseId, exerciseId)) {
    const metric = row.kg && !exercise.timed ? 'kg' : (exercise.timed ? 'seconds' : 'reps');
    const point = { day: localTime(row.finished).day, finished: row.finished, kg: row.kg, reps: row.reps };
    keepBest(row.id + '/' + metric, { ...point, value: strength(row, exercise.timed), metric });
    if (metric === 'kg') {
      keepBest(row.id + '/weight/' + row.reps, { ...point, value: row.kg, metric: 'weight' });
    }
  }
  return [...points.values()].map(point => ({ ...point, value: Math.round(point.value * 10) / 10 }));
}

export function summary(db, workout) {
  const { byId } = exerciseLibrary(db);
  const sets = setsFor(db, workout.id);
  const achievements = [];
  for (const { id } of workout.plan) {
    const exercise = byId.get(id);
    if (!exercise) continue;
    const past = db.prepare(
      'SELECT s.kg, s.reps, w.id FROM sets s JOIN workouts w ON w.id=s.workout ' +
      'WHERE s.exercise=? AND w.finished IS NOT NULL AND (w.finished < ? OR (w.finished = ? AND w.id < ?)) ' +
      'ORDER BY w.finished DESC, w.id DESC'
    ).all(id, workout.finished, workout.finished, workout.id);
    for (const weighted of [false, true]) {
      const matching = sets.filter(set => set.exercise === id && Boolean(set.kg) === weighted);
      if (!matching.length) continue;
      const previous = past.filter(set => Boolean(set.kg) === weighted);
      const value = set => strength(set, exercise.timed);
      const best = Math.max(...matching.map(value));
      const recent = Math.max(0, ...previous.filter(set => set.id === previous[0]?.id).map(value));
      const record = previous.reduce((maximum, set) => Math.max(maximum, value(set)), 0);
      if (best > recent + 0.01) {
        achievements.push({ id, kind: !previous.length ? 'Baseline set' : best > record + 0.01 ? 'Personal record' : 'Improved',
          gain: previous.length ? Math.round((best - recent) * 10) / 10 : null,
          unit: exercise.timed ? 'sec' : weighted ? 'kg est. 1RM' : 'reps' });
      }
    }
  }
  return {
    id: workout.id, kind: workout.kind, started: workout.started, finished: workout.finished,
    duration: workout.finished - workout.started,
    count: workout.plan.length, sets: sets.length, achievements,
    exercises: workout.plan.map(({ id }) => ({ id, sets: sets.filter(set => set.exercise === id).map(({ kg, reps }) => ({ kg, reps })) })),
  };
}
