import test from 'node:test';
import assert from 'node:assert/strict';
import { DISCIPLINES, SCORE_RULES, STAGE_MAX, STAGE_MS, TOTAL_MAX } from '../src/config.js';
import { resolveLanguage, translator } from '../src/i18n.js';
import { seededRandom } from '../src/random.js';
import { freshScore, isPerfect, rankFor, record, totalPoints } from '../src/score.js';
import { Stage } from '../src/session.js';
import { resultText } from '../src/share.js';
import { streaks } from '../src/statistics.js';
import { GameStore, makeRun, migrate, openSplit, STORAGE_KEY } from '../src/storage.js';
import { formatCountdown, offsetDay, StageClock, untilMidnight, utcDay } from '../src/time.js';

const ids = DISCIPLINES.map(({ id }) => id);
const day = '2026-12-14';

function fakeStorage() {
  const data = new Map();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
}

function complete(store, run, points = 150) {
  run.splits = run.stages.map(id => ({ ...openSplit(id), points, correct: 5 }));
  assert.ok(store.checkpoint(run));
  return store.finish(run);
}

test('score rewards speed and streaks, caps points, applies penalty debt and maps ranks', () => {
  const fast = freshScore();
  const slow = freshScore();
  record(fast, 'math', 'correct', 300);
  record(slow, 'math', 'correct', 2400);
  assert.ok(fast.points > slow.points);
  const first = fast.points;
  record(fast, 'math', 'correct', 300);
  assert.ok(fast.points - first > first);
  record(fast, 'math', 'wrong');
  assert.equal(fast.streak, 0);
  assert.ok(fast.points < 2 * first + 3);
  for (const id of ids) {
    const score = freshScore();
    for (let index = 0; index < 30; index++) record(score, id, 'wrong');
    assert.equal(score.points, 0);
    record(score, id, 'correct');
    assert.equal(score.points, 0);
    for (let index = 0; index < 90; index++) record(score, id, 'correct');
    assert.equal(score.points, STAGE_MAX);
    record(score, id, 'wrong');
    assert.equal(score.points, STAGE_MAX - SCORE_RULES[id].wrong);
  }
  assert.equal(totalPoints(ids.map(() => ({ points: STAGE_MAX }))), TOTAL_MAX);
  assert.deepEqual([0, 199, 200, 400, 600, 800, 949, 950, 1000].map(rankFor),
    ['Rookie', 'Rookie', 'Explorer', 'Thinker', 'Master', 'Genius', 'Genius', 'Legend', 'Legend']);
});

test('StageClock is monotonic, independent of wall time, and clamps to 12 seconds', () => {
  const clock = new StageClock(8500);
  assert.equal(clock.remaining(8000), STAGE_MS);
  assert.equal(clock.elapsed(8750), 250);
  assert.equal(clock.elapsed(8700), 250);
  assert.equal(clock.remaining(20_499), 1);
  assert.equal(clock.remaining(20_500), 0);
  assert.equal(clock.remaining(50_000), 0);
});

test('Daily uses midnight UTC and accurate countdown formatting across leap days', () => {
  const before = Date.parse('2028-02-29T23:59:59.500Z');
  assert.equal(utcDay(before), '2028-02-29');
  assert.equal(utcDay(before + 500), '2028-03-01');
  assert.equal(untilMidnight(before), 500);
  assert.equal(formatCountdown(untilMidnight(before)), '00:00:01');
  assert.equal(formatCountdown(untilMidnight(before + 500)), '24:00:00');
});

test('Math and Logic enforce the input guard, accept one answer per task and stop at deadline', () => {
  for (const id of ['math', 'logic', 'find']) {
    const stage = new Stage(id, 'test', 4000);
    assert.equal(stage.submit(stage.task.answer, 4001), null);
    assert.equal(stage.submit(-1, 4250), null);
    assert.equal(stage.submit(stage.task.answer, 4255), 'correct');
    assert.equal(stage.submit(stage.task.answer, 4260), null);
    assert.equal(stage.submit((stage.task.answer + 1) % 4, 4900), 'wrong');
    assert.equal(stage.submit(stage.task.answer, 16_000), null);
    assert.equal(stage.index, 2);
  }
});

