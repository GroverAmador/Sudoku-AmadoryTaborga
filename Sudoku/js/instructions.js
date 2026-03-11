/* ===== INSTRUCTIONS SCREEN JS ===== */

// ── Mini demo board ──────────────────────────────────────
// Shows a single row to demonstrate row, column, box rule
(function buildMiniDemo() {
  const demo = document.getElementById('miniDemo');
  if (!demo) return;

  // Show 3 rows of a partial board to illustrate rules
  const rows = [
    [5, 3, 0,  0, 7, 0,  0, 0, 0],
    [6, 0, 0,  1, 9, 5,  0, 0, 0],
    [0, 9, 8,  0, 0, 0,  0, 6, 0],
  ];

  // Cells that are "just filled in" (correct, user-entered)
  const newlyFilled = new Set(['0-2', '1-1', '1-2', '2-0', '2-6']);

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 9; c++) {
      const cell = document.createElement('div');
      cell.className = 'mini-cell';
      const v = rows[r][c];
      if (v !== 0) {
        cell.textContent = v;
        if (newlyFilled.has(`${r}-${c}`)) {
          cell.classList.add('correct');
        } else {
          cell.classList.add('fixed');
        }
      }
      demo.appendChild(cell);
    }
  }
})();

// ── Stagger section animations ───────────────────────────
// Already handled via CSS delay classes on the HTML
// Add slight scroll-reveal enhancement
if ('IntersectionObserver' in window) {
  const sections = document.querySelectorAll('.inst-section');
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  sections.forEach((sec, i) => {
    sec.style.opacity    = '0';
    sec.style.transform  = 'translateY(16px)';
    sec.style.transition = `opacity 0.4s ease ${i * 0.07}s, transform 0.4s ease ${i * 0.07}s`;
    obs.observe(sec);
  });
}
