import { PDA_EXAMPLES } from '../data/pdaData';
import { parsePdaTransitions, simulatePdaBfs } from '../engines/pdaSimulator';
import { appendLine, escapeHtml, showToast } from '../utils/dom';
import { normEpsilon } from '../utils/notation';

let pdaStart = 's';
let pdaFinal = 'f';
let pdaTrans = '((s, a, e), (s, a))\n((s, e, e), (f, e))\n((f, b, a), (f, e))';
let pdaInput = 'aabb';
let pdaStepIdx = 0;
let pdaBatchPos = 'e, ab, aabb, aaabbb';
let pdaBatchNeg = 'a, b, aab, abb, ba';

export function mountPdaPlaygroundView(container: HTMLElement): void {
  render(container);
}

function render(container: HTMLElement): void {
  const { transitions, errors } = parsePdaTransitions(pdaTrans);
  const fSet = new Set(normEpsilon(pdaFinal).split(/[\s,]+/).filter(Boolean));
  const cleanIn = normEpsilon(pdaInput.trim()) || 'e';
  const sim = errors.length === 0 ? simulatePdaBfs(transitions, fSet, cleanIn, pdaStart.trim() || 's') : { accepted: false, trace: null };
  const trace = sim.trace || [];
  if (pdaStepIdx >= trace.length) pdaStepIdx = Math.max(0, trace.length - 1);
  const cur = trace[pdaStepIdx] || null;

  const stackHtml =
    !cur || cur.stack === 'e' || !cur.stack
      ? '<div class="text-xs mono text-subtle italic py-4 text-center">e (empty stack)</div>'
      : cur.stack
          .split('')
          .map(
            (ch, i) =>
              `<div class="w-full py-1.5 rounded-lg text-center mono text-sm font-bold border ${i === 0 ? 'bg-cyanx/15 border-cyanx text-cyanx' : 'bg-surface2 border-border text-ink'}">${escapeHtml(ch)}${i === 0 ? ' <span class="text-[10px] font-normal">(top)</span>' : ''}</div>`
          )
          .join('');

  const posArr = normEpsilon(pdaBatchPos).split(',').map(s => s.trim()).filter(Boolean);
  const negArr = normEpsilon(pdaBatchNeg).split(',').map(s => s.trim()).filter(Boolean);

  container.innerHTML = `
    <div class="space-y-4">
      <div class="p-4 rounded-2xl bg-surface border border-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <span class="mono text-[11px] font-semibold uppercase tracking-wider text-mint">Playground · Stack Machine</span>
          <h2 class="text-lg font-bold text-ink tracking-tight">Pushdown Automaton Builder &amp; LIFO Simulator</h2>
        </div>
        <select id="pdapg-preset" class="px-2.5 py-1.5 rounded-xl bg-bg border border-border text-xs font-mono text-ink max-w-xs">
          <option value="">Load worked PDA preset...</option>
          ${PDA_EXAMPLES.map((p, i) => `<option value="${i}">${escapeHtml(p.label)}</option>`).join('')}
        </select>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-6 p-4 rounded-2xl bg-surface border border-border space-y-3 text-xs font-mono">
          <div class="grid grid-cols-2 gap-2">
            <div><label class="block text-[10px] text-muted mb-1">Start State s</label><input id="pdapg-start" value="${escapeHtml(pdaStart)}" class="w-full px-2.5 py-1.5 rounded-xl bg-bg border border-border text-ink" /></div>
            <div><label class="block text-[10px] text-muted mb-1">Accept States F</label><input id="pdapg-final" value="${escapeHtml(pdaFinal)}" class="w-full px-2.5 py-1.5 rounded-xl bg-bg border border-border text-ink" /></div>
          </div>

          <div class="p-3 rounded-xl bg-bg border border-border space-y-2">
            <div class="text-[11px] text-amberx font-bold">Quick Transition Adder: ((p, read, pop), (q, push))</div>
            <div class="grid grid-cols-5 gap-1.5">
              <input id="pdapg-f" value="s" placeholder="from" class="px-2 py-1 rounded bg-surface border border-border text-center text-ink" />
              <input id="pdapg-r" value="a" placeholder="read" class="px-2 py-1 rounded bg-surface border border-border text-center text-ink" />
              <input id="pdapg-po" value="e" placeholder="pop" class="px-2 py-1 rounded bg-surface border border-border text-center text-ink" />
              <input id="pdapg-t" value="s" placeholder="to" class="px-2 py-1 rounded bg-surface border border-border text-center text-ink" />
              <input id="pdapg-pu" value="a" placeholder="push" class="px-2 py-1 rounded bg-surface border border-border text-center text-ink" />
            </div>
            <button id="pdapg-add-rule" class="btn-press w-full py-1 rounded-full bg-surface2 border border-border text-cyanx font-semibold">+ Append Transition</button>
          </div>

          <div>
            <label class="block text-[10px] text-muted mb-1">Transitions Δ</label>
            <textarea id="pdapg-trans" rows="6" class="w-full p-3 rounded-xl bg-bg border border-border text-ink focus:border-cyanx focus:outline-none">${escapeHtml(pdaTrans)}</textarea>
            ${errors.length ? `<div class="mt-1.5 text-rosex">${errors.map(escapeHtml).join('<br>')}</div>` : ''}
          </div>

          <button id="pdapg-run" class="btn-press w-full py-2 rounded-full bg-invertbg text-invertink font-bold">Simulate &amp; Grade Batch</button>
        </div>

        <div class="lg:col-span-6 space-y-4">
          <div class="p-4 rounded-2xl bg-surface border border-border space-y-3 text-xs font-mono">
            <div class="flex flex-wrap items-center gap-2">
              <input id="pdapg-in" value="${escapeHtml(pdaInput)}" placeholder="input (or e)" class="flex-1 min-w-[120px] px-3 py-1.5 rounded-xl bg-bg border border-border text-ink" />
              <button id="pdapg-prev" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border text-ink">&larr;</button>
              <button id="pdapg-next" class="btn-press px-3 py-1.5 rounded-full bg-cyanx/15 border border-cyanx/40 text-cyanx font-bold">Step &rarr;</button>
              <button id="pdapg-reset" class="btn-press px-3 py-1.5 rounded-full bg-surface2 border border-border text-muted">Reset</button>
            </div>

            <div class="grid grid-cols-12 gap-3">
              <div class="col-span-5 p-3 rounded-xl bg-bg border border-border space-y-2">
                <div class="text-[10px] text-muted uppercase">LIFO Stack</div>
                <div class="space-y-1">${stackHtml}</div>
              </div>
              <div class="col-span-7 p-3 rounded-xl bg-bg border border-border space-y-2">
                <div class="flex justify-between text-[10px] text-muted">
                  <span>Trace (${trace.length ? `Step ${pdaStepIdx}/${trace.length - 1}` : 'No accepting path'})</span>
                  <span class="${sim.accepted ? 'text-mint font-bold' : 'text-rosex font-bold'}">${sim.accepted ? 'Accepted ✓' : 'Rejected ✗'}</span>
                </div>
                ${
                  cur
                    ? `<div class="space-y-1 text-ink">
                        <div>State: <span class="text-cyanx font-bold">${escapeHtml(cur.state)}</span></div>
                        <div>Remaining: <span class="text-amberx font-bold">${escapeHtml(cur.input)}</span></div>
                        <div>Rule #: <span class="text-mint font-bold">${escapeHtml(cur.trans)}</span></div>
                      </div>`
                    : `<div class="text-rosex">No computation reached empty input, empty stack &amp; state ∈ F.</div>`
                }
              </div>
            </div>
          </div>

          <div class="p-4 rounded-2xl bg-surface border border-border space-y-2.5 text-xs font-mono">
            <div class="font-bold text-mint uppercase">Batch Verification</div>
            <div class="grid grid-cols-2 gap-2">
              <div><label class="block text-[10px] text-muted mb-1">Accept Strings</label><input id="pdapg-pos" value="${escapeHtml(pdaBatchPos)}" class="w-full px-2.5 py-1 rounded-lg bg-bg border border-border text-mint" /></div>
              <div><label class="block text-[10px] text-muted mb-1">Reject Strings</label><input id="pdapg-neg" value="${escapeHtml(pdaBatchNeg)}" class="w-full px-2.5 py-1 rounded-lg bg-bg border border-border text-rosex" /></div>
            </div>
            <div class="p-3 rounded-xl bg-bg border border-border grid grid-cols-2 gap-1.5">
              ${posArr
                .map(s => {
                  const ok = errors.length === 0 && simulatePdaBfs(transitions, fSet, s, pdaStart.trim() || 's').accepted;
                  return `<div class="${ok ? 'text-mint' : 'text-rosex'}">${ok ? '✓' : '✗'} Accept "${escapeHtml(s)}"</div>`;
                })
                .join('')}
              ${negArr
                .map(s => {
                  const ok = errors.length === 0 && !simulatePdaBfs(transitions, fSet, s, pdaStart.trim() || 's').accepted;
                  return `<div class="${ok ? 'text-mint' : 'text-rosex'}">${ok ? '✓' : '✗'} Reject "${escapeHtml(s)}"</div>`;
                })
                .join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const sync = () => {
    pdaStart = (document.getElementById('pdapg-start') as HTMLInputElement).value;
    pdaFinal = (document.getElementById('pdapg-final') as HTMLInputElement).value;
    pdaTrans = (document.getElementById('pdapg-trans') as HTMLTextAreaElement).value;
    pdaInput = (document.getElementById('pdapg-in') as HTMLInputElement).value;
    pdaBatchPos = (document.getElementById('pdapg-pos') as HTMLInputElement).value;
    pdaBatchNeg = (document.getElementById('pdapg-neg') as HTMLInputElement).value;
  };

  document.getElementById('pdapg-preset')?.addEventListener('change', e => {
    const val = (e.target as HTMLSelectElement).value;
    if (val === '') return;
    const p = PDA_EXAMPLES[parseInt(val, 10)];
    if (!p) return;
    const fMatch = p.header.match(/F\s*=\s*\{([^}]+)\}/);
    pdaStart = 's';
    pdaFinal = fMatch ? fMatch[1].trim() : 'f';
    pdaTrans = p.deltas.map(t => t.text).join('\n');
    pdaInput = Object.keys(p.traces)[0]?.replace(/[^a-zA-Z0-9()e]/g, '') || 'e';
    pdaStepIdx = 0;
    render(container);
    showToast(`Loaded ${p.label}`);
  });

  document.getElementById('pdapg-add-rule')?.addEventListener('click', () => {
    const f = (document.getElementById('pdapg-f') as HTMLInputElement).value.trim() || 's';
    const r = (document.getElementById('pdapg-r') as HTMLInputElement).value.trim() || 'e';
    const po = (document.getElementById('pdapg-po') as HTMLInputElement).value.trim() || 'e';
    const t = (document.getElementById('pdapg-t') as HTMLInputElement).value.trim() || 's';
    const pu = (document.getElementById('pdapg-pu') as HTMLInputElement).value.trim() || 'e';
    appendLine('pdapg-trans', `((${f}, ${r}, ${po}), (${t}, ${pu}))`);
    const ta = document.getElementById('pdapg-trans') as HTMLTextAreaElement | null;
    if (ta) pdaTrans = ta.value;
    render(container);
  });

  document.getElementById('pdapg-run')?.addEventListener('click', () => {
    sync();
    pdaStepIdx = 0;
    render(container);
  });
  document.getElementById('pdapg-in')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      sync();
      pdaStepIdx = 0;
      render(container);
    }
  });
  document.getElementById('pdapg-prev')?.addEventListener('click', () => {
    if (pdaStepIdx > 0) pdaStepIdx--;
    render(container);
  });
  document.getElementById('pdapg-next')?.addEventListener('click', () => {
    if (pdaStepIdx < trace.length - 1) pdaStepIdx++;
    render(container);
  });
  document.getElementById('pdapg-reset')?.addEventListener('click', () => {
    pdaStepIdx = 0;
    render(container);
  });
}
