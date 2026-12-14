/* ============================================================
   Linear System Solver — Exact Rational Math Engine & UI
   Group 5 · A3 · ITE
   ============================================================ */

"use strict";

const SUBSCRIPT = {
  '0': '\u2080', '1': '\u2081', '2': '\u2082', '3': '\u2083', '4': '\u2084',
  '5': '\u2085', '6': '\u2086', '7': '\u2087', '8': '\u2088', '9': '\u2089'
};

const sub = (n) => String(n).split('').map(d => SUBSCRIPT[d] || d).join('');

let DISPLAY_MODE = 'fraction'; // 'fraction' | 'decimal'
let STEP_VIEW_MODE = 'interactive'; // 'interactive' | 'all'
let CURRENT_STEP_IDX = 0;
let PLAY_TIMER = null;
let LAST_SOLUTION_DATA = null;

/* =========================================================
   Frac — Exact BigInt Rational Number Arithmetic
   ========================================================= */
function bigAbs(n) { return n < 0n ? -n : n; }
function bigGcd(a, b) {
  a = bigAbs(a);
  b = bigAbs(b);
  while (b !== 0n) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a === 0n ? 1n : a;
}

class Frac {
  constructor(num, den = 1n) {
    if (den === 0n) throw new Error("Division by zero");
    if (num === 0n) {
      this.n = 0n;
      this.d = 1n;
      return;
    }
    if (den < 0n) {
      num = -num;
      den = -den;
    }
    const g = bigGcd(num, den);
    this.n = num / g;
    this.d = den / g;
  }

  static fromInt(v) { return new Frac(BigInt(v), 1n); }

  static parse(raw) {
    if (raw === null || raw === undefined) return Frac.ZERO;
    const s = String(raw).trim().replace(/\s+/g, '');
    if (s === '') return Frac.ZERO;

    // Fraction format: e.g. -3/4, 1.5/2
    if (s.includes('/')) {
      const parts = s.split('/');
      if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
      const a = Frac.parseDecimal(parts[0]);
      const b = Frac.parseDecimal(parts[1]);
      if (!a || !b || b.isZero()) return null;
      return a.div(b);
    }
    return Frac.parseDecimal(s);
  }

  static parseDecimal(s) {
    if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
    const sign = s.startsWith('-') ? -1n : 1n;
    const clean = s.replace(/^[+-]/, '');
    if (!clean.includes('.')) {
      return new Frac(sign * BigInt(clean), 1n);
    }
    const [intPart, decPart] = clean.split('.');
    const scale = 10n ** BigInt(decPart.length);
    const digits = BigInt((intPart || '0') + decPart);
    return new Frac(sign * digits, scale);
  }

  isZero() { return this.n === 0n; }
  isOne()  { return this.n === 1n && this.d === 1n; }
  isNeg()  { return this.n < 0n; }
  isInt()  { return this.d === 1n; }

  neg() { return new Frac(-this.n, this.d); }
  abs() { return new Frac(bigAbs(this.n), this.d); }

  add(o) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { return new Frac(this.n * o.n, this.d * o.d); }
  div(o) {
    if (o.isZero()) throw new Error("Division by zero");
    return new Frac(this.n * o.d, this.d * o.n);
  }

  eq(o) { return this.n === o.n && this.d === o.d; }
  cmpAbs(o) {
    const lhs = bigAbs(this.n) * o.d;
    const rhs = bigAbs(o.n) * this.d;
    return lhs > rhs ? 1 : (lhs < rhs ? -1 : 0);
  }

  toNumber() {
    // Safe float conversion even for large BigInts
    const strN = this.n.toString();
    const strD = this.d.toString();
    if (strN.length <= 15 && strD.length <= 15) {
      return Number(this.n) / Number(this.d);
    }
    const scale = 1000000n;
    const scaled = (this.n * scale) / this.d;
    return Number(scaled) / 1e6;
  }

  toFractionString() {
    if (this.d === 1n) return this.n.toString();
    return `${this.n}/${this.d}`;
  }

  toDecimalString(maxDecimals = 3) {
    if (this.d === 1n) return this.n.toString();
    const num = this.toNumber();
    if (Math.abs(num) < 1e-12) return '0';
    return Number(num.toFixed(maxDecimals)).toString();
  }
}

Frac.ZERO = new Frac(0n, 1n);
Frac.ONE  = new Frac(1n, 1n);

function fmt(f) {
  if (!(f instanceof Frac)) {
    const n = Number(f);
    if (Math.abs(n) < 1e-10) return '0';
    if (Math.abs(n - Math.round(n)) < 1e-10) return String(Math.round(n));
    return Number(n.toFixed(3)).toString();
  }
  return DISPLAY_MODE === 'fraction' ? f.toFractionString() : f.toDecimalString(3);
}

/* =========================================================
   Matrix — Exact Linear Algebra Helpers on Frac[][]
   ========================================================= */
class Matrix {
  static clone(M) { return M.map(r => r.slice()); }

  static transpose(M) {
    const rows = M.length, cols = M[0].length, T = [];
    for (let j = 0; j < cols; j++) {
      const col = [];
      for (let i = 0; i < rows; i++) col.push(M[i][j]);
      T.push(col);
    }
    return T;
  }

