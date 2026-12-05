import { normEpsilon } from '../utils/notation';

export function cfgDerivePath(
  startSym: string,
  rulesMap: Record<string, string[]>,
  terminalsSet: Set<string>,
  target: string
): string[] | null {
  const goal = target === 'e' ? '' : target;
  const queue: { str: string; path: string[] }[] = [{ str: startSym, path: [startSym] }];
  const visited = new Set<string>([startSym]);
  let steps = 0;
  const MAX_STEPS = 4500;

  while (queue.length > 0 && steps < MAX_STEPS) {
    steps++;
    const item = queue.shift()!;
    const { str: cur, path } = item;
    if (cur === goal) return path;

    let ntIdx = -1;
    for (let i = 0; i < cur.length; i++) {
      if (!terminalsSet.has(cur[i])) {
        ntIdx = i;
        break;
      }
    }
    if (ntIdx === -1) continue;
    if (!goal.startsWith(cur.slice(0, ntIdx))) continue;

    const nt = cur[ntIdx];
    const prods = rulesMap[nt] || [];
    for (const rhs of prods) {
      const nextStr = cur.slice(0, ntIdx) + (rhs === 'e' ? '' : rhs) + cur.slice(ntIdx + 1);
      let termCount = 0;
      for (const ch of nextStr) {
        if (terminalsSet.has(ch)) termCount++;
      }
      if (termCount > goal.length || nextStr.length > goal.length + 6) continue;
      if (!visited.has(nextStr)) {
        visited.add(nextStr);
        queue.push({ str: nextStr, path: [...path, nextStr || 'e'] });
      }
    }
  }
  return null;
}

export interface GradeGrammarParams {
  sigmaStr: string;
  vStr: string;
  startSym: string;
  rawRules: string;
  mode: 'cfg' | 'non-regular' | 'regular';
  pos: string[];
  neg: string[];
}

export function gradeGrammar({
  sigmaStr,
  vStr,
  startSym,
  rawRules,
  mode,
  pos,
  neg
}: GradeGrammarParams): { html: string; allPassed: boolean } {
  const sigma = new Set(normEpsilon(sigmaStr).split(/[\s,]+/).filter(Boolean));
  const vSet = new Set(normEpsilon(vStr).split(/[\s,]+/).filter(Boolean));
  const lines = normEpsilon(rawRules)
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);
  const issues: string[] = [];
  const rulesMap: Record<string, string[]> = {};
  let isRegular = true;

  for (const t of sigma) {
    if (!vSet.has(t)) {
      issues.push(`Formal error: V must include terminal "${t}" (V = Σ ∪ non-terminals).`);
    }
  }
  if (!vSet.has(startSym) || sigma.has(startSym)) {
    issues.push(`Formal error: Start symbol "${startSym}" must be in V - Σ.`);
  }

  lines.forEach(line => {
    const parts = line.split(/->|→/);
    if (parts.length !== 2) {
      issues.push(`Invalid rule syntax: "${line}"`);
      return;
    }
    const lhs = parts[0].trim();
    const rhsAlts = parts[1]
      .split('|')
      .map(x => x.trim())
      .filter(Boolean);
    if (!rulesMap[lhs]) rulesMap[lhs] = [];
    if (!vSet.has(lhs)) issues.push(`Non-terminal "${lhs}" is missing from V.`);
    rhsAlts.forEach(rhs => {
      rulesMap[lhs].push(rhs);
      if (rhs !== 'e') {
        let ntCount = 0;
        for (let i = 0; i < rhs.length; i++) {
          if (!sigma.has(rhs[i])) {
            ntCount++;
            if (i !== rhs.length - 1 || ntCount > 1) isRegular = false;
          }
        }
      }
    });
  });

  if (mode === 'non-regular' && isRegular && lines.length > 0) {
    issues.push('Constraint failed: Your grammar is a Regular Grammar! This problem requires a NON-regular CFG.');
  }
  if (mode === 'regular' && !isRegular) {
    issues.push('Constraint failed: Not a Regular Grammar! Every RHS may have at most ONE non-terminal, strictly at the rightmost end.');
  }

  let passCount = 0;
  let sampleDeriv: string[] | null = null;
  const resultsHtml: string[] = [];

  pos.forEach(s => {
    const path = cfgDerivePath(startSym, rulesMap, sigma, s);
    const ok = path !== null;
    if (ok) {
      passCount++;
      if (!sampleDeriv && s !== 'e') sampleDeriv = path;
    }
    resultsHtml.push(`<div class="${ok ? 'text-mint' : 'text-rosex'}">${ok ? '✓' : '✗'} Accept "${s}"</div>`);
  });

  neg.forEach(s => {
    const ok = cfgDerivePath(startSym, rulesMap, sigma, s) === null;
    if (ok) passCount++;
    resultsHtml.push(`<div class="${ok ? 'text-mint' : 'text-rosex'}">${ok ? '✓' : '✗'} Reject "${s}"</div>`);
  });

  const total = pos.length + neg.length;
  const allPassed = passCount === total && issues.length === 0;
  let html =
    issues.length > 0
      ? `<div class="space-y-1 mb-2">${issues.map(i => `<div class="text-rosex">✗ ${i}</div>`).join('')}</div>`
      : `<div class="text-mint mb-2">✓ Formal notation (V, Σ, R, S) is valid!</div>`;
  html += `<div class="grid grid-cols-2 gap-1.5 pt-2 border-t border-border">${resultsHtml.join('')}</div>`;
  if (sampleDeriv) {
    html += `<div class="mt-2 pt-2 border-t border-border text-cyanx">Sample Derivation: ${(sampleDeriv as string[]).join(' => ')}</div>`;
  }
  html += `<div class="mt-2 font-bold ${allPassed ? 'text-mint' : 'text-amberx'}">Test Score: ${passCount} / ${total} ${allPassed ? '— PASSED ✓' : ''}</div>`;
  return { html, allPassed };
}
