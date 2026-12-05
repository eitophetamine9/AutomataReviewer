import { CFG_EXAMPLES, CFG_PATTERNS } from '../data/cfgData';
import type { DifficultyFilter } from '../types/common';
import { escapeHtml } from '../utils/dom';
import { diffBadgeClass, diffTextClass } from '../utils/notation';

let pbIdx = 0;
let diffFilter: DifficultyFilter = 'all';
let exIdx = 0;
let strKey = Object.keys(CFG_EXAMPLES[0].derivs)[0];
let stepIdx = 0;
let timer: number | undefined;

function stopTimer(): void {
  if (timer !== undefined) {
    window.clearInterval(timer);
    timer = undefined;
  }
}

export function mountCfgView(container: HTMLElement): void {
  render(container);
}

function render(container: HTMLElement): void {
  const filtered = CFG_EXAMPLES.map((e, i) => ({ ...e, origIdx: i })).filter(
    e => diffFilter === 'all' || e.diff === diffFilter
  );
  if (!filtered.some(e => e.origIdx === exIdx) && filtered.length) {
    exIdx = filtered[0].origIdx;
    strKey = Object.keys(CFG_EXAMPLES[exIdx].derivs)[0];
    stepIdx = 0;
  }

  const pb = CFG_PATTERNS[pbIdx];
  const ex = CFG_EXAMPLES[exIdx];
  const steps = ex.derivs[strKey];
  const cur = steps[stepIdx];

  container.innerHTML = `
    <div class="space-y-6">
      <!-- 5-Pattern Playbook -->
      <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span class="mono text-[11px] font-semibold uppercase tracking-wider text-mint">03 · Context-Free Grammars</span>
            <h2 class="text-xl font-bold text-ink tracking-tight">How to Construct Any CFG: 5-Pattern Playbook</h2>
          </div>
          <span class="mono text-xs text-muted bg-bg px-3 py-1.5 rounded-full border border-border self-start sm:self-auto">G = (V, Σ, R, S) · V = Σ ∪ NT</span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          ${CFG_PATTERNS.map(
            (item, i) => `
            <button data-cfg-pb="${i}" class="card-hover btn-press text-left p-3.5 rounded-xl border ${i === pbIdx ? 'border-mint bg-mint/10' : 'border-border bg-bg hover:border-ink/30'}">
              <div class="text-xs font-bold ${i === pbIdx ? 'text-mint' : 'text-ink'}">${escapeHtml(item.title)}</div>
              <div class="mono text-[10px] text-muted mt-0.5 truncate">${escapeHtml(item.tag)}</div>
            </button>`
          ).join('')}
        </div>

        <div class="p-4 rounded-xl bg-bg border border-border grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="lg:col-span-6 space-y-2">
            <div class="text-xs font-semibold uppercase text-cyanx">Rule Template</div>
            <div class="mono text-sm text-amberx font-bold">${escapeHtml(pb.template)}</div>
            <p class="text-xs text-muted leading-relaxed">${escapeHtml(pb.why)}</p>
          </div>
          <div class="lg:col-span-6 bg-surface border border-border rounded-xl p-3 mono text-xs text-mint whitespace-pre-wrap">${escapeHtml(pb.example)}</div>
        </div>
      </div>

      <!-- Worked CFG Examples Library -->
      <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-5">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <span class="mono text-[11px] font-semibold uppercase tracking-wider text-cyanx">Interactive Library</span>
            <h3 class="text-lg font-bold text-ink">Worked CFG Construction Examples (15 Patterns)</h3>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            ${(['all', 'easy', 'medium', 'hard'] as DifficultyFilter[])
              .map(
                d => `<button data-cfg-diff="${d}" class="btn-press px-3 py-1.5 rounded-full text-xs font-semibold border ${diffFilter === d ? 'border-cyanx bg-cyanx/15 text-cyanx' : 'border-border bg-bg text-muted hover:text-ink'} capitalize">${d}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="lg:hidden">
          <label class="block text-[11px] mono text-muted mb-1">Select Example</label>
          <select id="cfg-mobile-sel" class="w-full bg-bg border border-border rounded-xl px-3 py-2.5 text-xs mono text-ink">
            ${filtered.map(e => `<option value="${e.origIdx}" ${e.origIdx === exIdx ? 'selected' : ''}>${escapeHtml(e.title)} (${e.diff})</option>`).join('')}
          </select>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="hidden lg:block lg:col-span-4 space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
            ${filtered
              .map(e => {
                const active = e.origIdx === exIdx;
                return `
                <button data-cfg-ex="${e.origIdx}" class="btn-press w-full text-left p-3 rounded-xl border transition-all ${active ? 'border-mint bg-mint/10' : 'border-border bg-bg hover:border-ink/30'}">
                  <div class="flex items-center justify-between gap-2">
                    <span class="mono text-xs font-semibold ${active ? 'text-mint' : 'text-ink'} truncate">${escapeHtml(e.title)}</span>
                    <span class="text-[9px] font-mono uppercase font-bold ${diffTextClass(e.diff)} shrink-0">${e.diff}</span>
                  </div>
                  <div class="text-[10px] text-muted mt-0.5">${escapeHtml(e.pattern)}</div>
                </button>`;
              })
              .join('')}
          </div>

          <div class="lg:col-span-8 space-y-4">
            <div class="bg-bg border border-border rounded-xl p-4 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h4 class="text-base font-bold text-ink mono">${escapeHtml(ex.title)}</h4>
                <div class="flex items-center gap-2">
                  <span class="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-cyanx/10 text-cyanx border border-cyanx/40">${escapeHtml(ex.pattern)}</span>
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
                      (r, i) => `<div class="px-2 py-0.5 rounded ${i === cur.r ? 'bg-amberx/15 text-amberx font-bold border-l-2 border-amberx' : 'text-ink'}">${escapeHtml(r)}</div>`
                    )
                    .join('')}
                </div>
                <div class="text-amberx font-semibold">}</div>
              </div>
            </div>

            <div class="bg-bg border border-border rounded-xl p-4 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-semibold uppercase tracking-wider text-mint">Interactive Derivation Stepper</span>
                <div class="flex flex-wrap gap-1.5">
                  ${Object.keys(ex.derivs)
                    .map(
                      k => `<button data-cfg-pre="${escapeHtml(k)}" class="btn-press px-2.5 py-1 rounded-full text-xs mono border ${k === strKey ? 'border-mint bg-mint/15 text-mint font-semibold' : 'border-border bg-surface text-muted hover:text-ink'}">${escapeHtml(k)}</button>`
                    )
                    .join('')}
                </div>
              </div>
              <div class="p-3.5 rounded-xl bg-surface border border-border min-h-[120px] flex flex-col justify-center">
                <div class="text-xs text-muted mb-2 flex justify-between">
                  <span>Step ${stepIdx} of ${steps.length - 1}</span>
                  <span class="mono text-amberx font-semibold">${cur.r >= 0 ? `Rule: ${escapeHtml(ex.rules[cur.r])}` : 'Initial'}</span>
                </div>
                <div class="mono text-sm flex flex-wrap items-center gap-1.5 leading-relaxed">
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
                <p class="text-xs text-muted mt-3 border-t border-border pt-2">${escapeHtml(cur.d)}</p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <button id="cfg-ex-reset" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs font-medium text-ink">Reset</button>
                <button id="cfg-ex-prev" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs font-medium text-ink">← Prev</button>
                <button id="cfg-ex-next" class="btn-press px-4 py-2 rounded-full bg-mint/15 border border-mint/50 text-mint text-xs font-semibold">Next Step →</button>
                <button id="cfg-ex-play" class="btn-press px-4 py-2 rounded-full bg-cyanx/15 border border-cyanx/40 text-cyanx text-xs font-semibold ml-auto">${timer !== undefined ? 'Pause' : '▶ Auto Play'}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>('[data-cfg-pb]').forEach(b =>
    b.addEventListener('click', () => {
      pbIdx = parseInt(b.dataset.cfgPb!, 10);
      render(container);
    })
  );
  container.querySelectorAll<HTMLButtonElement>('[data-cfg-diff]').forEach(b =>
    b.addEventListener('click', () => {
      stopTimer();
      diffFilter = b.dataset.cfgDiff as DifficultyFilter;
      render(container);
    })
  );
  const selectIdx = (idx: number) => {
    stopTimer();
    exIdx = idx;
    strKey = Object.keys(CFG_EXAMPLES[exIdx].derivs)[0];
    stepIdx = 0;
    render(container);
  };
  container.querySelectorAll<HTMLButtonElement>('[data-cfg-ex]').forEach(b =>
    b.addEventListener('click', () => selectIdx(parseInt(b.dataset.cfgEx!, 10)))
  );
  document.getElementById('cfg-mobile-sel')?.addEventListener('change', e =>
    selectIdx(parseInt((e.target as HTMLSelectElement).value, 10))
  );
  container.querySelectorAll<HTMLButtonElement>('[data-cfg-pre]').forEach(b =>
    b.addEventListener('click', () => {
      stopTimer();
      strKey = b.dataset.cfgPre!;
      stepIdx = 0;
      render(container);
    })
  );

  document.getElementById('cfg-ex-reset')?.addEventListener('click', () => {
    stopTimer();
    stepIdx = 0;
    render(container);
  });
  document.getElementById('cfg-ex-prev')?.addEventListener('click', () => {
    stopTimer();
    if (stepIdx > 0) stepIdx--;
    render(container);
  });
  document.getElementById('cfg-ex-next')?.addEventListener('click', () => {
    stopTimer();
    if (stepIdx < steps.length - 1) stepIdx++;
    render(container);
  });
  document.getElementById('cfg-ex-play')?.addEventListener('click', () => {
    if (timer !== undefined) {
      stopTimer();
      render(container);
      return;
    }
    if (stepIdx >= steps.length - 1) stepIdx = 0;
    timer = window.setInterval(() => {
      if (stepIdx < steps.length - 1) stepIdx++;
      else stopTimer();
      render(container);
    }, 850);
    render(container);
  });
}