  static multiply(A, B) {
    const rows = A.length, inner = A[0].length, cols = B[0].length, R = [];
    for (let i = 0; i < rows; i++) {
      const row = [];
      for (let j = 0; j < cols; j++) {
        let s = Frac.ZERO;
        for (let k = 0; k < inner; k++) s = s.add(A[i][k].mul(B[k][j]));
        row.push(s);
      }
      R.push(row);
    }
    return R;
  }

  static applyVector(A, v) {
    return A.map(row => row.reduce((s, val, j) => s.add(val.mul(v[j])), Frac.ZERO));
  }

  static subtractVectors(a, b) {
    return a.map((v, i) => v.sub(b[i]));
  }

  static determinant(square) {
    const n = square.length;
    if (n === 0 || square[0].length !== n) return null;
    const M = Matrix.clone(square);
    let det = Frac.ONE;
    for (let c = 0; c < n; c++) {
      let best = c;
      for (let r = c + 1; r < n; r++) {
        if (M[r][c].cmpAbs(M[best][c]) > 0) best = r;
      }
      if (M[best][c].isZero()) return Frac.ZERO;
      if (best !== c) {
        [M[c], M[best]] = [M[best], M[c]];
        det = det.neg();
      }
      const pivot = M[c][c];
      det = det.mul(pivot);
      for (let r = c + 1; r < n; r++) {
        if (!M[r][c].isZero()) {
          const factor = M[r][c].div(pivot);
          for (let k = c; k < n; k++) {
            M[r][k] = M[r][k].sub(factor.mul(M[c][k]));
          }
        }
      }
    }
    return det;
  }
}

/* =========================================================
   ReductionEngine — Gauss–Jordan RREF with Partial Pivoting
   ========================================================= */
class ReductionEngine {
  static silent(matrixIn, maxPivotCol = null) {
    const M = Matrix.clone(matrixIn);
    const rows = M.length, cols = M[0].length;
    const limitCol = maxPivotCol !== null ? maxPivotCol : cols;
    const pivotCols = [];
    let lead = 0;

    for (let r = 0; r < rows && lead < limitCol; r++) {
      let best = r;
      for (let i = r + 1; i < rows; i++) {
        if (M[i][lead].cmpAbs(M[best][lead]) > 0) best = i;
      }
      if (M[best][lead].isZero()) {
        lead++;
        r--;
        continue;
      }
      if (best !== r) [M[best], M[r]] = [M[r], M[best]];

      const pivotVal = M[r][lead];
      if (!pivotVal.isOne()) {
        M[r] = M[r].map(x => x.div(pivotVal));
      }
      for (let other = 0; other < rows; other++) {
        if (other === r) continue;
        const factor = M[other][lead];
        if (!factor.isZero()) {
          M[other] = M[other].map((val, c) => val.sub(factor.mul(M[r][c])));
        }
      }
      pivotCols.push(lead);
      lead++;
    }
    return { reduced: M, pivotCols };
  }

  static trace(matrixIn) {
    const M = Matrix.clone(matrixIn);
    const rows = M.length, cols = M[0].length;
    const pivotCols = [];
    const log = [];
    let lead = 0;

    log.push(StepEntry.init(M));

    for (let r = 0; r < rows && lead < cols; r++) {
      // Partial pivoting: select row with largest |entry| in current column
      let best = r;
      for (let i = r + 1; i < rows; i++) {
        if (M[i][lead].cmpAbs(M[best][lead]) > 0) best = i;
      }
      if (M[best][lead].isZero()) {
        lead++;
        r--;
        continue;
      }

      if (best !== r) {
        [M[best], M[r]] = [M[r], M[best]];
        log.push(StepEntry.swap(M, r, best, lead, cols));
      }

      const pivotVal = M[r][lead];
      if (!pivotVal.isOne()) {
        M[r] = M[r].map(x => x.div(pivotVal));
        log.push(StepEntry.scale(M, r, pivotVal, lead, cols));
      }

      for (let other = 0; other < rows; other++) {
        if (other === r) continue;
        const factor = M[other][lead];
        if (!factor.isZero()) {
          const before = M[other].slice();
          M[other] = M[other].map((val, c) => val.sub(factor.mul(M[r][c])));
          log.push(StepEntry.combine(M, other, r, factor, before, lead, cols));
        }
      }

      pivotCols.push(lead);
      lead++;
    }

    return { reduced: M, pivotCols, log };
  }
}

/* =========================================================
   StepEntry — Narrated RREF Step Snapshots
   ========================================================= */
