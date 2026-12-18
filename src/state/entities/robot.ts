export type EntityPosition = Readonly<{ x: number; y: number }>;

export type SightContext = {
  sightDistance?: number;
  width?: number;
  height?: number;
  random?: () => number;
};

export type SightResult = {
  visible: boolean;
  robot: Robot;
};

export abstract class Robot {
  public readonly x: number;
  public readonly y: number;

  protected constructor(position: EntityPosition) {
    this.x = position.x;
    this.y = position.y;
    Object.freeze(this);
  }

  public get position(): EntityPosition {
    return { x: this.x, y: this.y };
  }

  public abstract move(target: EntityPosition, context?: SightContext): Robot;

  public abstract canSee(target: EntityPosition, context?: SightContext): SightResult;

  public abstract collideWith(other: EntityPosition): Debree;
}

export class Debree implements EntityPosition {
  public readonly x: number;
  public readonly y: number;

  public constructor(position: EntityPosition) {
    this.x = position.x;
    this.y = position.y;
    Object.freeze(this);
  }

  public get position(): EntityPosition {
    return { x: this.x, y: this.y };
  }

  public move(_target: EntityPosition, _context?: SightContext): Debree {
    return new Debree(this);
  }
}

export class Chaser extends Robot {
  public constructor(position: EntityPosition) {
    super(position);
  }

  public canSee(target: EntityPosition, _context?: SightContext): SightResult {
    const visible = Math.abs(target.x - this.x) <= 5 && Math.abs(target.y - this.y) <= 5;
    return {
      visible,
      robot: visible ? this : new Watcher(this),
    };
  }

  public move(target: EntityPosition, _context?: SightContext): Chaser {
    return new Chaser({
      x: this.x + Math.sign(target.x - this.x),
      y: this.y + Math.sign(target.y - this.y),
    });
  }

  public collideWith(other: EntityPosition): Debree {
    return new Debree(other);
  }
}

const visibleWithin = (robot: Robot, target: EntityPosition, distance: number): boolean =>
  Math.abs(target.x - robot.x) <= distance && Math.abs(target.y - robot.y) <= distance;

const watcherRobots = new WeakMap<Watcher, Robot>();

export class Diagobot extends Robot {
  public constructor(position: EntityPosition) {
    super(position);
  }

  public canSee(target: EntityPosition, _context?: SightContext): SightResult {
    const visible = visibleWithin(this, target, 10);
    return {
      visible,
      robot: visible ? this : new Watcher(this),
    };
  }

  public move(target: EntityPosition, context: SightContext = {}): Diagobot {
    const xDirection = Math.sign(target.x - this.x);
    const yDirection = Math.sign(target.y - this.y);
    if (xDirection === 0 && yDirection === 0) return new Diagobot(this);

    const candidates = xDirection === 0
      ? [{ x: -1, y: yDirection }, { x: 1, y: yDirection }]
      : yDirection === 0
        ? [{ x: xDirection, y: -1 }, { x: xDirection, y: 1 }]
        : [{ x: xDirection, y: yDirection }];
    const inBounds = candidates.filter(({ x, y }) =>
      (context.width === undefined || this.x + x >= 0 && this.x + x < context.width)
      && (context.height === undefined || this.y + y >= 0 && this.y + y < context.height));
    const available = inBounds.length > 0 ? inBounds : candidates;
    const index = available.length === 1
      ? 0
      : Math.min(available.length - 1, Math.max(0, Math.floor((context.random ?? Math.random)() * available.length)));
    const direction = available[index];
    return new Diagobot({ x: this.x + direction.x, y: this.y + direction.y });
  }

  public collideWith(other: EntityPosition): Debree {
    return new Debree(other);
  }
}

export class Watcher extends Robot {
  public constructor(robot: Robot) {
    super(robot.position);
    watcherRobots.set(this, robot);
  }

  public get robot(): Robot {
    return watcherRobots.get(this)!;
  }

  public canSee(target: EntityPosition, context?: SightContext): SightResult {
    const result = this.robot.canSee(target, context);
    return {
      visible: result.visible,
      robot: result.visible ? this.robot : this,
    };
  }

  public move(_target: EntityPosition, _context?: SightContext): Watcher {
    return new Watcher(this.robot);
  }

  public collideWith(other: EntityPosition): Debree {
    return this.robot.collideWith(other);
  }
}