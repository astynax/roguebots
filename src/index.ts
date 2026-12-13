import { startRouter } from './router.js';

const app = document.querySelector<HTMLElement>('#app');
if (app) {
  startRouter(app);
}