const paths = {
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
  math: '<path d="M5 8h6M8 5v6m6 5h5m-5 4h5M4 20 20 4"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  memory: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M9 8h6m-7 5h8m-7 4h6"/>',
  logic: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path d="m14 17 2 2 4-4"/>',
  chart: '<path d="M4 20h16M6 16v-4m6 4V8m6 8V4"/>',
  settings: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="var(--icon-bg,#171621)"/><circle cx="15" cy="17" r="2.5" fill="var(--icon-bg,#171621)"/>',
  calendar: '<rect x="3.5" y="5.5" width="17" height="15" rx="2.5"/><path d="M7.5 3.5v4m9-4v4M4 10h16m-12 5h2m4 0h2"/>',
  award: '<path d="M8 4h8v6a4 4 0 0 1-8 0V4ZM8 6H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 1h8"/>',
  flame: '<path d="M12 22c4 0 7-2.8 7-7 0-3.5-2.3-5.8-4.9-8.1.1 2.2-1.1 3.5-2 4.1C12.8 6.8 10.1 4.2 9 2c.2 4.1-1 6-2.7 8.3C5 12 5 13.8 5 15c0 4.2 3 7 7 7Z"/><path d="M12 22c1.7 0 3-1.4 3-3s-1.3-2.9-3-4c-1.7 1.1-3 2.4-3 4s1.3 3 3 3Z"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  play: '<path d="m9 5 11 7-11 7V5Z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
  spark: '<path d="M12 2.5v3m0 13v3m-9.5-9.5h3m13 0h3m-16-6.5 2 2m9 9 2 2m0-13-2 2m-9 9-2 2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
  share: '<path d="M12 15V3m-5 5 5-5 5 5M6 12H4v9h16v-9h-2"/>',
  flag: '<path d="M5 21V4m0 0c5-4 9 4 14 0v9c-5 4-9-4-14 0"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  audio: '<path d="M3 9h4l5-4v14l-5-4H3V9Zm13 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2M4 9v6m16-6v6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8v.1"/>',
};

export const icon = (name, className = '') => `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? ''}</svg>`;

export const logo = (className = '') => `<svg class="brand-mark ${className}" viewBox="0 0 44 44" fill="none" aria-hidden="true"><rect width="44" height="44" rx="13" fill="#bdfb73"/><path d="M22 8.5a13.5 13.5 0 1 0 13.5 13.5M22 8.5v4.8m13.5 8.7h-4.8" stroke="#171522" stroke-width="2.3" stroke-linecap="round"/><path d="m24 13.5-8 10h5.3L20 30l8-10h-5.3l1.3-6.5Z" fill="#171522"/><circle cx="32.5" cy="11.5" r="2.55" fill="#171522"/></svg>`;

const shapes = {
  circle: '<circle cx="16" cy="16" r="10"/>',
  diamond: '<path d="M16 4 28 16 16 28 4 16Z"/>',
  square: '<rect x="6" y="6" width="20" height="20" rx="2"/>',
  triangle: '<path d="M16 4 28 26H4Z" stroke-linejoin="round"/>',
  arrow: '<path d="M16 4 28 17h-7v10H11V17H4Z" stroke-linejoin="round"/>',
};

export function shape(symbol) {
  const { shape: name, angle = 0, scale = 1, pattern = 'solid' } =
    typeof symbol === 'string' ? { shape: symbol } : symbol;
  const fill = pattern === 'solid' ? 'currentColor' : 'none';
  return `<svg class="shape" viewBox="0 0 32 32" aria-hidden="true"><g transform="translate(16 16) rotate(${angle}) scale(${scale}) translate(-16 -16)" fill="${fill}" stroke="currentColor" stroke-width="2.1">${shapes[name] ?? ''}${pattern === 'dot' ? '<circle cx="16" cy="16" r="2.8" fill="currentColor"/>' : ''}</g></svg>`;
}
