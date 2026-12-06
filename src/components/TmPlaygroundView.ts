import { PLAYGROUND_TEMPLATES } from '../data/tmPatterns';
import { inferNodeVariant, parsePlaygroundDSL, serializePlaygroundDSL } from '../engines/tmDsl';
import { simulateMachine } from '../engines/tmEngine';
import { renderMachineSVG } from '../renderers/svgTuringMachine';
import { renderTapeHTML } from '../renderers/tapeRenderer';
import type { PlaygroundTestCase, TMColor, TMMachine, TMSimResult } from '../types/turing';
import { escapeHtml, showToast } from '../utils/dom';

const PG_PALETTE = [
  { label: 'L_#', desc: 'Scan Left to #' },
  { label: 'R_#', desc: 'Scan Right to #' },
  { label: 'R', desc: 'Move Right' },
  { label: 'L', desc: 'Move Left' },
  { label: 'E (Y) R', desc: 'Accept (Leftmost)' },
  { label: 'E (N) R', desc: 'Reject (Direct)' },
  { label: 'R_# E (N) R', desc: 'Reject (Leftmost)' },
  { label: 'S_L', desc: 'Shift Left' },
  { label: 'C', desc: 'Copy Word' }
];

const FN_RECIPES: { name: string; body: string }[] = [
  { name: 'ACC', body: 'R_# E (Y) R' },
  { name: 'REJ', body: 'R_# E (N) R' },
  { name: 'REJ_D', body: 'E (N) R' },
  { name: 'MARK_X', body: 'X R_#' }
];

const FN_TOKENS = ['L_#', 'R_#', 'L', 'R', 'E', 'S_L', 'S_R', 'C', '(Y)', '(N)', '#', 'X', 'Y'];

let pgTemplate = 'ancmbn';
let pgDsl = PLAYGROUND_TEMPLATES.ancmbn.dsl;
let pgInput = PLAYGROUND_TEMPLATES.ancmbn.input;
let pgTests: PlaygroundTestCase[] = PLAYGROUND_TEMPLATES.ancmbn.tests.map(t => ({
  ...t,
  status: null,
  actual: null
}));
let pgMachine: TMMachine | null = null;
let pgErrors: string[] = [];
let pgSim: TMSimResult | null = null;
let pgStepIdx = 0;
let pgTimer: number | undefined;
let pgSpeedMs = 360;
let pgMode: 'move' | 'connect' = 'move';
let pgSelectedNodeId: string | null = null;
let pgSelectedEdgeIdx: number | null = null;
let pgConnectFromId: string | null = null;
let pgConnectCond = '';
let pgShowDsl = false;
let pgUndoSnapshot: string | null = null;
let pgActiveTestIdx: number | null = null;
let pgSuitePlaying = false;
let pgSuitePauseTimer: number | undefined;
let pgFnNameDraft = '';
let pgFnBodyDraft = '';
let pgZoom = 1;
let pgPanX = 0;
let pgPanY = 0;
let isLabEmbedded = false;
let labHostContainer: HTMLElement | null = null;
let currentSlot: 'main' | 'lab' = 'main';
const slotCache: Record<'main' | 'lab', { dsl: string; zoom: number; panX: number; panY: number }> = {
  main: { dsl: PLAYGROUND_TEMPLATES.ancmbn.dsl, zoom: 1, panX: 0, panY: 0 },
  lab: { dsl: '> s0: L_# @120,160', zoom: 1, panX: 0, panY: 0 }
};

function switchSlot(target: 'main' | 'lab', overrideDsl?: string): void {
  if (currentSlot !== target) {
    slotCache[currentSlot] = { dsl: pgDsl, zoom: pgZoom, panX: pgPanX, panY: pgPanY };
    currentSlot = target;
    const next = slotCache[target];
    pgDsl = overrideDsl !== undefined ? overrideDsl : next.dsl;
    pgZoom = next.zoom;
    pgPanX = next.panX;
    pgPanY = next.panY;
    pgSelectedNodeId = null;
    pgSelectedEdgeIdx = null;
    pgConnectFromId = null;
    pgMachine = null;
    pgSim = null;
  } else if (overrideDsl !== undefined && overrideDsl !== pgDsl) {
    pgDsl = overrideDsl;
    pgSelectedNodeId = null;
    pgSelectedEdgeIdx = null;
    pgConnectFromId = null;
    pgMachine = null;
    pgSim = null;
  }
}

function applyPgViewBox(): boolean {
  const svgEl = document.getElementById('pg-svg') as SVGSVGElement | null;
  if (!svgEl) return false;
  const baseCx = parseFloat(svgEl.dataset.baseCx || '');
  const baseCy = parseFloat(svgEl.dataset.baseCy || '');
  const baseW = parseFloat(svgEl.dataset.baseW || '');
  const baseH = parseFloat(svgEl.dataset.baseH || '');
  if (!Number.isFinite(baseCx) || !Number.isFinite(baseW)) return false;
  const vbW = Math.round(baseW / pgZoom);
  const vbH = Math.round(baseH / pgZoom);
  const vbX = Math.round(baseCx + pgPanX - vbW / 2);
  const vbY = Math.round(baseCy + pgPanY - vbH / 2);
  svgEl.setAttribute('viewBox', `${vbX} ${vbY} ${vbW} ${vbH}`);
  return true;
}

function stopPgPlayback(): void {
  if (pgTimer !== undefined) {
    window.clearInterval(pgTimer);
    pgTimer = undefined;
  }
  if (pgSuitePauseTimer !== undefined) {
    window.clearTimeout(pgSuitePauseTimer);
    pgSuitePauseTimer = undefined;
  }
  pgSuitePlaying = false;
}

function ensurePgInitialized(): void {
  if (!pgMachine) {
    const parsed = parsePlaygroundDSL(pgDsl);
    pgMachine = parsed.machine;
    pgErrors = parsed.errors;
    pgSim = pgMachine.nodes.length ? simulateMachine(pgMachine, pgInput) : null;
    pgStepIdx = 0;
  }
}

function syncPgMachineAndRun(container: HTMLElement, reRender = true): void {
  stopPgPlayback();
  if (!pgMachine) return;
  pgMachine.nodes.forEach(n => {
    n.variant = inferNodeVariant(n.label, pgMachine!.customFuncs || {});
  });
  pgDsl = serializePlaygroundDSL(pgMachine);
  pgErrors = [];
  pgTests.forEach(t => {
    t.status = null;
    t.actual = null;
  });
  pgActiveTestIdx = null;
  pgSim = pgMachine.nodes.length ? simulateMachine(pgMachine, pgInput) : null;
  pgStepIdx = 0;
  if (reRender) render(container);
}

function clientToSvgPoint(svg: SVGSVGElement, clientX: number, clientY: number): { x: number; y: number } {
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const ctm = svg.getScreenCTM();
  if (!ctm) return { x: 150, y: 150 };
  const res = pt.matrixTransform(ctm.inverse());
  return { x: Math.round(res.x), y: Math.round(res.y) };
}

export function mountTmPlaygroundView(container: HTMLElement): void {
  stopPgPlayback();
  switchSlot('main');
  isLabEmbedded = false;
  labHostContainer = null;
  render(container);
}

export function mountTmLabBuilder(container: HTMLElement, initialDsl?: string): void {
  stopPgPlayback();
  switchSlot('lab', initialDsl);
  isLabEmbedded = true;
  labHostContainer = container;
  render(container);
}

