import { DISCIPLINES, STAGE_MAX, TOTAL_MAX } from './config.js';
import { localDate } from './i18n.js';
import { offsetDay } from './time.js';

export function orbit() {
  const ticks = Array.from({ length: 60 }, (_, index) => {
    const strong = index % 5 === 0;
    return `<line x1="180" y1="${strong ? 24 : 27}" x2="180" y2="33" transform="rotate(${index * 6} 180 180)" stroke="${index < 47 ? '#bdfb73' : '#6e627e'}" opacity="${strong ? 0.88 : 0.42}"/>`;
  }).join('');
  return `<svg class="orbit-svg" viewBox="0 0 360 360" aria-hidden="true">
    <defs><radialGradient id="orbit-glow"><stop stop-color="#bdfb73" stop-opacity=".12"/><stop offset="1" stop-color="#bdfb73" stop-opacity="0"/></radialGradient></defs>
    <circle cx="180" cy="180" r="151" fill="url(#orbit-glow)"/>
    <g fill="none" stroke="#ada2be" stroke-opacity=".27">
      <circle cx="180" cy="180" r="168" stroke-dasharray="2 7"/>
      <circle cx="180" cy="180" r="131"/><circle cx="180" cy="180" r="113" stroke-dasharray="1 6"/>
      <path d="M180 4v39m0 274v39M4 180h39m274 0h39"/>
    </g>
    <circle cx="180" cy="180" r="137" pathLength="100" fill="none" stroke="#bdfb73" stroke-width="2.3" stroke-dasharray="76 24" stroke-linecap="round" transform="rotate(-90 180 180)"/>
    ${ticks}
    <circle cx="180" cy="43" r="4" fill="#bdfb73"/>
    <circle cx="55" cy="235" r="3" fill="#c4a5ff"/><circle cx="299" cy="257" r="3" fill="#83d7ff"/>
  </svg>`;
}

export function radar(splits, t) {
  const points = DISCIPLINES.map(({ id }) => splits.find(split => split.id === id)?.points ?? 0);
  const position = (index, radius) => {
    const angle = -Math.PI / 2 + index * 2 * Math.PI / DISCIPLINES.length;
    return [135 + radius * Math.cos(angle), 124 + radius * Math.sin(angle)];
  };
  const polygon = values => values.map((value, index) => position(index, value).join(',')).join(' ');
  const rings = [0.25, 0.5, 0.75, 1].map(factor =>
    `<polygon points="${polygon(points.map(() => factor * 73))}" fill="none" stroke="#3b354b"/>`).join('');
  const axes = DISCIPLINES.map(({ id, color }, index) => {
    const [x, y] = position(index, 73);
    const [labelX, labelY] = position(index, 101);
    const [pointX, pointY] = position(index, points[index] / STAGE_MAX * 73);
    const hasSplit = splits.some(split => split.id === id);
    return `<path d="M135 124 ${x} ${y}" stroke="#3b354b"/>
      <text x="${labelX}" y="${labelY + 4}" fill="${color}" text-anchor="middle">${t(id)}</text>
      ${hasSplit ? `<circle cx="${pointX}" cy="${pointY}" r="3" fill="${color}"/>` : ''}`;
  }).join('');
  const summary = DISCIPLINES.map(({ id }, index) => `${t(id)} ${splits.some(split => split.id === id) ? points[index] : '–'}`).join(', ');
  return `<svg class="radar" viewBox="0 0 270 230" role="img" aria-label="${t('resultSkill')}. ${summary}">
    ${rings}
    ${splits.length > 1 ? `<polygon class="radar-fill" points="${polygon(points.map(value => value / STAGE_MAX * 73))}" fill="#bdfb73" fill-opacity=".16" stroke="#bdfb73" stroke-width="2"/>` : ''}
    ${axes}
  </svg>`;
}

export function historyChart(days, date, range, t, language) {
  const dates = Array.from({ length: range }, (_, index) => offsetDay(date, index - range + 1));
  const values = dates.map(day => days[day] ?? null);
  const dateLabel = day => localDate(day, language, { day: 'numeric', month: 'short' });
  const point = (index, value) => [41 + index * 422 / (range - 1), 135 - value / TOTAL_MAX * 112];
  const grid = [0, 250, 500, 750, 1000].map(value => {
    const [, y] = point(0, value);
    return `<path d="M41 ${y}H463" stroke="#3c354c"/><text x="33" y="${y + 4}" text-anchor="end">${value}</text>`;
  }).join('');
  const observed = values.flatMap((value, index) => value === null ? [] : [{ value, index }]);
  const line = observed.map(({ index, value }) => point(index, value).join(',')).join(' ');
  const dots = observed.map(({ index, value }) => {
    const [x, y] = point(index, value);
    return `<circle cx="${x}" cy="${y}" r="4.3" fill="#bdfb73"><title>${dateLabel(dates[index])} · ${value} ${t('points')}</title></circle>`;
  }).join('');
  const labels = [0, Math.floor((range - 1) / 2), range - 1].map((index, position) => {
    const [x] = point(index, 0);
    return `<text x="${x}" y="160" text-anchor="${['start', 'middle', 'end'][position]}">${dateLabel(dates[index])}</text>`;
  }).join('');
  return `<svg class="history-chart" viewBox="0 0 480 172" role="img" aria-label="${t('chart')}. ${observed.map(({ index, value }) => `${dateLabel(dates[index])}: ${value}`).join(', ') || t('chartEmpty')}">
    ${grid}${labels}<polyline points="${line}" stroke="#bdfb73" stroke-width="2" fill="none" stroke-linejoin="round"/>${dots}</svg>`;
}
