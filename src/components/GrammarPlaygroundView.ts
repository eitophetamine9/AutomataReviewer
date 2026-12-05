import { CFG_EXAMPLES } from '../data/cfgData';
import { RG_EXAMPLES } from '../data/rgData';
import { cfgDerivePath, gradeGrammar } from '../engines/grammarEngine';
import { escapeHtml, insertAtCursor, showToast } from '../utils/dom';
import { normEpsilon } from '../utils/notation';

interface GrammarSandboxState {
  sigma: string;
  v: string;
  start: string;
  rules: string;
  testInput: string;
  batchPos: string;
  batchNeg: string;
}

const stateMap: Record<'rg' | 'cfg', GrammarSandboxState> = {
  rg: {
    sigma: 'a, b',
    v: 'a, b, S, A',
    start: 'S',
    rules: RG_EXAMPLES[2].rules.join('\n'),
    testInput: 'baa',
    batchPos: 'aa, aaa, baa, abaa',
    batchNeg: 'e, a, b, ab, aab'
  },
  cfg: {
    sigma: 'a, b',
    v: 'a, b, S',
    start: 'S',
    rules: CFG_EXAMPLES[0].rules.join('\n'),
    testInput: 'aabb',
    batchPos: 'e, ab, aabb, aaabbb',
    batchNeg: 'a, b, aab, abb, ba'
  }
};

function parseGrammarInputs(st: GrammarSandboxState) {
  const sigma = new Set(normEpsilon(st.sigma).split(/[\s,]+/).filter(Boolean));
  const vSet = new Set(normEpsilon(st.v).split(/[\s,]+/).filter(Boolean));
  const rulesMap: Record<string, string[]> = {};
  const lines = normEpsilon(st.rules).split('\n').map(l => l.trim()).filter(Boolean);
  let isRegular = true;
  lines.forEach(line => {
    const parts = line.split(/->|→/);
    if (parts.length !== 2) return;
    const lhs = parts[0].trim();
    const alts = parts[1].split('|').map(x => x.trim()).filter(Boolean);
    if (!rulesMap[lhs]) rulesMap[lhs] = [];
    alts.forEach(rhs => {
      rulesMap[lhs].push(rhs);
      if (rhs !== 'e') {
        let nts = 0;
        for (let i = 0; i < rhs.length; i++) {
          if (!sigma.has(rhs[i])) {
            nts++;
            if (i !== rhs.length - 1 || nts > 1) isRegular = false;
          }
        }
      }
    });
  });
  return { sigma, vSet, rulesMap, isRegular };
}

export function mountGrammarPlaygroundView(container: HTMLElement, mode: 'rg' | 'cfg'): void {
  render(container, mode);
}

