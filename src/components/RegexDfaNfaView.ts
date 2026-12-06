import { DFA_EXAMPLES, DFA_PLAYBOOK, NFA_EXAMPLES, REGEX_PATTERNS, REGEX_PLAYBOOK } from '../data/regexDfaNfaData';
import { simulateFA } from '../engines/faSimulator';
import { CompiledRegex } from '../engines/regexEngine';
import { renderFiniteAutomatonSVG } from '../renderers/svgFiniteAutomata';
import type { DifficultyFilter } from '../types/common';
import type { FAExample } from '../types/finiteAutomata';
import { escapeHtml } from '../utils/dom';
import { diffBadgeClass, diffTextClass } from '../utils/notation';

type FASubTab = 'regex' | 'dfa' | 'nfa';

let subTab: FASubTab = 'regex';
let diffFilter: DifficultyFilter = 'all';
let selectedDfaId = DFA_EXAMPLES[0].id;
let selectedNfaId = NFA_EXAMPLES[0].id;
let faInput = DFA_EXAMPLES[0].presets[0].value;
let faStepIdx = 0;
let faPlayTimer: number | undefined;
let pbIdx = 0;
let rxPbIdx = 0;

let rxPattern = '(a+b)*abb';
let rxTests = 'abb, aabb, babb, e, ab, abba';

export function mountRegexDfaNfaView(container: HTMLElement): void {
  render(container);
}

function getActiveList(): FAExample[] {
  const src = subTab === 'dfa' ? DFA_EXAMPLES : NFA_EXAMPLES;
  return src.filter(e => diffFilter === 'all' || e.diff === diffFilter);
}

function getCurrentExample(): FAExample {
  const list = getActiveList();
  const targetId = subTab === 'dfa' ? selectedDfaId : selectedNfaId;
  const found =
    list.find(e => e.id === targetId) ||
    list[0] ||
    (subTab === 'dfa' ? DFA_EXAMPLES[0] : NFA_EXAMPLES[0]);
  if (subTab === 'dfa') selectedDfaId = found.id;
  else selectedNfaId = found.id;
  return found;
}

function stopFaTimer(): void {
  if (faPlayTimer !== undefined) {
    window.clearInterval(faPlayTimer);
    faPlayTimer = undefined;
  }
}