const StepEntry = {
  init(M) {
    return {
      kind: 'init',
      mat: Matrix.clone(M),
      changed: new Set(),
      pivot: null,
      isInit: true,
      formatOp: () => 'ម៉ាទ្រីស Augmented [A | b] ដំបូង',
      formatDesc: () => 'រៀបចំម៉ាទ្រីសមេគុណ A និងវ៉ិចទ័រ b ចូលគ្នា ដើម្បីចាប់ផ្តើម Gauss–Jordan Elimination។'
    };
  },
  swap(M, r, i, lead, cols) {
    const changed = new Set();
    for (let c = 0; c < cols; c++) {
      changed.add(`${r},${c}`);
      changed.add(`${i},${c}`);
    }
    return {
      kind: 'swap',
      mat: Matrix.clone(M),
      changed,
      pivot: `${r},${lead}`,
      formatOp: () => `R${sub(r + 1)} ↔ R${sub(i + 1)}`,
      formatDesc: () => `ប្តូរជួរដេកទី ${r + 1} និងទី ${i + 1} ដើម្បីជ្រើសរើស Pivot ធំជាងគេនៅជួរឈរទី ${lead + 1} (Partial Pivoting)។`
    };
  },
  scale(M, r, pivotVal, lead, cols) {
    const changed = new Set();
    for (let c = 0; c < cols; c++) changed.add(`${r},${c}`);
    const inv = Frac.ONE.div(pivotVal);
    return {
      kind: 'scale',
      mat: Matrix.clone(M),
      changed,
      pivot: `${r},${lead}`,
      formatOp: () => {
        const multStr = inv.isInt() ? fmt(inv) : `(${fmt(inv)})`;
        return `R${sub(r + 1)} ← ${multStr} · R${sub(r + 1)}`;
      },
      formatDesc: () => `ចែកជួរដេកទី ${r + 1} នឹង ${fmt(pivotVal)} ដើម្បីធ្វើឲ្យ Pivot នៅទីតាំង (${r + 1}, ${lead + 1}) ស្មើ 1។`
    };
  },
  combine(M, targetRow, sourceRow, factor, beforeRow, lead, cols) {
    const changed = new Set();
    for (let c = 0; c < cols; c++) {
      if (!M[targetRow][c].eq(beforeRow[c])) changed.add(`${targetRow},${c}`);
    }
    return {
      kind: 'combine',
      mat: Matrix.clone(M),
      changed,
      pivot: `${sourceRow},${lead}`,
      formatOp: () => {
        const sign = factor.isNeg() ? '+' : '−';
        const mag = factor.abs();
        const coefStr = mag.isOne() ? '' : (mag.isInt() ? `${fmt(mag)} · ` : `(${fmt(mag)}) · `);
        return `R${sub(targetRow + 1)} ← R${sub(targetRow + 1)} ${sign} ${coefStr}R${sub(sourceRow + 1)}`;
      },
      formatDesc: () => `លុបធាតុនៅជួរដេកទី ${targetRow + 1} ជួរឈរទី ${lead + 1} ឲ្យស្មើ 0 ដោយប្រើជួរដេក Pivot ទី ${sourceRow + 1}។`
    };
  }
};

/* =========================================================
   HTML Renderers
   ========================================================= */
