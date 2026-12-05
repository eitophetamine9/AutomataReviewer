import type { FAExample, FASimStep } from '../types/finiteAutomata';
import { normEpsilon } from '../utils/notation';

/**
 * Forward BFS reachability over (state, position) supporting:
 * - single-character symbols (e.g. 'a', 'b')
 * - multi-character Lewis & Papadimitriou NFA strings (e.g. 'aa', 'bb', 'aba')
 * - empty-string 'e' transitions (when allowEpsilon is true)
 */
function runPositionalFA(
  statesList: { id: string }[],
  startId: string,
  transitions: { from: string; symbols: string[]; to: string }[],
  str: string,
  allowEpsilon: boolean
): { atPos: Set<string>[]; inFlightAtPos: string[][] } {
  const n = str.length;
  const atPos: Set<string>[] = Array.from({ length: n + 1 }, () => new Set<string>());
  const inFlightAtPos: string[][] = Array.from({ length: n + 1 }, () => []);

  const expandEpsilonAt = (pos: number, seeds: string[]) => {
    const queue = [...seeds];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (atPos[pos].has(cur)) continue;
      atPos[pos].add(cur);
      if (!allowEpsilon) continue;
      for (const t of transitions) {
        if (t.from === cur && t.symbols.includes('e') && !atPos[pos].has(t.to)) {
          queue.push(t.to);
        }
      }
    }
  };

  if (statesList.length > 0 && startId) {
    expandEpsilonAt(0, [startId]);
  }

  for (let pos = 0; pos <= n; pos++) {
    // Re-expand e-closure for any states newly landed at pos via consumed strings
    const existing = [...atPos[pos]];
    if (allowEpsilon) {
      for (const st of existing) {
        const stack = [st];
        while (stack.length > 0) {
          const cur = stack.pop()!;
          for (const t of transitions) {
            if (t.from === cur && t.symbols.includes('e') && !atPos[pos].has(t.to)) {
              atPos[pos].add(t.to);
              stack.push(t.to);
            }
          }
        }
      }
    }

    for (const st of atPos[pos]) {
      for (const t of transitions) {
        if (t.from !== st) continue;
        for (const sym of t.symbols) {
          if (sym === 'e' || !sym) continue;
          const nextPos = pos + sym.length;
          if (nextPos <= n && str.startsWith(sym, pos)) {
            atPos[nextPos].add(t.to);
            if (sym.length > 1) {
              for (let k = pos + 1; k < nextPos; k++) {
                inFlightAtPos[k].push(`${st} --${sym}→ ${t.to}`);
              }
            }
          }
        }
      }
    }
  }

  return { atPos, inFlightAtPos };
}

export function simulateFA(example: FAExample, rawInput: string): FASimStep[] {
  const clean = normEpsilon(rawInput.trim());
  const str = clean === 'e' ? '' : clean;
  const startNode = example.states.find(s => s.start) || example.states[0];
  if (!startNode) return [];
  const acceptSet = new Set(example.states.filter(s => s.accept).map(s => s.id));
  const allowEps = example.kind === 'nfa';

  const { atPos, inFlightAtPos } = runPositionalFA(
    example.states,
    startNode.id,
    example.transitions,
    str,
    allowEps
  );

  const initActive = [...atPos[0]];
  const steps: FASimStep[] = [
    {
      stepNum: 0,
      consumed: '',
      remaining: str || 'e',
      activeStates: initActive,
      symbolRead: '—',
      explanation: allowEps
        ? `Start at e-closure({${startNode.id}}) = {${initActive.join(', ')}}`
        : `Start at initial state ${startNode.id}.`
    }
  ];

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    const active = [...atPos[i + 1]];
    const consumed = str.slice(0, i + 1);
    const remaining = str.slice(i + 1) || 'e';
    const flights = [...new Set(inFlightAtPos[i + 1])];

    let explanation = '';
    if (active.length > 0) {
      explanation = `Read "${ch}" → active: {${active.join(', ')}}`;
      if (flights.length > 0) {
        explanation += ` (plus in-flight: ${flights.join(', ')})`;
      }
    } else if (flights.length > 0) {
      explanation = `Read "${ch}" → advancing multi-char edge: ${flights.join(', ')}`;
    } else {
      explanation = `Read "${ch}" → ∅ (no valid transition — dead branch)`;
    }

    steps.push({
      stepNum: i + 1,
      consumed,
      remaining,
      activeStates: active,
      symbolRead: ch,
      explanation
    });
  }

  const last = steps[steps.length - 1];
  const isAcc = last.activeStates.some(s => acceptSet.has(s));
  last.accepted = isAcc;
  last.rejected = !isAcc;
  last.explanation += isAcc
    ? ' — Input exhausted & accepting state reached ✓'
    : ' — Input exhausted & no accepting state active ✗';

  return steps;
}

