import { RG_EXAMPLES } from '../data/rgData';
import type { DifficultyFilter } from '../types/common';
import { escapeHtml } from '../utils/dom';
import { diffBadgeClass, diffTextClass } from '../utils/notation';

let diffFilter: DifficultyFilter = 'all';
let exIdx = 0;
let strKey = Object.keys(RG_EXAMPLES[0].derivs)[0];
let stepIdx = 0;

export function mountRgView(container: HTMLElement): void {
  render(container);
}

function render(container: HTMLElement): void {
  const filtered = RG_EXAMPLES.map((e, i) => ({ ...e, origIdx: i })).filter(
    e => diffFilter === 'all' || e.diff === diffFilter
  );
  if (!filtered.some(e => e.origIdx === exIdx) && filtered.length) {
    exIdx = filtered[0].origIdx;
    strKey = Object.keys(RG_EXAMPLES[exIdx].derivs)[0];
    stepIdx = 0;
  }

  const ex = RG_EXAMPLES[exIdx];
  const steps = ex.derivs[strKey];
  const cur = steps[stepIdx];

  container.innerHTML = `
    <div class="space-y-6">
      <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span class="mono text-[11px] font-semibold uppercase tracking-wider text-mint">02 · Right-Linear Grammar</span>
            <h2 class="text-xl font-bold text-ink tracking-tight">How to Construct a Regular Grammar Directly</h2>
          </div>
          <span class="mono text-xs text-cyanx bg-bg px-3 py-1.5 rounded-full border border-border self-start sm:self-auto">Rule: <span class="text-ink font-semibold">A -&gt; wB</span> or <span class="text-ink font-semibold">A -&gt; w</span></span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div class="p-3.5 rounded-xl bg-bg border border-border space-y-1">
            <div class="text-mint font-bold mono">1. Fixed Prefix</div>
            <div class="text-muted">Emit the prefix terminals and hand off to the next state-variable.</div>
            <div class="mono text-amberx font-semibold pt-1">S -&gt; aaaT</div>
          </div>
          <div class="p-3.5 rounded-xl bg-bg border border-border space-y-1">
            <div class="text-mint font-bold mono">2. Union / Branching</div>
            <div class="text-muted">Split into two non-terminals using separate rules (with or without <span class="mono">e</span>).</div>
            <div class="mono text-amberx font-semibold pt-1">T -&gt; eA, &nbsp; T -&gt; B</div>
          </div>
          <div class="p-3.5 rounded-xl bg-bg border border-border space-y-1">
            <div class="text-mint font-bold mono">3. Kleene Star Loop</div>
            <div class="text-muted">Self-recurse on the RIGHT to repeat a block 0 or more times.</div>
            <div class="mono text-amberx font-semibold pt-1">A -&gt; aaA, &nbsp; A -&gt; bbA</div>
          </div>
          <div class="p-3.5 rounded-xl bg-bg border border-border space-y-1">
            <div class="text-mint font-bold mono">4. Termination</div>
            <div class="text-muted">End with pure terminals or <span class="mono">e</span> (no non-terminal left).</div>
            <div class="mono text-amberx font-semibold pt-1">A -&gt; abaf, f -&gt; e</div>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs mono">
          <div class="p-3.5 rounded-xl bg-mint/5 border border-mint/30 space-y-1">
            <div class="text-mint font-bold">✓ VALID Right-Linear Regular Grammar Rules</div>
            <div class="text-ink">S -&gt; aaaT &nbsp;&nbsp;(1 non-terminal, at the very end)</div>
            <div class="text-ink">A -&gt; abaf &nbsp;&nbsp;(1 non-terminal, at the very end)</div>
            <div class="text-ink">C -&gt; e &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;(0 non-terminals, empty string)</div>
          </div>
          <div class="p-3.5 rounded-xl bg-rosex/5 border border-rosex/30 space-y-1">
            <div class="text-rosex font-bold">✗ INVALID (Non-Regular CFG) Rules</div>
            <div class="text-ink">S -&gt; Taaa &nbsp;&nbsp;(Non-terminal T is NOT at the end!)</div>
            <div class="text-ink">S -&gt; aSb &nbsp;&nbsp;&nbsp;(Non-terminal S is in the middle!)</div>
            <div class="text-ink">S -&gt; AB &nbsp;&nbsp;&nbsp;&nbsp;(Two non-terminals on the RHS!)</div>
          </div>
        </div>
      </div>

      <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-5">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <span class="mono text-[11px] font-semibold uppercase tracking-wider text-cyanx">Interactive Library</span>
            <h3 class="text-lg font-bold text-ink">Worked Regular Grammar Examples (12 Patterns)</h3>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            ${(['all', 'easy', 'medium', 'hard'] as DifficultyFilter[])
              .map(
                d => `<button data-rg-diff="${d}" class="btn-press px-3 py-1.5 rounded-full text-xs font-semibold border ${diffFilter === d ? 'border-cyanx bg-cyanx/15 text-cyanx' : 'border-border bg-bg text-muted hover:text-ink'} capitalize">${d}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="lg:hidden">
          <label class="block text-[11px] mono text-muted mb-1">Select Example</label>
          <select id="rg-mobile-sel" class="w-full bg-bg border border-border rounded-xl px-3 py-2.5 text-xs mono text-ink">
            ${filtered.map(e => `<option value="${e.origIdx}" ${e.origIdx === exIdx ? 'selected' : ''}>${escapeHtml(e.title)} (${e.diff})</option>`).join('')}
          </select>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="hidden lg:block lg:col-span-4 space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
            ${filtered
              .map(e => {
                const active = e.origIdx === exIdx;
                return `
                <button data-rg-ex="${e.origIdx}" class="btn-press w-full text-left p-3 rounded-xl border transition-all ${active ? 'border-mint bg-mint/10' : 'border-border bg-bg hover:border-ink/30'}">
                  <div class="flex items-center justify-between gap-2">
                    <span class="mono text-xs font-semibold ${active ? 'text-mint' : 'text-ink'} truncate">${escapeHtml(e.title)}</span>
                    <span class="text-[9px] font-mono uppercase font-bold ${diffTextClass(e.diff)} shrink-0">${e.diff}</span>
                  </div>
                </button>`;
              })
              .join('')}
          </div>

          <div class="lg:col-span-8 space-y-4">
            <div class="bg-bg border border-border rounded-xl p-4 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h4 class="text-base font-bold text-ink mono">${escapeHtml(ex.title)}</h4>
                <div class="flex items-center gap-2">
                  <span class="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-mint/10 text-mint border border-mint/40">✓ Right-Linear</span>
                  <span class="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${diffBadgeClass(ex.diff)}">${ex.diff}</span>
                </div>
              </div>
              <div class="text-xs text-muted bg-surface border border-border rounded-xl p-3 leading-relaxed">${ex.walkthrough}</div>
              <div class="p-3.5 rounded-xl bg-surface border border-border mono text-xs space-y-1">
                <div class="text-muted">G = (V, Σ, R, S)</div>
                <div class="text-ink"><span class="text-cyanx">Σ</span> = ${escapeHtml(ex.sigma)}</div>
                <div class="text-ink"><span class="text-mint">V</span> = ${escapeHtml(ex.v)}</div>
                <div class="pt-1 text-amberx font-semibold">R = {</div>
                <div class="pl-4 space-y-1">
                  ${ex.rules
                    .map(
                      (r, i) => `<div class="px-2 py-0.5 rounded ${i === cur.r ? 'bg-mint/15 text-mint font-bold border-l-2 border-mint' : 'text-ink'}">${escapeHtml(r)}</div>`
                    )
                    .join('')}
                </div>
                <div class="text-amberx font-semibold">}</div>
              </div>
            </div>

            <div class="bg-bg border border-border rounded-xl p-4 space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-semibold text-ink">Visual State Diagram (Empty = <span class="mono text-mint">e</span>)</span>
                <div class="flex flex-wrap gap-1.5">
                  ${Object.keys(ex.derivs)
                    .map(
                      k => `<button data-rg-pre="${escapeHtml(k)}" class="btn-press px-2.5 py-1 rounded-full text-xs mono border ${k === strKey ? 'border-mint bg-mint/15 text-mint font-semibold' : 'border-border bg-surface text-muted hover:text-ink'}">${escapeHtml(k)}</button>`
                    )
                    .join('')}
                </div>
              </div>

              <div class="w-full overflow-x-auto bg-surface rounded-xl border border-border p-2">
                <svg viewBox="0 0 660 220" class="w-full h-auto min-w-[440px]">
                  <defs>
                    <marker id="arr-def" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--svg-edge-def)" />
                    </marker>
                  </defs>
                  <g id="svg-rg-ex-body">${ex.svg}</g>
                </svg>
              </div>

              <div class="p-3 rounded-xl bg-surface border border-border space-y-2">
                <div class="mono text-xs sm:text-sm flex flex-wrap items-center gap-1.5">
                  ${steps
                    .slice(0, stepIdx + 1)
                    .map(
                      (s, i) =>
                        (i === 0 ? '' : '<span class="text-subtle">=&gt;</span>') +
                        (i === stepIdx
                          ? `<span class="px-2 py-0.5 rounded bg-mint/15 border border-mint/40 text-mint font-bold">${escapeHtml(s.s)}</span>`
                          : `<span class="text-muted">${escapeHtml(s.s)}</span>`)
                    )
                    .join('')}
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
                  <span class="text-xs text-muted">${escapeHtml(cur.d)}</span>
                  <div class="flex gap-1.5">
                    <button id="rg-ex-prev" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border text-xs text-ink">← Prev</button>
                    <button id="rg-ex-next" class="btn-press px-3.5 py-1.5 rounded-full bg-mint/15 border border-mint/50 text-mint text-xs font-semibold">Next →</button>
                    <button id="rg-ex-reset" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border text-xs text-ink">Reset</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const activeNode = container.querySelector(`#rgx-${cur.n} circle`);
  if (activeNode) {
    activeNode.setAttribute('fill', 'var(--svg-accept-fill)');
    activeNode.setAttribute('stroke', 'var(--svg-accept-stroke)');
    activeNode.setAttribute('stroke-width', '3');
  }

  container.querySelectorAll<HTMLButtonElement>('[data-rg-diff]').forEach(b =>
    b.addEventListener('click', () => {
      diffFilter = b.dataset.rgDiff as DifficultyFilter;
      render(container);
    })
  );
  const selectIdx = (idx: number) => {
    exIdx = idx;
    strKey = Object.keys(RG_EXAMPLES[exIdx].derivs)[0];
    stepIdx = 0;
    render(container);
  };
  container.querySelectorAll<HTMLButtonElement>('[data-rg-ex]').forEach(b =>
    b.addEventListener('click', () => selectIdx(parseInt(b.dataset.rgEx!, 10)))
  );
  document.getElementById('rg-mobile-sel')?.addEventListener('change', e =>
    selectIdx(parseInt((e.target as HTMLSelectElement).value, 10))
  );
  container.querySelectorAll<HTMLButtonElement>('[data-rg-pre]').forEach(b =>
    b.addEventListener('click', () => {
      strKey = b.dataset.rgPre!;
      stepIdx = 0;
      render(container);
    })
  );

  document.getElementById('rg-ex-next')?.addEventListener('click', () => {
    if (stepIdx < steps.length - 1) stepIdx++;
    render(container);
  });
  document.getElementById('rg-ex-prev')?.addEventListener('click', () => {
    if (stepIdx > 0) stepIdx--;
    render(container);
  });
  document.getElementById('rg-ex-reset')?.addEventListener('click', () => {
    stepIdx = 0;
    render(container);
  });
}
