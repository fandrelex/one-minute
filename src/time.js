import { STAGE_MS } from './config.js';

export const DAY_MS = 86_400_000;
export const utcDay = (wallTime = Date.now()) => new Date(wallTime).toISOString().slice(0, 10);
export const dayStart = day => Date.parse(`${day}T00:00:00.000Z`);
export const offsetDay = (day, offset) => utcDay(dayStart(day) + offset * DAY_MS);
export const untilMidnight = (wallTime = Date.now()) => DAY_MS - wallTime % DAY_MS;

export function formatCountdown(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':');
}

export class StageClock {
  constructor(start, duration = STAGE_MS) {
    this.start = start;
    this.duration = duration;
    this.lastElapsed = 0;
  }

  elapsed(now) {
    this.lastElapsed = Math.min(this.duration, Math.max(this.lastElapsed, now - this.start));
    return this.lastElapsed;
  }

  remaining(now) {
    return this.duration - this.elapsed(now);
  }
}
