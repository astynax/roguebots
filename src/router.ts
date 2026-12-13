import { gameView, mountGame } from './views/game.js';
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
  let cleanup: (() => void) | undefined;
  const render = (): void => renderRoute(app);
  const renderScreen = (): void => {
    cleanup?.();
    render();
    cleanup = currentRoute() === '/game' ? mountGame(app) : undefined;
  };
  window.addEventListener('hashchange', renderScreen);
  renderScreen();

  return () => {
    cleanup?.();
    window.removeEventListener('hashchange', renderScreen);
  };
}