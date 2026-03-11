/* ===== SHARED UTILITIES ===== */

// ── Navigation ──────────────────────────────────────────
const Nav = {
  go: (page) => { window.location.href = page; },
  back: () => { window.history.back(); }
};

// ── Storage ──────────────────────────────────────────────
const Store = {
  set: (key, val) => localStorage.setItem('sudoku_' + key, JSON.stringify(val)),
  get: (key, fallback = null) => {
    try { return JSON.parse(localStorage.getItem('sudoku_' + key)) ?? fallback; }
    catch { return fallback; }
  },
  del: (key) => localStorage.removeItem('sudoku_' + key)
};

// ── Timer ─────────────────────────────────────────────────
class GameTimer {
  constructor(onTick) {
    this.seconds = 0;
    this.running = false;
    this._interval = null;
    this.onTick = onTick;
  }
  start() {
    if (this.running) return;
    this.running = true;
    this._interval = setInterval(() => {
      this.seconds++;
      this.onTick && this.onTick(this.seconds);
    }, 1000);
  }
  pause() {
    this.running = false;
    clearInterval(this._interval);
  }
  reset() {
    this.pause();
    this.seconds = 0;
  }
  format() {
    const m = String(Math.floor(this.seconds / 60)).padStart(2, '0');
    const s = String(this.seconds % 60).padStart(2, '0');
    return `${m}:${s}`;
  }
}

// ── Sudoku Generator ─────────────────────────────────────
const SudokuEngine = (() => {
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function isValid(board, row, col, num) {
    for (let i = 0; i < 9; i++) {
      if (board[row][i] === num) return false;
      if (board[i][col] === num) return false;
    }
    const r = Math.floor(row / 3) * 3;
    const c = Math.floor(col / 3) * 3;
    for (let i = r; i < r + 3; i++)
      for (let j = c; j < c + 3; j++)
        if (board[i][j] === num) return false;
    return true;
  }

  function solve(board) {
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        if (board[row][col] === 0) {
          const nums = shuffle([1,2,3,4,5,6,7,8,9]);
          for (const num of nums) {
            if (isValid(board, row, col, num)) {
              board[row][col] = num;
              if (solve(board)) return true;
              board[row][col] = 0;
            }
          }
          return false;
        }
      }
    }
    return true;
  }

  function generateFull() {
    const board = Array.from({length:9}, () => Array(9).fill(0));
    solve(board);
    return board;
  }

  const CLUES = { easy: 36, medium: 28, hard: 22 };

  function generate(difficulty = 'medium') {
    const solution = generateFull();
    const puzzle = solution.map(r => [...r]);
    const clues = CLUES[difficulty] || 28;
    const remove = 81 - clues;
    const cells = shuffle([...Array(81).keys()]);
    for (let i = 0; i < remove; i++) {
      const idx = cells[i];
      puzzle[Math.floor(idx/9)][idx%9] = 0;
    }
    return { puzzle, solution };
  }

  function check(board, solution) {
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 9; c++)
        if (board[r][c] !== solution[r][c]) return false;
    return true;
  }

  function isComplete(board) {
    return board.every(row => row.every(cell => cell !== 0));
  }

  function countErrors(board, solution) {
    let e = 0;
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 9; c++)
        if (board[r][c] !== 0 && board[r][c] !== solution[r][c]) e++;
    return e;
  }

  return { generate, check, isComplete, countErrors, isValid };
})();

// ── Score ────────────────────────────────────────────────
function calcScore(difficultyKey, seconds, errors, hints) {
  const base = { easy: 1000, medium: 2000, hard: 3500 }[difficultyKey] || 1000;
  const timePenalty  = Math.floor(seconds / 10) * 5;
  const errorPenalty = errors * 50;
  const hintPenalty  = hints  * 100;
  return Math.max(0, base - timePenalty - errorPenalty - hintPenalty);
}

// ── Difficulty label ─────────────────────────────────────
const DIFF_LABELS = { easy: 'Fácil', medium: 'Medio', hard: 'Difícil' };
