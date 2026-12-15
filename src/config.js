export const VERSION = '1.0.0';
export const CHALLENGE_VERSION = '1';
export const STAGE_MS = 12_000;
export const COUNTDOWN_MS = 3_000;
export const STAGE_MAX = 200;
export const INPUT_GUARD_MS = 200;

export const DISCIPLINES = Object.freeze([
  { id: 'reaction', color: '#bdfb73', icon: 'bolt' },
  { id: 'math', color: '#83d7ff', icon: 'math' },
  { id: 'find', color: '#c4a5ff', icon: 'eye' },
  { id: 'memory', color: '#ffa8cd', icon: 'memory' },
  { id: 'logic', color: '#ffd084', icon: 'logic' },
]);
export const TOTAL_MAX = DISCIPLINES.length * STAGE_MAX;

export const SCORE_RULES = Object.freeze({
  reaction: { base: 21, speed: 9, fast: 180, slow: 710, wrong: 24 },
  math:     { base: 30, speed: 12, fast: 450, slow: 2300, wrong: 34 },
  find:     { base: 25, speed: 10, fast: 380, slow: 1800, wrong: 28 },
  memory:   { base: 47, speed: 12, fast: 480, slow: 2300, wrong: 26 },
  logic:    { base: 38, speed: 12, fast: 520, slow: 2750, wrong: 42 },
});
export const STREAK_STEP = 3;
export const STREAK_BONUS_MAX = 9;
export const RANKS = Object.freeze([
  [950, 'Legend'], [800, 'Genius'], [600, 'Master'],
  [400, 'Thinker'], [200, 'Explorer'], [0, 'Rookie'],
]);
