import { gameView, mountGame } from './views/game.js';
import { mainMenuView } from './views/main-menu.js';
function currentRoute() {
    const path = window.location.hash.replace(/^#/, '') || '/';
    return path === '/game' ? '/game' : '/';
}
export function renderRoute(app) {
    app.innerHTML = currentRoute() === '/game' ? gameView() : mainMenuView();
}
export function startRouter(app) {
    let cleanup;
    const render = () => renderRoute(app);
    const renderScreen = () => {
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
