import { installPullToRefresh } from './pull-to-refresh.js';
import { createRestAlarm } from './rest-alarm.js';
import { resolveWorkoutCommand, workoutSetCue } from './workout-voice.js';

const icons = {
  home: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  library: '<path d="M4 5h4v15H4zM11 5h4v15h-4zM18 5l3 14"/>',
  progress: '<path d="M3 3v17h18M6 15l5-5 3 3 6-7"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M4 9l2-1 1-3 3 1 2-2 2 2 3-1 1 3 2 1-1 3 1 3-2 1-1 3-3-1-2 2-2-2-3 1-1-3-2-1 1-3z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  dumbbell: '<path d="M5 7v10m3-12v14m8-14v14m3-12v10M8 12h8M2 10v4m20-4v4"/>',
  bench: '<path d="M3 10h18v4H3zM6 14v5m12-5v5"/>',
  cable: '<path d="M5 21V3h13v5m-5 3h10l-5 5-5-5Zm-8 9h7"/>',
  machine: '<path d="M4 21V3h13v9m-9 2h8l4 4h-8l-4-4Zm4 4v3m-10 0h20"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm9 9-9 5-9-5m18 4-9 5-9-5"/>',
  upper: '<path d="M9 3v2.5L6 6.6a4 4 0 0 0-2.4 2.7L2 15l3.8 1 1.5-3.8L8.5 21h7l1.2-8.8 1.5 3.8 3.8-1-1.6-5.7A4 4 0 0 0 18 6.6l-3-1.1V3M9 10.5q3 2 6 0"/>',
  lower: '<path d="M7 3h10l1 6.5-1 5.5 1.5 4H21v2h-6l-2.1-5.5L12 10l-.9 5.5L9 21H3v-2h2.5L7 15l-1-5.5L7 3Zm-.5 3h11"/>',
  full: '<circle cx="12" cy="4" r="2"/><path d="m3 8 5 2 4-1 4 1 5-2m-9 1v6m0 0-5 6m5-6 5 6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  rotate: '<path d="M20 7v5h-5M4 17v-5h5m-4-2a7.5 7.5 0 0 1 12-4l3 4m-16 4 3 4a7.5 7.5 0 0 0 12-4"/>',
  play: '<path d="m9 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-3 0h6"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  swap: '<path d="M3 7h16m-4-4 4 4-4 4m6 6H5m4-4-4 4 4 4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 14h12l1-14M10 10v6m4-6v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trophy: '<path d="M8 3h8v7a4 4 0 0 1-8 0V3Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 3v5m-4 2h8"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  flame: '<path d="M12 22a7 7 0 0 0 7-7c0-4-2-7-4-9 .5 3-1 4-2 4-2 0-3-3-2-8-4 3-6 8-6 13a7 7 0 0 0 7 7Z"/><path d="M12 22a3 3 0 0 0 3-3c0-2-2-4-3-5-1 1-3 3-3 5a3 3 0 0 0 3 3Z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  expand: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
};
const icon = (name, size = 20) => '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (icons[name] || icons.dumbbell) + '</svg>';
const labels = { upper: 'Upper Body', lower: 'Lower Body', full: 'Full Body' };
const descriptions = { upper: 'Chest, back, shoulders, biceps, triceps & abs', lower: 'Quads, hamstrings, glutes, calves & abs', full: 'Upper and lower body in one session' };
const badgeIcons = { workouts: 'trophy', goalWeeks: 'calendar', streak: 'flame', weights: 'dumbbell' };
const homeStyles = { default: 'SportBoss green', ember: 'Ember', glacier: 'Glacier', orchid: 'Orchid', spotlight: 'Spotlight header' };
const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const notice = document.querySelector('#notice');
const exercisePopup = document.querySelector('#exercise-popup');
const safe = value => String(value ?? '').replace(/[&<>"']/g, mark => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[mark]);
const dateText = (day, options) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }).format(new Date(day + 'T12:00:00Z'));
const dateLong = day => dateText(day, { weekday: 'long', month: 'long', day: 'numeric' });
const dateShort = day => dateText(day, { month: 'short', day: 'numeric' });
const workoutDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Jerusalem', year: 'numeric', month: 'short', day: 'numeric',
});
const workoutClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
function duration(ms) {
  const totalMinutes = Math.floor(ms / 60000);
  if (totalMinutes === 0) return 'Under 1 min';
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (!hours) return minutes + ' min';
  return hours + ' hr' + (minutes ? ' ' + minutes + ' min' : '');
}
function workoutTiming({ started, finished }) {
  const startDate = workoutDate.format(started);
  const endDate = workoutDate.format(finished);
  const startClock = workoutClock.format(started);
  const endClock = workoutClock.format(finished);
  const overnight = startDate !== endDate;
  const time = (value, label) => '<time datetime="' + new Date(value).toISOString() + '">' + label + '</time>';
  return '<span class="workout-timing"><span class="workout-timing-chip">' + icon('calendar', 14) + time(started, startDate) +
    '</span><span class="workout-timing-chip">' + icon('clock', 14) + '<span>' + time(started, startClock) +
    ' – ' + time(finished, (overnight ? endDate + ' ' : '') + endClock) + '</span></span></span>';
}
let data, library, exercises, gearOptions, exerciseTypes, exerciseAiConfigured;
let view = metaView();
let renderedScreen;
let busy = false;
let timer;
let toastTimer;
let workoutPopupTimer;
let selectedKind;
let consistencyRange = 'weekly';
let selectedMonth;
let filters = { search: '', exerciseMode: '', equipment: '', region: '', routine: '', sort: '' };
let activeValues = { kg: 0, reps: 10 };
let activeKey;
let voiceWorkout;
let voiceCapture;
let voiceRestart;
let voiceFeedback;
let voiceStatus = '';
let strengthData;
let strengthRequest;
let strengthError;
let strengthRange = 'all';
let strengthIndex;
let recap;
const stepWidth = 21;
const restAlarm = createRestAlarm(
  () => notify('Rest complete. Ready for your next set.'),
  playing => {
    if (playing) cancelVoiceCapture();
    else resumeWorkoutVoice();
  },
);

