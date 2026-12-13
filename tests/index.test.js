import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, movePlayer, teleportPlayer, waitPlayer } from '../public/js/state/game-state.js';

test('creates a board twice the original size', () => {
  const state = createGame({ robotCount: 0 });
  assert.equal(state.width, 30);
  assert.equal(state.height, 22);
  assert.deepEqual(state.debris, []);
  assert.equal(state.safeTeleports, 3);
});

test('safe teleport avoids robots and their adjacent cells and consumes a charge', () => {
  const state = createGame({ width: 5, height: 5, robotCount: 0 });
  const next = teleportPlayer({ ...state, robots: [{ x: 2, y: 2 }] }, true, () => 0);

  assert.deepEqual(next.player, { x: 0, y: 0 });
  assert.equal(next.safeTeleports, 2);
  assert.equal(next.turns, 1);
});

test('unsafe teleport can land adjacent to a robot but never on an occupied cell', () => {
  const state = createGame({ width: 4, height: 4, robotCount: 0 });
  const next = teleportPlayer({ ...state, player: { x: 0, y: 0 }, robots: [{ x: 1, y: 1 }] }, false, () => 0);

  assert.deepEqual(next.player, { x: 1, y: 0 });
  assert.equal(next.safeTeleports, 3);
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

test('waits in place while robots take a turn', () => {
  const state = createGame({ width: 5, height: 5, robotCount: 0 });
  const next = waitPlayer({ ...state, player: { x: 2, y: 2 } });

  assert.deepEqual(next.player, { x: 2, y: 2 });
  assert.equal(next.turns, 1);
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