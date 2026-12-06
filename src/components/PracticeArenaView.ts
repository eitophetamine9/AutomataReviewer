import { CONVERSION_PROBLEMS, TRACE_COMP_DATA } from '../data/conversionsData';
import {
  CFG_LAB_PROBLEMS,
  FA_LAB_PROBLEMS,
  PDA_LAB_PROBLEMS,
  QUIZ_QUESTIONS,
  RG_LAB_PROBLEMS,
  TM_LAB_PROBLEMS
} from '../data/practiceData';
import { renderTopicBarHtml, TOPICS_META } from '../data/topics';
import {
  buildFaExampleFromText,
  createFaEditorState,
  mountFaGraphEditor,
  type FaEditorState
} from './FaPlaygroundView';
import { getTmLabMachine, mountTmLabBuilder, setTmLabDsl } from './TmPlaygroundView';
import { testUserFA } from '../engines/faSimulator';
import { gradeGrammar } from '../engines/grammarEngine';
import { gradePdaFormal, formatPdaFormalDefinition } from '../engines/pdaSimulator';
import { CompiledRegex } from '../engines/regexEngine';
import { simulateMachine } from '../engines/tmEngine';
import type { DifficultyFilter, TopicId } from '../types/common';
import { appendLine, escapeHtml, insertAtCursor } from '../utils/dom';
import { diffBadgeClass, normEpsilon } from '../utils/notation';

type TopicTestMode = 'construct' | 'quiz' | 'trace';

let currentDiff: DifficultyFilter = 'all';
let topicTestMode: TopicTestMode = 'construct';
const solvedSet = new Set<string>();

let faProbKey = Object.keys(FA_LAB_PROBLEMS)[0];
let c1ProbKey = Object.keys(CFG_LAB_PROBLEMS)[0];
let rgProbKey = Object.keys(RG_LAB_PROBLEMS)[0];
let pdaProbKey = Object.keys(PDA_LAB_PROBLEMS)[0];
let tmProbKey = Object.keys(TM_LAB_PROBLEMS)[0];
let traceSelKey = 'aabb';
let convProbKey = Object.keys(CONVERSION_PROBLEMS)[0];
let labFaState: FaEditorState | null = null;
let labFaForKey = '';
let labTmForKey = '';

const FA_LAB_ACCEPT: Record<string, string[]> = {
  dfa_starts_aa: ['q2'],
  dfa_no_bb: ['q0', 'q1'],
  nfa_ends_aa: ['q1'],
  nfa_starts_aa_or_ends_bb: ['q2', 'q4'],
  nfa_3rd_last_a: ['q3'],
  dfa_has_ab_no_bb: ['q3', 'q4'],
  nfa_bb_then_aa: ['q2']
};

const quizAnswered = new Array<boolean>(QUIZ_QUESTIONS.length).fill(false);
const quizSelected = new Array<number | null>(QUIZ_QUESTIONS.length).fill(null);

function markSolved(id: string): void {
  solvedSet.add(id);
  const el = document.getElementById('arena-progress');
  if (el) el.textContent = `${solvedSet.size} Completed`;
}

export function mountPracticeArenaView(
  container: HTMLElement,
  activeTopic: TopicId | 'all',
  onSelectTopic: (topic: TopicId | 'all') => void,
  onSwitchSection: (section: 'reviewers' | 'playground') => void
): void {
  render(container, activeTopic, onSelectTopic, onSwitchSection);
}

function render(
  container: HTMLElement,
  activeTopic: TopicId | 'all',
  onSelectTopic: (topic: TopicId | 'all') => void,
  onSwitchSection: (section: 'reviewers' | 'playground') => void
): void {
  if (activeTopic !== 'pda' && topicTestMode === 'trace') {
    topicTestMode = 'construct';
  }
  const meta = activeTopic === 'all' ? null : TOPICS_META.find(t => t.id === activeTopic);
  const topicQuizCount =
    activeTopic === 'all'
      ? QUIZ_QUESTIONS.length
      : QUIZ_QUESTIONS.filter(q => q.topic === activeTopic).length;

  container.innerHTML = `
    <div class="space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span class="mono text-[11px] font-semibold uppercase tracking-wider text-amberx">Quiz &amp; Construction Tests</span>
          <h1 class="text-xl sm:text-2xl font-bold text-ink tracking-tight">${meta ? `${escapeHtml(meta.num)} · ${escapeHtml(meta.title)} Assessment` : 'All Topics Mock Exam'}</h1>
        </div>
        ${
          activeTopic !== 'all'
            ? `<div class="flex items-center gap-1.5 text-xs font-mono shrink-0">
                <button id="ar-go-rev" class="btn-press px-3 py-1.5 rounded-full bg-surface border border-border hover:border-ink/40 text-muted hover:text-ink">&larr; Notes</button>
                <button id="ar-go-pg" class="btn-press px-3 py-1.5 rounded-full bg-surface border border-border hover:border-cyanx text-cyanx">Open Playground &rarr;</button>
              </div>`
            : ''
        }
      </div>

      ${renderTopicBarHtml(activeTopic, 'data-ar-topic', `All Topics Quiz (${QUIZ_QUESTIONS.length})`)}

      <div class="bg-surface border border-border rounded-2xl p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          ${
            activeTopic !== 'all'
              ? `<div class="flex flex-wrap gap-1.5 mr-2">
                  <button data-ar-mode="construct" class="btn-press px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${topicTestMode === 'construct' ? 'bg-invertbg border-invertbg text-invertink' : 'border-border bg-bg text-muted hover:text-ink'}">Construction Test</button>
                  <button data-ar-mode="quiz" class="btn-press px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${topicTestMode === 'quiz' ? 'bg-invertbg border-invertbg text-invertink' : 'border-border bg-bg text-muted hover:text-ink'}">Topic Quiz (${topicQuizCount} Qs)</button>
                  ${
                    activeTopic === 'pda'
                      ? `<button data-ar-mode="trace" class="btn-press px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${topicTestMode === 'trace' ? 'bg-invertbg border-invertbg text-invertink' : 'border-border bg-bg text-muted hover:text-ink'}">Trace Table</button>`
                      : ''
                  }
                </div>`
              : ''
          }
          <span class="text-xs font-semibold uppercase tracking-wider text-muted">Filter:</span>
          ${(['all', 'easy', 'medium', 'hard'] as DifficultyFilter[])
            .map(
              d => `<button data-ar-diff="${d}" class="btn-press px-2.5 py-1 rounded-full text-xs font-semibold border ${currentDiff === d ? 'border-cyanx bg-cyanx/15 text-cyanx' : 'border-border bg-bg text-muted hover:text-ink'} capitalize">${d}</button>`
            )
            .join('')}
        </div>
        <div class="flex items-center gap-2">
          <span id="arena-progress" class="px-3.5 py-1 rounded-full bg-mint/15 border border-mint/40 text-mint mono text-xs font-bold">${solvedSet.size} Completed</span>
        </div>
      </div>

      <div id="ar-body"></div>
    </div>
  `;

  document.getElementById('ar-go-rev')?.addEventListener('click', () => onSwitchSection('reviewers'));
  document.getElementById('ar-go-pg')?.addEventListener('click', () => onSwitchSection('playground'));

  container.querySelectorAll<HTMLButtonElement>('[data-ar-topic]').forEach(b =>
    b.addEventListener('click', () => {
      const next = b.dataset.arTopic as TopicId | 'all';
      if (next !== 'pda' && topicTestMode === 'trace') topicTestMode = 'construct';
      onSelectTopic(next);
    })
  );
  container.querySelectorAll<HTMLButtonElement>('[data-ar-mode]').forEach(b =>
    b.addEventListener('click', () => {
      topicTestMode = b.dataset.arMode as TopicTestMode;
      render(container, activeTopic, onSelectTopic, onSwitchSection);
    })
  );
  container.querySelectorAll<HTMLButtonElement>('[data-ar-diff]').forEach(b =>
    b.addEventListener('click', () => {
      currentDiff = b.dataset.arDiff as DifficultyFilter;
      render(container, activeTopic, onSelectTopic, onSwitchSection);
    })
  );

  const body = document.getElementById('ar-body')!;
  if (activeTopic === 'all' || topicTestMode === 'quiz') {
    renderQuizLab(body, activeTopic);
    return;
  }
  if (activeTopic === 'fa') renderFALab(body);
  else if (activeTopic === 'rg') renderGrammarLab(body, 'rg');
  else if (activeTopic === 'cfg') renderGrammarLab(body, 'cfg');
  else if (activeTopic === 'pda') renderPdaLab(body, topicTestMode === 'trace' ? 'trace' : 'build');
  else if (activeTopic === 'tm') renderTMLab(body);
  else renderConvLab(body);
}

