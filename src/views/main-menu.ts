export function mainMenuView(): string {
  return `
    <section class="screen menu-screen" aria-labelledby="menu-title">
      <div class="menu-card">
        <p class="eyebrow">A tiny adventure</p>
        <h1 id="menu-title">Roguebots</h1>
        <p class="tagline">Explore. Adapt. Survive.</p>
        <nav class="menu-actions" aria-label="Main menu">
          <a class="button button-primary" href="#/game">Start game</a>
        </nav>
      </div>
    </section>
  `;
}