function render(container: HTMLElement): void {
  const subTabsHtml = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface border border-border rounded-2xl p-4 sm:p-5">
      <div>
        <span class="mono text-[11px] font-semibold uppercase tracking-wider text-cyanx">01 · Regular Languages</span>
        <h2 class="text-lg sm:text-xl font-bold text-ink tracking-tight">Regex, DFA &amp; NFA Reviewer</h2>
      </div>
      <div class="flex flex-wrap gap-1.5">
        <button data-fa-sub="regex" class="btn-press px-3.5 py-2 rounded-full text-xs font-semibold border ${subTab === 'regex' ? 'bg-invertbg text-invertink border-invertbg' : 'border-border bg-bg text-muted hover:text-ink'}">1. Regex Tester</button>
        <button data-fa-sub="dfa" class="btn-press px-3.5 py-2 rounded-full text-xs font-semibold border ${subTab === 'dfa' ? 'bg-invertbg text-invertink border-invertbg' : 'border-border bg-bg text-muted hover:text-ink'}">2. DFA (${DFA_EXAMPLES.length})</button>
        <button data-fa-sub="nfa" class="btn-press px-3.5 py-2 rounded-full text-xs font-semibold border ${subTab === 'nfa' ? 'bg-invertbg text-invertink border-invertbg' : 'border-border bg-bg text-muted hover:text-ink'}">3. NFA &amp; e-Closure (${NFA_EXAMPLES.length})</button>
      </div>
    </div>
  `;

  if (subTab === 'regex') {
    container.innerHTML = `<div class="space-y-6">${subTabsHtml}${renderRegexSection()}</div>`;
    bindCommonEvents(container);
    bindRegexEvents(container);
    return;
  }

  const list = getActiveList();
  const ex = getCurrentExample();
  const steps = simulateFA(ex, faInput);
  if (faStepIdx >= steps.length) faStepIdx = steps.length - 1;
  const curStep = steps[faStepIdx];

  const playbookHtml =
    subTab === 'dfa'
      ? `
      <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span class="mono text-[11px] font-semibold uppercase tracking-wider text-mint">DFA Design Strategy</span>
            <h3 class="text-base font-bold text-ink">4-Pattern DFA Construction Playbook</h3>
          </div>
          <span class="mono text-xs text-muted bg-bg px-3 py-1.5 rounded-full border border-border self-start sm:self-auto">M = (K, Σ, δ, s, F)</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          ${DFA_PLAYBOOK.map(
            (item, i) => `
            <button data-fa-pb="${i}" class="card-hover btn-press text-left p-3.5 rounded-xl border ${i === pbIdx ? 'border-mint bg-mint/10' : 'border-border bg-bg hover:border-ink/30'}">
              <div class="text-xs font-bold ${i === pbIdx ? 'text-mint' : 'text-ink'}">${escapeHtml(item.title)}</div>
              <div class="mono text-[10px] text-muted mt-0.5 truncate">${escapeHtml(item.tag)}</div>
            </button>`
          ).join('')}
        </div>
        <div class="p-4 rounded-xl bg-bg border border-border grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="lg:col-span-6 space-y-2">
            <div class="text-xs font-semibold uppercase text-cyanx">Pattern Template</div>
            <div class="mono text-sm text-amberx font-bold">${escapeHtml(DFA_PLAYBOOK[pbIdx].template)}</div>
            <p class="text-xs text-muted leading-relaxed">${escapeHtml(DFA_PLAYBOOK[pbIdx].why)}</p>
          </div>
          <div class="lg:col-span-6 bg-surface border border-border rounded-xl p-3 mono text-xs text-mint whitespace-pre-wrap">${escapeHtml(DFA_PLAYBOOK[pbIdx].example)}</div>
        </div>
      </div>`
      : `
      <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-4">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div class="space-y-1">
            <span class="mono text-[11px] font-semibold uppercase tracking-wider text-purplex">Whiteboard NFA Construction Guide</span>
            <p class="text-xs text-muted leading-relaxed">An NFA <span class="mono text-ink">M = (K, Σ, Δ, s, F)</span> lets you use <span class="mono text-cyanx font-bold">multi-character labels</span> (like <span class="mono text-mint">aa</span>, <span class="mono text-mint">bb</span>) and <span class="mono text-cyanx font-bold">e</span>-branches with states <span class="mono text-ink">q0–qn</span>. Accepted iff <strong>any</strong> valid path ends in <span class="mono text-mint">F</span>.</p>
          </div>
          <span class="mono text-xs text-cyanx bg-bg px-3 py-1.5 rounded-full border border-border shrink-0 self-start md:self-auto">Active: {${curStep.activeStates.join(', ') || '∅'}}</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs mono">
          <div class="p-3 rounded-xl bg-bg border border-border space-y-1">
            <div class="text-cyanx font-bold">1. Starts with w: w(a+b)*</div>
            <div class="text-muted">q0 --<span class="text-mint">aa</span>→ ((q1)) looping <span class="text-ink">a, b</span> (2 states!)</div>
          </div>
          <div class="p-3 rounded-xl bg-bg border border-border space-y-1">
            <div class="text-cyanx font-bold">2. Ends with w: (a+b)*w</div>
            <div class="text-muted">q0 loops <span class="text-ink">a, b</span>, then q0 --<span class="text-mint">aa</span>→ ((q1))</div>
          </div>
          <div class="p-3 rounded-xl bg-bg border border-border space-y-1">
            <div class="text-cyanx font-bold">3. Union (+): L1 + L2</div>
            <div class="text-muted">q0 --<span class="text-cyanx">e</span>→ q1 (L1) and q0 --<span class="text-cyanx">e</span>→ q3 (L2)</div>
          </div>
        </div>
      </div>`;

  container.innerHTML = `
    <div class="space-y-6">
      ${subTabsHtml}
      ${playbookHtml}
      <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-5">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <span class="mono text-[11px] font-semibold uppercase tracking-wider text-cyanx">Interactive Examples</span>
            <h3 class="text-lg font-bold text-ink">${subTab === 'dfa' ? 'Worked DFA Examples' : 'Worked NFA Examples'}</h3>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            ${(['all', 'easy', 'medium', 'hard'] as DifficultyFilter[])
              .map(
                d => `<button data-fa-diff="${d}" class="btn-press px-3 py-1.5 rounded-full text-xs font-semibold border ${diffFilter === d ? 'border-cyanx bg-cyanx/15 text-cyanx' : 'border-border bg-bg text-muted hover:text-ink'} capitalize">${d}</button>`
              )
              .join('')}
          </div>
        </div>

        <!-- Mobile-friendly Select -->
        <div class="lg:hidden">
          <label class="block text-[11px] mono text-muted mb-1">Select Example</label>
          <select id="fa-mobile-sel" class="w-full bg-bg border border-border rounded-xl px-3 py-2.5 text-xs mono text-ink">
            ${list.map(item => `<option value="${item.id}" ${item.id === ex.id ? 'selected' : ''}>${escapeHtml(item.title)} (${item.diff})</option>`).join('')}
          </select>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="hidden lg:block lg:col-span-4 space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
            ${list
              .map(item => {
                const active = item.id === ex.id;
                return `
                <button data-fa-ex="${item.id}" class="btn-press w-full text-left p-3 rounded-xl border transition-all ${active ? 'border-mint bg-mint/10' : 'border-border bg-bg hover:border-ink/30'}">
                  <div class="flex items-center justify-between gap-2">
                    <span class="mono text-xs font-semibold ${active ? 'text-mint' : 'text-ink'} truncate">${escapeHtml(item.title)}</span>
                    <span class="text-[9px] font-mono uppercase font-bold ${diffTextClass(item.diff)} shrink-0">${item.diff}</span>
                  </div>
                  <div class="text-[10px] text-muted mt-0.5">${escapeHtml(item.pattern)}</div>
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
              <div class="p-3 rounded-xl bg-surface border border-border mono text-xs grid grid-cols-2 sm:grid-cols-4 gap-2 text-ink">
                <div><span class="text-cyanx">K</span> = ${escapeHtml(ex.formal.K)}</div>
                <div><span class="text-cyanx">Σ</span> = ${escapeHtml(ex.formal.sigma)}</div>
                <div><span class="text-amberx">s</span> = ${escapeHtml(ex.formal.s)}</div>
                <div><span class="text-mint">F</span> = ${escapeHtml(ex.formal.F)}</div>
              </div>
            </div>

            <div class="bg-bg border border-border rounded-xl p-4 space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-semibold text-ink">Interactive State Diagram &amp; Trace</span>
                <div class="flex flex-wrap gap-1.5">
                  ${ex.presets
                    .map(
                      p => `<button data-fa-preset="${escapeHtml(p.value)}" class="btn-press px-2.5 py-1 rounded-full text-xs mono border ${faInput === p.value ? (p.expected ? 'border-mint bg-mint/15 text-mint' : 'border-rosex bg-rosex/15 text-rosex') : 'border-border bg-surface text-muted hover:text-ink'}">${escapeHtml(p.label)}</button>`
                    )
                    .join('')}
                </div>
              </div>

              <div class="w-full overflow-x-auto bg-surface rounded-xl border border-border p-2">
                ${renderFiniteAutomatonSVG(ex, curStep.activeStates, `fa-${ex.id}`)}
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <input id="fa-custom-in" type="text" value="${escapeHtml(faInput)}" placeholder="Test string (e for empty)" class="flex-1 min-w-[140px] bg-surface border border-border rounded-xl px-3 py-2 text-xs mono text-ink focus:outline-none focus:border-cyanx" />
                <button id="fa-run-custom" class="btn-press px-4 py-2 rounded-xl bg-invertbg text-invertink text-xs font-semibold">Trace</button>
              </div>

              <div class="p-3 rounded-xl bg-surface border border-border space-y-2 mono text-xs">
                <div class="flex flex-wrap items-center justify-between gap-2 text-ink">
                  <span>Step ${curStep.stepNum} / ${steps.length - 1} · Read: <strong class="text-amberx">${escapeHtml(curStep.symbolRead)}</strong></span>
                  <span class="text-cyanx">Active: {${curStep.activeStates.join(', ') || '∅'}}</span>
                </div>
                <div class="flex flex-wrap items-center gap-2 text-muted">
                  <span>Consumed: <span class="text-mint font-semibold">${escapeHtml(curStep.consumed || 'e')}</span></span>
                  <span class="text-subtle">|</span>
                  <span>Remaining: <span class="text-amberx font-semibold">${escapeHtml(curStep.remaining)}</span></span>
                </div>
                <div class="${curStep.accepted ? 'text-mint font-bold' : curStep.rejected ? 'text-rosex font-bold' : 'text-muted'}">${escapeHtml(curStep.explanation)}</div>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <button id="fa-reset" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs font-medium text-ink">Reset</button>
                <button id="fa-prev" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs font-medium text-ink">← Prev</button>
                <button id="fa-next" class="btn-press px-4 py-2 rounded-full bg-mint/15 border border-mint/50 text-mint text-xs font-semibold">Next →</button>
                <button id="fa-play" class="btn-press px-4 py-2 rounded-full bg-cyanx/15 border border-cyanx/40 text-cyanx text-xs font-semibold ml-auto">${faPlayTimer !== undefined ? 'Pause' : '▶ Auto Play'}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  bindCommonEvents(container);
  bindFAEvents(container, steps.length);
}

function renderRegexSection(): string {
  let compiled: CompiledRegex | null = null;
  let compileErr = '';
  try {
    compiled = new CompiledRegex(rxPattern);
  } catch (e) {
    compileErr = e instanceof Error ? e.message : String(e);
  }

  const testTokens = rxTests
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  return `
    <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span class="mono text-[11px] font-semibold uppercase tracking-wider text-cyanx">Regex Strategy Guide</span>
          <h3 class="text-base font-bold text-ink">How to Construct Any Regular Expression (4-Pattern Tips)</h3>
        </div>
        <span class="mono text-xs text-muted bg-bg px-3 py-1.5 rounded-full border border-border self-start sm:self-auto">Union: <span class="text-amberx font-bold">+</span> or <span class="text-amberx font-bold">|</span> · Star: <span class="text-amberx font-bold">*</span> · Empty: <span class="text-mint font-bold">e</span></span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        ${REGEX_PLAYBOOK.map(
          (item, i) => `
          <button data-rx-pb="${i}" class="card-hover btn-press text-left p-3.5 rounded-xl border ${i === rxPbIdx ? 'border-cyanx bg-cyanx/10' : 'border-border bg-bg hover:border-ink/30'}">
            <div class="text-xs font-bold ${i === rxPbIdx ? 'text-cyanx' : 'text-ink'}">${escapeHtml(item.title)}</div>
            <div class="mono text-[10px] text-muted mt-0.5 truncate">${escapeHtml(item.tag)}</div>
          </button>`
        ).join('')}
      </div>
      <div class="p-4 rounded-xl bg-bg border border-border grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-6 space-y-2">
          <div class="text-xs font-semibold uppercase text-cyanx">Formula &amp; Mental Tip</div>
          <div class="mono text-sm text-amberx font-bold">${escapeHtml(REGEX_PLAYBOOK[rxPbIdx].template)}</div>
          <p class="text-xs text-muted leading-relaxed">${escapeHtml(REGEX_PLAYBOOK[rxPbIdx].why)}</p>
        </div>
        <div class="lg:col-span-6 bg-surface border border-border rounded-xl p-3 mono text-xs text-mint whitespace-pre-wrap">${escapeHtml(REGEX_PLAYBOOK[rxPbIdx].example)}</div>
      </div>
      <div class="p-3 rounded-xl bg-amberx/10 border border-amberx/30 text-xs text-ink leading-relaxed">
        <strong class="mono text-amberx">Exam Corner-Case Audit:</strong> Always test <code class="mono text-mint">e</code> (empty string), length-1 strings (<code class="mono">a</code>, <code class="mono">b</code>), and overlapping matches (<code class="mono">aba</code> for "starts &amp; ends with a") before finalizing your expression!
      </div>
    </div>

    <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span class="mono text-[11px] font-semibold uppercase tracking-wider text-mint">CIT-U Regex Syntax</span>
          <h3 class="text-base font-bold text-ink">${REGEX_PATTERNS.length} Exam Regular Expression Patterns (Basic to Complicated)</h3>
        </div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        ${REGEX_PATTERNS.map(
          (p, i) => `
          <div class="card-hover p-4 rounded-xl bg-bg border border-border space-y-2 flex flex-col justify-between">
            <div class="space-y-1">
              <div class="text-xs font-bold text-ink">${escapeHtml(p.title)}</div>
              <div class="mono text-sm font-bold text-amberx">${escapeHtml(p.regex)}</div>
              <p class="text-[11px] text-muted leading-relaxed">${escapeHtml(p.desc)}</p>
            </div>
            <div class="pt-2.5 border-t border-border/60 flex items-center justify-between gap-2 text-[10px] mono">
              <span class="text-mint truncate">✓ ${escapeHtml(p.accepts.join(', '))}</span>
              <button data-rx-load="${i}" class="btn-press px-2.5 py-1 rounded-full bg-cyanx/10 border border-cyanx/40 text-cyanx shrink-0 hover:bg-cyanx/20 font-semibold">Load</button>
            </div>
          </div>`
        ).join('')}
      </div>
    </div>

    <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-4">
      <div>
        <span class="mono text-[11px] font-semibold uppercase tracking-wider text-cyanx">Interactive Regex Membership Engine</span>
        <h3 class="text-base font-bold text-ink">Live CIT-U Regular Expression Tester (Thompson NFA)</h3>
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-6 space-y-3">
          <div>
            <label class="block text-[11px] text-muted mono mb-1">Regular Expression (+ or | for union, * for star, e for empty)</label>
            <input id="rx-pattern-in" type="text" value="${escapeHtml(rxPattern)}" class="w-full bg-bg border border-border rounded-xl px-3 py-2 text-sm mono text-amberx font-semibold focus:outline-none focus:border-cyanx" />
          </div>
          <div>
            <label class="block text-[11px] text-muted mono mb-1">Test Strings (comma-separated, use e for empty string)</label>
            <input id="rx-tests-in" type="text" value="${escapeHtml(rxTests)}" class="w-full bg-bg border border-border rounded-xl px-3 py-2 text-xs mono text-ink focus:outline-none focus:border-mint" />
          </div>
          <button id="rx-run-btn" class="btn-press px-5 py-2 rounded-full bg-invertbg text-invertink font-semibold text-xs">Evaluate Regex</button>
        </div>
        <div class="lg:col-span-6 bg-bg border border-border rounded-xl p-4 space-y-2 mono text-xs">
          <div class="text-muted font-semibold uppercase text-[11px]">Evaluation Results</div>
          ${
            compileErr
              ? `<div class="text-rosex">✗ Syntax Error: ${escapeHtml(compileErr)}</div>`
              : `<div class="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  ${testTokens
                    .map(tok => {
                      const ok = compiled!.test(tok);
                      return `<div class="px-2.5 py-1.5 rounded-lg border ${ok ? 'bg-mint/10 border-mint/40 text-mint' : 'bg-rosex/10 border-rosex/40 text-rosex'}">${ok ? '✓' : '✗'} "${escapeHtml(tok)}"</div>`;
                    })
                    .join('')}
                </div>`
          }
        </div>
      </div>
    </div>
  `;
}

function bindCommonEvents(container: HTMLElement): void {
  container.querySelectorAll<HTMLButtonElement>('[data-fa-sub]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopFaTimer();
      subTab = btn.dataset.faSub as FASubTab;
      if (subTab === 'dfa' || subTab === 'nfa') {
        const ex = getCurrentExample();
        faInput = ex.presets[0].value;
        faStepIdx = 0;
      }
      render(container);
    });
  });
}

function bindRegexEvents(container: HTMLElement): void {
  const run = () => {
    const pIn = document.getElementById('rx-pattern-in') as HTMLInputElement | null;
    const tIn = document.getElementById('rx-tests-in') as HTMLInputElement | null;
    if (pIn) rxPattern = pIn.value;
    if (tIn) rxTests = tIn.value;
    render(container);
  };
  document.getElementById('rx-run-btn')?.addEventListener('click', run);
  document.getElementById('rx-pattern-in')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') run();
  });
  document.getElementById('rx-tests-in')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') run();
  });
  container.querySelectorAll<HTMLButtonElement>('[data-rx-pb]').forEach(btn => {
    btn.addEventListener('click', () => {
      rxPbIdx = parseInt(btn.dataset.rxPb!, 10);
      render(container);
    });
  });
  container.querySelectorAll<HTMLButtonElement>('[data-rx-load]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.rxLoad!, 10);
      const item = REGEX_PATTERNS[idx];
      rxPattern = item.regex;
      rxTests = [...item.accepts, ...item.rejects].join(', ');
      render(container);
    });
  });
}

function bindFAEvents(container: HTMLElement, totalSteps: number): void {
  container.querySelectorAll<HTMLButtonElement>('[data-fa-pb]').forEach(btn => {
    btn.addEventListener('click', () => {
      pbIdx = parseInt(btn.dataset.faPb!, 10);
      render(container);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-fa-diff]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopFaTimer();
      diffFilter = btn.dataset.faDiff as DifficultyFilter;
      const ex = getCurrentExample();
      faInput = ex.presets[0].value;
      faStepIdx = 0;
      render(container);
    });
  });

  const selectEx = (id: string) => {
    stopFaTimer();
    if (subTab === 'dfa') selectedDfaId = id;
    else selectedNfaId = id;
    const ex = getCurrentExample();
    faInput = ex.presets[0].value;
    faStepIdx = 0;
    render(container);
  };

  container.querySelectorAll<HTMLButtonElement>('[data-fa-ex]').forEach(btn => {
    btn.addEventListener('click', () => selectEx(btn.dataset.faEx!));
  });
  document.getElementById('fa-mobile-sel')?.addEventListener('change', e => {
    selectEx((e.target as HTMLSelectElement).value);
  });

  container.querySelectorAll<HTMLButtonElement>('[data-fa-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopFaTimer();
      faInput = btn.dataset.faPreset!;
      faStepIdx = 0;
      render(container);
    });
  });

  const runCustom = () => {
    stopFaTimer();
    const el = document.getElementById('fa-custom-in') as HTMLInputElement | null;
    if (el) faInput = el.value;
    faStepIdx = 0;
    render(container);
  };
  document.getElementById('fa-run-custom')?.addEventListener('click', runCustom);
  document.getElementById('fa-custom-in')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') runCustom();
  });

  document.getElementById('fa-reset')?.addEventListener('click', () => {
    stopFaTimer();
    faStepIdx = 0;
    render(container);
  });
  document.getElementById('fa-prev')?.addEventListener('click', () => {
    stopFaTimer();
    if (faStepIdx > 0) faStepIdx--;
    render(container);
  });
  document.getElementById('fa-next')?.addEventListener('click', () => {
    stopFaTimer();
    if (faStepIdx < totalSteps - 1) faStepIdx++;
    render(container);
  });
  document.getElementById('fa-play')?.addEventListener('click', () => {
    if (faPlayTimer !== undefined) {
      stopFaTimer();
      render(container);
      return;
    }
    if (faStepIdx >= totalSteps - 1) faStepIdx = 0;
    faPlayTimer = window.setInterval(() => {
      if (faStepIdx < totalSteps - 1) faStepIdx++;
      else stopFaTimer();
      render(container);
    }, 750);
    render(container);
  });
}