test('Reaction accepts only a live target and accounts for unattended slots', () => {
  const stage = new Stage('reaction', 'test', 2000);
  assert.equal(stage.submit('target', 2050), null);
  assert.equal(stage.submit('target', 2240), 'correct');
  assert.equal(stage.submit('target', 2270), null);
  stage.advance(14_000);
  assert.equal(stage.score.correct, 1);
  assert.equal(stage.score.missed, 7);
  assert.equal(stage.submit('target', 14_000), null);
  const wrong = new Stage('reaction', 'test', 2000);
  wrong.advance(2000 + 1242);
  if (wrong.task.go) wrong.advance(2000 + 1242 + 1198);
  assert.equal(wrong.task.go, false);
  assert.equal(wrong.submit('target', 2000 + wrong.task.showAt + 220), 'wrong');
});

test('Memory rejects reveal inputs and duplicates, counts complete patterns and penalizes one error', () => {
  const stage = new Stage('memory', 'test', 1000);
  const [first, second] = stage.task.targets;
  const revealEnd = 1000 + stage.task.revealMs;
  assert.equal(stage.submit(first, revealEnd - 1), null);
  assert.equal(stage.submit(first, revealEnd), 'partial');
  assert.equal(stage.submit(first, revealEnd + 5), null);
  assert.equal(stage.submit(second, revealEnd + 200), 'correct');
  const incorrect = Array.from({ length: stage.task.size ** 2 }, (_, index) => index)
    .find(index => !stage.task.targets.includes(index));
  assert.equal(stage.submit(incorrect, revealEnd + 200 + stage.task.revealMs), 'wrong');
  assert.equal(stage.score.correct, 1);
  assert.equal(stage.score.wrong, 1);
  assert.equal(isPerfect(stage.snapshot()), false);
});

test('all disciplines can reach 200 points and uniformly random rapid taps average under 12', () => {
  for (const id of ids) {
    const scores = [];
    let strong = 0;
    for (let run = 0; run < 150; run++) {
      const random = seededRandom(`taps-${run}-${id}`);
      const fast = new Stage(id, `fast-${run}`, 0);
      const blind = new Stage(id, `blind-${run}`, 0);
      for (let time = 110; time < STAGE_MS; time += 110) {
        fast.advance(time);
        blind.advance(time);
        if (id === 'reaction') {
          if (fast.task.go && fast.phase(time) === 'target' && time - fast.task.showAt >= 180) fast.submit('target', time);
          if (blind.phase(time) === 'target' && random() < 0.035) blind.submit('target', time);
          else blind.submit('field', time);
        } else if (id === 'memory') {
          if (time - fast.openedAt >= fast.task.revealMs + 420) {
            fast.submit(fast.task.targets.find(position => !fast.selected.has(position)), time);
          }
          blind.submit(Math.floor(random() * blind.task.size ** 2), time);
        } else {
          if (time - fast.openedAt >= (id === 'find' ? 520 : 750)) fast.submit(fast.task.answer, time);
          const count = id === 'find' ? blind.task.size ** 2 : 4;
          blind.submit(Math.floor(random() * count), time);
        }
      }
      fast.advance(STAGE_MS);
      blind.advance(STAGE_MS);
      strong += fast.score.points;
      scores.push(blind.score.points);
    }
    const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    assert.equal(strong / scores.length, STAGE_MAX, id);
    assert.ok(average < 12, `${id} blind average: ${average}`);
  }
});

