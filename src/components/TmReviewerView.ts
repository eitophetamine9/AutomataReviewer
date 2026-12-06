import { TM_MACHINES } from '../data/tmMachines';
import { TM_CATEGORIES, TM_MACHINE_GROUPS, TM_PATTERNS } from '../data/tmPatterns';
import { simulateMachine } from '../engines/tmEngine';
import { renderMachineSVG } from '../renderers/svgTuringMachine';
import { renderTapeHTML } from '../renderers/tapeRenderer';
import type { TMCategoryId, TMMachine, TMSimResult } from '../types/turing';
import { escapeHtml, showToast } from '../utils/dom';

let activeCat: TMCategoryId = 'nonregular';
let activeMachineId = 'nr_1';
let simInput = 'abc';
let simResult: TMSimResult | null = null;
let stepIdx = 0;
let playTimer: number | undefined;
const openGroups = new Set<string>(['nr_anbncn']);

function getCategoryGroups(
  cat: Exclude<TMCategoryId, 'patterns'>,
  list: TMMachine[]
): { id: string; label: string; items: TMMachine[] }[] {
  const byId = new Map(list.map(item => [item.id || '', item]));
  const used = new Set<string>();
  const groups: { id: string; label: string; items: TMMachine[] }[] = [];

  for (const g of TM_MACHINE_GROUPS[cat] || []) {
    const items: TMMachine[] = [];
    for (const id of g.machineIds) {
      const m = byId.get(id);
      if (m) {
        items.push(m);
        used.add(id);
      }
    }
    if (items.length > 0) groups.push({ id: g.id, label: g.label, items });
  }

  const remaining = list.filter(m => !used.has(m.id || ''));
  if (remaining.length > 0) {
    groups.push({ id: `${cat}_other`, label: 'Other', items: remaining });
  }
  return groups;
}

function stopTimer(): void {
  if (playTimer !== undefined) {
    window.clearInterval(playTimer);
    playTimer = undefined;
  }
}

export function mountTmReviewerView(container: HTMLElement): void {
  render(container);
}