function metaView() {
  const name = location.hash.slice(1);
  return ['library','progress','settings'].includes(name) ? name : 'home';
}
function notify(message) {
  notice.textContent = message;
  notice.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => notice.classList.remove('visible'), 4200);
}
function showExerciseComplete(exerciseId) {
  const exercise = exercises.get(exerciseId);
  if (!exercise) return;
  showWorkoutPopup('<div class="exercise-popup-card"><span class="exercise-popup-check">' + icon('check', 26) +
    '</span><strong>Exercise complete</strong><span>' + safe(exercise.name) + '</span></div>', 2400);
}
function showWorkoutPopup(content, duration) {
  clearTimeout(workoutPopupTimer);
  exercisePopup.innerHTML = content;
  workoutPopupTimer = setTimeout(() => exercisePopup.replaceChildren(), duration);
}
function streakLength(weeks) {
  return weeks + (weeks === 1 ? ' week' : ' weeks');
}
function confetti(count, distance, spread) {
  const particles = Array.from({ length: count }, (_, index) => '<span style="--spark-angle:' + Math.round(index * 360 / count) +
    'deg;--spark-distance:' + (distance + index % 4 * spread) + 'px"></span>').join('');
  return '<span class="weekly-confetti" aria-hidden="true">' + particles + '</span>';
}
function showWeeklyGoal(streak) {
  showWorkoutPopup('<div class="exercise-popup-card weekly-celebration">' + confetti(14, 70, 15) +
    '<span class="exercise-popup-check">' + icon('flame', 28) + '</span><strong>Weekly goal reached!</strong><span>' +
    streakLength(streak) + ' in a row</span></div>', 3800);
}
function showBadgeCelebration(badges, weeklyGoalReached, streak) {
  const title = badges.length === 1 ? 'Badge unlocked!' : 'Badges unlocked!';
  showWorkoutPopup('<div class="exercise-popup-card badge-celebration">' + confetti(28, 76, 18) +
    '<span class="badge-seal" aria-hidden="true">' + icon(badgeIcons[badges[0].category], 38) + '</span><strong>' + title +
    '</strong><ul class="badge-celebration-names">' + badges.map(badge => '<li>' + safe(badge.name) + '</li>').join('') +
    '</ul>' + (weeklyGoalReached ? '<span>Weekly goal reached · ' + streakLength(streak) + ' in a row</span>' : '') + '</div>', 5200);
}
async function api(path, body) {
  const response = await fetch('/api/' + path, body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  } : {});
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error || 'Could not reach the server.'), { status: response.status });
  return result;
}
function nav() {
  const links = [['home','Home'],['library','Exercise Library'],['progress','Progress']];
  const link = ([page, label], mobile = false) => '<a href="#' + page + '" class="' + (view === page ? 'current' : '') + '"' +
    (view === page ? ' aria-current="page"' : '') + '>' + icon(page, 18) + '<span>' +
    (mobile && page === 'library' ? 'Library' : label) + '</span></a>';
  document.querySelector('#header').innerHTML = '<div class="header-wrap"><a href="#home" class="brand" aria-label="SportBoss home">' +
    '<img class="brand-mark" src="/sportboss.svg" alt="" width="28" height="28">SportBoss</a><nav class="desktop-nav" aria-label="Main navigation">' +
    links.map(item => link(item)).join('') + '</nav><a class="settings-link ' + (view === 'settings' ? 'current' : '') +
    '" href="#settings" aria-label="Training settings">' + icon('settings', 19) + '<span>Settings</span></a></div>';
  document.querySelector('#mobile').innerHTML = links.concat([['settings','Settings']]).map(item => link(item, true)).join('');
}
function title(name, text, right = '') {
  return '<div class="page-title"><div><h1>' + name + '</h1><p>' + text + '</p></div>' + right + '</div>';
}
function button(label, action, symbol, className = 'primary', attributes = '') {
  return '<button type="button" class="button ' + className + '" data-action="' + action + '" ' + attributes + '>' +
    (symbol ? icon(symbol, 19) : '') + '<span>' + label + '</span></button>';
}
function exerciseImage(exercise, { className = '', lazy = false } = {}) {
  const version = exercise.warmup ? 5 : 2;
  return '<img class="' + className + '" src="' + safe(exercise.image) + '?v=' + version + '" alt="' + safe(exercise.name) +
    '"' + (lazy ? ' loading="lazy"' : '') + ' decoding="async">';
}
function photo(exercise, { className: cls = '', expandable = true, lazy = true } = {}) {
  if (!exercise?.image) return '<div class="photo ' + cls + '">' + icon('dumbbell', 30) + '</div>';
  const image = exerciseImage(exercise, { lazy });
  if (!expandable) return '<div class="photo ' + cls + '">' + image + '</div>';
  return '<button type="button" class="photo photo-button ' + cls + '" data-action="view-photo" data-id="' + safe(exercise.id) +
    '" aria-haspopup="dialog" aria-label="Enlarge image for ' + safe(exercise.name) + '">' + image +
    '<span class="photo-expand" aria-hidden="true">' + icon('expand', 15) + '</span></button>';
}
function weeklyConsistency() {
  const { week, today, weeklyGoal } = data.progress;
  const count = week.reduce((sum, item) => sum + item.count, 0);
  return '<div class="week-count"><strong>' + count +
    '</strong><span> / ' + weeklyGoal.target + ' workouts</span>' +
    (weeklyGoal.reached ? '<span class="week-goal-reached">' + icon('check', 14) + 'Goal reached</span>' : '') +
    '</div><div class="week-grid">' +
    week.map(day => '<div class="week-day' + (day.count ? ' done' : '') + (day.day === today ? ' today' : '') +
      '" title="' + dateLong(day.day) + ' · ' + day.count + ' workouts"><span>' + dateText(day.day, { weekday: 'short' }) +
      '</span><b>' + (day.count ? icon('check', 15) : Number(day.day.slice(-2))) + '</b></div>').join('') +
    '</div><div class="week-streak">' + icon('flame', 21) + '<span>Current streak</span><strong>' +
    streakLength(weeklyGoal.streak) + '</strong></div>';
}
function monthCalendar() {
  const { today, history } = data.progress;
  const currentMonth = today.slice(0, 7);
  const firstMonth = history.at(-1)?.day.slice(0, 7) ?? currentMonth;
  const month = selectedMonth ?? currentMonth;
  const [year, monthNumber] = month.split('-').map(Number);
  const monthStart = new Date(Date.UTC(year, monthNumber - 1, 1));
  const nextMonth = new Date(Date.UTC(year, monthNumber, 1));
  const previousMonth = new Date(Date.UTC(year, monthNumber - 2, 1));
  const monthKey = date => date.toISOString().slice(0, 7);
  const dayCount = new Date(nextMonth - 86400000).getUTCDate();
  const firstColumn = monthStart.getUTCDay();
  const workoutsByDay = Map.groupBy(history.filter(workout => workout.day.slice(0, 7) === month), workout => workout.day);
  const monthButton = (label, date, disabled, direction) => '<button type="button" class="month-arrow ' + direction +
    '" aria-label="' + label + '" data-action="change-month" data-month="' + monthKey(date) +
    '"' + (disabled ? ' disabled' : '') + '>' + icon('chevron', 17) + '</button>';
  const headings = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const cells = Array.from({ length: dayCount }, (_, index) => {
    const day = month + '-' + String(index + 1).padStart(2, '0');
    const workouts = workoutsByDay.get(day) ?? [];
    const kinds = [...new Set(workouts.map(workout => labels[workout.kind]))];
    const summary = workouts.length ? workouts.length + (workouts.length === 1 ? ' workout' : ' workouts') +
      ' · ' + kinds.join(', ') : 'No workouts';
    const date = dateLong(day);
    return '<div class="month-cell" data-column="' + (firstColumn + index) % 7 +
      '"><button type="button" class="month-day' + (workouts.length ? ' done' : '') +
      '" data-action="workout-day" data-day="' + day + '" aria-haspopup="dialog" aria-label="' + safe(date + ', ' + summary) +
      '"' + (day === today ? ' aria-current="date"' : '') + '>' + (index + 1) + '</button>' +
      '<span class="month-tooltip" aria-hidden="true"><strong>' + safe(date) + '</strong>' + safe(summary) + '</span></div>';
  }).join('');
  return '<div class="month-toolbar">' + monthButton('Previous month', previousMonth, month <= firstMonth, 'previous') +
    '<strong id="calendar-month" tabindex="-1" aria-live="polite">' + dateText(month + '-01', { month: 'long', year: 'numeric' }) +
    '</strong>' + monthButton('Next month', nextMonth, month >= currentMonth, 'next') + '</div>' +
    '<div class="month-grid" role="group" aria-labelledby="calendar-month">' +
    headings.map(day => '<span class="month-weekday" aria-hidden="true">' + day + '</span>').join('') +
    '<span class="month-offset" aria-hidden="true" style="--month-offset:' + firstColumn + '"' +
    (firstColumn ? '' : ' hidden') + '></span>' + cells + '</div>' +
    '<div class="month-legend"><span></span>Completed workout</div>';
}
function consistencyContent() {
  return consistencyRange === 'weekly' ? weeklyConsistency() : monthCalendar();
}
function consistencyCard() {
  const ranges = { weekly: 'Weekly', monthly: 'Monthly' };
  return '<section class="panel widget" aria-labelledby="consistency-title"><div class="widget-title"><span class="icon-box">' +
    icon('calendar') + '</span><h2 id="consistency-title">Consistency</h2></div>' +
    '<div class="consistency-switch" role="group" aria-label="Consistency time range">' +
    Object.entries(ranges).map(([range, label]) => '<button type="button" data-action="consistency-range" data-range="' +
      range + '" aria-controls="consistency-content" aria-pressed="' + (consistencyRange === range) + '">' + label + '</button>').join('') +
    '</div><div id="consistency-content">' + consistencyContent() + '</div></section>';
}
function badgeRequirement({ category, target }) {
  if (category === 'streak') return 'Meet your goal ' + target + ' weeks in a row';
  if (category === 'goalWeeks') return 'Meet your goal in any ' + target + ' weeks';
  if (category === 'weights') return 'Lift heavier on ' + target + (target === 1 ? ' exercise' : ' exercises');
  return 'Finish ' + target + (target === 1 ? ' workout' : ' workouts');
}
function badgeRow(badge, showRequirement = false) {
  const earned = Boolean(badge.earnedOn);
  const styles = badge.styles.map(style => homeStyles[style]).join(', ');
  return '<li class="badge-row' + (earned ? ' earned' : '') + '"><span class="badge-token badge-' +
    safe(badge.category) + '">' + icon(earned ? badgeIcons[badge.category] : 'lock', 17) + '</span><span><strong>' +
    safe(badge.name) + '</strong>' + (showRequirement ? '<small>' + badgeRequirement(badge) +
      (styles ? ' · ' + safe(styles) : '') + '</small>' : '') + '</span>' +
    (showRequirement ? '<small class="badge-status">' + (earned ? 'Earned' : badge.progress + '/' + badge.target) + '</small>' : '') + '</li>';
}
function badgesCard(open) {
  const badges = data.progress.badges;
  const earned = badges.filter(badge => badge.earnedOn);
  const recent = [...earned].reverse().sort((a, b) => b.earnedOn.localeCompare(a.earnedOn)).slice(0, 3);
  const next = badges.filter(badge => !badge.earnedOn)
    .sort((a, b) => b.progress / b.target - a.progress / a.target)[0];
  const activeStyle = data.settings.rewardStyle || 'default';
  const unlockedStyles = earned.flatMap(badge => badge.styles);
  const styles = ['default', ...unlockedStyles].map(style =>
    '<button type="button" class="button secondary compact" data-action="reward-style" data-style="' + style +
    '" aria-pressed="' + (style === activeStyle) + '">' + safe(homeStyles[style]) + '</button>').join('');
  return '<section class="panel widget badges-widget" aria-labelledby="badges-title"><div class="widget-title">' +
    '<span class="icon-box">' + icon('trophy') + '</span><h2 id="badges-title">Badges</h2><span class="badge-count">' +
    earned.length + ' / ' + badges.length + ' earned</span></div>' +
    (recent.length ? '<ul class="badge-list" aria-label="Recently earned badges">' + recent.map(badge => badgeRow(badge)).join('') + '</ul>' : '') +
    (next ? '<div class="badge-next"><div><strong>Next · ' + safe(next.name) + '</strong><span>' + next.progress + ' / ' +
      next.target + '</span></div><progress aria-label="' + safe(next.name) + ' progress" value="' + next.progress +
      '" max="' + next.target + '"></progress><small>' + badgeRequirement(next) + '</small></div>' :
      '<p class="badge-next">You earned every badge.</p>') +
    '<details id="badge-collection"' + (open ? ' open' : '') + '><summary>View all badges</summary>' +
    '<ul class="badge-list">' + badges.map(badge => badgeRow(badge, true)).join('') + '</ul>' +
    '<p class="badge-rule">Weight badges compare completed workouts. Lift more weight with at least as many reps or seconds as a previous loaded set. Each exercise counts once.</p>' +
    (unlockedStyles.length ? '<div class="badge-styles"><h3>Home style</h3><div role="group" aria-label="Home style">' +
      styles + '</div></div>' : '') + '</details></section>';
}
function rotationCard() {
  const bars = Object.entries(data.progress.rotation).map(([scope, item]) => {
    const percent = item.total ? Math.round(item.used.length / item.total * 100) : 0;
    return '<div class="rotation-item"><div><strong>' + labels[scope] + '</strong><span>' + item.used.length + ' / ' +
      item.total + ' complete</span></div><progress value="' + percent + '" max="100">' + percent +
      '%</progress><small>Cycle ' + (item.cycles + 1) + '</small></div>';
  }).join('');
  return '<section class="panel widget"><div class="widget-title"><span class="icon-box">' + icon('rotate') +
    '</span><h2>Exercise rotation</h2></div>' + bars + '<a class="text-link" href="#library">Browse exercises ' +
    icon('chevron', 16) + '</a></section>';
}
function historyRow(row, day) {
  return '<button type="button" class="history-row" data-action="history" data-id="' + row.id + '"' +
    (day ? ' data-day="' + day + '"' : '') + '><span class="icon-box">' + icon(row.kind) +
    '</span><span class="history-details"><strong>' + labels[row.kind] + '</strong>' +
    workoutTiming(row) + '<small>' + row.count + ' exercises</small></span><span class="history-duration">' + duration(row.duration) + '</span>' +
    icon('chevron', 17) + '</button>';
}
function historyCard() {
  const recentLimit = 4;
  const history = data.progress.history;
  const recent = history.slice(0, recentLimit).map(row => historyRow(row)).join('');
  const older = history.slice(recentLimit);
  const expanded = app.querySelector('#older-workouts')?.open;
  const disclosure = older.length ? '<details id="older-workouts" class="history-disclosure"' +
    (expanded ? ' open' : '') + '><summary><span class="history-show">Show all workouts (' + history.length +
    ')</span><span class="history-hide">Show fewer workouts</span></summary>' +
    older.map(row => historyRow(row)).join('') + '</details>' : '';
  return '<section class="panel widget" aria-labelledby="workout-history-heading"><div class="widget-title"><span class="icon-box">' + icon('calendar') +
    '</span><h2 id="workout-history-heading" tabindex="-1">Workout history</h2></div>' +
    (recent || '<div class="empty">Your completed workouts will appear here.</div>') + disclosure + '</section>';
}
function home(badgesOpen) {
  const pick = selectedKind || data.recommendation;
  const target = data.settings.duration;
  const types = Object.keys(labels).map(kind => '<button type="button" class="type-option" data-action="select" data-kind="' +
    kind + '" aria-pressed="' + (pick === kind) +
    '">' + icon(kind, 18) + '<span>' + labels[kind] + '</span></button>').join('');
  const rewardStyle = data.settings.rewardStyle || 'default';
  return '<div class="home-theme" data-reward-style="' + safe(rewardStyle) + '">' +
    title('Training Hub', 'Plan your next workout and track your progress.',
    '<div class="date-chip">' + icon('calendar', 17) + safe(dateLong(data.progress.today)) + '</div>') +
    '<div class="dashboard"><section class="hero panel"><div class="hero-image"></div><div class="hero-copy"><span class="eyebrow">' +
    icon('target', 15) + (pick === data.recommendation ? 'Recommended workout' : 'Selected workout') +
    '</span><h2>' + labels[pick] + '</h2><p>' + descriptions[pick] + '</p><div class="hero-metrics">' +
    (target ? '' : '<span>' + icon('dumbbell', 17) + data.standardCounts[pick] + ' exercises</span>') +
    '<span>' + icon('clock', 16) + (target ? target + ' min target' : 'About ' + data.standardEstimates[pick] + ' min') +
    '</span></div><div class="workout-types" role="group" aria-label="Workout type">' + types + '</div>' +
    button('Generate workout', 'generate', 'play') + '<p class="ai-status">' +
    (data.aiConfigured ? 'TypeSafe AI reviews the plan and exercise order' : 'Rule-based planning · TypeSafe AI is off') + '</p></div></section>' +
    '<aside class="dashboard-side">' + consistencyCard() + badgesCard(badgesOpen) + rotationCard() + '</aside>' +
    historyCard() + '</div></div>';
}
function sourceText(workout) {
  if (workout.review?.modified) return 'Manually adjusted workout';
  return workout.source === 'jev' ? 'Selected by TypeSafe AI' : 'Rule-based workout';
}
function planReview(workout) {
  const review = workout.review;
  const patterns = new Map();
  for (const slot of workout.plan) {
    const { pattern } = exercises.get(slot.id);
    patterns.set(pattern, (patterns.get(pattern) || 0) + 1);
  }
  const messages = {
    disabled: 'TypeSafe AI was disabled when this workout was generated.',
    unavailable: 'TypeSafe did not return a usable review. The app selected its highest-ranked rule-based plan.',
    'below-threshold': 'No candidate met both AI thresholds. The app kept its highest-ranked rule-based plan.',
    selected: 'TypeSafe selected the highest-scoring plan that met both thresholds.',
  };
  const status = messages[review?.status] || (workout.source === 'rules'
    ? 'This saved workout used the rule-based planner.'
    : 'Detailed scores were unavailable when this plan was saved.');
  const sequence = review?.sequence;
  const sequenceDescriptions = {
    main_first: '',
    spread_effort: ' This order spaces out exercises that use related muscles where possible.',
    equipment_flow: ' This order groups exercises with the same equipment where possible.',
  };
  const order = sequence ? '<h3>Exercise order</h3><p>' +
    (sequence.source === 'jev' ? 'TypeSafe AI chose this order.' : 'The app used its default order.') +
    (review.modified ? ' The original order placed' : ' The order places') +
    ' explosive and multi-joint movements first, followed by accessory exercises and core work.' +
    (sequenceDescriptions[sequence.strategy] || '') +
    (review.modified ? ' Replacements kept their original positions.' : '') + '</p>' : '';
  const percent = value => Math.round(value * 100) + '%';
  const scores = review?.scores?.map(score => '<tr><th scope="row">Candidate ' + (score.index + 1) +
    (score.index === review.selected ? ' <small>' + (review.modified ? 'Original choice' : 'Selected') + '</small>' : '') +
    '</th><td>' + percent(score.balance) + '</td><td>' + percent(score.compatibility) + '</td></tr>').join('');
  return '<details class="plan-review"><summary>How this workout was selected and ordered</summary><p>' + status +
    (review?.modified ? ' Exercise swaps changed the original plan.' : '') + '</p>' + order +
    '<h3>Movement patterns in this plan</h3><ul>' + [...patterns].map(([pattern, count]) =>
      '<li>' + safe(pattern) + (count > 1 ? ' × ' + count : '') + '</li>').join('') + '</ul>' +
    (scores ? '<h3>' + (review.modified ? 'Original TypeSafe review' : 'TypeSafe review') +
      (review.model ? ' · ' + safe(review.model) : '') + '</h3><p>Minimum scores are 70% for balance and 85% for equipment compatibility.</p>' +
      '<div class="review-table"><table><thead><tr><th scope="col">Plan</th><th scope="col">Balance</th>' +
      '<th scope="col">Equipment</th></tr></thead><tbody>' + scores + '</tbody></table></div>' : '') + '</details>';
}
function workoutNeedsSwap(workout) {
  const excluded = new Set(data.settings.excluded);
  return workout.plan.some(slot => excluded.has(slot.id) || exercises.get(slot.id)?.deleted);
}
function preview(workout) {
  const excluded = new Set(data.settings.excluded);
  const needsSwap = workoutNeedsSwap(workout);
  const warmup = workout.review?.warmup;
  const lines = workout.plan.map((slot, index) => {
    const item = exercises.get(slot.id);
    return '<div class="exercise-row">' + photo(item) + '<div class="row-copy"><strong>' + (index + 1) + '. ' + safe(item.name) +
      '</strong><span>' + safe(item.muscle) + ' · ' + safe(item.gear.join(' + ')) + '</span>' +
      (item.deleted ? '<span class="exclusion-label">Deleted from library</span>' :
        excluded.has(item.id) ? '<span class="exclusion-label">Excluded from routine</span>' : '') + '</div><span class="set-target">' +
      slot.sets + ' × ' + slot.reps + (item.timed ? ' sec' : '') + '</span>' +
      button('Swap', 'swaps', 'swap', 'secondary compact', 'data-index="' + index + '"') + '</div>';
  }).join('');
  return title(labels[workout.kind], 'About ' + workout.estimatedMinutes + ' min' +
    (warmup ? ' including warm-up.' : '.') + ' You can swap working exercises before starting.') +
    (warmup ? '<section class="panel session-panel warmup-session"><div class="session-header"><div><h2>Warm-up</h2><p>' +
      warmup.exercises.length + ' movements · ' + minutesSeconds(warmup.seconds) + ' estimated</p></div></div>' +
      warmupList(warmup, true) + '</section>' : '') +
    '<section class="panel session-panel"><div class="session-header"><div><h2>Workout plan</h2><p>' + workout.plan.length +
    ' working exercises · ' + workout.totalSets + ' sets</p><p>' + sourceText(workout) + '</p></div>' +
    button('Discard', 'discard-preview', null, 'subtle compact') + '</div><div class="exercise-list">' + lines +
    '</div>' + planReview(workout) + (needsSwap ? '<p class="hint">Swap or restore unavailable exercises before starting.</p>' : '') +
    '<footer class="workout-start-actions">' +
    (warmup ? button('Skip warm-up', 'skip-warmup', null, 'secondary', needsSwap ? 'disabled' : '') : '') +
    button('Start workout', 'start', 'play', 'primary', needsSwap ? 'disabled' : '') + '</footer></section>';
}
function warmupGuide(item, amount, seconds) {
  const quantity = amount === undefined ? item.prescription :
    amount + (item.timed ? ' sec' : ' reps') + (item.perUnit ? ' per ' + item.perUnit : '');
  const estimate = seconds && (!item.timed || item.perUnit) ? ' · about ' + minutesSeconds(seconds) : '';
  return '<p class="warmup-dose">' + safe(quantity + estimate) + (item.support ? ' · ' + safe(item.support) : '') + '</p>' +
    '<p>' + safe(item.instruction) + '</p>' +
    (item.video ? '<a class="warmup-demo" href="' + safe(item.video.url) + '" target="_blank" rel="noopener noreferrer">Two-position demo' +
      (item.video.seconds ? ' · ' + minutesSeconds(item.video.seconds) : '') + '</a>' : '');
}
function warmupList(warmup, lazy = false) {
  return '<ol class="warmup-list">' + warmup.exercises.map(({ id, amount, seconds }) => {
    const item = exercises.get(id);
    return '<li class="warmup-row">' + photo(item, { className: 'warmup-photo', lazy }) +
      '<div><span class="tag">' + safe(item.pulseRaiser ? 'Raise your heart rate' : item.muscle) + '</span><h3>' + safe(item.name) + '</h3>' +
      warmupGuide(item, amount, seconds) +
      (item.pulseRaiser ? '<p>Start easy and gradually pick up the pace before moving on.</p>' : '') + '</div></li>';
  }).join('') + '</ol>';
}
function warmupPage(workout) {
  const warmup = workout.review.warmup;
  return title(labels[workout.kind] + ' warm-up', 'Your session has started. Complete the warm-up at your own pace.',
    button('End workout', 'discard-active', 'stop', 'end-workout')) +
    '<section class="panel session-panel warmup-session"><div class="session-header"><div><h2>Your warm-up</h2><p>' +
    warmup.exercises.length + ' movements · ' + minutesSeconds(warmup.seconds) + ' estimated</p></div></div>' +
    warmupList(warmup) +
    '<footer>' + button('Complete warm-up', 'complete-warmup', 'check', 'primary') + '</footer></section>';
}
function minutesSeconds(totalSeconds) {
  return Math.floor(totalSeconds / 60) + ':' + String(totalSeconds % 60).padStart(2, '0');
}
function restFill(remainingMs, totalSeconds) {
  return Math.min(100, Math.max(0, remainingMs / (totalSeconds * 10))) + '%';
}
function restIsEnding(seconds) {
  return seconds > 0 && seconds <= 10;
}
function restTitle(ending) {
  return ending ? 'Get ready for the next set' : 'Rest between sets';
}
function trainingHeader(workout, exerciseNumber) {
  const steps = [
    ['Exercise', 'dumbbell', exerciseNumber, workout.plan.length],
    ['Set', 'layers', workout.next.set, workout.next.sets],
  ];
  const progress = steps.map(([label, symbol, current, total]) =>
    '<div class="training-step"><dt>' + icon(symbol, 17) + ' ' + label + '</dt><dd><strong>' +
    current + '</strong> of ' + total + '</dd></div>').join('');
  return '<header class="training-header"><div class="training-heading"><h1>' + labels[workout.kind] + '</h1>' +
    button('End workout', 'discard-active', 'stop', 'end-workout') + '</div>' +
    '<dl class="training-steps" aria-label="Workout progress">' + progress + '</dl></header>';
}
function training(workout) {
  const next = workout.next;
  const item = exercises.get(next.id);
  const key = workout.id + '/' + workout.sets.length;
  if (activeKey !== key) {
    activeKey = key;
    activeValues = { kg: workout.prefill?.kg ?? 0, reps: workout.prefill?.reps ?? next.reps };
  }
  const remainingRest = Math.max(0, (workout.rest_until ?? 0) - Date.now());
  const rest = Math.ceil(remainingRest / 1000);
  const restEnding = restIsEnding(rest);
  const exerciseIndex = workout.plan.findIndex(slot => slot.id === next.id);
  const weight = item.gear.includes('Bodyweight') ? '' :
    '<div class="weight-control"><div class="control-label">Weight</div><div class="weight-value"><strong id="weight-val">' +
    activeValues.kg.toFixed(1) + '</strong><span> kg</span></div><div class="ruler-wrap"><div class="ruler" id="ruler" role="slider" tabindex="0" aria-label="Weight in kilograms" aria-valuemin="0" aria-valuemax="300" aria-valuenow="' +
    activeValues.kg + '"><div class="ruler-track">' +
    Array.from({ length: 601 }, (_, i) => '<span class="tick ' + (i % 10 === 0 ? ' major' : i % 2 === 0 ? ' medium' : '') +
      '">' + (i % 10 === 0 ? '<small>' + i / 2 + '</small>' : '') + '</span>').join('') +
    '</div></div><span class="ruler-marker"></span></div></div>';
  return trainingHeader(workout, exerciseIndex + 1) +
    '<section class="panel session-panel workout-active"><progress aria-label="Sets completed" value="' + workout.sets.length + '" max="' +
    workout.totalSets + '"></progress><div class="active-exercise"><div class="active-exercise-copy"><div class="eyebrow">' +
    safe(item.muscle) + '</div><h2>' + safe(item.name) + '</h2><p>' + safe(item.pattern) + ' · ' + safe(item.gear.join(' + ')) +
    '</p>' + (item.instruction ? '<p>' + safe(item.instruction) + '</p>' : '') +
    '<p class="previous">' + (workout.previous ? 'Last session · ' + (workout.previous.kg ? workout.previous.kg + ' kg × ' : '') +
    workout.previous.reps + (item.timed ? ' sec' : ' reps') : 'First session for this exercise') + '</p></div>' +
    photo(item, { className: 'active-photo', lazy: false }) + '</div>' +
    '<section id="rest-banner" class="rest-banner' + (restEnding ? ' rest-ending' : '') + '" aria-labelledby="rest-title" ' + (rest ? '' : 'hidden') +
    '><div class="rest-ring" style="--rest-fill:' + restFill(remainingRest, data.settings.rest) +
    '"><strong id="rest-count" role="timer" aria-label="Rest time remaining">' + minutesSeconds(rest) +
    '</strong></div><div class="rest-copy"><h3 id="rest-title" aria-live="polite">' + restTitle(restEnding) + '</h3><p>Next up <span>' + safe(item.name) +
    '</span></p></div>' + button('Skip rest', 'skip-rest', null, 'secondary compact') + '</section>' +
    '<div class="set-actions">' + button('Complete set', 'complete', 'check', 'primary complete', rest ? 'disabled' : '') +
    button('Workout microphone', 'toggle-voice', 'mic', 'secondary icon-only workout-mic', 'aria-pressed="false" aria-describedby="voice-status"') +
    '</div><p id="voice-status" class="voice-status hint" role="status"></p>' +
    '<div class="set-controls">' + weight + '<div class="rep-control"><span class="control-label">' + (item.timed ? 'Duration' : 'Repetitions') +
    '</span><div class="stepper">' + button('Decrease', 'rep-minus', 'minus', 'secondary icon-only') +
    '<strong id="rep-val">' + activeValues.reps + (item.timed ? 's' : '') + '</strong>' +
    button('Increase', 'rep-plus', 'plus', 'secondary icon-only') + '</div><p class="hint">Target ' +
    next.reps + (item.timed ? ' sec' : ' reps') + '</p></div></div></section>';
}
function setTrainingWeight(ruler, value) {
  activeValues.kg = Math.max(0, Math.min(300, value));
  document.querySelector('#weight-val').textContent = activeValues.kg.toFixed(1);
  ruler.setAttribute('aria-valuenow', String(activeValues.kg));
}
function setTrainingReps(value, timed) {
  activeValues.reps = Math.min(timed ? 600 : 100, Math.max(1, value));
  document.querySelector('#rep-val').textContent = activeValues.reps + (timed ? 's' : '');
}
function wireTraining() {
  updateVoiceStatus(voiceStatus);
  const ruler = document.querySelector('#ruler');
  if (ruler) {
    ruler.scrollLeft = activeValues.kg * 2 * stepWidth;
    ruler.addEventListener('scroll', () => {
      if (ruler.isConnected) setTrainingWeight(ruler, Math.round(ruler.scrollLeft / stepWidth) / 2);
    }, { passive: true });
    ruler.addEventListener('keydown', event => {
      const delta = { ArrowLeft: -.5, ArrowDown: -.5, ArrowRight: .5, ArrowUp: .5, PageDown: -5, PageUp: 5 }[event.key];
      if (delta === undefined && !['Home','End'].includes(event.key)) return;
      event.preventDefault();
      setTrainingWeight(ruler, event.key === 'Home' ? 0 : event.key === 'End' ? 300 : activeValues.kg + delta);
      ruler.scrollLeft = activeValues.kg * 2 * stepWidth;
    });
    let drag;
    ruler.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      drag = { x: event.clientX, left: ruler.scrollLeft };
      ruler.setPointerCapture(event.pointerId);
      ruler.classList.add('dragging');
    });
    ruler.addEventListener('pointermove', event => {
      if (drag) ruler.scrollLeft = drag.left + drag.x - event.clientX;
    });
    ruler.addEventListener('lostpointercapture', () => {
      drag = null;
      ruler.classList.remove('dragging');
      ruler.scrollLeft = Math.round(ruler.scrollLeft / stepWidth) * stepWidth;
    });
  }
  const restBanner = document.querySelector('#rest-banner');
  if (!restBanner.hidden) {
    const ring = restBanner.querySelector('.rest-ring');
    const countdown = restBanner.querySelector('#rest-count');
    const title = restBanner.querySelector('#rest-title');
    timer = setInterval(() => {
      const remaining = Math.max(0, data.pending.rest_until - Date.now());
      const seconds = Math.ceil(remaining / 1000);
      const display = minutesSeconds(seconds);
      if (countdown.textContent !== display) countdown.textContent = display;
      ring.style.setProperty('--rest-fill', restFill(remaining, data.settings.rest));
      const ending = restIsEnding(seconds);
      restBanner.classList.toggle('rest-ending', ending);
      if (!seconds) {
        clearInterval(timer);
        restBanner.hidden = true;
        document.querySelector('[data-action=complete]').disabled = false;
        restAlarm.check();
        return;
      }
      const titleText = restTitle(ending);
      if (title.textContent !== titleText) title.textContent = titleText;
    }, 100);
  }
}
function updateVoiceStatus(message) {
  voiceStatus = message;
  const control = app.querySelector('[data-action="toggle-voice"]');
  if (!control) return;
  control.setAttribute('aria-pressed', String(Boolean(voiceWorkout)));
  const status = app.querySelector('#voice-status');
  if (status.textContent !== message) status.textContent = message;
}
function cancelVoiceCapture() {
  if (!voiceCapture || voiceCapture.cancelled) return;
  const capture = voiceCapture;
  capture.cancelled = true;
  clearTimeout(capture.timeout);
  // Some browsers can lose the end event when audio capture is interrupted.
  capture.timeout = setTimeout(() => {
    if (voiceCapture !== capture) return;
    voiceCapture = undefined;
    resumeWorkoutVoice(capture.retryDelay);
  }, 750);
  try { capture.recognition.abort(); } catch { /* Treat an already closed capture as cancelled. */ }
}
function stopWorkoutVoice(message = '') {
  voiceWorkout = undefined;
  clearTimeout(voiceRestart);
  cancelVoiceCapture();
  stopVoiceFeedback();
  updateVoiceStatus(message);
}
function resumeWorkoutVoice(delay = 250) {
  if (voiceCapture || busy || restAlarm.playing || document.hidden || dialog.open || view !== 'home') return;
  if (voiceFeedback) {
    if (!voiceFeedback.utterance) playVoiceFeedback(voiceFeedback);
    return;
  }
  if (!voiceWorkout) return;
  clearTimeout(voiceRestart);
  voiceRestart = setTimeout(startVoiceCapture, delay);
}
function confirmWorkoutCommand(message) {
  notify(message);
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  stopVoiceFeedback();
  voiceFeedback = { message };
  cancelVoiceCapture();
  resumeWorkoutVoice();
}
function playVoiceFeedback(feedback) {
  function finish() {
    if (voiceFeedback !== feedback) return;
    clearTimeout(feedback.timeout);
    voiceFeedback = undefined;
    resumeWorkoutVoice();
  }
  try {
    const utterance = new window.SpeechSynthesisUtterance(feedback.message);
    utterance.lang = 'en-US';
    utterance.onend = utterance.onerror = finish;
    feedback.utterance = utterance;
    // A speech engine can stall without emitting an end or error event.
    feedback.timeout = setTimeout(() => {
      stopVoiceFeedback();
      resumeWorkoutVoice();
    }, 10000);
    window.speechSynthesis.speak(utterance);
  } catch {
    finish();
  }
}
function stopVoiceFeedback() {
  const feedback = voiceFeedback;
  voiceFeedback = undefined;
  if (!feedback?.utterance) return;
  clearTimeout(feedback.timeout);
  window.speechSynthesis.cancel();
}
const spokenQuantity = (value, unit) => value + ' ' + unit + (value === 1 ? '' : 's');
function applyWorkoutCommand(transcripts, workout) {
  const exercise = exercises.get(workout.next.id);
  const command = resolveWorkoutCommand(transcripts, exercise.timed);
  if (!command) {
    const transcript = transcripts[0]?.trim() || '';
    const heard = transcript.length > 150 ? transcript.slice(0, 150) + '…' : transcript;
    const examples = exercise.timed ? '“complete” or “30 seconds”' : '“complete” or “eight reps”';
    return notify((heard ? 'Heard “' + heard + '”. ' : '') + 'Try ' + examples + '.');
  }
  const complete = app.querySelector('[data-action="complete"]');
  if (command.complete && (complete.disabled || workout.rest_until > Date.now())) {
    return notify('Finish or skip the rest timer first.');
  }
  const ruler = app.querySelector('#ruler');
  if (command.kg !== undefined && (!ruler || !Number.isInteger(command.kg * 2) || command.kg > 300)) {
    return notify(ruler ? 'Use half-kilo steps from 0 to 300 kg, like “30 and a half kilos.”' : 'This exercise has no weight setting.');
  }
  const reps = command.reps ?? command.seconds;
  if (reps !== undefined && (!Number.isInteger(reps) || reps < 1 ||
      (exercise.timed ? command.seconds === undefined || reps > 600 : command.reps === undefined || reps > 100))) {
    return notify(exercise.timed ? 'Say a duration from 1 to 600 seconds.' : 'Say a rep count from 1 to 100.');
  }
  if (command.kg !== undefined) {
    setTrainingWeight(ruler, command.kg);
    ruler.scrollLeft = command.kg * 2 * stepWidth;
  }
  if (reps !== undefined) setTrainingReps(reps, exercise.timed);
  if (command.complete) {
    void runWorkoutAction(complete, workout, true);
    return;
  }
  const updates = [];
  if (command.kg !== undefined) updates.push('Weight set to ' + spokenQuantity(activeValues.kg, 'kilogram') + '.');
  if (command.reps !== undefined) updates.push('Reps set to ' + activeValues.reps + '.');
  if (command.seconds !== undefined) updates.push('Duration set to ' + spokenQuantity(activeValues.reps, 'second') + '.');
  confirmWorkoutCommand(updates.join(' '));
}
function startVoiceCapture() {
  const workout = data?.pending;
  if (!voiceWorkout || voiceCapture || voiceFeedback || busy || restAlarm.playing ||
      !workout?.started || workout.id !== voiceWorkout || document.hidden || dialog.open || view !== 'home') return;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  try {
    const recognition = new Recognition();
    const capture = { recognition, cancelled: false };
    voiceCapture = capture;
    const setKey = activeKey;
    let started = false;
    let heard = false;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 3;
    recognition.onstart = () => {
      if (capture.cancelled) return;
      started = true;
      updateVoiceStatus('');
    };
    recognition.onresult = event => {
      const result = event.results[event.resultIndex];
      if (capture.cancelled || heard || !result?.isFinal) return;
      heard = true;
      if (!busy && !document.hidden && !dialog.open && setKey === activeKey && view === 'home') {
        applyWorkoutCommand(Array.from(result, alternative => alternative.transcript), data.pending);
      }
    };
    recognition.onerror = event => {
      if (capture.cancelled) return;
      if (['no-speech', 'aborted', 'network'].includes(event.error)) {
        capture.retryDelay = 1000;
        cancelVoiceCapture();
        return;
      }
      const denied = ['not-allowed', 'service-not-allowed'].includes(event.error);
      stopWorkoutVoice(denied ? 'Allow microphone and speech recognition access, then tap the mic again.' :
        'Voice recognition stopped. Tap the mic to try again.');
    };
    recognition.onend = () => {
      if (voiceCapture !== capture) return;
      clearTimeout(capture.timeout);
      voiceCapture = undefined;
      if (!capture.cancelled && !heard && !started) {
        stopWorkoutVoice('Voice recognition could not start. Tap the mic to try again.');
      } else resumeWorkoutVoice(capture.retryDelay);
    };
    recognition.start();
    if (voiceCapture === capture && !capture.cancelled) {
      capture.timeout = setTimeout(() => {
        if (started) cancelVoiceCapture();
        else stopWorkoutVoice('Voice recognition could not start. Tap the mic to try again.');
      }, 30000);
    }
  } catch {
    voiceCapture = undefined;
    stopWorkoutVoice('Voice recognition could not start. Tap the mic to try again.');
  }
}
function libraryGrid() {
  const used = data.progress.rotation;
  const excluded = new Set(data.settings.excluded);
  const covered = new Set(Object.values(used).flatMap(scope => scope.used));
  const cards = strengthData?.cards;
  const query = filters.search.trim().toLowerCase();
  const items = library.filter(item => {
    if (Boolean(item.deleted) !== (filters.routine === 'deleted')) return false;
    if (filters.exerciseMode && Boolean(item.warmup) !== (filters.exerciseMode === 'warmup')) return false;
    const searchable = [item.name, item.muscle, item.pattern, ...item.gear].join(' ').toLowerCase();
    return (!query || searchable.includes(query)) && (!filters.equipment || item.gear.includes(filters.equipment)) &&
      (!filters.region || item.region === filters.region) &&
      (!['included', 'excluded'].includes(filters.routine) || excluded.has(item.id) === (filters.routine === 'excluded'));
  });
  if (cards && filters.sort) items.sort((a, b) => {
    const first = cards[a.id];
    const second = cards[b.id];
    if (filters.sort === 'recent') return (second?.lastPerformed ?? 0) - (first?.lastPerformed ?? 0);
    if (first?.change == null) return second?.change == null ? 0 : 1;
    if (second?.change == null) return -1;
    return filters.sort === 'highest' ? second.change - first.change : first.change - second.change;
  });
  return '<p class="result-count">' + items.length + ' exercise' + (items.length === 1 ? '' : 's') + '</p><div class="library-grid">' +
    items.map(item => {
      const omitted = excluded.has(item.id);
      const label = omitted ? 'Restore' : 'Exclude';
      return '<article class="panel library-card' + (item.warmup ? ' warmup-card' : '') + '">' + photo(item) + '<div class="library-card-body"><span class="tag">' +
        safe(item.muscle) + '</span><h2>' +
        safe(item.name) + '</h2>' + (item.warmup ? warmupGuide(item) :
          '<p>' + safe(item.pattern) + ' · ' + safe(item.gear.join(' + ')) + '</p>') +
        (covered.has(item.id) ? '<small class="covered">' + icon('check', 14) + ' Completed this cycle</small>' : '') +
        (item.warmup ? '' : exerciseStrength(cards?.[item.id])) + '<div class="library-card-actions">' +
        (item.deleted ? button('Restore', 'restore-exercise', 'plus', 'secondary compact',
          'data-id="' + safe(item.id) + '" aria-label="Restore ' + safe(item.name) + ' to library"') :
          button(label + (omitted ? '<small class="routine-status">Excluded</small>' : ''),
            'exercise-preference', omitted ? 'plus' : 'minus', 'secondary compact routine-button' + (omitted ? ' is-excluded' : ''),
            'data-exercise-id="' + safe(item.id) + '" data-excluded="' + !omitted + '" aria-label="' +
            label + ' ' + safe(item.name) + (omitted ? ' to your routine, currently excluded' : ' from your routine') + '"') +
          '<button type="button" class="button subtle icon-only library-delete" data-action="confirm-delete-exercise" data-id="' +
          safe(item.id) + '" aria-label="Delete ' + safe(item.name) + '" title="Delete exercise">' + icon('trash', 17) + '</button>') +
        '</div></div></article>';
    }).join('') + '</div>' + (items.length ? '' : '<div class="panel empty">No exercises match these filters.</div>');
}
const option = (value, text, current) => '<option value="' + safe(value) + '"' + (value === current ? ' selected' : '') + '>' + safe(text) + '</option>';
function libraryPage() {
  return title('Exercise Library', 'See your strength progress and manage which exercises appear in future workouts.',
    button('Add exercise', 'add-exercise', 'plus')) +
    '<div class="filters"><label class="search-field">' + icon('search') +
    '<input id="search" type="search" aria-label="Search exercises" placeholder="Search exercises" value="' + safe(filters.search) + '"></label>' +
    '<select id="exerciseMode" aria-label="Exercise type">' + option('', 'All exercise types', filters.exerciseMode) +
    option('workout', 'Working exercises', filters.exerciseMode) + option('warmup', 'Warm-up', filters.exerciseMode) + '</select>' +
    '<select id="region" aria-label="Body region">' + option('', 'All body regions', filters.region) +
    ['upper','lower','full','core'].map(region => option(region, labels[region] || 'Core', filters.region)).join('') + '</select>' +
    '<select id="equipment" aria-label="Equipment">' + option('', 'All equipment', filters.equipment) +
    gearOptions.map(gear => option(gear, gear, filters.equipment)).join('') + '</select><select id="routine" aria-label="Workout inclusion">' +
    option('', 'All routine statuses', filters.routine) + option('included', 'Included', filters.routine) +
    option('excluded', 'Excluded', filters.routine) + option('deleted', 'Deleted', filters.routine) +
    '</select><select id="sort" aria-label="Sort exercises">' +
    option('', 'Catalog order', filters.sort) + option('highest', 'Highest improvement', filters.sort) +
    option('lowest', 'Lowest improvement', filters.sort) + option('recent', 'Recently performed', filters.sort) +
    '</select></div><div id="library-strength-status">' + (strengthError ? strengthStatus() : '') +
    '</div><div id="library-results">' + libraryGrid() + '</div>';
}
async function loadExerciseLibrary() {
  const result = await api('exercise-library');
  library = result.items;
  exercises = new Map(library.map(item => [item.id, item]));
  gearOptions = result.equipment;
  exerciseTypes = result.types;
  exerciseAiConfigured = result.aiConfigured;
}
async function refreshExerciseLibrary() {
  [data] = await Promise.all([api('overview'), loadExerciseLibrary()]);
  clearStrength();
  render();
}
async function readExercisePhoto(file) {
  if (file.size > 15 * 1024 * 1024) throw new Error('Choose an image smaller than 15 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1536 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', .86).split(',')[1];
  } finally { bitmap.close(); }
}
function showExerciseForm() {
  const categories = exerciseTypes.map(type => option(type.id, type.pattern + ' · ' + type.muscle, '')).join('');
  const choices = gearOptions.map(item => '<label><input type="checkbox" name="gear" value="' +
    safe(item) + '"> ' + safe(item) + '</label>').join('');
  showDialog('Add exercise', '<form id="add-exercise-form" class="exercise-form"><fieldset class="exercise-form-fields">' +
    '<label for="new-exercise-name">Exercise name<input id="new-exercise-name" name="name" required minlength="2" maxlength="80" ' +
    'placeholder="e.g. Kettlebell Goblet Squat" autofocus></label>' +
    '<div class="exercise-draft-row"><button type="button" class="button secondary compact" id="exercise-draft"' +
    (exerciseAiConfigured ? '' : ' disabled aria-describedby="exercise-ai-hint"') + '>Fill with AI</button>' +
    '<p id="exercise-ai-hint" class="hint">' + (exerciseAiConfigured ? 'Enter a name to draft the details and photo.' :
      'Set OPENAI_API_KEY on the server to use AI.') + '</p></div>' +
    '<div class="exercise-form-pair"><label for="new-exercise-type">Movement and muscle<select id="new-exercise-type" name="classification" required>' +
    option('', 'Select a category', '') + categories + '</select></label>' +
    '<label for="new-exercise-tracking">Track sets by<select id="new-exercise-tracking" name="tracking" required>' +
    option('', 'Select tracking', '') + option('reps', 'Repetitions', '') + option('time', 'Seconds', '') + '</select></label></div>' +
    '<fieldset class="exercise-equipment"><legend>Required equipment</legend><div>' + choices + '</div></fieldset>' +
    '<label for="new-exercise-cue">Form cue <small>(optional)</small><input id="new-exercise-cue" name="instruction" maxlength="220"></label>' +
    '<label for="new-exercise-photo"><span class="exercise-photo-label">Exercise photo</span><input id="new-exercise-photo" name="photo" type="file" ' +
    'accept="image/jpeg,image/png,image/webp" required></label>' +
    '<img class="exercise-draft-photo" alt="Exercise photo preview" hidden></fieldset>' +
    '<div class="exercise-form-footer"><p class="exercise-form-message" role="status"></p><div class="dialog-actions">' +
    button('Cancel', 'close', null, 'secondary') + '<button class="button primary" type="submit">Add to library</button></div></div></form>',
  'exercise-form-dialog');
  const form = dialog.querySelector('#add-exercise-form');
  const fields = form.querySelector('.exercise-form-fields');
  const draftButton = form.querySelector('#exercise-draft');
  const submit = form.querySelector('[type="submit"]');
  const status = form.querySelector('.exercise-form-message');
  const preview = form.querySelector('.exercise-draft-photo');
  const name = form.elements.namedItem('name');
  const photoField = form.elements.photo;
  const photoLabel = form.querySelector('.exercise-photo-label');
  const stillOpen = () => dialog.open && form.isConnected;
  let image;
  let readingPhoto = false;
  const setImage = value => {
    image = value;
    photoField.required = !image;
    photoLabel.textContent = image ? 'Replace exercise photo (optional)' : 'Exercise photo';
    preview.hidden = !image;
    if (image) preview.src = 'data:image/jpeg;base64,' + image;
    else preview.removeAttribute('src');
  };
  const setWorking = working => {
    fields.disabled = submit.disabled = working;
    form.setAttribute('aria-busy', String(working));
  };
  photoField.addEventListener('change', async () => {
    const file = photoField.files[0];
    if (!file) return;
    readingPhoto = true;
    photoField.disabled = submit.disabled = draftButton.disabled = true;
    try {
      setImage(await readExercisePhoto(file));
      status.textContent = '';
    } catch (error) {
      photoField.value = '';
      status.textContent = error instanceof DOMException ? 'Choose a readable JPEG, PNG or WebP photo.' : error.message;
    } finally {
      readingPhoto = false;
      photoField.disabled = submit.disabled = false;
      draftButton.disabled = !exerciseAiConfigured;
    }
  });
  draftButton.addEventListener('click', async () => {
    if (readingPhoto || !name.reportValidity()) return;
    const exerciseName = name.value;
    setWorking(true);
    status.textContent = 'Generating an exercise draft and photo…';
    try {
      const draft = await api('exercise-draft', { name: exerciseName });
      if (!stillOpen()) return;
      name.value = draft.name;
      form.elements.classification.value = draft.classification;
      form.elements.tracking.value = draft.timed ? 'time' : 'reps';
      form.elements.instruction.value = draft.instruction;
      for (const field of form.querySelectorAll('[name="gear"]')) field.checked = draft.gear.includes(field.value);
      if (draft.image) {
        photoField.value = '';
        setImage(draft.image);
      }
      status.textContent = draft.image ? 'Review the details and photo before adding.' :
        draft.imageError + (image ? ' Your selected photo is ready.' : ' You can upload a photo.');
    } catch (error) {
      if (stillOpen()) status.textContent = error.message;
    } finally { setWorking(false); }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (fields.disabled || readingPhoto) return;
    const input = new FormData(form);
    if (!input.getAll('gear').length || !image) {
      status.textContent = 'Choose the required equipment and an exercise photo.';
      return;
    }
    setWorking(true);
    status.textContent = 'Saving exercise…';
    try {
      await api('add-exercise', {
        name: input.get('name'), classification: input.get('classification'), gear: input.getAll('gear'),
        timed: input.get('tracking') === 'time', instruction: input.get('instruction'), image,
      });
      filters = { search: name.value.trim().replace(/\s+/g, ' '), equipment: '', region: '', routine: '', sort: '' };
      if (stillOpen()) dialog.close();
      await refreshExerciseLibrary();
      document.querySelector('#search')?.focus({ preventScroll: true });
      notify('Exercise added to your library.');
    } catch (error) {
      if (stillOpen()) status.textContent = error.message;
      else notify(error.message);
    } finally { setWorking(false); }
  });
  name.focus();
}
const strengthNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const strengthDay = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });
const strengthDayWithYear = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric',
});
const strengthLabels = { overall: 'Overall Strength', upper: 'Upper Body', lower: 'Lower Body' };
const strengthRanges = { all: 'All time', '30d': '30 days', '90d': '90 days', '1y': '1 year' };
const strengthMethods = { estimate: 'Estimated max', matched: 'Matched reps', reps: 'Unweighted reps', hold: 'Hold time' };
const changeTone = value => value > 0 ? 'gain' : value < 0 ? 'loss' : 'steady';
const changeText = value => value == null ? '—' : (value > 0 ? '+' : '') + (value || 0).toFixed(1) + '%';
const dayTimestamp = day => Date.parse(day + 'T00:00:00Z');
const chartY = (value, min, max) => 3 + 94 * (max - value) / (max - min);

