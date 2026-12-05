import { CONV_PDA_TRACE } from '../data/conversionsData';
import { escapeHtml } from '../utils/dom';

let convPdaStep = 0;

export function mountConversionsClosureView(container: HTMLElement): void {
  render(container);
}

function render(container: HTMLElement): void {
  container.innerHTML = `
    <div class="space-y-6">
      <div class="bg-purplex/10 border border-purplex/40 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purplex/15 text-purplex border border-purplex/40 uppercase">07 · Reference &amp; Closure</span>
          <h2 class="text-lg sm:text-xl font-bold text-ink mt-1.5 tracking-tight">Conversion Formulas &amp; Closure Properties</h2>
        </div>
        <p class="text-xs text-muted max-w-md">Mechanical conversions across Regex, NFA, DFA, Regular Grammar, CFG, and PDA plus CFL/Regular closure rules.</p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div class="bg-surface border border-border rounded-2xl p-5 space-y-4">
          <div class="space-y-2">
            <h3 class="text-base font-bold text-mint">1. Regular Grammar → NFA</h3>
            <div class="p-3.5 rounded-xl bg-bg border border-border mono text-xs space-y-1 text-ink">
              <div class="text-cyanx font-semibold">M = (K, Σ, Δ, S, {f}) where K = (V - Σ) ∪ {f}</div>
              <div>• For each <span class="text-amberx font-semibold">A -&gt; wB</span> in R → add <span class="text-mint font-semibold">(A, w, B)</span> to Δ</div>
              <div>• For each <span class="text-amberx font-semibold">A -&gt; w</span> in R (no non-terminal) → add <span class="text-mint font-semibold">(A, w, f)</span> to Δ</div>
            </div>
          </div>

          <div class="space-y-2 pt-3 border-t border-border">
            <h3 class="text-base font-bold text-cyanx">2. DFA → Regular Grammar</h3>
            <div class="p-3.5 rounded-xl bg-bg border border-border mono text-xs space-y-1 text-ink">
              <div class="text-cyanx font-semibold">G = (V, Σ, R, s) where V = Σ ∪ K</div>
              <div>• For each transition <span class="text-amberx font-semibold">δ(q, a) = p</span> → add <span class="text-mint font-semibold">q -&gt; ap</span> to R</div>
              <div>• For each final state <span class="text-amberx font-semibold">q ∈ F</span> → add <span class="text-mint font-semibold">q -&gt; e</span> to R</div>
            </div>
          </div>

          <div class="space-y-2 pt-3 border-t border-border">
            <h3 class="text-base font-bold text-purplex">3. NFA → DFA (Subset Construction)</h3>
            <div class="p-3.5 rounded-xl bg-bg border border-border mono text-xs space-y-1 text-ink">
              <div>• Start state of DFA = <span class="text-mint font-semibold">e-closure({s})</span></div>
              <div>• For each subset <span class="text-amberx font-semibold">Q</span> and symbol <span class="text-amberx font-semibold">a ∈ Σ</span>:</div>
              <div class="pl-3 text-cyanx font-semibold">δ'(Q, a) = ⋃_{q ∈ Q} e-closure(Δ(q, a))</div>
              <div>• Accepting subsets: any <span class="text-mint font-semibold">Q</span> such that <span class="text-mint font-semibold">Q ∩ F ≠ ∅</span></div>
            </div>
          </div>
        </div>

        <div class="bg-surface border border-border rounded-2xl p-5 space-y-3">
          <h3 class="text-base font-bold text-amberx">4. CFG → PDA (Exact Whiteboard Trace: aabb)</h3>
          <div class="p-3.5 rounded-xl bg-bg border border-border mono text-xs space-y-1 text-ink">
            <div class="text-cyanx font-semibold">M = ({s, f}, Σ, V, Δ, s, {f})</div>
            <div>1. <span class="text-mint font-semibold">((s, e, e), (f, S))</span> — push start symbol S</div>
            <div>2. <span class="text-mint font-semibold">((f, e, A), (f, x))</span> — for each rule A -&gt; x in R</div>
            <div>3. <span class="text-mint font-semibold">((f, a, a), (f, e))</span> — for each terminal a ∈ Σ</div>
          </div>

          <div class="bg-bg border border-border rounded-xl p-3 overflow-x-auto">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span class="text-xs font-semibold text-ink mono">Trace for S -&gt; aSb | e on "aabb"</span>
              <div class="flex gap-1.5">
                <button id="conv-pda-prev" class="btn-press px-2.5 py-1 rounded-full bg-surface2 border border-border text-xs text-ink">←</button>
                <button id="conv-pda-next" class="btn-press px-3 py-1 rounded-full bg-mint/15 border border-mint/50 text-mint text-xs font-semibold">Next →</button>
                <button id="conv-pda-reset" class="btn-press px-2.5 py-1 rounded-full bg-surface2 border border-border text-xs text-ink">Reset</button>
              </div>
            </div>
            <table class="w-full text-left mono text-xs">
              <thead>
                <tr class="text-muted border-b border-border">
                  <th class="py-1.5 px-2">State</th><th class="py-1.5 px-2">Input</th><th class="py-1.5 px-2">Stack</th><th class="py-1.5 px-2">Trans.</th><th class="py-1.5 px-2">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border/40">
                ${CONV_PDA_TRACE.map(
                  (r, i) => `
                  <tr class="${i === convPdaStep ? 'bg-mint/15 text-mint font-bold' : i < convPdaStep ? 'text-ink' : 'text-subtle'}">
                    <td class="py-1.5 px-2">${escapeHtml(r.s)}</td>
                    <td class="py-1.5 px-2">${escapeHtml(r.i)}</td>
                    <td class="py-1.5 px-2">${escapeHtml(r.st)}</td>
                    <td class="py-1.5 px-2">${escapeHtml(r.t)}</td>
                    <td class="py-1.5 px-2">${escapeHtml(r.a)}</td>
                  </tr>`
                ).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div class="bg-surface border border-border rounded-2xl p-5 space-y-4">
          <h2 class="text-lg font-bold text-mint">✓ CFLs ARE Closed Under</h2>
          <div class="space-y-2.5 mono text-xs">
            <div class="p-3.5 rounded-xl bg-bg border border-border">
              <div class="text-ink font-bold">1. Union: L(G1) ∪ L(G2)</div>
              <div class="text-muted mt-1">New start S; V = V1 ∪ V2 ∪ {S}; Σ = Σ1 ∪ Σ2</div>
              <div class="text-mint font-semibold mt-0.5">R = R1 ∪ R2 ∪ { S -&gt; S1, S -&gt; S2 }</div>
            </div>
            <div class="p-3.5 rounded-xl bg-bg border border-border">
              <div class="text-ink font-bold">2. Concatenation: L(G1)L(G2)</div>
              <div class="text-muted mt-1">New start S; V = V1 ∪ V2 ∪ {S}; Σ = Σ1 ∪ Σ2</div>
              <div class="text-mint font-semibold mt-0.5">R = R1 ∪ R2 ∪ { S -&gt; S1S2 }</div>
            </div>
            <div class="p-3.5 rounded-xl bg-bg border border-border">
              <div class="text-ink font-bold">3. Kleene Star: L(G1)*</div>
              <div class="text-muted mt-1">New start S; V = V1 ∪ {S}; Σ = Σ1</div>
              <div class="text-mint font-semibold mt-0.5">R = R1 ∪ { S -&gt; SS1, S -&gt; e }</div>
            </div>
            <div class="p-3.5 rounded-xl bg-cyanx/10 border border-cyanx/40">
              <div class="text-cyanx font-bold">Special Theorem: CFL ∩ Regular = CFL</div>
              <div class="text-ink mt-0.5">Regular languages are closed under Union, Concatenation, Kleene Star, Intersection, AND Complementation.</div>
            </div>
          </div>
        </div>

        <div class="bg-surface border border-border rounded-2xl p-5 space-y-4">
          <h2 class="text-lg font-bold text-rosex">✗ CFLs are NOT Closed Under</h2>
          <div class="space-y-2.5 text-xs">
            <div class="p-3.5 rounded-xl bg-bg border border-rosex/30 space-y-1.5 mono">
              <div class="text-rosex font-bold">1. Intersection (Classic Proof)</div>
              <div class="text-ink">L1 = { a^n b^n c^m | n, m ≥ 0 } is a CFL.</div>
              <div class="text-ink">L2 = { a^m b^n c^n | n, m ≥ 0 } is a CFL.</div>
              <div class="text-amberx font-semibold">But L1 ∩ L2 = { a^n b^n c^n | n ≥ 0 } is NOT a CFL!</div>
            </div>
            <div class="p-3.5 rounded-xl bg-bg border border-rosex/30 space-y-1">
              <div class="text-rosex font-bold mono">2. Complementation</div>
              <div class="text-muted leading-relaxed">If CFLs were closed under complementation, then (since they are closed under union) by De Morgan's Law they would also be closed under intersection — contradiction!</div>
            </div>
            <div class="p-4 rounded-xl bg-amberx/10 border border-amberx/40 space-y-1.5">
              <div class="text-amberx font-bold uppercase tracking-wider">Exam Mistake Checklist</div>
              <ul class="list-disc pl-4 space-y-1 text-ink">
                <li>Always include terminals inside <span class="mono text-mint font-semibold">V</span> (<span class="mono">V = Σ ∪ non-terminals</span>).</li>
                <li>Use <span class="mono text-mint font-semibold">e</span> (not ε or λ) for the empty string to match CIT-U slides.</li>
                <li>In a Regular Grammar, never put a non-terminal before a terminal or two non-terminals on the RHS.</li>
                <li>In a PDA, verify all 3 acceptance conditions: <span class="mono">Input = e</span>, <span class="mono">Stack = e</span>, <span class="mono">State ∈ F</span>.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('conv-pda-next')?.addEventListener('click', () => {
    if (convPdaStep < CONV_PDA_TRACE.length - 1) convPdaStep++;
    render(container);
  });
  document.getElementById('conv-pda-prev')?.addEventListener('click', () => {
    if (convPdaStep > 0) convPdaStep--;
    render(container);
  });
  document.getElementById('conv-pda-reset')?.addEventListener('click', () => {
    convPdaStep = 0;
    render(container);
  });
}