function renderFALab(body: HTMLElement): void {
  const keys = Object.keys(FA_LAB_PROBLEMS).filter(
    k => currentDiff === 'all' || FA_LAB_PROBLEMS[k].diff === currentDiff
  );
  if (!keys.includes(faProbKey) && keys.length) faProbKey = keys[0];
  const p = FA_LAB_PROBLEMS[faProbKey];
  if (p.kind !== 'regex' && (!labFaState || labFaForKey !== faProbKey)) {
    labFaState = createFaEditorState(p.kind as 'dfa' | 'nfa');
    labFaForKey = faProbKey;
  }

  body.innerHTML = `
    <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <h2 class="text-lg font-bold text-ink">Regex, DFA &amp; NFA Construction Lab</h2>
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border uppercase ${diffBadgeClass(p.diff)}">${p.diff}</span>
        </div>
        <select id="fa-lab-sel" class="bg-bg border border-border rounded-xl px-3 py-2 text-xs mono text-ink">
          ${keys.map(k => `<option value="${k}" ${k === faProbKey ? 'selected' : ''}>${escapeHtml(FA_LAB_PROBLEMS[k].label)}</option>`).join('')}
        </select>
      </div>
      <p class="text-sm text-cyanx bg-bg border border-border rounded-xl p-3.5 font-medium">${escapeHtml(p.prompt)}</p>

      ${
        p.kind === 'regex'
          ? `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div class="lg:col-span-6 space-y-3">
                <div>
                  <label class="block text-[11px] text-muted mono mb-1">Regular Expression (+ for union, * for star, e for empty)</label>
                  <input id="fa-lab-rx" type="text" placeholder="(a+b)*ab" class="w-full bg-bg border border-border rounded-xl px-3 py-2 text-sm mono text-ink focus:outline-none focus:border-cyanx" />
                </div>
                <div class="flex flex-wrap gap-2">
                  <button id="fa-lab-check" class="btn-press px-5 py-2 rounded-full bg-invertbg text-invertink font-bold text-xs">Check REGEX</button>
                  <button id="fa-lab-hint" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs text-cyanx font-medium">Hint</button>
                  <button id="fa-lab-reveal" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs text-amberx font-medium">Reveal</button>
                </div>
              </div>
              <div class="lg:col-span-6">
                <div id="fa-lab-fb" class="h-full min-h-[180px] p-4 rounded-xl bg-bg border border-border text-xs mono text-muted">Enter your Regex and click Check.</div>
              </div>
            </div>`
          : `<div class="space-y-4">
              <div id="fa-lab-builder-host"></div>
              <div class="flex flex-wrap items-center gap-2">
                <button id="fa-lab-check" class="btn-press px-5 py-2 rounded-full bg-invertbg text-invertink font-bold text-xs">Check ${p.kind.toUpperCase()}</button>
                <button id="fa-lab-hint" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs text-cyanx font-medium">Hint</button>
                <button id="fa-lab-reveal" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs text-amberx font-medium">Reveal on Canvas</button>
              </div>
              <div id="fa-lab-fb" class="p-4 rounded-xl bg-bg border border-border text-xs mono text-muted">Build your ${p.kind.toUpperCase()} visually using the Playground tools above and click Check ${p.kind.toUpperCase()}.</div>
            </div>`
      }
    </div>
  `;

  if (p.kind !== 'regex' && labFaState) {
    mountFaGraphEditor(document.getElementById('fa-lab-builder-host')!, labFaState, {
      sigma: p.sigma,
      showTextToggle: true
    });
  }

  document.getElementById('fa-lab-sel')?.addEventListener('change', e => {
    faProbKey = (e.target as HTMLSelectElement).value;
    labFaState = null;
    renderFALab(body);
  });
  document.getElementById('fa-lab-hint')?.addEventListener('click', () => {
    document.getElementById('fa-lab-fb')!.innerHTML = `<div class="text-cyanx">💡 Hint: ${escapeHtml(p.hint)}</div>`;
  });
  document.getElementById('fa-lab-reveal')?.addEventListener('click', () => {
    if (p.kind === 'regex') {
      (document.getElementById('fa-lab-rx') as HTMLInputElement).value = p.modelAnswer;
    } else if (labFaState) {
      const acc = new Set(FA_LAB_ACCEPT[faProbKey] || ['q1']);
      labFaState.machine = buildFaExampleFromText(p.kind as 'dfa' | 'nfa', 'q0', acc, p.modelAnswer);
      labFaState.selectedStateId = null;
      labFaState.selectedEdgeIdx = null;
      labFaState.connectFromId = null;
      labFaState.panX = 0;
      labFaState.panY = 0;
      mountFaGraphEditor(document.getElementById('fa-lab-builder-host')!, labFaState, {
        sigma: p.sigma,
        showTextToggle: true
      });
    }
  });
  document.getElementById('fa-lab-check')?.addEventListener('click', () => {
    const fb = document.getElementById('fa-lab-fb')!;
    let passCount = 0;
    const rows: string[] = [];

    if (p.kind === 'regex') {
      const raw = (document.getElementById('fa-lab-rx') as HTMLInputElement).value;
      try {
        const compiled = new CompiledRegex(raw);
        p.pos.forEach(s => {
          const ok = compiled.test(s);
          if (ok) passCount++;
          rows.push(`<div class="${ok ? 'text-mint' : 'text-rosex'}">${ok ? '✓' : '✗'} Accept "${escapeHtml(s)}"</div>`);
        });
        p.neg.forEach(s => {
          const ok = !compiled.test(s);
          if (ok) passCount++;
          rows.push(`<div class="${ok ? 'text-mint' : 'text-rosex'}">${ok ? '✓' : '✗'} Reject "${escapeHtml(s)}"</div>`);
        });
      } catch (e) {
        fb.innerHTML = `<div class="text-rosex">✗ Regex Error: ${escapeHtml(e instanceof Error ? e.message : String(e))}</div>`;
        return;
      }
    } else if (labFaState) {
      const m = labFaState.machine;
      if (m.states.length === 0) {
        fb.innerHTML = `<div class="text-rosex">Add at least one state on the canvas first.</div>`;
        return;
      }
      const startSt = (m.states.find(s => s.start) || m.states[0]).id;
      const acceptSet = new Set(m.states.filter(s => s.accept).map(s => s.id));
      const flatTransitions: { from: string; sym: string; to: string }[] = [];
      m.transitions.forEach(t => {
        t.symbols.forEach(sym => flatTransitions.push({ from: t.from, sym, to: t.to }));
      });
      if (flatTransitions.length === 0 && acceptSet.size === 0) {
        fb.innerHTML = `<div class="text-rosex">Connect transitions and mark accepting state(s) on the canvas.</div>`;
        return;
      }
      if (p.kind === 'dfa') {
        const nonQn = m.states.map(s => s.id).filter(s => !/^q\d+$/.test(s));
        if (nonQn.length > 0) {
          fb.innerHTML = `<div class="text-rosex">DFA states must strictly use q0–qn notation (invalid: ${escapeHtml(nonQn.join(', '))}).</div>`;
          return;
        }
      }
      p.pos.forEach(s => {
        const ok = testUserFA(p.kind as 'dfa' | 'nfa', startSt, acceptSet, flatTransitions, s);
        if (ok) passCount++;
        rows.push(`<div class="${ok ? 'text-mint' : 'text-rosex'}">${ok ? '✓' : '✗'} Accept "${escapeHtml(s)}"</div>`);
      });
      p.neg.forEach(s => {
        const ok = !testUserFA(p.kind as 'dfa' | 'nfa', startSt, acceptSet, flatTransitions, s);
        if (ok) passCount++;
        rows.push(`<div class="${ok ? 'text-mint' : 'text-rosex'}">${ok ? '✓' : '✗'} Reject "${escapeHtml(s)}"</div>`);
      });
    }

    const total = p.pos.length + p.neg.length;
    const allPassed = passCount === total;
    if (allPassed) markSolved(`fa_${faProbKey}`);
    fb.innerHTML = `<div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mb-2">${rows.join('')}</div><div class="font-bold ${allPassed ? 'text-mint' : 'text-amberx'}">Test Score: ${passCount} / ${total} ${allPassed ? '— PASSED ✓' : ''}</div>`;
  });
}

