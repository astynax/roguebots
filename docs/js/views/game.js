import { createGame, movePlayer, teleportPlayer, waitPlayer } from '../state/game-state.js';
import { Chaser, Watcher } from '../state/entities/index.js';
export function gameView() {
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
        <div class="game-layout">
          <div>
            <div class="game-board" role="grid" aria-label="Roguebots game board"></div>
          </div>
          <aside class="game-sidebar" aria-label="Game controls">
            <section class="control-panel">
              <h2>Movement:</h2>
              <div class="movement-keys" aria-label="Movement keys">
                <div><kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd></div>
                <div><kbd>A</kbd><kbd>␣</kbd><kbd>D</kbd></div>
                <div><kbd>Z</kbd><kbd>S</kbd><kbd>C</kbd></div>
              </div>
            </section>
            <section class="control-panel teleport-panel">
              <h2>Teleports:</h2>
              <p><kbd>T</kbd> safe (<span class="safe-teleports">3</span>)</p>
              <p><kbd>R</kbd> unsafe</p>
            </section>
            <section class="control-panel">
              <button class="button button-secondary restart-button" type="button">Restart</button>
            </section>
          </aside>
        </div>
      </div>
    </section>
  `;
}
export function mountGame(app) {
    const board = app.querySelector('.game-board');
    const status = app.querySelector('.game-status');
    const restart = app.querySelector('.restart-button');
    if (!board || !status || !restart)
        return () => undefined;
    let state = createGame();
    const render = () => renderGame(board, status, state);
    const onKeyDown = (event) => {
        const directions = {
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
        if (direction) {
            event.preventDefault();
            state = movePlayer(state, direction);
        }
        else if (event.key === 't' || event.key === 'r') {
            event.preventDefault();
            state = teleportPlayer(state, event.key === 't');
        }
        else if (event.key === ' ') {
            event.preventDefault();
            state = waitPlayer(state);
        }
        else
            return;
        render();
    };
    const onRestart = () => { state = createGame(); render(); };
    document.addEventListener('keydown', onKeyDown);
    restart.addEventListener('click', onRestart);
    render();
    return () => {
        document.removeEventListener('keydown', onKeyDown);
        restart.removeEventListener('click', onRestart);
    };
}
export function robotCharacter(robot) {
    const concreteRobot = robot instanceof Watcher ? robot.robot : robot;
    return concreteRobot instanceof Chaser ? '@' : '◆';
}
function renderGame(board, status, state) {
    board.replaceChildren();
    board.style.setProperty('--board-columns', String(state.width));
    board.style.setProperty('--board-rows', String(state.height));
    for (let y = 0; y < state.height; y += 1) {
        for (let x = 0; x < state.width; x += 1) {
            const cell = document.createElement('span');
            cell.className = 'board-cell';
            cell.setAttribute('role', 'gridcell');
            const occupyingRobot = state.robots.find((position) => position.x === x && position.y === y);
            const robot = occupyingRobot !== undefined;
            const watcher = occupyingRobot instanceof Watcher;
            const debris = state.debris.some((position) => position.x === x && position.y === y);
            const player = state.player.x === x && state.player.y === y;
            cell.textContent = player ? '☺' : robot ? robotCharacter(occupyingRobot) : debris ? '▪' : '';
            cell.classList.toggle('player', player);
            cell.classList.toggle('robot', robot);
            cell.classList.toggle('watcher', watcher);
            cell.classList.toggle('debris', debris);
            board.append(cell);
        }
    }
    status.textContent = state.status === 'playing'
        ? `${state.robots.length} robot${state.robots.length === 1 ? '' : 's'} hunting · Safe teleports ${state.safeTeleports} · Turn ${state.turns}`
        : state.status === 'won' ? 'All robots destroyed — you win!' : 'A robot caught you — game over.';
    const safeTeleports = board.closest('.game-panel')?.querySelector('.safe-teleports');
    if (safeTeleports)
        safeTeleports.textContent = String(state.safeTeleports);
}
