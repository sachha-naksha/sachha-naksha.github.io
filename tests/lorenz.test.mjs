import test from 'node:test';
import assert from 'node:assert/strict';
import { PARAMETERS, DT, derivative, step, distance, simulate } from '../lorenz.js';

test('classical parameters and the vector field match the Lorenz equations', () => {
  assert.deepEqual(PARAMETERS, { sigma: 10, rho: 28, beta: 8 / 3 });
  assert.equal(DT, 0.005);
  assert.deepEqual(derivative([1, 2, 3]), [10, 23, -6]);
  assert.equal(distance([1, 2, 3], [4, 6, 3]), 5);
});

test('the origin remains an exact equilibrium', () => {
  const orbit = simulate([0, 0, 0], 1000);
  assert.ok(orbit.every(point => point.every(value => value === 0)));
});

test('integration preserves input and gives independently owned states', () => {
  const initial = Object.freeze([1, 1, 1]);
  const next = step(initial);
  assert.deepEqual(initial, [1, 1, 1]);
  assert.notEqual(next, initial);
  const orbit = simulate(initial, 2);
  assert.equal(orbit.length, 3);
  assert.notEqual(orbit[0], initial);
  assert.notEqual(orbit[0], orbit[1]);
  orbit[0][0] = 99;
  assert.deepEqual(initial, [1, 1, 1]);
  assert.deepEqual(orbit[1], next);
});

test('short-time step refinement shows fourth-order convergence', () => {
  const final = h => simulate([1, 1, 1], Math.round(1 / h), h).at(-1);
  const coarse = final(DT);
  const medium = final(DT / 2);
  const fine = final(DT / 4);
  const coarseDifference = distance(coarse, medium);
  const fineDifference = distance(medium, fine);
  assert.ok(coarseDifference < 3e-6);
  assert.ok(fineDifference < 2e-7);
  // Halving an RK4 step reduces the leading global error by about 2^4.
  assert.ok(coarseDifference / fineDifference > 12);
  assert.ok(coarseDifference / fineDifference < 20);
});

test('identical states produce identical trajectories without injected randomness', () => {
  assert.deepEqual(simulate([1, 1, 1], 5000), simulate([1, 1, 1], 5000));
});

test('nearby initial states become macroscopically separated by model time 25', () => {
  const a = simulate([1, 1, 1], Math.round(25 / DT));
  const b = simulate([1.001, 1, 1], Math.round(25 / DT));
  assert.ok(Math.abs(distance(a[0], b[0]) - 0.001) < 1e-14);
  assert.ok(distance(a.at(-1), b.at(-1)) > 1);
  assert.ok(distance(a.at(-1), b.at(-1)) / distance(a[0], b[0]) > 1000);
});

test('ordinary and extreme allowed initial states remain finite and bounded', () => {
  for (const initial of [[1, 1, 1], [-30, 30, 60], [30, -30, -30]]) {
    const orbit = simulate(initial, Math.round(60 / DT));
    assert.ok(orbit.every(point => point.every(Number.isFinite)));
    assert.ok(orbit.every(point => Math.hypot(...point) < 120));
  }
});

test('invalid simulation arguments fail explicitly', () => {
  assert.throws(() => simulate([1, NaN, 1], 5), TypeError);
  assert.throws(() => simulate([1, 1], 5), TypeError);
  assert.throws(() => simulate([1, 1, 1], -1), RangeError);
  assert.throws(() => simulate([1, 1, 1], 1.5), RangeError);
  assert.throws(() => simulate([1, 1, 1], 5, 0), RangeError);
});