function sparkline(points) {
  if (points.length < 2) return '';
  const values = points.map(([, change]) => change);
  const min = Math.min(-1, ...values);
  const max = Math.max(1, ...values);
  const first = points[0][0];
  const span = points.at(-1)[0] - first;
  const y = value => 4 + (max - value) / (max - min) * 38;
  const path = points.map(([time, value], index) =>
    (2 + 96 * (span ? (time - first) / span : index / (points.length - 1))).toFixed(2) + ',' + y(value).toFixed(2)).join(' ');
  return '<svg class="strength-sparkline" viewBox="0 0 100 46" preserveAspectRatio="none" aria-hidden="true">' +
    '<line x1="2" x2="98" y1="' + y(0) + '" y2="' + y(0) + '" vector-effect="non-scaling-stroke"/>' +
    '<polyline points="' + path + '" vector-effect="non-scaling-stroke"/></svg>';
}

function exerciseStrength(card) {
  const start = '<div class="exercise-strength"><div class="exercise-strength-heading"><span>Strength progress</span>';
  if (!strengthData || !card) {
    const status = strengthData ? 'Not performed yet' : strengthError ? 'Progress unavailable' : 'Loading progress…';
    return start + '</div><p class="exercise-strength-status">' + status + '</p></div>';
  }
  const { method, first, current, change, points } = card;
  const comparison = change != null;
  const pair = (initial, latest, unit) => strengthNumber.format(initial) +
    (comparison ? ' → ' + strengthNumber.format(latest) : '') + ' ' + unit;
  const effort = pair(first.reps, current.reps, method === 'hold' ? 'sec' : 'reps');
  const loaded = first.kg > 0;
  const title = comparison ? 'Initial to current comparable working set' : 'Initial working set';
  return start + (comparison ? '<strong class="strength-change ' + changeTone(change) + '">' + changeText(change) + '</strong>' : '') +
    '</div><div class="exercise-strength-set" title="' + title + '">' +
    '<strong aria-label="' + title + ' ' + (loaded ? pair(first.kg, current.kg, 'kg') : effort) + '">' +
    (loaded ? pair(first.kg, current.kg, 'kg') : effort) + '</strong>' +
    '<small>' + (comparison ? (loaded ? effort + ' · ' : '') + strengthMethods[method] : 'Baseline established') + '</small>' +
    (current.finished < card.lastPerformed ? '<small>Last comparable set ' + workoutDate.format(current.finished) + '</small>' : '') +
    '</div><div class="strength-change ' + changeTone(change) + '">' + sparkline(points) + '</div></div>';
}

