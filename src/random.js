import { CHALLENGE_VERSION } from './config.js';

export function seededRandom(seed) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.codePointAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ state >>> 15, state | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

export const randomInt = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));
export const pick = (rng, items) => items[randomInt(rng, 0, items.length - 1)];
export const dailySeed = date => `daily:${CHALLENGE_VERSION}:${date}`;
export const taskRandom = (seed, discipline, index) => seededRandom(`${seed}/${discipline}/${index}`);

export function uniqueSeed() {
  const values = globalThis.crypto?.getRandomValues(new Uint32Array(4));
  return values ? [...values].map(value => value.toString(36)).join('-')
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function shuffled(rng, list) {
  const result = [...list];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = randomInt(rng, 0, index);
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

export function numericOptions(rng, answer, candidates) {
  const alternatives = [...new Set(candidates)].filter(value => value !== answer);
  for (let delta = 1; alternatives.length < 3; delta++) {
    if (!alternatives.includes(answer + delta)) alternatives.push(answer + delta);
  }
  const options = shuffled(rng, [answer, ...shuffled(rng, alternatives).slice(0, 3)]);
  return { options, answer: options.indexOf(answer) };
}
