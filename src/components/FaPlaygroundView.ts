import { DFA_EXAMPLES, NFA_EXAMPLES } from '../data/regexDfaNfaData';
import { simulateFA, validateDfaStatesAndCompleteness } from '../engines/faSimulator';
import { CompiledRegex } from '../engines/regexEngine';
import { renderFiniteAutomatonSVG } from '../renderers/svgFiniteAutomata';
import type { FAExample } from '../types/finiteAutomata';
import { escapeHtml, showToast } from '../utils/dom';
import { normEpsilon } from '../utils/notation';

type FaPgSubMode = 'nfa' | 'dfa' | 'regex';

let faSubMode: FaPgSubMode = 'nfa';
let pgFaMode: 'move' | 'connect' = 'move';
let selStateId: string | null = null;
let selEdgeIdx: number | null = null;
let connFromId: string | null = null;
let connSym = 'a';
let simInput = 'aab';
let simStepIdx = 0;

let rxPgExpr = 'aa(a+b)* + (a+b)*bb';
let rxPgTests = 'aa, aab, bb, abb, aabb, aba, e';

function cloneExample(ex: FAExample): FAExample {
  return {
    ...ex,
    states: ex.states.map(s => ({ ...s })),
    transitions: ex.transitions.map(t => ({ ...t, symbols: [...t.symbols] })),
    presets: ex.presets.map(p => ({ ...p }))
  };
}

let nfaMachine: FAExample = cloneExample(NFA_EXAMPLES[2]); // Whiteboard aa(a+b)* + (a+b)*bb
let dfaMachine: FAExample = cloneExample(DFA_EXAMPLES[0]); // Whiteboard Starts with aa (q0-q3)
let customTests: { input: string; expected: boolean }[] = nfaMachine.presets.map(p => ({
  input: p.value,
  expected: p.expected
}));

function getMachine(): FAExample {
  return faSubMode === 'dfa' ? dfaMachine : nfaMachine;
}

function clientToSvgPt(svg: SVGSVGElement, clientX: number, clientY: number): { x: number; y: number } {
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const ctm = svg.getScreenCTM();
  if (!ctm) return { x: 200, y: 110 };
  const res = pt.matrixTransform(ctm.inverse());
  return { x: Math.round(res.x), y: Math.round(res.y) };
}

export function mountFaPlaygroundView(container: HTMLElement): void {
  render(container);
}