const Render = {
  plainMatrix(M) {
    let out = '<table class="aug">';
    for (let i = 0; i < M.length; i++) {
      out += '<tr>';
      for (let j = 0; j < M[0].length; j++) {
        out += `<td>${fmt(M[i][j])}</td>`;
      }
      out += '</tr>';
    }
    out += '</table>';
    return out;
  },

  augmentedTable(M, sepCol, changedCells, pivotCell) {
    const rows = M.length, cols = M[0].length;
    let out = '<div class="aug-scroll"><table class="aug">';
    for (let i = 0; i < rows; i++) {
      out += '<tr>';
      for (let j = 0; j < cols; j++) {
        const key = `${i},${j}`;
        const classes = [];
        if (j === sepCol) classes.push('sep');
        if (pivotCell === key) classes.push('pivot');
        else if (changedCells && changedCells.has(key)) classes.push('changed');
        out += `<td class="${classes.join(' ')}">${fmt(M[i][j])}</td>`;
      }
      out += '</tr>';
    }
    out += '</table></div>';
    return out;
  },

  stepCard(step, idx, sepCol) {
    const classes = ['step-note'];
    if (step.isInit) classes.push('is-init');
    if (step.pivot) classes.push('on-pivot');
    return `
      <div class="${classes.join(' ')}">
        <div class="step-op">
          <span class="step-idx">${step.isInit ? '0' : idx}</span>
          <span>${step.formatOp()}</span>
        </div>
        <p class="step-desc">${step.formatDesc()}</p>
        ${Render.augmentedTable(step.mat, sepCol, step.changed, step.pivot)}
        <div class="step-legend">
          <span class="legend-item"><span class="legend-swatch legend-swatch--pivot"></span> Pivot</span>
          <span class="legend-item"><span class="legend-swatch legend-swatch--changed"></span> តម្លៃដែលបានផ្លាស់ប្តូរ</span>
        </div>
      </div>
    `;
  },

  stepExplorer(log, sepCol) {
    const total = log.length;
    const isInteractive = STEP_VIEW_MODE === 'interactive';
    const clampedIdx = Math.min(Math.max(CURRENT_STEP_IDX, 0), total - 1);
    CURRENT_STEP_IDX = clampedIdx;

    let bodyHtml = '';
    if (isInteractive) {
      const isPlaying = PLAY_TIMER !== null;
      bodyHtml += `
        <div class="player-controls">
          <div class="player-btns">
            <button class="player-btn" type="button" data-player="prev" ${clampedIdx === 0 ? 'disabled' : ''}>← មុន</button>
            <button class="player-btn player-btn--play" type="button" data-player="play">${isPlaying ? '⏸ ផ្អាក' : '▶ លេងស្វ័យប្រវត្តិ'}</button>
            <button class="player-btn" type="button" data-player="next" ${clampedIdx === total - 1 ? 'disabled' : ''}>បន្ទាប់ →</button>
          </div>
          <div class="player-progress-wrap">
            <input class="player-range" type="range" min="0" max="${total - 1}" value="${clampedIdx}" data-player="range" aria-label="ជំហានទី">
            <span class="player-counter">${clampedIdx + 1} / ${total}</span>
          </div>
        </div>
        <div id="stepStage">${Render.stepCard(log[clampedIdx], clampedIdx, sepCol)}</div>
      `;
    } else {
      bodyHtml += log.map((step, idx) => Render.stepCard(step, idx, sepCol)).join('');
    }

    return `
      <div class="steps-section">
        <div class="steps-header">
          <h3>ជំហានដោះស្រាយ Gauss–Jordan (${total - 1} ប្រមាណវិធី)</h3>
          <div class="step-mode-switch" role="group" aria-label="របៀបបង្ហាញជំហាន">
            <button class="step-mode-btn ${isInteractive ? 'is-active' : ''}" type="button" data-step-mode="interactive">ម្តងមួយជំហាន</button>
            <button class="step-mode-btn ${!isInteractive ? 'is-active' : ''}" type="button" data-step-mode="all">បង្ហាញទាំងអស់</button>
          </div>
        </div>
        ${bodyHtml}
      </div>
    `;
  },

  diagnostics({ rankA, rankAug, n, m, detA }) {
    const freeVars = Math.max(0, n - rankA);
    let html = '<div class="diag-strip">';
    html += `<div class="diag-item"><span class="diag-k">ទំហំប្រព័ន្ធ (m×n)</span><span class="diag-v">${m} × ${n}</span></div>`;
    html += `<div class="diag-item"><span class="diag-k">Rank(A)</span><span class="diag-v">${rankA}</span></div>`;
    html += `<div class="diag-item"><span class="diag-k">Rank([A|b])</span><span class="diag-v">${rankAug}</span></div>`;
    html += `<div class="diag-item"><span class="diag-k">អថេរសេរី (n − r)</span><span class="diag-v">${freeVars}</span></div>`;
    if (detA !== null) {
      html += `<div class="diag-item"><span class="diag-k">det(A)</span><span class="diag-v">${fmt(detA)}</span></div>`;
    }
    html += '</div>';
    return html;
  },

  parametricLines(reduced, pivotCols, n) {
    const freeCols = [];
    for (let j = 0; j < n; j++) if (!pivotCols.includes(j)) freeCols.push(j);

    let html = '<div class="param-box">';
    pivotCols.forEach((col, rowIdx) => {
      const rhs = reduced[rowIdx][n];
      let terms = [];
      if (!rhs.isZero()) terms.push(fmt(rhs));

      freeCols.forEach(fc => {
        const coef = reduced[rowIdx][fc];
        if (!coef.isZero()) {
          const moved = coef.neg(); // moving to RHS flips sign
          const mag = moved.abs();
          const magStr = mag.isOne() ? '' : (mag.isInt() ? fmt(mag) : `(${fmt(mag)})`);
          const varStr = `${magStr}x${sub(fc + 1)}`;
          if (terms.length === 0) {
            terms.push(moved.isNeg() ? `−${varStr}` : varStr);
          } else {
            terms.push(moved.isNeg() ? ` − ${varStr}` : ` + ${varStr}`);
          }
        }
      });

      if (terms.length === 0) terms.push('0');
      html += `<div class="param-line"><span class="param-var">x${sub(col + 1)}</span> = ${terms.join('')}</div>`;
    });

    freeCols.forEach(fc => {
      html += `<div class="param-line"><span class="param-var">x${sub(fc + 1)}</span> = <span class="param-free-tag">អថេរសេរី (Free Variable)</span></div>`;
    });
    html += '</div>';
    return { html, freeCols };
  }
};

/* =========================================================
   Presets
   ========================================================= */
const PRESETS = {
  '1': { A: [[1, 2, 1], [2, 1, 1], [1, 3, 2]], b: [10, 11, 14] },
  '2': { A: [[1, 2, 1, 4, 0], [2, 1, 1, '0.5', 0], [1, 3, 2, '0.5', 3]], b: [10, 11, 14] },
  '3': { A: [[1, 2, 1], [2, 1, 1], [1, 3, 2], [25, 30, 20]], b: [10, 11, 14, 200] }
};

/* =========================================================
   MatrixInputBuilder — Bracketed Grid + Live Equations
   ========================================================= */
