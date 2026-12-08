/**
 * Classical Lorenz system, in dimensionless state coordinates and model time.
 * Reference: E. N. Lorenz, Deterministic Nonperiodic Flow (1963).
 * https://doi.org/10.1175/1520-0469(1963)020%3C0130:DNF%3E2.0.CO;2
 */
export const PARAMETERS = Object.freeze({ sigma: 10, rho: 28, beta: 8 / 3 });
export const DT = 0.005;

export function derivative([x, y, z]) {
  const { sigma, rho, beta } = PARAMETERS;
  return [sigma * (y - x), x * (rho - z) - y, x * y - beta * z];
}

/** A fixed, fourth-order Runge–Kutta step; the supplied point is unchanged. */
export function step(point, dt = DT) {
  const k1 = derivative(point);
  const k2 = derivative(point.map((value, axis) => value + (dt / 2) * k1[axis]));
  const k3 = derivative(point.map((value, axis) => value + (dt / 2) * k2[axis]));
  const k4 = derivative(point.map((value, axis) => value + dt * k3[axis]));
  return point.map((value, axis) =>
    value + (dt / 6) * (k1[axis] + 2 * k2[axis] + 2 * k3[axis] + k4[axis])
  );
}

/** Euclidean distance in all three state dimensions, independent of the view. */
export function distance(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Return steps + 1 independent points, beginning with a copy of initial. */
export function simulate(initial, steps, dt = DT) {
  if (!Array.isArray(initial) || initial.length !== 3 || !initial.every(Number.isFinite)) {
    throw new TypeError('The initial state must contain three finite numbers.');
  }
  if (!Number.isSafeInteger(steps) || steps < 0) {
    throw new RangeError('The number of steps must be a nonnegative safe integer.');
  }
  if (!Number.isFinite(dt) || dt <= 0) {
    throw new RangeError('The time step must be finite and positive.');
  }
  const points = [initial.slice()];
  for (let index = 0; index < steps; index += 1) {
    points.push(step(points[points.length - 1], dt));
  }
  return points;
}
