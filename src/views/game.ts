export function gameView(): string {
  return `
    <section class="screen game-screen" aria-labelledby="game-title">
      <header class="game-header">
        <div>
          <p class="eyebrow">Sector 01</p>
          <h1 id="game-title">The Rusted Depths</h1>
        </div>
        <a class="button button-secondary" href="#/">Exit to menu</a>
      </header>
      <div class="game-board" role="img" aria-label="An unexplored robot dungeon">
        <div class="board-message">
          <span class="bot-icon" aria-hidden="true">◆</span>
          <p>Your adventure begins here.</p>
          <small>The dungeon is waiting to be explored.</small>
        </div>
      </div>
    </section>
  `;
}