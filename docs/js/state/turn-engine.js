import { Chaser, Debree, Robot } from './entities/index.js';
const keyFor = (position) => `${position.x},${position.y}`;
const samePosition = (a, b) => a.x === b.x && a.y === b.y;
const isRobot = (value) => value instanceof Robot || ('canSee' in value && typeof value.canSee === 'function'
    && 'move' in value && typeof value.move === 'function'
    && 'collideWith' in value && typeof value.collideWith === 'function');
const asRobot = (robot) => isRobot(robot) ? robot : new Chaser(robot);
const asDebree = (debris) => debris instanceof Debree ? debris : new Debree(debris);
export function refreshRobotSight(player, currentRobots, context = {}) {
    return currentRobots.map(asRobot).map((robot) => robot.canSee(player, context).robot);
}
export function resolveTurn(player, currentRobots, currentDebris, context = {}) {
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
    const collisionCounts = new Map();
    movedRobots.forEach((robot) => {
        const key = keyFor(robot);
        collisionCounts.set(key, (collisionCounts.get(key) ?? 0) + 1);
    });
    const newDebris = new Map();
    movedRobots.forEach((robot) => {
        const key = keyFor(robot);
        if (debrisKeys.has(key) || (collisionCounts.get(key) ?? 0) > 1) {
            newDebris.set(key, robot.collideWith(robot));
        }
    });
    const occupied = new Set();
    const remainingRobots = movedRobots.filter((robot) => {
        const key = keyFor(robot);
        if (debrisKeys.has(key) || occupied.has(key))
            return false;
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