const MatrixInputBuilder = {
  snapshotValues() {
    const map = {};
    document.querySelectorAll('#matrixArea input').forEach(inp => {
      map[inp.id] = inp.value;
    });
    return map;
  },

  build(m, n, A = null, b = null, preserveExisting = false) {
    const prev = preserveExisting ? this.snapshotValues() : {};
    const area = document.getElementById('matrixArea');
    area.innerHTML = '';

    // Matrix A Block
    const aBlock = document.createElement('div');
    aBlock.className = 'mat-block';
    aBlock.innerHTML = `<div class="mat-label">ម៉ាទ្រីស A (${m}×${n})</div>`;
    const aBracket = document.createElement('div');
    aBracket.className = 'mat-bracket-wrap';
    const aGrid = document.createElement('div');
    aGrid.className = 'grid-mat';
    aGrid.style.gridTemplateColumns = `repeat(${n}, minmax(50px, 58px))`;

    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        const input = document.createElement('input');
        input.type = 'text';
        input.inputMode = 'decimal';
        input.id = `A_${i}_${j}`;
        input.dataset.row = i;
        input.dataset.col = j;
        input.dataset.mat = 'A';
        input.setAttribute('aria-label', `A ជួរដេក ${i + 1} ជួរឈរ ${j + 1}`);
        if (A && A[i] && A[i][j] !== undefined) {
          input.value = A[i][j];
        } else if (preserveExisting && prev[input.id] !== undefined) {
          input.value = prev[input.id];
        } else {
          input.value = '0';
        }
        aGrid.appendChild(input);
      }
    }
    aBracket.appendChild(aGrid);
    aBlock.appendChild(aBracket);

    // Separator
    const sep = document.createElement('div');
    sep.className = 'eq-sep';
    sep.textContent = 'x  =';

    // Vector b Block
    const bBlock = document.createElement('div');
    bBlock.className = 'mat-block';
    bBlock.innerHTML = `<div class="mat-label">វ៉ិចទ័រ b (${m}×1)</div>`;
    const bBracket = document.createElement('div');
    bBracket.className = 'mat-bracket-wrap';
    const bGrid = document.createElement('div');
    bGrid.className = 'grid-mat';
    bGrid.style.gridTemplateColumns = `minmax(54px, 64px)`;

    for (let i = 0; i < m; i++) {
      const input = document.createElement('input');
      input.type = 'text';
      input.inputMode = 'decimal';
      input.id = `b_${i}`;
      input.dataset.row = i;
      input.dataset.col = n;
      input.dataset.mat = 'b';
      input.setAttribute('aria-label', `b ជួរដេក ${i + 1}`);
      if (b && b[i] !== undefined) {
        input.value = b[i];
      } else if (preserveExisting && prev[input.id] !== undefined) {
        input.value = prev[input.id];
      } else {
        input.value = '0';
      }
      bGrid.appendChild(input);
    }
    bBracket.appendChild(bGrid);
    bBlock.appendChild(bBracket);

    area.appendChild(aBlock);
    area.appendChild(sep);
    area.appendChild(bBlock);

    this.attachCellEvents(m, n);
    this.updateEquationPreview(m, n);
    this.clearError();
  },

  attachCellEvents(m, n) {
    const inputs = document.querySelectorAll('#matrixArea input');
    inputs.forEach(inp => {
      inp.addEventListener('focus', () => inp.select());
      inp.addEventListener('input', () => {
        inp.classList.remove('is-invalid');
        this.clearError();
        this.updateEquationPreview(m, n);
      });
      inp.addEventListener('keydown', (e) => {
        const r = Number(inp.dataset.row);
        const c = Number(inp.dataset.col);
        let nr = r, nc = c;
        if (e.key === 'ArrowRight' && inp.selectionStart === inp.value.length) nc = Math.min(n, c + 1);
        else if (e.key === 'ArrowLeft' && inp.selectionStart === 0) nc = Math.max(0, c - 1);
        else if (e.key === 'ArrowDown') nr = Math.min(m - 1, r + 1);
        else if (e.key === 'ArrowUp') nr = Math.max(0, r - 1);
        else if (e.key === 'Enter') {
          e.preventDefault();
          if (c < n) nc = c + 1;
          else if (r < m - 1) { nr = r + 1; nc = 0; }
          else { solve(); return; }
        } else return;

        if (nr !== r || nc !== c) {
          e.preventDefault();
          const targetId = nc === n ? `b_${nr}` : `A_${nr}_${nc}`;
          const el = document.getElementById(targetId);
          if (el) el.focus();
        }
      });
    });
  },

  updateEquationPreview(m, n) {
    const container = document.getElementById('equationPreview');
    if (!container) return;
    const lines = [];
    for (let i = 0; i < m; i++) {
      const terms = [];
      for (let j = 0; j < n; j++) {
        const raw = document.getElementById(`A_${i}_${j}`)?.value ?? '0';
        const val = Frac.parse(raw);
        if (!val || val.isZero()) continue;
        const absVal = val.abs();
        const coefStr = absVal.isOne() ? '' : (absVal.isInt() ? absVal.toFractionString() : `(${absVal.toFractionString()})`);
        const term = `${coefStr}x${sub(j + 1)}`;
        if (terms.length === 0) {
          terms.push(val.isNeg() ? `−${term}` : term);
        } else {
          terms.push(val.isNeg() ? ` − ${term}` : ` + ${term}`);
        }
      }
      const lhs = terms.length > 0 ? terms.join('') : '0';
      const rhsRaw = document.getElementById(`b_${i}`)?.value ?? '0';
      const rhsFrac = Frac.parse(rhsRaw);
      const rhsStr = rhsFrac ? rhsFrac.toFractionString() : '?';
      lines.push(`<div class="eq-line"><span class="eq-idx">(${i + 1})</span>${lhs} = <span class="eq-rhs">${rhsStr}</span></div>`);
    }
    container.innerHTML = lines.join('');
  },

  showError(msg) {
    const el = document.getElementById('inputError');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
  },

  clearError() {
    const el = document.getElementById('inputError');
    if (el) el.hidden = true;
  },

  read() {
    const m = clampDim(document.getElementById('rows').value);
    const n = clampDim(document.getElementById('cols').value);
    const A = [], b = [];
    let invalidCount = 0;

    for (let i = 0; i < m; i++) {
      const row = [];
      for (let j = 0; j < n; j++) {
        const el = document.getElementById(`A_${i}_${j}`);
        const parsed = Frac.parse(el.value);
        if (!parsed) {
          el.classList.add('is-invalid');
          invalidCount++;
        } else {
          el.classList.remove('is-invalid');
          row.push(parsed);
        }
      }
      A.push(row);

      const bEl = document.getElementById(`b_${i}`);
      const parsedB = Frac.parse(bEl.value);
      if (!parsedB) {
        bEl.classList.add('is-invalid');
        invalidCount++;
      } else {
        bEl.classList.remove('is-invalid');
        b.push(parsedB);
      }
    }

    if (invalidCount > 0) {
      this.showError(`មានប្រអប់ទិន្នន័យមិនត្រឹមត្រូវចំនួន ${invalidCount}។ សូមបញ្ចូលលេខគត់ ទសភាគ (ឧ. 0.5) ឬប្រភាគ (ឧ. 1/2) ដែលភាគបែងខុសពី 0។`);
      return null;
    }

    this.clearError();
    return { A, b, m, n };
  }
};

