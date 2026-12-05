import type { TMMachine, TMSimResult, TMStep, TMTapeSummary } from '../types/turing';

interface TapeExecState {
  tape: string[];
  origin: number;
  head: number;
}

export function parseMacroTokens(label: string): string[] {
  const cleaned = label.replace(/\(([YNX])\)/g, '$1').trim();
  if (!cleaned) return [];
  return cleaned.split(/\s+/).filter(Boolean);
}

export function applyMacroToken(
  state: TapeExecState,
  token: string,
  customFuncs: Record<string, string> | null = null,
  depth = 0
): void {
  if (customFuncs && Object.prototype.hasOwnProperty.call(customFuncs, token)) {
    if (depth > 20) throw new Error(`Max function recursion depth exceeded: ${token}`);
    const subTokens = parseMacroTokens(customFuncs[token]);
    for (const sub of subTokens) {
      applyMacroToken(state, sub, customFuncs, depth + 1);
    }
    return;
  }

  const ensureBounds = (): void => {
    while (state.head < 2) {
      state.tape.unshift('#');
      state.head++;
      state.origin++;
    }
    while (state.head >= state.tape.length - 2) {
      state.tape.push('#');
    }
  };

  const stepR = (): void => {
    state.head++;
    ensureBounds();
  };
  const stepL = (): void => {
    state.head--;
    ensureBounds();
  };

  const scanR = (target: string): void => {
    let guard = 0;
    do {
      stepR();
      if (++guard > 400) throw new Error(`Infinite R_${target} scan`);
    } while (state.tape[state.head] !== target);
  };

  const scanL = (target: string): void => {
    let guard = 0;
    do {
      stepL();
      if (++guard > 400) throw new Error(`Infinite L_${target} scan`);
    } while (state.tape[state.head] !== target);
  };

  const powerMatch = token.match(/^([RL])_(.+)\^(\d+)$/);
  if (powerMatch) {
    const dir = powerMatch[1];
    const sym = powerMatch[2];
    const count = parseInt(powerMatch[3], 10);
    for (let i = 0; i < count; i++) {
      if (dir === 'R') scanR(sym);
      else scanL(sym);
    }
    return;
  }

  const scanMatch = token.match(/^([RL])_(.+)$/);
  if (scanMatch) {
    if (scanMatch[1] === 'R') scanR(scanMatch[2]);
    else scanL(scanMatch[2]);
    return;
  }

  if (token === 'R') {
    stepR();
    return;
  }
  if (token === 'L') {
    stepL();
    return;
  }

  if (token === 'E') {
    let guard = 0;
    while (true) {
      stepL();
      if (++guard > 400) throw new Error('Infinite E erase');
      if (state.tape[state.head] === '#') {
        stepR();
        break;
      }
      state.tape[state.head] = '#';
    }
    return;
  }

  if (token === 'S_L') {
    scanL('#');
    let guard = 0;
    while (true) {
      stepR();
      if (++guard > 400) throw new Error('Infinite S_L');
      const sym = state.tape[state.head];
      if (sym === '#') {
        stepL();
        state.tape[state.head] = '#';
        break;
      }
      stepL();
      state.tape[state.head] = sym;
      stepR();
    }
    return;
  }

  if (token === 'S_R') {
    while (true) {
      stepL();
      if (guardCheck(400)) throw new Error('Infinite S_R');
      const sym = state.tape[state.head];
      if (sym === '#') {
        scanR('#');
        break;
      }
      state.tape[state.head] = '#';
      stepR();
      state.tape[state.head] = sym;
      stepL();
    }
    return;
  }

  if (token === 'C') {
    scanL('#');
    let guard = 0;
    while (true) {
      stepR();
      if (++guard > 400) throw new Error('Infinite C');
      const sym = state.tape[state.head];
      if (sym === '#') {
        scanR('#');
        break;
      }
      state.tape[state.head] = '#';
      scanR('#');
      scanR('#');
      state.tape[state.head] = sym;
      scanL('#');
      scanL('#');
      state.tape[state.head] = sym;
    }
    return;
  }

  if (token.length === 1) {
    state.tape[state.head] = token;
    return;
  }

  throw new Error(`Unknown macro token: ${token}`);
}

