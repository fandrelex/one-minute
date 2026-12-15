import { DISCIPLINES, STAGE_MAX, TOTAL_MAX, VERSION } from './config.js';
import { historyChart, orbit, radar } from './charts.js';
import { icon, logo, shape } from './icons.js';
import { localDate } from './i18n.js';
import { rankFor } from './score.js';
import { ACHIEVEMENTS, streaks } from './statistics.js';

const accent = color => `style="--accent:${color}"`;
const modeLabel = mode => ({ daily: 'challenge', replay: 'replay', training: 'training' })[mode];
const valueOrDash = (value, count) => count ? value : '–';
const dayCount = (days, t) => `${days} ${t(days === 1 ? 'day' : 'days')}`;

export function layout(inner, page, t) {
  return `<header class="site-header"><div class="shell header-inner">
    <button class="brand plain" data-action="home" aria-label="ONE MINUTE · ${t('home')}">${logo()}<span>ONE<span class="brand-space"> </span>MINUTE<span class="lime">.</span></span></button>
    <nav aria-label="ONE MINUTE">
      <button class="nav-button ${page === 'stats' ? 'is-current' : ''}" data-action="stats">${icon('chart')}<span>${t('stats')}</span></button>
      <button class="nav-button ${page === 'settings' ? 'is-current' : ''}" data-action="settings">${icon('settings')}<span>${t('settings')}</span></button>
    </nav>
  </div></header>
  <main id="content" class="shell page page-${page}" tabindex="-1">${inner}</main>
  <footer class="shell site-footer"><span>ONE MINUTE<span class="lime">.</span></span><span>${t('deviceOnly')}</span></footer>`;
}

function metric(symbol, title, value, suffix = '') {
  return `<div class="metric tile"><span class="metric-icon">${icon(symbol)}</span><div><span class="metric-label">${title}</span><div class="metric-value">${value} <small>${suffix}</small></div></div></div>`;
}

function skillTile(discipline, t, detail, action = '') {
  const tag = action ? 'button' : 'article';
  return `<${tag} class="skill-tile tile" ${accent(discipline.color)} ${action}>
    <span class="skill-icon">${icon(discipline.icon)}</span>
    <span class="skill-text"><strong>${t(discipline.id)}</strong><small>${detail}</small></span>
    ${action ? icon('arrow', 'skill-arrow') : ''}
  </${tag}>`;
}

export function homeView(state, date, t, language, available) {
  const completed = Object.hasOwn(state.daily, date);
  const isPending = Boolean(state.pending[date]);
  const streak = streaks(Object.keys(state.daily), date).current;
  const action = completed ? 'replayButton' : isPending ? 'resume' : 'challenge';
  return `<section class="hero">
    <div class="hero-main">
      <div class="date-chip">${icon('calendar')}<span>${localDate(date, language)}</span><i></i><small>UTC</small></div>
      <h1 class="wordmark">ONE <span>MINUTE<span class="lime">.</span></span></h1>
      <p class="tagline">${t('tagline')}</p>
      <p class="hero-copy">${t('subtitle')}</p>
      <div class="hero-actions">
        <button class="button button-primary" data-action="daily">${icon(completed ? 'play' : 'bolt')}<span>${t(action)}</span>${icon('arrow', 'button-end')}</button>
        <button class="button button-secondary" data-action="training">${icon('target')}<span>${t('training')}</span></button>
      </div>
      ${completed ? `<p class="daily-score">${icon('check')}${t('completed')} <strong>${state.daily[date]} / ${TOTAL_MAX}</strong></p>` : ''}
    </div>
    <div class="hero-art" aria-hidden="true">
      <div class="orbit">${orbit()}<div class="orbit-value"><strong>60</strong><span>${t('seconds')}</span></div></div>
      <div class="hero-caption"><span></span> 5 ${t('disciplines')} <b></b> ${TOTAL_MAX} ${t('points')} <span></span></div>
    </div>
  </section>
  <div class="home-metrics">
    ${metric('award', t('record'), valueOrDash(state.totals.best, state.totals.fullCount), '/ ' + TOTAL_MAX)}
    ${metric('flame', t('streak'), streak, t(streak === 1 ? 'day' : 'days'))}
    ${metric('clock', t('nextDaily'), '<span id="daily-clock">00:00:00</span>', 'UTC')}
  </div>
  <section class="lineup"><div class="section-heading"><h2>${t('lineup')}</h2><span>${t('lineupTime')}</span></div>
    <div class="skill-grid">${DISCIPLINES.map(discipline => skillTile(discipline, t, t(`${discipline.id}Short`))).join('')}</div>
  </section>
  ${available ? '' : `<p class="message">${icon('info')}${t('storageUnavailable')}</p>`}`;
}

