/* ===== GAME SCREEN JS ===== */

// ── Load saved game ──────────────────────────────────────
let game = Store.get('currentGame');
if (!game) { Nav.go('home.html'); }

// Deep-copy arrays to avoid reference bugs from localStorage
let puzzle     = game.puzzle.map(r => [...r]);
let solution   = game.solution.map(r => [...r]);
let board      = game.board.map(r => [...r]);
let difficulty = game.difficulty;
let notes      = game.notes || {};

const MAX_ERRORS = 5;
const MAX_HINTS  = 3;
let hintsLeft  = MAX_HINTS - (game.hints  || 0);
let errorCount = game.errors || 0;
let hintCount  = game.hints  || 0;
let noteMode   = false;
let selected   = null; // { r, c }

// ── Badge ────────────────────────────────────────────────
const badge = document.getElementById('diffBadge');
badge.textContent = DIFF_LABELS[difficulty] || difficulty;
badge.className = `badge badge-${difficulty}`;

// ── Timer ────────────────────────────────────────────────
const timer = new GameTimer(() => {
  document.getElementById('timerDisplay').textContent = timer.format();
  saveState();
});
timer.seconds = game.seconds || 0;
document.getElementById('timerDisplay').textContent = timer.format();
timer.start();

// ── Update error counter UI ───────────────────────────────
function updateErrorUI() {
  document.getElementById('errorDisplay').textContent = `${errorCount} / ${MAX_ERRORS}`;
}
updateErrorUI();

// ── Board rendering ──────────────────────────────────────
const boardEl = document.getElementById('sudokuBoard');

// cells[r][c] = DOM element  (flat 81-element grid, no separators)
const cells = {};

function renderBoard() {
  boardEl.innerHTML = '';

  for (let r = 0; r < 9; r++) {
    cells[r] = {};
    for (let c = 0; c < 9; c++) {
      const el = document.createElement('div');
      el.className = 'cell';
      el.setAttribute('role', 'gridcell');
      el.setAttribute('tabindex', puzzle[r][c] === 0 ? '0' : '-1');
      el.dataset.r = r;
      el.dataset.c = c;

      if (puzzle[r][c] !== 0) {
        el.classList.add('fixed');
        el.textContent = puzzle[r][c];
      } else {
        refreshCell(el, r, c);
      }

      el.addEventListener('click', () => selectCell(r, c));
      el.addEventListener('keydown', handleCellKey);

      cells[r][c] = el;
      boardEl.appendChild(el);
    }
  }
}

// Refresh one editable cell's display (number or notes)
function refreshCell(el, r, c) {
  el.innerHTML = '';
  el.classList.remove('cell-error', 'cell-correct', 'cell-hint');

  const val = board[r][c];
  const noteKey = `${r},${c}`;
  const cellNotes = notes[noteKey];

  if (val !== 0) {
    el.textContent = val;
    // Show error state only for wrong numbers (not blank / not fixed)
    if (val !== solution[r][c]) {
      el.classList.add('cell-error');
    }
  } else if (cellNotes && Object.values(cellNotes).some(Boolean)) {
    // Render mini notes grid
    const grid = document.createElement('div');
    grid.className = 'notes-grid';
    for (let n = 1; n <= 9; n++) {
      const nd = document.createElement('div');
      nd.className = 'note-num';
      nd.textContent = cellNotes[n] ? n : '';
      grid.appendChild(nd);
    }
    el.appendChild(grid);
  }
}

// ── Selection & highlighting ─────────────────────────────
function selectCell(r, c) {
  selected = { r, c };
  redrawHighlights(r, c);
}

function redrawHighlights(sr, sc) {
  const selVal = board[sr][sc];

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const el = cells[r][c];
      if (!el) continue;
      el.classList.remove('selected', 'highlight');

      if (r === sr && c === sc) {
        el.classList.add('selected');
        continue;
      }

      const sameRow = r === sr;
      const sameCol = c === sc;
      const sameBox = Math.floor(r / 3) === Math.floor(sr / 3) &&
                      Math.floor(c / 3) === Math.floor(sc / 3);
      // Also highlight cells with the same non-zero value
      const curVal  = puzzle[r][c] !== 0 ? puzzle[r][c] : board[r][c];
      const sameVal = selVal !== 0 && curVal === selVal;

      if (sameRow || sameCol || sameBox || sameVal) {
        el.classList.add('highlight');
      }
    }
  }
}

