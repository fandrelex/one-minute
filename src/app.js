import { COUNTDOWN_MS, DISCIPLINES, STAGE_MS } from './config.js';
import { Feedback } from './audio.js';
import { resolveLanguage, translator } from './i18n.js';
import { uniqueSeed } from './random.js';
import { Stage } from './session.js';
import { downloadImage, resultImage, resultText } from './share.js';
import { streaks } from './statistics.js';
import { GameStore, makeRun, openSplit, STORAGE_KEY } from './storage.js';
import { formatCountdown, untilMidnight, utcDay } from './time.js';
import {
  activeView, boardView, countdownView, homeView, introView, layout,
  resultView, settingsView, statsView, trainingView,
} from './views.js';

const root = document.querySelector('#app');
const status = document.querySelector('#status');
const toast = document.querySelector('#toast');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const ownTab = uniqueSeed();
const ids = DISCIPLINES.map(discipline => discipline.id);
const playUrl = new URL('./', location.href).href;
let storage;
try { storage = window.localStorage; } catch { /* A session-only save still works. */ }
const store = new GameStore(storage);
const feedback = new Feedback(store.read().settings);

let language = resolveLanguage(store.read().settings.language);
let t = translator(language);
let page = 'home';
let shownDate = utcDay();
let range = 7;
let run;
let stage;
let result;
let countStart;
let countValue;
let boardKey;
let hiddenAt;
let stageUi;
let animationId;
let toastTimer;
let answerTimer;
let pngFile;
let pngLoading;

function setPage(next, focus = true) {
  cancelAnimationFrame(animationId);
  clearTimeout(answerTimer);
  page = next;
  render(focus);
}

function discipline() {
  return DISCIPLINES.find(item => item.id === run.stages[run.splits.length]);
}

function render(focus = true) {
  const state = store.read();
  language = resolveLanguage(state.settings.language);
  t = translator(language);
  document.documentElement.lang = language;
  feedback.settings = state.settings;
  const playing = ['intro', 'countdown', 'active'].includes(page);
  document.body.classList.toggle('in-game', playing);
  document.body.classList.toggle('no-scroll', page === 'countdown' || page === 'active');
  let html;
  if (page === 'intro') html = introView(run, discipline(), t, run.splits.at(-1)?.interrupted);
  if (page === 'countdown') html = countdownView(run, discipline(), t);
  if (page === 'active') html = activeView(run, discipline(), t);
  if (!playing) {
    shownDate = utcDay();
    if (page === 'home') html = homeView(state, shownDate, t, language, store.available);
    if (page === 'training') html = trainingView(t);
    if (page === 'settings') html = settingsView(state.settings, t);
    if (page === 'stats') html = statsView(state, shownDate, range, t, language);
    if (page === 'result') html = resultView(result, state, shownDate, t, language, canShareImage());
    html = layout(html, page, t);
  }
  root.innerHTML = html;
  if (focus) {
    window.scrollTo(0, 0);
    document.querySelector('#content').focus({ preventScroll: true });
  }
  updateDayClock();
}

function updateDayClock() {
  const node = document.querySelector('#daily-clock');
  if (node) node.textContent = formatCountdown(untilMidnight());
}

function tell(message, visible = false) {
  status.textContent = '';
  requestAnimationFrame(() => { status.textContent = message; });
  if (!visible) return;
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3400);
}

function begin(mode, stages = ids) {
  feedback.unlock();
  const day = utcDay();
  run = mode === 'daily'
    ? store.startDaily(day, stages, ownTab)
    : makeRun('training', day, uniqueSeed(), stages);
  stage = null;
  result = null;
  if (run.splits.length === run.stages.length) finish();
  else setPage('intro');
}

function beginCountdown() {
  if (page !== 'intro') return;
  feedback.unlock();
  const now = performance.now();
  countStart = now;
  countValue = null;
  setPage('countdown');
  tickCountdown(now);
}

function tickCountdown(now) {
  if (page !== 'countdown') return;
  if (document.hidden) {
    setPage('intro', false);
    return;
  }
  const elapsed = now - countStart;
  if (elapsed >= COUNTDOWN_MS) {
    startStage();
    return;
  }
  const remaining = Math.ceil((COUNTDOWN_MS - elapsed) / 1000);
  if (remaining !== countValue) {
    countValue = remaining;
    const value = document.querySelector('#ready-value');
    value.classList.remove('tick');
    value.textContent = remaining;
    void value.offsetWidth;
    value.classList.add('tick');
    feedback.play('countdown');
  }
  animationId = requestAnimationFrame(tickCountdown);
}

function abandoned() {
  run = null;
  stage = null;
  setPage('home');
  tell(t('closed'), true);
}