function renderGrammarLab(body: HTMLElement, kind: 'cfg' | 'rg'): void {
  const dict = kind === 'cfg' ? CFG_LAB_PROBLEMS : RG_LAB_PROBLEMS;
  const keys = Object.keys(dict).filter(k => currentDiff === 'all' || dict[k].diff === currentDiff);
  let curKey = kind === 'cfg' ? c1ProbKey : rgProbKey;
  if (!keys.includes(curKey) && keys.length) curKey = keys[0];
  if (kind === 'cfg') c1ProbKey = curKey;
  else rgProbKey = curKey;

  const p = dict[curKey];
  const prefix = kind === 'cfg' ? 'c1' : 'rg-lab';

  body.innerHTML = `
    <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <h2 class="text-lg font-bold text-ink">${kind === 'cfg' ? 'CFG Construction Lab' : 'Regular Grammar Construction Lab'}</h2>
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border uppercase ${diffBadgeClass(p.diff)}">${p.diff}</span>
        </div>
        <select id="${prefix}-sel" class="bg-bg border border-border rounded-xl px-3 py-2 text-xs mono text-ink">
          ${keys.map(k => `<option value="${k}" ${k === curKey ? 'selected' : ''}>${escapeHtml(dict[k].label)}</option>`).join('')}
        </select>
      </div>
      <p class="text-sm text-cyanx bg-bg border border-border rounded-xl p-3.5 font-medium">${escapeHtml(p.prompt)}</p>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-6 space-y-3">
          <div class="grid grid-cols-3 gap-2">
            <div><label class="block text-[11px] text-muted mono mb-1">Σ</label><input id="${prefix}-sigma" class="w-full bg-bg border border-border rounded-xl px-2.5 py-1.5 text-xs mono text-ink" value="${escapeHtml(p.sigma)}" /></div>
            <div><label class="block text-[11px] text-muted mono mb-1">V</label><input id="${prefix}-v" class="w-full bg-bg border border-border rounded-xl px-2.5 py-1.5 text-xs mono text-ink" placeholder="${escapeHtml(p.modelV)}" /></div>
            <div><label class="block text-[11px] text-muted mono mb-1">Start S</label><input id="${prefix}-s" class="w-full bg-bg border border-border rounded-xl px-2.5 py-1.5 text-xs mono text-ink" value="S" /></div>
          </div>
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="text-[11px] text-muted mono">${kind === 'cfg' ? 'Production Rules R (use -> and e)' : 'Right-Linear Rules R (A -> wB or A -> w)'}</label>
              <div class="flex flex-wrap gap-1">
                <button type="button" data-ins=" -> " class="btn-press px-2 py-0.5 rounded-full bg-surface2 border border-border text-[10px] mono text-mint">-&gt;</button>
                <button type="button" data-ins=" | " class="btn-press px-2 py-0.5 rounded-full bg-surface2 border border-border text-[10px] mono text-amberx">|</button>
                <button type="button" data-ins="e" class="btn-press px-2 py-0.5 rounded-full bg-surface2 border border-border text-[10px] mono text-cyanx">e</button>
                <button type="button" data-ins="aSb" class="btn-press px-2 py-0.5 rounded-full bg-surface2 border border-border text-[10px] mono text-ink">aSb</button>
                <button type="button" data-ins="S" class="btn-press px-2 py-0.5 rounded-full bg-surface2 border border-border text-[10px] mono text-muted">S</button>
                <button type="button" data-ins="A" class="btn-press px-2 py-0.5 rounded-full bg-surface2 border border-border text-[10px] mono text-muted">A</button>
                <button type="button" data-ins="B" class="btn-press px-2 py-0.5 rounded-full bg-surface2 border border-border text-[10px] mono text-muted">B</button>
              </div>
            </div>
            <textarea id="${prefix}-rules" rows="6" placeholder="S -> aSb&#10;S -> e" class="w-full bg-bg border border-border rounded-xl p-3 text-xs mono text-ink focus:outline-none focus:border-cyanx"></textarea>
          </div>
          <div class="flex flex-wrap gap-2">
            <button id="${prefix}-check" class="btn-press px-5 py-2 rounded-full bg-invertbg text-invertink font-bold text-xs">Check Grammar</button>
            <button id="${prefix}-hint" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs text-cyanx font-medium">Hint</button>
            <button id="${prefix}-reveal" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs text-amberx font-medium">Reveal</button>
          </div>
        </div>
        <div class="lg:col-span-6">
          <div id="${prefix}-fb" class="h-full min-h-[210px] p-4 rounded-xl bg-bg border border-border text-xs mono text-muted">Enter your grammar and click Check Grammar.</div>
        </div>
      </div>
    </div>
  `;

  document.getElementById(`${prefix}-sel`)?.addEventListener('change', e => {
    const val = (e.target as HTMLSelectElement).value;
    if (kind === 'cfg') c1ProbKey = val;
    else rgProbKey = val;
    renderGrammarLab(body, kind);
  });
  body.querySelectorAll<HTMLButtonElement>('[data-ins]').forEach(b =>
    b.addEventListener('click', () => insertAtCursor(`${prefix}-rules`, b.dataset.ins!))
  );
  document.getElementById(`${prefix}-hint`)?.addEventListener('click', () => {
    document.getElementById(`${prefix}-fb`)!.innerHTML = `<div class="text-cyanx">💡 Hint: ${escapeHtml(p.hint)}</div>`;
  });
  document.getElementById(`${prefix}-reveal`)?.addEventListener('click', () => {
    (document.getElementById(`${prefix}-sigma`) as HTMLInputElement).value = p.sigma;
    (document.getElementById(`${prefix}-v`) as HTMLInputElement).value = p.modelV;
    (document.getElementById(`${prefix}-s`) as HTMLInputElement).value = 'S';
    (document.getElementById(`${prefix}-rules`) as HTMLTextAreaElement).value = p.modelRules;
  });
  document.getElementById(`${prefix}-check`)?.addEventListener('click', () => {
    const res = gradeGrammar({
      sigmaStr: (document.getElementById(`${prefix}-sigma`) as HTMLInputElement).value,
      vStr: (document.getElementById(`${prefix}-v`) as HTMLInputElement).value,
      startSym: (document.getElementById(`${prefix}-s`) as HTMLInputElement).value.trim(),
      rawRules: (document.getElementById(`${prefix}-rules`) as HTMLTextAreaElement).value,
      mode: p.mode,
      pos: p.pos,
      neg: p.neg
    });
    if (res.allPassed) markSolved(`${kind}_${curKey}`);
    document.getElementById(`${prefix}-fb`)!.innerHTML = res.html;
  });
}

