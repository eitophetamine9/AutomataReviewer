import { DFA_EXAMPLES, NFA_EXAMPLES } from '../data/regexDfaNfaData';
import { parseFATransitions, simulateFA, validateDfaStatesAndCompleteness } from '../engines/faSimulator';
import { CompiledRegex } from '../engines/regexEngine';
import { renderFiniteAutomatonSVG } from '../renderers/svgFiniteAutomata';
import type { FAExample } from '../types/finiteAutomata';
import { escapeHtml, showToast } from '../utils/dom';
import { normEpsilon } from '../utils/notation';

type FaPgSubMode = 'nfa' | 'dfa' | 'regex';

export interface FaEditorState {
  kind: 'dfa' | 'nfa';
  machine: FAExample;
  mode: 'move' | 'connect';
  selectedStateId: string | null;
  selectedEdgeIdx: number | null;
  connectFromId: string | null;
  connSym: string;
  zoom: number;
  panX: number;
  panY: number;
  showText: boolean;
}

export function cloneFaExample(ex: FAExample): FAExample {
  return {
    ...ex,
    states: ex.states.map(s => ({ ...s })),
    transitions: ex.transitions.map(t => ({ ...t, symbols: [...t.symbols] })),
    presets: ex.presets.map(p => ({ ...p }))
  };
}

export function createFaEditorState(kind: 'dfa' | 'nfa', example?: FAExample): FaEditorState {
  const base: FAExample = example
    ? cloneFaExample(example)
    : {
        id: 'custom',
        kind,
        diff: 'easy',
        title: 'Custom',
        pattern: '',
        walkthrough: '',
        formal: { K: '{q0}', sigma: '{a, b}', s: 'q0', F: '{}' },
        states: [{ id: 'q0', x: 140, y: 165, start: true }],
        transitions: [],
        presets: []
      };
  return {
    kind,
    machine: base,
    mode: 'move',
    selectedStateId: null,
    selectedEdgeIdx: null,
    connectFromId: null,
    connSym: 'a',
    zoom: 1,
    panX: 0,
    panY: 0,
    showText: false
  };
}

export function serializeFaTransitions(m: FAExample): string {
  return m.transitions.map(t => `${t.from}, ${t.symbols.join(', ')} -> ${t.to}`).join('\n');
}

export function buildFaExampleFromText(
  kind: 'dfa' | 'nfa',
  startId: string,
  acceptIds: Set<string>,
  rawTrans: string
): FAExample {
  const { transitions } = parseFATransitions(rawTrans);
  const stateIds: string[] = [];
  const pushId = (id: string) => {
    if (id && !stateIds.includes(id)) stateIds.push(id);
  };
  pushId(startId || 'q0');
  transitions.forEach(t => {
    pushId(t.from);
    pushId(t.to);
  });
  acceptIds.forEach(id => pushId(id));

  const cols = Math.max(2, Math.min(4, stateIds.length));
  const states = stateIds.map((id, i) => ({
    id,
    x: 110 + (i % cols) * 165,
    y: 95 + Math.floor(i / cols) * 125,
    start: id === (startId || 'q0'),
    accept: acceptIds.has(id)
  }));

  // Group identical (from, to) transitions cleanly
  const grouped: FAExample['transitions'] = [];
  transitions.forEach(t => {
    const existing = grouped.find(g => g.from === t.from && g.to === t.to);
    if (existing) {
      if (!existing.symbols.includes(t.sym)) {
        existing.symbols.push(t.sym);
        existing.label = existing.symbols.join(', ');
      }
    } else {
      const reverseExists = grouped.some(g => g.from === t.to && g.to === t.from);
      if (reverseExists && t.from !== t.to) {
        const rev = grouped.find(g => g.from === t.to && g.to === t.from)!;
        if (!rev.route) rev.route = 'curve-up';
      }
      grouped.push({
        from: t.from,
        to: t.to,
        symbols: [t.sym],
        label: t.sym,
        route: t.from === t.to ? 'self-top' : reverseExists ? 'curve-down' : undefined
      });
    }
  });

  return {
    id: 'custom',
    kind,
    diff: 'easy',
    title: 'Custom',
    pattern: '',
    walkthrough: '',
    formal: {
      K: `{${stateIds.join(', ')}}`,
      sigma: '{a, b}',
      s: startId || 'q0',
      F: `{${[...acceptIds].join(', ')}}`
    },
    states,
    transitions: grouped,
    presets: []
  };
}

