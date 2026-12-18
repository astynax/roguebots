import { Chaser, Debree, Diagobot, type Robot } from './entities/index.js';
import { refreshRobotSight, resolveTurn } from './turn-engine.js';

export type Position = { x: number; y: number };

export type GameStatus = 'playing' | 'won' | 'lost';

export type GameState = {
  width: number;
  height: number;
  player: Position;
  robots: Robot[];
  debris: Debree[];
  status: GameStatus;
  turns: number;
  safeTeleports: number;
  sightDistance?: number;
};

export type GameOptions = {
  width?: number;
  height?: number;
  robotCount?: number;
  random?: () => number;
  sightDistance?: number;
};

const samePosition = (a: Position, b: Position): boolean => a.x === b.x && a.y === b.y;

export function createGame(options: GameOptions = {}): GameState {
  const width = options.width ?? 30;
  const height = options.height ?? 22;
  const random = options.random ?? Math.random;
  const player = { x: Math.floor(width / 2), y: Math.floor(height / 2) };
  const available: Position[] = [];

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!samePosition(player, { x, y })) available.push({ x, y });
    }
  }

  const robots: Robot[] = [];
  const count = Math.min(options.robotCount ?? 8, available.length);
  for (let i = 0; i < count; i += 1) {
    const robot = random() < 0.5 ? Chaser : Diagobot;
    const index = Math.min(available.length - 1, Math.max(0, Math.floor(random() * available.length)));
    robots.push(new robot(available.splice(index, 1)[0]));
  }

  const visibleRobots = refreshRobotSight(player, robots, {
    sightDistance: options.sightDistance,
    width,
    height,
    random,
  });

  return {
    width,
    height,
    player,
    robots: visibleRobots,
    debris: [],
    status: 'playing',
    turns: 0,
    safeTeleports: 3,
    sightDistance: options.sightDistance,
  };
}

const step = (value: number): number => Math.sign(value);

export function movePlayer(state: GameState, direction: Position): GameState {
  if (state.status !== 'playing') return state;
  const player = {
    x: Math.max(0, Math.min(state.width - 1, state.player.x + step(direction.x))),
    y: Math.max(0, Math.min(state.height - 1, state.player.y + step(direction.y))),
  };
  if (samePosition(player, state.player)) return state;

  return advanceTurn(state, player);
}

export function waitPlayer(state: GameState): GameState {
  if (state.status !== 'playing') return state;

  return advanceTurn(state, state.player);
}

function advanceTurn(state: GameState, player: Position): GameState {
  const turn = resolveTurn(player, state.robots, state.debris, {
    sightDistance: state.sightDistance,
    width: state.width,
    height: state.height,
  });

  return {
    ...state,
    player,
    robots: turn.robots,
    debris: turn.debris,
    status: turn.playerHit ? 'lost' : turn.robots.length === 0 ? 'won' : 'playing',
    turns: state.turns + 1,
  };
}

const isAdjacent = (a: Position, b: Position): boolean =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= 1;

export function teleportPlayer(state: GameState, safe: boolean, random: () => number = Math.random): GameState {
  if (state.status !== 'playing' || (safe && state.safeTeleports === 0)) return state;

  const occupied = new Set([
    `${state.player.x},${state.player.y}`,
    ...state.robots.map((robot) => `${robot.x},${robot.y}`),
    ...state.debris.map((debris) => `${debris.x},${debris.y}`),
  ]);
  const destinations: Position[] = [];
  for (let y = 0; y < state.height; y += 1) {
    for (let x = 0; x < state.width; x += 1) {
      const position = { x, y };
      if (occupied.has(`${x},${y}`)) continue;
      if (safe && state.robots.some((robot) => isAdjacent(position, robot))) continue;
      destinations.push(position);
    }
  }
  if (destinations.length === 0) return state;

  const index = Math.min(destinations.length - 1, Math.max(0, Math.floor(random() * destinations.length)));
  const player = destinations[index];
  return {
    ...state,
    player,
    robots: refreshRobotSight(player, state.robots, { sightDistance: state.sightDistance }),
    safeTeleports: safe ? state.safeTeleports - 1 : state.safeTeleports,
    turns: state.turns + 1,
  };
}