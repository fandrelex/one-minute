import { numericOptions, pick, randomInt } from '../random.js';
import { choices } from './choices.js';

export const math = {
  id: 'math',
  ...choices,
  create(rng, index) {
    const level = Math.min(index, 9);
    const op = index < 2 ? pick(rng, ['+', '−'])
      : index === 2 ? '×' : index === 3 ? '÷' : pick(rng, ['+', '−', '×', '÷']);
    let left = randomInt(rng, 2, 8 + level * 3);
    let right = randomInt(rng, 1, 7 + level * 2);
    let result;
    if (op === '+') result = left + right;
    if (op === '−') {
      if (right > left) [left, right] = [right, left];
      result = left - right;
    }
    if (op === '×') {
      left = randomInt(rng, 2, 5 + Math.floor(level / 2));
      right = randomInt(rng, 2, 6 + Math.floor(level / 2));
      result = left * right;
    }
    if (op === '÷') {
      result = randomInt(rng, 2, 6 + level);
      right = randomInt(rng, 2, 4 + Math.floor(level / 2));
      left = result * right;
    }
    const candidates = [-5, -3, -2, -1, 1, 2, 3, 5]
      .map(delta => result + delta).filter(value => value >= 0);
    return { left, right, op, result, ...numericOptions(rng, result, candidates) };
  },
};
