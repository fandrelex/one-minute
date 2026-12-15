import { INPUT_GUARD_MS, STAGE_MS } from '../config.js';
import { randomInt, taskRandom } from '../random.js';

const slotDuration = index => Math.max(680, 1242 - index * 44);

export const reaction = {
  id: 'reaction',
  create(rng, index, seed) {
    const group = Math.floor(index / 3);
    const red = randomInt(taskRandom(seed, 'reaction-red', group), group === 0 ? 1 : 0, 2);
    const cell = randomInt(rng, 0, 15);
    let start = 0;
    for (let previous = 0; previous < index; previous++) start += slotDuration(previous);
    return {
      start,
      showAt: start + 105,
      hideAt: Math.min(STAGE_MS, start + slotDuration(index) - 65),
      go: index % 3 !== red,
      x: 13 + cell % 4 * (74 / 3),
      y: 13 + Math.floor(cell / 4) * (74 / 3),
    };
  },

  reset(stage) {
    stage.hit = false;
    stage.missRecorded = false;
  },

  advance(stage, elapsed) {
    while (stage.task.start < STAGE_MS && elapsed >= stage.task.hideAt) {
      if (stage.task.go && !stage.hit && !stage.missRecorded) {
        stage.apply('missed');
        stage.missRecorded = true;
      }
      const next = stage.taskAt(stage.index + 1);
      if (elapsed < next.start || next.showAt >= next.hideAt) break;
      stage.next(next.start);
    }
  },

  phase(stage, elapsed) {
    const { task, hit } = stage;
    return !hit && elapsed >= task.showAt && elapsed < task.hideAt ? 'target' : 'wait';
  },

  submit(stage, selection, elapsed) {
    const { task } = stage;
    if (this.phase(stage, elapsed) === 'target' && selection === 'target') {
      stage.hit = true;
      return stage.apply(task.go ? 'correct' : 'wrong', elapsed - task.showAt);
    }
    if (selection === 'field' && elapsed - stage.openedAt >= INPUT_GUARD_MS && !stage.hit) {
      stage.hit = true;
      if (task.go) stage.missRecorded = true;
      return stage.apply('wrong');
    }
    return null;
  },
};