function render(container: HTMLElement): void {
  const topBar = `
    <div class="p-4 rounded-2xl bg-surface border border-border flex flex-wrap items-center justify-between gap-3">
      <div>
        <span class="mono text-[11px] font-semibold uppercase tracking-wider text-cyanx">Playground · Regular Languages</span>
        <h2 class="text-lg font-bold text-ink tracking-tight">Regex, DFA (q0–qn) &amp; Whiteboard NFA Builder</h2>
      </div>
      <div class="flex flex-wrap gap-1.5 text-xs font-mono">
        <button data-fapg-tab="nfa" class="btn-press px-3.5 py-1.5 rounded-full border transition ${faSubMode === 'nfa' ? 'bg-invertbg border-invertbg text-invertink font-bold' : 'bg-bg border-border text-muted hover:text-ink'}">NFA Studio</button>
        <button data-fapg-tab="dfa" class="btn-press px-3.5 py-1.5 rounded-full border transition ${faSubMode === 'dfa' ? 'bg-invertbg border-invertbg text-invertink font-bold' : 'bg-bg border-border text-muted hover:text-ink'}">DFA Studio (q0–qn)</button>
        <button data-fapg-tab="regex" class="btn-press px-3.5 py-1.5 rounded-full border transition ${faSubMode === 'regex' ? 'bg-invertbg border-invertbg text-invertink font-bold' : 'bg-bg border-border text-muted hover:text-ink'}">Regex Sandbox</button>
      </div>
    </div>
  `;

  if (faSubMode === 'regex') {
    let compiled: CompiledRegex | null = null;
    let rxErr = '';
    try {
      compiled = new CompiledRegex(rxPgExpr);
    } catch (e) {
      rxErr = e instanceof Error ? e.message : String(e);
    }
    const items = normEpsilon(rxPgTests)
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    container.innerHTML = `
      <div class="space-y-4">
        ${topBar}
        <div class="p-4 sm:p-5 rounded-2xl bg-surface border border-border space-y-4">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div class="lg:col-span-6 space-y-3">
              <div>
                <label class="block text-[11px] mono text-muted mb-1">Regular Expression (+ union, * star, e empty)</label>
                <input id="fapg-rx-in" type="text" value="${escapeHtml(rxPgExpr)}" class="w-full px-3 py-2 rounded-xl bg-bg border border-border focus:border-cyanx focus:outline-none mono text-sm text-cyanx" />
              </div>
              <div class="flex flex-wrap gap-1.5 text-[11px] mono">
                ${['aa(a+b)* + (a+b)*bb', '(a+b)*aa', '(a+b)*aba(a+b)*', 'b*(ab*ab*)*', '(a+ba)*(e+b)']
                  .map(pat => `<button data-fapg-rxtpl="${escapeHtml(pat)}" class="btn-press px-2.5 py-1 rounded-full bg-bg border border-border hover:border-cyanx text-muted hover:text-ink">${escapeHtml(pat)}</button>`)
                  .join('')}
              </div>
              <div>
                <label class="block text-[11px] mono text-muted mb-1">Test Strings (comma-separated, e for empty)</label>
                <input id="fapg-rx-tests" type="text" value="${escapeHtml(rxPgTests)}" class="w-full px-3 py-2 rounded-xl bg-bg border border-border focus:border-cyanx focus:outline-none mono text-xs text-ink" />
              </div>
            </div>
            <div class="lg:col-span-6">
              <div class="h-full p-4 rounded-xl bg-bg border border-border space-y-2 mono text-xs">
                <div class="text-muted font-bold uppercase text-[11px]">Live Thompson-NFA Match Results</div>
                ${
                  rxErr
                    ? `<div class="text-rosex">Regex Syntax Error: ${escapeHtml(rxErr)}</div>`
                    : `<div class="flex flex-wrap gap-1.5 pt-1">${items
                        .map(t => {
                          const ok = compiled!.test(t);
                          return `<span class="px-2.5 py-1 rounded-full border ${ok ? 'bg-mint/15 border-mint/40 text-mint' : 'bg-rosex/10 border-rosex/40 text-rosex'}">${ok ? '✓' : '✗'} ${escapeHtml(t)}</span>`;
                        })
                        .join('')}</div>`
                }
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    bindCommon(container);
    document.getElementById('fapg-rx-in')?.addEventListener('input', e => {
      rxPgExpr = (e.target as HTMLInputElement).value;
      render(container);
    });
    document.getElementById('fapg-rx-tests')?.addEventListener('input', e => {
      rxPgTests = (e.target as HTMLInputElement).value;
      render(container);
    });
    container.querySelectorAll<HTMLButtonElement>('[data-fapg-rxtpl]').forEach(b =>
      b.addEventListener('click', () => {
        rxPgExpr = b.dataset.fapgRxtpl!;
        render(container);
      })
    );
    return;
  }

  const m = getMachine();
  const templates = faSubMode === 'dfa' ? DFA_EXAMPLES : NFA_EXAMPLES;
  const steps = m.states.length ? simulateFA(m, simInput) : [];
  if (simStepIdx >= steps.length) simStepIdx = Math.max(0, steps.length - 1);
  const curStep = steps[simStepIdx] || null;
  const dfaCheck =
    faSubMode === 'dfa' ? validateDfaStatesAndCompleteness(m.states, m.transitions, ['a', 'b']) : null;
  const selState = m.states.find(s => s.id === selStateId) || null;
  const selEdge = selEdgeIdx !== null && m.transitions[selEdgeIdx] ? m.transitions[selEdgeIdx] : null;
  const connPresets = faSubMode === 'dfa' ? ['a', 'b', 'a, b', '0', '1'] : ['e', 'a', 'b', 'a, b', 'aa', 'bb', 'aba'];

  container.innerHTML = `
    <div class="space-y-4">
      ${topBar}

      <!-- Template & State Controls -->
      <div class="p-3 rounded-2xl bg-surface border border-border flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-muted">Preset:</span>
          <select id="fapg-tpl" class="px-2.5 py-1.5 rounded-xl bg-bg border border-border text-ink max-w-xs">
            ${templates.map(t => `<option value="${t.id}" ${t.id === m.id ? 'selected' : ''}>${escapeHtml(t.title)}</option>`).join('')}
          </select>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button id="fapg-add-state" class="btn-press px-3 py-1.5 rounded-full bg-cyanx/15 border border-cyanx/40 text-cyanx font-bold">+ Add State (q<sub>n</sub>)</button>
          <button id="fapg-layout" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border text-ink">Auto-Layout</button>
          <button id="fapg-clear" class="btn-press px-3 py-1.5 rounded-full bg-rosex/15 border border-rosex/40 text-rosex font-semibold">Clear</button>
        </div>
      </div>

      ${
        dfaCheck && dfaCheck.issues.length > 0
          ? `<div class="p-3 rounded-xl bg-amberx/10 border border-amberx/40 text-xs font-mono text-amberx space-y-1">
              <div class="font-bold">DFA Check (Σ = {a, b}, States q0–qn):</div>
              <div class="text-ink">${dfaCheck.issues.slice(0, 4).map(escapeHtml).join(' &bull; ')}${dfaCheck.issues.length > 4 ? ` (+${dfaCheck.issues.length - 4} more)` : ''}</div>
            </div>`
          : dfaCheck
            ? `<div class="p-2.5 rounded-xl bg-mint/10 border border-mint/40 text-xs font-mono text-mint">&#10003; Valid Complete DFA using q0–q${Math.max(0, m.states.length - 1)} over {a, b}</div>`
            : `<div class="p-2.5 rounded-xl bg-purplex/10 border border-purplex/40 text-xs font-mono text-purplex">Whiteboard NFA Mode: supports multi-char edge strings (<span class="text-ink font-bold">aa</span>, <span class="text-ink font-bold">bb</span>) and <span class="text-cyanx font-bold">e</span>-transitions.</div>`
      }

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-8 space-y-4">
          <div class="p-3 rounded-2xl bg-surface border border-border">
            <div class="flex flex-col md:flex-row gap-3 items-stretch">
              <!-- Left Tool Dock -->
              <div class="flex md:flex-col gap-1.5 md:w-32 shrink-0 text-xs font-mono">
                <div class="hidden md:block text-[10px] text-muted uppercase tracking-wider px-1 pb-0.5">Tools</div>
                <button id="fapg-move" class="btn-press flex-1 md:flex-none px-3 py-2 rounded-xl border text-left flex items-center gap-2 transition ${pgFaMode === 'move' ? 'bg-invertbg border-invertbg text-invertink font-bold' : 'bg-bg border-border text-muted hover:text-ink'}">&#9995; Move / Edit</button>
                <button id="fapg-conn" class="btn-press flex-1 md:flex-none px-3 py-2 rounded-xl border text-left flex items-center gap-2 transition ${pgFaMode === 'connect' ? 'bg-purplex/20 border-purplex text-purplex font-bold' : 'bg-bg border-border text-muted hover:text-ink'}">&#8599; Connect</button>
                <div class="hidden md:block mt-auto pt-2 border-t border-border/60 text-[10px] text-subtle px-1">
                  ${pgFaMode === 'move' ? 'Drag q-states or click to edit.' : 'Pick symbol, click source then target.'}
                </div>
              </div>

              <div class="flex-1 min-w-0 space-y-2">
                ${
                  pgFaMode === 'connect'
                    ? `<div class="p-2.5 rounded-xl bg-purplex/10 border border-purplex/40 space-y-2 text-xs font-mono">
                        <div class="flex items-center justify-between">
                          <span class="text-purplex font-semibold">${connFromId ? `From [${escapeHtml(connFromId)}] → Click target state` : 'Click source state, then target state'}</span>
                          ${connFromId ? `<button id="fapg-cancel-conn" class="px-2 py-0.5 rounded-full bg-surface2 text-ink text-[11px]">Cancel</button>` : ''}
                        </div>
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="text-muted text-[11px]">Symbol / String:</span>
                          ${connPresets.map(sym => `<button data-fapg-sym="${escapeHtml(sym)}" class="btn-press px-2 py-0.5 rounded-full border text-[11px] ${connSym === sym ? 'bg-purplex/25 border-purplex text-purplex font-bold' : 'bg-bg border-border text-muted'}">${escapeHtml(sym)}</button>`).join('')}
                          <input id="fapg-conn-in" type="text" value="${escapeHtml(connSym)}" placeholder="custom (e.g. aa)" class="w-28 px-2 py-0.5 rounded-full bg-bg border border-purplex/40 text-[11px] text-ink" />
                        </div>
                      </div>`
                    : ''
                }
                <div id="fapg-canvas" class="rounded-xl bg-bg border-2 border-border overflow-hidden">
                  ${
                    m.states.length === 0
                      ? `<div class="py-14 text-center text-xs font-mono text-muted">Canvas is empty. Click <strong class="text-cyanx">+ Add State (qn)</strong> above.</div>`
                      : renderFiniteAutomatonSVG(m, curStep ? curStep.activeStates : [], 'fapg', {
                          interactive: true,
                          mode: pgFaMode,
                          selectedStateId: selStateId,
                          selectedEdgeIdx: selEdgeIdx,
                          connectFromId: connFromId
                        })
                  }
                </div>
              </div>
            </div>
          </div>

          <!-- Simulator Controls -->
          <div class="p-4 rounded-2xl bg-surface border border-border space-y-3">
            <div class="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span class="text-muted">Test String:</span>
              <input id="fapg-sim-in" type="text" value="${escapeHtml(simInput)}" placeholder="e.g. aab or e" class="flex-1 min-w-[130px] px-3 py-1.5 rounded-xl bg-bg border border-border text-ink focus:border-cyanx focus:outline-none" />
              <button id="fapg-sim-prev" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border text-ink">&larr;</button>
              <button id="fapg-sim-next" class="btn-press px-3 py-1.5 rounded-full bg-cyanx/15 border border-cyanx/40 text-cyanx font-bold">Step &rarr;</button>
              <button id="fapg-sim-end" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border text-ink">End</button>
              <button id="fapg-sim-reset" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border text-muted">Reset</button>
            </div>
            ${
              curStep
                ? `<div class="p-3 rounded-xl bg-bg border border-border flex flex-wrap items-center justify-between gap-2 mono text-xs">
                    <div class="${curStep.accepted ? 'text-mint font-bold' : curStep.rejected ? 'text-rosex font-bold' : 'text-cyanx'}">${escapeHtml(curStep.explanation)}</div>
                    <div class="text-muted">Step ${curStep.stepNum}/${Math.max(0, steps.length - 1)} · Active: {${escapeHtml(curStep.activeStates.join(', ') || '∅')}}</div>
                  </div>`
                : ''
            }
          </div>
        </div>

        <div class="lg:col-span-4 space-y-4">
          <div class="p-4 rounded-2xl bg-surface border border-border space-y-3">
            <div class="text-xs font-mono font-bold text-amberx uppercase">${selState ? `Edit State ${selState.id}` : selEdge ? 'Edit Transition' : 'State / Edge Inspector'}</div>
            ${
              selState
                ? `<div class="space-y-2.5 text-xs font-mono">
                    <div class="flex items-center justify-between">
                      <input id="fapg-st-id" type="text" value="${escapeHtml(selState.id)}" class="w-24 px-2.5 py-1 rounded-lg bg-bg border border-border text-ink" />
                      <button id="fapg-del-st" class="px-2.5 py-1 rounded-full bg-rosex/15 border border-rosex/40 text-rosex">Delete</button>
                    </div>
                    <div class="flex flex-wrap gap-3">
                      <label class="flex items-center gap-1.5 cursor-pointer"><input id="fapg-st-start" type="checkbox" ${selState.start ? 'checked' : ''} class="accent-cyanx" /> Start (&gt;)</label>
                      <label class="flex items-center gap-1.5 cursor-pointer"><input id="fapg-st-acc" type="checkbox" ${selState.accept ? 'checked' : ''} class="accent-mint" /> Accept (())</label>
                      <label class="flex items-center gap-1.5 cursor-pointer"><input id="fapg-st-trap" type="checkbox" ${selState.trap ? 'checked' : ''} class="accent-rosex" /> Trap</label>
                    </div>
                    <button id="fapg-save-st" class="btn-press w-full py-1.5 rounded-full bg-invertbg text-invertink font-bold">Update State</button>
                  </div>`
                : selEdge
                  ? `<div class="space-y-2.5 text-xs font-mono">
                      <div class="flex items-center justify-between">
                        <span>${escapeHtml(selEdge.from)} &rarr; ${escapeHtml(selEdge.to)}</span>
                        <button id="fapg-del-edge" class="px-2.5 py-1 rounded-full bg-rosex/15 border border-rosex/40 text-rosex">Delete</button>
                      </div>
                      <input id="fapg-edge-lbl" type="text" value="${escapeHtml(selEdge.symbols.join(', '))}" placeholder="e.g. a, b or aa or e" class="w-full px-2.5 py-1.5 rounded-xl bg-bg border border-border text-ink" />
                      <button id="fapg-save-edge" class="btn-press w-full py-1.5 rounded-full bg-invertbg text-invertink font-bold">Update Edge</button>
                    </div>`
                  : `<p class="text-xs text-muted">Click any state circle (<span class="mono text-ink">q0–qn</span>) or edge label on the canvas to edit, drag states to rearrange, or use <span class="mono text-purplex">Connect</span> on the left.</p>`
            }
          </div>

          <div class="p-4 rounded-2xl bg-surface border border-border space-y-2.5 text-xs font-mono">
            <div class="flex items-center justify-between">
              <span class="font-bold text-mint uppercase">Batch Test Cases</span>
              <button id="fapg-run-suite" class="btn-press px-2.5 py-1 rounded-full bg-mint/15 border border-mint/40 text-mint font-bold">Check All</button>
            </div>
            <div class="space-y-1 max-h-44 overflow-y-auto">
              ${customTests
                .map((t, i) => {
                  const res = m.states.length ? simulateFA(m, t.input) : [];
                  const actual = res.length ? !!res[res.length - 1].accepted : false;
                  const pass = actual === t.expected;
                  return `<div class="px-2.5 py-1.5 rounded-lg bg-bg border border-border flex items-center justify-between gap-2">
                    <span class="${pass ? 'text-mint' : 'text-rosex'} font-bold">${pass ? '✓' : '✗'} "${escapeHtml(t.input || 'e')}"</span>
                    <div class="flex items-center gap-2">
                      <span class="text-muted">${t.expected ? 'acc' : 'rej'}</span>
                      <button data-fapg-try="${escapeHtml(t.input)}" class="text-cyanx hover:underline">Run</button>
                      <button data-fapg-deltest="${i}" class="text-muted hover:text-rosex">&times;</button>
                    </div>
                  </div>`;
                })
                .join('')}
            </div>
            <div class="flex gap-1.5">
              <input id="fapg-new-in" type="text" placeholder="string (or e)" class="flex-1 px-2.5 py-1 rounded-lg bg-bg border border-border text-ink" />
              <select id="fapg-new-exp" class="px-2 py-1 rounded-lg bg-bg border border-border text-ink">
                <option value="true">Accept</option>
                <option value="false">Reject</option>
              </select>
              <button id="fapg-add-test" class="btn-press px-2.5 py-1 rounded-lg bg-surface2 border border-border text-mint font-bold">+</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  bindCommon(container);
  bindCanvasEvents(container);
}

function bindCommon(container: HTMLElement): void {
  container.querySelectorAll<HTMLButtonElement>('[data-fapg-tab]').forEach(b =>
    b.addEventListener('click', () => {
      faSubMode = b.dataset.fapgTab as FaPgSubMode;
      selStateId = null;
      selEdgeIdx = null;
      connFromId = null;
      simStepIdx = 0;
      const m = getMachine();
      customTests = m.presets.map(p => ({ input: p.value, expected: p.expected }));
      simInput = m.presets[0]?.value || 'aa';
      render(container);
    })
  );

  const m = getMachine();

  document.getElementById('fapg-tpl')?.addEventListener('change', e => {
    const id = (e.target as HTMLSelectElement).value;
    const pool = faSubMode === 'dfa' ? DFA_EXAMPLES : NFA_EXAMPLES;
    const picked = pool.find(x => x.id === id);
    if (!picked) return;
    if (faSubMode === 'dfa') dfaMachine = cloneExample(picked);
    else nfaMachine = cloneExample(picked);
    selStateId = null;
    selEdgeIdx = null;
    connFromId = null;
    customTests = picked.presets.map(p => ({ input: p.value, expected: p.expected }));
    simInput = picked.presets[0]?.value || 'aa';
    simStepIdx = 0;
    render(container);
  });

  document.getElementById('fapg-move')?.addEventListener('click', () => {
    pgFaMode = 'move';
    connFromId = null;
    render(container);
  });
  document.getElementById('fapg-conn')?.addEventListener('click', () => {
    pgFaMode = 'connect';
    connFromId = null;
    render(container);
  });
  document.getElementById('fapg-cancel-conn')?.addEventListener('click', () => {
    connFromId = null;
    render(container);
  });

  container.querySelectorAll<HTMLButtonElement>('[data-fapg-sym]').forEach(b =>
    b.addEventListener('click', () => {
      connSym = b.dataset.fapgSym!;
      render(container);
    })
  );
  document.getElementById('fapg-conn-in')?.addEventListener('input', e => {
    connSym = (e.target as HTMLInputElement).value;
  });

  document.getElementById('fapg-add-state')?.addEventListener('click', () => {
    let idx = 0;
    while (m.states.some(s => s.id === `q${idx}`)) idx++;
    const id = `q${idx}`;
    m.states.push({
      id,
      x: 90 + (m.states.length % 4) * 125,
      y: 80 + Math.floor(m.states.length / 4) * 95,
      start: m.states.length === 0
    });
    selStateId = id;
    selEdgeIdx = null;
    render(container);
  });

  document.getElementById('fapg-layout')?.addEventListener('click', () => {
    m.states.forEach((s, i) => {
      s.x = 90 + (i % 4) * 130;
      s.y = 85 + Math.floor(i / 4) * 100;
    });
    render(container);
  });

  document.getElementById('fapg-clear')?.addEventListener('click', () => {
    m.states = [];
    m.transitions = [];
    selStateId = null;
    selEdgeIdx = null;
    connFromId = null;
    simStepIdx = 0;
    render(container);
  });

  document.getElementById('fapg-sim-in')?.addEventListener('input', e => {
    simInput = (e.target as HTMLInputElement).value;
    simStepIdx = 0;
    const steps = m.states.length ? simulateFA(m, simInput) : [];
    const curStep = steps[simStepIdx] || null;
    const canvas = document.getElementById('fapg-canvas');
    if (canvas && m.states.length) {
      canvas.innerHTML = renderFiniteAutomatonSVG(m, curStep ? curStep.activeStates : [], 'fapg', {
        interactive: true,
        mode: pgFaMode,
        selectedStateId: selStateId,
        selectedEdgeIdx: selEdgeIdx,
        connectFromId: connFromId
      });
      bindCanvasEvents(container);
    }
  });
  document.getElementById('fapg-sim-prev')?.addEventListener('click', () => {
    if (simStepIdx > 0) simStepIdx--;
    render(container);
  });
  document.getElementById('fapg-sim-next')?.addEventListener('click', () => {
    const steps = m.states.length ? simulateFA(m, simInput) : [];
    if (simStepIdx < steps.length - 1) simStepIdx++;
    render(container);
  });
  document.getElementById('fapg-sim-end')?.addEventListener('click', () => {
    const steps = m.states.length ? simulateFA(m, simInput) : [];
    simStepIdx = Math.max(0, steps.length - 1);
    render(container);
  });
  document.getElementById('fapg-sim-reset')?.addEventListener('click', () => {
    simStepIdx = 0;
    render(container);
  });

  document.getElementById('fapg-save-st')?.addEventListener('click', () => {
    const st = m.states.find(s => s.id === selStateId);
    if (!st) return;
    const newId = (document.getElementById('fapg-st-id') as HTMLInputElement).value.trim();
    const isStart = (document.getElementById('fapg-st-start') as HTMLInputElement).checked;
    const isAcc = (document.getElementById('fapg-st-acc') as HTMLInputElement).checked;
    const isTrap = (document.getElementById('fapg-st-trap') as HTMLInputElement).checked;
    if (newId && newId !== st.id && !m.states.some(s => s.id === newId)) {
      m.transitions.forEach(t => {
        if (t.from === st.id) t.from = newId;
        if (t.to === st.id) t.to = newId;
      });
      st.id = newId;
      selStateId = newId;
    }
    if (isStart) m.states.forEach(s => (s.start = s.id === st.id));
    st.accept = isAcc;
    st.trap = isTrap;
    render(container);
  });

  document.getElementById('fapg-del-st')?.addEventListener('click', () => {
    m.states = m.states.filter(s => s.id !== selStateId);
    m.transitions = m.transitions.filter(t => t.from !== selStateId && t.to !== selStateId);
    if (m.states.length && !m.states.some(s => s.start)) m.states[0].start = true;
    selStateId = null;
    render(container);
  });

  document.getElementById('fapg-save-edge')?.addEventListener('click', () => {
    const edge = selEdgeIdx !== null ? m.transitions[selEdgeIdx] : null;
    if (!edge) return;
    const raw = normEpsilon((document.getElementById('fapg-edge-lbl') as HTMLInputElement).value);
    const syms = raw.split(/[\s,]+/).filter(Boolean);
    if (!syms.length) return;
    edge.symbols = syms;
    edge.label = syms.join(', ');
    render(container);
  });

  document.getElementById('fapg-del-edge')?.addEventListener('click', () => {
    if (selEdgeIdx !== null) m.transitions.splice(selEdgeIdx, 1);
    selEdgeIdx = null;
    render(container);
  });

  document.getElementById('fapg-run-suite')?.addEventListener('click', () => {
    render(container);
    const passed = customTests.filter(t => {
      const steps = m.states.length ? simulateFA(m, t.input) : [];
      return (steps.length ? !!steps[steps.length - 1].accepted : false) === t.expected;
    }).length;
    showToast(`FA Playground: ${passed}/${customTests.length} test cases passed`);
  });

  document.getElementById('fapg-add-test')?.addEventListener('click', () => {
    const val = (document.getElementById('fapg-new-in') as HTMLInputElement).value.trim();
    const exp = (document.getElementById('fapg-new-exp') as HTMLSelectElement).value === 'true';
    customTests.push({ input: val === 'e' ? '' : val, expected: exp });
    render(container);
  });

  container.querySelectorAll<HTMLButtonElement>('[data-fapg-try]').forEach(b =>
    b.addEventListener('click', () => {
      simInput = b.dataset.fapgTry!;
      const steps = m.states.length ? simulateFA(m, simInput) : [];
      simStepIdx = Math.max(0, steps.length - 1);
      render(container);
    })
  );
  container.querySelectorAll<HTMLButtonElement>('[data-fapg-deltest]').forEach(b =>
    b.addEventListener('click', () => {
      customTests.splice(parseInt(b.dataset.fapgDeltest!, 10), 1);
      render(container);
    })
  );
}

function bindCanvasEvents(container: HTMLElement): void {
  const m = getMachine();
  const svgEl = document.getElementById('fapg-svg') as SVGSVGElement | null;
  if (!svgEl) return;

  svgEl.querySelectorAll<SVGRectElement>('[data-fa-bg]').forEach(bg =>
    bg.addEventListener('click', () => {
      selStateId = null;
      selEdgeIdx = null;
      connFromId = null;
      render(container);
    })
  );

  svgEl.querySelectorAll<SVGGElement>('[data-fa-edge]').forEach(eg =>
    eg.addEventListener('click', e => {
      e.stopPropagation();
      selEdgeIdx = parseInt(eg.dataset.faEdge!, 10);
      selStateId = null;
      connFromId = null;
      render(container);
    })
  );

  svgEl.querySelectorAll<SVGGElement>('[data-fa-node]').forEach(ng => {
    const id = ng.dataset.faNode!;
    ng.addEventListener('pointerdown', e => {
      e.stopPropagation();
      if (pgFaMode === 'connect') {
        if (!connFromId) {
          connFromId = id;
          selStateId = id;
          selEdgeIdx = null;
          render(container);
        } else {
          const syms = normEpsilon(connSym).split(/[\s,]+/).filter(Boolean);
          const labels = syms.length ? syms : ['e'];
          m.transitions.push({
            from: connFromId,
            to: id,
            symbols: labels,
            label: labels.join(', '),
            route: connFromId === id ? 'self-top' : undefined
          });
          connFromId = null;
          selEdgeIdx = m.transitions.length - 1;
          selStateId = null;
          render(container);
        }
        return;
      }

      const st = m.states.find(s => s.id === id);
      if (!st) return;
      const startPt = clientToSvgPt(svgEl, e.clientX, e.clientY);
      const ox = st.x - startPt.x;
      const oy = st.y - startPt.y;
      selStateId = id;
      selEdgeIdx = null;

      const onMove = (ev: PointerEvent) => {
        const curSvg = document.getElementById('fapg-svg') as SVGSVGElement | null;
        if (!curSvg) return;
        const pt = clientToSvgPt(curSvg, ev.clientX, ev.clientY);
        st.x = Math.round(pt.x + ox);
        st.y = Math.round(pt.y + oy);
        const wrap = document.getElementById('fapg-canvas');
        if (wrap) {
          wrap.innerHTML = renderFiniteAutomatonSVG(m, [], 'fapg', {
            interactive: true,
            mode: pgFaMode,
            selectedStateId: selStateId,
            selectedEdgeIdx: selEdgeIdx,
            connectFromId: connFromId
          });
        }
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        render(container);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  });
}