/* =========================================================
   ResultRenderer — Computes & Renders Complete Analysis
   ========================================================= */
const ResultRenderer = {
  analyze({ A, b, m, n }) {
    const augmented = A.map((row, i) => row.concat([b[i]]));
    const { reduced, pivotCols, log } = ReductionEngine.trace(augmented);
    const inconsistent = pivotCols.includes(n);
    const rankAug = pivotCols.length;
    const rankA = pivotCols.filter(c => c < n).length;
    const detA = m === n ? Matrix.determinant(A) : null;

    return { A, b, m, n, reduced, pivotCols, log, inconsistent, rankA, rankAug, detA };
  },

  render(state) {
    const { A, b, m, n, reduced, pivotCols, log, inconsistent, rankA, rankAug, detA } = state;
    const diagHtml = Render.diagnostics({ rankA, rankAug, n, m, detA });

    if (inconsistent) {
      return this.leastSquares(state, diagHtml);
    }
    if (rankA === n) {
      return this.uniqueSolution(state, diagHtml) + Render.stepExplorer(log, n);
    }
    return this.infiniteSolutions(state, diagHtml) + Render.stepExplorer(log, n);
  },

  uniqueSolution({ A, b, n, reduced, pivotCols }, diagHtml) {
    let html = '<span class="stamp stamp-unique">✓ ចម្លើយតែមួយ (Unique Solution)</span>';
    html += diagHtml;

    const x = new Array(n).fill(Frac.ZERO);
    pivotCols.forEach((col, rowIdx) => { x[col] = reduced[rowIdx][n]; });

    html += '<div class="result-cards">';
    x.forEach((v, i) => {
      const subDec = (DISPLAY_MODE === 'fraction' && !v.isInt())
        ? `<div class="sub-v">≈ ${v.toDecimalString(3)}</div>` : '';
      html += `
        <div class="val-card" style="--stagger:${i * 55}ms">
          <div class="k">x${sub(i + 1)}</div>
          <div class="v">${fmt(v)}</div>
          ${subDec}
        </div>`;
    });
    html += '</div>';

    // Exact verification Ax = b
    const Ax = Matrix.applyVector(A, x);
    const verified = Ax.every((val, i) => val.eq(b[i]));
    if (verified) {
      html += `<div class="verify-box">✓ ផ្ទៀងផ្ទាត់រួចរាល់៖ A · x = [${Ax.map(fmt).join(', ')}]ᵀ = b (កំហុស = 0)</div>`;
    }
    return html;
  },

  infiniteSolutions({ A, b, n, reduced, pivotCols, rankA }, diagHtml) {
    let html = '<span class="stamp stamp-infinite">∞ ចម្លើយច្រើនមិនកំណត់ (Infinite Solutions)</span>';
    html += diagHtml;

    const { html: paramHtml, freeCols } = Render.parametricLines(reduced, pivotCols, n);
    html += `<div class="note">Rank(A) = ${rankA} &lt; ${n} → មាន <strong>${n - rankA}</strong> ដឺក្រេនៃសេរីភាព។ `
          + `អថេរសេរី៖ <strong>${freeCols.map(c => 'x' + sub(c + 1)).join(', ')}</strong></div>`;
    html += paramHtml;

    // Particular solution check (free vars = 0)
    const xSample = new Array(n).fill(Frac.ZERO);
    pivotCols.forEach((col, rowIdx) => { xSample[col] = reduced[rowIdx][n]; });
    const Ax = Matrix.applyVector(A, xSample);
    const verified = Ax.every((val, i) => val.eq(b[i]));
    if (verified) {
      html += `<div class="verify-box">✓ ផ្ទៀងផ្ទាត់ចម្លើយពិសេស (កំណត់អថេរសេរី = 0)៖ x = [${xSample.map(fmt).join(', ')}]ᵀ ផ្ទៀងផ្ទាត់ A·x = b</div>`;
    }
    return html;
  },

  leastSquares({ A, b, m, n, log }, diagHtml) {
    let html = '<span class="stamp stamp-ls">≈ គ្មានចម្លើយពិត → Least Squares</span>';
    html += diagHtml;
    html += '<div class="note">ប្រព័ន្ធនេះ <strong>Inconsistent</strong> (RREF មានជួរដេកទម្រង់ 0 = c, c ≠ 0)។ '
          + 'ប្រព័ន្ធដោះស្រាយ Normal Equation <strong>AᵀA x̂ = Aᵀb</strong> ដើម្បីរកចម្លើយប៉ាន់ស្មានដែលធ្វើឲ្យ ‖b − Ax̂‖² តូចបំផុត។</div>';

    const At = Matrix.transpose(A);
    const AtA = Matrix.multiply(At, A);
    const AtbVec = Matrix.applyVector(At, b);
    const AtbMat = AtbVec.map(v => [v]);

    // Show Normal Equation matrices A^T A and A^T b
    html += `
      <div class="ls-matrices">
        <div class="ls-mat-card">
          <div class="ls-mat-title">AᵀA (${n}×${n})</div>
          ${Render.plainMatrix(AtA)}
        </div>
        <div class="ls-mat-card">
          <div class="ls-mat-title">Aᵀb (${n}×1)</div>
          ${Render.plainMatrix(AtbMat)}
        </div>
      </div>
    `;

    // Solve Normal Equation [A^T A | A^T b] via RREF (works even when A^T A is singular!)
    const normalAug = AtA.map((row, i) => row.concat([AtbVec[i]]));
    const { reduced: normRed, pivotCols: normPivots } = ReductionEngine.silent(normalAug, n);
    const isSingularAtA = normPivots.length < n;

    // Extract particular least squares solution (setting any free vars to 0)
    const xLS = new Array(n).fill(Frac.ZERO);
    normPivots.forEach((col, rowIdx) => { xLS[col] = normRed[rowIdx][n]; });

    if (isSingularAtA) {
      html += '<div class="note">ចំណាំ៖ <strong>AᵀA ជាម៉ាទ្រីស Singular</strong> (ជួរឈរនៃ A ពឹងផ្អែកលីនេអ៊ែរ)។ '
            + 'មានចម្លើយ Least Squares ច្រើនមិនកំណត់ដែលផ្តល់តម្លៃ SSE តូចបំផុតដូចគ្នា។ ខាងក្រោមជាទម្រង់ទូទៅ និងចម្លើយពិសេសមួយ៖</div>';
      html += Render.parametricLines(normRed, normPivots, n).html;
    }

    const Ax = Matrix.applyVector(A, xLS);
    const residual = Matrix.subtractVectors(b, Ax);
    const SSE = residual.reduce((s, r) => s.add(r.mul(r)), Frac.ZERO);
    const norm = Math.sqrt(Math.max(0, SSE.toNumber()));

    html += '<div class="result-cards">';
    xLS.forEach((v, i) => {
      const subDec = (DISPLAY_MODE === 'fraction' && !v.isInt())
        ? `<div class="sub-v">≈ ${v.toDecimalString(3)}</div>` : '';
      html += `
        <div class="val-card" style="--stagger:${i * 55}ms">
          <div class="k">x̂${sub(i + 1)}</div>
          <div class="v">${fmt(v)}</div>
          ${subDec}
        </div>`;
    });
    html += `
      <div class="val-card val-card--accent" style="--stagger:${n * 55}ms">
        <div class="k">SSE = ‖r‖²</div>
        <div class="v">${fmt(SSE)}</div>
        ${DISPLAY_MODE === 'fraction' && !SSE.isInt() ? `<div class="sub-v">≈ ${SSE.toDecimalString(3)}</div>` : ''}
      </div>
      <div class="val-card val-card--accent" style="--stagger:${(n + 1) * 55}ms">
        <div class="k">‖b − Ax̂‖</div>
        <div class="v">${fmt(norm)}</div>
      </div>`;
    html += '</div>';

    // Residual table with visual magnitude bar
    const maxAbsRes = Math.max(1e-9, ...residual.map(r => Math.abs(r.toNumber())));
    html += '<div class="table-scroll"><table class="resid"><thead><tr><th>សមីការ</th><th>b</th><th>Ax̂</th><th>Residual (b − Ax̂)</th><th>ទំហំកំហុស</th></tr></thead><tbody>';
    for (let i = 0; i < m; i++) {
      const pct = Math.min(100, Math.round((Math.abs(residual[i].toNumber()) / maxAbsRes) * 100));
      html += `
        <tr>
          <td>R${sub(i + 1)}</td>
          <td>${fmt(b[i])}</td>
          <td>${fmt(Ax[i])}</td>
          <td>${fmt(residual[i])}</td>
          <td><div class="resid-bar-wrap" title="${pct}%"><div class="resid-bar" style="width:${pct}%"></div></div></td>
        </tr>`;
    }
    html += '</tbody></table></div>';

    html += Render.stepExplorer(log, n);
    return html;
  }
};