test('reload banks an active split, preserves the seed, disallows stale owner and counts the first completion once', () => {
  const storage = fakeStorage();
  const original = new GameStore(storage);
  const current = original.startDaily(day, ids, 'tab-a');
  current.active = { ...openSplit('reaction'), points: 51, correct: 2 };
  assert.ok(original.checkpoint(current));
  const reopened = new GameStore(storage);
  const resumed = reopened.startDaily(day, ids, 'tab-b');
  assert.equal(resumed.seed, current.seed);
  assert.equal(resumed.id, current.id);
  assert.equal(resumed.active, null);
  assert.equal(resumed.splits[0].points, 51);
  assert.equal(resumed.splits[0].interrupted, true);
  assert.equal(isPerfect(resumed.splits[0]), false);
  assert.equal(original.checkpoint(current), false);
  resumed.splits.push(...ids.slice(1).map(id => ({ ...openSplit(id), points: 100, correct: 3 })));
  assert.equal(reopened.finish(resumed).total, 451);
  assert.equal(reopened.finish(resumed).total, 451);
  assert.equal(reopened.read().totals.count, 1);
  assert.equal(reopened.read().daily[day], 451);
  assert.equal(reopened.startDaily(day, ids, 'tab-c').mode, 'replay');
  assert.equal(reopened.startDaily(offsetDay(day, 1), ids, 'tab-c').mode, 'daily');
});

test('storage migration, settings, single training, aggregates, history limits and achievements', () => {
  const storage = fakeStorage();
  storage.setItem(STORAGE_KEY, JSON.stringify({ version: 0, settings: { sound: false } }));
  const store = new GameStore(storage);
  assert.equal(store.read().settings.vibration, true);
  assert.equal(store.read().settings.sound, false);
  store.settings({ language: 'en', vibration: false });
  assert.equal(new GameStore(storage).read().settings.language, 'en');
  const daily = complete(store, store.startDaily(day, ids, 'tab'), 190);
  assert.equal(daily.total, 950);
  assert.deepEqual(daily.earned, ['first', 'fiveHundred', 'sevenFifty', 'nineHundred', 'cleanStage', 'cleanRun']);
  const run = complete(store, makeRun('training', day, 'single', ['math']), 198);
  assert.equal(run.full, false);
  assert.equal(store.read().totals.best, 950);
  assert.equal(store.read().totals.splits.math.best, 198);
  assert.equal(store.read().totals.fullCount, 1);
  for (let index = 0; index < 201; index++) {
    complete(store, makeRun('training', day, `single-${index}`, ['find']), 120);
  }
  const state = store.read();
  assert.equal(state.history.length, 200);
  assert.equal(state.totals.count, 203);
  assert.equal(state.days[day], 950);
  assert.equal(state.daily[day], 950);
  assert.throws(() => migrate({ version: 99 }), RangeError);
  const memory = new GameStore(null);
  memory.settings({ sound: false });
  assert.equal(memory.read().settings.sound, false);
});

test('streaks use only completed UTC days and unlock both day achievements', () => {
  const yesterday = offsetDay(day, -1);
  assert.deepEqual(streaks([offsetDay(day, -3), yesterday, day, day], day), { current: 2, best: 2 });
  assert.deepEqual(streaks([offsetDay(day, -4), offsetDay(day, -3)], day), { current: 0, best: 2 });
  assert.equal(streaks([yesterday], day).current, 1);
  assert.deepEqual(streaks([offsetDay(day, 1)], day), { current: 0, best: 0 });
  const store = new GameStore(fakeStorage());
  let result;
  for (let index = 0; index < 30; index++) {
    result = complete(store, store.startDaily(offsetDay(day, index), ids, 'tab'));
    if (index === 6) assert.ok(result.earned.includes('seven'));
  }
  assert.ok(result.earned.includes('thirty'));
});

test('language detection and share output preserve privacy and the project subdirectory', () => {
  assert.equal(resolveLanguage('auto', ['fr-CA', 'de-DE', 'en-US']), 'de');
  assert.equal(resolveLanguage('auto', ['fr-FR']), 'en');
  assert.equal(resolveLanguage('en', ['de-DE']), 'en');
  const training = { full: false, day, mode: 'training', total: 40,
    splits: [{ id: 'memory', points: 40, answer: 'SECRET' }] };
  const shared = resultText(training, 1, translator('de'), 'de', 'https://example.test/one-minute/');
  assert.match(shared, /Memory  🟩⬜⬜⬜⬜/u);
  assert.match(shared, /40 \/ 200/);
  assert.match(shared, /example.test\/one-minute\//);
  assert.doesNotMatch(shared, /SECRET/);
});