export interface ParsedFATable {
  transitions: { from: string; sym: string; to: string }[];
  errors: string[];
}

/**
 * Parses user-entered DFA/NFA transition lines:
 *   q0, a -> q1
 *   q0, a, b -> q1
 *   q0, aa -> q1   (multi-character NFA transition)
 *   q0, e -> q1    (for NFA)
 */
export function parseFATransitions(raw: string): ParsedFATable {
  const lines = normEpsilon(raw)
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);
  const transitions: { from: string; sym: string; to: string }[] = [];
  const errors: string[] = [];

  lines.forEach((line, idx) => {
    const cleaned = line.replace(/[()]/g, '');
    const match = cleaned.match(/^([A-Za-z0-9_]+)\s*,\s*([^->]+?)\s*(?:->|→|=)\s*([A-Za-z0-9_]+)$/);
    if (!match) {
      errors.push(`Line ${idx + 1} invalid: "${line}". Use format: q0, a -> q1`);
      return;
    }
    const from = match[1].trim();
    const syms = match[2]
      .split(/[\s,]+/)
      .map(s => s.trim())
      .filter(Boolean);
    const to = match[3].trim();
    syms.forEach(sym => transitions.push({ from, sym, to }));
  });

  return { transitions, errors };
}

export function testUserFA(
  kind: 'dfa' | 'nfa',
  startState: string,
  acceptStates: Set<string>,
  transitions: { from: string; sym: string; to: string }[],
  rawInput: string
): boolean {
  const clean = normEpsilon(rawInput.trim());
  const str = clean === 'e' ? '' : clean;

  const grouped = transitions.map(t => ({ from: t.from, symbols: [t.sym], to: t.to }));
  const stateSet = new Set<string>([startState]);
  transitions.forEach(t => {
    stateSet.add(t.from);
    stateSet.add(t.to);
  });
  const statesList = [...stateSet].map(id => ({ id }));

  const { atPos } = runPositionalFA(statesList, startState, grouped, str, kind === 'nfa');
  const finalStates = atPos[str.length];
  return [...finalStates].some(s => acceptStates.has(s));
}

export function validateDfaStatesAndCompleteness(
  states: { id: string }[],
  transitions: { from: string; symbols: string[]; to: string }[],
  sigma: string[]
): { qNamingOk: boolean; invalidNames: string[]; issues: string[] } {
  const invalidNames = states.map(s => s.id).filter(id => !/^q\d+$/.test(id));
  const issues: string[] = [];
  if (invalidNames.length > 0) {
    issues.push(`DFA states must use q0 - qn notation (found: ${invalidNames.join(', ')}).`);
  }
  states.forEach(st => {
    sigma.forEach(sym => {
      const matches = transitions.filter(t => t.from === st.id && t.symbols.includes(sym));
      if (matches.length === 0) issues.push(`Missing transition δ(${st.id}, ${sym}).`);
      else if (matches.length > 1) issues.push(`Nondeterministic δ(${st.id}, ${sym}) has ${matches.length} targets.`);
    });
    const hasEps = transitions.some(t => t.from === st.id && t.symbols.includes('e'));
    if (hasEps) issues.push(`DFA state ${st.id} cannot have an e-transition.`);
  });
  return { qNamingOk: invalidNames.length === 0, invalidNames, issues };
}
