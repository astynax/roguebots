import { createGame, movePlayer, type GameState } from '../state/game-state.js';

export function gameView(): string {
  return `
    <section class="screen game-screen" aria-labelledby="game-title">
      <header class="game-header">
        <div>
          <p class="eyebrow">Chase protocol</p>
          <h1 id="game-title">Roguebots</h1>
        </div>
        <a class="button button-secondary" href="#/">Exit to menu</a>
      </header>
      <div class="game-panel">
        <div class="game-status" aria-live="polite"></div>
        <div class="game-board" role="grid" aria-label="Roguebots game board"></div>
        <p class="controls">Move with <kbd>WASD</kbd> or <kbd>QEZC</kbd>. Make robots collide.</p>
        <button class="button button-secondary restart-button" type="button">Restart</button>
      </div>
    </section>
  `;
}

export function mountGame(app: HTMLElement): () => void {
  const board = app.querySelector<HTMLElement>('.game-board');
  const status = app.querySelector<HTMLElement>('.game-status');
  const restart = app.querySelector<HTMLButtonElement>('.restart-button');
  if (!board || !status || !restart) return () => undefined;

  let state = createGame();
  const render = (): void => renderGame(board, status, state);
  const onKeyDown = (event: KeyboardEvent): void => {
    const directions: Record<string, { x: number; y: number }> = {
      w: { x: 0, y: -1 },
      s: { x: 0, y: 1 },
      a: { x: -1, y: 0 },
      d: { x: 1, y: 0 },
      q: { x: -1, y: -1 },
      e: { x: 1, y: -1 },
      z: { x: -1, y: 1 },
      c: { x: 1, y: 1 },
    };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    state = movePlayer(state, direction);
    render();
  };
  const onRestart = (): void => { state = createGame(); render(); };

  document.addEventListener('keydown', onKeyDown);
  restart.addEventListener('click', onRestart);
  render();
  return () => {
    document.removeEventListener('keydown', onKeyDown);
    restart.removeEventListener('click', onRestart);
  };
}

function renderGame(board: HTMLElement, status: HTMLElement, state: GameState): void {
  board.replaceChildren();
  board.style.setProperty('--board-columns', String(state.width));
  board.style.setProperty('--board-rows', String(state.height));
  for (let y = 0; y < state.height; y += 1) {
    for (let x = 0; x < state.width; x += 1) {
      const cell = document.createElement('span');
      cell.className = 'board-cell';
      cell.setAttribute('role', 'gridcell');
      const robot = state.robots.some((position) => position.x === x && position.y === y);
      const debris = state.debris.some((position) => position.x === x && position.y === y);
      const player = state.player.x === x && state.player.y === y;
      cell.textContent = player ? '☺' : robot ? '◆' : debris ? '▪' : '';
      cell.classList.toggle('player', player);
      cell.classList.toggle('robot', robot);
      cell.classList.toggle('debris', debris);
      board.append(cell);
    }
  }
  status.textContent = state.status === 'playing'
    ? `${state.robots.length} robot${state.robots.length === 1 ? '' : 's'} hunting · Turn ${state.turns}`
    : state.status === 'won' ? 'All robots destroyed — you win!' : 'A robot caught you — game over.';
}