import type { FAExample, RegexPatternItem } from '../types/finiteAutomata';
import type { PlaybookPattern } from '../types/grammar';

export const REGEX_PATTERNS: RegexPatternItem[] = [
  {
    title: '1. Starts with prefix "aa"',
    regex: 'aa(a+b)*',
    desc: 'Fix the required prefix on the left, then append (a+b)* for any arbitrary tail.',
    accepts: ['aa', 'aab', 'aabba'],
    rejects: ['e', 'a', 'ba', 'aba']
  },
  {
    title: '2. Ends with suffix "abb"',
    regex: '(a+b)*abb',
    desc: 'Prefix (a+b)* allows any characters before the mandatory ending "abb".',
    accepts: ['abb', 'aabb', 'babb'],
    rejects: ['e', 'ab', 'abba', 'bb']
  },
  {
    title: '3. Contains substring "aba"',
    regex: '(a+b)*aba(a+b)*',
    desc: 'Wrap the target substring with (a+b)* on both sides.',
    accepts: ['aba', 'aaba', 'babab'],
    rejects: ['e', 'ab', 'aab', 'bba']
  },
  {
    title: '4. Even number of a\'s',
    regex: 'b*(ab*ab*)*',
    desc: 'Pair every two a\'s inside (...)* and allow any number of b\'s anywhere.',
    accepts: ['e', 'b', 'aa', 'aba', 'baab'],
    rejects: ['a', 'ab', 'aaa', 'babaa']
  },
  {
    title: '5. No consecutive b\'s (no "bb")',
    regex: '(a+ba)*(e+b)',
    desc: 'Every b must be immediately followed by an a, except possibly at the very end.',
    accepts: ['e', 'a', 'b', 'ab', 'aba', 'bab'],
    rejects: ['bb', 'abb', 'bba', 'ababba']
  },
  {
    title: '6. Starts & ends with same symbol (Σ={a,b}+)',
    regex: 'a + b + a(a+b)*a + b(a+b)*b',
    desc: 'Handle length-1 strings (a + b) separately from length ≥ 2.',
    accepts: ['a', 'b', 'aa', 'aba', 'bab'],
    rejects: ['e', 'ab', 'ba', 'aab']
  }
];

export const DFA_PLAYBOOK: PlaybookPattern[] = [
  {
    title: '1. Prefix / Suffix Match',
    tag: 'Starts with / Ends with',
    template: 'Track matched prefix length: q0 -> q1 -> q2 -> ...',
    why: 'Each state represents how many characters of the target pattern you have matched so far. On mismatch, fall back to the longest valid suffix that is also a prefix.',
    example: 'Ends with "ab":\nq0 --a--> q1 --b--> q2 (accept)\nq1 --a--> q1,  q2 --a--> q1,  q2 --b--> q0'
  },
  {
    title: '2. Substring & Trap State',
    tag: 'Contains "ab" / Does NOT contain "abb"',
    template: 'Trap / Sink state with self-loop on all Σ',
    why: 'For "contains w", once you reach the final state, self-loop forever on all symbols. For "does NOT contain w", flip accepting vs non-accepting: make every state EXCEPT the trap state accepting!',
    example: 'Does NOT contain "bb":\nF = {q0, q1}, Trap = q2\nq0 --b--> q1 --b--> q2 (trap loops a,b)'
  },
  {
    title: '3. Parity & Modulo',
    tag: 'Even a\'s, Binary div by 3',
    template: 'State = Remainder (r0, r1, ..., rk-1)',
    why: 'Use k states for mod k. For binary numbers, transition on bit b using r\' = (2r + b) mod k. Accept only in r0.',
    example: 'Binary div by 3:\nq0 --0--> q0, q0 --1--> q1\nq1 --0--> q2, q1 --1--> q0\nq2 --0--> q1, q2 --1--> q2'
  },
  {
    title: '4. Product Construction',
    tag: 'Even a\'s AND Odd b\'s (q0–q3)',
    template: 'States q0..q3 represent (Parity_a, Parity_b)',
    why: 'Combine two independent conditions by numbering each Cartesian pair as q0..qn: q0=(E,E), q1=(E,O), q2=(O,E), q3=(O,O). Reading "a" flips a-parity; reading "b" flips b-parity.',
    example: 'Start = q0 (E,E), Accept = {q1 (E,O)}\nq0 --a--> q2,  q0 --b--> q1\nq1 --a--> q3,  q1 --b--> q0'
  }
];

