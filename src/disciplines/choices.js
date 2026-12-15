import { INPUT_GUARD_MS } from '../config.js';

export const choices = {
  phase: () => 'answer',

  submit(stage, selection, elapsed) {
    const { task } = stage;
    if (elapsed - stage.openedAt < INPUT_GUARD_MS) return null;
    const limit = task.options?.length ?? task.size ** 2;
    if (!Number.isInteger(selection) || selection < 0 || selection >= limit) return null;
    const outcome = selection === task.answer ? 'correct' : 'wrong';
    const feedback = stage.apply(outcome, elapsed - stage.openedAt);
    stage.next(elapsed);
    return feedback;
  },
};
