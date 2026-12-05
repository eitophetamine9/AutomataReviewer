import { TM_MACHINES } from '../data/tmMachines';
import { simulateMachine } from '../engines/tmEngine';
import { escapeHtml } from '../utils/dom';

export function openAuditModal(): void {
  const modal = document.getElementById('audit-modal');
  const summaryEl = document.getElementById('audit-summary');
  const resultsEl = document.getElementById('audit-results');
  if (!modal || !summaryEl || !resultsEl) return;
  modal.classList.remove('hidden');

  let totalCases = 0;
  let passedCases = 0;
  let html = '';

  TM_MACHINES.forEach(m => {
    let mPass = 0;
    const fails: string[] = [];
    (m.presets || []).forEach(p => {
      totalCases++;
      const res = simulateMachine(m, p.value);
      const ok = !res.error && res.finalSummary?.output === p.expected && res.finalSummary?.leftmostOk;
      if (ok) {
        passedCases++;
        mPass++;
      } else {
        fails.push(
          `#${p.value}# -> got ${res.finalSummary ? res.finalSummary.formatted : 'ERR'} (expected #${p.expected}#, leftmost=${res.finalSummary ? res.finalSummary.leftmostOk : false})`
        );
      }
    });
    const allOk = mPass === (m.presets || []).length;
    html += `
      <div class="p-3 rounded-xl border ${allOk ? 'bg-mint/10 border-mint/30' : 'bg-rosex/10 border-rosex/40'}">
        <div class="flex items-center justify-between gap-2">
          <span class="${allOk ? 'text-mint' : 'text-rosex'} font-bold">${allOk ? '&#10003;' : '&#10007;'} [${escapeHtml((m.category || '').toUpperCase())}] ${escapeHtml(m.name || '')}</span>
          <span class="text-muted">${mPass}/${(m.presets || []).length}</span>
        </div>
        ${fails.length ? `<div class="mt-1 text-rosex text-[11px]">${fails.map(escapeHtml).join('<br>')}</div>` : ''}
      </div>`;
  });

  summaryEl.innerHTML = `<span class="${passedCases === totalCases ? 'text-mint' : 'text-rosex'} font-bold">Total: ${passedCases} / ${totalCases} test cases passed across ${TM_MACHINES.length} machines (Expected Output + Leftmost Rule).</span>`;
  resultsEl.innerHTML = html;
}

export function closeAuditModal(): void {
  document.getElementById('audit-modal')?.classList.add('hidden');
}