function pageHeading(title, caption, t) {
  return `<button class="text-button back-link" data-action="home">${icon('back')}${t('back')}</button>
    <header class="page-heading"><h1>${title}</h1>${caption ? `<p>${caption}</p>` : ''}</header>`;
}

export function trainingView(t) {
  return `${pageHeading(t('training'), t('trainingIntro'), t)}
    <div class="training-feature tile"><div class="training-timer">60<small>s</small></div>
      <div><h2>${t('fullRun')}</h2><p>${t('newTasks')}</p></div>
      <button class="button button-primary" data-action="train-all">${icon('play')}${t('play')}</button>
    </div>
    <section class="training-skills"><div class="section-heading"><h2>${t('singleRun')}</h2><span>${t('lineupTime')}</span></div>
      <div class="skill-grid">${DISCIPLINES.map(discipline => skillTile(discipline, t, t(`${discipline.id}Short`), `data-action="train-one" data-id="${discipline.id}"`)).join('')}</div>
    </section>`;
}

export function settingsView(settings, t) {
  const row = (id, symbol, supported = true) => `<div class="setting-row"><span class="metric-icon">${icon(symbol)}</span>
    <div><strong id="label-${id}">${t(id)}</strong><p id="hint-${id}">${t(supported ? `${id}Hint` : 'unsupported')}</p></div>
    <button class="switch" type="button" role="switch" aria-labelledby="label-${id}" aria-describedby="hint-${id}"
      aria-checked="${settings[id] && supported}" data-action="toggle" data-id="${id}" ${supported ? '' : 'disabled'}><span></span></button></div>`;
  return `${pageHeading(t('settings'), '', t)}
    <div class="settings-grid">
      <section class="panel tile"><h2>${t('language')}</h2>
        <div class="setting-row"><span class="metric-icon">${icon('globe')}</span>
          <label for="language">${t('language')}</label>
          <select id="language">${[['auto', t('automatic')], ['de', 'Deutsch'], ['en', 'English']]
            .map(([id, name]) => `<option value="${id}" ${settings.language === id ? 'selected' : ''}>${name}</option>`).join('')}</select>
        </div>
        <h2 class="settings-subheading">${t('feedback')}</h2>
        ${row('sound', 'audio', Boolean(globalThis.AudioContext ?? globalThis.webkitAudioContext))}
        ${row('vibration', 'phone', typeof navigator.vibrate === 'function')}
      </section>
      <section class="panel rules-panel tile"><h2>${t('howTo')}</h2><p>${t('dailyRules')}</p><p>${t('hideRule')}</p><p>${t('rankNote')}</p><p class="version">${t('version')} ${VERSION}</p></section>
    </div>`;
}

export function statsView(state, date, range, t, language) {
  const { totals } = state;
  const streak = streaks(Object.keys(state.daily), date);
  const recent = state.history.slice(0, 8).map(run => `<li><div><strong>${run.full ? t(modeLabel(run.mode)) : t(run.splits[0].id)}</strong><small>${localDate(run.day, language)}</small></div><b>${run.total} <small>/ ${run.full ? TOTAL_MAX : STAGE_MAX}</small></b></li>`).join('');
  return `${pageHeading(t('stats'), '', t)}
    <div class="stat-metrics">${metric('award', t('record'), valueOrDash(totals.best, totals.fullCount), '/ ' + TOTAL_MAX)}
      ${metric('chart', t('fullAverage'), valueOrDash(Math.round(totals.sum / totals.fullCount), totals.fullCount))}
      ${metric('flag', t('allRuns'), totals.count)}
      ${metric('flame', t('bestStreak'), streak.best, t(streak.best === 1 ? 'day' : 'days'))}</div>
    <div class="stats-grid">
      <section class="panel tile"><div class="section-heading chart-heading"><div><h2>${t('chart')}</h2><p>${t('chartHint')}</p></div>
        <div class="segmented">${[7, 30].map(days => `<button data-action="range" data-id="${days}" aria-pressed="${range === days}">${t('last' + days)}</button>`).join('')}</div></div>
        ${historyChart(state.days, date, range, t, language)}
        ${Object.keys(state.days).some(day => day <= date && Date.parse(date) - Date.parse(day) < range * 86400000) ? '' : `<p class="chart-empty">${t('chartEmpty')}</p>`}
      </section>
      <section class="panel tile"><h2>${t('skillRecords')}</h2><div class="skill-bars">
        ${DISCIPLINES.map(discipline => scoreBar(discipline, totals.splits[discipline.id].best, t, totals.splits[discipline.id].count)).join('')}
      </div></section>
    </div>
    <div class="stats-grid stats-lower">
      <section class="panel tile"><div class="section-heading"><h2>${t('achievements')}</h2><span>${Object.keys(state.achievements).length} / ${ACHIEVEMENTS.length}</span></div>
        <ul class="achievement-grid">${ACHIEVEMENTS.map(item => achievement(item, Boolean(state.achievements[item.id]), t)).join('')}</ul></section>
      <section class="panel tile"><h2>${t('recent')}</h2>${recent ? `<ul class="recent">${recent}</ul>` : `<p>${t('recentEmpty')}</p>`}</section>
    </div>`;
}

