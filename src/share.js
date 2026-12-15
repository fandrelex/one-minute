import { DISCIPLINES, STAGE_MAX, TOTAL_MAX } from './config.js';
import { localDate } from './i18n.js';
import { rankFor } from './score.js';

const emoji = { reaction: '⚡', math: '🔢', find: '👁', memory: '💭', logic: '🧩' };
const modeKey = { daily: 'challenge', replay: 'replay', training: 'training' };
const filled = points => Math.round(points / STAGE_MAX * 5);
const max = run => run.full ? TOTAL_MAX : STAGE_MAX;
const streakText = (streak, t) => `${streak} ${t(streak === 1 ? 'day' : 'days')}`;

export function resultText(run, streak, t, language, url) {
  const tiles = run.splits.map(split => {
    const count = filled(split.points);
    return `${emoji[split.id]} ${t(split.id)}  ${'🟩'.repeat(count)}${'⬜'.repeat(5 - count)}`;
  });
  return [
    '🧠 ONE MINUTE',
    `📅 ${localDate(run.day, language, { day: '2-digit', month: '2-digit', year: 'numeric' })} · ${t(modeKey[run.mode])}`,
    '', ...tiles, '', `🏆 ${run.total} / ${max(run)}`, `🔥 ${t('streak')}: ${streakText(streak, t)}`,
    '', t('sharePrompt'), url,
  ].join('\n');
}

function roundBox(context, x, y, width, height, radius, fill, border) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  if (border) {
    context.strokeStyle = border;
    context.lineWidth = 2;
    context.stroke();
  }
}

function text(context, value, x, y, size, color, weight = 700, align = 'left', family = 'system-ui') {
  context.font = `${weight} ${size}px ${family}`;
  context.textAlign = align;
  context.textBaseline = 'middle';
  context.fillStyle = color;
  context.fillText(value, x, y);
}

export async function resultImage(run, streak, t, language, url) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const glow = context.createRadialGradient(950, 60, 10, 850, 90, 950);
  glow.addColorStop(0, '#463758');
  glow.addColorStop(1, '#16131f');
  context.fillStyle = glow;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#d1b4df26';
  for (let x = 660; x < 1200; x += 16) {
    for (let y = 16; y < 630; y += 16) context.fillRect(x, y, 2, 2);
  }
  roundBox(context, 38, 35, 1124, 560, 29, '#1e192be8', '#504463');
  roundBox(context, 79, 76, 52, 52, 14, '#bdfb73');
  context.strokeStyle = '#171522';
  context.lineWidth = 3;
  context.beginPath();
  context.arc(105, 102, 16, 0, Math.PI * 1.53);
  context.stroke();
  text(context, 'ϟ', 105, 105, 33, '#171522', 850, 'center');
  text(context, 'ONE MINUTE.', 146, 104, 35, '#f5f2fa', 850);
  text(context, localDate(run.day, language), 81, 163, 22, '#c5b8d5', 620);
  text(context, t(modeKey[run.mode]), 81, 194, 19, '#c5b8d5', 620);
  text(context, String(run.total), 74, 287, 127, '#bdfb73', 850, 'left', 'monospace');
  text(context, `/ ${max(run)}`, 82, 365, 35, '#e8dff0', 740, 'left', 'monospace');
  if (run.full) {
    roundBox(context, 81, 406, 220, 49, 23, '#3a3150', '#5c4d72');
    text(context, rankFor(run.total), 191, 432, 25, '#eadcff', 740, 'center');
  }
  text(context, `${t('streak')} · ${streakText(streak, t)}`, 82, 507, 24, '#ffd084', 720);
  const rows = DISCIPLINES.flatMap(discipline => {
    const split = run.splits.find(item => item.id === discipline.id);
    return split ? [{ ...discipline, points: split.points }] : [];
  });
  rows.forEach(({ id, color, points }, index) => {
    const y = 100 + (5 - rows.length) * 32 + index * 75;
    roundBox(context, 551, y, 553, 61, 13, '#282037', '#463b56');
    text(context, t(id), 573, y + 31, 24, color, 750);
    for (let tile = 0; tile < 5; tile++) {
      roundBox(context, 790 + tile * 35, y + 19, 25, 24, 5, tile < filled(points) ? color : '#514561');
    }
    text(context, String(points), 1083, y + 31, 23, '#f5f2fa', 740, 'right', 'monospace');
  });
  let address = url;
  try {
    const parsedUrl = new URL(url);
    address = (parsedUrl.host + parsedUrl.pathname).replace(/\/$/, '');
  } catch { /* Use the original address. */ }
  text(context, address.length < 55 ? address : 'ONE MINUTE', 1104, 533, 19, '#c5b8d5', 630, 'right', 'monospace');
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}

export function downloadImage(blob, day) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `one-minute-${day}.png`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