function startStage() {
  const id = discipline().id;
  run.active = openSplit(id);
  if (!store.checkpoint(run)) return abandoned();
  feedback.play('start');
  setPage('active');
  stageUi = {
    board: document.querySelector('#board'), prompt: document.querySelector('#task-prompt'),
    score: document.querySelector('#live-score'), clock: document.querySelector('#live-time'),
    arc: document.querySelector('#timer-arc'), flash: document.querySelector('#input-feedback'),
  };
  boardKey = '';
  hiddenAt = null;
  const now = performance.now();
  stage = new Stage(id, run.seed, now);
  tickStage(now);
}

function tickStage(now) {
  if (page !== 'active') return;
  const previousMisses = stage.score.missed;
  const elapsed = stage.advance(now);
  if (elapsed >= STAGE_MS) {
    tell(t('timeUp'));
    endStage();
    return;
  }
  if (stage.score.missed !== previousMisses && !saveStage()) return;
  const remaining = STAGE_MS - elapsed;
  const display = (Math.ceil(remaining / 100) / 10).toFixed(1);
  if (stageUi.clock.textContent !== display) {
    stageUi.clock.textContent = display;
    stageUi.clock.parentElement.classList.toggle('low', remaining <= 3000);
  }
  stageUi.arc.style.strokeDashoffset = String(elapsed / STAGE_MS);
  paintBoard(elapsed);
  animationId = requestAnimationFrame(tickStage);
}

function paintBoard(elapsed, preserveFocus = false) {
  const key = `${stage.index}:${stage.phase(elapsed)}:${stage.selected?.size ?? 0}`;
  if (key === boardKey) return;
  boardKey = key;
  const focused = document.activeElement?.dataset.selection;
  const { prompt, html } = boardView(stage, elapsed, t);
  stageUi.prompt.textContent = prompt;
  stageUi.board.innerHTML = html;
  if (preserveFocus && focused !== undefined) {
    const options = [...stageUi.board.querySelectorAll('button:not(:disabled)')];
    (options.find(button => button.dataset.selection === focused) ?? options[0])?.focus({ preventScroll: true });
  }
}

function saveStage() {
  run.active = stage.snapshot();
  if (store.checkpoint(run)) return true;
  abandoned();
  return false;
}

function handleAnswer(selection, preserveFocus) {
  if (page !== 'active') return;
  const now = performance.now();
  if (!stage || stage.clock.remaining(now) <= 0) return;
  const previousMisses = stage.score.missed;
  const outcome = stage.submit(/^\d+$/.test(selection) ? Number(selection) : selection, now);
  if (outcome && outcome !== 'partial') {
    stageUi.score.textContent = stage.score.points;
    stageUi.flash.textContent = t(outcome);
    stageUi.flash.className = `input-feedback ${outcome === 'wrong' ? 'is-wrong' : ''}`;
    void stageUi.flash.offsetWidth;
    stageUi.flash.classList.add('flash');
    clearTimeout(answerTimer);
    const flash = stageUi.flash;
    answerTimer = setTimeout(() => { flash.textContent = ''; }, 430);
  }
  if (outcome) feedback.play(outcome);
  if ((outcome && outcome !== 'partial') || stage.score.missed !== previousMisses) {
    if (!saveStage()) return;
  }
  paintBoard(stage.clock.elapsed(now), preserveFocus);
}

function endStage(interrupted = false, proceed = true) {
  if (page !== 'active' || !stage) return;
  run.splits.push(stage.snapshot(interrupted));
  stage = null;
  run.active = null;
  if (!store.checkpoint(run)) return abandoned();
  if (!proceed) {
    setPage('home');
  } else if (run.splits.length === run.stages.length) {
    finish();
  } else {
    feedback.play('stage');
    setPage('intro');
  }
}

function finish() {
  result = store.finish(run);
  if (!result) return abandoned();
  pngFile = null;
  pngLoading = null;
  setPage('result');
  feedback.play(result.comparison.isRecord ? 'record' : 'finish');
  animateScore();
  prepareImage();
}

function animateScore() {
  if (reducedMotion.matches || !result.total) return;
  const node = document.querySelector('#score-count');
  node.setAttribute('aria-label', String(result.total));
  const start = performance.now();
  const total = result.total;
  const tick = now => {
    if (!node.isConnected) return;
    const progress = Math.min(1, Math.max(0, (now - start) / 760));
    node.textContent = Math.round(total * (1 - (1 - progress) ** 3));
    if (progress < 1) animationId = requestAnimationFrame(tick);
  };
  animationId = requestAnimationFrame(tick);
}

function currentStreak() {
  return streaks(Object.keys(store.read().daily), utcDay()).current;
}

function canShareImage() {
  try {
    return Boolean(pngFile && navigator.canShare?.({ files: [pngFile] }));
  } catch {
    return false;
  }
}

