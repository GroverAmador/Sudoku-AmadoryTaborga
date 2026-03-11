/* ===== RESULTS SCREEN JS ===== */

// ── Last result ──────────────────────────────────────────
const lastResult = Store.get('lastResult');
const heroEl     = document.getElementById('resultHero');

if (lastResult) {
  const won  = !lastResult.failed;
  const mins = String(Math.floor(lastResult.seconds / 60)).padStart(2, '0');
  const secs = String(lastResult.seconds % 60).padStart(2, '0');

  // Hero card
  heroEl.classList.add(won ? 'win' : 'fail');
  heroEl.innerHTML = `
    <div class="result-emoji">${won ? '🎉' : '💔'}</div>
    <div class="result-title">${won ? '¡Felicidades!' : 'Juego terminado'}</div>
    <div class="result-subtitle">
      ${won
        ? `Completaste el sudoku en ${mins}:${secs}`
        : 'Alcanzaste el límite de errores'}
    </div>
    ${won ? `
    <div class="result-score">
      <span class="score-label">Puntuación</span>
      <span class="score-value">${lastResult.score.toLocaleString()}</span>
    </div>` : ''}
  `;

  // Check record
  const history = Store.get('history', []);
  const bestScore = Math.max(...history.map(h => h.score || 0));
  if (won && lastResult.score >= bestScore && history.length > 0) {
    const chip = document.createElement('div');
    chip.className = 'score-record';
    chip.innerHTML = `⭐ ¡Nuevo récord!`;
    heroEl.querySelector('.result-score')?.appendChild(chip);
  }

  // Stats
  document.getElementById('statsGrid').style.display = 'grid';
  document.getElementById('statTime').textContent    = `${mins}:${secs}`;
  document.getElementById('statErrors').textContent  = lastResult.errors;
  document.getElementById('statHints').textContent   = lastResult.hints;
  document.getElementById('statDiff').textContent    = DIFF_LABELS[lastResult.difficulty] || '—';

  // Actions
  const actionsEl = document.getElementById('resultActions');
  actionsEl.style.display = 'flex';
  document.getElementById('btnPlayAgain').addEventListener('click', () => {
    const diff = lastResult.difficulty || 'medium';
    const { puzzle, solution } = SudokuEngine.generate(diff);
    Store.set('currentGame', {
      puzzle, solution,
      board: puzzle.map(r => [...r]),
      difficulty: diff,
      seconds: 0, errors: 0, hints: 0, notes: {}
    });
    Nav.go('game.html');
  });

} else {
  // No last result — just show history title
  heroEl.style.display = 'none';
}

// ── History list ─────────────────────────────────────────
const history  = Store.get('history', []);
const listEl   = document.getElementById('historyList');

if (history.length === 0) {
  // keep default empty message
} else {
  listEl.innerHTML = '';
  const rankIcons = ['🥇','🥈','🥉'];
  const rankClasses = ['gold','silver','bronze'];

  // Sort by score desc
  const sorted = [...history].sort((a,b) => (b.score||0) - (a.score||0));

  sorted.forEach((entry, i) => {
    const won  = !entry.failed;
    const mins = String(Math.floor(entry.seconds / 60)).padStart(2,'0');
    const secs = String(entry.seconds % 60).padStart(2,'0');
    const dateStr = new Date(entry.date).toLocaleDateString('es', {
      day:'2-digit', month:'short', year:'numeric'
    });

    const item = document.createElement('div');
    item.className = `history-item${won ? '' : ' history-failed'}`;
    item.style.animationDelay = `${0.05 * i}s`;
    item.innerHTML = `
      <span class="history-rank ${rankClasses[i] || ''}">${i < 3 ? rankIcons[i] : `#${i+1}`}</span>
      <div class="history-info">
        <div class="history-top">
          <span class="history-score">${won ? entry.score.toLocaleString() + ' pts' : 'Fallido'}</span>
          <span class="badge badge-${entry.difficulty}">${DIFF_LABELS[entry.difficulty]||''}</span>
        </div>
        <span class="history-meta">${mins}:${secs} · ${entry.errors} errores · ${entry.hints} pistas</span>
      </div>
      <span class="history-date">${dateStr}</span>
    `;
    listEl.appendChild(item);
  });
}