export const DFA_EXAMPLES: FAExample[] = [
  {
    id: 'dfa_starts_aa',
    kind: 'dfa',
    diff: 'easy',
    title: '1. Starts with "aa" over {a, b}*',
    pattern: 'Prefix + Trap State q3',
    walkthrough:
      '<strong>Whiteboard DFA (q0–q3):</strong> <span class="mono">q0</span> (start) —a→ <span class="mono">q1</span> —a→ <span class="mono text-mint">q2</span> (accepting, loops on a,b). Any <span class="mono">b</span> from q0 or q1 drops into trap state <span class="mono text-rosex">q3</span> (loops a,b).',
    formal: { K: '{q0, q1, q2, q3}', sigma: '{a, b}', s: 'q0', F: '{q2}' },
    states: [
      { id: 'q0', x: 85, y: 80, start: true },
      { id: 'q1', x: 240, y: 80 },
      { id: 'q2', x: 400, y: 80, accept: true },
      { id: 'q3', x: 165, y: 185, trap: true }
    ],
    transitions: [
      { from: 'q0', to: 'q1', label: 'a', symbols: ['a'] },
      { from: 'q0', to: 'q3', label: 'b', symbols: ['b'] },
      { from: 'q1', to: 'q2', label: 'a', symbols: ['a'] },
      { from: 'q1', to: 'q3', label: 'b', symbols: ['b'] },
      { from: 'q2', to: 'q2', label: 'a, b', symbols: ['a', 'b'], route: 'self-top' },
      { from: 'q3', to: 'q3', label: 'a, b', symbols: ['a', 'b'], route: 'self-bottom' }
    ],
    presets: [
      { label: 'aa ✓', value: 'aa', expected: true },
      { label: 'aabba ✓', value: 'aabba', expected: true },
      { label: 'aba ✗', value: 'aba', expected: false },
      { label: 'baa ✗', value: 'baa', expected: false },
      { label: 'e ✗', value: 'e', expected: false }
    ]
  },
  {
    id: 'dfa_ends_aa',
    kind: 'dfa',
    diff: 'easy',
    title: '2. Ends in "aa" over {a, b}*',
    pattern: 'Suffix Matching (q0–q2)',
    walkthrough:
      '<strong>Whiteboard DFA (q0–q2):</strong> <span class="mono">q0</span> (last ≠ a) loops b, goes a→<span class="mono">q1</span>. <span class="mono">q1</span> (last = a) returns b→q0 or advances a→<span class="mono text-mint">q2</span>. <span class="mono text-mint">q2</span> (accepts, saw aa) loops a or resets b→q0.',
    formal: { K: '{q0, q1, q2}', sigma: '{a, b}', s: 'q0', F: '{q2}' },
    states: [
      { id: 'q0', x: 90, y: 115, start: true },
      { id: 'q1', x: 245, y: 115 },
      { id: 'q2', x: 400, y: 115, accept: true }
    ],
    transitions: [
      { from: 'q0', to: 'q0', label: 'b', symbols: ['b'], route: 'self-top' },
      { from: 'q0', to: 'q1', label: 'a', symbols: ['a'], route: 'curve-up', curve: 26 },
      { from: 'q1', to: 'q0', label: 'b', symbols: ['b'], route: 'curve-down', curve: 26 },
      { from: 'q1', to: 'q2', label: 'a', symbols: ['a'] },
      { from: 'q2', to: 'q2', label: 'a', symbols: ['a'], route: 'self-top' },
      { from: 'q2', to: 'q0', label: 'b', symbols: ['b'], route: 'curve-up', curve: 58 }
    ],
    presets: [
      { label: 'aa ✓', value: 'aa', expected: true },
      { label: 'baa ✓', value: 'baa', expected: true },
      { label: 'aaa ✓', value: 'aaa', expected: true },
      { label: 'aab ✗', value: 'aab', expected: false },
      { label: 'e ✗', value: 'e', expected: false }
    ]
  },
  {
    id: 'dfa_ends_ab',
    kind: 'dfa',
    diff: 'easy',
    title: '3. Ends with "ab" over {a, b}*',
    pattern: 'Suffix Matching',
    walkthrough:
      '<strong>How to think:</strong> <span class="mono">q0</span> = last char not a; <span class="mono">q1</span> = last char was a; <span class="mono text-mint">q2</span> = just saw ab (accepting). From q2, reading <span class="mono">a</span> goes to q1 (could start a new ab), reading <span class="mono">b</span> resets to q0.',
    formal: { K: '{q0, q1, q2}', sigma: '{a, b}', s: 'q0', F: '{q2}' },
    states: [
      { id: 'q0', x: 90, y: 110, start: true },
      { id: 'q1', x: 245, y: 110 },
      { id: 'q2', x: 400, y: 110, accept: true }
    ],
    transitions: [
      { from: 'q0', to: 'q0', label: 'b', symbols: ['b'], route: 'self-top' },
      { from: 'q0', to: 'q1', label: 'a', symbols: ['a'] },
      { from: 'q1', to: 'q1', label: 'a', symbols: ['a'], route: 'self-top' },
      { from: 'q1', to: 'q2', label: 'b', symbols: ['b'] },
      { from: 'q2', to: 'q1', label: 'a', symbols: ['a'], route: 'curve-down', curve: 34 },
      { from: 'q2', to: 'q0', label: 'b', symbols: ['b'], route: 'curve-up', curve: 54 }
    ],
    presets: [
      { label: 'aab ✓', value: 'aab', expected: true },
      { label: 'bab ✓', value: 'bab', expected: true },
      { label: 'aba ✗', value: 'aba', expected: false },
      { label: 'e ✗', value: 'e', expected: false }
    ]
  },
  {
    id: 'dfa_contains_ab',
    kind: 'dfa',
    diff: 'easy',
    title: '4. Contains substring "ab" over {a, b}*',
    pattern: 'Substring + Sticky Accept',
    walkthrough:
      '<strong>How to think:</strong> Once you reach <span class="mono text-mint">q2</span> (saw "ab"), stay in q2 forever on both <span class="mono">a</span> and <span class="mono">b</span>.',
    formal: { K: '{q0, q1, q2}', sigma: '{a, b}', s: 'q0', F: '{q2}' },
    states: [
      { id: 'q0', x: 90, y: 110, start: true },
      { id: 'q1', x: 245, y: 110 },
      { id: 'q2', x: 400, y: 110, accept: true }
    ],
    transitions: [
      { from: 'q0', to: 'q0', label: 'b', symbols: ['b'], route: 'self-top' },
      { from: 'q0', to: 'q1', label: 'a', symbols: ['a'] },
      { from: 'q1', to: 'q1', label: 'a', symbols: ['a'], route: 'self-top' },
      { from: 'q1', to: 'q2', label: 'b', symbols: ['b'] },
      { from: 'q2', to: 'q2', label: 'a, b', symbols: ['a', 'b'], route: 'self-top' }
    ],
    presets: [
      { label: 'baba ✓', value: 'baba', expected: true },
      { label: 'ab ✓', value: 'ab', expected: true },
      { label: 'bba ✗', value: 'bba', expected: false }
    ]
  },
  {
    id: 'dfa_even_a',
    kind: 'dfa',
    diff: 'easy',
    title: '5. Even number of a\'s over {a, b}*',
    pattern: 'Parity / Modulo',
    walkthrough:
      '<strong>How to think:</strong> <span class="mono text-mint">q0</span> = even a\'s (start &amp; accept), <span class="mono">q1</span> = odd a\'s. Reading <span class="mono">a</span> toggles q0 ↔ q1; reading <span class="mono">b</span> self-loops.',
    formal: { K: '{q0, q1}', sigma: '{a, b}', s: 'q0', F: '{q0}' },
    states: [
      { id: 'q0', x: 140, y: 110, start: true, accept: true },
      { id: 'q1', x: 340, y: 110 }
    ],
    transitions: [
      { from: 'q0', to: 'q0', label: 'b', symbols: ['b'], route: 'self-top' },
      { from: 'q0', to: 'q1', label: 'a', symbols: ['a'], route: 'curve-up', curve: 28 },
      { from: 'q1', to: 'q0', label: 'a', symbols: ['a'], route: 'curve-down', curve: 28 },
      { from: 'q1', to: 'q1', label: 'b', symbols: ['b'], route: 'self-top' }
    ],
    presets: [
      { label: 'aba ✓', value: 'aba', expected: true },
      { label: 'e ✓', value: 'e', expected: true },
      { label: 'abb ✗', value: 'abb', expected: false }
    ]
  },
  {
    id: 'dfa_no_bb',
    kind: 'dfa',
    diff: 'medium',
    title: '6. Does NOT contain "bb" over {a, b}*',
    pattern: 'Trap State',
    walkthrough:
      '<strong>How to think:</strong> <span class="mono text-mint">q0</span> (safe) and <span class="mono text-mint">q1</span> (just saw one b) are both accepting. Seeing a second <span class="mono">b</span> from q1 sends you to trap state <span class="mono text-rosex">q2</span>.',
    formal: { K: '{q0, q1, q2}', sigma: '{a, b}', s: 'q0', F: '{q0, q1}' },
    states: [
      { id: 'q0', x: 90, y: 110, start: true, accept: true },
      { id: 'q1', x: 245, y: 110, accept: true },
      { id: 'q2', x: 400, y: 110, trap: true }
    ],
    transitions: [
      { from: 'q0', to: 'q0', label: 'a', symbols: ['a'], route: 'self-top' },
      { from: 'q0', to: 'q1', label: 'b', symbols: ['b'] },
      { from: 'q1', to: 'q0', label: 'a', symbols: ['a'], route: 'curve-down', curve: 34 },
      { from: 'q1', to: 'q2', label: 'b', symbols: ['b'] },
      { from: 'q2', to: 'q2', label: 'a, b', symbols: ['a', 'b'], route: 'self-top' }
    ],
    presets: [
      { label: 'baba ✓', value: 'baba', expected: true },
      { label: 'b ✓', value: 'b', expected: true },
      { label: 'abba ✗', value: 'abba', expected: false }
    ]
  },
  {
    id: 'dfa_no_abb',
    kind: 'dfa',
    diff: 'medium',
    title: '7. Does NOT contain "abb" over {a, b}*',
    pattern: 'Trap State (3-char)',
    walkthrough:
      '<strong>How to think:</strong> Track prefix of <span class="mono">abb</span>: q0 (none), q1 (saw a), q2 (saw ab), <span class="mono text-rosex">q3</span> (trap). Note: from q2, reading <span class="mono">a</span> goes back to q1!',
    formal: { K: '{q0, q1, q2, q3}', sigma: '{a, b}', s: 'q0', F: '{q0, q1, q2}' },
    states: [
      { id: 'q0', x: 75, y: 110, start: true, accept: true },
      { id: 'q1', x: 205, y: 110, accept: true },
      { id: 'q2', x: 335, y: 110, accept: true },
      { id: 'q3', x: 465, y: 110, trap: true }
    ],
    transitions: [
      { from: 'q0', to: 'q0', label: 'b', symbols: ['b'], route: 'self-top' },
      { from: 'q0', to: 'q1', label: 'a', symbols: ['a'] },
      { from: 'q1', to: 'q1', label: 'a', symbols: ['a'], route: 'self-top' },
      { from: 'q1', to: 'q2', label: 'b', symbols: ['b'] },
      { from: 'q2', to: 'q1', label: 'a', symbols: ['a'], route: 'curve-down', curve: 36 },
      { from: 'q2', to: 'q3', label: 'b', symbols: ['b'] },
      { from: 'q3', to: 'q3', label: 'a, b', symbols: ['a', 'b'], route: 'self-top' }
    ],
    presets: [
      { label: 'aba ✓', value: 'aba', expected: true },
      { label: 'aab ✓', value: 'aab', expected: true },
      { label: 'aabb ✗', value: 'aabb', expected: false }
    ]
  },
  {
    id: 'dfa_div3',
    kind: 'dfa',
    diff: 'hard',
    title: '8. Binary numbers divisible by 3 (Σ = {0, 1})',
    pattern: 'Modulo Arithmetic',
    walkthrough:
      '<strong>Formula:</strong> New remainder = <span class="mono text-cyanx">(2r + bit) mod 3</span>. State <span class="mono text-mint">q0</span> (rem 0) is start and accept.',
    formal: { K: '{q0, q1, q2}', sigma: '{0, 1}', s: 'q0', F: '{q0}' },
    states: [
      { id: 'q0', x: 95, y: 110, start: true, accept: true },
      { id: 'q1', x: 255, y: 110 },
      { id: 'q2', x: 415, y: 110 }
    ],
    transitions: [
      { from: 'q0', to: 'q0', label: '0', symbols: ['0'], route: 'self-top' },
      { from: 'q0', to: 'q1', label: '1', symbols: ['1'], route: 'curve-up', curve: 26 },
      { from: 'q1', to: 'q0', label: '1', symbols: ['1'], route: 'curve-down', curve: 26 },
      { from: 'q1', to: 'q2', label: '0', symbols: ['0'], route: 'curve-up', curve: 26 },
      { from: 'q2', to: 'q1', label: '0', symbols: ['0'], route: 'curve-down', curve: 26 },
      { from: 'q2', to: 'q2', label: '1', symbols: ['1'], route: 'self-top' }
    ],
    presets: [
      { label: '110 (6) ✓', value: '110', expected: true },
      { label: '1001 (9) ✓', value: '1001', expected: true },
      { label: '101 (5) ✗', value: '101', expected: false }
    ]
  },
  {
    id: 'dfa_even_a_odd_b',
    kind: 'dfa',
    diff: 'hard',
    title: '9. Even a\'s AND Odd b\'s (Product DFA q0–q3)',
    pattern: 'Product Construction (q0–q3)',
    walkthrough:
      '<strong>How to think (q0–q3):</strong> Map parity pairs strictly to <span class="mono">q0..q3</span>: <span class="mono">q0</span>=(Even a, Even b) start, <span class="mono text-mint">q1</span>=(Even a, Odd b) accept, <span class="mono">q2</span>=(Odd a, Even b), <span class="mono">q3</span>=(Odd a, Odd b).',
    formal: { K: '{q0, q1, q2, q3}', sigma: '{a, b}', s: 'q0', F: '{q1}' },
    states: [
      { id: 'q0', x: 145, y: 70, start: true },
      { id: 'q1', x: 355, y: 70, accept: true },
      { id: 'q2', x: 145, y: 185 },
      { id: 'q3', x: 355, y: 185 }
    ],
    transitions: [
      { from: 'q0', to: 'q1', label: 'b', symbols: ['b'], route: 'curve-up', curve: 22 },
      { from: 'q1', to: 'q0', label: 'b', symbols: ['b'], route: 'curve-down', curve: 22 },
      { from: 'q2', to: 'q3', label: 'b', symbols: ['b'], route: 'curve-up', curve: 22 },
      { from: 'q3', to: 'q2', label: 'b', symbols: ['b'], route: 'curve-down', curve: 22 },
      { from: 'q0', to: 'q2', label: 'a', symbols: ['a'], route: 'curve-up', curve: 22 },
      { from: 'q2', to: 'q0', label: 'a', symbols: ['a'], route: 'curve-down', curve: 22 },
      { from: 'q1', to: 'q3', label: 'a', symbols: ['a'], route: 'curve-up', curve: 22 },
      { from: 'q3', to: 'q1', label: 'a', symbols: ['a'], route: 'curve-down', curve: 22 }
    ],
    presets: [
      { label: 'aba ✓', value: 'aba', expected: true },
      { label: 'b ✓', value: 'b', expected: true },
      { label: 'ab ✗', value: 'ab', expected: false },
      { label: 'aa ✗', value: 'aa', expected: false }
    ]
  }
];

