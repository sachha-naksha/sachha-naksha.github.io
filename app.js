import { DT, step, distance, simulate } from './lorenz.js';

const $ = (id) => document.getElementById(id);
const colors = { blue: '#57baff', pink: '#ff62bd', purple: '#ad72ff', grid: '#252337', muted: '#aaa6bf' };
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const form = $('initial-form');
const fields = ['x0', 'y0', 'z0'].map($);
const epsilon = $('epsilon');
const canvas = $('attractor');
const ctx = canvas.getContext('2d');
const chart = $('separation-chart');
const chartCtx = chart.getContext('2d');
const backdrop = $('background');
const bg = backdrop.getContext('2d');
const MAX_POINTS = Math.round(25 / DT) + 1;
const MAX_SAMPLES = Math.round(100 / (DT * 10)) + 1;
let a, b, pointsA, pointsB, samples, ticks, initialDistance;
let running = !reducedMotion.matches;
let backgroundPaused = reducedMotion.matches;
let experimentVisible = false;
let heroVisible = true;
let accumulator = 0;
let lastFrame = null;
let lastPaint = 0;
let backgroundPhase = 0;
let speed = 4;
let currentInitial = [1, 1, 1];
let currentEpsilon = 0.001;
let viewBounds;

// A separate, decorative orbit establishes the background's butterfly shape.
// The experiment below always starts from the actual user-selected coordinates.
const backgroundOrbit = simulate([1, 1, 1], 22000).slice(4000).filter((_, i) => i % 3 === 0);

function fit(target, context) {
  const box = target.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, box.width);
  const h = Math.max(1, box.height);
  const pw = Math.round(w * dpr);
  const ph = Math.round(h * dpr);
  if (target.width !== pw || target.height !== ph) {
    target.width = pw;
    target.height = ph;
  }
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [w, h];
}

function format(value) {
  if (value === 0) return '0';
  if (value < 0.0001 || value >= 10000) return value.toExponential(2);
  return value.toPrecision(3);
}

function setRunning(value) {
  running = value;
  accumulator = 0;
  $('pause').textContent = running ? 'Pause' : 'Resume';
  $('pause').setAttribute('aria-pressed', String(!running));
}

function setBackgroundPaused(value) {
  backgroundPaused = value;
  $('motion-toggle').textContent = value ? 'Resume background' : 'Pause background';
  $('motion-toggle').setAttribute('aria-pressed', String(value));
}

function reset(initial = currentInitial, delta = currentEpsilon) {
  currentInitial = [...initial];
  currentEpsilon = delta;
  a = [...initial];
  b = [initial[0] + delta, initial[1], initial[2]];
  pointsA = [[...a]];
  pointsB = [[...b]];
  initialDistance = distance(a, b);
  viewBounds = { minX: Math.min(-30, a[0] - 3), maxX: Math.max(30, b[0] + 3), minZ: Math.min(-2, a[2] - 3), maxZ: Math.max(53, a[2] + 3) };
  samples = [[0, initialDistance]];
  ticks = 0;
  accumulator = 0;
  paintExperiment();
}

function advance(steps) {
  for (let i = 0; i < steps; i++) {
    a = step(a);
    b = step(b);
    for (const point of [a, b]) {
      viewBounds.minX = Math.min(viewBounds.minX, point[0] - 2);
      viewBounds.maxX = Math.max(viewBounds.maxX, point[0] + 2);
      viewBounds.minZ = Math.min(viewBounds.minZ, point[2] - 2);
      viewBounds.maxZ = Math.max(viewBounds.maxZ, point[2] + 2);
    }
    ticks++;
    pointsA.push(a);
    pointsB.push(b);
    if (ticks % 10 === 0) samples.push([ticks * DT, distance(a, b)]);
  }
  if (pointsA.length > MAX_POINTS) {
    pointsA = pointsA.slice(-MAX_POINTS);
    pointsB = pointsB.slice(-MAX_POINTS);
  }
  if (samples.length > MAX_SAMPLES) samples = samples.slice(-MAX_SAMPLES);
}

