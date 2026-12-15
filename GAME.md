# Game design

Roguebots is a turn-based, grid-based roguelike inspired by Gnome Robots. The
player survives by teleporting around the board while robots approach, collide,
and are gradually turned into debris.

## Foundational principles

### Immutable game model

- Positions, robots, debris, and game states are values rather than mutable
  records.
- A movement, sight check, collision, teleport, or turn produces a new value;
  it does not modify the entity or game-state snapshot it started with.
- Collections use copy-on-write behavior. A previous game state remains safe to
  inspect, replay, or test after a new state is created.
- Concrete entity types are part of the state. State transitions return new
  entities instead of changing an internal activity flag.

### Explicit robot kinds

- A `Chaser` is a robot that currently sees the player and can move one grid
  step toward the player during turn resolution.
- A `Watcher` is a robot that currently does not see the player. It remains
  stationary until a later sight check makes it a `Chaser`.
- Sight transitions are immutable: a `Chaser` that loses sight becomes a new
  `Watcher`, and a `Watcher` that regains sight becomes a new `Chaser` at the
  same position.
- The game and view use the robot’s concrete kind as its complete activity
  state; there is no separate mutable `active` or `inactive` flag.

### Line of sight

- Sight is checked explicitly for every robot before movement.
- A robot sees the player when the absolute difference on both axes is at most
  five: `Math.abs(player.x - robot.x) <= 5` and
  `Math.abs(player.y - robot.y) <= 5`.
- The boundary is inclusive, so a difference of five is visible and a
  difference of six is not.
- This is a simple per-axis visibility rule, not a geometric-radius or
  obstacle-occlusion calculation. Walls and occlusion are not part of the
  current game model.
- A robot’s sight result is applied before movement. A `Watcher` that sees the
  player again becomes a `Chaser` and moves on that same turn.

### Turn resolution

- Turns resolve sight, movement, collisions, debris, and resulting game status
  in that order.
- Only a visible resulting `Chaser` moves, and each coordinate changes by at
  most one grid cell toward the player.
- A `Watcher` does not move while hidden.
- Turn resolution returns new robot and debris collections and reports enough
  information for the game state to derive `playing`, `won`, or `lost`.

### Collisions and debris

- A collision involving a `Chaser` destroys the robot and creates a new
  `Debree` value at the collision position.
- `Debree` is immobile and remains on the board, but participates in collision
  resolution.
- Collisions are grouped by position so that one collision location produces a
  single debris position, without depending on object identity.
- Existing debris and all unaffected entities are preserved in the next state.

### Player, outcomes, and teleportation

- Reaching the player causes a loss.
- Destroying every robot causes a win.
- Teleportation continues to avoid occupied cells and preserves the existing
  safe-adjacency rules.
- A successful teleport refreshes robot sight at the new player position
  without moving robots or changing unrelated turn and teleport counters.

### Presentation boundary

- Rendering reads entity positions and concrete robot kinds; it does not decide
  visibility, movement, collisions, or outcomes.
- Chasers retain the normal robot appearance, Watchers are visually distinct,
  and debris is rendered separately.
- Input handling and DOM lifecycle belong to the view, while game rules remain
  in state and turn-resolution modules.