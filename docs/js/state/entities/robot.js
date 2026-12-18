export class Robot {
    x;
    y;
    constructor(position) {
        this.x = position.x;
        this.y = position.y;
        Object.freeze(this);
    }
    get position() {
        return { x: this.x, y: this.y };
    }
}
export class Debree {
    x;
    y;
    constructor(position) {
        this.x = position.x;
        this.y = position.y;
        Object.freeze(this);
    }
    get position() {
        return { x: this.x, y: this.y };
    }
    move(_target, _context) {
        return new Debree(this);
    }
}
export class Chaser extends Robot {
    constructor(position) {
        super(position);
    }
    canSee(target, _context) {
        const visible = Math.abs(target.x - this.x) <= 5 && Math.abs(target.y - this.y) <= 5;
        return {
            visible,
            robot: visible ? this : new Watcher(this),
        };
    }
    move(target, _context) {
        return new Chaser({
            x: this.x + Math.sign(target.x - this.x),
            y: this.y + Math.sign(target.y - this.y),
        });
    }
    collideWith(other) {
        return new Debree(other);
    }
}
const visibleWithin = (robot, target, distance) => Math.abs(target.x - robot.x) <= distance && Math.abs(target.y - robot.y) <= distance;
const watcherRobots = new WeakMap();
export class Diagobot extends Robot {
    constructor(position) {
        super(position);
    }
    canSee(target, _context) {
        const visible = visibleWithin(this, target, 10);
        return {
            visible,
            robot: visible ? this : new Watcher(this),
        };
    }
    move(target, context = {}) {
        const xDirection = Math.sign(target.x - this.x);
        const yDirection = Math.sign(target.y - this.y);
        if (xDirection === 0 && yDirection === 0)
            return new Diagobot(this);
        const candidates = xDirection === 0
            ? [{ x: -1, y: yDirection }, { x: 1, y: yDirection }]
            : yDirection === 0
                ? [{ x: xDirection, y: -1 }, { x: xDirection, y: 1 }]
                : [{ x: xDirection, y: yDirection }];
        const inBounds = candidates.filter(({ x, y }) => (context.width === undefined || this.x + x >= 0 && this.x + x < context.width)
            && (context.height === undefined || this.y + y >= 0 && this.y + y < context.height));
        const available = inBounds.length > 0 ? inBounds : candidates;
        const index = available.length === 1
            ? 0
            : Math.min(available.length - 1, Math.max(0, Math.floor((context.random ?? Math.random)() * available.length)));
        const direction = available[index];
        return new Diagobot({ x: this.x + direction.x, y: this.y + direction.y });
    }
    collideWith(other) {
        return new Debree(other);
    }
}
export class Watcher extends Robot {
    constructor(robot) {
        super(robot.position);
        watcherRobots.set(this, robot);
    }
    get robot() {
        return watcherRobots.get(this);
    }
    canSee(target, context) {
        const result = this.robot.canSee(target, context);
        return {
            visible: result.visible,
            robot: result.visible ? this.robot : this,
        };
    }
    move(_target, _context) {
        return new Watcher(this.robot);
    }
    collideWith(other) {
        return this.robot.collideWith(other);
    }
}
