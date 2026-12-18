import assert from 'node:assert/strict';
import test from 'node:test';
import { Chaser, Debree, Diagobot, Robot, Watcher } from '../public/js/state/entities/index.js';
import { createGame, movePlayer, teleportPlayer, waitPlayer } from '../public/js/state/game-state.js';
import { resolveTurn } from '../public/js/state/turn-engine.js';
import { robotCharacter } from '../public/js/views/game.js';

class HiddenRobot extends Robot {
  canSee() {
    return { visible: false, robot: this };
  }

  move() {
    throw new Error('hidden robot should not move');
  }

  collideWith(position) {
    return new Debree(position);
  }
}

test('turn engine gates movement through canSee and copies collections', () => {
  const robot = new HiddenRobot({ x: 1, y: 1 });
  const robots = [robot];
  const debris = [];
  const result = resolveTurn({ x: 4, y: 4 }, robots, debris, { sightDistance: 1 });

  assert.equal(result.robots[0], robot);
  assert.notStrictEqual(result.robots, robots);
  assert.notStrictEqual(result.debris, debris);
  assert.deepEqual({ x: result.robots[0].x, y: result.robots[0].y }, { x: 1, y: 1 });
});

test('chaser sees within the inclusive five-step range and moves immutably toward the player', () => {
  const chaser = new Chaser({ x: 1, y: 4 });
  const player = { x: 6, y: 0 };
  const moved = chaser.move(player, { sightDistance: 1 });
  const sight = chaser.canSee(player, { sightDistance: 1 });

  assert.equal(sight.visible, true);
  assert.equal(sight.robot, chaser);
  assert.deepEqual({ x: moved.x, y: moved.y }, { x: 2, y: 3 });
  assert.deepEqual({ x: chaser.x, y: chaser.y }, { x: 1, y: 4 });
  assert.notStrictEqual(moved, chaser);
});

test('chaser becomes a watcher when either coordinate is six steps away', () => {
  const chaser = new Chaser({ x: 1, y: 4 });
  const sight = chaser.canSee({ x: 7, y: 4 });

  assert.equal(sight.visible, false);
  assert.ok(sight.robot instanceof Watcher);
  assert.equal(sight.robot.robot, chaser);
  assert.notStrictEqual(sight.robot, chaser);
  assert.deepEqual({ x: chaser.x, y: chaser.y }, { x: 1, y: 4 });
});

test('diagobot sees ten steps away but becomes a watcher containing itself beyond that', () => {
  const diagobot = new Diagobot({ x: 1, y: 1 });

  assert.equal(diagobot.canSee({ x: 11, y: 11 }).visible, true);
  const sight = diagobot.canSee({ x: 12, y: 1 });
  assert.ok(sight.robot instanceof Watcher);
  assert.equal(sight.robot.robot, diagobot);
});

test('diagobot moves diagonally toward the player and randomly chooses an axis-aligned tie', () => {
  const deterministic = new Diagobot({ x: 1, y: 1 }).move({ x: 5, y: 5 });
  const firstChoice = new Diagobot({ x: 1, y: 1 }).move({ x: 1, y: 5 }, { random: () => 0 });
  const secondChoice = new Diagobot({ x: 1, y: 1 }).move({ x: 1, y: 5 }, { random: () => 0.999 });

  assert.deepEqual({ x: deterministic.x, y: deterministic.y }, { x: 2, y: 2 });
  assert.deepEqual({ x: firstChoice.x, y: firstChoice.y }, { x: 0, y: 2 });
  assert.deepEqual({ x: secondChoice.x, y: secondChoice.y }, { x: 2, y: 2 });
});

test('robot characters use the concrete robot inside a watcher', () => {
  const chaser = new Chaser({ x: 1, y: 1 });
  const diagobot = new Diagobot({ x: 2, y: 2 });

  assert.equal(robotCharacter(chaser), '@');
  assert.equal(robotCharacter(new Watcher(chaser)), '@');
  assert.equal(robotCharacter(diagobot), '◆');
  assert.equal(robotCharacter(new Watcher(diagobot)), '◆');
});

test('diagobot rejects diagonal choices outside the board', () => {
  const moved = new Diagobot({ x: 0, y: 1 }).move(
    { x: 0, y: 5 },
    { width: 3, height: 6, random: () => 0 },
  );

  assert.deepEqual({ x: moved.x, y: moved.y }, { x: 1, y: 2 });
});

test('watcher wakes into its contained robot only when it sees the player', () => {
  const chaser = new Chaser({ x: 1, y: 4 });
  const watcher = new Watcher(chaser);
  const visible = watcher.canSee({ x: 6, y: 9 });
  const hidden = watcher.canSee({ x: 7, y: 4 });

  assert.equal(visible.visible, true);
  assert.equal(visible.robot, chaser);
  assert.equal(hidden.visible, false);
  assert.equal(hidden.robot, watcher);
});