let faSubMode: FaPgSubMode = 'nfa';
let simInput = 'aab';
let simStepIdx = 0;

let rxPgExpr = 'aa(a+b)* + (a+b)*bb';
let rxPgTests = 'aa, aab, bb, abb, aabb, aba, e';

const nfaState: FaEditorState = createFaEditorState('nfa', NFA_EXAMPLES[2]);
const dfaState: FaEditorState = createFaEditorState('dfa', DFA_EXAMPLES[0]);
let customTests: { input: string; expected: boolean }[] = nfaState.machine.presets.map(p => ({
  input: p.value,
  expected: p.expected
}));

function getActiveState(): FaEditorState {
  return faSubMode === 'dfa' ? dfaState : nfaState;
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

function applyFaViewBox(st: FaEditorState): boolean {
  const svgEl = document.getElementById('fapg-svg') as SVGSVGElement | null;
  if (!svgEl) return false;
  const baseCx = parseFloat(svgEl.dataset.baseCx || '');
  const baseCy = parseFloat(svgEl.dataset.baseCy || '');
  const baseW = parseFloat(svgEl.dataset.baseW || '');
  const baseH = parseFloat(svgEl.dataset.baseH || '');
  if (!Number.isFinite(baseCx) || !Number.isFinite(baseW)) return false;
  const vbW = Math.round(baseW / st.zoom);
  const vbH = Math.round(baseH / st.zoom);
  const vbX = Math.round(baseCx + st.panX - vbW / 2);
  const vbY = Math.round(baseCy + st.panY - vbH / 2);
  svgEl.setAttribute('viewBox', `${vbX} ${vbY} ${vbW} ${vbH}`);
  return true;
}

export interface MountFaGraphOpts {
  activeStates?: string[];
  sigma?: string[];
  onChange?: () => void;
  showTextToggle?: boolean;
}

export function mountFaGraphEditor(
  container: HTMLElement,
  st: FaEditorState,
  opts: MountFaGraphOpts = {}
): void {
  const m = st.machine;
  const sigma = opts.sigma || ['a', 'b'];
  const dfaCheck =
    st.kind === 'dfa' ? validateDfaStatesAndCompleteness(m.states, m.transitions, sigma) : null;
  const selState = m.states.find(s => s.id === st.selectedStateId) || null;
  const selEdge =
    st.selectedEdgeIdx !== null && m.transitions[st.selectedEdgeIdx]
      ? m.transitions[st.selectedEdgeIdx]
      : null;
  const connPresets =
    st.kind === 'dfa' ? [...sigma, sigma.join(', ')] : ['e', ...sigma, sigma.join(', '), 'aa', 'bb', 'aba'];
  const activeStates = opts.activeStates || [];

  container.innerHTML = `
    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div class="flex flex-wrap items-center gap-1.5">
          <button id="fapg-add-state" class="btn-press px-3 py-1.5 rounded-full bg-cyanx/15 border border-cyanx/40 text-cyanx font-bold">+ Add State (q<sub>n</sub>)</button>
          <button id="fapg-layout" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border text-ink">Auto-Layout</button>
          <button id="fapg-clear" class="btn-press px-3 py-1.5 rounded-full bg-rosex/15 border border-rosex/40 text-rosex font-semibold">Clear</button>
        </div>
        ${
          opts.showTextToggle
            ? `<button id="fapg-toggle-txt" class="btn-press px-3 py-1.5 rounded-full border transition ${st.showText ? 'bg-invertbg border-invertbg text-invertink' : 'bg-bg border-border text-muted hover:text-ink'}">{ } Transitions</button>`
            : ''
        }
      </div>

      ${
        dfaCheck && dfaCheck.issues.length > 0
          ? `<div class="p-2.5 rounded-xl bg-amberx/10 border border-amberx/40 text-xs font-mono text-amberx">
              <strong>DFA Check (${escapeHtml(sigma.join(', '))}, q0–qn):</strong> <span class="text-ink">${dfaCheck.issues.slice(0, 4).map(escapeHtml).join(' &bull; ')}${dfaCheck.issues.length > 4 ? ` (+${dfaCheck.issues.length - 4} more)` : ''}</span>
            </div>`
          : dfaCheck
            ? `<div class="p-2 rounded-xl bg-mint/10 border border-mint/40 text-xs font-mono text-mint">&#10003; Complete Deterministic DFA using q0–q${Math.max(0, m.states.length - 1)}</div>`
            : `<div class="p-2 rounded-xl bg-purplex/10 border border-purplex/40 text-xs font-mono text-purplex">Whiteboard NFA Mode: supports multi-char edge strings (<span class="text-ink font-bold">aa</span>, <span class="text-ink font-bold">bb</span>) and <span class="text-cyanx font-bold">e</span>-transitions.</div>`
      }

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-9">
          <div class="p-3 rounded-2xl bg-surface border border-border">
            <div class="flex flex-col md:flex-row gap-3 items-stretch">
              <!-- Left Tool Dock -->
              <div class="flex flex-wrap md:flex-col gap-1.5 md:w-32 shrink-0 text-xs font-mono">
                <div class="hidden md:block text-[10px] text-muted uppercase tracking-wider px-1 pb-0.5">Tools</div>
                <button id="fapg-move" class="btn-press flex-1 md:flex-none px-3 py-2 rounded-xl border text-left flex items-center gap-2 transition ${st.mode === 'move' ? 'bg-invertbg border-invertbg text-invertink font-bold shadow-sm' : 'bg-bg border-border text-muted hover:text-ink'}">&#9995; Move / Edit</button>
                <button id="fapg-conn" class="btn-press flex-1 md:flex-none px-3 py-2 rounded-xl border text-left flex items-center gap-2 transition ${st.mode === 'connect' ? 'bg-purplex/20 border-purplex text-purplex font-bold shadow-sm' : 'bg-bg border-border text-muted hover:text-ink'}">&#8599; Connect</button>

                <div class="flex md:flex-col gap-1 pt-0 md:pt-2 md:mt-1 md:border-t md:border-border/60">
                  <div class="hidden md:block text-[10px] text-muted uppercase tracking-wider px-1 pb-0.5">Zoom</div>
                  <div class="flex items-center gap-1">
                    <button id="fapg-zoom-out" title="Zoom Out" class="btn-press flex-1 py-1.5 px-2 rounded-lg bg-bg hover:bg-surface2 border border-border text-ink font-bold text-center">&minus;</button>
                    <button id="fapg-zoom-reset" title="Reset Zoom & Pan" class="btn-press px-2 py-1.5 rounded-lg bg-bg hover:bg-surface2 border border-border text-cyanx text-[11px] font-bold">${Math.round(st.zoom * 100)}%</button>
                    <button id="fapg-zoom-in" title="Zoom In" class="btn-press flex-1 py-1.5 px-2 rounded-lg bg-bg hover:bg-surface2 border border-border text-ink font-bold text-center">+</button>
                  </div>
                </div>

                <div class="hidden md:block mt-auto pt-2 border-t border-border/60 text-[10px] text-subtle leading-relaxed px-1">
                  ${st.mode === 'move' ? 'Drag background to pan · Drag q-states to move · Ctrl+Scroll zooms.' : 'Pick symbol, click source then target.'}
                </div>
              </div>

              <div class="flex-1 min-w-0 space-y-2">
                ${
                  st.mode === 'connect'
                    ? `<div class="p-2.5 rounded-xl bg-purplex/10 border border-purplex/40 space-y-2 text-xs font-mono">
                        <div class="flex items-center justify-between">
                          <span class="text-purplex font-semibold">${st.connectFromId ? `From [${escapeHtml(st.connectFromId)}] &rarr; Click target state` : 'Click source state, then target state'}</span>
                          ${st.connectFromId ? `<button id="fapg-cancel-conn" class="px-2 py-0.5 rounded-full bg-surface2 text-ink text-[11px]">Cancel</button>` : ''}
                        </div>
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="text-muted text-[11px]">Symbol / String:</span>
                          ${connPresets.map(sym => `<button data-fapg-sym="${escapeHtml(sym)}" class="btn-press px-2 py-0.5 rounded-full border text-[11px] ${st.connSym === sym ? 'bg-purplex/25 border-purplex text-purplex font-bold' : 'bg-bg border-border text-muted'}">${escapeHtml(sym)}</button>`).join('')}
                          <input id="fapg-conn-in" type="text" value="${escapeHtml(st.connSym)}" placeholder="custom (e.g. aa)" class="w-28 px-2 py-0.5 rounded-full bg-bg border border-purplex/40 text-[11px] text-ink" />
                        </div>
                      </div>`
                    : ''
                }
                <div id="fapg-canvas" class="h-[420px] sm:h-[500px] rounded-xl bg-bg border-2 border-border overflow-hidden relative">
                  ${
                    m.states.length === 0
                      ? `<div class="h-full flex flex-col items-center justify-center text-center text-xs font-mono text-muted px-4">Canvas is empty. Click <strong class="text-cyanx">+ Add State (qn)</strong> above.</div>`
                      : renderFiniteAutomatonSVG(m, activeStates, 'fapg', {
                          interactive: true,
                          mode: st.mode,
                          selectedStateId: st.selectedStateId,
                          selectedEdgeIdx: st.selectedEdgeIdx,
                          connectFromId: st.connectFromId,
                          zoom: st.zoom,
                          panX: st.panX,
                          panY: st.panY
                        })
                  }
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="lg:col-span-3 space-y-3">
          <div class="p-4 rounded-2xl bg-surface border border-border space-y-3">
            <div class="text-xs font-mono font-bold text-amberx uppercase">${selState ? `Edit State ${escapeHtml(selState.id)}` : selEdge ? 'Edit Transition' : 'State / Edge Inspector'}</div>
            ${
              selState
                ? `<div class="space-y-2.5 text-xs font-mono">
                    <div class="flex items-center justify-between gap-2">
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
                  : `<ol class="text-xs text-muted space-y-1.5 list-decimal list-inside">
                      <li>Add states (<span class="mono text-ink">q0–qn</span>) and click to toggle <strong class="text-mint">Accept (())</strong>.</li>
                      <li>Use <strong class="text-purplex">Connect</strong> to draw transitions.</li>
                      <li>Drag the empty background to pan; use <strong class="text-cyanx">+ / -</strong> or Ctrl+Scroll to zoom.</li>
                    </ol>`
            }
          </div>

          ${
            st.showText
              ? `<div class="p-4 rounded-2xl bg-surface border border-border space-y-2 text-xs font-mono">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-cyanx uppercase">Transition Lines</span>
                    <button id="fapg-apply-txt" class="btn-press px-3 py-1 rounded-full bg-invertbg text-invertink font-bold text-[11px]">Apply</button>
                  </div>
                  <textarea id="fapg-txt-area" rows="6" class="w-full p-2.5 rounded-xl bg-bg border border-border text-ink">${escapeHtml(serializeFaTransitions(m))}</textarea>
                </div>`
              : ''
          }
        </div>
      </div>
    </div>
  `;

  const reRender = () => {
    mountFaGraphEditor(container, st, opts);
    opts.onChange?.();
  };

  document.getElementById('fapg-move')?.addEventListener('click', () => {
    st.mode = 'move';
    st.connectFromId = null;
    reRender();
  });
  document.getElementById('fapg-conn')?.addEventListener('click', () => {
    st.mode = 'connect';
    st.connectFromId = null;
    reRender();
  });
  document.getElementById('fapg-cancel-conn')?.addEventListener('click', () => {
    st.connectFromId = null;
    reRender();
  });
  document.getElementById('fapg-toggle-txt')?.addEventListener('click', () => {
    st.showText = !st.showText;
    reRender();
  });
  document.getElementById('fapg-apply-txt')?.addEventListener('click', () => {
    const raw = (document.getElementById('fapg-txt-area') as HTMLTextAreaElement).value;
    const startSt = m.states.find(s => s.start)?.id || 'q0';
    const accSet = new Set(m.states.filter(s => s.accept).map(s => s.id));
    st.machine = buildFaExampleFromText(st.kind, startSt, accSet, raw);
    st.selectedStateId = null;
    st.selectedEdgeIdx = null;
    reRender();
  });

  container.querySelectorAll<HTMLButtonElement>('[data-fapg-sym]').forEach(b =>
    b.addEventListener('click', () => {
      st.connSym = b.dataset.fapgSym!;
      reRender();
    })
  );
  document.getElementById('fapg-conn-in')?.addEventListener('input', e => {
    st.connSym = (e.target as HTMLInputElement).value;
  });

  document.getElementById('fapg-add-state')?.addEventListener('click', () => {
    let idx = 0;
    while (m.states.some(s => s.id === `q${idx}`)) idx++;
    const id = `q${idx}`;
    m.states.push({
      id,
      x: 110 + (m.states.length % 4) * 145,
      y: 100 + Math.floor(m.states.length / 4) * 110,
      start: m.states.length === 0
    });
    st.selectedStateId = id;
    st.selectedEdgeIdx = null;
    reRender();
  });

  document.getElementById('fapg-layout')?.addEventListener('click', () => {
    m.states.forEach((s, i) => {
      s.x = 110 + (i % 4) * 155;
      s.y = 100 + Math.floor(i / 4) * 115;
    });
    st.panX = 0;
    st.panY = 0;
    reRender();
  });

  document.getElementById('fapg-clear')?.addEventListener('click', () => {
    m.states = [];
    m.transitions = [];
    st.selectedStateId = null;
    st.selectedEdgeIdx = null;
    st.connectFromId = null;
    st.panX = 0;
    st.panY = 0;
    reRender();
  });

  const canvasWrap = document.getElementById('fapg-canvas');
  const setZoom = (next: number) => {
    st.zoom = Math.round(Math.max(0.5, Math.min(2.25, next)) * 100) / 100;
    const resetBtn = document.getElementById('fapg-zoom-reset');
    if (resetBtn) resetBtn.textContent = `${Math.round(st.zoom * 100)}%`;
    if (!applyFaViewBox(st)) reRender();
  };
  document.getElementById('fapg-zoom-in')?.addEventListener('click', () => setZoom(st.zoom + 0.15));
  document.getElementById('fapg-zoom-out')?.addEventListener('click', () => setZoom(st.zoom - 0.15));
  document.getElementById('fapg-zoom-reset')?.addEventListener('click', () => {
    st.panX = 0;
    st.panY = 0;
    setZoom(1);
  });
  canvasWrap?.addEventListener(
    'wheel',
    e => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        setZoom(st.zoom + (e.deltaY < 0 ? 0.12 : -0.12));
      } else if (st.zoom > 1 || e.shiftKey || Math.abs(e.deltaX) > 0) {
        e.preventDefault();
        st.panX = Math.round(st.panX + (e.shiftKey && e.deltaX === 0 ? e.deltaY : e.deltaX) / st.zoom);
        st.panY = Math.round(st.panY + (e.shiftKey ? 0 : e.deltaY) / st.zoom);
        applyFaViewBox(st);
      }
    },
    { passive: false }
  );

  document.getElementById('fapg-save-st')?.addEventListener('click', () => {
    const sel = m.states.find(s => s.id === st.selectedStateId);
    if (!sel) return;
    const newId = (document.getElementById('fapg-st-id') as HTMLInputElement).value.trim();
    const isStart = (document.getElementById('fapg-st-start') as HTMLInputElement).checked;
    const isAcc = (document.getElementById('fapg-st-acc') as HTMLInputElement).checked;
    const isTrap = (document.getElementById('fapg-st-trap') as HTMLInputElement).checked;
    if (newId && newId !== sel.id && !m.states.some(s => s.id === newId)) {
      m.transitions.forEach(t => {
        if (t.from === sel.id) t.from = newId;
        if (t.to === sel.id) t.to = newId;
      });
      sel.id = newId;
      st.selectedStateId = newId;
    }
    if (isStart) m.states.forEach(s => (s.start = s.id === sel.id));
    sel.accept = isAcc;
    sel.trap = isTrap;
    reRender();
  });

  document.getElementById('fapg-del-st')?.addEventListener('click', () => {
    m.states = m.states.filter(s => s.id !== st.selectedStateId);
    m.transitions = m.transitions.filter(t => t.from !== st.selectedStateId && t.to !== st.selectedStateId);
    if (m.states.length && !m.states.some(s => s.start)) m.states[0].start = true;
    st.selectedStateId = null;
    reRender();
  });

  document.getElementById('fapg-save-edge')?.addEventListener('click', () => {
    const edge = st.selectedEdgeIdx !== null ? m.transitions[st.selectedEdgeIdx] : null;
    if (!edge) return;
    const raw = normEpsilon((document.getElementById('fapg-edge-lbl') as HTMLInputElement).value);
    const syms = raw.split(/[\s,]+/).filter(Boolean);
    if (!syms.length) return;
    edge.symbols = syms;
    edge.label = syms.join(', ');
    reRender();
  });

  document.getElementById('fapg-del-edge')?.addEventListener('click', () => {
    if (st.selectedEdgeIdx !== null) m.transitions.splice(st.selectedEdgeIdx, 1);
    st.selectedEdgeIdx = null;
    reRender();
  });

  bindFaCanvasEvents(container, st, opts);
}

