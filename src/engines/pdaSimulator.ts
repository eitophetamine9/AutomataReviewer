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

export interface GradePdaParams {
  kStr: string;
  sigmaStr: string;
  gammaStr: string;
  startState: string;
  fStr: string;
  reqSigmaStr: string;
  rawDelta: string;
  pos: string[];
  neg: string[];
}

export interface GradePdaResult {
  formalErrors: string[];
  syntaxErrors: string[];
  formalSummary: string;
  transitions: ParsedPDATransition[];
  finalSet: Set<string>;
  startState: string;
  passCount: number;
  totalCount: number;
  allPassed: boolean;
  rows: { str: string; isPos: boolean; ok: boolean }[];
  sampleTrace: PDABfsTraceRow[] | null;
  sampleStr: string;
}

function parseSymbolList(raw: string): string[] {
  const cleaned = normEpsilon(raw)
    .replace(/[{}]/g, ' ')
    .split(/[\s,]+/)
    .map(s => s.trim())
    .filter(s => s && s !== '∅' && s.toLowerCase() !== 'none');
  return [...new Set(cleaned)];
}

export function formatPdaFormalDefinition(
  kList: string[],
  sigmaList: string[],
  gammaList: string[],
  startState: string,
  fList: string[]
): string {
  const fmt = (arr: string[]) => (arr.length ? `{${arr.join(', ')}}` : '∅');
  return `PDA M = (${fmt(kList)}, ${fmt(sigmaList)}, ${fmt(gammaList)}, ${startState || '?'}, ${fmt(fList)})`;
}

export function gradePdaFormal(params: GradePdaParams): GradePdaResult {
  const kList = parseSymbolList(params.kStr);
  const sigmaList = parseSymbolList(params.sigmaStr);
  const gammaList = parseSymbolList(params.gammaStr);
  const fList = parseSymbolList(params.fStr);
  const reqSigma = parseSymbolList(params.reqSigmaStr);
  const startState = normEpsilon(params.startState.trim());

  const kSet = new Set(kList);
  const sigmaSet = new Set(sigmaList);
  const gammaSet = new Set(gammaList);
  const finalSet = new Set(fList);

  const { transitions, errors: syntaxErrors } = parsePdaTransitions(params.rawDelta);
  const formalErrors: string[] = [];

  if (kList.length === 0) formalErrors.push('Formal error: State set K cannot be empty (e.g. s, f).');
  if (!startState) formalErrors.push('Formal error: Start state s is required.');
  else if (kList.length > 0 && !kSet.has(startState)) {
    formalErrors.push(`Formal error: Start state "${startState}" must be included in K.`);
  }

  for (const sym of reqSigma) {
    if (!sigmaSet.has(sym)) {
      formalErrors.push(`Formal error: Input alphabet Σ is missing terminal "${sym}".`);
    }
  }

  if (fList.length === 0) formalErrors.push('Formal error: Accepting set F cannot be empty.');
  else {
    for (const fs of fList) {
      if (kList.length > 0 && !kSet.has(fs)) {
        formalErrors.push(`Formal error: Final state "${fs}" ∈ F is missing from K.`);
      }
    }
  }

  // Allow CFG-to-PDA lecture notation where Γ declares non-Σ stack variables (e.g. Γ = {S})
  // alongside textbook Γ = V (e.g. Γ = {S, a, b}), while still enforcing Γ on direct stack symbols.
  const allowedStack = [...gammaSet].some(sym => !sigmaSet.has(sym))
    ? new Set([...gammaSet, ...sigmaSet])
    : gammaSet;

  transitions.forEach(t => {
    if (kList.length > 0 && !kSet.has(t.from)) {
      formalErrors.push(`Rule #${t.num}: State "${t.from}" must be declared in K.`);
    }
    if (kList.length > 0 && !kSet.has(t.to)) {
      formalErrors.push(`Rule #${t.num}: State "${t.to}" must be declared in K.`);
    }
    if (t.read !== 'e') {
      for (const ch of t.read) {
        if (!sigmaSet.has(ch)) {
          formalErrors.push(`Rule #${t.num}: Input symbol "${ch}" is missing from Σ.`);
          break;
        }
      }
    }
    if (t.pop !== 'e') {
      for (const ch of t.pop) {
        if (!allowedStack.has(ch)) {
          formalErrors.push(`Rule #${t.num}: Popped stack symbol "${ch}" must be declared in Γ.`);
          break;
        }
      }
    }
    if (t.push !== 'e') {
      for (const ch of t.push) {
        if (!allowedStack.has(ch)) {
          formalErrors.push(`Rule #${t.num}: Pushed stack symbol "${ch}" must be declared in Γ.`);
          break;
        }
      }
    }
  });

  const dedupedFormal = [...new Set(formalErrors)];
  const formalSummary = formatPdaFormalDefinition(kList, sigmaList, gammaList, startState, fList);

  let passCount = 0;
  let sampleTrace: PDABfsTraceRow[] | null = null;
  let sampleStr = '';
  const rows: { str: string; isPos: boolean; ok: boolean }[] = [];

  if (syntaxErrors.length === 0 && transitions.length > 0 && dedupedFormal.length === 0) {
    for (const s of params.pos) {
      const res = simulatePdaBfs(transitions, finalSet, s, startState);
      if (res.accepted) {
        passCount++;
        if (!sampleTrace && s !== 'e') {
          sampleTrace = res.trace;
          sampleStr = s;
        }
      }
      rows.push({ str: s, isPos: true, ok: res.accepted });
    }
    for (const s of params.neg) {
      const res = simulatePdaBfs(transitions, finalSet, s, startState);
      const ok = !res.accepted;
      if (ok) passCount++;
      rows.push({ str: s, isPos: false, ok });
    }
  }

  const totalCount = params.pos.length + params.neg.length;
  return {
    formalErrors: dedupedFormal,
    syntaxErrors,
    formalSummary,
    transitions,
    finalSet,
    startState,
    passCount,
    totalCount,
    allPassed: dedupedFormal.length === 0 && syntaxErrors.length === 0 && transitions.length > 0 && passCount === totalCount,
    rows,
    sampleTrace,
    sampleStr
  };
}