function strengthStatus() {
  return strengthError
    ? '<div class="strength-load empty" role="status"><span>Strength progress is unavailable.</span>' +
      button('Retry', 'retry-strength', null, 'secondary compact') + '</div>'
    : '<p class="empty" role="status">Loading strength progression…</p>';
}

function strengthReading(point) {
  return '<strong>' + strengthDayWithYear.format(dayTimestamp(point.day)) + '</strong>' +
    Object.entries(strengthLabels).map(([scope, name]) => '<span><i class="series-key ' + scope +
      '" aria-hidden="true"></i>' + name + ' <b>' + changeText(point[scope]) + '</b></span>').join('');
}

function strengthChart(points) {
  const timestamps = points.map(point => dayTimestamp(point.day));
  const span = timestamps.at(-1) - timestamps[0];
  const x = index => span ? 2 + 96 * (timestamps[index] - timestamps[0]) / span : 50;
  const values = points.flatMap(point => Object.keys(strengthLabels).map(scope => point[scope] ?? 0));
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  const interval = Math.max(1, (high - low) / 4);
  const scale = 10 ** Math.floor(Math.log10(interval));
  const step = [1, 2, 5, 10].find(size => size * scale >= interval) * scale;
  const min = low === high ? -step : Math.floor(low / step) * step;
  const max = low === high ? step : Math.ceil(high / step) * step;
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, index) => min + index * step);
  const y = value => chartY(value, min, max);
  const selected = strengthIndex ?? points.length - 1;
  const path = Object.keys(strengthLabels).map(scope => {
    const coordinates = points.flatMap((point, index) => point[scope] == null ? [] : [[x(index), y(point[scope])]]);
    if (!coordinates.length) return '';
    return '<polyline class="' + scope + '" points="' + coordinates.map(pair => pair.join(',')).join(' ') +
      '" vector-effect="non-scaling-stroke"/>';
  }).join('');
  const dateCount = points.length === 1 ? 1 : span >= 2 * 86400000 ? 3 : 2;
  const showYear = points[0].day.slice(0, 4) !== points.at(-1).day.slice(0, 4);
  const dateLabels = Array.from({ length: dateCount }, (_, index) => {
    const fraction = dateCount === 1 ? .5 : index / (dateCount - 1);
    const time = timestamps[0] + Math.round(span / 86400000 * fraction) * 86400000;
    return '<span style="--x:' + (2 + 96 * fraction) + '%">' +
      (showYear ? strengthDayWithYear : strengthDay).format(time) + '</span>';
  }).join('');
  return '<div class="strength-chart"><div class="strength-axis" aria-hidden="true">' +
    ticks.map(tick => '<span style="--y:' + y(tick) + '%">' + strengthNumber.format(tick) + '%</span>').join('') +
    '</div><div class="strength-plot" tabindex="0" role="group" aria-label="Strength progression by date. Use arrow keys to explore."' +
    ' data-min="' + min + '" data-max="' + max + '" style="--cursor:' + x(selected) +
    '%"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
    ticks.map(tick => '<line class="' + (tick === 0 ? 'baseline' : '') + '" x1="0" x2="100" y1="' + y(tick) +
      '" y2="' + y(tick) + '" vector-effect="non-scaling-stroke"/>').join('') +
    path + '</svg><span class="strength-cursor" aria-hidden="true"></span>' +
    Object.keys(strengthLabels).map(scope => '<i class="strength-marker ' + scope + '"' +
      (points[selected][scope] == null ? ' hidden' : ' style="--y:' + y(points[selected][scope]) + '%"') + '></i>').join('') +
    '</div><div class="strength-dates" aria-hidden="true">' + dateLabels + '</div></div>' +
    '<div class="strength-reading" aria-live="polite">' + strengthReading(points[selected]) + '</div>';
}