export function bindFaCanvasEvents(
  container: HTMLElement,
  st: FaEditorState,
  opts: MountFaGraphOpts = {}
): void {
  const m = st.machine;
  const svgEl = document.getElementById('fapg-svg') as SVGSVGElement | null;
  if (!svgEl) return;

  const reRender = () => {
    mountFaGraphEditor(container, st, opts);
    opts.onChange?.();
  };

  const startPan = (e: PointerEvent, bgEl?: SVGRectElement) => {
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origPanX = st.panX;
    const origPanY = st.panY;
    let moved = false;
    if (bgEl) bgEl.style.cursor = 'grabbing';

    const onPanMove = (ev: PointerEvent) => {
      const dxPx = ev.clientX - startClientX;
      const dyPx = ev.clientY - startClientY;
      if (!moved && Math.hypot(dxPx, dyPx) < 4) return;
      moved = true;
      const rect = svgEl.getBoundingClientRect();
      const vb = svgEl.viewBox.baseVal;
      const scaleX = vb.width / Math.max(1, rect.width);
      const scaleY = vb.height / Math.max(1, rect.height);
      st.panX = Math.round(origPanX - dxPx * scaleX);
      st.panY = Math.round(origPanY - dyPx * scaleY);
      applyFaViewBox(st);
    };

    const onPanUp = () => {
      window.removeEventListener('pointermove', onPanMove);
      window.removeEventListener('pointerup', onPanUp);
      if (bgEl) bgEl.style.cursor = 'grab';
      if (!moved && (st.selectedStateId || st.selectedEdgeIdx !== null || st.connectFromId)) {
        st.selectedStateId = null;
        st.selectedEdgeIdx = null;
        st.connectFromId = null;
        reRender();
      }
    };

    window.addEventListener('pointermove', onPanMove);
    window.addEventListener('pointerup', onPanUp);
  };

  svgEl.addEventListener('pointerdown', e => {
    if (e.button === 1) {
      e.preventDefault();
      e.stopPropagation();
      startPan(e);
    }
  });

  svgEl.querySelectorAll<SVGRectElement>('[data-fa-bg]').forEach(bg =>
    bg.addEventListener('pointerdown', e => {
      if (e.button !== 0 && e.button !== 1) return;
      e.stopPropagation();
      startPan(e, bg);
    })
  );

  svgEl.querySelectorAll<SVGGElement>('[data-fa-edge]').forEach(eg =>
    eg.addEventListener('click', e => {
      e.stopPropagation();
      st.selectedEdgeIdx = parseInt(eg.dataset.faEdge!, 10);
      st.selectedStateId = null;
      st.connectFromId = null;
      reRender();
    })
  );

  svgEl.querySelectorAll<SVGGElement>('[data-fa-node]').forEach(ng => {
    const id = ng.dataset.faNode!;
    ng.addEventListener('pointerdown', e => {
      if (e.button === 1) return;
      e.stopPropagation();
      if (st.mode === 'connect') {
        if (!st.connectFromId) {
          st.connectFromId = id;
          st.selectedStateId = id;
          st.selectedEdgeIdx = null;
          reRender();
        } else {
          const syms = normEpsilon(st.connSym).split(/[\s,]+/).filter(Boolean);
          const labels = syms.length ? syms : ['e'];
          m.transitions.push({
            from: st.connectFromId,
            to: id,
            symbols: labels,
            label: labels.join(', '),
            route: st.connectFromId === id ? 'self-top' : undefined
          });
          st.connectFromId = null;
          st.selectedEdgeIdx = m.transitions.length - 1;
          st.selectedStateId = null;
          reRender();
        }
        return;
      }

      const sel = m.states.find(s => s.id === id);
      if (!sel) return;
      const startPt = clientToSvgPt(svgEl, e.clientX, e.clientY);
      const ox = sel.x - startPt.x;
      const oy = sel.y - startPt.y;
      st.selectedStateId = id;
      st.selectedEdgeIdx = null;

      const onMove = (ev: PointerEvent) => {
        const curSvg = document.getElementById('fapg-svg') as SVGSVGElement | null;
        if (!curSvg) return;
        const pt = clientToSvgPt(curSvg, ev.clientX, ev.clientY);
        sel.x = Math.round(pt.x + ox);
        sel.y = Math.round(pt.y + oy);
        const wrap = document.getElementById('fapg-canvas');
        if (wrap) {
          wrap.innerHTML = renderFiniteAutomatonSVG(m, opts.activeStates || [], 'fapg', {
            interactive: true,
            mode: st.mode,
            selectedStateId: st.selectedStateId,
            selectedEdgeIdx: st.selectedEdgeIdx,
            connectFromId: st.connectFromId,
            zoom: st.zoom,
            panX: st.panX,
            panY: st.panY
          });
        }
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        reRender();
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  });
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
    const items = normEpsilon(rxPgTests).split(',').map(s => s.trim()).filter(Boolean);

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
    bindTabEvents(container);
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

  const st = getActiveState();
  const m = st.machine;
  const templates = faSubMode === 'dfa' ? DFA_EXAMPLES : NFA_EXAMPLES;
  const steps = m.states.length ? simulateFA(m, simInput) : [];
  if (simStepIdx >= steps.length) simStepIdx = Math.max(0, steps.length - 1);
  const curStep = steps[simStepIdx] || null;

  container.innerHTML = `
    <div class="space-y-4">
      ${topBar}

      <div class="p-3 rounded-2xl bg-surface border border-border flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-muted">Preset:</span>
          <select id="fapg-tpl" class="px-2.5 py-1.5 rounded-xl bg-bg border border-border text-ink max-w-xs">
            ${templates.map(t => `<option value="${t.id}" ${t.id === m.id ? 'selected' : ''}>${escapeHtml(t.title)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div id="fapg-editor-host"></div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-6 p-4 rounded-2xl bg-surface border border-border space-y-3">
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

        <div class="lg:col-span-6 p-4 rounded-2xl bg-surface border border-border space-y-2.5 text-xs font-mono">
          <div class="flex items-center justify-between">
            <span class="font-bold text-mint uppercase">Batch Test Cases</span>
            <button id="fapg-run-suite" class="btn-press px-2.5 py-1 rounded-full bg-mint/15 border border-mint/40 text-mint font-bold">Check All</button>
          </div>
          <div class="space-y-1 max-h-36 overflow-y-auto">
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
  `;

  const editorHost = document.getElementById('fapg-editor-host')!;
  mountFaGraphEditor(editorHost, st, {
    activeStates: curStep ? curStep.activeStates : [],
    onChange: () => render(container)
  });

  bindTabEvents(container);

  document.getElementById('fapg-tpl')?.addEventListener('change', e => {
    const id = (e.target as HTMLSelectElement).value;
    const pool = faSubMode === 'dfa' ? DFA_EXAMPLES : NFA_EXAMPLES;
    const picked = pool.find(x => x.id === id);
    if (!picked) return;
    st.machine = cloneFaExample(picked);
    st.selectedStateId = null;
    st.selectedEdgeIdx = null;
    st.connectFromId = null;
    st.panX = 0;
    st.panY = 0;
    customTests = picked.presets.map(p => ({ input: p.value, expected: p.expected }));
    simInput = picked.presets[0]?.value || 'aa';
    simStepIdx = 0;
    render(container);
  });

  document.getElementById('fapg-sim-in')?.addEventListener('input', e => {
    simInput = (e.target as HTMLInputElement).value;
    simStepIdx = 0;
    const nextSteps = m.states.length ? simulateFA(m, simInput) : [];
    const nextCur = nextSteps[simStepIdx] || null;
    const canvas = document.getElementById('fapg-canvas');
    if (canvas && m.states.length) {
      canvas.innerHTML = renderFiniteAutomatonSVG(m, nextCur ? nextCur.activeStates : [], 'fapg', {
        interactive: true,
        mode: st.mode,
        selectedStateId: st.selectedStateId,
        selectedEdgeIdx: st.selectedEdgeIdx,
        connectFromId: st.connectFromId,
        zoom: st.zoom,
        panX: st.panX,
        panY: st.panY
      });
      bindFaCanvasEvents(editorHost, st, {
        activeStates: nextCur ? nextCur.activeStates : [],
        onChange: () => render(container)
      });
    }
  });
  document.getElementById('fapg-sim-prev')?.addEventListener('click', () => {
    if (simStepIdx > 0) simStepIdx--;
    render(container);
  });
  document.getElementById('fapg-sim-next')?.addEventListener('click', () => {
    if (simStepIdx < steps.length - 1) simStepIdx++;
    render(container);
  });
  document.getElementById('fapg-sim-end')?.addEventListener('click', () => {
    simStepIdx = Math.max(0, steps.length - 1);
    render(container);
  });
  document.getElementById('fapg-sim-reset')?.addEventListener('click', () => {
    simStepIdx = 0;
    render(container);
  });

  document.getElementById('fapg-run-suite')?.addEventListener('click', () => {
    render(container);
    const passed = customTests.filter(t => {
      const res = m.states.length ? simulateFA(m, t.input) : [];
      return (res.length ? !!res[res.length - 1].accepted : false) === t.expected;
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
      const res = m.states.length ? simulateFA(m, simInput) : [];
      simStepIdx = Math.max(0, res.length - 1);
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

function bindTabEvents(container: HTMLElement): void {
  container.querySelectorAll<HTMLButtonElement>('[data-fapg-tab]').forEach(b =>
    b.addEventListener('click', () => {
      faSubMode = b.dataset.fapgTab as FaPgSubMode;
      simStepIdx = 0;
      if (faSubMode !== 'regex') {
        const m = getActiveState().machine;
        customTests = m.presets.map(p => ({ input: p.value, expected: p.expected }));
        simInput = m.presets[0]?.value || 'aa';
      }
      render(container);
    })
  );
}