export function setTmLabDsl(dsl: string): void {
  stopPgPlayback();
  pgDsl = dsl;
  slotCache.lab.dsl = dsl;
  const parsed = parsePlaygroundDSL(pgDsl);
  pgMachine = parsed.machine;
  pgErrors = parsed.errors;
  pgSelectedNodeId = null;
  pgSelectedEdgeIdx = null;
  pgConnectFromId = null;
  pgPanX = 0;
  pgPanY = 0;
  if (labHostContainer) render(labHostContainer);
}

export function getTmLabMachine(): TMMachine | null {
  ensurePgInitialized();
  return pgMachine;
}

function renderVerdictMarkup(): string {
  const totalSteps = pgSim ? pgSim.steps.length - 1 : 0;
  const fs = pgSim ? pgSim.finalSummary : null;
  const isAtEnd = pgSim && pgStepIdx >= totalSteps;
  if (!isAtEnd || !fs) return '';
  return `<div class="p-3 rounded-xl border font-mono text-xs flex flex-wrap items-center justify-between gap-2 ${
    !pgSim!.error && fs.leftmostOk
      ? 'bg-mint/10 border-mint/40 text-mint'
      : 'bg-rosex/10 border-rosex/40 text-rosex'
  }">
    <span><strong>Final Output:</strong> ${escapeHtml(fs.formatted)} ${pgSim!.error ? '&bull; ' + escapeHtml(pgSim!.error) : ''}</span>
    <span>${fs.leftmostOk ? '&#10003; Leftmost Rule OK' : '&#10007; Leftmost Rule Failed'}</span>
  </div>`;
}

function renderTapeSlotMarkup(): string {
  const step = pgSim ? pgSim.steps[pgStepIdx] : null;
  const totalSteps = pgSim ? pgSim.steps.length - 1 : 0;
  return `
    <div class="flex items-center justify-between gap-2 text-[11px] font-mono">
      <span class="text-cyanx truncate">${escapeHtml(step ? step.action : 'Add nodes and click Play Input')}</span>
      ${pgSim ? `<span class="text-muted shrink-0">Step ${pgStepIdx} / ${totalSteps}</span>` : ''}
    </div>
    ${renderTapeHTML(step)}
  `;
}

function updatePgSimUI(container: HTMLElement): void {
  const m = pgMachine;
  if (!m) return;
  const step = pgSim ? pgSim.steps[pgStepIdx] : null;
  const totalSteps = pgSim ? pgSim.steps.length - 1 : 0;

  const wrap = document.getElementById('pg-canvas-wrap');
  if (wrap && m.nodes.length > 0) {
    wrap.innerHTML = renderMachineSVG(m, step ? step.nodeId : null, 'pg', {
      interactive: true,
      mode: pgMode,
      selectedNodeId: pgSelectedNodeId,
      selectedEdgeIdx: pgSelectedEdgeIdx,
      connectFromId: pgConnectFromId,
      activeEdgeIdx: step ? step.edgeIdx : -1,
      zoom: pgZoom,
      panX: pgPanX,
      panY: pgPanY
    });
    bindCanvasEvents(container);
  }

  const tapeSlot = document.getElementById('pg-tape-slot');
  if (tapeSlot) {
    tapeSlot.innerHTML = renderTapeSlotMarkup();
  }

  const scrubber = document.getElementById('pg-scrubber') as HTMLInputElement | null;
  if (scrubber && pgSim) {
    scrubber.max = String(totalSteps);
    scrubber.value = String(pgStepIdx);
  }

  const toggleBtn = document.getElementById('pg-toggle-play');
  if (toggleBtn) {
    toggleBtn.innerHTML = pgTimer !== undefined ? '&#9208; Pause' : '&#9654; Play';
  }

  const verdictSlot = document.getElementById('pg-verdict-slot');
  if (verdictSlot) {
    verdictSlot.innerHTML = renderVerdictMarkup();
  }
}

