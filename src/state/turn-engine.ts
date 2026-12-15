import { Chaser, Debree, Robot, type EntityPosition, type SightContext } from './entities/index.js';

export type TurnResult = {
  robots: Robot[];
  debris: Debree[];
  playerHit: boolean;
};

const keyFor = (position: EntityPosition): string => `${position.x},${position.y}`;

const samePosition = (a: EntityPosition, b: EntityPosition): boolean => a.x === b.x && a.y === b.y;

const isRobot = (value: Robot | EntityPosition): value is Robot =>
  value instanceof Robot || (
    'canSee' in value && typeof value.canSee === 'function'
    && 'move' in value && typeof value.move === 'function'
    && 'collideWith' in value && typeof value.collideWith === 'function'
  );

const asRobot = (robot: Robot | EntityPosition): Robot => isRobot(robot) ? robot : new Chaser(robot);

const asDebree = (debris: Debree | EntityPosition): Debree =>
  debris instanceof Debree ? debris : new Debree(debris);

export function refreshRobotSight(
  player: EntityPosition,
  currentRobots: readonly (Robot | EntityPosition)[],
  context: SightContext = {},
): Robot[] {
  return currentRobots.map(asRobot).map((robot) => robot.canSee(player, context).robot);
}

export function resolveTurn(
  player: EntityPosition,
  currentRobots: readonly (Robot | EntityPosition)[],
  currentDebris: readonly (Debree | EntityPosition)[],
  context: SightContext = {},
): TurnResult {
  const robots = currentRobots.map(asRobot);
  const debris = currentDebris.map(asDebree);
  const movedRobots = robots.map((robot) => {
    const sight = robot.canSee(player, context);
    return sight.visible && sight.robot instanceof Chaser
      ? sight.robot.move(player, context)
      : sight.robot;
  });
  const playerHit = movedRobots.some((robot) => samePosition(robot, player));
  const debrisKeys = new Set(debris.map(keyFor));
  const collisionCounts = new Map<string, number>();
  movedRobots.forEach((robot) => {
    const key = keyFor(robot);
    collisionCounts.set(key, (collisionCounts.get(key) ?? 0) + 1);
  });

  const newDebris = new Map<string, Debree>();
  movedRobots.forEach((robot) => {
    const key = keyFor(robot);
    if (debrisKeys.has(key) || (collisionCounts.get(key) ?? 0) > 1) {
      newDebris.set(key, robot.collideWith(robot));
    }
  });

  const occupied = new Set<string>();
  const remainingRobots = movedRobots.filter((robot) => {
    const key = keyFor(robot);
    if (debrisKeys.has(key) || occupied.has(key)) return false;
    occupied.add(key);
    return collisionCounts.get(key) === 1;
  });

  const nextDebris = [...debris];
  newDebris.forEach((debrisAtPosition) => {
    if (!nextDebris.some((existing) => samePosition(existing, debrisAtPosition))) {
      nextDebris.push(debrisAtPosition);
    }
  });

  return { robots: remainingRobots, debris: nextDebris, playerHit };
}