/* =========================================================
   Step Explorer Controls & Playback
   ========================================================= */
function stopPlayback() {
  if (PLAY_TIMER !== null) {
    clearInterval(PLAY_TIMER);
    PLAY_TIMER = null;
  }
}

function renderCurrentResult() {
  if (!LAST_SOLUTION_DATA) return;
  const body = document.getElementById('resultBody');
  const modeLabel = document.getElementById('resultModeLabel');
  if (modeLabel) {
    modeLabel.textContent = DISPLAY_MODE === 'fraction' ? 'EXACT RATIONAL' : 'DECIMAL (3 DP)';
  }
  body.innerHTML = ResultRenderer.render(LAST_SOLUTION_DATA);
  wireStepExplorer();
}

function wireStepExplorer() {
  const body = document.getElementById('resultBody');
  if (!body || !LAST_SOLUTION_DATA) return;

  body.querySelectorAll('[data-step-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopPlayback();
      STEP_VIEW_MODE = btn.dataset.stepMode;
      renderCurrentResult();
    });
  });

  const prevBtn = body.querySelector('[data-player="prev"]');
  const nextBtn = body.querySelector('[data-player="next"]');
  const playBtn = body.querySelector('[data-player="play"]');
  const rangeEl = body.querySelector('[data-player="range"]');
  const total = LAST_SOLUTION_DATA.log.length;

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      stopPlayback();
      if (CURRENT_STEP_IDX > 0) {
        CURRENT_STEP_IDX--;
        renderCurrentResult();
      }
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      stopPlayback();
      if (CURRENT_STEP_IDX < total - 1) {
        CURRENT_STEP_IDX++;
        renderCurrentResult();
      }
    });
  }
  if (rangeEl) {
    rangeEl.addEventListener('input', (e) => {
      stopPlayback();
      CURRENT_STEP_IDX = parseInt(e.target.value, 10) || 0;
      renderCurrentResult();
    });
  }
  if (playBtn) {
    playBtn.addEventListener('click', () => {
      if (PLAY_TIMER !== null) {
        stopPlayback();
        renderCurrentResult();
        return;
      }
      if (CURRENT_STEP_IDX >= total - 1) CURRENT_STEP_IDX = 0;
      PLAY_TIMER = setInterval(() => {
        if (CURRENT_STEP_IDX < total - 1) {
          CURRENT_STEP_IDX++;
          renderCurrentResult();
        } else {
          stopPlayback();
          renderCurrentResult();
        }
      }, 1350);
      renderCurrentResult();
    });
  }
}

