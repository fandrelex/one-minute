import { dailySeed, uniqueSeed } from './random.js';
import { freshScore, totalPoints } from './score.js';
import { addResult, newTotals } from './statistics.js';
import { offsetDay } from './time.js';

export const STORAGE_KEY = 'one-minute:state';
export const SCHEMA_VERSION = 1;

export const initialState = () => ({
  version: SCHEMA_VERSION, settings: { language: 'auto', sound: true, vibration: true },
  pending: {}, daily: {}, days: {}, history: [], achievements: {}, totals: newTotals(),
});

export function migrate(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return initialState();
  if (value.version > SCHEMA_VERSION) throw new RangeError('Unsupported save version');
  if (value.version !== 0 && value.version !== SCHEMA_VERSION) return initialState();
  const baseline = initialState();
  return { ...baseline, ...value, version: SCHEMA_VERSION,
    settings: { ...baseline.settings, ...value.settings } };
}

export class GameStore {
  constructor(storage) {
    this.storage = storage;
    this.memory = initialState();
    this.available = Boolean(storage);
  }

  read() {
    if (!this.available) return this.memory;
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      this.memory = raw ? migrate(JSON.parse(raw)) : initialState();
    } catch (error) {
      if (error instanceof SyntaxError) this.memory = initialState();
      else this.available = false;
    }
    return this.memory;
  }

  update(updater) {
    const state = this.read();
    const result = updater(state);
    if (this.available && result !== false && result !== null) {
      try {
        this.storage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        this.available = false;
      }
    }
    return result;
  }

  settings(values) {
    this.update(state => Object.assign(state.settings, values));
  }

  startDaily(day, stages, owner) {
    return this.update(state => {
      if (Object.hasOwn(state.daily, day)) return makeRun('replay', day, dailySeed(day), stages);
      for (const oldDay of Object.keys(state.pending)) {
        if (oldDay < offsetDay(day, -7)) delete state.pending[oldDay];
      }
      const run = state.pending[day] ?? makeRun('daily', day, dailySeed(day), stages);
      if (run.active) {
        run.splits.push({ ...run.active, interrupted: true });
        run.active = null;
      }
      run.owner = owner;
      state.pending[day] = run;
      return structuredClone(run);
    });
  }

  checkpoint(run) {
    if (run.mode !== 'daily') return true;
    return this.update(state => {
      if (state.pending[run.day]?.owner !== run.owner) return false;
      state.pending[run.day] = structuredClone(run);
      return true;
    });
  }

  finish(run) {
    if (run.active || run.splits.length !== run.stages.length) return null;
    return this.update(state => {
      const existing = state.history.find(item => item.id === run.id);
      if (existing) return existing;
      if (run.mode === 'daily') {
        if (Object.hasOwn(state.daily, run.day) || state.pending[run.day]?.owner !== run.owner) return null;
        delete state.pending[run.day];
      }
      const result = {
        id: run.id, mode: run.mode, day: run.day, splits: run.splits, finished: Date.now(),
        full: run.stages.length > 1, total: totalPoints(run.splits),
      };
      addResult(state, result);
      return result;
    });
  }
}

export function makeRun(mode, day, seed, stages) {
  return { id: uniqueSeed(), seed, mode, day, stages: [...stages], splits: [], active: null };
}

export const openSplit = id => ({ id, ...freshScore(), interrupted: false });
