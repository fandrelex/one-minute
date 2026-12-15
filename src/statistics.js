import { DISCIPLINES } from './config.js';
import { isPerfect } from './score.js';
import { offsetDay, utcDay } from './time.js';

export const ACHIEVEMENTS = [
  { id: 'first', icon: 'flag', meets: ({ totals }) => totals.count >= 1 },
  { id: 'seven', icon: 'flame', meets: ({ streaks }) => streaks.best >= 7 },
  { id: 'thirty', icon: 'calendar', meets: ({ streaks }) => streaks.best >= 30 },
  { id: 'fiveHundred', icon: 'target', meets: ({ totals }) => totals.best >= 500 },
  { id: 'sevenFifty', icon: 'award', meets: ({ totals }) => totals.best >= 750 },
  { id: 'nineHundred', icon: 'award', meets: ({ totals }) => totals.best >= 900 },
  { id: 'cleanStage', icon: 'check', meets: ({ run }) => run.splits.some(isPerfect) },
  { id: 'cleanRun', icon: 'spark', meets: ({ run }) => run.full && run.splits.every(isPerfect) },
];

export function streaks(days, today = utcDay()) {
  const sorted = [...new Set(days)].filter(day => day <= today).sort();
  let length = 0;
  let best = 0;
  let previous;
  for (const day of sorted) {
    length = previous && offsetDay(previous, 1) === day ? length + 1 : 1;
    best = Math.max(best, length);
    previous = day;
  }
  const current = previous === today || previous === offsetDay(today, -1) ? length : 0;
  return { current, best };
}

export const newTotals = () => ({
  count: 0, fullCount: 0, sum: 0, best: 0,
  splits: Object.fromEntries(DISCIPLINES.map(({ id }) => [id, { best: 0, sum: 0, count: 0 }])),
});

export function addResult(state, run) {
  const { totals } = state;
  const previousBest = run.full ? totals.best : totals.splits[run.splits[0].id].best;
  const previousAverage = run.full && totals.fullCount ? Math.round(totals.sum / totals.fullCount) : null;
  const last = state.history.find(item => item.full === run.full
    && (item.full || item.splits[0].id === run.splits[0].id));
  totals.count++;
  if (run.full) {
    totals.fullCount++;
    totals.sum += run.total;
    totals.best = Math.max(totals.best, run.total);
    state.days[run.day] = Math.max(state.days[run.day] ?? 0, run.total);
  }
  for (const split of run.splits) {
    const aggregate = totals.splits[split.id];
    aggregate.count++;
    aggregate.sum += split.points;
    aggregate.best = Math.max(aggregate.best, split.points);
  }
  if (run.mode === 'daily') state.daily[run.day] = run.total;
  run.comparison = {
    previousBest, previousAverage, previous: last?.total ?? null,
    isRecord: run.total > previousBest,
  };
  run.earned = [];
  const metrics = { totals, run, streaks: streaks(Object.keys(state.daily), run.day) };
  for (const achievement of ACHIEVEMENTS) {
    if (!state.achievements[achievement.id] && achievement.meets(metrics)) {
      state.achievements[achievement.id] = run.day;
      run.earned.push(achievement.id);
    }
  }
  state.history.unshift(run);
  state.history.length = Math.min(state.history.length, 200);
}
