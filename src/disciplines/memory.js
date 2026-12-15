import { shuffled } from '../random.js';

export const memory = {
  id: 'memory',
  create(rng, index) {
    const size = index < 2 ? 3 : 4;
    const count = Math.min(6, 2 + Math.floor((index + 1) / 2));
    const targets = shuffled(rng, Array.from({ length: size * size }, (_, cell) => cell))
      .slice(0, count).sort((a, b) => a - b);
    return { size, count, targets, revealMs: Math.min(1420, 850 + (count - 2) * 145) };
  },

  reset(stage) {
    stage.selected = new Set();
  },

  phase(stage, elapsed) {
    return elapsed < stage.openedAt + stage.task.revealMs ? 'reveal' : 'recall';
  },

  submit(stage, selection, elapsed) {
    const { selected, task, openedAt } = stage;
    if (this.phase(stage, elapsed) !== 'recall' || !Number.isInteger(selection) ||
        selection < 0 || selection >= task.size ** 2 || selected.has(selection)) return null;
    selected.add(selection);
    if (!task.targets.includes(selection)) {
      const feedback = stage.apply('wrong');
      stage.next(elapsed);
      return feedback;
    }
    if (selected.size === task.count) {
      const feedback = stage.apply('correct', elapsed - openedAt - task.revealMs);
      stage.next(elapsed);
      return feedback;
    }
    return 'partial';
  },
};
