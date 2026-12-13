# Design

## Modular vanilla JavaScript

Roguebots should prefer small, explicit browser modules over a framework runtime. Keep responsibilities separate:

- **State** owns shared game data and provides a clear subscribe/unsubscribe mechanism.
- **Views and components** render focused pieces of UI, attach their own event handlers, and clean them up when removed.
- **Routing** maps URLs to screens, tears down the previous screen, and may lazy-load larger routes.
- **Services** handle HTTP or other external I/O and expose consistent results and errors without coupling to views.
- **Composition** stays thin: the entry point creates shared state and connects the modules.

Prefer platform APIs, direct data flow, and modules that can be understood and tested independently. Add abstraction only when it removes real duplication or lifecycle complexity.

Source: [Modular Vanilla JS That Outperforms Frameworks](https://www.flaskvibe.com/tutorials/modular-vanilla-js-outperforms-frameworks).