import { parseFATransitions, testUserFA } from '../engines/faSimulator';
import { cfgDerivePath } from '../engines/grammarEngine';
import { parsePdaTransitions, simulatePdaBfs } from '../engines/pdaSimulator';
import { escapeHtml } from '../utils/dom';
import { normEpsilon } from '../utils/notation';

type ConvSandboxMode = 'dfa2rg' | 'rg2nfa' | 'cfg2pda';

let convMode: ConvSandboxMode = 'dfa2rg';

// Mode 1: DFA -> RG
let dfaAccept = 'q2';
let dfaRulesRaw = 'q0, b -> q0\nq0, a -> q1\nq1, a -> q1\nq1, b -> q2\nq2, a -> q2\nq2, b -> q2';
let dfaTestStr = 'aab';

// Mode 2: RG -> NFA
let rgRulesRaw = 'S -> aaT\nT -> aT | bT | e';
let rgTestStr = 'aabba';

// Mode 3: CFG -> PDA
let cfgSigma = 'a, b';
let cfgRulesRaw = 'S -> aSb | e';
let cfgTestStr = 'aabb';

export function mountConversionsPlaygroundView(container: HTMLElement): void {
  render(container);
}

function render(container: HTMLElement): void {
  const modeBar = `
    <div class="p-4 rounded-2xl bg-surface border border-border flex flex-wrap items-center justify-between gap-3">
      <div>
        <span class="mono text-[11px] font-semibold uppercase tracking-wider text-purplex">Playground · Conversions</span>
        <h2 class="text-lg font-bold text-ink tracking-tight">Interactive Mechanical Converter Workbench</h2>
      </div>
      <div class="flex flex-wrap gap-1.5 text-xs font-mono">
        <button data-cpg-mode="dfa2rg" class="btn-press px-3.5 py-1.5 rounded-full border ${convMode === 'dfa2rg' ? 'bg-invertbg border-invertbg text-invertink font-bold' : 'bg-bg border-border text-muted hover:text-ink'}">DFA (q0–qn) &rarr; RG</button>
        <button data-cpg-mode="rg2nfa" class="btn-press px-3.5 py-1.5 rounded-full border ${convMode === 'rg2nfa' ? 'bg-invertbg border-invertbg text-invertink font-bold' : 'bg-bg border-border text-muted hover:text-ink'}">RG &rarr; NFA</button>
        <button data-cpg-mode="cfg2pda" class="btn-press px-3.5 py-1.5 rounded-full border ${convMode === 'cfg2pda' ? 'bg-invertbg border-invertbg text-invertink font-bold' : 'bg-bg border-border text-muted hover:text-ink'}">CFG &rarr; PDA</button>
      </div>
    </div>
  `;

  let bodyHtml = '';
  if (convMode === 'dfa2rg') {
    const { transitions, errors } = parseFATransitions(dfaRulesRaw);
    const accSet = new Set(normEpsilon(dfaAccept).split(/[\s,]+/).filter(Boolean));
    const rgRules: string[] = transitions.map(t => `${t.from} -> ${t.sym}${t.to}`);
    accSet.forEach(f => rgRules.push(`${f} -> e`));
    const dfaOk = errors.length === 0 && testUserFA('dfa', 'q0', accSet, transitions, dfaTestStr);

    const rulesMap: Record<string, string[]> = {};
    const terms = new Set<string>();
    transitions.forEach(t => {
      terms.add(t.sym);
      if (!rulesMap[t.from]) rulesMap[t.from] = [];
      rulesMap[t.from].push(`${t.sym}${t.to}`);
    });
    accSet.forEach(f => {
      if (!rulesMap[f]) rulesMap[f] = [];
      rulesMap[f].push('e');
    });
    const rgPath = cfgDerivePath('q0', rulesMap, terms, normEpsilon(dfaTestStr.trim()) || 'e');

    bodyHtml = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs font-mono">
        <div class="lg:col-span-6 p-4 rounded-2xl bg-surface border border-border space-y-3">
          <div class="font-bold text-cyanx uppercase">Input DFA (start = q0)</div>
          <div><label class="block text-[10px] text-muted mb-1">Accepting States F</label><input id="cpg-dfa-f" value="${escapeHtml(dfaAccept)}" class="w-full px-3 py-1.5 rounded-xl bg-bg border border-border text-ink" /></div>
          <div><label class="block text-[10px] text-muted mb-1">Transitions (q0, a -> q1)</label><textarea id="cpg-dfa-t" rows="7" class="w-full p-3 rounded-xl bg-bg border border-border text-ink">${escapeHtml(dfaRulesRaw)}</textarea></div>
          <div class="flex gap-2">
            <input id="cpg-dfa-s" value="${escapeHtml(dfaTestStr)}" placeholder="test string" class="flex-1 px-3 py-1.5 rounded-xl bg-bg border border-border text-ink" />
            <button id="cpg-run" class="btn-press px-4 py-1.5 rounded-full bg-invertbg text-invertink font-bold">Convert &amp; Verify</button>
          </div>
        </div>
        <div class="lg:col-span-6 p-4 rounded-2xl bg-surface border border-border space-y-3">
          <div class="font-bold text-mint uppercase">Generated Regular Grammar R</div>
          <div class="p-3 rounded-xl bg-bg border border-border space-y-1 text-ink max-h-52 overflow-y-auto">
            ${rgRules.map(r => `<div>${escapeHtml(r)}</div>`).join('')}
          </div>
          <div class="p-3 rounded-xl bg-bg border border-border space-y-1">
            <div class="${dfaOk ? 'text-mint' : 'text-rosex'} font-bold">DFA Result on "${escapeHtml(dfaTestStr || 'e')}": ${dfaOk ? 'Accepted ✓' : 'Rejected ✗'}</div>
            <div class="${rgPath ? 'text-mint' : 'text-rosex'}">Derived RG Result: ${rgPath ? `Accepted (${rgPath.map(escapeHtml).join(' ⇒ ')})` : 'Rejected ✗'}</div>
          </div>
        </div>
      </div>
    `;
  } else if (convMode === 'rg2nfa') {
    const lines = normEpsilon(rgRulesRaw).split('\n').map(l => l.trim()).filter(Boolean);
    const nfaEdges: { from: string; sym: string; to: string }[] = [];
    let startNt = 'S';
    lines.forEach((line, i) => {
      const [lhsRaw, rhsRaw] = line.split(/->|→/);
      if (!lhsRaw || !rhsRaw) return;
      const lhs = lhsRaw.trim();
      if (i === 0) startNt = lhs;
      rhsRaw.split('|').map(x => x.trim()).filter(Boolean).forEach(alt => {
        if (alt === 'e') {
          nfaEdges.push({ from: lhs, sym: 'e', to: 'f' });
        } else {
          const lastChar = alt[alt.length - 1];
          if (/[A-Z]/.test(lastChar) && lastChar !== 'e') {
            const w = alt.slice(0, -1) || 'e';
            nfaEdges.push({ from: lhs, sym: w, to: lastChar });
          } else {
            nfaEdges.push({ from: lhs, sym: alt, to: 'f' });
          }
        }
      });
    });
    const ok = testUserFA('nfa', startNt, new Set(['f']), nfaEdges, rgTestStr);

    bodyHtml = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs font-mono">
        <div class="lg:col-span-6 p-4 rounded-2xl bg-surface border border-border space-y-3">
          <div class="font-bold text-mint uppercase">Input Right-Linear Grammar</div>
          <textarea id="cpg-rg-r" rows="7" class="w-full p-3 rounded-xl bg-bg border border-border text-ink">${escapeHtml(rgRulesRaw)}</textarea>
          <div class="flex gap-2">
            <input id="cpg-rg-s" value="${escapeHtml(rgTestStr)}" placeholder="test string" class="flex-1 px-3 py-1.5 rounded-xl bg-bg border border-border text-ink" />
            <button id="cpg-run" class="btn-press px-4 py-1.5 rounded-full bg-invertbg text-invertink font-bold">Convert &amp; Simulate NFA</button>
          </div>
        </div>
        <div class="lg:col-span-6 p-4 rounded-2xl bg-surface border border-border space-y-3">
          <div class="font-bold text-cyanx uppercase">Generated Whiteboard NFA Δ (F = {f})</div>
          <div class="p-3 rounded-xl bg-bg border border-border space-y-1 text-ink max-h-52 overflow-y-auto">
            ${nfaEdges.map(e => `<div>(${escapeHtml(e.from)}, <span class="text-cyanx">${escapeHtml(e.sym)}</span>, ${escapeHtml(e.to)})</div>`).join('')}
          </div>
          <div class="p-3 rounded-xl bg-bg border border-border font-bold ${ok ? 'text-mint' : 'text-rosex'}">
            Multi-Char NFA Simulation on "${escapeHtml(rgTestStr || 'e')}": ${ok ? 'Accepted ✓' : 'Rejected ✗'}
          </div>
        </div>
      </div>
    `;
  } else {
    const terms = normEpsilon(cfgSigma).split(/[\s,]+/).filter(Boolean);
    const lines = normEpsilon(cfgRulesRaw).split('\n').map(l => l.trim()).filter(Boolean);
    const pdaLines: string[] = ['((s, e, e), (f, S))'];
    lines.forEach(line => {
      const [lhsRaw, rhsRaw] = line.split(/->|→/);
      if (!lhsRaw || !rhsRaw) return;
      const lhs = lhsRaw.trim();
      rhsRaw.split('|').map(x => x.trim()).filter(Boolean).forEach(rhs => {
        pdaLines.push(`((f, e, ${lhs}), (f, ${rhs}))`);
      });
    });
    terms.forEach(t => pdaLines.push(`((f, ${t}, ${t}), (f, e))`));
    const { transitions } = parsePdaTransitions(pdaLines.join('\n'));
    const sim = simulatePdaBfs(transitions, new Set(['f']), normEpsilon(cfgTestStr.trim()) || 'e', 's');

    bodyHtml = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs font-mono">
        <div class="lg:col-span-6 p-4 rounded-2xl bg-surface border border-border space-y-3">
          <div class="font-bold text-amberx uppercase">Input CFG (Start = S)</div>
          <div><label class="block text-[10px] text-muted mb-1">Terminals Σ</label><input id="cpg-cfg-sig" value="${escapeHtml(cfgSigma)}" class="w-full px-3 py-1.5 rounded-xl bg-bg border border-border text-ink" /></div>
          <textarea id="cpg-cfg-r" rows="6" class="w-full p-3 rounded-xl bg-bg border border-border text-ink">${escapeHtml(cfgRulesRaw)}</textarea>
          <div class="flex gap-2">
            <input id="cpg-cfg-s" value="${escapeHtml(cfgTestStr)}" placeholder="test string" class="flex-1 px-3 py-1.5 rounded-xl bg-bg border border-border text-ink" />
            <button id="cpg-run" class="btn-press px-4 py-1.5 rounded-full bg-invertbg text-invertink font-bold">Convert &amp; Trace PDA</button>
          </div>
        </div>
        <div class="lg:col-span-6 p-4 rounded-2xl bg-surface border border-border space-y-3">
          <div class="font-bold text-cyanx uppercase">Generated PDA M = ({s, f}, Σ, V, Δ, s, {f})</div>
          <div class="p-3 rounded-xl bg-bg border border-border space-y-1 text-ink max-h-44 overflow-y-auto">
            ${pdaLines.map((l, i) => `<div><span class="text-muted">${i + 1}.</span> ${escapeHtml(l)}</div>`).join('')}
          </div>
          <div class="p-3 rounded-xl bg-bg border border-border space-y-1">
            <div class="font-bold ${sim.accepted ? 'text-mint' : 'text-rosex'}">PDA Trace on "${escapeHtml(cfgTestStr || 'e')}": ${sim.accepted ? `Accepted (${(sim.trace?.length || 1) - 1} steps) ✓` : 'Rejected ✗'}</div>
            ${sim.trace ? `<div class="text-muted max-h-24 overflow-y-auto pt-1">${sim.trace.map(r => `[${escapeHtml(r.state)}, ${escapeHtml(r.input)}, ${escapeHtml(r.stack)}]`).join(' → ')}</div>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  container.innerHTML = `<div class="space-y-4">${modeBar}${bodyHtml}</div>`;

  container.querySelectorAll<HTMLButtonElement>('[data-cpg-mode]').forEach(b =>
    b.addEventListener('click', () => {
      convMode = b.dataset.cpgMode as ConvSandboxMode;
      render(container);
    })
  );

  document.getElementById('cpg-run')?.addEventListener('click', () => {
    if (convMode === 'dfa2rg') {
      dfaAccept = (document.getElementById('cpg-dfa-f') as HTMLInputElement).value;
      dfaRulesRaw = (document.getElementById('cpg-dfa-t') as HTMLTextAreaElement).value;
      dfaTestStr = (document.getElementById('cpg-dfa-s') as HTMLInputElement).value;
    } else if (convMode === 'rg2nfa') {
      rgRulesRaw = (document.getElementById('cpg-rg-r') as HTMLTextAreaElement).value;
      rgTestStr = (document.getElementById('cpg-rg-s') as HTMLInputElement).value;
    } else {
      cfgSigma = (document.getElementById('cpg-cfg-sig') as HTMLInputElement).value;
      cfgRulesRaw = (document.getElementById('cpg-cfg-r') as HTMLTextAreaElement).value;
      cfgTestStr = (document.getElementById('cpg-cfg-s') as HTMLInputElement).value;
    }
    render(container);
  });
}