function achievement(item, earned, t) {
  return `<li class="achievement ${earned ? 'unlocked' : ''}"><span class="metric-icon">${icon(earned ? item.icon : 'lock')}</span><div>
    <strong>${t(item.id)}<span class="sr-only"> · ${t(earned ? 'earned' : 'locked')}</span></strong><small>${t(`${item.id}Desc`)}</small></div></li>`;
}

function scoreBar(discipline, points, t, count = 1) {
  return `<div class="score-bar" ${accent(discipline.color)}><div>${icon(discipline.icon)}<span>${t(discipline.id)}</span><strong>${valueOrDash(points, count)} <small>/ ${STAGE_MAX}</small></strong></div>
    <div class="bar-track"><span style="--width:${points / STAGE_MAX * 100}%"></span></div></div>`;
}

function delta(value, previous) {
  if (previous === null) return '–';
  const difference = value - previous;
  return `${difference > 0 ? '+' : ''}${difference}`;
}

export function resultView(run, state, date, t, language, imageShare) {
  const maximum = run.full ? TOTAL_MAX : STAGE_MAX;
  const streak = streaks(Object.keys(state.daily), date);
  const stats = run.splits.reduce((totals, split) => ({
    correct: totals.correct + split.correct, wrong: totals.wrong + split.wrong, missed: totals.missed + split.missed,
  }), { correct: 0, wrong: 0, missed: 0 });
  const reaction = run.splits.find(split => split.id === 'reaction');
  const record = run.full ? state.totals.best : state.totals.splits[run.splits[0].id].best;
  const { comparison } = run;
  return `<section class="result-hero tile">
    <div class="result-copy">
      <div class="date-chip">${icon('calendar')}${localDate(run.day, language)}<i></i>${t(modeLabel(run.mode))}</div>
      <h1>${run.full ? t('resultTitle') : t(run.splits[0].id)}</h1>
      <div class="result-score"><strong id="score-count" data-score="${run.total}">${run.total}</strong><span>/ ${maximum}</span></div>
      <div class="result-tags">${run.full ? `<span class="rank-tag">${icon('award')}${rankFor(run.total)}</span>` : ''}
        ${comparison.isRecord ? `<span class="record-tag">${icon('spark')}${t('newRecord')}</span>` : ''}</div>
      ${run.full ? `<p class="rank-note">${t('rankNote')}</p>` : ''}
    </div>
    <div class="radar-box"><h2>${t('resultSkill')}</h2>${radar(run.splits, t)}</div>
  </section>
  <section class="result-actions result-export">
    <button class="button button-primary" data-action="share">${icon('share')}${t('share')}</button>
    <button class="button button-secondary" data-action="download">${icon('download')}${t('download')}</button>
    ${imageShare ? `<button class="button button-secondary" data-action="share-image">${icon('share')}${t('shareImage')}</button>` : ''}
  </section>
  <div class="result-metrics">
    ${metric('award', t('record'), record, '/ ' + maximum)}
    ${metric('check', t('correct'), stats.correct)}${metric('close', t('wrong'), stats.wrong)}
    ${reaction ? metric('bolt', t('averageResponse'), reaction.samples ? Math.round(reaction.responseMs / reaction.samples) : '–', 'ms') : ''}
  </div>
  <div class="stats-grid">
    <section class="panel tile"><h2>${t('resultBreakdown')}</h2>
      <div class="skill-bars">${DISCIPLINES.map(discipline => {
        const split = run.splits.find(item => item.id === discipline.id);
        return split ? scoreBar(discipline, split.points, t) : '';
      }).join('')}</div>
      ${stats.missed ? `<p class="minor">${t('missed')} · ${stats.missed}</p>` : ''}
    </section>
    <section class="panel tile comparison"><h2>${t('comparison')}</h2>
      ${comparison.previous === null ? `<p>${t('noPrevious')}</p>` : `<dl><div><dt>${t('previous')} · ${comparison.previous}</dt><dd>${delta(run.total, comparison.previous)}</dd></div>
        ${comparison.previousAverage !== null ? `<div><dt>${t('average')} · ${comparison.previousAverage}</dt><dd>${delta(run.total, comparison.previousAverage)}</dd></div>` : ''}</dl>`}
      <dl><div><dt>${t('streak')}</dt><dd>${dayCount(streak.current, t)}</dd></div><div><dt>${t('bestStreak')}</dt><dd>${dayCount(streak.best, t)}</dd></div></dl>
    </section>
  </div>
  ${run.earned.length ? `<section class="panel tile result-achievements"><h2>${t('earned')}</h2><ul class="achievement-grid">${ACHIEVEMENTS.filter(item => run.earned.includes(item.id)).map(item => achievement(item, true, t)).join('')}</ul></section>` : ''}
  <section class="result-actions">
    <button class="button button-secondary" data-action="again">${icon('play')}${t('again')}</button>
    <button class="text-button" data-action="home">${icon('back')}${t('done')}</button>
  </section>
  <dialog id="share-dialog" class="tile share-dialog"><form method="dialog"><h2>${t('copyFallback')}</h2><textarea readonly aria-label="${t('copyFallback')}" rows="10"></textarea><button class="button button-secondary">${icon('check')}OK</button></form></dialog>`;
}