test('turn resolution persists sight transitions and moves a waking watcher immediately', () => {
  const chaser = new Chaser({ x: 10, y: 10 });
  const watcher = new Watcher(chaser);
  const result = resolveTurn({ x: 14, y: 14 }, [watcher], [], {});

  assert.ok(result.robots[0] instanceof Chaser);
  assert.notEqual(result.robots[0], chaser);
  assert.deepEqual({ x: result.robots[0].x, y: result.robots[0].y }, { x: 11, y: 11 });
  assert.deepEqual({ x: watcher.x, y: watcher.y }, { x: 10, y: 10 });
});

test('turn resolution keeps a hidden watcher stationary', () => {
  const watcher = new Watcher(new Chaser({ x: 1, y: 1 }));
  const result = resolveTurn({ x: 7, y: 1 }, [watcher], [], {});

  assert.equal(result.robots[0], watcher);
  assert.ok(result.robots[0] instanceof Watcher);
});

test('debree is immobile and chaser collision returns new debree', () => {
  const chaser = new Chaser({ x: 2, y: 2 });
  const debris = chaser.collideWith({ x: 3, y: 3 });

  assert.ok(debris instanceof Debree);
  assert.deepEqual({ x: debris.x, y: debris.y }, { x: 3, y: 3 });
  assert.notStrictEqual(debris, chaser);
  assert.deepEqual(debris.move({ x: 9, y: 9 }), debris);
  assert.deepEqual({ x: debris.x, y: debris.y }, { x: 3, y: 3 });
});

test('creates a board twice the original size', () => {
  const state = createGame({ robotCount: 0 });
  assert.equal(state.width, 30);
  assert.equal(state.height, 22);
  assert.deepEqual(state.debris, []);
  assert.equal(state.safeTeleports, 3);
});

test('checks robot sight when the game starts', () => {
  const randomValues = [0, 0];
  const state = createGame({ width: 20, height: 20, robotCount: 1, random: () => randomValues.shift() ?? 0 });

  assert.ok(state.robots[0] instanceof Watcher);
  assert.ok(state.robots[0].robot instanceof Chaser);
});

test('creates a controlled mixture of chasers and diagobots', () => {
  const randomValues = [0, 0, 0.999, 0.999];
  const state = createGame({ robotCount: 2, random: () => randomValues.shift() ?? 0 });

  assert.equal(state.robots.length, 2);
  assert.ok(state.robots.some((robot) => robot instanceof Watcher && robot.robot instanceof Chaser));
  assert.ok(state.robots.some((robot) => robot instanceof Watcher && robot.robot instanceof Diagobot));
});

test('checks robot sight after teleporting and wakes a watcher', () => {
  const watcher = new Watcher(new Chaser({ x: 0, y: 0 }));
  const state = createGame({ width: 3, height: 3, robotCount: 0 });
  const next = teleportPlayer({ ...state, player: { x: 0, y: 1 }, robots: [watcher] }, false, () => 0);

  assert.deepEqual(next.player, { x: 1, y: 0 });
  assert.ok(next.robots[0] instanceof Chaser);
  assert.deepEqual({ x: next.robots[0].x, y: next.robots[0].y }, { x: 0, y: 0 });
  assert.equal(next.turns, state.turns + 1);
  assert.equal(next.safeTeleports, state.safeTeleports);
});

test('checks robot sight after teleporting and hides a chaser', () => {
  const state = createGame({ width: 20, height: 20, robotCount: 0 });
  const chaser = new Chaser({ x: 0, y: 0 });
  const next = teleportPlayer({ ...state, player: { x: 0, y: 1 }, robots: [chaser] }, false, () => 0.999);

  assert.ok(next.player.x > 5 || next.player.y > 5);
  assert.ok(next.robots[0] instanceof Watcher);
  assert.ok(state.robots.length === 0);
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
  assert.deepEqual(next.debris.map(({ x, y }) => ({ x, y })), [{ x: 3, y: 2 }]);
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
  assert.deepEqual(next.debris.map(({ x, y }) => ({ x, y })), [{ x: 2, y: 1 }]);
  assert.equal(next.status, 'won');
});

test('loses when a moved robot reaches the player without mutating prior state', () => {
  const state = {
    width: 5,
    height: 5,
    player: { x: 0, y: 0 },
    robots: [{ x: 1, y: 0 }],
    debris: [],
    status: 'playing',
    turns: 0,
  };

  const next = movePlayer(state, { x: 0, y: 1 });
  assert.equal(next.status, 'lost');
  assert.deepEqual(state.player, { x: 0, y: 0 });
  assert.deepEqual(state.robots, [{ x: 1, y: 0 }]);
  assert.deepEqual(state.debris, []);
  assert.notStrictEqual(next.robots, state.robots);
  assert.notStrictEqual(next.debris, state.debris);
});