import { gameView } from './views/game.js';
import { mainMenuView } from './views/main-menu.js';

type Route = '/' | '/game';

function currentRoute(): Route {
  const path = window.location.hash.replace(/^#/, '') || '/';
  return path === '/game' ? '/game' : '/';
}

export function renderRoute(app: HTMLElement): void {
  app.innerHTML = currentRoute() === '/game' ? gameView() : mainMenuView();
}

export function startRouter(app: HTMLElement): () => void {
  const render = (): void => renderRoute(app);
  window.addEventListener('hashchange', render);
  render();

  return () => window.removeEventListener('hashchange', render);
}