function renderPdaLab(body: HTMLElement, pdaLabMode: 'build' | 'trace'): void {
  const keys = Object.keys(PDA_LAB_PROBLEMS).filter(
    k => currentDiff === 'all' || PDA_LAB_PROBLEMS[k].diff === currentDiff
  );
  if (!keys.includes(pdaProbKey) && keys.length) pdaProbKey = keys[0];
  const p = PDA_LAB_PROBLEMS[pdaProbKey];
  const tr = TRACE_COMP_DATA[traceSelKey];

  body.innerHTML = `
    <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <h2 class="text-lg font-bold text-ink">PDA Construction &amp; Trace Lab</h2>
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border uppercase ${diffBadgeClass(p.diff)}">${p.diff}</span>
        </div>
      </div>

      ${
        pdaLabMode === 'build'
          ? `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p class="text-sm text-cyanx bg-bg border border-border rounded-xl p-3 flex-1 font-medium">${escapeHtml(p.prompt)}</p>
          <select id="pda-lab-sel" class="bg-bg border border-border rounded-xl px-3 py-2 text-xs mono text-ink">
            ${keys.map(k => `<option value="${k}" ${k === pdaProbKey ? 'selected' : ''}>${escapeHtml(PDA_LAB_PROBLEMS[k].label)}</option>`).join('')}
          </select>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="lg:col-span-6 space-y-3">
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div><label class="block text-[10px] text-muted mono mb-1">K (States)</label><input id="pda-k" placeholder="${escapeHtml(p.k)}" class="w-full bg-bg border border-border rounded-xl px-2 py-1.5 text-xs mono text-ink" /></div>
              <div><label class="block text-[10px] text-muted mono mb-1">Σ (Input)</label><input id="pda-sigma" value="${escapeHtml(p.sigma)}" class="w-full bg-bg border border-border rounded-xl px-2 py-1.5 text-xs mono text-ink" /></div>
              <div><label class="block text-[10px] text-muted mono mb-1">Γ (Stack)</label><input id="pda-gamma" placeholder="${escapeHtml(p.gamma || 'e (none)')}" class="w-full bg-bg border border-border rounded-xl px-2 py-1.5 text-xs mono text-ink" /></div>
              <div><label class="block text-[10px] text-muted mono mb-1">Start s</label><input id="pda-s" value="s" class="w-full bg-bg border border-border rounded-xl px-2 py-1.5 text-xs mono text-ink" /></div>
              <div><label class="block text-[10px] text-muted mono mb-1">F (Final)</label><input id="pda-f" placeholder="${escapeHtml(p.f)}" class="w-full bg-bg border border-border rounded-xl px-2 py-1.5 text-xs mono text-ink" /></div>
            </div>
            <div id="pda-formal-preview" class="px-3 py-2 rounded-xl bg-bg border border-border text-[11px] mono text-cyanx overflow-x-auto whitespace-nowrap"></div>
            <div>
              <div class="flex items-center justify-between mb-1">
                <label class="text-[11px] text-muted mono">Transitions Δ: ((from, input, pop), (to, push))</label>
                <button type="button" id="pda-tpl-btn" class="btn-press px-2.5 py-0.5 rounded-full bg-surface2 border border-border text-[10px] mono text-mint">+ Template</button>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 mb-2 p-2 rounded-xl bg-bg border border-border">
                <span class="text-[10px] text-muted mono">((</span>
                <input id="pda-lab-tr-from" value="s" class="w-9 bg-surface border border-border rounded px-1.5 py-1 text-[11px] mono text-ink text-center" title="from state" />
                <input id="pda-lab-tr-in" value="a" class="w-9 bg-surface border border-border rounded px-1.5 py-1 text-[11px] mono text-mint text-center" title="read input (e for ε)" />
                <input id="pda-lab-tr-pop" value="e" class="w-9 bg-surface border border-border rounded px-1.5 py-1 text-[11px] mono text-amberx text-center" title="pop stack (e for ε)" />
                <span class="text-[10px] text-muted mono">), (</span>
                <input id="pda-lab-tr-to" value="s" class="w-9 bg-surface border border-border rounded px-1.5 py-1 text-[11px] mono text-ink text-center" title="to state" />
                <input id="pda-lab-tr-push" value="a" class="w-10 bg-surface border border-border rounded px-1.5 py-1 text-[11px] mono text-cyanx text-center" title="push stack (e for ε)" />
                <span class="text-[10px] text-muted mono">))</span>
                <button type="button" id="pda-lab-add-tr" class="btn-press ml-auto px-2.5 py-1 rounded-full bg-cyanx/15 border border-cyanx/40 text-cyanx text-[10px] font-bold">+ Add</button>
              </div>
              <textarea id="pda-delta" rows="6" placeholder="((s, a, e), (s, a))&#10;((s, e, e), (f, e))&#10;((f, b, a), (f, e))" class="w-full bg-bg border border-border rounded-xl p-3 text-xs mono text-ink focus:outline-none focus:border-cyanx"></textarea>
            </div>
            <div class="flex flex-wrap gap-2">
              <button id="pda-lab-check" class="btn-press px-5 py-2 rounded-full bg-invertbg text-invertink font-bold text-xs">Simulate &amp; Grade</button>
              <button id="pda-lab-hint" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs text-cyanx font-medium">Hint</button>
              <button id="pda-lab-reveal" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs text-amberx font-medium">Reveal</button>
            </div>
          </div>
          <div class="lg:col-span-6">
            <div id="pda-lab-fb" class="h-full min-h-[240px] p-4 rounded-xl bg-bg border border-border text-xs mono text-muted overflow-x-auto">Enter the formal definition M = (K, Σ, Γ, s, F) and transitions Δ on the left, then click Simulate &amp; Grade.</div>
          </div>
        </div>`
          : `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div class="mono text-xs text-amberx bg-bg border border-border rounded-xl p-2.5 flex-1">${escapeHtml(tr.ref)}</div>
          <select id="tr-sel" class="bg-bg border border-border rounded-xl px-3 py-2 text-xs mono text-ink">
            <option value="aabb" ${traceSelKey === 'aabb' ? 'selected' : ''}>Trace: a^n b^n on "aabb"</option>
            <option value="aabbbb" ${traceSelKey === 'aabbbb' ? 'selected' : ''}>Trace: a^n b^(2n) on "aabbbb"</option>
          </select>
        </div>
        <div class="bg-bg border border-border rounded-xl p-3 overflow-x-auto">
          <table class="w-full text-left mono text-xs">
            <thead><tr class="text-muted border-b border-border"><th class="py-1.5 px-2">#</th><th class="py-1.5 px-2">State</th><th class="py-1.5 px-2">Input</th><th class="py-1.5 px-2">Stack</th><th class="py-1.5 px-2">Trans.</th></tr></thead>
            <tbody class="divide-y divide-border/50">
              ${tr.rows
                .map((r, i) => {
                  const cell = (f: 'state' | 'input' | 'stack' | 'trans') =>
                    r.blanks.includes(f)
                      ? `<input data-ans="${escapeHtml(r[f])}" class="tr-inp w-20 bg-surface border border-border rounded-lg px-2 py-1 text-xs mono text-ink" placeholder="?" />`
                      : escapeHtml(r[f]);
                  return `<tr><td class="py-1.5 px-2 text-subtle">${i}</td><td class="py-1.5 px-2 text-ink">${cell('state')}</td><td class="py-1.5 px-2 text-ink">${cell('input')}</td><td class="py-1.5 px-2 text-ink">${cell('stack')}</td><td class="py-1.5 px-2 text-ink">${cell('trans')}</td></tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
        <div class="flex items-center gap-2">
          <button id="tr-verify" class="btn-press px-5 py-2 rounded-full bg-invertbg text-invertink font-bold text-xs">Verify Trace</button>
          <button id="tr-fill" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs text-amberx">Fill Answers</button>
          <span id="tr-summary" class="mono text-xs ml-2"></span>
        </div>`
      }
    </div>
  `;

  if (pdaLabMode === 'build') {
    const parseSetPreview = (raw: string) =>
      normEpsilon(raw)
        .replace(/[{}]/g, ' ')
        .split(/[\s,]+/)
        .map(s => s.trim())
        .filter(s => s && s !== '∅' && s.toLowerCase() !== 'none');

    const updateFormalPreview = () => {
      const kArr = parseSetPreview((document.getElementById('pda-k') as HTMLInputElement).value);
      const sArr = parseSetPreview((document.getElementById('pda-sigma') as HTMLInputElement).value);
      const gArr = parseSetPreview((document.getElementById('pda-gamma') as HTMLInputElement).value);
      const st = (document.getElementById('pda-s') as HTMLInputElement).value.trim() || 's';
      const fArr = parseSetPreview((document.getElementById('pda-f') as HTMLInputElement).value);
      const prevEl = document.getElementById('pda-formal-preview');
      if (prevEl) prevEl.textContent = formatPdaFormalDefinition(kArr, sArr, gArr, st, fArr);
    };
    updateFormalPreview();
    ['pda-k', 'pda-sigma', 'pda-gamma', 'pda-s', 'pda-f'].forEach(id =>
      document.getElementById(id)?.addEventListener('input', updateFormalPreview)
    );

    document.getElementById('pda-lab-sel')?.addEventListener('change', e => {
      pdaProbKey = (e.target as HTMLSelectElement).value;
      renderPdaLab(body, pdaLabMode);
    });
    document.getElementById('pda-tpl-btn')?.addEventListener('click', () =>
      appendLine('pda-delta', '((s, e, e), (f, e))')
    );
    document.getElementById('pda-lab-add-tr')?.addEventListener('click', () => {
      const f = (document.getElementById('pda-lab-tr-from') as HTMLInputElement).value.trim() || 's';
      const inp = (document.getElementById('pda-lab-tr-in') as HTMLInputElement).value.trim() || 'e';
      const pop = (document.getElementById('pda-lab-tr-pop') as HTMLInputElement).value.trim() || 'e';
      const to = (document.getElementById('pda-lab-tr-to') as HTMLInputElement).value.trim() || 's';
      const push = (document.getElementById('pda-lab-tr-push') as HTMLInputElement).value.trim() || 'e';
      appendLine('pda-delta', `((${f}, ${inp}, ${pop}), (${to}, ${push}))`);
    });
    document.getElementById('pda-lab-hint')?.addEventListener('click', () => {
      document.getElementById('pda-lab-fb')!.innerHTML = `<div class="text-cyanx">💡 Hint: ${escapeHtml(p.hint)}</div>`;
    });
    document.getElementById('pda-lab-reveal')?.addEventListener('click', () => {
      (document.getElementById('pda-k') as HTMLInputElement).value = p.k;
      (document.getElementById('pda-sigma') as HTMLInputElement).value = p.sigma;
      (document.getElementById('pda-gamma') as HTMLInputElement).value = p.gamma;
      (document.getElementById('pda-s') as HTMLInputElement).value = 's';
      (document.getElementById('pda-f') as HTMLInputElement).value = p.f;
      (document.getElementById('pda-delta') as HTMLTextAreaElement).value = p.model;
      updateFormalPreview();
    });
    document.getElementById('pda-lab-check')?.addEventListener('click', () => {
      const res = gradePdaFormal({
        kStr: (document.getElementById('pda-k') as HTMLInputElement).value,
        sigmaStr: (document.getElementById('pda-sigma') as HTMLInputElement).value,
        gammaStr: (document.getElementById('pda-gamma') as HTMLInputElement).value,
        startState: (document.getElementById('pda-s') as HTMLInputElement).value,
        fStr: (document.getElementById('pda-f') as HTMLInputElement).value,
        reqSigmaStr: p.sigma,
        rawDelta: (document.getElementById('pda-delta') as HTMLTextAreaElement).value,
        pos: p.pos,
        neg: p.neg
      });
      const fb = document.getElementById('pda-lab-fb')!;
      if (res.syntaxErrors.length > 0 || res.transitions.length === 0 || res.formalErrors.length > 0) {
        const errs = [...res.formalErrors, ...res.syntaxErrors];
        fb.innerHTML = `<div class="text-cyanx mb-2">${escapeHtml(res.formalSummary)}</div><div class="text-rosex space-y-1">${
          errs.length ? errs.map(e => `<div>&bull; ${escapeHtml(e)}</div>`).join('') : 'Please enter at least one transition in Δ.'
        }</div>`;
        return;
      }
      if (res.allPassed) markSolved(`pda_${pdaProbKey}`);

      const rowsHtml = res.rows
        .map(
          r =>
            `<div class="${r.ok ? 'text-mint' : 'text-rosex'}">${r.ok ? '✓' : '✗'} ${r.isPos ? 'Accept' : 'Reject'} "${escapeHtml(r.str)}"</div>`
        )
        .join('');
      let html = `<div class="text-cyanx mb-2 pb-2 border-b border-border">${escapeHtml(res.formalSummary)}</div>`;
      html += `<div class="grid grid-cols-2 gap-1.5 mb-3">${rowsHtml}</div>`;
      html += `<div class="font-bold mb-3 ${res.allPassed ? 'text-mint' : 'text-amberx'}">Simulation Score: ${res.passCount} / ${res.totalCount} ${res.allPassed ? '— PASSED ✓' : ''}</div>`;
      if (res.sampleTrace) {
        html += `<div class="pt-2 border-t border-border"><div class="text-cyanx mb-1">Generated Trace for "${escapeHtml(res.sampleStr)}":</div><table class="w-full text-left text-[11px]"><thead><tr class="text-muted border-b border-border"><th>State</th><th>Input</th><th>Stack</th><th>Trans.</th></tr></thead><tbody>${res.sampleTrace.map(r => `<tr class="text-ink"><td>${escapeHtml(r.state)}</td><td>${escapeHtml(r.input)}</td><td>${escapeHtml(r.stack)}</td><td>${escapeHtml(r.trans)}</td></tr>`).join('')}</tbody></table></div>`;
      }
      fb.innerHTML = html;
    });
  } else {
    document.getElementById('tr-sel')?.addEventListener('change', e => {
      traceSelKey = (e.target as HTMLSelectElement).value;
      renderPdaLab(body, pdaLabMode);
    });
    document.getElementById('tr-fill')?.addEventListener('click', () => {
      body.querySelectorAll<HTMLInputElement>('.tr-inp').forEach(i => (i.value = i.dataset.ans || ''));
    });
    document.getElementById('tr-verify')?.addEventListener('click', () => {
      const inps = body.querySelectorAll<HTMLInputElement>('.tr-inp');
      let ok = 0;
      inps.forEach(i => {
        const good = normEpsilon(i.value.trim()) === i.dataset.ans;
        if (good) ok++;
        i.className = `tr-inp w-20 rounded-lg px-2 py-1 text-xs mono text-ink border ${good ? 'border-mint bg-mint/15' : 'border-rosex bg-rosex/15'}`;
      });
      if (ok === inps.length) markSolved(`tr_${traceSelKey}`);
      document.getElementById('tr-summary')!.innerHTML = `<span class="${ok === inps.length ? 'text-mint font-bold' : 'text-amberx'}">${ok}/${inps.length} correct</span>`;
    });
  }
}

// ============================================================================
// 5. TURING MACHINE CONSTRUCTION LAB
// ============================================================================
function renderTMLab(body: HTMLElement): void {
  const keys = Object.keys(TM_LAB_PROBLEMS).filter(
    k => currentDiff === 'all' || TM_LAB_PROBLEMS[k].diff === currentDiff
  );
  if (!keys.includes(tmProbKey) && keys.length) tmProbKey = keys[0];
  const p = TM_LAB_PROBLEMS[tmProbKey];
  const isNewProb = labTmForKey !== tmProbKey;
  labTmForKey = tmProbKey;

  body.innerHTML = `
    <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <h2 class="text-lg font-bold text-ink">Turing Machine Construction Lab</h2>
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border uppercase ${diffBadgeClass(p.diff)}">${p.diff}</span>
        </div>
        <select id="tm-lab-sel" class="bg-bg border border-border rounded-xl px-3 py-2 text-xs mono text-ink">
          ${keys.map(k => `<option value="${k}" ${k === tmProbKey ? 'selected' : ''}>${escapeHtml(TM_LAB_PROBLEMS[k].label)}</option>`).join('')}
        </select>
      </div>
      <p class="text-sm text-cyanx bg-bg border border-border rounded-xl p-3.5 font-medium">${escapeHtml(p.prompt)}</p>

      <div id="tm-lab-builder-host"></div>

      <div class="flex flex-wrap items-center gap-2">
        <button id="tm-lab-check" class="btn-press px-5 py-2 rounded-full bg-invertbg text-invertink font-bold text-xs">Simulate &amp; Grade TM</button>
        <button id="tm-lab-hint" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs text-cyanx font-medium">Hint</button>
        <button id="tm-lab-reveal" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs text-amberx font-medium">Reveal on Canvas</button>
      </div>

      <div id="tm-lab-fb" class="p-4 rounded-xl bg-bg border border-border text-xs mono text-muted space-y-2 overflow-x-auto">
        Build your Macro TM visually using the Playground tools above and click <strong>Simulate &amp; Grade TM</strong>.
      </div>
    </div>
  `;

  mountTmLabBuilder(
    document.getElementById('tm-lab-builder-host')!,
    isNewProb ? '> s0: L_# @120,160' : undefined
  );

  document.getElementById('tm-lab-sel')?.addEventListener('change', e => {
    tmProbKey = (e.target as HTMLSelectElement).value;
    renderTMLab(body);
  });
  document.getElementById('tm-lab-hint')?.addEventListener('click', () => {
    document.getElementById('tm-lab-fb')!.innerHTML = `<div class="text-cyanx">💡 Hint: ${escapeHtml(p.hint)}</div>`;
  });
  document.getElementById('tm-lab-reveal')?.addEventListener('click', () => {
    setTmLabDsl(p.modelDsl);
  });
  document.getElementById('tm-lab-check')?.addEventListener('click', () => {
    const machine = getTmLabMachine();
    const fb = document.getElementById('tm-lab-fb')!;

    if (!machine || machine.nodes.length === 0) {
      fb.innerHTML = `<div class="text-rosex">Please add at least one start block on the canvas first.</div>`;
      return;
    }

    let passCount = 0;
    const rows = p.tests.map(t => {
      const res = simulateMachine(machine, t.input);
      const ok = !res.error && res.finalSummary?.output === t.expected && res.finalSummary?.leftmostOk;
      if (ok) passCount++;
      const gotText = res.error
        ? res.error
        : `${res.finalSummary?.formatted ?? 'ERR'}${res.finalSummary?.leftmostOk ? '' : ' (Leftmost Rule ✗)'}`;
      return `<div class="${ok ? 'text-mint' : 'text-rosex'}">${ok ? '✓' : '✗'} #${escapeHtml(t.input)}# → expected #${escapeHtml(t.expected)}# · got ${escapeHtml(gotText)}</div>`;
    });

    const allPassed = passCount === p.tests.length;
    if (allPassed) markSolved(`tm_${tmProbKey}`);

    fb.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">${rows.join('')}</div>
      <div class="font-bold pt-2 border-t border-border ${allPassed ? 'text-mint' : 'text-amberx'}">
        Simulation Score: ${passCount} / ${p.tests.length} ${allPassed ? '— PASSED (+ Leftmost Rule) ✓' : ''}
      </div>
    `;
  });
}

function renderConvLab(body: HTMLElement): void {
  const d = CONVERSION_PROBLEMS[convProbKey];
  body.innerHTML = `
    <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <h2 class="text-lg font-bold text-ink">Conversions Practice</h2>
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-purplex/15 text-purplex border border-purplex/40">Review Only</span>
        </div>
        <select id="c2-sel" class="bg-bg border border-border rounded-xl px-3 py-2 text-xs mono text-ink">
          ${Object.keys(CONVERSION_PROBLEMS).map(k => `<option value="${k}" ${k === convProbKey ? 'selected' : ''}>${escapeHtml(CONVERSION_PROBLEMS[k].label)}</option>`).join('')}
        </select>
      </div>
      <p class="text-xs text-muted">${escapeHtml(d.desc)}</p>
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-6">
          ${
            d.svg
              ? `<div class="bg-bg border border-border rounded-xl p-3 overflow-x-auto"><svg viewBox="0 0 500 200" class="w-full h-auto min-w-[380px]"><defs><marker id="arr-def" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--svg-edge-def)" /></marker></defs>${d.svg}</svg></div>`
              : `<div class="p-4 rounded-xl bg-bg border border-border mono text-xs text-ink space-y-1">${d.rgHtml || ''}</div>`
          }
        </div>
        <div class="lg:col-span-6 space-y-3">
          <textarea id="c2-rules" rows="8" placeholder="Write your converted rules/transitions (one per line)..." class="w-full bg-bg border border-border rounded-xl p-3 text-xs mono text-ink focus:outline-none focus:border-cyanx"></textarea>
          <div class="flex gap-2">
            <button id="c2-check" class="btn-press px-5 py-2 rounded-full bg-invertbg text-invertink font-bold text-xs">Check Conversion</button>
            <button id="c2-reveal" class="btn-press px-3.5 py-2 rounded-full bg-surface2 border border-border text-xs text-amberx">Reveal</button>
          </div>
          <div id="c2-fb" class="p-3 rounded-xl bg-bg border border-border text-xs mono text-muted">Write your conversion and click Check Conversion.</div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('c2-sel')?.addEventListener('change', e => {
    convProbKey = (e.target as HTMLSelectElement).value;
    renderConvLab(body);
  });
  document.getElementById('c2-reveal')?.addEventListener('click', () => {
    (document.getElementById('c2-rules') as HTMLTextAreaElement).value = d.expected.join('\n');
  });
  document.getElementById('c2-check')?.addEventListener('click', () => {
    const userSet = new Set(
      normEpsilon((document.getElementById('c2-rules') as HTMLTextAreaElement).value)
        .split('\n')
        .map(l => l.replace(/\s+/g, '').replace('→', '->'))
        .filter(Boolean)
    );
    const missing = d.expected.filter(x => !userSet.has(x));
    const extra = [...userSet].filter(x => !d.expected.includes(x));
    const fb = document.getElementById('c2-fb')!;
    if (missing.length === 0 && extra.length === 0) {
      markSolved(`conv_${convProbKey}`);
      fb.innerHTML = '<div class="text-mint font-bold">✓ 100% Exact Conversion!</div>';
    } else {
      fb.innerHTML =
        (missing.length ? `<div class="text-rosex">✗ Missing: ${escapeHtml(missing.join(', '))}</div>` : '') +
        (extra.length ? `<div class="text-amberx">! Extra: ${escapeHtml(extra.join(', '))}</div>` : '');
    }
  });
}