function render(container: HTMLElement, mode: 'rg' | 'cfg'): void {
  const st = stateMap[mode];
  const presets = mode === 'rg' ? RG_EXAMPLES : CFG_EXAMPLES;
  const { sigma, rulesMap, isRegular } = parseGrammarInputs(st);
  const cleanTest = normEpsilon(st.testInput.trim()) || 'e';
  const deriv = cfgDerivePath(st.start.trim() || 'S', rulesMap, sigma, cleanTest);

  const posArr = normEpsilon(st.batchPos).split(',').map(s => s.trim()).filter(Boolean);
  const negArr = normEpsilon(st.batchNeg).split(',').map(s => s.trim()).filter(Boolean);
  const batchResult = gradeGrammar({
    sigmaStr: st.sigma,
    vStr: st.v,
    startSym: st.start.trim() || 'S',
    rawRules: st.rules,
    mode: mode === 'rg' ? 'regular' : 'cfg',
    pos: posArr,
    neg: negArr
  });

  container.innerHTML = `
    <div class="space-y-4">
      <div class="p-4 rounded-2xl bg-surface border border-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <span class="mono text-[11px] font-semibold uppercase tracking-wider text-mint">Playground · ${mode === 'rg' ? 'Right-Linear Grammar' : 'Context-Free Grammar'}</span>
          <h2 class="text-lg font-bold text-ink tracking-tight">${mode === 'rg' ? 'Regular Grammar Workbench' : 'CFG Derivation &amp; Rules Workbench'}</h2>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-xs font-mono">
          <select id="gpg-preset" class="px-2.5 py-1.5 rounded-xl bg-bg border border-border text-ink max-w-xs">
            <option value="">Load worked preset...</option>
            ${presets.map((p, i) => `<option value="${i}">${escapeHtml(p.title)}</option>`).join('')}
          </select>
          ${
            mode === 'rg'
              ? `<span class="px-3 py-1 rounded-full border ${isRegular ? 'bg-mint/15 border-mint/40 text-mint' : 'bg-rosex/15 border-rosex/40 text-rosex'} font-bold">${isRegular ? '✓ Right-Linear OK' : '✗ Violates A → wB | w'}</span>`
              : ''
          }
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-6 p-4 rounded-2xl bg-surface border border-border space-y-3 text-xs font-mono">
          <div class="grid grid-cols-3 gap-2">
            <div><label class="block text-[10px] text-muted mb-1">Σ Terminals</label><input id="gpg-sigma" value="${escapeHtml(st.sigma)}" class="w-full px-2.5 py-1.5 rounded-xl bg-bg border border-border text-ink" /></div>
            <div><label class="block text-[10px] text-muted mb-1">V (Σ ∪ NTs)</label><input id="gpg-v" value="${escapeHtml(st.v)}" class="w-full px-2.5 py-1.5 rounded-xl bg-bg border border-border text-ink" /></div>
            <div><label class="block text-[10px] text-muted mb-1">Start S</label><input id="gpg-s" value="${escapeHtml(st.start)}" class="w-full px-2.5 py-1.5 rounded-xl bg-bg border border-border text-ink" /></div>
          </div>

          <div class="flex flex-wrap gap-1.5">
            ${[' -> ', ' | ', 'e', 'aSb', 'S', 'A', 'B'].map(tok => `<button data-gpg-tok="${escapeHtml(tok)}" class="btn-press px-2 py-0.5 rounded-full bg-bg border border-border text-cyanx">+${escapeHtml(tok.trim() || '->')}</button>`).join('')}
          </div>

          <div>
            <label class="block text-[10px] text-muted mb-1">Productions R</label>
            <textarea id="gpg-rules" rows="7" class="w-full p-3 rounded-xl bg-bg border border-border text-ink focus:border-cyanx focus:outline-none">${escapeHtml(st.rules)}</textarea>
          </div>

          <button id="gpg-run" class="btn-press w-full py-2 rounded-full bg-invertbg text-invertink font-bold">Test Grammar &amp; Derivations</button>
        </div>

        <div class="lg:col-span-6 space-y-4">
          <div class="p-4 rounded-2xl bg-surface border border-border space-y-2.5 text-xs font-mono">
            <div class="font-bold text-cyanx uppercase">Single-String Derivation Stepper</div>
            <div class="flex gap-2">
              <input id="gpg-test-in" value="${escapeHtml(st.testInput)}" placeholder="e.g. aabb or e" class="flex-1 px-3 py-1.5 rounded-xl bg-bg border border-border text-ink" />
              <button id="gpg-derive-btn" class="btn-press px-4 py-1.5 rounded-full bg-cyanx/15 border border-cyanx/40 text-cyanx font-bold">Derive</button>
            </div>
            <div class="p-3 rounded-xl bg-bg border border-border min-h-[72px] leading-relaxed">
              ${
                deriv
                  ? `<div class="text-mint font-bold mb-1">✓ Accepted (${deriv.length - 1} steps)</div><div class="text-ink">${deriv.map(escapeHtml).join(' <span class="text-cyanx">⇒</span> ')}</div>`
                  : `<div class="text-rosex">✗ Not derived within search depth for "${escapeHtml(cleanTest)}"</div>`
              }
            </div>
          </div>

          <div class="p-4 rounded-2xl bg-surface border border-border space-y-2.5 text-xs font-mono">
            <div class="font-bold text-mint uppercase">Batch Accept / Reject Suite</div>
            <div class="grid grid-cols-2 gap-2">
              <div><label class="block text-[10px] text-muted mb-1">Should Accept</label><input id="gpg-pos" value="${escapeHtml(st.batchPos)}" class="w-full px-2.5 py-1 rounded-lg bg-bg border border-border text-mint" /></div>
              <div><label class="block text-[10px] text-muted mb-1">Should Reject</label><input id="gpg-neg" value="${escapeHtml(st.batchNeg)}" class="w-full px-2.5 py-1 rounded-lg bg-bg border border-border text-rosex" /></div>
            </div>
            <div class="p-3 rounded-xl bg-bg border border-border">${batchResult.html}</div>
          </div>
        </div>
      </div>
    </div>
  `;

  const syncFields = () => {
    st.sigma = (document.getElementById('gpg-sigma') as HTMLInputElement).value;
    st.v = (document.getElementById('gpg-v') as HTMLInputElement).value;
    st.start = (document.getElementById('gpg-s') as HTMLInputElement).value;
    st.rules = (document.getElementById('gpg-rules') as HTMLTextAreaElement).value;
    st.testInput = (document.getElementById('gpg-test-in') as HTMLInputElement).value;
    st.batchPos = (document.getElementById('gpg-pos') as HTMLInputElement).value;
    st.batchNeg = (document.getElementById('gpg-neg') as HTMLInputElement).value;
  };

  document.getElementById('gpg-preset')?.addEventListener('change', e => {
    const val = (e.target as HTMLSelectElement).value;
    if (val === '') return;
    const p = presets[parseInt(val, 10)];
    if (!p) return;
    st.sigma = p.sigma.replace(/[{}]/g, '');
    const nts = Array.from(new Set(p.rules.map(r => r.split(/->|→/)[0].trim())));
    st.v = [...st.sigma.split(',').map(x => x.trim()).filter(Boolean), ...nts].join(', ');
    st.start = nts[0] || 'S';
    st.rules = p.rules.join('\n');
    st.testInput = Object.keys(p.derivs)[0] || '';
    render(container, mode);
    showToast(`Loaded ${p.title}`);
  });

  container.querySelectorAll<HTMLButtonElement>('[data-gpg-tok]').forEach(b =>
    b.addEventListener('click', () => {
      insertAtCursor('gpg-rules', b.dataset.gpgTok!);
      const ta = document.getElementById('gpg-rules') as HTMLTextAreaElement | null;
      if (ta) st.rules = ta.value;
    })
  );

  document.getElementById('gpg-run')?.addEventListener('click', () => {
    syncFields();
    render(container, mode);
  });
  document.getElementById('gpg-derive-btn')?.addEventListener('click', () => {
    syncFields();
    render(container, mode);
  });
}
