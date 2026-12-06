import { PDA_EXAMPLES, PDA_PATTERNS } from '../data/pdaData';
import type { DifficultyFilter } from '../types/common';
import { escapeHtml } from '../utils/dom';
import { diffTextClass } from '../utils/notation';

let pbIdx = 0;
let diffFilter: DifficultyFilter = 'all';
let pdaIdx = 0;
let traceKey = Object.keys(PDA_EXAMPLES[0].traces)[0];
let stepIdx = 0;
let timer: number | undefined;

function stopTimer(): void {
  if (timer !== undefined) {
    window.clearInterval(timer);
    timer = undefined;
  }
}

export function mountPdaView(container: HTMLElement): void {
  render(container);
}

function render(container: HTMLElement): void {
  const filtered = PDA_EXAMPLES.map((p, i) => ({ ...p, origIdx: i })).filter(
    p => diffFilter === 'all' || p.diff === diffFilter
  );
  if (!filtered.some(p => p.origIdx === pdaIdx) && filtered.length) {
    pdaIdx = filtered[0].origIdx;
    traceKey = Object.keys(PDA_EXAMPLES[pdaIdx].traces)[0];
    stepIdx = 0;
  }

  const pb = PDA_PATTERNS[pbIdx];
  const pda = PDA_EXAMPLES[pdaIdx];
  const trace = pda.traces[traceKey];
  const cur = trace[stepIdx];

  const stackHtml =
    cur.stack === 'e' || !cur.stack
      ? '<div class="text-xs mono text-subtle italic py-4">e (empty stack)</div>'
      : cur.stack
          .split('')
          .map(
            (ch, i) =>
              `<div class="stack-item w-full py-1.5 rounded-lg text-center mono text-sm font-bold border ${i === 0 ? 'bg-cyanx/15 border-cyanx text-cyanx' : 'bg-surface2 border-border text-ink'}">${escapeHtml(ch)}${i === 0 ? ' <span class="text-[10px] font-normal">(top)</span>' : ''}</div>`
          )
          .join('');

  container.innerHTML = `
    <div class="space-y-6">
      <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-4">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
          <div>
            <span class="mono text-[11px] font-semibold uppercase tracking-wider text-mint">04 · Pushdown Automata</span>
            <h2 class="text-xl font-bold text-ink tracking-tight">How to Construct Any PDA from Scratch: 4-Pattern Playbook</h2>
          </div>
          <div class="mono text-xs bg-bg border border-mint/30 rounded-full px-3.5 py-1.5 text-muted self-start lg:self-auto">
            Accept iff: <span class="text-mint font-bold">Input = e</span>, <span class="text-mint font-bold">Stack = e</span>, <span class="text-mint font-bold">State ∈ F</span>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          ${PDA_PATTERNS.map(
            (item, i) => `
            <button data-pda-pb="${i}" class="card-hover btn-press text-left p-3.5 rounded-xl border ${i === pbIdx ? 'border-mint bg-mint/10' : 'border-border bg-bg hover:border-ink/30'}">
              <div class="text-xs font-bold ${i === pbIdx ? 'text-mint' : 'text-ink'}">${escapeHtml(item.title)}</div>
              <div class="mono text-[10px] text-muted mt-0.5 truncate">${escapeHtml(item.tag)}</div>
            </button>`
          ).join('')}
        </div>

        <div class="p-4 rounded-xl bg-bg border border-border grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="lg:col-span-6 space-y-2">
            <div class="text-xs font-semibold uppercase text-cyanx">Design Strategy</div>
            <div class="mono text-sm text-amberx font-bold">${escapeHtml(pb.template)}</div>
            <p class="text-xs text-muted leading-relaxed">${escapeHtml(pb.why)}</p>
          </div>
          <div class="lg:col-span-6 bg-surface border border-border rounded-xl p-3 mono text-xs text-mint whitespace-pre-wrap">${escapeHtml(pb.example)}</div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
          <div class="lg:col-span-6 p-3.5 rounded-xl bg-bg border border-border space-y-2">
            <div class="font-mono font-bold text-cyanx uppercase">CS313 Formal Definition (Answering Checklist)</div>
            <div class="mono text-ink bg-surface border border-border rounded-lg p-2.5">
              PDA <span class="text-amberx font-bold">M = (K, Σ, Γ, s, F)</span> and <span class="text-mint font-bold">Δ = { ((p, a, β), (q, γ)), ... }</span>
            </div>
            <div class="text-muted leading-relaxed">
              &bull; <span class="mono text-ink font-semibold">K</span>: Finite set of states (must include start <span class="mono">s</span> and every state in <span class="mono">F</span> &amp; <span class="mono">Δ</span>)<br/>
              &bull; <span class="mono text-ink font-semibold">Σ</span>: Input alphabet (all non-<span class="mono">e</span> symbols read in <span class="mono">Δ</span>)<br/>
              &bull; <span class="mono text-ink font-semibold">Γ</span>: Stack alphabet (every symbol pushed/popped; use <span class="mono">{S}</span> or <span class="mono">{S, a, b}</span> for CFG&rarr;PDA)<br/>
              &bull; <span class="mono text-ink font-semibold">s ∈ K</span>: Start state &nbsp;&bull; <span class="mono text-ink font-semibold">F ⊆ K</span>: Accepting states
            </div>
          </div>
          <div class="lg:col-span-6 p-3.5 rounded-xl bg-bg border border-mint/30 space-y-2">
            <div class="font-mono font-bold text-mint uppercase">CFG &rarr; Top-Down PDA Note (From G = (V, T, R, S))</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mono text-[11px]">
              <div class="bg-surface border border-border rounded-lg p-2.5 text-muted whitespace-pre-wrap">G = (V, T, R, S)
V = {S, a, b}
T = {a, b}
R = { S -&gt; aSb,
      S -&gt; e }</div>
              <div class="bg-surface border border-border rounded-lg p-2.5 text-ink whitespace-pre-wrap">PDA M = ({s, f}, {a, b}, {S}, s, {f})
and Δ = { ((s, e, e), (f, S)),
  ((f, e, S), (f, aSb)),
  ((f, e, S), (f, e)),
  ((f, a, a), (f, e)),
  ((f, b, b), (f, e)) }</div>
            </div>
            <div class="text-[11px] text-muted">Push <span class="mono text-ink">S</span> on <span class="mono">s &rarr; f</span>, expand each <span class="mono text-ink">A &rarr; w</span> with <span class="mono">((f, e, A), (f, w))</span>, and match terminals via <span class="mono">((f, x, x), (f, e))</span>.</div>
          </div>
        </div>
      </div>

      <div class="bg-surface border border-border rounded-2xl p-4 sm:p-5 space-y-5">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <span class="mono text-[11px] font-semibold uppercase tracking-wider text-cyanx">Interactive Library</span>
            <h3 class="text-lg font-bold text-ink">Worked PDA Examples (13 Patterns · Accepted &amp; Rejected Traces)</h3>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            ${(['all', 'easy', 'medium', 'hard'] as DifficultyFilter[])
              .map(
                d => `<button data-pda-diff="${d}" class="btn-press px-3 py-1.5 rounded-full text-xs font-semibold border ${diffFilter === d ? 'border-cyanx bg-cyanx/15 text-cyanx' : 'border-border bg-bg text-muted hover:text-ink'} capitalize">${d}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex flex-wrap gap-1.5">
            ${filtered
              .map(
                p => `<button data-pda-sel="${p.origIdx}" class="btn-press px-3 py-1.5 rounded-full text-xs font-medium border ${p.origIdx === pdaIdx ? 'border-mint bg-mint/15 text-mint font-semibold' : 'border-border bg-bg text-muted hover:text-ink'}">${escapeHtml(p.label)} <span class="text-[9px] uppercase ${diffTextClass(p.diff)}">●</span></button>`
              )
              .join('')}
          </div>
          <div class="flex flex-wrap items-center gap-1.5 shrink-0">
            ${Object.keys(pda.traces)
              .map(k => {
                const isRej = k.includes('✗');
                return `<button data-pda-tr="${escapeHtml(k)}" class="btn-press px-2.5 py-1 rounded-full text-xs mono border ${k === traceKey ? (isRej ? 'border-rosex bg-rosex/15 text-rosex font-semibold' : 'border-cyanx bg-cyanx/15 text-cyanx font-semibold') : 'border-border bg-bg text-muted hover:text-ink'}">${escapeHtml(k)}</button>`;
              })
              .join('')}
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div class="lg:col-span-6 mono text-xs bg-bg border border-border rounded-xl p-3 text-ink">${escapeHtml(pda.header)}</div>
          <div class="lg:col-span-6 text-xs bg-bg border border-cyanx/30 rounded-xl p-3 text-muted">${pda.mental}</div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="lg:col-span-4 bg-bg border border-border rounded-xl p-3.5 space-y-2">
            <div class="text-xs font-semibold uppercase tracking-wider text-amberx">Transition Relation Δ</div>
            <div class="space-y-1.5 mono text-xs max-h-[340px] overflow-y-auto pr-1">
              ${pda.deltas
                .map(d => {
                  const active = String(d.num) === String(cur.trans);
                  return `<div class="p-2 rounded-lg border ${active ? 'bg-mint/15 border-mint/50 text-mint font-bold' : 'bg-surface border-border text-ink'}"><div><span class="text-amberx">${d.num}.</span> ${escapeHtml(d.text)}</div><div class="text-[10px] text-muted">${escapeHtml(d.note)}</div></div>`;
                })
                .join('')}
            </div>
          </div>

          <div class="lg:col-span-3 bg-bg border border-border rounded-xl p-3.5 flex flex-col justify-between space-y-3">
            <div class="space-y-2">
              <div class="flex items-center justify-between text-xs border-b border-border pb-2">
                <span class="text-muted">State:</span>
                <span class="mono text-lg font-bold ${cur.rejected ? 'text-rosex' : 'text-mint'}">${escapeHtml(cur.state)}</span>
              </div>
              <div class="flex items-center justify-between text-xs border-b border-border pb-2">
                <span class="text-muted">Remaining Input:</span>
                <span class="mono text-sm font-bold text-amberx">${escapeHtml(cur.input)}</span>
              </div>
              <div class="text-[10px] uppercase tracking-wider text-muted pt-1">LIFO Stack (Top ↑)</div>
              <div class="min-h-[160px] max-h-[210px] overflow-y-auto bg-surface border border-border rounded-xl p-2 flex flex-col gap-1.5 items-center justify-start">${stackHtml}</div>
            </div>

            <div class="grid grid-cols-2 gap-1.5 pt-2 border-t border-border">
              <button id="pda-prev" class="btn-press px-2 py-2 rounded-full bg-surface2 border border-border text-xs text-ink">← Prev</button>
              <button id="pda-next" class="btn-press px-2 py-2 rounded-full bg-mint/15 border border-mint/50 text-mint text-xs font-semibold">Next →</button>
              <button id="pda-reset" class="btn-press px-2 py-2 rounded-full bg-surface2 border border-border text-xs text-ink">Reset</button>
              <button id="pda-play" class="btn-press px-2 py-2 rounded-full bg-cyanx/15 border border-cyanx/40 text-cyanx text-xs font-semibold">${timer !== undefined ? 'Pause' : '▶ Play'}</button>
            </div>
          </div>

          <div class="lg:col-span-5 bg-bg border border-border rounded-xl p-3.5 overflow-x-auto">
            <div class="text-xs font-semibold uppercase tracking-wider text-cyanx mb-2">Synchronized Trace Table</div>
            <table class="w-full text-left mono text-xs">
              <thead>
                <tr class="text-muted border-b border-border">
                  <th class="py-1.5 px-2">State</th>
                  <th class="py-1.5 px-2">Input</th>
                  <th class="py-1.5 px-2">Stack</th>
                  <th class="py-1.5 px-2">Trans.</th>
                  <th class="py-1.5 px-2">Remarks</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border/50">
                ${trace
                  .map(
                    (row, idx) => `
                  <tr class="${idx === stepIdx ? (row.rejected ? 'bg-rosex/15 text-rosex font-bold' : 'bg-mint/15 text-mint font-bold') : idx < stepIdx ? 'text-ink' : 'text-subtle'}">
                    <td class="py-1.5 px-2">${escapeHtml(row.state)}</td>
                    <td class="py-1.5 px-2">${escapeHtml(row.input)}</td>
                    <td class="py-1.5 px-2">${escapeHtml(row.stack)}</td>
                    <td class="py-1.5 px-2">${escapeHtml(row.trans)}</td>
                    <td class="py-1.5 px-2">${escapeHtml(row.rem)}</td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>('[data-pda-pb]').forEach(b =>
    b.addEventListener('click', () => {
      pbIdx = parseInt(b.dataset.pdaPb!, 10);
      render(container);
    })
  );
  container.querySelectorAll<HTMLButtonElement>('[data-pda-diff]').forEach(b =>
    b.addEventListener('click', () => {
      stopTimer();
      diffFilter = b.dataset.pdaDiff as DifficultyFilter;
      render(container);
    })
  );
  container.querySelectorAll<HTMLButtonElement>('[data-pda-sel]').forEach(b =>
    b.addEventListener('click', () => {
      stopTimer();
      pdaIdx = parseInt(b.dataset.pdaSel!, 10);
      traceKey = Object.keys(PDA_EXAMPLES[pdaIdx].traces)[0];
      stepIdx = 0;
      render(container);
    })
  );
  container.querySelectorAll<HTMLButtonElement>('[data-pda-tr]').forEach(b =>
    b.addEventListener('click', () => {
      stopTimer();
      traceKey = b.dataset.pdaTr!;
      stepIdx = 0;
      render(container);
    })
  );

  document.getElementById('pda-next')?.addEventListener('click', () => {
    stopTimer();
    if (stepIdx < trace.length - 1) stepIdx++;
    render(container);
  });
  document.getElementById('pda-prev')?.addEventListener('click', () => {
    stopTimer();
    if (stepIdx > 0) stepIdx--;
    render(container);
  });
  document.getElementById('pda-reset')?.addEventListener('click', () => {
    stopTimer();
    stepIdx = 0;
    render(container);
  });
  document.getElementById('pda-play')?.addEventListener('click', () => {
    if (timer !== undefined) {
      stopTimer();
      render(container);
      return;
    }
    if (stepIdx >= trace.length - 1) stepIdx = 0;
    timer = window.setInterval(() => {
      if (stepIdx < trace.length - 1) stepIdx++;
      else stopTimer();
      render(container);
    }, 850);
    render(container);
  });
}
