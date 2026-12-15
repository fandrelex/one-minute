import { numericOptions, pick, randomInt, shuffled } from '../random.js';
import { choices } from './choices.js';

const SYMBOLS = ['circle', 'diamond', 'triangle', 'square'];

function patternTask(rng, index) {
  const symbols = shuffled(rng, SYMBOLS);
  const period = index < 4 ? [symbols[0], symbols[1]]
    : pick(rng, [[symbols[0], symbols[0], symbols[1]], symbols.slice(0, 3)]);
  const sequence = Array.from({ length: period.length * 2 + 1 }, (_, step) => period[step % period.length]);
  return {
    kind: 'pattern', sequence, period, options: symbols,
    answer: symbols.indexOf(period[sequence.length % period.length]),
  };
}

export const logic = {
  id: 'logic',
  ...choices,
  create(rng, index) {
    if (index % 3 === 1) return patternTask(rng, index);
    const kind = index < 2 ? 'difference' : index < 4 ? 'factor' : pick(rng, ['alternating', 'growing']);
    const first = randomInt(rng, 2, 9 + Math.min(index, 6));
    let step = randomInt(rng, 2, 7);
    if (kind === 'factor') step = randomInt(rng, 2, 3);
    const second = step + randomInt(rng, 1, 4);
    const length = ['alternating', 'growing'].includes(kind) ? 5 : 4;
    const sequence = [first];
    for (let position = 0; position < length; position++) {
      const current = sequence[position];
      const increment = kind === 'alternating' && position % 2 !== 0 ? second
        : kind === 'growing' ? step + position : step;
      sequence.push(kind === 'factor' ? current * step : current + increment);
    }
    const result = sequence.pop();
    const candidates = [-step, -3, -2, -1, 1, 2, 3, step, second].map(delta => result + delta);
    return { kind, sequence, step, second, result, ...numericOptions(rng, result, candidates) };
  },
};
