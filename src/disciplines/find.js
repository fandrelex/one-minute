import { randomInt } from '../random.js';
import { choices } from './choices.js';

const variants = [
  { feature: 'shape', values: ['diamond', 'circle', 'square', 'triangle'] },
  { feature: 'angle', values: [0, 90, 180, 270] },
  { feature: 'scale', values: [0.61, 0.88, 1.15] },
  { feature: 'pattern', values: ['solid', 'outline', 'dot'] },
];

export const find = {
  id: 'find',
  ...choices,
  create(rng, index) {
    const size = Math.min(6, 3 + Math.floor(index / 2));
    const { feature, values } = variants[(index + randomInt(rng, 0, index === 0 ? 1 : 3)) % variants.length];
    const variant = randomInt(rng, 0, values.length - 1);
    const different = (variant + randomInt(rng, 1, values.length - 1)) % values.length;
    const common = { shape: 'arrow', angle: 0, scale: 0.92, pattern: 'solid', [feature]: values[variant] };
    const odd = { ...common, [feature]: values[different] };
    return { size, common, odd, feature, answer: randomInt(rng, 0, size * size - 1) };
  },
};