export const NFA_EXAMPLES: FAExample[] = [
  {
    id: 'nfa_starts_aa',
    kind: 'nfa',
    diff: 'easy',
    title: '1. Starts with "aa" — aa(a+b)* (2 States)',
    pattern: 'Whiteboard Multi-Char NFA',
    walkthrough:
      '<strong>Whiteboard NFA (2 states vs 4 in DFA):</strong> In Lewis &amp; Papadimitriou NFA notation, an edge can read the entire string <span class="mono text-cyanx font-bold">aa</span> at once: <span class="mono">q0 --aa→ q1</span>, then <span class="mono text-mint">q1</span> self-loops on <span class="mono">a, b</span>.',
    formal: { K: '{q0, q1}', sigma: '{a, b}', s: 'q0', F: '{q1}' },
    states: [
      { id: 'q0', x: 135, y: 110, start: true },
      { id: 'q1', x: 355, y: 110, accept: true }
    ],
    transitions: [
      { from: 'q0', to: 'q1', label: 'aa', symbols: ['aa'] },
      { from: 'q1', to: 'q1', label: 'a, b', symbols: ['a', 'b'], route: 'self-top' }
    ],
    presets: [
      { label: 'aa ✓', value: 'aa', expected: true },
      { label: 'aabba ✓', value: 'aabba', expected: true },
      { label: 'aba ✗', value: 'aba', expected: false },
      { label: 'baa ✗', value: 'baa', expected: false }
    ]
  },
  {
    id: 'nfa_ends_aa',
    kind: 'nfa',
    diff: 'easy',
    title: '2. Ends in "aa" — (a+b)*aa (2 States)',
    pattern: 'Whiteboard Multi-Char NFA',
    walkthrough:
      '<strong>Whiteboard NFA (2 states vs 3 in DFA):</strong> Loop in <span class="mono">q0</span> on <span class="mono">a, b</span> to consume <span class="mono">(a+b)*</span>, then follow a single multi-character <span class="mono text-cyanx font-bold">aa</span> edge to accepting <span class="mono text-mint">q1</span>.',
    formal: { K: '{q0, q1}', sigma: '{a, b}', s: 'q0', F: '{q1}' },
    states: [
      { id: 'q0', x: 135, y: 110, start: true },
      { id: 'q1', x: 355, y: 110, accept: true }
    ],
    transitions: [
      { from: 'q0', to: 'q0', label: 'a, b', symbols: ['a', 'b'], route: 'self-top' },
      { from: 'q0', to: 'q1', label: 'aa', symbols: ['aa'] }
    ],
    presets: [
      { label: 'aa ✓', value: 'aa', expected: true },
      { label: 'baa ✓', value: 'baa', expected: true },
      { label: 'bbbaa ✓', value: 'bbbaa', expected: true },
      { label: 'aab ✗', value: 'aab', expected: false },
      { label: 'e ✗', value: 'e', expected: false }
    ]
  },
  {
    id: 'nfa_starts_aa_or_ends_bb',
    kind: 'nfa',
    diff: 'easy',
    title: '3. Starts "aa" OR Ends "bb": aa(a+b)* + (a+b)*bb',
    pattern: 'Whiteboard e-Union + Multi-Char',
    walkthrough:
      '<strong>Whiteboard Construction:</strong> Split <span class="mono">aa(a+b)* + (a+b)*bb</span> at <span class="mono">q0</span> using <span class="mono text-cyanx font-bold">e</span>-transitions! Top branch (<span class="mono">q1 --aa→ q2</span>) handles prefix <span class="mono">aa</span>; bottom branch (<span class="mono">q3 --bb→ q4</span>) handles suffix <span class="mono">bb</span>.',
    formal: { K: '{q0, q1, q2, q3, q4}', sigma: '{a, b}', s: 'q0', F: '{q2, q4}' },
    states: [
      { id: 'q0', x: 75, y: 115, start: true },
      { id: 'q1', x: 225, y: 55 },
      { id: 'q2', x: 390, y: 55, accept: true },
      { id: 'q3', x: 225, y: 175 },
      { id: 'q4', x: 390, y: 175, accept: true }
    ],
    transitions: [
      { from: 'q0', to: 'q1', label: 'e', symbols: ['e'] },
      { from: 'q0', to: 'q3', label: 'e', symbols: ['e'] },
      { from: 'q1', to: 'q2', label: 'aa', symbols: ['aa'] },
      { from: 'q2', to: 'q2', label: 'a, b', symbols: ['a', 'b'], route: 'self-top' },
      { from: 'q3', to: 'q3', label: 'a, b', symbols: ['a', 'b'], route: 'self-bottom' },
      { from: 'q3', to: 'q4', label: 'bb', symbols: ['bb'] }
    ],
    presets: [
      { label: 'aab ✓', value: 'aab', expected: true },
      { label: 'abb ✓', value: 'abb', expected: true },
      { label: 'aabb ✓', value: 'aabb', expected: true },
      { label: 'aba ✗', value: 'aba', expected: false },
      { label: 'e ✗', value: 'e', expected: false }
    ]
  },
  {
    id: 'nfa_ends_ab',
    kind: 'nfa',
    diff: 'easy',
    title: '4. Ends with "ab" (Multi-Char & 3-State NFA)',
    pattern: 'Nondeterministic Suffix',
    walkthrough:
      '<strong>Two Equivalent Ways:</strong> Either step <span class="mono">q0 --a→ q1 --b→ q2</span> (shown below) or collapse to 2 states using multi-char <span class="mono text-cyanx">q0 --ab→ q1</span>!',
    formal: { K: '{q0, q1, q2}', sigma: '{a, b}', s: 'q0', F: '{q2}' },
    states: [
      { id: 'q0', x: 95, y: 110, start: true },
      { id: 'q1', x: 250, y: 110 },
      { id: 'q2', x: 405, y: 110, accept: true }
    ],
    transitions: [
      { from: 'q0', to: 'q0', label: 'a, b', symbols: ['a', 'b'], route: 'self-top' },
      { from: 'q0', to: 'q1', label: 'a', symbols: ['a'] },
      { from: 'q1', to: 'q2', label: 'b', symbols: ['b'] }
    ],
    presets: [
      { label: 'aab ✓', value: 'aab', expected: true },
      { label: 'bab ✓', value: 'bab', expected: true },
      { label: 'aba ✗', value: 'aba', expected: false }
    ]
  },
  {
    id: 'nfa_3rd_last_a',
    kind: 'nfa',
    diff: 'medium',
    title: '5. 3rd symbol from the END is "a"',
    pattern: 'Fixed Lookahead Guessing',
    walkthrough:
      '<strong>Classic Exam Problem:</strong> A DFA needs 2^3 = 8 states, while an NFA needs only 4! Loop in <span class="mono">q0</span>, guess the 3rd-from-last char is <span class="mono">a</span> (<span class="mono">q0 --a→ q1</span>), then step any <span class="mono">a, b</span> twice to <span class="mono text-mint">q3</span>.',
    formal: { K: '{q0, q1, q2, q3}', sigma: '{a, b}', s: 'q0', F: '{q3}' },
    states: [
      { id: 'q0', x: 75, y: 110, start: true },
      { id: 'q1', x: 205, y: 110 },
      { id: 'q2', x: 335, y: 110 },
      { id: 'q3', x: 465, y: 110, accept: true }
    ],
    transitions: [
      { from: 'q0', to: 'q0', label: 'a, b', symbols: ['a', 'b'], route: 'self-top' },
      { from: 'q0', to: 'q1', label: 'a', symbols: ['a'] },
      { from: 'q1', to: 'q2', label: 'a, b', symbols: ['a', 'b'] },
      { from: 'q2', to: 'q3', label: 'a, b', symbols: ['a', 'b'] }
    ],
    presets: [
      { label: 'babb ✓', value: 'babb', expected: true },
      { label: 'aaa ✓', value: 'aaa', expected: true },
      { label: 'abbb ✗', value: 'abbb', expected: false },
      { label: 'aa ✗', value: 'aa', expected: false }
    ]
  },
  {
    id: 'nfa_aba_bab',
    kind: 'nfa',
    diff: 'medium',
    title: '6. Contains "aba" OR "bab" (2-State Multi-Char NFA)',
    pattern: 'Multi-Char Substring Union',
    walkthrough:
      '<strong>Whiteboard Multi-Char Advantage:</strong> Loop <span class="mono">q0</span> on <span class="mono">a, b</span>, jump directly to <span class="mono text-mint">q1</span> on substring <span class="mono text-cyanx">aba</span> or <span class="mono text-cyanx">bab</span>, then loop <span class="mono">q1</span> on <span class="mono">a, b</span> — just 2 states!',
    formal: { K: '{q0, q1}', sigma: '{a, b}', s: 'q0', F: '{q1}' },
    states: [
      { id: 'q0', x: 135, y: 115, start: true },
      { id: 'q1', x: 365, y: 115, accept: true }
    ],
    transitions: [
      { from: 'q0', to: 'q0', label: 'a, b', symbols: ['a', 'b'], route: 'self-top' },
      { from: 'q0', to: 'q1', label: 'aba', symbols: ['aba'], route: 'curve-up', curve: 32 },
      { from: 'q0', to: 'q1', label: 'bab', symbols: ['bab'], route: 'curve-down', curve: 32 },
      { from: 'q1', to: 'q1', label: 'a, b', symbols: ['a', 'b'], route: 'self-top' }
    ],
    presets: [
      { label: 'aaba ✓', value: 'aaba', expected: true },
      { label: 'bbab ✓', value: 'bbab', expected: true },
      { label: 'aabb ✗', value: 'aabb', expected: false }
    ]
  },
  {
    id: 'nfa_astar_bstar_e',
    kind: 'nfa',
    diff: 'hard',
    title: '7. L(a* b* c*) using e-transitions',
    pattern: 'Chained e-Stages',
    walkthrough:
      '<strong>How to think:</strong> Three self-looping stages connected by <span class="mono text-cyanx">e</span>-bridges: <span class="mono">q0</span> (loops a) —<span class="mono">e</span>→ <span class="mono">q1</span> (loops b) —<span class="mono">e</span>→ <span class="mono text-mint">q2</span> (loops c). Notice <span class="mono">e-closure({q0}) = {q0, q1, q2}</span>!',
    formal: { K: '{q0, q1, q2}', sigma: '{a, b, c}', s: 'q0', F: '{q2}' },
    states: [
      { id: 'q0', x: 95, y: 110, start: true },
      { id: 'q1', x: 250, y: 110 },
      { id: 'q2', x: 405, y: 110, accept: true }
    ],
    transitions: [
      { from: 'q0', to: 'q0', label: 'a', symbols: ['a'], route: 'self-top' },
      { from: 'q0', to: 'q1', label: 'e', symbols: ['e'] },
      { from: 'q1', to: 'q1', label: 'b', symbols: ['b'], route: 'self-top' },
      { from: 'q1', to: 'q2', label: 'e', symbols: ['e'] },
      { from: 'q2', to: 'q2', label: 'c', symbols: ['c'], route: 'self-top' }
    ],
    presets: [
      { label: 'aabcc ✓', value: 'aabcc', expected: true },
      { label: 'ac ✓', value: 'ac', expected: true },
      { label: 'e ✓', value: 'e', expected: true },
      { label: 'aba ✗', value: 'aba', expected: false }
    ]
  }
];
