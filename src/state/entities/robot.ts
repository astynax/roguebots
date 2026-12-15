export type EntityPosition = Readonly<{ x: number; y: number }>;

export type SightContext = {
  sightDistance?: number;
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

export class Watcher extends Robot {
  public constructor(position: EntityPosition) {
    super(position);
  }

  public canSee(target: EntityPosition, _context?: SightContext): SightResult {
    const visible = Math.abs(target.x - this.x) <= 5 && Math.abs(target.y - this.y) <= 5;
    return {
      visible,
      robot: visible ? new Chaser(this) : this,
    };
  }

  public move(_target: EntityPosition, _context?: SightContext): Watcher {
    return new Watcher(this);
  }

  public collideWith(other: EntityPosition): Debree {
    return new Debree(other);
  }
}