import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, movePlayer } from '../public/js/state/game-state.js';

test('creates a board twice the original size', () => {
  const state = createGame({ robotCount: 0 });
  assert.equal(state.width, 30);
  assert.equal(state.height, 22);
  assert.deepEqual(state.debris, []);
});

test('keeps robot collision positions as debris', () => {
  const state = {
    width: 5,
    height: 6,
    player: { x: 3, y: 5 },
    robots: [{ x: 2, y: 1 }, { x: 4, y: 1 }],
    debris: [],
    status: 'playing',
    turns: 0,
  };

  const next = movePlayer(state, { x: 0, y: -1 });
  assert.deepEqual(next.robots, []);
  assert.deepEqual(next.debris, [{ x: 3, y: 2 }]);
  assert.equal(next.status, 'won');
});

test('destroys a robot that reaches existing debris', () => {
  const state = {
    width: 5,
    height: 5,
    player: { x: 0, y: 0 },
    robots: [{ x: 3, y: 1 }],
    debris: [{ x: 2, y: 1 }],
    status: 'playing',
    turns: 0,
  };

  const next = movePlayer(state, { x: 0, y: 1 });
  assert.deepEqual(next.robots, []);
  assert.deepEqual(next.debris, [{ x: 2, y: 1 }]);
  assert.equal(next.status, 'won');
});