// ── Input ────────────────────────────────────────────────
function inputNumber(num) {
  if (!selected) return;
  const { r, c } = selected;

  // Never write to fixed cells
  if (puzzle[r][c] !== 0) return;

  const noteKey = `${r},${c}`;

  if (noteMode) {
    if (!notes[noteKey]) notes[noteKey] = {};
    // Toggle note
    notes[noteKey][num] = !notes[noteKey][num];
    refreshCell(cells[r][c], r, c);
  } else {
    // Clear notes for this cell when placing a number
    notes[noteKey] = {};

    // Only count error once per wrong placement per cell
    const wasWrong = board[r][c] !== 0 && board[r][c] !== solution[r][c];
    board[r][c] = num;
    const isWrong  = num !== solution[r][c];

    if (isWrong && !wasWrong) {
      errorCount++;
      updateErrorUI();
      if (errorCount >= MAX_ERRORS) {
        refreshCell(cells[r][c], r, c);
        saveState();
        setTimeout(gameOver, 400);
        return;
      }
    }

    refreshCell(cells[r][c], r, c);
    redrawHighlights(r, c);
  }

  updateProgress();
  saveState();
  if (!noteMode) checkWin();
}

function eraseCell() {
  if (!selected) return;
  const { r, c } = selected;
  if (puzzle[r][c] !== 0) return;
  board[r][c] = 0;
  notes[`${r},${c}`] = {};
  refreshCell(cells[r][c], r, c);
  updateProgress();
  saveState();
}

// ── Keyboard ─────────────────────────────────────────────
function handleCellKey(e) {
  const r = parseInt(e.currentTarget.dataset.r);
  const c = parseInt(e.currentTarget.dataset.c);

  if (/^[1-9]$/.test(e.key)) {
    e.preventDefault();
    selectCell(r, c);
    inputNumber(parseInt(e.key));
    return;
  }
  if (e.key === 'Backspace' || e.key === 'Delete') {
    e.preventDefault();
    selectCell(r, c);
    eraseCell();
    return;
  }
  if (e.key === '0') {
    e.preventDefault();
    selectCell(r, c);
    eraseCell();
    return;
  }

  const dirs = { ArrowUp:[-1,0], ArrowDown:[1,0], ArrowLeft:[0,-1], ArrowRight:[0,1] };
  if (dirs[e.key]) {
    e.preventDefault();
    const [dr, dc] = dirs[e.key];
    const nr = Math.max(0, Math.min(8, r + dr));
    const nc = Math.max(0, Math.min(8, c + dc));
    cells[nr][nc].focus();
    selectCell(nr, nc);
  }
}

// Global keydown (when no cell has focus but a cell is selected)
document.addEventListener('keydown', e => {
  if (!selected) return;
  if (document.activeElement && document.activeElement.classList.contains('cell')) return;
  if (/^[1-9]$/.test(e.key)) inputNumber(parseInt(e.key));
  if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') eraseCell();
});

// ── Numpad buttons ───────────────────────────────────────
document.querySelectorAll('.num-btn').forEach(btn => {
  btn.addEventListener('click', () => inputNumber(parseInt(btn.dataset.num)));
});

function updateNumpadCompletion() {
  for (let n = 1; n <= 9; n++) {
    let count = 0;
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 9; c++) {
        const v = puzzle[r][c] !== 0 ? puzzle[r][c] : board[r][c];
        if (v === n) count++;
      }
    const btn = document.querySelector(`.num-btn[data-num="${n}"]`);
    if (btn) btn.classList.toggle('complete', count >= 9);
  }
}

// ── Tools ─────────────────────────────────────────────────
document.getElementById('btnErase').addEventListener('click', eraseCell);

document.getElementById('btnNote').addEventListener('click', () => {
  noteMode = !noteMode;
  document.getElementById('btnNote').setAttribute('aria-pressed', String(noteMode));
});

