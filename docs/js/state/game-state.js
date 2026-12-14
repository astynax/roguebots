const samePosition = (a, b) => a.x === b.x && a.y === b.y;
export function createGame(options = {}) {
    const width = options.width ?? 30;
    const height = options.height ?? 22;
    const random = options.random ?? Math.random;
    const player = { x: Math.floor(width / 2), y: Math.floor(height / 2) };
    const available = [];
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            if (!samePosition(player, { x, y }))
                available.push({ x, y });
        }
    }
    const robots = [];
    const count = Math.min(options.robotCount ?? 8, available.length);
    for (let i = 0; i < count; i += 1) {
        const index = Math.min(available.length - 1, Math.max(0, Math.floor(random() * available.length)));
        robots.push(available.splice(index, 1)[0]);
    }
    return {
        width,
        height,
        player,
        robots,
        debris: [],
        status: 'playing',
        turns: 0,
        safeTeleports: 3,
    };
}
const step = (value) => Math.sign(value);
export function movePlayer(state, direction) {
    if (state.status !== 'playing')
        return state;
    const player = {
        x: Math.max(0, Math.min(state.width - 1, state.player.x + step(direction.x))),
        y: Math.max(0, Math.min(state.height - 1, state.player.y + step(direction.y))),
    };
    if (samePosition(player, state.player))
        return state;
    return advanceTurn(state, player);
}
export function waitPlayer(state) {
    if (state.status !== 'playing')
        return state;
    return advanceTurn(state, state.player);
}
function advanceTurn(state, player) {
    const movedRobots = state.robots.map((robot) => ({
        x: robot.x + step(player.x - robot.x),
        y: robot.y + step(player.y - robot.y),
    }));
    const playerHit = movedRobots.some((robot) => samePosition(robot, player));
    const debrisKeys = new Set(state.debris.map((position) => `${position.x},${position.y}`));
    const collisionCounts = new Map();
    movedRobots.forEach((robot) => {
        const key = `${robot.x},${robot.y}`;
        collisionCounts.set(key, (collisionCounts.get(key) ?? 0) + 1);
    });
    const newDebris = movedRobots.filter((robot) => {
        const key = `${robot.x},${robot.y}`;
        return debrisKeys.has(key) || (collisionCounts.get(key) ?? 0) > 1;
    });
    const occupied = new Set();
    const robots = movedRobots.filter((robot) => {
        const key = `${robot.x},${robot.y}`;
        if (debrisKeys.has(key) || occupied.has(key))
            return false;
        occupied.add(key);
        return collisionCounts.get(key) === 1;
    });
    const debris = [...state.debris];
    newDebris.forEach((position) => {
        if (!debris.some((existing) => samePosition(existing, position)))
            debris.push(position);
    });
    return {
        ...state,
        player,
        robots,
        debris,
        status: playerHit ? 'lost' : robots.length === 0 ? 'won' : 'playing',
        turns: state.turns + 1,
    };
}
const isAdjacent = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= 1;
export function teleportPlayer(state, safe, random = Math.random) {
    if (state.status !== 'playing' || (safe && state.safeTeleports === 0))
        return state;
    const occupied = new Set([
        `${state.player.x},${state.player.y}`,
        ...state.robots.map((position) => `${position.x},${position.y}`),
        ...state.debris.map((position) => `${position.x},${position.y}`),
    ]);
    const destinations = [];
    for (let y = 0; y < state.height; y += 1) {
        for (let x = 0; x < state.width; x += 1) {
            const position = { x, y };
            if (occupied.has(`${x},${y}`))
                continue;
            if (safe && state.robots.some((robot) => isAdjacent(position, robot)))
                continue;
            destinations.push(position);
        }
    }
    if (destinations.length === 0)
        return state;
    const index = Math.min(destinations.length - 1, Math.max(0, Math.floor(random() * destinations.length)));
    return {
        ...state,
        player: destinations[index],
        safeTeleports: safe ? state.safeTeleports - 1 : state.safeTeleports,
        turns: state.turns + 1,
    };
}