let srGuard = 0;
function guardCheck(limit: number): boolean {
  srGuard++;
  if (srGuard > limit) {
    srGuard = 0;
    return true;
  }
  return false;
}

export function extractTapeSummary(tape: string[], origin: number, head: number): TMTapeSummary {
  let firstNonBlank = -1;
  let lastNonBlank = -1;
  for (let i = 0; i < tape.length; i++) {
    if (tape[i] !== '#') {
      if (firstNonBlank === -1) firstNonBlank = i;
      lastNonBlank = i;
    }
  }
  if (firstNonBlank === -1) {
    const leftmostOk = head === origin + 1;
    return { output: '', formatted: '##', leftmostOk, firstNonBlank, lastNonBlank };
  }
  const output = tape.slice(firstNonBlank, lastNonBlank + 1).join('');
  const leftmostOk = firstNonBlank === origin + 1 && head === lastNonBlank + 1;
  return {
    output,
    formatted: `#${output}#`,
    leftmostOk,
    firstNonBlank,
    lastNonBlank
  };
}

export function simulateMachine(
  machine: TMMachine,
  rawInput: string,
  maxSteps = 500
): TMSimResult {
  srGuard = 0;
  const cleanInput = rawInput.trim();
  const PAD = 10;
  const tape: string[] = [];
  for (let i = 0; i < PAD; i++) tape.push('#');
  const origin = PAD;
  tape.push('#');
  for (const ch of cleanInput) tape.push(ch);
  tape.push('#');
  for (let i = 0; i < 20; i++) tape.push('#');

  const head = origin + cleanInput.length + 1;
  const startNode = machine.nodes.find(n => n.start) || machine.nodes[0];
  if (!startNode) {
    return { steps: [], halted: true, error: 'Machine has no start node.', finalSummary: null };
  }

  const nodeMap = new Map(machine.nodes.map(n => [n.id, n]));
  const state: TapeExecState = { tape: [...tape], origin, head };
  const steps: TMStep[] = [
    {
      stepNum: 0,
      nodeId: null,
      action: `Initial tape #${cleanInput}# (head on rightmost #)`,
      edgeLabel: '',
      tape: [...state.tape],
      origin: state.origin,
      head: state.head
    }
  ];

  let currentId: string | null = startNode.id;
  let error: string | null = null;
  let stepCount = 0;

  while (currentId && stepCount < maxSteps) {
    stepCount++;
    const node = nodeMap.get(currentId);
    if (!node) {
      error = `Missing node: ${currentId}`;
      break;
    }

    try {
      const tokens = parseMacroTokens(node.label);
      for (const tok of tokens) {
        srGuard = 0;
        applyMacroToken(state, tok, machine.customFuncs || null, 0);
      }
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
      steps.push({
        stepNum: stepCount,
        nodeId: node.id,
        action: `Error in [${node.label}]: ${error}`,
        edgeLabel: '',
        tape: [...state.tape],
        origin: state.origin,
        head: state.head
      });
      break;
    }

    const sym = state.tape[state.head];
    const outgoing = machine.edges.filter(e => e.from === node.id);

    let matchedEdge = outgoing.find(e => e.on === '' || e.on === null || e.on === undefined);
    if (!matchedEdge) {
      matchedEdge = outgoing.find(e => Array.isArray(e.on) && e.on.includes(sym));
    }
    if (!matchedEdge) {
      matchedEdge = outgoing.find(e => e.on === 'OTHER');
    }

    steps.push({
      stepNum: stepCount,
      nodeId: node.id,
      edgeIdx: matchedEdge ? machine.edges.indexOf(matchedEdge) : -1,
      action: `Execute [${node.label}] -> read ${sym}${matchedEdge ? '' : ' (HALT)'}`,
      edgeLabel: matchedEdge
        ? matchedEdge.label || (matchedEdge.on ? String(matchedEdge.on) : 'ε')
        : 'HALT',
      tape: [...state.tape],
      origin: state.origin,
      head: state.head
    });

    if (!matchedEdge) break;
    currentId = matchedEdge.to;
  }

  if (stepCount >= maxSteps) {
    error = `Exceeded ${maxSteps} steps (possible infinite loop).`;
  }

  const finalSummary = extractTapeSummary(state.tape, state.origin, state.head);
  return { steps, halted: !error, error, finalSummary };
}