function render(container: HTMLElement): void {
  ensurePgInitialized();
  const m = pgMachine!;
  const funcs = m.customFuncs || {};
  const step = pgSim ? pgSim.steps[pgStepIdx] : null;
  const totalSteps = pgSim ? pgSim.steps.length - 1 : 0;

  const selNode = m.nodes.find(n => n.id === pgSelectedNodeId) || null;
  const selEdge = pgSelectedEdgeIdx !== null && m.edges[pgSelectedEdgeIdx] ? m.edges[pgSelectedEdgeIdx] : null;
  const activeTest = pgActiveTestIdx !== null && pgTests[pgActiveTestIdx] ? pgTests[pgActiveTestIdx] : null;

  container.innerHTML = `
    <div class="space-y-4">
      <!-- Top Bar -->
      <div class="p-3.5 sm:p-4 rounded-2xl bg-surface border border-border flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs font-mono font-bold text-cyanx uppercase">${isLabEmbedded ? 'TM Construction Playground' : '06 · TM Playground'}</span>
          ${
            isLabEmbedded
              ? ''
              : `<select id="pg-tpl-sel" class="px-2.5 py-1.5 rounded-xl bg-bg border border-border text-xs font-mono text-ink">
                  ${Object.entries(PLAYGROUND_TEMPLATES)
                    .map(([k, t]) => `<option value="${k}" ${pgTemplate === k ? 'selected' : ''}>${escapeHtml(t.name)}</option>`)
                    .join('')}
                </select>`
          }
        </div>

        <div class="flex flex-wrap items-center gap-1.5 text-xs font-mono">
          <button id="pg-auto-layout" class="btn-press px-3 py-1.5 rounded-full bg-surface2 hover:bg-bg border border-border text-ink">Auto-Layout</button>
          <button id="pg-clear-all" class="btn-press px-3 py-1.5 rounded-full bg-rosex/15 hover:bg-rosex/25 border border-rosex/40 text-rosex font-semibold">Clear</button>
          ${pgUndoSnapshot ? `<button id="pg-undo" class="btn-press px-3 py-1.5 rounded-full bg-amberx/15 hover:bg-amberx/25 border border-amberx/40 text-amberx font-semibold">&#8617; Undo</button>` : ''}
          <button id="pg-toggle-dsl" class="btn-press px-3 py-1.5 rounded-full border transition ${pgShowDsl ? 'bg-invertbg border-invertbg text-invertink' : 'bg-bg hover:bg-surface2 border-border text-muted'}">{ } DSL</button>
        </div>
      </div>

      <!-- Macro Block Palette -->
      <div class="p-3 rounded-2xl bg-surface border border-border flex flex-wrap items-center gap-1.5">
        <span class="text-[11px] font-mono text-muted mr-1">Add Block:</span>
        ${PG_PALETTE.map(
          p => `<button draggable="true" data-pg-spawn="${escapeHtml(p.label)}" title="${escapeHtml(p.desc)}" class="btn-press px-2.5 py-1 rounded-full bg-bg hover:bg-surface2 border border-border hover:border-cyanx font-mono text-xs text-cyanx cursor-grab active:cursor-grabbing transition">+ ${escapeHtml(p.label)}</button>`
        ).join('')}
        ${Object.keys(funcs)
          .map(
            fn => `<button draggable="true" data-pg-spawn="${escapeHtml(fn)}" title="Custom Function: ${escapeHtml(funcs[fn])}" class="btn-press px-2.5 py-1 rounded-full bg-amberx/15 border border-amberx/50 font-mono text-xs text-amberx cursor-grab transition">&#402; ${escapeHtml(fn)}</button>`
          )
          .join('')}
        <button id="pg-add-custom" class="btn-press px-3 py-1 rounded-full bg-surface2 border border-border font-mono text-xs text-ink ml-auto">+ Custom</button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-9 space-y-4">
          <div class="p-3 rounded-2xl bg-surface border border-border">
            <div class="flex flex-col md:flex-row gap-3 items-stretch">
              <!-- Left Tool Dock -->
              <div class="flex flex-wrap md:flex-col gap-1.5 md:w-32 shrink-0 text-xs font-mono">
                <div class="hidden md:block text-[10px] text-muted uppercase tracking-wider px-1 pb-0.5">Tools</div>
                <button id="pg-mode-move" class="btn-press flex-1 md:flex-none px-3 py-2 rounded-xl border text-left flex items-center gap-2 transition ${pgMode === 'move' ? 'bg-invertbg border-invertbg text-invertink font-bold shadow-sm' : 'bg-bg border-border text-muted hover:text-ink hover:border-ink/30'}">
                  <span>&#9995;</span>
                  <span>Move / Edit</span>
                </button>
                <button id="pg-mode-conn" class="btn-press flex-1 md:flex-none px-3 py-2 rounded-xl border text-left flex items-center gap-2 transition ${pgMode === 'connect' ? 'bg-purplex/20 border-purplex text-purplex font-bold shadow-sm' : 'bg-bg border-border text-muted hover:text-ink hover:border-purplex/40'}">
                  <span>&#8599;</span>
                  <span>Connect</span>
                </button>

                <div class="flex md:flex-col gap-1 pt-0 md:pt-2 md:mt-1 md:border-t md:border-border/60">
                  <div class="hidden md:block text-[10px] text-muted uppercase tracking-wider px-1 pb-0.5">Zoom</div>
                  <div class="flex items-center gap-1">
                    <button id="pg-zoom-out" title="Zoom Out" class="btn-press flex-1 py-1.5 px-2 rounded-lg bg-bg hover:bg-surface2 border border-border text-ink font-bold text-center">&minus;</button>
                    <button id="pg-zoom-reset" title="Reset Zoom (100%)" class="btn-press px-2 py-1.5 rounded-lg bg-bg hover:bg-surface2 border border-border text-cyanx text-[11px] font-bold">${Math.round(pgZoom * 100)}%</button>
                    <button id="pg-zoom-in" title="Zoom In" class="btn-press flex-1 py-1.5 px-2 rounded-lg bg-bg hover:bg-surface2 border border-border text-ink font-bold text-center">+</button>
                  </div>
                </div>

                <div class="hidden md:block mt-auto pt-2 border-t border-border/60 text-[10px] text-subtle leading-relaxed px-1">
                  ${pgMode === 'move' ? 'Drag background to pan · Drag nodes to move · Ctrl+Scroll zooms.' : 'Click source, then target node · Drag background to pan.'}
                </div>
              </div>

              <!-- Interactive Canvas Area -->
              <div class="flex-1 min-w-0 space-y-2">
                ${
                  pgMode === 'connect'
                    ? `
                  <div class="p-2.5 rounded-xl bg-purplex/10 border border-purplex/40 space-y-2 text-xs font-mono">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <span class="text-purplex font-semibold">${pgConnectFromId ? `From [${escapeHtml(pgConnectFromId)}] &rarr; Click target node` : 'Click source node, then target node to connect'}</span>
                      ${pgConnectFromId ? `<button id="pg-cancel-conn" class="btn-press px-2.5 py-0.5 rounded-full bg-surface2 text-ink text-[11px]">Cancel</button>` : ''}
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="text-muted text-[11px]">Read:</span>
                      ${['', '#', 'a', 'b', 'c', '0', '1', 'I', 'other']
                        .map(
                          sym => `<button data-pg-sym="${sym}" class="btn-press px-2.5 py-0.5 rounded-full border text-[11px] transition ${pgConnectCond === sym ? 'bg-purplex/25 border-purplex text-purplex font-bold' : 'bg-bg border-border text-muted hover:text-ink'}">${sym === '' ? 'ε (always)' : sym}</button>`
                        )
                        .join('')}
                      <input id="pg-connect-cond" type="text" value="${escapeHtml(pgConnectCond)}" placeholder="custom (e.g. a, b)" class="w-32 px-2.5 py-0.5 rounded-full bg-bg border border-purplex/40 text-[11px] text-ink focus:outline-none" />
                    </div>
                  </div>`
                    : ''
                }

                <div id="pg-canvas-wrap" class="h-[480px] sm:h-[560px] lg:h-[620px] rounded-xl bg-bg border-2 border-border overflow-hidden transition relative">
                  ${
                    m.nodes.length === 0
                      ? `<div class="h-full flex flex-col items-center justify-center px-6 text-center space-y-2"><div class="text-sm font-mono font-bold text-ink">Canvas is Empty</div><p class="text-xs text-muted max-w-md mx-auto">Click or drag any macro block from the bar above to start building your Turing Machine.</p></div>`
                      : renderMachineSVG(m, step ? step.nodeId : null, 'pg', {
                          interactive: true,
                          mode: pgMode,
                          selectedNodeId: pgSelectedNodeId,
                          selectedEdgeIdx: pgSelectedEdgeIdx,
                          connectFromId: pgConnectFromId,
                          activeEdgeIdx: step ? step.edgeIdx : -1,
                          zoom: pgZoom,
                          panX: pgPanX,
                          panY: pgPanY
                        })
                  }
                </div>
              </div>
            </div>
          </div>

          ${
            isLabEmbedded
              ? ''
              : `<div class="p-4 sm:p-5 rounded-2xl bg-surface border border-border space-y-3">
            ${
              activeTest
                ? `<div class="px-3 py-1.5 rounded-xl bg-cyanx/10 border border-cyanx/40 flex items-center justify-between text-xs font-mono">
                    <span class="text-cyanx">&#9654; ${pgSuitePlaying ? 'Auto-Playing Test Suite' : 'Watching Test'} #${pgActiveTestIdx! + 1}: <strong>#${escapeHtml(activeTest.input)}#</strong> (expected <strong>#${escapeHtml(activeTest.expected)}#</strong>)</span>
                    ${pgSuitePlaying ? `<button id="pg-stop-suite" class="px-2 py-0.5 rounded-full bg-rosex/20 text-rosex text-[11px]">Stop</button>` : ''}
                  </div>`
                : ''
            }

            <div class="flex flex-wrap items-center gap-2">
              <span class="font-mono text-xs text-muted">Input: #</span>
              <input id="pg-input" type="text" value="${escapeHtml(pgInput)}" placeholder="e.g. abcc" class="flex-1 min-w-[140px] px-3 py-2 rounded-xl bg-bg border border-border font-mono text-xs text-ink focus:border-cyanx focus:outline-none" />
              <span class="font-mono text-xs text-muted">#</span>
              <button id="pg-play-input" class="btn-press px-4 py-2 rounded-full bg-invertbg text-invertink font-mono text-xs font-bold">&#9654; Play Input</button>
              <select id="pg-speed-sel" class="px-2.5 py-2 rounded-xl bg-bg border border-border font-mono text-xs text-ink">
                <option value="750" ${pgSpeedMs === 750 ? 'selected' : ''}>Slow</option>
                <option value="360" ${pgSpeedMs === 360 ? 'selected' : ''}>Normal</option>
                <option value="140" ${pgSpeedMs === 140 ? 'selected' : ''}>Fast</option>
              </select>
            </div>

            <div id="pg-tape-slot" class="rounded-xl bg-bg border border-border p-3 space-y-1">
              ${renderTapeSlotMarkup()}
            </div>

            ${
              pgSim
                ? `<div class="space-y-2">
                    <input id="pg-scrubber" type="range" min="0" max="${totalSteps}" value="${pgStepIdx}" class="w-full accent-cyanx cursor-pointer h-1.5 bg-surface2 rounded-lg" />
                    <div class="flex flex-wrap items-center gap-1.5">
                      <button id="pg-reset" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border font-mono text-xs text-ink">&#9198; Reset</button>
                      <button id="pg-prev" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border font-mono text-xs text-ink">&larr; Prev</button>
                      <button id="pg-toggle-play" class="btn-press px-4 py-1.5 rounded-full bg-cyanx/15 border border-cyanx/50 text-cyanx font-mono text-xs font-bold">${pgTimer !== undefined ? '&#9208; Pause' : '&#9654; Play'}</button>
                      <button id="pg-next" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border font-mono text-xs text-ink">Next &rarr;</button>
                      <button id="pg-end" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border font-mono text-xs text-ink">End &#9197;</button>
                    </div>
                  </div>`
                : ''
            }

            <div id="pg-verdict-slot">${renderVerdictMarkup()}</div>
          </div>`
          }
        </div>

        <div class="lg:col-span-3 space-y-4">
          <div class="p-4 rounded-2xl bg-surface border border-border space-y-3">
            <div class="text-xs font-mono font-bold text-amberx uppercase">
              ${selNode ? 'Edit Node' : selEdge ? 'Edit Arrow' : 'Quick Guide'}
            </div>
            ${
              selNode
                ? `<div class="space-y-2.5 text-xs font-mono">
                    <div class="flex items-center justify-between">
                      <span class="text-muted">ID: <strong class="text-ink">${escapeHtml(selNode.id)}</strong></span>
                      <button id="pg-del-node" class="btn-press px-2.5 py-0.5 rounded-full bg-rosex/15 border border-rosex/40 text-rosex text-[11px]">Delete</button>
                    </div>
                    <div>
                      <label class="block text-[11px] text-muted mb-1">Macro / Function Text</label>
                      <input id="pg-edit-label" type="text" value="${escapeHtml(selNode.label)}" class="w-full px-2.5 py-1.5 rounded-xl bg-bg border border-border focus:border-amberx focus:outline-none text-ink" />
                    </div>
                    <div class="flex flex-wrap gap-1">
                      ${['L_#', 'R_#', 'L', 'R', 'E', 'E (N) R', '(Y)', '(N)', ...Object.keys(funcs)]
                        .map(tok => `<button data-pg-tok="${escapeHtml(tok)}" class="btn-press px-2 py-0.5 rounded-full bg-bg hover:bg-surface2 border border-border text-[10px] text-cyanx">+${escapeHtml(tok)}</button>`)
                        .join('')}
                    </div>
                    <div class="flex items-center justify-between pt-1">
                      <label class="flex items-center gap-1.5 text-ink cursor-pointer">
                        <input id="pg-edit-start" type="checkbox" ${selNode.start ? 'checked' : ''} class="accent-cyanx" />
                        Start (&gt;)
                      </label>
                      <button id="pg-save-node" class="btn-press px-4 py-1.5 rounded-full bg-invertbg text-invertink font-bold">Save</button>
                    </div>
                  </div>`
                : selEdge
                  ? `<div class="space-y-2.5 text-xs font-mono">
                      <div class="flex items-center justify-between">
                        <span class="text-muted">Arrow: <strong class="text-ink">${escapeHtml(selEdge.from)} &rarr; ${escapeHtml(selEdge.to)}</strong></span>
                        <button id="pg-del-edge" class="btn-press px-2.5 py-0.5 rounded-full bg-rosex/15 border border-rosex/40 text-rosex text-[11px]">Delete</button>
                      </div>
                      <div>
                        <label class="block text-[11px] text-muted mb-1">Read Symbols (blank = ε)</label>
                        <input id="pg-edit-edge-cond" type="text" value="${escapeHtml(selEdge.on === 'OTHER' ? 'other' : Array.isArray(selEdge.on) ? selEdge.on.join(', ') : '')}" class="w-full px-2.5 py-1.5 rounded-xl bg-bg border border-border focus:border-amberx focus:outline-none text-ink" />
                      </div>
                      <div class="flex justify-end">
                        <button id="pg-save-edge" class="btn-press px-4 py-1.5 rounded-full bg-invertbg text-invertink font-bold">Save</button>
                      </div>
                    </div>`
                  : `<ol class="text-xs text-muted space-y-1.5 list-decimal list-inside">
                      <li><strong class="text-ink">Add blocks</strong> from the top bar (click or drag).</li>
                      <li>Switch to <strong class="text-purplex">Connect</strong> to link nodes with symbols.</li>
                      <li>Click any node/arrow to edit text, then hit <strong class="text-cyanx">&#9654; Play</strong>.</li>
                    </ol>`
            }
          </div>

          ${
            isLabEmbedded
              ? ''
              : `<div class="p-4 rounded-2xl bg-surface border border-border space-y-3">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-mono font-bold text-mint uppercase">Test Cases</span>
              <div class="flex items-center gap-1.5">
                <button id="pg-check-tests" class="btn-press px-2.5 py-1 rounded-full bg-mint/15 border border-mint/40 text-mint font-mono text-[11px] font-semibold">&#10003; Check</button>
                <button id="pg-play-tests" class="btn-press px-2.5 py-1 rounded-full bg-cyanx/15 border border-cyanx/40 text-cyanx font-mono text-[11px] font-bold">&#9654; Play All</button>
              </div>
            </div>

            <div class="space-y-1.5 max-h-48 overflow-y-auto">
              ${
                pgTests.length
                  ? pgTests
                      .map((t, idx) => {
                        const isActive = pgActiveTestIdx === idx;
                        const badge =
                          t.status === 'pass'
                            ? '<span class="text-mint font-bold">&#10003;</span>'
                            : t.status === 'fail'
                              ? `<span class="text-rosex font-bold" title="Got #${escapeHtml(t.actual || '')}#">&#10007;</span>`
                              : '<span class="text-subtle">&bull;</span>';
                        return `
                    <div class="px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 text-[11px] font-mono transition ${isActive ? 'bg-cyanx/10 border-cyanx/60' : 'bg-bg border-border'}">
                      <div class="flex items-center gap-1.5 truncate">
                        ${badge}
                        <span class="text-ink">#${escapeHtml(t.input)}#</span>
                        <span class="text-subtle">&rarr;</span>
                        <span class="text-cyanx">#${escapeHtml(t.expected)}#</span>
                      </div>
                      <div class="flex items-center gap-1 shrink-0">
                        <button data-pg-watch="${idx}" class="btn-press px-2 py-0.5 rounded-full bg-cyanx/15 border border-cyanx/40 text-cyanx text-[10px] font-bold">&#9654; Watch</button>
                        <button data-pg-deltest="${idx}" class="px-1 text-muted hover:text-rosex">&times;</button>
                      </div>
                    </div>`;
                      })
                      .join('')
                  : '<div class="text-[11px] font-mono text-muted">No test cases yet. Add one below!</div>'
              }
            </div>

            <div class="flex items-center gap-1.5 text-xs font-mono">
              <input id="pg-new-test-in" type="text" placeholder="Input (e.g. abc)" class="w-1/2 px-2.5 py-1.5 rounded-xl bg-bg border border-border text-[11px] text-ink focus:border-mint focus:outline-none" />
              <input id="pg-new-test-exp" type="text" placeholder="Exp (Y/N)" class="w-1/3 px-2.5 py-1.5 rounded-xl bg-bg border border-border text-[11px] text-ink focus:border-mint focus:outline-none" />
              <button id="pg-add-test" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border text-mint font-bold text-[11px]">+</button>
            </div>
          </div>`
          }

          <div class="p-4 rounded-2xl bg-surface border border-border space-y-3">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-mono font-bold text-amberx uppercase">Custom Function Builder (${Object.keys(funcs).length})</span>
              <span class="text-[10px] font-mono text-muted">1-click macro reuse</span>
            </div>

            <!-- 1-Click Starter Recipes -->
            <div class="space-y-1">
              <div class="text-[10px] font-mono text-muted">Quick Recipes (click to add):</div>
              <div class="flex flex-wrap gap-1">
                ${FN_RECIPES.map(
                  r => `<button data-pg-recipe-name="${escapeHtml(r.name)}" data-pg-recipe-body="${escapeHtml(r.body)}" title="${escapeHtml(r.name)} = ${escapeHtml(r.body)}" class="btn-press px-2 py-1 rounded-full bg-bg hover:bg-surface2 border border-border text-[10px] font-mono text-amberx">+ ${escapeHtml(r.name)}</button>`
                ).join('')}
              </div>
            </div>

            <!-- Name & Visual Macro Sequence -->
            <div class="space-y-2 text-xs font-mono">
              <div class="flex gap-1.5">
                <input id="pg-fn-name" type="text" value="${escapeHtml(pgFnNameDraft)}" placeholder="Name (e.g. ACC)" class="w-1/3 px-2.5 py-1.5 rounded-xl bg-bg border border-border focus:border-mint focus:outline-none text-ink text-[11px]" />
                <input id="pg-fn-body" type="text" value="${escapeHtml(pgFnBodyDraft)}" placeholder="Click tokens below or type..." class="flex-1 px-2.5 py-1.5 rounded-xl bg-bg border border-border focus:border-mint focus:outline-none text-ink text-[11px]" />
              </div>

              <!-- Clickable Macro Token Chips -->
              <div class="flex flex-wrap gap-1">
                ${FN_TOKENS.map(
                  tok => `<button data-pg-fntok="${escapeHtml(tok)}" class="btn-press px-2 py-0.5 rounded-full bg-bg hover:bg-surface2 border border-border text-[10px] text-cyanx">+${escapeHtml(tok)}</button>`
                ).join('')}
              </div>

              <div class="flex items-center gap-1.5">
                <button id="pg-add-fn" class="btn-press flex-1 py-1.5 rounded-full bg-invertbg text-invertink font-bold text-[11px]">Define Function</button>
                <button id="pg-clear-fn" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border text-muted hover:text-ink text-[11px]">Clear</button>
              </div>
            </div>

            <!-- Defined Functions List -->
            <div class="space-y-1.5 max-h-36 overflow-y-auto">
              ${
                Object.keys(funcs).length
                  ? Object.entries(funcs)
                      .map(
                        ([k, v]) => `
                      <div class="px-2.5 py-1.5 rounded-xl bg-bg border border-border flex items-center justify-between gap-2 text-[11px] font-mono">
                        <div class="truncate"><span class="text-amberx font-bold">${escapeHtml(k)}</span> = <span class="text-ink">${escapeHtml(v)}</span></div>
                        <div class="flex items-center gap-1 shrink-0">
                          <button data-pg-spawnfn="${escapeHtml(k)}" class="btn-press px-2 py-0.5 rounded-full bg-mint/15 border border-mint/40 text-mint text-[10px] font-bold">+ Spawn</button>
                          <button data-pg-delfn="${escapeHtml(k)}" class="px-1 text-muted hover:text-rosex">&times;</button>
                        </div>
                      </div>`
                      )
                      .join('')
                  : '<div class="text-[11px] font-mono text-muted">No custom functions yet. Click a recipe or build one above!</div>'
              }
            </div>
          </div>

          ${
            pgShowDsl
              ? `<div class="p-4 rounded-2xl bg-surface border border-border space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-mono font-bold text-cyanx uppercase">Advanced DSL</span>
                    <button id="pg-apply-dsl" class="btn-press px-3 py-1 rounded-full bg-invertbg text-invertink font-mono text-[11px] font-bold">Apply DSL</button>
                  </div>
                  <textarea id="pg-dsl" rows="10" spellcheck="false" class="w-full p-2.5 rounded-xl bg-bg border border-border focus:border-cyanx focus:outline-none font-mono text-[11px] text-ink leading-relaxed">${escapeHtml(pgDsl)}</textarea>
                  ${pgErrors.length ? `<div class="p-2 rounded-xl bg-rosex/10 border border-rosex/40 text-rosex font-mono text-[11px]">${pgErrors.map(e => `<div>${escapeHtml(e)}</div>`).join('')}</div>` : ''}
                </div>`
              : ''
          }
        </div>
      </div>
    </div>
  `;

  bindEvents(container);
}

