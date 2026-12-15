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
export class Watcher extends Robot {
    constructor(position) {
        super(position);
    }
    canSee(target, _context) {
        const visible = Math.abs(target.x - this.x) <= 5 && Math.abs(target.y - this.y) <= 5;
        return {
            visible,
            robot: visible ? new Chaser(this) : this,
        };
    }
    move(_target, _context) {
        return new Watcher(this);
    }
    collideWith(other) {
        return new Debree(other);
    }
}
