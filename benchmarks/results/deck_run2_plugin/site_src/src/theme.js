// theme.js: the stage's half of each Straitjacket theme, synced with src/theme.css.

export const TOKENS = ['paper', 'paper-2', 'ink', 'muted', 'accent', 'accent-2', 'lit', 'shade'];

export const THEMES = {
  paper: {
    colours: { paper: '#f1f4f9', 'paper-2': '#d8e1ee', ink: '#0f172a', muted: '#475569', accent: '#1d4ed8', 'accent-2': '#dc2626', lit: '#ffffff', shade: '#8d9eb8' },
    print: { treatment: 'grade', curve: 0, tone: 0, vignette: 0, grain: 0.22 },
    key: { from: [-0.48, 0.82, 0.38], intensity: 1, softness: 2.2 },
    fill: 1, fog: 0.85, roughness: 0.85, background: 'gradient', line: 1,
  },
  ink: {
    colours: { paper: '#0b101b', 'paper-2': '#162033', ink: '#f1f5f9', muted: '#94a3b8', accent: '#3b82f6', 'accent-2': '#f87171', lit: '#d4deed', shade: '#25334d' },
    print: { treatment: 'grade', curve: 0, tone: 0.06, vignette: 0.55, grain: 0.6 },
    key: { from: [-0.65, 0.65, 0.35], intensity: 1.1, softness: 2 },
    fill: 1.25, fog: 0.9, roughness: 0.78, background: 'gradient', line: 1,
  },
  poster: {
    colours: { paper: '#ff7a38', 'paper-2': '#ff9a62', ink: '#0b1138', muted: '#3b1a3c', accent: '#1c36e0', 'accent-2': '#fff1d6', lit: '#fff1d6', shade: '#0b1138' },
    print: { treatment: 'poster', curve: 0, tone: 0, vignette: 0, grain: 0 },
    key: { from: [-0.6, 0.6, 0.5], intensity: 1, softness: 0 },
    fill: 1, fog: 0, roughness: 1, background: 'flat', line: 1.2,
  },
  halftone: {
    colours: { paper: '#dfeadd', 'paper-2': '#c3d6c4', ink: '#103b2c', muted: '#365e4e', accent: '#1d4ed8', 'accent-2': '#d9385a', lit: '#f1f7ee', shade: '#2c5d4b' },
    print: { treatment: 'halftone', curve: 0, tone: 0, vignette: 0, grain: 0.5 },
    key: { from: [-0.55, 0.65, 0.5], intensity: 1, softness: 1 },
    fill: 0.8, fog: 0.6, roughness: 0.9, background: 'gradient', line: 2.2,
  },
  glyph: {
    colours: { paper: '#0d2647', 'paper-2': '#143660', ink: '#e6f0ff', muted: '#9bb4d6', accent: '#ffd166', 'accent-2': '#ff7b66', lit: '#e6f0ff', shade: '#3f6fb0' },
    print: { treatment: 'glyph', curve: 0, tone: 0, vignette: 0, grain: 0.5 },
    key: { from: [-0.7, 0.5, 0.4], intensity: 1, softness: 0.5 },
    fill: 1.3, fog: 0.4, roughness: 0.9, background: 'flat', line: 2,
  },
};
export const THEME_NAMES = Object.keys(THEMES);
export const DEFAULT_THEME = 'paper';

let pixel = null;
function hex(value) {
  if (!value || !CSS.supports('color', value)) return null;
  if (!pixel) {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    pixel = c.getContext('2d', { willReadFrequently: true });
  }
  pixel.clearRect(0, 0, 1, 1);
  pixel.fillStyle = value;
  pixel.fillRect(0, 0, 1, 1);
  const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data;
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function readTheme(name, root = document.documentElement) {
  const known = THEMES[name] ? name : DEFAULT_THEME, base = THEMES[known];
  const css = getComputedStyle(root), read = (token) => css.getPropertyValue('--' + token).trim();
  const themed = ['paper-2', 'accent', 'accent-2', 'lit', 'shade'].some((t) => hex(read(t)));
  const colours = {};
  for (const token of TOKENS) colours[token] = (themed && hex(read(token))) || base.colours[token];
  return { ...base, name: known, colours, fromCss: themed };
}