function bindCanvasEvents(container: HTMLElement): void {
  const m = pgMachine!;
  const svgEl = document.getElementById('pg-svg') as SVGSVGElement | null;
  if (!svgEl) return;

  const startPan = (e: PointerEvent, bgEl?: SVGGElement) => {
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origPanX = pgPanX;
    const origPanY = pgPanY;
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
      pgPanX = Math.round(origPanX - dxPx * scaleX);
      pgPanY = Math.round(origPanY - dyPx * scaleY);
      applyPgViewBox();
    };

    const onPanUp = () => {
      window.removeEventListener('pointermove', onPanMove);
      window.removeEventListener('pointerup', onPanUp);
      if (bgEl) bgEl.style.cursor = 'grab';
      if (!moved && (pgSelectedNodeId || pgSelectedEdgeIdx !== null || pgConnectFromId)) {
        pgSelectedNodeId = null;
        pgSelectedEdgeIdx = null;
        pgConnectFromId = null;
        render(container);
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

  svgEl.querySelectorAll<SVGGElement>('[data-pg-bg]').forEach(bg => {
    bg.addEventListener('pointerdown', e => {
      if (e.button !== 0 && e.button !== 1) return;
      e.stopPropagation();
      startPan(e, bg);
    });
  });

  svgEl.querySelectorAll<SVGGElement>('[data-pg-edge]').forEach(eg => {
    eg.addEventListener('click', e => {
      e.stopPropagation();
      pgSelectedEdgeIdx = parseInt(eg.dataset.pgEdge!, 10);
      pgSelectedNodeId = null;
      pgConnectFromId = null;
      render(container);
    });
  });

  svgEl.querySelectorAll<SVGGElement>('[data-pg-node]').forEach(ng => {
    const nodeId = ng.dataset.pgNode!;
    ng.addEventListener('dblclick', () => {
      pgSelectedNodeId = nodeId;
      pgSelectedEdgeIdx = null;
      render(container);
      window.setTimeout(() => {
        const el = document.getElementById('pg-edit-label') as HTMLInputElement | null;
        if (el) {
          el.focus();
          el.select();
        }
      }, 20);
    });

    ng.addEventListener('pointerdown', e => {
      e.stopPropagation();
      if (pgMode === 'connect') {
        if (!pgConnectFromId) {
          pgConnectFromId = nodeId;
          pgSelectedNodeId = nodeId;
          pgSelectedEdgeIdx = null;
          render(container);
        } else {
          const from = pgConnectFromId;
          const to = nodeId;
          const cond = pgConnectCond.trim();
          let on: string | string[] = '';
          let label = '';
          let color: TMColor = 'sky';
          if (cond) {
            if (cond.toLowerCase() === 'other') {
              on = 'OTHER';
              label = 'other';
              color = 'rose';
            } else {
              const syms = cond.split(',').map(s => s.trim()).filter(Boolean);
              on = syms;
              label = syms.join(', ');
              if (syms.includes('#')) color = 'emerald';
            }
          }
          m.edges.push({
            from,
            to,
            on,
            label,
            color: from === to ? 'amber' : color,
            route: from === to ? 'self-top' : undefined
          });
          pgConnectFromId = null;
          pgSelectedEdgeIdx = m.edges.length - 1;
          pgSelectedNodeId = null;
          syncPgMachineAndRun(container, true);
          showToast(`Connected ${from} -> ${to}${label ? ` (${label})` : ''}`);
        }
        return;
      }

      const node = m.nodes.find(n => n.id === nodeId);
      if (!node) return;
      const startPt = clientToSvgPoint(svgEl, e.clientX, e.clientY);
      const offsetX = node.x - startPt.x;
      const offsetY = node.y - startPt.y;
      let moved = false;
      pgSelectedNodeId = nodeId;
      pgSelectedEdgeIdx = null;

      const onMove = (ev: PointerEvent) => {
        const curSvg = document.getElementById('pg-svg') as SVGSVGElement | null;
        if (!curSvg) return;
        const pt = clientToSvgPoint(curSvg, ev.clientX, ev.clientY);
        node.x = Math.round(pt.x + offsetX);
        node.y = Math.round(pt.y + offsetY);
        moved = true;
        const wrap = document.getElementById('pg-canvas-wrap');
        if (wrap) {
          const step = pgSim ? pgSim.steps[pgStepIdx] : null;
          wrap.innerHTML = renderMachineSVG(m, step ? step.nodeId : null, 'pg', {
            interactive: true,
            mode: pgMode,
            selectedNodeId: pgSelectedNodeId,
            selectedEdgeIdx: pgSelectedEdgeIdx,
            connectFromId: pgConnectFromId,
            zoom: pgZoom,
            panX: pgPanX,
            panY: pgPanY
          });
        }
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        if (moved) pgDsl = serializePlaygroundDSL(m);
        render(container);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  });
}

function bindEvents(container: HTMLElement): void {
  const m = pgMachine!;

  document.getElementById('pg-tpl-sel')?.addEventListener('change', e => {
    stopPgPlayback();
    pgTemplate = (e.target as HTMLSelectElement).value;
    const tpl = PLAYGROUND_TEMPLATES[pgTemplate];
    pgDsl = tpl.dsl;
    pgInput = tpl.input;
    pgTests = tpl.tests.map(t => ({ ...t, status: null, actual: null }));
    pgActiveTestIdx = null;
    pgUndoSnapshot = null;
    const parsed = parsePlaygroundDSL(pgDsl);
    pgMachine = parsed.machine;
    pgErrors = parsed.errors;
    pgSelectedNodeId = null;
    pgSelectedEdgeIdx = null;
    pgConnectFromId = null;
    pgSim = pgMachine.nodes.length ? simulateMachine(pgMachine, pgInput) : null;
    pgStepIdx = 0;
    render(container);
  });

  document.getElementById('pg-mode-move')?.addEventListener('click', () => {
    pgMode = 'move';
    pgConnectFromId = null;
    render(container);
  });
  document.getElementById('pg-mode-conn')?.addEventListener('click', () => {
    pgMode = 'connect';
    pgConnectFromId = null;
    render(container);
  });
  document.getElementById('pg-auto-layout')?.addEventListener('click', () => {
    const cols = 4;
    m.nodes.forEach((n, i) => {
      n.x = 110 + (i % cols) * 200;
      n.y = 110 + Math.floor(i / cols) * 145;
    });
    syncPgMachineAndRun(container, true);
  });
  document.getElementById('pg-clear-all')?.addEventListener('click', () => {
    stopPgPlayback();
    if (m.nodes.length > 0 || m.edges.length > 0) {
      pgUndoSnapshot = JSON.stringify({ nodes: m.nodes, edges: m.edges, customFuncs: m.customFuncs || {} });
    }
    m.nodes = [];
    m.edges = [];
    pgSelectedNodeId = null;
    pgSelectedEdgeIdx = null;
    pgConnectFromId = null;
    pgActiveTestIdx = null;
    pgSim = null;
    pgStepIdx = 0;
    pgDsl = serializePlaygroundDSL(m);
    render(container);
    showToast('Canvas cleared! Click Undo to restore or add blocks above.');
  });
  document.getElementById('pg-undo')?.addEventListener('click', () => {
    if (!pgUndoSnapshot) return;
    const data = JSON.parse(pgUndoSnapshot);
    m.nodes = data.nodes || [];
    m.edges = data.edges || [];
    m.customFuncs = data.customFuncs || {};
    pgUndoSnapshot = null;
    syncPgMachineAndRun(container, true);
    showToast('Restored cleared machine.');
  });
  document.getElementById('pg-toggle-dsl')?.addEventListener('click', () => {
    pgShowDsl = !pgShowDsl;
    render(container);
  });

  const spawnNode = (label: string, x: number | null = null, y: number | null = null) => {
    let num = m.nodes.length + 1;
    while (m.nodes.some(n => n.id === `n${num}`)) num++;
    const id = `n${num}`;
    m.nodes.push({
      id,
      label,
      x: x !== null ? x : 140 + (m.nodes.length % 4) * 170,
      y: y !== null ? y : 120 + Math.floor(m.nodes.length / 4) * 120,
      start: m.nodes.length === 0,
      variant: inferNodeVariant(label, m.customFuncs || {})
    });
    pgSelectedNodeId = id;
    pgSelectedEdgeIdx = null;
    syncPgMachineAndRun(container, true);
  };

  container.querySelectorAll<HTMLButtonElement>('[data-pg-spawn]').forEach(btn => {
    btn.addEventListener('click', () => spawnNode(btn.dataset.pgSpawn!));
    btn.addEventListener('dragstart', e => {
      e.dataTransfer?.setData('text/plain', btn.dataset.pgSpawn!);
    });
  });

  document.getElementById('pg-add-custom')?.addEventListener('click', () => {
    spawnNode('R');
    window.setTimeout(() => {
      const el = document.getElementById('pg-edit-label') as HTMLInputElement | null;
      if (el) {
        el.focus();
        el.select();
      }
    }, 20);
  });

  const canvasWrap = document.getElementById('pg-canvas-wrap');
  const setZoom = (next: number) => {
    pgZoom = Math.round(Math.max(0.5, Math.min(2.25, next)) * 100) / 100;
    const resetBtn = document.getElementById('pg-zoom-reset');
    if (resetBtn) resetBtn.textContent = `${Math.round(pgZoom * 100)}%`;
    if (!applyPgViewBox()) updatePgSimUI(container);
  };
  document.getElementById('pg-zoom-in')?.addEventListener('click', () => setZoom(pgZoom + 0.15));
  document.getElementById('pg-zoom-out')?.addEventListener('click', () => setZoom(pgZoom - 0.15));
  document.getElementById('pg-zoom-reset')?.addEventListener('click', () => {
    pgPanX = 0;
    pgPanY = 0;
    setZoom(1);
  });
  canvasWrap?.addEventListener(
    'wheel',
    e => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        setZoom(pgZoom + (e.deltaY < 0 ? 0.12 : -0.12));
      } else if (pgZoom > 1 || e.shiftKey || Math.abs(e.deltaX) > 0) {
        e.preventDefault();
        pgPanX = Math.round(pgPanX + (e.shiftKey && e.deltaX === 0 ? e.deltaY : e.deltaX) / pgZoom);
        pgPanY = Math.round(pgPanY + (e.shiftKey ? 0 : e.deltaY) / pgZoom);
        applyPgViewBox();
      }
    },
    { passive: false }
  );

  canvasWrap?.addEventListener('dragover', e => {
    e.preventDefault();
    canvasWrap.classList.add('border-cyanx');
  });
  canvasWrap?.addEventListener('dragleave', () => {
    canvasWrap.classList.remove('border-cyanx');
  });
  canvasWrap?.addEventListener('drop', e => {
    e.preventDefault();
    canvasWrap.classList.remove('border-cyanx');
    const label = e.dataTransfer?.getData('text/plain');
    if (!label) return;
    const svg = document.getElementById('pg-svg') as SVGSVGElement | null;
    const pos = svg ? clientToSvgPoint(svg, e.clientX, e.clientY) : { x: 200, y: 180 };
    spawnNode(label, pos.x, pos.y);
  });

  document.getElementById('pg-cancel-conn')?.addEventListener('click', () => {
    pgConnectFromId = null;
    render(container);
  });
  container.querySelectorAll<HTMLButtonElement>('[data-pg-sym]').forEach(b =>
    b.addEventListener('click', () => {
      pgConnectCond = b.dataset.pgSym!;
      render(container);
    })
  );
  document.getElementById('pg-connect-cond')?.addEventListener('input', e => {
    pgConnectCond = (e.target as HTMLInputElement).value;
  });

  bindCanvasEvents(container);

  const saveNode = () => {
    const node = m.nodes.find(n => n.id === pgSelectedNodeId);
    if (!node) return;
    const labelEl = document.getElementById('pg-edit-label') as HTMLInputElement | null;
    const startEl = document.getElementById('pg-edit-start') as HTMLInputElement | null;
    if (labelEl && labelEl.value.trim()) node.label = labelEl.value.trim();
    if (startEl && startEl.checked) {
      m.nodes.forEach(n => (n.start = n.id === node.id));
    }
    syncPgMachineAndRun(container, true);
  };
  document.getElementById('pg-save-node')?.addEventListener('click', saveNode);
  document.getElementById('pg-edit-label')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') saveNode();
  });
  document.getElementById('pg-edit-start')?.addEventListener('change', saveNode);
  document.getElementById('pg-del-node')?.addEventListener('click', () => {
    m.nodes = m.nodes.filter(n => n.id !== pgSelectedNodeId);
    m.edges = m.edges.filter(e => e.from !== pgSelectedNodeId && e.to !== pgSelectedNodeId);
    if (m.nodes.length && !m.nodes.some(n => n.start)) m.nodes[0].start = true;
    pgSelectedNodeId = null;
    syncPgMachineAndRun(container, true);
  });
  container.querySelectorAll<HTMLButtonElement>('[data-pg-tok]').forEach(b =>
    b.addEventListener('click', () => {
      const el = document.getElementById('pg-edit-label') as HTMLInputElement | null;
      if (!el) return;
      el.value = (el.value.trim() ? `${el.value.trim()} ` : '') + b.dataset.pgTok!;
      el.focus();
    })
  );

  const saveEdge = () => {
    const edge = pgSelectedEdgeIdx !== null ? m.edges[pgSelectedEdgeIdx] : null;
    if (!edge) return;
    const el = document.getElementById('pg-edit-edge-cond') as HTMLInputElement | null;
    const cond = el ? el.value.trim() : '';
    if (!cond) {
      edge.on = '';
      edge.label = '';
      edge.color = edge.from === edge.to ? 'amber' : 'sky';
    } else if (cond.toLowerCase() === 'other') {
      edge.on = 'OTHER';
      edge.label = 'other';
      edge.color = 'rose';
    } else {
      const syms = cond.split(',').map(s => s.trim()).filter(Boolean);
      edge.on = syms;
      edge.label = syms.join(', ');
      edge.color = syms.includes('#') ? 'emerald' : 'sky';
    }
    syncPgMachineAndRun(container, true);
  };
  document.getElementById('pg-save-edge')?.addEventListener('click', saveEdge);
  document.getElementById('pg-edit-edge-cond')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') saveEdge();
  });
  document.getElementById('pg-del-edge')?.addEventListener('click', () => {
    if (pgSelectedEdgeIdx !== null) m.edges.splice(pgSelectedEdgeIdx, 1);
    pgSelectedEdgeIdx = null;
    syncPgMachineAndRun(container, true);
  });

  const startPlaybackLoop = (onComplete?: () => void) => {
    if (pgTimer !== undefined) window.clearInterval(pgTimer);
    pgTimer = window.setInterval(() => {
      if (!pgSim || pgStepIdx >= pgSim.steps.length - 1) {
        window.clearInterval(pgTimer);
        pgTimer = undefined;
        render(container);
        if (onComplete) onComplete();
      } else {
        pgStepIdx++;
        updatePgSimUI(container);
      }
    }, pgSpeedMs);
    updatePgSimUI(container);
  };

  const playInput = () => {
    stopPgPlayback();
    const el = document.getElementById('pg-input') as HTMLInputElement | null;
    if (el) pgInput = el.value;
    pgActiveTestIdx = null;
    pgSim = m.nodes.length ? simulateMachine(m, pgInput) : null;
    pgStepIdx = 0;
    render(container);
    if (pgSim && pgSim.steps.length > 1) startPlaybackLoop();
  };

  document.getElementById('pg-input')?.addEventListener('input', e => {
    pgInput = (e.target as HTMLInputElement).value;
  });
  document.getElementById('pg-play-input')?.addEventListener('click', playInput);
  document.getElementById('pg-input')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') playInput();
  });
  document.getElementById('pg-speed-sel')?.addEventListener('change', e => {
    pgSpeedMs = parseInt((e.target as HTMLSelectElement).value, 10) || 360;
    if (pgTimer !== undefined) {
      const wasSuite = pgSuitePlaying;
      window.clearInterval(pgTimer);
      pgTimer = undefined;
      pgSuitePlaying = wasSuite;
      startPlaybackLoop();
    }
  });

  document.getElementById('pg-scrubber')?.addEventListener('input', e => {
    stopPgPlayback();
    pgStepIdx = parseInt((e.target as HTMLInputElement).value, 10);
    updatePgSimUI(container);
  });
  document.getElementById('pg-reset')?.addEventListener('click', () => {
    stopPgPlayback();
    pgStepIdx = 0;
    updatePgSimUI(container);
  });
  document.getElementById('pg-prev')?.addEventListener('click', () => {
    stopPgPlayback();
    if (pgStepIdx > 0) pgStepIdx--;
    updatePgSimUI(container);
  });
  document.getElementById('pg-next')?.addEventListener('click', () => {
    stopPgPlayback();
    if (pgSim && pgStepIdx < pgSim.steps.length - 1) pgStepIdx++;
    updatePgSimUI(container);
  });
  document.getElementById('pg-end')?.addEventListener('click', () => {
    stopPgPlayback();
    if (pgSim) pgStepIdx = pgSim.steps.length - 1;
    updatePgSimUI(container);
  });
  document.getElementById('pg-toggle-play')?.addEventListener('click', () => {
    if (pgTimer !== undefined) {
      stopPgPlayback();
      updatePgSimUI(container);
      return;
    }
    if (!pgSim) return;
    if (pgStepIdx >= pgSim.steps.length - 1) pgStepIdx = 0;
    startPlaybackLoop();
  });

  const playTest = (idx: number, onDone?: () => void) => {
    const test = pgTests[idx];
    if (!test || !m.nodes.length) {
      showToast('Add nodes first before playing tests.');
      return;
    }
    if (!onDone) stopPgPlayback();
    pgActiveTestIdx = idx;
    pgInput = test.input;
    pgSim = simulateMachine(m, test.input);
    pgStepIdx = 0;
    const ok = !pgSim.error && pgSim.finalSummary?.output === test.expected && pgSim.finalSummary?.leftmostOk;
    test.status = ok ? 'pass' : 'fail';
    test.actual = pgSim.finalSummary ? pgSim.finalSummary.output : 'ERR';
    render(container);
    startPlaybackLoop(onDone);
  };

  container.querySelectorAll<HTMLButtonElement>('[data-pg-watch]').forEach(b =>
    b.addEventListener('click', () => playTest(parseInt(b.dataset.pgWatch!, 10)))
  );
  container.querySelectorAll<HTMLButtonElement>('[data-pg-deltest]').forEach(b =>
    b.addEventListener('click', () => {
      const idx = parseInt(b.dataset.pgDeltest!, 10);
      pgTests.splice(idx, 1);
      if (pgActiveTestIdx === idx) pgActiveTestIdx = null;
      render(container);
    })
  );
  document.getElementById('pg-check-tests')?.addEventListener('click', () => {
    if (!m.nodes.length) {
      showToast('Add nodes first.');
      return;
    }
    let pass = 0;
    pgTests.forEach(t => {
      const r = simulateMachine(m, t.input);
      const ok = !r.error && r.finalSummary?.output === t.expected && r.finalSummary?.leftmostOk;
      t.status = ok ? 'pass' : 'fail';
      t.actual = r.finalSummary ? r.finalSummary.output : 'ERR';
      if (ok) pass++;
    });
    render(container);
    showToast(`Playground Tests: ${pass}/${pgTests.length} passed (+ Leftmost Rule)`);
  });
  document.getElementById('pg-play-tests')?.addEventListener('click', () => {
    if (!m.nodes.length) {
      showToast('Add nodes first.');
      return;
    }
    if (!pgTests.length) {
      showToast('Add at least one test case first.');
      return;
    }
    stopPgPlayback();
    pgSuitePlaying = true;
    const runNext = (idx: number) => {
      if (!pgSuitePlaying || idx >= pgTests.length) {
        pgSuitePlaying = false;
        render(container);
        const pass = pgTests.filter(t => t.status === 'pass').length;
        showToast(`Visual Test Suite Complete: ${pass}/${pgTests.length} passed!`);
        return;
      }
      playTest(idx, () => {
        if (!pgSuitePlaying) return;
        pgSuitePauseTimer = window.setTimeout(() => runNext(idx + 1), 900);
      });
    };
    runNext(0);
  });
  document.getElementById('pg-stop-suite')?.addEventListener('click', () => {
    stopPgPlayback();
    render(container);
  });

  const addTest = () => {
    const inEl = document.getElementById('pg-new-test-in') as HTMLInputElement | null;
    const expEl = document.getElementById('pg-new-test-exp') as HTMLInputElement | null;
    pgTests.push({ input: inEl?.value.trim() || '', expected: expEl?.value.trim() || '', status: null, actual: null });
    render(container);
  };
  document.getElementById('pg-add-test')?.addEventListener('click', addTest);
  document.getElementById('pg-new-test-exp')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') addTest();
  });

  const addFn = () => {
    const nameEl = document.getElementById('pg-fn-name') as HTMLInputElement | null;
    const bodyEl = document.getElementById('pg-fn-body') as HTMLInputElement | null;
    const name = nameEl?.value.trim() || '';
    const body = bodyEl?.value.trim() || '';
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
      showToast('Function name must start with a letter (e.g. SUB2, ACC).');
      return;
    }
    if (!body) {
      showToast('Enter macro body (e.g. R_# E (Y) R).');
      return;
    }
    if (!m.customFuncs) m.customFuncs = {};
    m.customFuncs[name] = body;
    pgFnNameDraft = '';
    pgFnBodyDraft = '';
    syncPgMachineAndRun(container, true);
    showToast(`Defined function ${name} = ${body}`);
  };
  document.getElementById('pg-fn-name')?.addEventListener('input', e => {
    pgFnNameDraft = (e.target as HTMLInputElement).value;
  });
  document.getElementById('pg-fn-body')?.addEventListener('input', e => {
    pgFnBodyDraft = (e.target as HTMLInputElement).value;
  });
  document.getElementById('pg-add-fn')?.addEventListener('click', addFn);
  document.getElementById('pg-fn-body')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') addFn();
  });
  document.getElementById('pg-clear-fn')?.addEventListener('click', () => {
    pgFnNameDraft = '';
    pgFnBodyDraft = '';
    render(container);
  });
  container.querySelectorAll<HTMLButtonElement>('[data-pg-fntok]').forEach(b =>
    b.addEventListener('click', () => {
      const el = document.getElementById('pg-fn-body') as HTMLInputElement | null;
      const cur = (el?.value ?? pgFnBodyDraft).trim();
      pgFnBodyDraft = (cur ? `${cur} ` : '') + b.dataset.pgFntok!;
      if (el) {
        el.value = pgFnBodyDraft;
        el.focus();
      }
    })
  );
  container.querySelectorAll<HTMLButtonElement>('[data-pg-recipe-name]').forEach(b =>
    b.addEventListener('click', () => {
      const name = b.dataset.pgRecipeName!;
      const body = b.dataset.pgRecipeBody!;
      if (!m.customFuncs) m.customFuncs = {};
      m.customFuncs[name] = body;
      syncPgMachineAndRun(container, true);
      showToast(`Added recipe ${name} = ${body}`);
    })
  );
  container.querySelectorAll<HTMLButtonElement>('[data-pg-spawnfn]').forEach(b =>
    b.addEventListener('click', () => spawnNode(b.dataset.pgSpawnfn!))
  );
  container.querySelectorAll<HTMLButtonElement>('[data-pg-delfn]').forEach(b =>
    b.addEventListener('click', () => {
      if (m.customFuncs) {
        delete m.customFuncs[b.dataset.pgDelfn!];
        syncPgMachineAndRun(container, true);
      }
    })
  );

  document.getElementById('pg-apply-dsl')?.addEventListener('click', () => {
    stopPgPlayback();
    const dslEl = document.getElementById('pg-dsl') as HTMLTextAreaElement | null;
    if (dslEl) pgDsl = dslEl.value;
    const parsed = parsePlaygroundDSL(pgDsl);
    pgMachine = parsed.machine;
    pgErrors = parsed.errors;
    pgSim = pgMachine.nodes.length ? simulateMachine(pgMachine, pgInput) : null;
    pgStepIdx = 0;
    render(container);
  });
}
