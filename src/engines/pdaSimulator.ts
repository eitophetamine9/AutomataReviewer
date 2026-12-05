import type { ParsedPDATransition } from '../types/pda';
import { normEpsilon } from '../utils/notation';

export function parsePdaTransitions(rawText: string): {
  transitions: ParsedPDATransition[];
  errors: string[];
} {
  const lines = normEpsilon(rawText)
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);
  const transitions: ParsedPDATransition[] = [];
  const errors: string[] = [];

  lines.forEach((line, idx) => {
    const cleaned = line.replace(/^\d+[.):]?\s*/, '');
    const m = cleaned.match(
      /^\(\s*\(\s*([^,]+?)\s*,\s*([^,]+?)\s*,\s*([^)]+?)\s*\)\s*,\s*\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)\s*\)$/
    );
    if (!m) {
      const mParen = cleaned.match(
        /^\(\(\s*([^,]+?)\s*,\s*(['"]?[()]['"]?|e)\s*,\s*(['"]?[()]['"]?|e)\s*\),\(\s*([^,]+?)\s*,\s*(['"]?[()]['"]?|e)\s*\)\)$/
      );
      if (mParen) {
        const stripQ = (x: string) => x.replace(/^['"]|['"]$/g, '');
        transitions.push({
          num: idx + 1,
          from: mParen[1].trim(),
          read: stripQ(mParen[2].trim()),
          pop: stripQ(mParen[3].trim()),
          to: mParen[4].trim(),
          push: stripQ(mParen[5].trim())
        });
        return;
      }
      errors.push(`Line ${idx + 1} invalid syntax: "${line}"`);
      return;
    }
    const stripQ = (x: string) => x.trim().replace(/^['"]|['"]$/g, '');
    transitions.push({
      num: idx + 1,
      from: stripQ(m[1]),
      read: stripQ(m[2]),
      pop: stripQ(m[3]),
      to: stripQ(m[4]),
      push: stripQ(m[5])
    });
  });

  return { transitions, errors };
}

export interface PDABfsTraceRow {
  state: string;
  input: string;
  stack: string;
  trans: string;
}

export function simulatePdaBfs(
  transitions: ParsedPDATransition[],
  finalStates: Set<string>,
  inputStr: string,
  startState = 's'
): { accepted: boolean; trace: PDABfsTraceRow[] | null } {
  const goalInput = inputStr === 'e' ? '' : inputStr;
  const startNode = {
    state: startState,
    rem: goalInput,
    stack: '',
    trace: [{ state: startState, input: goalInput || 'e', stack: 'e', trans: '—' }]
  };
  const queue = [startNode];
  const visited = new Set<string>([`${startState}|${goalInput}|`]);
  let steps = 0;
  const MAX_STEPS = 4500;

  while (queue.length > 0 && steps < MAX_STEPS) {
    steps++;
    const cur = queue.shift()!;
    if (cur.rem === '' && cur.stack === '' && finalStates.has(cur.state)) {
      return { accepted: true, trace: cur.trace };
    }
    for (const t of transitions) {
      if (t.from !== cur.state) continue;
      const reqRead = t.read === 'e' ? '' : t.read;
      const reqPop = t.pop === 'e' ? '' : t.pop;
      const addPush = t.push === 'e' ? '' : t.push;

      if (!cur.rem.startsWith(reqRead)) continue;
      if (!cur.stack.startsWith(reqPop)) continue;

      const nextRem = cur.rem.slice(reqRead.length);
      const nextStack = addPush + cur.stack.slice(reqPop.length);
      if (nextStack.length > goalInput.length * 2 + 6) continue;

      const key = `${t.to}|${nextRem}|${nextStack}`;
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({
          state: t.to,
          rem: nextRem,
          stack: nextStack,
          trace: [
            ...cur.trace,
            { state: t.to, input: nextRem || 'e', stack: nextStack || 'e', trans: String(t.num) }
          ]
        });
      }
    }
  }
  return { accepted: false, trace: null };
}
