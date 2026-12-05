import { normEpsilon } from '../utils/notation';

interface NfaEdge {
  sym: string | null; // null = e (epsilon)
  to: number;
}

interface NfaFragment {
  start: number;
  accept: number;
}

/**
 * Compiles a CIT-U / Lewis & Papadimitriou regular expression into a Thompson NFA
 * and tests membership.
 * Supported:
 *  - Union: `+` or `|`
 *  - Concatenation: implicit juxtaposition
 *  - Kleene star: `*`
 *  - Grouping: `(...)`
 *  - Empty string: `e`
 */
export class CompiledRegex {
  private adj: Map<number, NfaEdge[]> = new Map();
  private nextId = 0;
  private startState: number;
  private acceptState: number;

  constructor(rawPattern: string) {
    const pattern = normEpsilon(rawPattern).replace(/\s+/g, '');
    if (!pattern) {
      throw new Error('Empty regex pattern. Use "e" for the empty string.');
    }

    let pos = 0;

    const newState = (): number => {
      const id = this.nextId++;
      this.adj.set(id, []);
      return id;
    };

    const addEdge = (from: number, sym: string | null, to: number): void => {
      this.adj.get(from)!.push({ sym, to });
    };

    const parseUnion = (): NfaFragment => {
      let left = parseConcat();
      while (pos < pattern.length && (pattern[pos] === '+' || pattern[pos] === '|')) {
        pos++;
        const right = parseConcat();
        const s = newState();
        const a = newState();
        addEdge(s, null, left.start);
        addEdge(s, null, right.start);
        addEdge(left.accept, null, a);
        addEdge(right.accept, null, a);
        left = { start: s, accept: a };
      }
      return left;
    };

    const parseConcat = (): NfaFragment => {
      const parts: NfaFragment[] = [];
      while (
        pos < pattern.length &&
        pattern[pos] !== ')' &&
        pattern[pos] !== '+' &&
        pattern[pos] !== '|'
      ) {
        parts.push(parseStar());
      }
      if (parts.length === 0) {
        const s = newState();
        const a = newState();
        addEdge(s, null, a);
        return { start: s, accept: a };
      }
      let cur = parts[0];
      for (let i = 1; i < parts.length; i++) {
        addEdge(cur.accept, null, parts[i].start);
        cur = { start: cur.start, accept: parts[i].accept };
      }
      return cur;
    };

    const parseStar = (): NfaFragment => {
      let base = parseAtom();
      while (pos < pattern.length && pattern[pos] === '*') {
        pos++;
        const s = newState();
        const a = newState();
        addEdge(s, null, base.start);
        addEdge(s, null, a);
        addEdge(base.accept, null, base.start);
        addEdge(base.accept, null, a);
        base = { start: s, accept: a };
      }
      return base;
    };

    const parseAtom = (): NfaFragment => {
      if (pos >= pattern.length) {
        throw new Error('Unexpected end of regex.');
      }
      const ch = pattern[pos];
      if (ch === '(') {
        pos++;
        const inner = parseUnion();
        if (pos >= pattern.length || pattern[pos] !== ')') {
          throw new Error('Unclosed "(" in regex.');
        }
        pos++;
        return inner;
      }
      if (ch === '*' || ch === '+' || ch === '|' || ch === ')') {
        throw new Error(`Unexpected operator "${ch}" at position ${pos + 1}.`);
      }
      pos++;
      const s = newState();
      const a = newState();
      addEdge(s, ch === 'e' ? null : ch, a);
      return { start: s, accept: a };
    };

    const frag = parseUnion();
    if (pos !== pattern.length) {
      throw new Error(`Unexpected character "${pattern[pos]}" at position ${pos + 1}.`);
    }
    this.startState = frag.start;
    this.acceptState = frag.accept;
  }

  private eClosure(states: Set<number>): Set<number> {
    const closure = new Set(states);
    const stack = [...states];
    while (stack.length > 0) {
      const cur = stack.pop()!;
      for (const edge of this.adj.get(cur) || []) {
        if (edge.sym === null && !closure.has(edge.to)) {
          closure.add(edge.to);
          stack.push(edge.to);
        }
      }
    }
    return closure;
  }

  test(rawInput: string): boolean {
    const clean = normEpsilon(rawInput.trim());
    const str = clean === 'e' ? '' : clean;
    let current = this.eClosure(new Set([this.startState]));
    for (const ch of str) {
      const next = new Set<number>();
      for (const st of current) {
        for (const edge of this.adj.get(st) || []) {
          if (edge.sym === ch) next.add(edge.to);
        }
      }
      current = this.eClosure(next);
      if (current.size === 0) return false;
    }
    return current.has(this.acceptState);
  }
}
