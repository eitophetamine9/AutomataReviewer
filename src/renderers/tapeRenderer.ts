import type { TMStep } from '../types/turing';
import { escapeHtml } from '../utils/dom';

export function renderTapeHTML(step: TMStep | null | undefined): string {
  if (!step || !step.tape) {
    return '<div class="text-xs font-mono text-muted py-3">No tape loaded.</div>';
  }
  const start = Math.max(0, step.origin - 1);
  let lastUsed = Math.max(step.origin + 5, step.head + 2);
  for (let i = step.tape.length - 1; i >= start; i--) {
    if (step.tape[i] !== '#') {
      lastUsed = Math.max(lastUsed, i + 2);
      break;
    }
  }
  const end = Math.min(step.tape.length - 1, lastUsed);
  let cells = '';
  for (let i = start; i <= end; i++) {
    const ch = step.tape[i];
    const isHead = i === step.head;
    const isOrigin = i === step.origin;
    cells += `
      <div class="flex flex-col items-center shrink-0">
        <div class="text-[10px] font-mono mb-0.5 ${isHead ? 'text-cyanx font-bold' : 'text-transparent'}">&#9660;</div>
        <div class="tape-cell w-9 h-9 rounded-lg border flex items-center justify-center font-mono text-xs font-bold ${
          isHead
            ? 'tape-cell-head bg-cyanx/15 border-cyanx text-ink'
            : isOrigin
              ? 'bg-surface border-amberx/60 text-amberx'
              : ch === '#'
                ? 'bg-surface/60 border-border text-subtle'
                : 'bg-surface border-border text-ink'
        }">${escapeHtml(ch)}</div>
        <div class="text-[9px] font-mono mt-1 ${isOrigin ? 'text-amberx font-bold' : 'text-subtle'}">${i - step.origin}</div>
      </div>`;
  }
  return `<div class="flex items-center gap-1.5 overflow-x-auto py-1">${cells}</div>`;
}