function selectStrengthPoint(plot, points, index) {
  if ((strengthIndex ?? points.length - 1) === index) return;
  strengthIndex = index;
  const point = points[index];
  const first = dayTimestamp(points[0].day);
  const span = dayTimestamp(points.at(-1).day) - first;
  const x = span ? 2 + 96 * (dayTimestamp(point.day) - first) / span : 50;
  plot.style.setProperty('--cursor', x + '%');
  for (const scope of Object.keys(strengthLabels)) {
    const marker = plot.querySelector('.strength-marker.' + scope);
    marker.hidden = point[scope] == null;
    if (!marker.hidden) marker.style.setProperty('--y', chartY(point[scope], Number(plot.dataset.min), Number(plot.dataset.max)) + '%');
  }
  plot.closest('.strength-chart').nextElementSibling.innerHTML = strengthReading(point);
}

function selectStrengthDate(event) {
  const plot = event.target.closest('.strength-plot');
  if (!plot) return;
  const points = strengthData.ranges[strengthRange].points;
  const { left, width } = plot.getBoundingClientRect();
  const first = dayTimestamp(points[0].day);
  const span = dayTimestamp(points.at(-1).day) - first;
  const time = first + ((event.clientX - left) / width - .02) / .96 * span;
  let nearest = 0;
  for (let i = 1; i < points.length; i++) {
    if (Math.abs(dayTimestamp(points[i].day) - time) < Math.abs(dayTimestamp(points[nearest].day) - time)) nearest = i;
  }
  selectStrengthPoint(plot, points, nearest);
}

