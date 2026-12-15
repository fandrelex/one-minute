import { reaction } from './reaction.js';
import { math } from './math.js';
import { find } from './find.js';
import { memory } from './memory.js';
import { logic } from './logic.js';
import { taskRandom } from '../random.js';

export const disciplines = { reaction, math, find, memory, logic };

export function createTask(id, seed, index) {
  return disciplines[id].create(taskRandom(seed, id, index), index, seed);
}