function drawAttractor() {
  const [w, h] = fit(canvas, ctx);
  ctx.clearRect(0, 0, w, h);
  const { minX, maxX, minZ: lowZ, maxZ: highZ } = viewBounds;
  const spanZ = highZ - lowZ;
  const scale = Math.min((w - 64) / (maxX - minX), (h - 40) / spanZ);
  const centerX = w / 2;
  const centerZ = (lowZ + highZ) / 2;
  const project = (p) => [centerX + (p[0] - (minX + maxX) / 2) * scale, h / 2 - (p[2] - centerZ) * scale];
  ctx.strokeStyle = 'rgba(143,126,182,.10)';
  ctx.lineWidth = 1;
  ctx.font = '12px ui-monospace, monospace';
  ctx.fillStyle = '#89839f';
  for (let x = Math.ceil(minX / 10) * 10; x <= maxX; x += 10) {
    const px = project([x, 0, 0])[0];
    ctx.beginPath(); ctx.moveTo(px, 8); ctx.lineTo(px, h - 22); ctx.stroke();
    ctx.fillText(String(x), px - 6, h - 5);
  }
  for (let z = Math.ceil(lowZ / 10) * 10; z <= highZ; z += 10) {
    const py = project([0, 0, z])[1];
    ctx.beginPath(); ctx.moveTo(28, py); ctx.lineTo(w - 16, py); ctx.stroke();
    ctx.fillText(String(z), 5, py + 4);
  }
  ctx.fillText('x', w - 12, h - 5);
  ctx.fillText('z', 8, 12);

  function path(points, color, dashed) {
    ctx.strokeStyle = color;
    ctx.lineWidth = dashed ? 1.55 : 1.4;
    ctx.setLineDash(dashed ? [5, 4] : []);
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const p = project(points[i]);
      if (i === 0) ctx.moveTo(...p); else ctx.lineTo(...p);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    const head = project(points.at(-1));
    ctx.shadowColor = color; ctx.shadowBlur = 13;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(...head, dashed ? 3 : 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
  path(pointsA, colors.blue, false);
  path(pointsB, colors.pink, true);
}

function drawChart() {
  const [w, h] = fit(chart, chartCtx);
  chartCtx.clearRect(0, 0, w, h);
  const pad = { left: 42, right: 16, top: 10, bottom: 23 };
  const minT = samples[0][0];
  const maxT = Math.max(minT + 10, ticks * DT);
  const minLog = Math.min(-6, Math.floor(Math.log10(initialDistance || 1e-6)) - 1);
  const maxLog = 2;
  const px = (t) => pad.left + (t - minT) / (maxT - minT) * (w - pad.left - pad.right);
  const py = (d) => h - pad.bottom - (Math.log10(Math.max(d, 10 ** minLog)) - minLog) / (maxLog - minLog) * (h - pad.top - pad.bottom);
  chartCtx.font = '12px ui-monospace, monospace';
  chartCtx.fillStyle = colors.muted;
  chartCtx.strokeStyle = 'rgba(143,126,182,.15)';
  chartCtx.lineWidth = 1;
  for (let power = minLog; power <= maxLog; power += 2) {
    const y = py(10 ** power);
    chartCtx.beginPath(); chartCtx.moveTo(pad.left, y); chartCtx.lineTo(w - pad.right, y); chartCtx.stroke();
    chartCtx.fillText(`1e${power}`, 0, y + 4);
  }
  chartCtx.fillText(minT.toFixed(0), pad.left, h - 3);
  chartCtx.fillText(`${maxT.toFixed(0)} t`, Math.max(pad.left + 35, w - 45), h - 3);
  if (initialDistance === 0) {
    chartCtx.fillStyle = colors.blue;
    chartCtx.fillText('Identical paths · separation = 0', pad.left + 8, h / 2);
    return;
  }
  const gradient = chartCtx.createLinearGradient(0, 0, w, 0);
  gradient.addColorStop(0, colors.blue); gradient.addColorStop(0.5, colors.purple); gradient.addColorStop(1, colors.pink);
  chartCtx.strokeStyle = gradient;
  chartCtx.lineWidth = 1.8;
  chartCtx.beginPath();
  samples.forEach(([t, d], i) => { if (i === 0) chartCtx.moveTo(px(t), py(d)); else chartCtx.lineTo(px(t), py(d)); });
  chartCtx.stroke();
}

function paintExperiment() {
  drawAttractor();
  drawChart();
  const separation = distance(a, b);
  $('model-time').textContent = (ticks * DT).toFixed(2);
  $('separation').textContent = format(separation);
  $('growth').textContent = initialDistance === 0 ? '—' : `${format(separation / initialDistance)}×`;
  let text = 'Two almost identical starting points. Watch what happens.';
  if (initialDistance === 0) text = 'Same initial conditions. The two trajectories remain identical.';
  else if (separation > 1) text = 'A tiny initial difference has become a visibly different trajectory.';
  else if (ticks * DT > 1) text = 'The paths are still close. Separation can grow or shrink along the way.';
  $('plot-status').textContent = text;
  chart.setAttribute('aria-label', `Three-dimensional separation over time, on a logarithmic scale. At model time ${(ticks * DT).toFixed(2)}, separation is ${format(separation)}.`);
}

function drawBackground() {
  const [w, h] = fit(backdrop, bg);
  bg.clearRect(0, 0, w, h);
  const mobile = w < 760;
  const compact = w <= 560;
  const cx = compact ? w * 0.53 : mobile ? w * 0.68 : w * 0.72;
  const cy = compact ? 190 : mobile ? h * 0.43 : Math.min(h * 0.49, 450);
  const scale = compact ? Math.min((w - 36) / 44, 4.5) : mobile ? Math.min(w / 40, 13) : Math.min(w * 0.59 / 44, h * 0.73 / 52);
  const tilt = -0.12;
  const project = (p) => {
    const x = (p[0] + p[1] * 0.10) * scale;
    const y = -(p[2] - 26) * scale;
    return [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)];
  };
  const gradient = bg.createLinearGradient(cx - 23 * scale, 0, cx + 23 * scale, 0);
  gradient.addColorStop(0, colors.blue);
  gradient.addColorStop(0.48, colors.purple);
  gradient.addColorStop(1, colors.pink);
  bg.strokeStyle = gradient;
  bg.lineWidth = 0.85;
  bg.globalAlpha = compact ? 0.7 : mobile ? 0.3 : 0.44;
  bg.beginPath();
  backgroundOrbit.forEach((p, i) => { const v = project(p); if (!i) bg.moveTo(...v); else bg.lineTo(...v); });
  bg.stroke();
  const start = Math.floor(backgroundPhase) % (backgroundOrbit.length - 300);
  bg.globalAlpha = mobile ? 0.6 : 0.95;
  bg.lineWidth = 1.65;
  bg.shadowColor = colors.purple;
  bg.shadowBlur = 12;
  bg.beginPath();
  for (let i = start; i < start + 260; i++) {
    const v = project(backgroundOrbit[i]);
    if (i === start) bg.moveTo(...v); else bg.lineTo(...v);
  }
  bg.stroke();
  const tip = project(backgroundOrbit[start + 259]);
  bg.fillStyle = '#f8c8ff';
  bg.beginPath(); bg.arc(...tip, 2.2, 0, Math.PI * 2); bg.fill();
  bg.shadowBlur = 0;
  bg.globalAlpha = 1;
}

function updatePreview() {
  const values = fields.map((field) => field.valueAsNumber);
  if (values.every(Number.isFinite)) {
    const x = Number((values[0] + Number(epsilon.value)).toFixed(6));
    $('initial-preview').textContent = `B starts at (${x}, ${values[1]}, ${values[2]})`;
    $('form-message').textContent = 'Run experiment to apply these initial conditions.';
  } else {
    $('initial-preview').textContent = 'Enter all three starting coordinates.';
  }
}

form.addEventListener('input', updatePreview);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const initial = fields.map((field) => field.valueAsNumber);
  if (!initial.every(Number.isFinite)) return;
  reset(initial, Number(epsilon.value));
  setRunning(true);
  $('form-message').textContent = 'Experiment restarted from your initial conditions.';
});
$('pause').addEventListener('click', () => setRunning(!running));
$('reset').addEventListener('click', () => {
  form.reset();
  $('speed').value = '4'; speed = 4; $('speed-output').textContent = '4×';
  updatePreview();
  reset([1, 1, 1], 0.001);
  setRunning(!reducedMotion.matches);
  $('form-message').textContent = 'Default initial conditions restored.';
});
$('speed').addEventListener('input', (event) => {
  speed = Number(event.target.value);
  $('speed-output').textContent = `${speed}×`;
});
$('advance').addEventListener('click', () => {
  setRunning(false);
  advance(Math.round(10 / DT));
  paintExperiment();
  $('form-message').textContent = `Advanced to model time ${(ticks * DT).toFixed(2)}. Simulation paused.`;
});
$('motion-toggle').addEventListener('click', () => setBackgroundPaused(!backgroundPaused));
reducedMotion.addEventListener('change', (event) => {
  if (event.matches) { setBackgroundPaused(true); setRunning(false); }
});
document.addEventListener('visibilitychange', () => { lastFrame = null; accumulator = 0; });
window.addEventListener('resize', () => { drawBackground(); paintExperiment(); });
new ResizeObserver(() => paintExperiment()).observe(canvas.parentElement);
new IntersectionObserver(([entry]) => { experimentVisible = entry.isIntersecting; accumulator = 0; }, { threshold: 0.05 }).observe(document.querySelector('.lab'));
new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; }).observe($('home'));

function frame(now) {
  const elapsed = lastFrame === null ? 0 : Math.min((now - lastFrame) / 1000, 0.1);
  lastFrame = now;
  if (!document.hidden) {
    if (running && experimentVisible) {
      accumulator += elapsed * speed;
      const steps = Math.floor(accumulator / DT);
      if (steps) { advance(steps); accumulator -= steps * DT; }
    }
    if (now - lastPaint > 40) {
      if (experimentVisible) paintExperiment();
      if (heroVisible && !backgroundPaused) drawBackground();
      lastPaint = now;
    }
    if (heroVisible && !backgroundPaused) backgroundPhase += elapsed * 90;
  }
  requestAnimationFrame(frame);
}

$('year').textContent = new Date().getFullYear();
setRunning(running);
setBackgroundPaused(backgroundPaused);
reset([1, 1, 1], 0.001);
drawBackground();
requestAnimationFrame(frame);