document.getElementById('btnHint').addEventListener('click', () => {
  if (hintsLeft <= 0) return;

  // Pick a random empty or incorrect cell
  const candidates = [];
  for (let r = 0; r < 9; r++)
    for (let c = 0; c < 9; c++)
      if (puzzle[r][c] === 0 && board[r][c] !== solution[r][c])
        candidates.push([r, c]);

  if (!candidates.length) return;

  const [r, c] = candidates[Math.floor(Math.random() * candidates.length)];

  board[r][c] = solution[r][c];
  notes[`${r},${c}`] = {};
  hintsLeft--;
  hintCount++;
  document.getElementById('hintCount').textContent = hintsLeft;

  const el = cells[r][c];
  refreshCell(el, r, c);
  el.classList.add('cell-hint');
  setTimeout(() => el.classList.remove('cell-hint'), 900);

  selectCell(r, c);
  updateProgress();
  saveState();
  checkWin();
});

document.getElementById('btnCheck').addEventListener('click', () => {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (puzzle[r][c] !== 0 || board[r][c] === 0) continue;
      const el = cells[r][c];
      // Remove then re-add to re-trigger animation
      el.classList.remove('cell-correct', 'cell-error');
      void el.offsetWidth;
      if (board[r][c] === solution[r][c]) {
        el.classList.add('cell-correct');
        setTimeout(() => el.classList.remove('cell-correct'), 800);
      } else {
        el.classList.add('cell-error');
        setTimeout(() => el.classList.remove('cell-error'), 800);
      }
    }
  }
});

// ── Pause ────────────────────────────────────────────────
const pauseOverlay = document.getElementById('pauseOverlay');

document.getElementById('btnPause').addEventListener('click', () => {
  timer.pause();
  pauseOverlay.style.display = 'flex';
});
document.getElementById('btnResume').addEventListener('click', () => {
  pauseOverlay.style.display = 'none';
  timer.start();
});
document.getElementById('btnBack').addEventListener('click', () => {
  timer.pause();
  saveState();
  Nav.go('home.html');
});

// ── Progress ─────────────────────────────────────────────
function updateProgress() {
  let filled = 0;
  for (let r = 0; r < 9; r++)
    for (let c = 0; c < 9; c++) {
      const v = puzzle[r][c] !== 0 ? puzzle[r][c] : board[r][c];
      if (v !== 0) filled++;
    }
  document.getElementById('progressFill').style.width  = `${(filled / 81) * 100}%`;
  document.getElementById('progressLabel').textContent = `${filled} / 81`;
  updateNumpadCompletion();
}

// ── Win / Loss ────────────────────────────────────────────
function checkWin() {
  // All user-editable cells must be filled with correct values
  for (let r = 0; r < 9; r++)
    for (let c = 0; c < 9; c++)
      if (board[r][c] !== solution[r][c]) return;

  timer.pause();
  const score = calcScore(difficulty, timer.seconds, errorCount, hintCount);
  const result = {
    difficulty,
    seconds: timer.seconds,
    errors: errorCount,
    hints: hintCount,
    score,
    date: new Date().toISOString()
  };

  const history = Store.get('history', []);
  history.unshift(result);
  Store.set('history', history.slice(0, 20));
  Store.del('currentGame');
  Store.set('lastResult', result);
  Nav.go('results.html');
}

function gameOver() {
  timer.pause();
  const result = {
    difficulty,
    seconds: timer.seconds,
    errors: errorCount,
    hints: hintCount,
    score: 0,
    date: new Date().toISOString(),
    failed: true
  };
  Store.del('currentGame');
  Store.set('lastResult', result);
  Nav.go('results.html');
}

// ── Save state ────────────────────────────────────────────
function saveState() {
  Store.set('currentGame', {
    puzzle:     puzzle.map(r => [...r]),
    solution:   solution.map(r => [...r]),
    board:      board.map(r => [...r]),
    difficulty,
    seconds:    timer.seconds,
    errors:     errorCount,
    hints:      hintCount,
    notes
  });
}

// ── Init ─────────────────────────────────────────────────
renderBoard();
updateProgress();