function prepareImage() {
  if (pngLoading) return pngLoading;
  const generatingFor = result;
  pngLoading = resultImage(result, currentStreak(), t, language, playUrl).then(blob => {
    if (generatingFor !== result || !blob) return null;
    pngFile = new File([blob], `one-minute-${result.day}.png`, { type: 'image/png' });
    if (page === 'result' && canShareImage() && !document.querySelector('[data-action="share-image"]')) {
      const button = document.createElement('button');
      button.className = 'button button-secondary';
      button.dataset.action = 'share-image';
      button.textContent = t('shareImage');
      document.querySelector('[data-action="download"]').after(button);
    }
    return pngFile;
  }).catch(() => null);
  return pngLoading;
}

async function share(image = false) {
  if (!result) return;
  const file = pngFile;
  const text = resultText(result, currentStreak(), t, language, playUrl);
  try {
    if (image && canShareImage()) {
      await navigator.share({ title: 'ONE MINUTE', files: [file] });
      tell(t('shared'), true);
      return;
    }
    if (!image && navigator.share) {
      await navigator.share({ title: 'ONE MINUTE', text });
      tell(t('shared'), true);
      return;
    }
  } catch (error) {
    if (error.name === 'AbortError') return;
  }
  if (image && file) {
    downloadImage(file, result.day);
    tell(t('saved'), true);
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    tell(t('copied'), true);
  } catch {
    const dialog = document.querySelector('#share-dialog');
    if (!dialog) return;
    const textarea = dialog.querySelector('textarea');
    textarea.value = text;
    dialog.showModal();
    textarea.focus();
    textarea.select();
  }
}

async function saveImage() {
  if (!result) return;
  const day = result.day;
  const file = pngFile ?? await prepareImage();
  if (!file) return tell(t('shareFailed'), true);
  downloadImage(file, day);
  tell(t('saved'), true);
}

function activate(action, id) {
  switch (action) {
    case 'home': case 'training': case 'settings': case 'stats': setPage(action); break;
    case 'daily': begin('daily'); break;
    case 'train-all': begin('training'); break;
    case 'train-one': if (ids.includes(id)) begin('training', [id]); break;
    case 'stage': beginCountdown(); break;
    case 'exit':
      if (page === 'active') endStage(true, false);
      else setPage('home');
      break;
    case 'again':
      if (run.mode === 'training') begin('training', run.stages);
      else begin('daily');
      break;
    case 'range':
      range = Number(id);
      render(false);
      document.querySelector(`[data-action="range"][data-id="${id}"]`)?.focus({ preventScroll: true });
      break;
    case 'toggle':
      store.settings({ [id]: !store.read().settings[id] });
      render(false);
      document.querySelector(`[data-action="toggle"][data-id="${id}"]`)?.focus({ preventScroll: true });
      if (id === 'sound') {
        feedback.unlock();
        feedback.play('correct');
      }
      break;
    case 'share': share(); break;
    case 'share-image': share(true); break;
    case 'download': saveImage(); break;
  }
}

root.addEventListener('click', event => {
  const control = event.target.closest('[data-action], [data-selection]');
  if (!control || control.disabled) return;
  if (control.dataset.action) activate(control.dataset.action, control.dataset.id);
  else handleAnswer(control.dataset.selection, event.detail === 0);
});

root.addEventListener('change', event => {
  if (event.target.id !== 'language') return;
  store.settings({ language: event.target.value });
  render(false);
  document.querySelector('#language').focus({ preventScroll: true });
});

document.addEventListener('visibilitychange', () => {
  if (page === 'countdown' && document.hidden) setPage('intro', false);
  if (page !== 'active') return;
  const now = performance.now();
  if (document.hidden) {
    hiddenAt = { wall: Date.now(), remaining: stage.clock.remaining(now) };
    return;
  }
  cancelAnimationFrame(animationId);
  const sleptPastDeadline = hiddenAt && Date.now() - hiddenAt.wall >= hiddenAt.remaining &&
    stage.clock.remaining(now) > 0;
  hiddenAt = null;
  if (sleptPastDeadline) endStage(true);
  else tickStage(now);
});
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  if (page === 'active') endStage(true);
  if (page === 'countdown') setPage('intro');
});
window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY) return;
  if (run?.mode === 'daily' && ['intro', 'countdown', 'active'].includes(page) &&
      store.read().pending[run.day]?.owner !== ownTab) abandoned();
  if (['home', 'stats'].includes(page)) render(false);
});
setInterval(() => {
  if (['home', 'stats'].includes(page) && utcDay() !== shownDate) render(false);
  else if (page === 'home') updateDayClock();
}, 300);

render(false);
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* Online play remains available. */ });
}