function progression(run) {
  return `<div class="stage-progress" aria-hidden="true">${run.stages.map((id, index) => `<span class="${index <= run.splits.length ? 'filled' : ''}" ${accent(DISCIPLINES.find(item => item.id === id).color)}></span>`).join('')}</div>`;
}

function frame(run, discipline, contents, t, active = false) {
  return `<main id="content" class="game-frame ${active ? 'is-active' : ''}" ${accent(discipline.color)} tabindex="-1">
    <header class="game-top"><div class="game-brand">${logo()}<span>ONE MINUTE<span class="lime">.</span></span></div>
    <span class="game-mode">${t(modeLabel(run.mode))}</span>
    <button class="button-icon" data-action="exit" aria-label="${t('exit')}" title="${t('exit')}">${icon('close')}</button></header>
    ${progression(run)}
    ${contents}
  </main>`;
}

function demo(id, t) {
  if (id === 'reaction') return `<div class="demo-reaction"><div><span class="target go">${icon('plus')}</span><small>${t('go')}</small></div><div><span class="target stop">${icon('close')}</span><small>${t('stop')}</small></div></div>`;
  if (id === 'math') return `<div class="demo-math"><strong>8 + 5 = ?</strong><div><span>11</span><span>12</span><span class="demo-active">13</span><span>14</span></div></div>`;
  if (id === 'logic') return `<div class="demo-math"><strong>3 · 6 · 9 · ?</strong><div><span>10</span><span class="demo-active">12</span><span>13</span><span>15</span></div></div>`;
  const cells = Array.from({ length: 9 }, (_, index) => {
    const different = index === 5;
    const marked = id === 'memory' && [1, 5].includes(index);
    return `<span class="${marked || (id === 'find' && different) ? 'demo-active' : ''}">${id === 'find' ? shape(different ? 'triangle' : 'diamond') : marked ? icon('spark') : ''}</span>`;
  });
  return `<div class="demo-grid">${cells.join('')}</div>`;
}

