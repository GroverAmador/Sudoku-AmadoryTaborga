/* ===== HOME SCREEN JS ===== */

// ── Difficulty selection ──────────────────────────────────
let selectedDiff = Store.get('lastDiff', 'medium');

function applyDiffSelection() {
  document.querySelectorAll('.diff-card').forEach(card => {
    const active = card.dataset.diff === selectedDiff;
    card.classList.toggle('selected', active);
    card.setAttribute('aria-pressed', String(active));
  });
}
applyDiffSelection();

document.querySelectorAll('.diff-card').forEach(card => {
  card.addEventListener('click', () => {
    selectedDiff = card.dataset.diff;
    Store.set('lastDiff', selectedDiff);
    applyDiffSelection();
  });
});

// ── Continue button ───────────────────────────────────────
const savedGame = Store.get('currentGame');
if (savedGame) {
  const btn = document.getElementById('btnContinue');
  btn.style.display = 'flex';
  btn.addEventListener('click', () => Nav.go('game.html'));
}

// ── Play ──────────────────────────────────────────────────
document.getElementById('btnPlay').addEventListener('click', () => {
  const { puzzle, solution } = SudokuEngine.generate(selectedDiff);
  Store.set('currentGame', {
    puzzle:    puzzle.map(r => [...r]),
    solution:  solution.map(r => [...r]),
    board:     puzzle.map(r => [...r]),
    difficulty: selectedDiff,
    seconds: 0, errors: 0, hints: 0, notes: {}
  });
  Nav.go('game.html');
});

// ── Best score ────────────────────────────────────────────
const history = Store.get('history', []);
if (history.length > 0) {
  const best = Math.max(...history.map(h => h.score || 0));
  document.getElementById('bestScoreVal').textContent = best.toLocaleString();
  document.getElementById('bestScoreWrap').style.display = 'flex';
}

// ── Preview board (decorative, static) ───────────────────
(function buildPreview() {
  const sample = [
    [5,3,0, 0,7,0, 0,0,0],
    [6,0,0, 1,9,5, 0,0,0],
    [0,9,8, 0,0,0, 0,6,0],
    [8,0,0, 0,6,0, 0,0,3],
    [4,0,0, 8,0,3, 0,0,1],
    [7,0,0, 0,2,0, 0,0,6],
    [0,6,0, 0,0,0, 2,8,0],
    [0,0,0, 4,1,9, 0,0,5],
    [0,0,0, 0,8,0, 0,7,9]
  ];
  // A few "user-entered" correct answers to show
  const userIn = new Set(['0-2','0-5','1-1','2-0','3-1','4-1','5-1','6-0','7-0','8-0']);
  const board = document.getElementById('previewBoard');
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const cell = document.createElement('div');
      cell.className = 'preview-cell';
      const v = sample[r][c];
      if (v !== 0) {
        cell.textContent = v;
        if (userIn.has(`${r}-${c}`)) cell.classList.add('user-in');
        else cell.classList.add('fixed');
      }
      board.appendChild(cell);
    }
  }
})();