/* =========================================================
   App Controls & Wiring
   ========================================================= */
function clampDim(val) {
  const n = parseInt(val, 10);
  if (Number.isNaN(n)) return 3;
  return Math.min(8, Math.max(1, n));
}

function setActivePresetChip(key) {
  document.querySelectorAll('.chip[data-preset]').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.preset === key);
  });
}

function rebuildFromDims(preserve = true) {
  const m = clampDim(document.getElementById('rows').value);
  const n = clampDim(document.getElementById('cols').value);
  document.getElementById('rows').value = m;
  document.getElementById('cols').value = n;
  MatrixInputBuilder.build(m, n, null, null, preserve);
  document.getElementById('resultCard').style.display = 'none';
  stopPlayback();
}

function generateRandomSystem() {
  const m = clampDim(document.getElementById('rows').value);
  const n = clampDim(document.getElementById('cols').value);
  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const A = [];
  const b = [];
  for (let i = 0; i < m; i++) {
    const row = [];
    for (let j = 0; j < n; j++) row.push(randInt(-5, 6));
    A.push(row);
    b.push(randInt(-10, 15));
  }
  setActivePresetChip('random');
  MatrixInputBuilder.build(m, n, A, b, false);
  document.getElementById('resultCard').style.display = 'none';
  stopPlayback();
}

function loadPreset(key) {
  stopPlayback();
  if (key === 'clear') {
    setActivePresetChip(null);
    rebuildFromDims(false);
    return;
  }
  if (key === 'random') {
    generateRandomSystem();
    return;
  }
  const preset = PRESETS[key];
  if (!preset) return;
  document.getElementById('rows').value = preset.A.length;
  document.getElementById('cols').value = preset.A[0].length;
  setActivePresetChip(key);
  MatrixInputBuilder.build(preset.A.length, preset.A[0].length, preset.A, preset.b, false);
  document.getElementById('resultCard').style.display = 'none';
}

function solve() {
  stopPlayback();
  const data = MatrixInputBuilder.read();
  if (!data) return;

  LAST_SOLUTION_DATA = ResultRenderer.analyze(data);
  CURRENT_STEP_IDX = LAST_SOLUTION_DATA.log.length - 1; // start at final RREF or step 0? Let's start at step 0 for interactive learning!
  CURRENT_STEP_IDX = 0;

  renderCurrentResult();

  const card = document.getElementById('resultCard');
  card.style.display = 'block';
  card.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('rows').addEventListener('change', () => {
    setActivePresetChip(null);
    rebuildFromDims(true);
  });
  document.getElementById('cols').addEventListener('change', () => {
    setActivePresetChip(null);
    rebuildFromDims(true);
  });

  // Dimension stepper buttons
  document.querySelectorAll('.step-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.step);
      if (!target) return;
      const next = clampDim(Number(target.value) + Number(btn.dataset.delta));
      if (next !== Number(target.value)) {
        target.value = next;
        setActivePresetChip(null);
        rebuildFromDims(true);
      }
    });
  });

  // Display format switcher (Fraction vs Decimal)
  document.querySelectorAll('[data-format]').forEach(btn => {
    btn.addEventListener('click', () => {
      DISPLAY_MODE = btn.dataset.format;
      document.querySelectorAll('[data-format]').forEach(b =>
        b.classList.toggle('is-active', b.dataset.format === DISPLAY_MODE)
      );
      if (LAST_SOLUTION_DATA && document.getElementById('resultCard').style.display !== 'none') {
        renderCurrentResult();
      }
    });
  });

  document.getElementById('solveBtn').addEventListener('click', solve);

  document.querySelectorAll('.chip[data-preset]').forEach(btn => {
    btn.addEventListener('click', () => loadPreset(btn.dataset.preset));
  });

  // Expose API for app.js concept cards
  window.LinearSolver = { loadPreset, solve };

  // Initialize with Preset 1
  loadPreset('1');
});
