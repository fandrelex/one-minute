import test from 'node:test';
import assert from 'node:assert/strict';
import { DISCIPLINES, STAGE_MS } from '../src/config.js';
import { createTask } from '../src/disciplines/index.js';
import { dailySeed, taskRandom } from '../src/random.js';
import { offsetDay } from '../src/time.js';

const SAMPLES = 10_000;

test('UTC seed reproduces a complete daily challenge with independently addressed tasks', () => {
  const challenge = date => DISCIPLINES.map(({ id }) =>
    Array.from({ length: 14 }, (_, index) => createTask(id, dailySeed(date), index)));
  const date = '2026-12-14';
  const expected = challenge(date);
  assert.deepEqual(challenge(date), expected);
  assert.notDeepEqual(challenge(offsetDay(date, 1)), expected);
  for (const [ordinal, { id }] of DISCIPLINES.entries()) {
    for (let index = 13; index >= 0; index--) {
      taskRandom(dailySeed(date), 'irrelevant', index)();
      assert.deepEqual(createTask(id, dailySeed(date), index), expected[ordinal][index]);
    }
  }
  assert.notDeepEqual(createTask('memory', 'training-a', 0), createTask('memory', 'training-b', 0));
});

function verifyOptions(task, solution) {
  assert.equal(task.options.length, 4);
  assert.equal(new Set(task.options).size, 4);
  assert.equal(task.options[task.answer], solution);
  assert.equal(task.options.filter(value => value === solution).length, 1);
}

test('Reaction: 10,000 valid targets, shrinking windows and deterministic red distribution', () => {
  const phases = new Set();
  for (let sample = 0; sample < SAMPLES; sample++) {
    const index = sample % 12;
    const seed = dailySeed(offsetDay('2026-01-01', Math.floor(sample / 12)));
    const task = createTask('reaction', seed, index);
    assert.ok(task.x >= 13 && task.x <= 87 && task.y >= 13 && task.y <= 87);
    assert.ok(task.start < task.showAt && task.showAt < task.hideAt && task.hideAt <= STAGE_MS);
    if (index > 0) {
      const previous = createTask('reaction', seed, index - 1);
      assert.ok(previous.hideAt < task.start);
      assert.ok(previous.hideAt - previous.showAt > task.hideAt - task.showAt);
    } else assert.equal(task.go, true);
    if (index % 3 === 2) {
      const group = [index - 2, index - 1, index].map(position => createTask('reaction', seed, position));
      assert.equal(group.filter(target => !target.go).length, 1);
    }
    phases.add(task.go);
  }
  assert.equal(phases.size, 2);
});

test('Math: 10,000 correct expressions, integer quotients and unique options', () => {
  const operators = new Set();
  const calculate = {
    '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b,
  };
  for (let sample = 0; sample < SAMPLES; sample++) {
    const index = sample % 25;
    const task = createTask('math', `sample-${sample}`, index);
    const solution = calculate[task.op](task.left, task.right);
    assert.ok(Number.isInteger(solution) && solution >= 0);
    if (index < 2) assert.ok(['+', '−'].includes(task.op));
    if (task.op === '÷') assert.ok(task.right > 0 && task.left % task.right === 0);
    verifyOptions(task, solution);
    operators.add(task.op);
  }
  assert.equal(operators.size, 4);
});

test('Find It: 10,000 grids with exactly one odd cell and all four variation types', () => {
  const features = new Set();
  const sizes = new Set();
  for (let sample = 0; sample < SAMPLES; sample++) {
    const index = sample % 16;
    const task = createTask('find', `sample-${sample}`, index);
    assert.ok(task.size >= 3 && task.size <= 6);
    if (index < 2) assert.equal(task.size, 3);
    const cells = Array.from({ length: task.size ** 2 }, (_, index) =>
      index === task.answer ? task.odd : task.common);
    assert.equal(cells.filter(cell => cell === task.odd).length, 1);
    assert.deepEqual(Object.keys(task.common).filter(key => task.common[key] !== task.odd[key]), [task.feature]);
    features.add(task.feature);
    sizes.add(task.size);
  }
  assert.deepEqual([...sizes].sort(), [3, 4, 5, 6]);
  assert.equal(features.size, 4);
});

test('Memory: 10,000 unique patterns with valid marked positions and bounded previews', () => {
  for (let sample = 0; sample < SAMPLES; sample++) {
    const index = sample % 18;
    const task = createTask('memory', `sample-${sample}`, index);
    const previous = index ? createTask('memory', 'earlier', index - 1) : null;
    assert.ok([3, 4].includes(task.size));
    assert.equal(task.targets.length, task.count);
    assert.equal(new Set(task.targets).size, task.count);
    assert.ok(task.targets.every(position => position >= 0 && position < task.size ** 2));
    assert.ok(task.revealMs >= 800 && task.revealMs < STAGE_MS / 8);
    assert.ok(task.count <= 6);
    if (previous) assert.ok(task.count >= previous.count && task.revealMs >= previous.revealMs);
    else assert.equal(task.count, 2);
  }
});

test('Logic: 10,000 sequences with unambiguous options under their displayed rule', () => {
  const kinds = new Set();
  for (let sample = 0; sample < SAMPLES; sample++) {
    const task = createTask('logic', `sample-${sample}`, sample % 16);
    const sequence = task.sequence;
    const end = sequence.at(-1);
    let solution;
    if (task.kind === 'pattern') {
      const fits = length => sequence.every((symbol, index) => symbol === sequence[index % length]);
      const minimumPeriod = [1, 2, 3].find(fits);
      assert.ok(minimumPeriod >= 2 && sequence.length >= minimumPeriod * 2);
      solution = sequence[sequence.length % minimumPeriod];
    } else if (task.kind === 'factor') {
      const ratio = sequence[1] / sequence[0];
      assert.ok(ratio > 1 && sequence.slice(1).every((value, index) => value / sequence[index] === ratio));
      solution = end * ratio;
    } else {
      const differences = sequence.slice(1).map((value, index) => value - sequence[index]);
      if (task.kind === 'difference') {
        assert.ok(differences.every(value => value === differences[0]));
        solution = end + differences[0];
      } else if (task.kind === 'alternating') {
        assert.notEqual(differences[0], differences[1]);
        assert.ok(differences.every((value, index) => value === differences[index % 2]));
        solution = end + differences[differences.length % 2];
      } else {
        assert.ok(differences.every((value, index) => value === differences[0] + index));
        solution = end + differences.at(-1) + 1;
      }
    }
    verifyOptions(task, solution);
    kinds.add(task.kind);
  }
  assert.equal(kinds.size, 5);
});