function renderQuizLab(body: HTMLElement, activeTopic: TopicId | 'all'): void {
  const indices = QUIZ_QUESTIONS.map((q, i) => ({ q, i })).filter(
    ({ q }) =>
      (activeTopic === 'all' || q.topic === activeTopic) &&
      (currentDiff === 'all' || q.diff === currentDiff)
  );
  const counts = { easy: 0, medium: 0, hard: 0 };
  const totals = { easy: 0, medium: 0, hard: 0 };
  indices.forEach(({ q, i }) => {
    totals[q.diff]++;
    if (quizAnswered[i] && quizSelected[i] === q.ans) counts[q.diff]++;
  });
  const totalScore = counts.easy + counts.medium + counts.hard;

  body.innerHTML = `
    <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span class="text-xs font-semibold uppercase tracking-wider text-amberx">Exam Readiness Check</span>
          <h2 class="text-lg font-bold text-ink">${activeTopic === 'all' ? `Comprehensive ToC Quiz (${indices.length} Questions)` : `Topic Quiz (${indices.length} Questions)`}</h2>
        </div>
        <div class="flex flex-wrap gap-2 mono text-xs">
          <span class="px-2.5 py-1 rounded-full bg-bg border border-mint/40 text-mint">Easy: ${counts.easy}/${totals.easy}</span>
          <span class="px-2.5 py-1 rounded-full bg-bg border border-amberx/40 text-amberx">Med: ${counts.medium}/${totals.medium}</span>
          <span class="px-2.5 py-1 rounded-full bg-bg border border-rosex/40 text-rosex">Hard: ${counts.hard}/${totals.hard}</span>
          <span class="px-3 py-1 rounded-full bg-mint/15 border border-mint/50 text-mint font-bold">Total: ${totalScore} / ${indices.length}</span>
        </div>
      </div>

      <div class="space-y-4">
        ${indices
          .map(({ q: item, i: qIdx }, displayIdx) => {
            const answered = quizAnswered[qIdx];
            const picked = quizSelected[qIdx];
            const isCorrect = picked === item.ans;
            return `
            <div class="p-4 rounded-xl bg-bg border border-border space-y-2.5">
              <div class="flex items-start justify-between gap-2">
                <div class="text-sm font-semibold text-ink"><span class="mono text-cyanx mr-1">Q${displayIdx + 1}.</span> ${escapeHtml(item.q)}</div>
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border shrink-0 ${diffBadgeClass(item.diff)}">${item.diff}</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                ${item.opts
                  .map((opt, oIdx) => {
                    let cls = 'border-border bg-surface text-ink hover:border-ink/40';
                    if (answered && picked === oIdx) {
                      cls = isCorrect
                        ? 'border-mint bg-mint/15 text-mint font-semibold'
                        : 'border-rosex bg-rosex/15 text-rosex font-semibold';
                    }
                    return `<button data-qz-q="${qIdx}" data-qz-o="${oIdx}" class="btn-press text-left px-3.5 py-2.5 rounded-xl border text-xs mono transition-all ${cls}">${escapeHtml(opt)}</button>`;
                  })
                  .join('')}
              </div>
              ${
                answered
                  ? `<div class="text-xs mono pt-1 ${isCorrect ? 'text-mint' : 'text-rosex'}">${isCorrect ? '✓ Correct! ' : '✗ Incorrect. '}${escapeHtml(item.exp)}</div>`
                  : ''
              }
            </div>`;
          })
          .join('')}
      </div>
    </div>
  `;

  body.querySelectorAll<HTMLButtonElement>('[data-qz-q]').forEach(btn => {
    btn.addEventListener('click', () => {
      const qIdx = parseInt(btn.dataset.qzQ!, 10);
      const oIdx = parseInt(btn.dataset.qzO!, 10);
      if (quizAnswered[qIdx]) return;
      quizAnswered[qIdx] = true;
      quizSelected[qIdx] = oIdx;
      if (oIdx === QUIZ_QUESTIONS[qIdx].ans) markSolved(`q_${qIdx}`);
      renderQuizLab(body, activeTopic);
    });
  });
}
