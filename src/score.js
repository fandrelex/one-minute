import { RANKS, SCORE_RULES, STAGE_MAX, STREAK_BONUS_MAX, STREAK_STEP } from './config.js';

export const freshScore = () => ({
  raw: 0, points: 0, correct: 0, wrong: 0, missed: 0,
  streak: 0, maxStreak: 0, responseMs: 0, samples: 0,
});

export function record(score, discipline, outcome, responseMs = 0) {
  const rules = SCORE_RULES[discipline];
  if (outcome === 'correct') {
    score.correct++;
    score.streak++;
    score.maxStreak = Math.max(score.maxStreak, score.streak);
    const pace = Math.min(1, Math.max(0, (rules.slow - responseMs) / (rules.slow - rules.fast)));
    const bonus = Math.min(STREAK_BONUS_MAX, (score.streak - 1) * STREAK_STEP);
    score.raw = Math.min(STAGE_MAX, score.raw + rules.base + Math.round(pace * rules.speed) + bonus);
    score.responseMs += Math.round(Math.max(0, responseMs));
    score.samples++;
  } else {
    score.streak = 0;
    if (outcome === 'wrong') {
      score.wrong++;
      score.raw -= rules.wrong;
    } else {
      score.missed++;
    }
  }
  score.points = Math.max(0, score.raw);
}

export const totalPoints = splits => splits.reduce((total, split) => total + split.points, 0);
export const rankFor = points => RANKS.find(([minimum]) => points >= minimum)[1];
export const isPerfect = split => split.correct > 0 && !split.wrong && !split.missed && !split.interrupted;