function render(container: HTMLElement): void {
  const catBar = `
    <div class="bg-surface border border-border rounded-2xl p-3 flex items-center gap-1.5 overflow-x-auto">
      ${TM_CATEGORIES.map(c => {
        const active = c.id === activeCat;
        return `<button data-tm-cat="${c.id}" class="btn-press px-3.5 py-1.5 rounded-full font-mono text-xs whitespace-nowrap border transition ${
          active
            ? 'bg-invertbg border-invertbg text-invertink font-semibold'
            : 'bg-bg border-border text-muted hover:text-ink hover:border-ink/30'
        }">${escapeHtml(c.label)}</button>`;
      }).join('')}
    </div>
  `;

  if (activeCat === 'patterns') {
    container.innerHTML = `
      <div class="space-y-5">
        ${catBar}
        <div class="p-4 sm:p-5 rounded-2xl bg-cyanx/10 border border-cyanx/35 text-xs space-y-1.5">
          <div class="font-mono font-bold text-cyanx text-sm">CS313 Golden Exam Rules (Lewis &amp; Papadimitriou)</div>
          <p class="text-ink leading-relaxed">
            &bull; <strong>Start Position:</strong> Input <code class="text-cyanx font-semibold">#w#</code> starts with the head on the <strong>rightmost #</strong>.<br/>
            &bull; <strong>Leftmost Output Rule:</strong> Final output <code class="text-mint font-semibold">#u#</code> must begin at <strong>Index 1</strong> with the head resting on the trailing <code class="text-mint font-semibold">#</code>.<br/>
            &bull; <strong>Direct Rightmost # vs. Leftmost #:</strong> From <code class="text-cyanx font-semibold">R</code> reading rightmost <code class="text-rosex font-semibold">#</code>, go directly to <code class="text-rosex font-semibold">E (N) R</code>. From <code class="text-cyanx font-semibold">L</code> reading leftmost <code class="text-mint font-semibold">#</code> (Index 0), use <code class="text-mint font-semibold">R_# E (Y) R</code>.
          </p>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${TM_PATTERNS.map(
            (p, idx) => `
            <div class="card-hover p-4 rounded-2xl bg-surface border border-border space-y-2.5">
              <h3 class="font-mono font-bold text-sm text-ink">${escapeHtml(p.name)}</h3>
              <p class="text-xs text-muted">${escapeHtml(p.desc)}</p>
              <div class="rounded-xl bg-bg border border-border p-2 overflow-hidden">
                ${renderMachineSVG(p.machine, null, `pat${idx}`)}
              </div>
            </div>`
          ).join('')}
        </div>
      </div>
    `;
    bindCatEvents(container);
    return;
  }

  const list = TM_MACHINES.filter(m => m.category === activeCat);
  const m = list.find(x => x.id === activeMachineId) || list[0];
  if (!m) return;
  if (activeMachineId !== m.id || !simResult) {
    activeMachineId = m.id!;
    simInput = m.presets && m.presets[0] ? m.presets[0].value : '';
    simResult = simulateMachine(m, simInput);
    stepIdx = 0;
  }

  const groups = getCategoryGroups(activeCat, list);
  const activeGroup = groups.find(g => g.items.some(item => item.id === m.id)) || groups[0];
  if (activeGroup) openGroups.add(activeGroup.id);

  const step = simResult.steps[stepIdx];
  const fs = simResult.finalSummary;
  const isAtEnd = stepIdx >= simResult.steps.length - 1;

  const nonRegCheatSheet =
    activeCat === 'nonregular'
      ? `
    <div class="p-4 sm:p-5 rounded-2xl bg-surface border border-border grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
      <div>
        <div class="font-mono font-bold text-cyanx mb-1">Compact Outside-In Template (All 12 Machines)</div>
        <p class="text-muted leading-relaxed">
          &bull; <strong class="text-amberx">All 3 matched</strong> (<code class="text-cyanx">a^n b^n c^n</code>): <code class="text-cyanx">&gt; L_# -> R</code> marks <code class="text-cyanx">a→X</code>, <code class="text-cyanx">b→Y</code>, <code class="text-cyanx">c→Z</code>.<br/>
          &bull; <strong class="text-amberx">m on c</strong>: outside-in <code class="text-cyanx">a↔b</code>, verify <code class="text-cyanx">(Y,c)*</code>.<br/>
          &bull; <strong class="text-amberx">m on b</strong>: outside-in <code class="text-cyanx">a↔c</code>, verify <code class="text-cyanx">(b,X)*</code> left to <code class="text-mint">#</code>.<br/>
          &bull; <strong class="text-amberx">m on a</strong>: skip <code class="text-cyanx">a</code>, match <code class="text-cyanx">b↔c</code>, verify <code class="text-cyanx">Y*</code>.
        </p>
      </div>
      <div>
        <div class="font-mono font-bold text-mint mb-1">Double-Tap (^2n) &amp; Direct Rightmost # Rule</div>
        <p class="text-muted leading-relaxed">
          &bull; <strong class="text-mint">Double-Tap (^2n):</strong> split 1 marker node: <code class="text-amberx">[X L_#]</code> &rarr; <code class="text-mint">[X L] --(c)--> [X L_#]</code> or <code class="text-amberx">[X R]</code> &rarr; <code class="text-mint">[X R] --(a/b)--> [X R]</code>.<br/>
          &bull; <strong class="text-rosex">Rightmost # (from R):</strong> ALWAYS go directly to <code class="text-rosex">E (N) R</code>.<br/>
          &bull; <strong class="text-mint">Leftmost # (from L, idx 0):</strong> ALWAYS use <code class="text-mint">R_# E (Y) R</code>!
        </p>
      </div>
    </div>`
      : '';

  container.innerHTML = `
    <div class="space-y-4">
      ${catBar}
      ${nonRegCheatSheet}

      <!-- Mobile-friendly Grouped Dropdowns -->
      <div class="lg:hidden bg-surface border border-border rounded-2xl p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label class="block text-[11px] mono text-muted mb-1">Group</label>
          <select id="tm-mobile-group" class="w-full bg-bg border border-border rounded-xl px-3 py-2.5 text-xs mono text-ink">
            ${groups
              .map(
                g =>
                  `<option value="${g.id}" ${activeGroup && g.id === activeGroup.id ? 'selected' : ''}>${escapeHtml(g.label)} (${g.items.length})</option>`
              )
              .join('')}
          </select>
        </div>
        <div>
          <label class="block text-[11px] mono text-muted mb-1">Turing Machine</label>
          <select id="tm-mobile-sel" class="w-full bg-bg border border-border rounded-xl px-3 py-2.5 text-xs mono text-ink">
            ${(activeGroup ? activeGroup.items : list)
              .map(
                (item, i) =>
                  `<option value="${item.id}" ${item.id === m.id ? 'selected' : ''}>${i + 1}. ${escapeHtml(item.name || '')}</option>`
              )
              .join('')}
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="hidden lg:block lg:col-span-3 space-y-2 max-h-[680px] overflow-y-auto pr-1">
          ${groups
            .map(g => {
              const isOpen = openGroups.has(g.id);
              const hasActive = g.items.some(item => item.id === m.id);
              return `
              <div class="rounded-xl border ${hasActive ? 'border-cyanx/50' : 'border-border'} bg-surface overflow-hidden">
                <button type="button" data-tm-group="${g.id}" aria-expanded="${isOpen}" class="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left transition hover:bg-surface2/60">
                  <span class="font-mono text-xs font-bold ${hasActive ? 'text-cyanx' : 'text-ink'}">${escapeHtml(g.label)}</span>
                  <span class="flex items-center gap-1.5 shrink-0">
                    <span class="px-1.5 py-0.5 rounded-full bg-bg border border-border font-mono text-[10px] text-muted">${g.items.length}</span>
                    <span class="text-xs text-muted">${isOpen ? '&#9662;' : '&#9656;'}</span>
                  </span>
                </button>
                ${
                  isOpen
                    ? `<div class="p-1.5 pt-0 space-y-1 border-t border-border/60 bg-bg/40">
                        ${g.items
                          .map((item, i) => {
                            const active = item.id === m.id;
                            return `
                            <button data-tm-sel="${item.id}" class="btn-press w-full text-left px-3 py-2 rounded-lg border transition ${
                              active
                                ? 'bg-cyanx/15 border-cyanx text-ink'
                                : 'bg-surface border-transparent text-muted hover:text-ink hover:border-border'
                            }">
                              <div class="font-mono text-[11px] font-semibold leading-snug">${i + 1}. ${escapeHtml(item.name || '')}</div>
                            </button>`;
                          })
                          .join('')}
                      </div>`
                    : ''
                }
              </div>`;
            })
            .join('')}
        </div>

        <div class="lg:col-span-9 space-y-4">
          <div class="p-4 sm:p-5 rounded-2xl bg-surface border border-border space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-base font-bold font-mono text-ink">${escapeHtml(m.name || '')}</h2>
              <button id="tm-verify-presets" class="btn-press px-3 py-1.5 rounded-full bg-mint/15 hover:bg-mint/25 border border-mint/40 text-mint font-mono text-xs font-semibold">
                &#10003; Verify Presets
              </button>
            </div>
            <p class="text-xs text-muted">${escapeHtml(m.desc || '')}</p>
            <div class="p-3 rounded-xl bg-bg border border-border text-xs text-ink">
              <strong class="text-cyanx font-mono">Strategy:</strong> ${escapeHtml(m.strategy || '')}
            </div>
          </div>

          <div class="p-3 rounded-2xl bg-surface border border-border">
            <div class="rounded-xl bg-bg border border-border p-2 overflow-x-auto">
              ${renderMachineSVG(m, step ? step.nodeId : null, 'sim', { activeEdgeIdx: step ? step.edgeIdx : -1 })}
            </div>
          </div>

          <div class="p-4 sm:p-5 rounded-2xl bg-surface border border-border space-y-3">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-mono text-xs text-muted">#</span>
              <input id="tm-sim-input" type="text" value="${escapeHtml(simInput)}" class="flex-1 min-w-[140px] px-3 py-2 rounded-xl bg-bg border border-border font-mono text-xs text-ink focus:outline-none focus:border-cyanx" />
              <span class="font-mono text-xs text-muted">#</span>
              <button id="tm-run-btn" class="btn-press px-5 py-2 rounded-full bg-invertbg text-invertink font-mono text-xs font-bold">Run</button>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[11px] font-mono text-muted mr-1">Presets:</span>
              ${(m.presets || [])
                .map(
                  p => `<button data-tm-pre="${escapeHtml(p.value)}" class="btn-press px-2.5 py-1 rounded-full bg-bg hover:bg-surface2 border border-border text-[11px] font-mono text-ink transition">${escapeHtml(p.label)}</button>`
                )
                .join('')}
            </div>

            <div class="rounded-xl bg-bg border border-border p-3">
              <div class="text-[11px] font-mono text-muted mb-1">${escapeHtml(step ? step.action : '')}</div>
              ${renderTapeHTML(step)}
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              <button id="tm-reset" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border font-mono text-xs text-ink">Reset</button>
              <button id="tm-prev" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border font-mono text-xs text-ink">&larr; Prev</button>
              <button id="tm-play" class="btn-press px-4 py-1.5 rounded-full bg-cyanx/15 border border-cyanx/50 text-cyanx font-mono text-xs font-bold">${playTimer !== undefined ? 'Pause' : 'Play'}</button>
              <button id="tm-next" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border font-mono text-xs text-ink">Next &rarr;</button>
              <button id="tm-end" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border font-mono text-xs text-ink">End</button>
              <span class="ml-auto text-xs font-mono text-muted">Step ${stepIdx} / ${simResult.steps.length - 1}</span>
            </div>

            ${
              isAtEnd && fs
                ? `<div class="p-3 rounded-xl border font-mono text-xs flex flex-wrap items-center justify-between gap-2 ${
                    !simResult.error && fs.leftmostOk
                      ? 'bg-mint/10 border-mint/40 text-mint'
                      : 'bg-rosex/10 border-rosex/40 text-rosex'
                  }">
                    <span><strong>Final Tape:</strong> ${escapeHtml(fs.formatted)} ${simResult.error ? '&bull; ' + escapeHtml(simResult.error) : ''}</span>
                    <span>${fs.leftmostOk ? '&#10003; CS313 Leftmost Output Rule OK' : '&#10007; Leftmost Output Rule Failed'}</span>
                  </div>`
                : ''
            }
          </div>
        </div>
      </div>
    </div>
  `;

  bindCatEvents(container);

  const selectMachine = (id: string) => {
    stopTimer();
    activeMachineId = id;
    const target = TM_MACHINES.find(x => x.id === activeMachineId)!;
    simInput = target.presets && target.presets[0] ? target.presets[0].value : '';
    simResult = simulateMachine(target, simInput);
    stepIdx = 0;
    render(container);
  };

  container.querySelectorAll<HTMLButtonElement>('[data-tm-group]').forEach(b =>
    b.addEventListener('click', () => {
      const gid = b.dataset.tmGroup!;
      if (openGroups.has(gid)) openGroups.delete(gid);
      else openGroups.add(gid);
      render(container);
    })
  );
  document.getElementById('tm-mobile-group')?.addEventListener('change', e => {
    const gid = (e.target as HTMLSelectElement).value;
    const grp = groups.find(g => g.id === gid);
    if (grp && grp.items[0]?.id) {
      openGroups.add(gid);
      selectMachine(grp.items[0].id);
    }
  });
  container.querySelectorAll<HTMLButtonElement>('[data-tm-sel]').forEach(b =>
    b.addEventListener('click', () => selectMachine(b.dataset.tmSel!))
  );
  document.getElementById('tm-mobile-sel')?.addEventListener('change', e =>
    selectMachine((e.target as HTMLSelectElement).value)
  );

  container.querySelectorAll<HTMLButtonElement>('[data-tm-pre]').forEach(b =>
    b.addEventListener('click', () => {
      stopTimer();
      simInput = b.dataset.tmPre!;
      simResult = simulateMachine(m, simInput);
      stepIdx = 0;
      render(container);
    })
  );

  const run = () => {
    stopTimer();
    const el = document.getElementById('tm-sim-input') as HTMLInputElement | null;
    if (el) simInput = el.value;
    simResult = simulateMachine(m, simInput);
    stepIdx = 0;
    render(container);
  };
  document.getElementById('tm-run-btn')?.addEventListener('click', run);
  document.getElementById('tm-sim-input')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') run();
  });

  document.getElementById('tm-verify-presets')?.addEventListener('click', () => {
    const presets = m.presets || [];
    let pass = 0;
    presets.forEach(p => {
      const r = simulateMachine(m, p.value);
      if (!r.error && r.finalSummary?.output === p.expected && r.finalSummary?.leftmostOk) pass++;
    });
    showToast(`${m.name}: ${pass}/${presets.length} presets passed (+ Leftmost Rule)!`);
  });

  document.getElementById('tm-reset')?.addEventListener('click', () => {
    stopTimer();
    stepIdx = 0;
    render(container);
  });
  document.getElementById('tm-prev')?.addEventListener('click', () => {
    stopTimer();
    if (stepIdx > 0) stepIdx--;
    render(container);
  });
  document.getElementById('tm-next')?.addEventListener('click', () => {
    stopTimer();
    if (simResult && stepIdx < simResult.steps.length - 1) stepIdx++;
    render(container);
  });
  document.getElementById('tm-end')?.addEventListener('click', () => {
    stopTimer();
    if (simResult) stepIdx = simResult.steps.length - 1;
    render(container);
  });
  document.getElementById('tm-play')?.addEventListener('click', () => {
    if (playTimer !== undefined) {
      stopTimer();
      render(container);
      return;
    }
    if (!simResult) return;
    if (stepIdx >= simResult.steps.length - 1) stepIdx = 0;
    playTimer = window.setInterval(() => {
      if (simResult && stepIdx < simResult.steps.length - 1) stepIdx++;
      else stopTimer();
      render(container);
    }, 320);
    render(container);
  });
}

function bindCatEvents(container: HTMLElement): void {
  container.querySelectorAll<HTMLButtonElement>('[data-tm-cat]').forEach(b =>
    b.addEventListener('click', () => {
      stopTimer();
      activeCat = b.dataset.tmCat as TMCategoryId;
      if (activeCat !== 'patterns') {
        const list = TM_MACHINES.filter(m => m.category === activeCat);
        if (list.length) {
          activeMachineId = list[0].id!;
          simInput = list[0].presets?.[0]?.value ?? '';
          simResult = simulateMachine(list[0], simInput);
          stepIdx = 0;
        }
      }
      render(container);
    })
  );
}
