# Agent guidance

- Read [`GAME.md`](./GAME.md) for the foundational game-design rules and entity
  behavior before changing gameplay logic.
- Read [`DESIGN.md`](./DESIGN.md) before changing application structure or adding new UI modules.
- Keep state, views/components, routing, services, and application composition in separate modules with explicit responsibilities.
- Prefer browser and TypeScript platform APIs over introducing a framework or framework-like abstraction.
- Keep lifecycle cleanup and event handling local to the module that owns them.
- Run `pnpm run check` after functional changes.