function strengthContent() {
  if (!strengthData) return strengthStatus();
  const { points, counts, improved, latest } = strengthData.ranges[strengthRange];
  if (!latest) {
    const performed = Object.keys(strengthData.cards).length > 0;
    const message = !performed ? 'Complete workouts to establish your strength baselines.' : strengthRange === 'all'
      ? 'Log another comparable workout to start seeing your strength progression.'
      : 'No comparable workouts in this range. Try a longer range.';
    return '<p class="empty" role="status">' + message + '</p>';
  }
  return '<div class="strength-headline"><strong class="strength-change ' + changeTone(latest.overall) + '">' +
    changeText(latest.overall) + '</strong><span>Average change from baseline</span></div>' +
    strengthChart(points) + '<dl class="strength-stats">' +
    ['upper', 'lower'].map(scope => '<div><dt>' + strengthLabels[scope] + '</dt><dd class="strength-change ' +
      changeTone(latest[scope]) + '">' + changeText(latest[scope]) + '</dd></div>').join('') +
    '<div><dt>Exercises improved</dt><dd>' + improved + ' / ' + counts.overall + '</dd></div></dl>' +
    '<details class="strength-method"><summary>How strength is measured</summary>' +
    '<p>Each exercise contributes equally. The baseline is the last comparable workout before the range, or the first within it. ' +
    'The chart uses the same exercises throughout the range and carries their last measured change between workouts. ' +
    'An exercise begins contributing changes when it has a repeat measurement. Core exercises count toward Overall Strength.</p>' +
    '<p>We compare the best set per workout using an estimated max for loaded sets of 1–12 reps. ' +
    'Higher-rep sets are compared at the same rep count, unweighted sets by reps, and timed holds at the same load.</p></details>';
}