export function introView(run, discipline, t, recovered) {
  return frame(run, discipline, `<section class="intro-body">
    <div class="intro-heading"><span class="skill-icon">${icon(discipline.icon)}</span><small>${t('stage')} ${run.splits.length + 1} ${t('of')} ${run.stages.length} · 12 s</small></div>
    <h1>${t(discipline.id)}</h1><p>${t(discipline.id + 'Desc')}</p>
    <div class="demo tile" aria-hidden="true">${demo(discipline.id, t)}</div>
    ${recovered ? `<p class="recover-message">${icon('info')}${t('resumed')}</p>` : ''}
    <button class="button button-primary stage-start" data-action="stage">${icon('play')}${t('startStage')}</button>
  </section>`, t);
}

export function countdownView(run, discipline, t) {
  return frame(run, discipline, `<section class="ready-body"><span class="skill-icon">${icon(discipline.icon)}</span>
    <h1>${t(discipline.id)}</h1><div id="ready-value" class="ready-value">3</div><p>${t('ready')}</p></section>`, t, true);
}

export function activeView(run, discipline, t) {
  return frame(run, discipline, `<div class="stage-hud">
    <div><span class="hud-label">${t('stage')} ${run.splits.length + 1}/${run.stages.length}</span><h1>${t(discipline.id)}</h1></div>
    <div class="hud-score"><strong id="live-score" aria-label="${t('stageScore')}">0</strong><span>${t('points')}</span></div>
    <div class="live-time" title="${t('remaining')}"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28"/><circle id="timer-arc" cx="32" cy="32" r="28" pathLength="1"/></svg><strong id="live-time">12.0</strong></div>
  </div>
  <p id="task-prompt" class="task-prompt"></p>
  <section id="board" class="board"></section>
  <div id="input-feedback" class="input-feedback" aria-hidden="true"></div>`, t, true);
}

export function boardView(stage, elapsed, t) {
  const { task, id, selected } = stage;
  const phase = stage.phase(elapsed);
  if (id === 'reaction') {
    return {
      prompt: phase === 'target' && !task.go ? t('reactionStop') : t('reactionWait'),
      html: `<div class="reaction-field" data-selection="field" aria-label="${t('field')}">${phase === 'target'
        ? `<button class="target ${task.go ? 'go' : 'stop'}" data-selection="target" aria-label="${t(task.go ? 'go' : 'stop')}" style="--x:${task.x}%;--y:${task.y}%">${icon(task.go ? 'plus' : 'close')}</button>` : ''}</div>`,
    };
  }
  if (id === 'find' || id === 'memory') {
    const reveal = phase === 'reveal';
    const prompt = t(id === 'find' ? 'findPrompt' : reveal ? 'memoryReveal' : 'memoryRecall');
    const cells = Array.from({ length: task.size ** 2 }, (_, index) => {
      const shown = id === 'memory' && ((reveal && task.targets.includes(index)) || selected.has(index));
      const label = `${t('memoryCell')} ${index + 1}${shown ? ` · ${t(reveal ? 'marked' : 'selected')}` : ''}`;
      const contents = id === 'find' ? shape(index === task.answer ? task.odd : task.common) : shown ? icon('spark') : '';
      return `<button class="cell ${shown ? 'marked' : ''}" data-selection="${index}" aria-label="${label}" ${reveal || selected?.has(index) ? 'disabled' : ''}>${contents}</button>`;
    }).join('');
    return { prompt, html: `<div class="task-grid ${id}-grid" style="--grid-size:${task.size}">${cells}</div>` };
  }
  const position = (value, index) => `<button class="answer" data-selection="${index}" ${typeof value === 'string' ? `aria-label="${t(value)}"` : ''}>${typeof value === 'string' ? shape(value) : value}</button>`;
  const equation = id === 'math'
    ? `<div class="equation">${task.left} <span>${task.op}</span> ${task.right} <span>=</span> <b>?</b></div>`
    : `<div class="sequence ${task.kind === 'pattern' ? 'sequence-shape' : ''}">${task.sequence.map(value => `<span>${task.kind === 'pattern' ? `<span class="sr-only">${t(value)}</span>${shape(value)}` : value}</span>`).join('')}<b>?</b></div>`;
  return { prompt: t(id === 'math' ? 'pickAnswer' : 'logicPrompt'), html: `<div class="choices">
    ${id === 'logic' ? `<span class="rule-chip">${t(task.kind)}</span>` : ''}${equation}
    <div class="answer-grid">${task.options.map(position).join('')}</div></div>` };
}
