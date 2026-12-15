import { STAGE_MS } from './config.js';
import { createTask, disciplines } from './disciplines/index.js';
import { freshScore, record } from './score.js';
import { StageClock } from './time.js';

export class Stage {
  constructor(id, seed, start) {
    this.id = id;
    this.seed = seed;
    this.discipline = disciplines[id];
    this.clock = new StageClock(start);
    this.score = freshScore();
    this.index = 0;
    this.load(0);
  }

  taskAt(index) {
    return createTask(this.id, this.seed, index);
  }

  load(at) {
    this.task = this.taskAt(this.index);
    this.openedAt = at;
    this.discipline.reset?.(this);
  }

  next(at) {
    this.index++;
    this.load(at);
  }

  advance(now) {
    const elapsed = this.clock.elapsed(now);
    this.discipline.advance?.(this, elapsed);
    return elapsed;
  }

  phase(elapsed) {
    return this.discipline.phase(this, elapsed);
  }

  submit(selection, now) {
    const elapsed = this.advance(now);
    return elapsed < STAGE_MS ? this.discipline.submit(this, selection, elapsed) : null;
  }

  apply(outcome, responseMs) {
    record(this.score, this.id, outcome, responseMs);
    return outcome;
  }

  snapshot(interrupted = false) {
    return { id: this.id, ...this.score, interrupted };
  }
}