function progressPage() {
  const { records } = data.progress;
  const prs = records.map(record => {
    const exercise = exercises.get(record.exercise);
    return '<div class="record"><span><strong>' + safe(exercise.name) + '</strong><small>' +
      dateShort(record.day) +
      '</small></span><strong>' + (record.kg ? record.kg + ' kg × ' : '') + record.reps + (exercise.timed ? 's' : ' reps') + '</strong></div>';
  }).join('');
  return title('Progress', 'Track strength gains and personal records.') +
    '<div class="dashboard"><div class="dashboard-main"><section class="panel widget progression"><div class="widget-title"><span class="icon-box">' +
    icon('progress') + '</span><h2>Overall strength progression</h2></div>' +
    '<div class="strength-ranges" role="group" aria-label="Strength progression time range">' +
    Object.entries(strengthRanges).map(([range, label]) => '<button type="button" data-action="strength-range" data-range="' +
      range + '" aria-pressed="' + (range === strengthRange) + '">' + label + '</button>').join('') +
    '</div><div id="strength-content">' + strengthContent() + '</div>' +
    '</section></div><aside class="dashboard-side">' + rotationCard() +
    '<section class="panel widget"><div class="widget-title"><span class="icon-box">' + icon('trophy') +
    '</span><h2>Personal records</h2></div>' + (prs || '<div class="empty">Log a workout to set your first baseline.</div>') +
    '</section></aside></div>';
}
function settingsSection(heading, symbol, content) {
  return '<section class="panel settings-section"><div class="settings-section-title"><span class="icon-box">' +
    icon(symbol, 20) + '</span><h2>' + heading + '</h2></div>' + content + '</section>';
}
function settingsSelect(label, name, symbol, options) {
  return '<label class="settings-field"><span>' + label + '</span><span class="settings-select">' +
    icon(symbol, 18) + '<select name="' + name + '">' + options + '</select>' + icon('chevron', 16) + '</span></label>';
}
function settingsPage() {
  const { split, gear, goal, rest, duration, warmupMinutes } = data.settings;
  const splitChoices = [
    ['alternate', 'Upper / Lower', 'Alternate upper and lower body', 'rotate'],
    ['full', 'Full Body', 'Train your whole body each session', 'full'],
  ];
  const trainingPlan = '<fieldset><legend>Training split</legend><div class="settings-splits">' +
    splitChoices.map(([value, label, detail, symbol]) => '<label class="settings-choice split-choice">' +
      '<input type="radio" name="split" value="' + value + '"' + (value === split ? ' checked' : '') + '>' +
      '<span class="split-choice-top">' + icon(symbol, 21) + '<span class="choice-indicator"></span></span>' +
      '<strong>' + label + '</strong><small>' + detail + '</small></label>').join('') +
    '</div></fieldset><fieldset aria-describedby="duration-hint"><legend>Target workout length</legend><div class="settings-durations">' +
    data.durationOptions.map(minutes => '<label class="settings-choice duration-choice"><input type="radio" name="duration" value="' +
      minutes + '"' + (minutes === duration ? ' checked' : '') + '><span>' + (minutes ? minutes + ' min' : 'Auto') + '</span></label>').join('') +
    '</div><p id="duration-hint" class="hint settings-hint">The target includes your warm-up. Upper and Lower Body workouts keep all required exercises, so the estimate may be longer than the target.</p></fieldset>';
  const equipmentIcons = { Bodyweight: 'full', Dumbbells: 'dumbbell', Bench: 'bench', Cable: 'cable', Machine: 'machine' };
  const equipment = '<div class="gear-options">' + gearOptions.map(item => {
    const alwaysIncluded = item === 'Bodyweight';
    return '<label class="settings-choice gear-choice"><input type="checkbox" name="gear" value="' + item + '"' +
      (gear.includes(item) ? ' checked' : '') + (alwaysIncluded ? ' disabled' : '') + '>' + icon(equipmentIcons[item], 19) +
      '<span><strong>' + item + '</strong>' + (alwaysIncluded ? '<small>Always included</small>' : '') +
      '</span><span class="gear-indicator">' + icon('check', 13) + '</span></label>';
  }).join('') + '</div>';
  const goalOptions = Array.from({ length: 7 }, (_, i) => option(i + 1, i + 1 + (i ? ' workouts' : ' workout'), goal)).join('');
  const restOptions = [...new Set([15,30,45,60,75,90,120,150,180,rest])].sort((a,b) => a-b)
    .map(sec => option(sec, sec + ' seconds', rest)).join('');
  const warmupOptions = data.warmupMinutesOptions.map(minutes => option(minutes, minutes ? minutes + ' min' : 'Off', warmupMinutes)).join('');
  const session = '<div class="settings-numbers">' + settingsSelect('Weekly workout goal', 'goal', 'calendar', goalOptions) +
    settingsSelect('Rest between sets', 'rest', 'clock', restOptions) +
    settingsSelect('Warm-up duration', 'warmupMinutes', 'clock', warmupOptions) + '</div>' +
    '<p class="hint settings-hint">The warm-up counts toward your session duration. You can skip it from the preview.</p>';
  const dataControls = '<div class="settings-data">' + settingsSection('Training data', 'rotate',
    '<p class="hint">Clear your workout history, current workout, and training preferences.</p>' +
    button('Reset data', 'confirm-reset-data', null, 'secondary')) + '</div>';
  return '<div class="settings-heading">' + title('Training Settings', 'Customize how SportBoss plans your workouts.') +
    '</div><form id="settings-form" class="settings-form">' + settingsSection('Training plan', 'target', trainingPlan) +
    settingsSection('Equipment', 'dumbbell', equipment) + settingsSection('Session preferences', 'settings', session) +
    '<button class="button primary settings-save" type="submit">' + icon('check', 19) + 'Save preferences</button></form>' + dataControls;
}
function recapPanel(result) {
  return '<div class="summary-metrics"><div><strong>' + duration(result.duration) + '</strong><span>Duration</span></div><div><strong>' +
    result.count + '</strong><span>Exercises</span></div><div><strong>' + result.sets + '</strong><span>Sets logged</span></div></div>' +
    '<div class="summary-timing">' + workoutTiming(result) + '<small>Jerusalem time</small></div>' +
    (result.newBadges?.length ? '<div class="recap-badges"><h3>Badges unlocked</h3><ul class="badge-list">' +
      result.newBadges.map(badge => badgeRow(badge, true)).join('') + '</ul></div>' : '') +
    '<h3>Achievements</h3>' + (result.achievements.length ? result.achievements.map(item =>
      '<div class="record"><span><strong>' + safe(exercises.get(item.id)?.name || item.id) + '</strong><small>' + safe(item.kind) +
      '</small></span><strong>' + (item.gain === null ? 'First log' : '+' + item.gain + ' ' + safe(item.unit)) + '</strong></div>').join('') :
      '<p class="hint">No new records or improvements this session.</p>') + '<h3>Logged sets</h3>' +
    result.exercises.map(item => {
      const exercise = exercises.get(item.id);
      const bodyweight = exercise?.gear.includes('Bodyweight');
      const rows = item.sets.map((set, index) => '<tr><th scope="row">' + (index + 1) +
        '</th><td>' + (bodyweight && set.kg === 0 ? 'Bodyweight' : set.kg + ' kg') +
        '</td><td>' + set.reps + (exercise?.timed ? ' sec' : '') + '</td></tr>').join('');
      return '<table class="logged-sets"><caption>' + safe(exercise?.name || item.id) +
        '</caption><thead><tr><th scope="col">Set</th><th scope="col">Weight</th><th scope="col">' +
        (exercise?.timed ? 'Time' : 'Reps') + '</th></tr></thead><tbody>' + rows + '</tbody></table>';
    }).join('');
}
function showDialog(name, content, className = '') {
  cancelVoiceCapture();
  dialog.className = className;
  dialog.innerHTML = '<div class="dialog-head"><h2 id="dialog-title">' + name +
    '</h2><button type="button" class="button icon-only subtle" data-action="close" aria-label="Close">' + icon('close') +
    '</button></div><div class="dialog-body">' + content + '</div>';
  if (!dialog.open) dialog.showModal();
}
function showWorkoutDay(day) {
  const rows = data.progress.history.filter(workout => workout.day === day).map(workout => historyRow(workout, day)).join('');
  showDialog(dateText(day, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    rows || '<p>No workouts were completed on this day.</p>');
  dialog.querySelector('[data-action="close"]').focus();
}
function render() {
  clearInterval(timer);
  if (recap || !data?.pending?.started || data.pending.warmingUp || (voiceWorkout && voiceWorkout !== data.pending.id)) {
    stopWorkoutVoice();
  } else if (view !== 'home') cancelVoiceCapture();
  nav();
  if (!data) return;
  restAlarm.schedule(data.pending?.rest_until ?? null);
  app.setAttribute('aria-busy', 'false');
  const previousSet = activeKey;
  const pending = data.pending;
  let screen = view;
  if (view === 'home') {
    if (recap) screen = 'recap';
    else if (pending?.warmingUp) screen = 'warmup';
    else if (pending?.started) screen = 'training';
    else if (pending) screen = 'plan';
  }
  if (screen === 'library') app.innerHTML = libraryPage();
  else if (screen === 'progress') app.innerHTML = progressPage();
  else if (screen === 'settings') app.innerHTML = settingsPage();
  else if (screen === 'recap') {
    app.innerHTML = title('Workout complete', labels[recap.kind] + ' session saved.') + '<section class="panel session-panel recap">' +
      recapPanel(recap) + '<footer>' + button('Back to Home', 'clear-recap', 'check') + '</footer></section>';
  } else if (screen === 'warmup') app.innerHTML = warmupPage(pending);
  else if (screen === 'training') {
    app.innerHTML = training(pending);
    wireTraining();
  } else if (screen === 'plan') app.innerHTML = preview(pending);
  else app.innerHTML = home(document.querySelector('#badge-collection')?.open);
  app.classList.toggle('screen-enter', screen !== renderedScreen);
  app.classList.toggle('set-enter', screen === 'training' && screen === renderedScreen && activeKey !== previousSet);
  renderedScreen = screen;
  if (view === 'progress' || view === 'library') void loadStrength();
  resumeWorkoutVoice();
}
async function loadStrength() {
  if (strengthData || strengthRequest || strengthError) return;
  const request = api('strength');
  strengthRequest = request;
  try {
    const result = await request;
    if (request !== strengthRequest) return;
    strengthData = result;
  } catch (error) {
    if (request !== strengthRequest) return;
    strengthError = error;
  }
  strengthRequest = undefined;
  const chart = document.querySelector('#strength-content');
  if (chart) chart.innerHTML = strengthContent();
  const grid = document.querySelector('#library-results');
  if (grid) {
    grid.innerHTML = libraryGrid();
    document.querySelector('#library-strength-status').innerHTML = strengthError ? strengthStatus() : '';
  }
}
function clearStrength() {
  strengthData = strengthRequest = strengthError = strengthIndex = undefined;
}
async function mutation(path, body) {
  const result = await api(path, body);
  if (result.pending?.plan.some(item => !exercises.has(item.id))) await loadExerciseLibrary();
  applyMutation(result);
}
function applyMutation(result) {
  data = result;
  if (data.summary) {
    recap = { ...data.summary, newBadges: data.newBadges };
    selectedKind = undefined;
    clearStrength();
  }
  render();
  if (data.newBadges?.length) showBadgeCelebration(data.newBadges, data.weeklyGoalReached, data.progress.weeklyGoal.streak);
  else if (data.weeklyGoalReached) showWeeklyGoal(data.progress.weeklyGoal.streak);
}
document.addEventListener('click', async event => {
  const control = event.target.closest('[data-action]');
  if (event.isTrusted && (data?.pending?.started || ['start', 'skip-warmup'].includes(control?.dataset.action)) &&
      !['skip-rest', 'discard'].includes(control?.dataset.action)) void restAlarm.unlock();
  if (control?.dataset.action === 'toggle-voice' && voiceWorkout) {
    stopWorkoutVoice();
    return;
  }
  if (!control || busy || control.disabled) return;
  const action = control.dataset.action;
  const workout = data?.pending;
  const id = workout?.id;
  if (action === 'toggle-voice') {
    if (!window.isSecureContext) {
      return updateVoiceStatus('Open the Pi’s trusted HTTPS address to use the workout microphone.');
    }
    if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) {
      return updateVoiceStatus('Speech recognition is unavailable in this browser.');
    }
    voiceWorkout = id;
    updateVoiceStatus('');
    try {
      // Authorize later speech playback during the microphone tap on iOS.
      const primer = new window.SpeechSynthesisUtterance('');
      primer.volume = 0;
      window.speechSynthesis.speak(primer);
    } catch { /* Voice commands can still run without speech playback. */ }
    const cue = workoutSetCue(workout.next);
    if (cue) confirmWorkoutCommand(cue);
    startVoiceCapture();
    return;
  }
  if (action === 'select') {
    const changed = control.getAttribute('aria-pressed') !== 'true';
    selectedKind = control.dataset.kind;
    render();
    if (changed) app.querySelector('.hero-copy').classList.add('workout-type-enter');
    document.querySelector('[data-kind="' + selectedKind + '"]')?.focus({ preventScroll: true });
    return;
  }
  if (action === 'close') { dialog.close(); return; }
  if (action === 'add-exercise') { showExerciseForm(); return; }
  if (action === 'confirm-delete-exercise') {
    const exercise = exercises.get(control.dataset.id);
    showDialog('Delete ' + safe(exercise.name) + '?',
      '<p>This removes the exercise from your library and future workouts. Your workout history is kept.</p>' +
      '<div class="dialog-actions">' + button('Cancel', 'close', null, 'secondary', 'autofocus') +
      button('Delete exercise', 'delete-exercise', 'trash', 'danger', 'data-id="' + safe(exercise.id) + '"') + '</div>');
    dialog.querySelector('[autofocus]').focus();
    return;
  }
  if (action === 'delete-exercise' || action === 'restore-exercise') {
    control.disabled = true;
    try {
      const { id: exerciseId } = control.dataset;
      const exercise = exercises.get(exerciseId);
      const deleted = action === 'delete-exercise';
      await api(action, { id: exerciseId, confirm: deleted });
      if (deleted) dialog.close();
      await refreshExerciseLibrary();
      document.querySelector(deleted ? '#search' : '#routine')?.focus({ preventScroll: true });
      notify(exercise.name + (deleted ? ' deleted from the library.' : ' restored to the library.'));
    } catch (error) { notify(error.message); }
    finally { control.disabled = false; }
    return;
  }
  if (action === 'consistency-range') {
    if (consistencyRange === control.dataset.range) return;
    consistencyRange = control.dataset.range;
    control.parentElement.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
    control.setAttribute('aria-pressed', 'true');
    app.querySelector('#consistency-content').innerHTML = consistencyContent();
    return;
  }
  if (action === 'change-month') {
    selectedMonth = control.dataset.month;
    const calendar = app.querySelector('#consistency-content');
    const direction = control.classList.contains('previous') ? 'previous' : 'next';
    calendar.innerHTML = monthCalendar();
    (calendar.querySelector('.' + direction + ':enabled') || calendar.querySelector('#calendar-month')).focus({ preventScroll: true });
    return;
  }
  if (action === 'workout-day') { showWorkoutDay(control.dataset.day); return; }
  if (action === 'strength-range') {
    if (strengthRange === control.dataset.range) return;
    strengthRange = control.dataset.range;
    strengthIndex = undefined;
    control.parentElement.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
    control.setAttribute('aria-pressed', 'true');
    document.querySelector('#strength-content').innerHTML = strengthContent();
    return;
  }
  if (action === 'retry-strength') {
    strengthError = undefined;
    render();
    return;
  }
  if (action === 'view-photo') {
    const exercise = exercises.get(control.dataset.id);
    showDialog(safe(exercise.name), exerciseImage(exercise, { className: 'full-photo' }), 'photo-dialog');
    return;
  }
  if (action === 'clear-recap') { recap = undefined; render(); return; }
  if (action === 'rep-plus' || action === 'rep-minus') {
    setTrainingReps(activeValues.reps + (action === 'rep-plus' ? 1 : -1), exercises.get(workout.next.id).timed);
    return;
  }
  if (action === 'discard-preview' || action === 'discard-active') {
    showDialog('Discard workout?', '<p>' + (workout.started ? 'The sets logged in this unfinished workout will be deleted.' : 'This workout preview will be deleted.') +
      '</p><div class="dialog-actions">' + button('Keep workout', 'close', null, 'secondary') +
      button('Discard workout', 'discard', null, 'danger') + '</div>');
    return;
  }
  if (action === 'confirm-reset-data') {
    showDialog('Reset training data?', '<p>This permanently deletes your workout history, current workout, and badges, and restores default training preferences.</p>' +
      '<p id="reset-data-error" role="alert" hidden></p>' +
      '<div class="dialog-actions">' + button('Cancel', 'close', null, 'secondary', 'autofocus') +
      button('Reset data', 'reset-data', null, 'danger') + '</div>');
    return;
  }
  if (action === 'confirm-delete-workout') {
    const saved = data.progress.history.find(item => item.id === Number(control.dataset.id));
    showDialog('Delete workout?', (saved ? '<div class="summary-timing">' + workoutTiming(saved) + '</div>' : '') +
      '<p>This permanently deletes the workout and its logged sets. Your progress and badges may change.</p>' +
      '<p id="delete-workout-error" role="alert" hidden></p><div class="dialog-actions">' +
      button('Cancel', 'close', null, 'secondary', 'autofocus') +
      button('Delete workout', 'delete-workout', 'trash', 'danger', 'data-id="' + control.dataset.id + '"' +
        (control.dataset.day ? ' data-day="' + control.dataset.day + '"' : '')) + '</div>');
    dialog.querySelector('[autofocus]').focus();
    return;
  }
  await runWorkoutAction(control, workout);
});
async function runWorkoutAction(control, workout, fromVoice = false) {
  const action = control.dataset.action;
  const id = workout?.id;
  busy = true;
  if (action === 'skip-rest' || action === 'discard') restAlarm.schedule(null);
  control.disabled = true;
  control.setAttribute('aria-busy','true');
  try {
    if (action === 'generate') {
      control.querySelector('span').textContent = 'Generating…';
      await mutation('generate', { kind: selectedKind || data.recommendation });
      window.scrollTo(0, 0);
    }
    if (['start', 'skip-warmup', 'complete-warmup'].includes(action)) {
      if (action === 'complete-warmup') await mutation('complete-warmup', { id });
      else await mutation('start', { id, warmup: action === 'start' });
      window.scrollTo(0, 0);
      const heading = app.querySelector('h1');
      heading?.setAttribute('tabindex', '-1');
      heading?.focus({ preventScroll: true });
    }
    if (action === 'discard') { await mutation('discard', { id }); dialog.close(); }
    if (action === 'delete-workout') {
      dialog.querySelector('#delete-workout-error').hidden = true;
      data = await api('delete-workout', { id: Number(control.dataset.id), confirm: true });
      clearStrength();
      dialog.close();
      render();
      const focusTarget = control.dataset.day ? '[data-action="workout-day"][data-day="' + control.dataset.day + '"]' :
        '#workout-history-heading';
      app.querySelector(focusTarget)?.focus({ preventScroll: true });
      notify('Workout deleted.');
    }
    if (action === 'reset-data') {
      dialog.querySelector('#reset-data-error').hidden = true;
      data = await api('reset-data', { confirm: true });
      recap = undefined;
      selectedKind = undefined;
      selectedMonth = undefined;
      clearStrength();
      dialog.close();
      render();
      document.querySelector('[data-action="confirm-reset-data"]')?.focus({ preventScroll: true });
      notify('Training data reset.');
    }
    if (action === 'skip-rest') await mutation('skip-rest', { id, until: workout.rest_until });
    if (action === 'reward-style' && control.getAttribute('aria-pressed') !== 'true') {
      await mutation('reward-style', { style: control.dataset.style });
      app.querySelector('[data-style="' + CSS.escape(control.dataset.style) + '"]')?.focus({ preventScroll: true });
      notify('Home style updated.');
    }
    if (action === 'complete') {
      if (voiceWorkout) {
        cancelVoiceCapture();
        updateVoiceStatus('Mic on. Saving set…');
      }
      const set = { id, ordinal: workout.sets.length, ...activeValues };
      const result = await api('set', set);
      const voiceEnabled = voiceWorkout === id;
      applyMutation(result);
      const feedback = [];
      if (fromVoice && voiceEnabled && !document.hidden) {
        const { timed } = exercises.get(workout.next.id);
        const amount = spokenQuantity(set.reps, timed ? 'second' : 'rep');
        const weight = set.kg ? ' at ' + spokenQuantity(set.kg, 'kilogram') : '';
        feedback.push('Set saved. ' + amount + weight + '.' + (recap ? ' Workout complete.' : ''));
      }
      const next = data.pending?.next;
      if (voiceEnabled && data.pending?.id === id && next) {
        const nextExercise = next.set === 1 ? exercises.get(next.id) : undefined;
        const cue = workoutSetCue(next, nextExercise);
        if (cue) feedback.push(cue);
      }
      if (feedback.length) confirmWorkoutCommand(feedback.join(' '));
      if (!data.weeklyGoalReached && !data.newBadges?.length && workout.next.set === workout.next.sets) {
        showExerciseComplete(workout.next.id);
      }
      if (recap) window.scrollTo(0, 0);
      else app.querySelector('#rest-banner:not([hidden])')?.scrollIntoView({ block: 'nearest' });
    }
    if (action === 'exercise-preference') {
      const exerciseId = control.dataset.exerciseId;
      const excluded = control.dataset.excluded === 'true';
      await mutation('exercise-preference', { id: exerciseId, excluded });
      const name = exercises.get(exerciseId).name;
      notify(excluded ? name + ' excluded from future workouts.' : name + ' restored to your routine.');
      if (view === 'library') {
        const target = document.querySelector('[data-exercise-id="' + CSS.escape(exerciseId) + '"]') || document.querySelector('#routine');
        target?.focus({ preventScroll: true });
      }
    }
    if (action === 'swaps') {
      const index = Number(control.dataset.index);
      const from = workout.plan[index].id;
      const choices = await api('swaps', { id, index, from });
      showDialog('Swap exercise', choices.length ? choices.map(exercise => '<button class="swap-choice" data-action="swap" data-index="' +
        index + '" data-from="' + safe(from) + '" data-exercise="' + safe(exercise.id) + '">' + photo(exercise, { expandable: false }) +
        '<span><strong>' + safe(exercise.name) + '</strong><small>' + safe(exercise.muscle) + ' · ' +
        safe(exercise.gear.join(' + ')) + '</small></span>' + icon('swap', 17) + '</button>').join('') :
        '<p>No compatible replacements are available. Restore exercises in the library or update your equipment in Settings.</p>');
    }
    if (action === 'swap') {
      await mutation('swap', { id, index: Number(control.dataset.index), from: control.dataset.from, exercise: control.dataset.exercise });
      dialog.close();
    }
    if (action === 'history') {
      const result = await api('workout/' + control.dataset.id);
      const day = control.dataset.day;
      showDialog(labels[result.kind] + ' workout', recapPanel(result) + '<footer class="dialog-actions">' +
        (day ? button('Back to day', 'workout-day', null, 'secondary', 'data-day="' + day + '"') : '') +
        button('Delete workout', 'confirm-delete-workout', 'trash', 'danger', 'data-id="' + result.id + '"' +
          (day ? ' data-day="' + day + '"' : '')) + '</footer>');
      if (day) dialog.querySelector('[data-action="close"]').focus();
    }
  } catch (error) {
    const message = dialog.open && ['reset-data', 'delete-workout'].includes(action) && dialog.querySelector('#' + action + '-error');
    if (message) {
      message.hidden = false;
      message.textContent = error.message;
    } else notify(error.message);
    if (action === 'generate') control.querySelector('span').textContent = 'Generate workout';
    if ((error.status === 409 && action !== 'generate') || (error.status === 404 && action === 'history')) {
      try { dialog.close(); await refreshExerciseLibrary(); } catch { /* Keep the latest available view. */ }
    }
  } finally {
    busy = false;
    resumeWorkoutVoice();
    restAlarm.schedule(data?.pending?.rest_until ?? null);
    control.disabled = false;
    control.removeAttribute('aria-busy');
  }
}
dialog.addEventListener('close', () => resumeWorkoutVoice());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cancelVoiceCapture();
  else {
    restAlarm.recover();
    resumeWorkoutVoice();
  }
});
window.addEventListener('pageshow', event => {
  if (event.persisted && !document.hidden) {
    restAlarm.recover();
    resumeWorkoutVoice();
  }
});
window.addEventListener('pagehide', () => cancelVoiceCapture());
app.addEventListener('click', selectStrengthDate);
app.addEventListener('pointermove', event => {
  if (event.pointerType === 'mouse') selectStrengthDate(event);
});
app.addEventListener('keydown', event => {
  if (!event.target.matches('.strength-plot') || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const points = strengthData.ranges[strengthRange].points;
  const last = points.length - 1;
  const current = strengthIndex ?? last;
  const byKey = { ArrowLeft: Math.max(0, current - 1), ArrowRight: Math.min(last, current + 1), Home: 0, End: last };
  selectStrengthPoint(event.target, points, byKey[event.key]);
});
document.addEventListener('input', event => {
  if (event.target.id !== 'search') return;
  filters.search = event.target.value;
  document.querySelector('#library-results').innerHTML = libraryGrid();
});
document.addEventListener('change', event => {
  const { id, value } = event.target;
  if (['exerciseMode', 'equipment', 'region', 'routine', 'sort'].includes(id)) {
    filters[id] = value;
    document.querySelector('#library-results').innerHTML = libraryGrid();
  }
});
document.addEventListener('submit', async event => {
  if (event.target.id !== 'settings-form') return;
  event.preventDefault();
  if (busy) return;
  busy = true;
  const form = new FormData(event.target);
  const submit = event.submitter;
  if (submit) submit.disabled = true;
  try {
    await mutation('settings', {
      split: form.get('split'), gear: ['Bodyweight', ...form.getAll('gear')],
      goal: Number(form.get('goal')), rest: Number(form.get('rest')), duration: Number(form.get('duration')),
      warmupMinutes: Number(form.get('warmupMinutes')),
    });
    selectedKind = undefined;
    if (!data.weeklyGoalReached) notify('Training preferences saved.');
  } catch (error) { notify(error.message); }
  finally { busy = false; if (submit) submit.disabled = false; }
});
installPullToRefresh({
  canStart: () => !busy,
  confirmRefresh: () => {
    if (!data?.pending && view !== 'settings') return true;
    return window.confirm('Reload SportBoss? Unsaved changes may be lost. Saved workout progress will be kept.');
  },
});

window.addEventListener('hashchange', () => {
  view = metaView();
  render();
  window.scrollTo(0, 0);
});
nav();
try {
  [data] = await Promise.all([api('overview'), loadExerciseLibrary()]);
  render();
} catch (error) {
  app.setAttribute('aria-busy', 'false');
  app.innerHTML = '<section class="panel empty"><p>' + safe(error.message) + '</p><a href="/">Reload SportBoss</a></section>';
}
