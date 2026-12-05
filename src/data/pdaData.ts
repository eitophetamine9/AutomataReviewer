import type { PlaybookPattern } from '../types/grammar';
import type { PDAExample } from '../types/pda';

export const PDA_PATTERNS: PlaybookPattern[] = [
  {
    title: '1. Push-Switch-Pop',
    tag: 'a^n b^n, w c w^R, Palindromes',
    template: 'Push in s -> Switch s to f -> Pop in f',
    why: 'Push the first half onto the stack in state s, non-deterministically (or on center marker c) switch to state f, then pop matching symbols in f.',
    example: 'a^n b^n:\n1. ((s, a, e), (s, a))  // push a\n2. ((s, e, e), (f, e))  // switch to f\n3. ((f, b, a), (f, e))  // pop a on b'
  },
  {
    title: '2. Ratio Push / Pop',
    tag: 'a^n b^(2n), a^(2n) b^n',
    template: 'Push aa per a -> Pop 1 a per b',
    why: 'Because Lewis & Papadimitriou PDAs allow pushing or popping strings (γ, β ∈ Γ*), push "aa" on each "a" for a^n b^(2n), or pop "aa" on each "b" for a^(2n) b^n!',
    example: 'a^n b^(2n):\n1. ((s, a, e), (s, aa)) // push 2 a\'s per a\n2. ((s, e, e), (f, e))  // switch to f\n3. ((f, b, a), (f, e))  // pop 1 a per b'
  },
  {
    title: '3. Single-State Balance',
    tag: 'Balanced (), Equal #a = #b',
    template: 'K = {s}, F = {s} (cancel opposite symbols)',
    why: 'When symbols can appear in any order as long as counts match, stay in one state s: push when stack is empty or same symbol, pop when opposite symbol is on top.',
    example: 'Balanced ():\n1. ((s, (, e), (s, ())  // push (\n2. ((s, ), (), (s, e))  // pop ( on )'
  },
  {
    title: '4. Multi-Phase / Tails',
    tag: 'a^n b^n c^m, L(a*b*)',
    template: 's -> q1 -> f (ignore unmatched tail)',
    why: 'Add an extra state to consume unmatched symbols (like c* after a^n b^n) without touching the stack: ((f, c, e), (f, e)).',
    example: 'a^n b^n c^m:\n1. ((s, a, e), (s, a))    2. ((s, e, e), (q1, e))\n3. ((q1, b, a), (q1, e))  4. ((q1, e, e), (f, e))\n5. ((f, c, e), (f, e))'
  }
];

export const PDA_EXAMPLES: PDAExample[] = [
  {
    diff: 'easy',
    label: '1. a^n b^n',
    header: 'PDA M = ({s, f}, {a, b}, {a}, Δ, s, {f})',
    mental: '<strong>Mental Model:</strong> Push one <span class="mono text-mint">a</span> per input a in state s, switch to f on <span class="mono">e</span>, then pop one <span class="mono text-mint">a</span> per input b in state f.',
    deltas: [
      { num: 1, text: '((s, a, e), (s, a))', note: 'push a' },
      { num: 2, text: '((s, e, e), (f, e))', note: 'switch to f' },
      { num: 3, text: '((f, b, a), (f, e))', note: 'pop a on b' }
    ],
    traces: {
      'aabb ✓': [
        { state: 's', input: 'aabb', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'abb', stack: 'a', trans: '1', rem: 'Push a' },
        { state: 's', input: 'bb', stack: 'aa', trans: '1', rem: 'Push a' },
        { state: 'f', input: 'bb', stack: 'aa', trans: '2', rem: 'Switch to f' },
        { state: 'f', input: 'b', stack: 'a', trans: '3', rem: 'Pop a on b' },
        { state: 'f', input: 'e', stack: 'e', trans: '3', rem: 'Accepted ✓', accepted: true }
      ],
      'e ✓': [
        { state: 's', input: 'e', stack: 'e', trans: '—', rem: 'Start' },
        { state: 'f', input: 'e', stack: 'e', trans: '2', rem: 'Switch to f → Accepted ✓', accepted: true }
      ],
      'abb ✗': [
        { state: 's', input: 'abb', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'bb', stack: 'a', trans: '1', rem: 'Push a' },
        { state: 'f', input: 'bb', stack: 'a', trans: '2', rem: 'Switch to f' },
        { state: 'f', input: 'b', stack: 'e', trans: '3', rem: 'Stack empty, b left → Rejected ✗', rejected: true }
      ]
    }
  },
  {
    diff: 'easy',
    label: '2. Balanced ()',
    header: "PDA M = ({s}, {'(', ')'}, {'('}, Δ, s, {s})",
    mental: '<strong>Mental Model:</strong> Single state <span class="mono text-mint">s</span> (both start &amp; final). Push <span class="mono">(</span> on every open paren; pop <span class="mono">(</span> on every close paren.',
    deltas: [
      { num: 1, text: '((s, (, e), (s, ())', note: 'push (' },
      { num: 2, text: '((s, ), (), (s, e))', note: 'pop ( on )' }
    ],
    traces: {
      '(())() ✓': [
        { state: 's', input: '(())()', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: '())()', stack: '(', trans: '1', rem: 'Push (' },
        { state: 's', input: '))()', stack: '((', trans: '1', rem: 'Push (' },
        { state: 's', input: ')()', stack: '(', trans: '2', rem: 'Pop (' },
        { state: 's', input: '()', stack: 'e', trans: '2', rem: 'Pop (' },
        { state: 's', input: ')', stack: '(', trans: '1', rem: 'Push (' },
        { state: 's', input: 'e', stack: 'e', trans: '2', rem: 'Accepted ✓', accepted: true }
      ],
      '(() ✗': [
        { state: 's', input: '(()', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: '()', stack: '(', trans: '1', rem: 'Push (' },
        { state: 's', input: ')', stack: '((', trans: '1', rem: 'Push (' },
        { state: 's', input: 'e', stack: '(', trans: '2', rem: 'Stack not empty → Rejected ✗', rejected: true }
      ]
    }
  },
  {
    diff: 'easy',
    label: '3. L(a* b*)',
    header: 'PDA M = ({s, f}, {a, b}, ∅, Δ, s, {f}) · Slide Problem #3 (FA-as-PDA)',
    mental: '<strong>Mental Model:</strong> Every FA is a PDA that never touches its stack (<span class="mono text-mint">Γ = ∅</span>). Read a\'s in s, switch to f on <span class="mono">e</span>, read b\'s in f.',
    deltas: [
      { num: 1, text: '((s, a, e), (s, e))', note: 'read a (no stack)' },
      { num: 2, text: '((s, e, e), (f, e))', note: 'switch to f' },
      { num: 3, text: '((f, b, e), (f, e))', note: 'read b (no stack)' }
    ],
    traces: {
      'aabbb ✓': [
        { state: 's', input: 'aabbb', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'abbb', stack: 'e', trans: '1', rem: 'Read a' },
        { state: 's', input: 'bbb', stack: 'e', trans: '1', rem: 'Read a' },
        { state: 'f', input: 'bbb', stack: 'e', trans: '2', rem: 'Switch to f' },
        { state: 'f', input: 'bb', stack: 'e', trans: '3', rem: 'Read b' },
        { state: 'f', input: 'b', stack: 'e', trans: '3', rem: 'Read b' },
        { state: 'f', input: 'e', stack: 'e', trans: '3', rem: 'Accepted ✓', accepted: true }
      ],
      'aba ✗': [
        { state: 's', input: 'aba', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'ba', stack: 'e', trans: '1', rem: 'Read a' },
        { state: 'f', input: 'ba', stack: 'e', trans: '2', rem: 'Switch to f' },
        { state: 'f', input: 'a', stack: 'e', trans: '3', rem: 'No transition for a in f → Rejected ✗', rejected: true }
      ]
    }
  },
  {
    diff: 'easy',
    label: '4. w c w^R',
    header: 'PDA M = ({s, f}, {a, b, c}, {a, b}, Δ, s, {f}) · Center-Marked Palindromes',
    mental: '<strong>Mental Model:</strong> Deterministic midpoint! Push a\'s and b\'s in s, switch to f <em>only</em> when reading <span class="mono text-amberx">c</span>, then pop matching symbols in f.',
    deltas: [
      { num: 1, text: '((s, a, e), (s, a))', note: 'push a' },
      { num: 2, text: '((s, b, e), (s, b))', note: 'push b' },
      { num: 3, text: '((s, c, e), (f, e))', note: 'read center c, to f' },
      { num: 4, text: '((f, a, a), (f, e))', note: 'pop a on a' },
      { num: 5, text: '((f, b, b), (f, e))', note: 'pop b on b' }
    ],
    traces: {
      'abcba ✓': [
        { state: 's', input: 'abcba', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'bcba', stack: 'a', trans: '1', rem: 'Push a' },
        { state: 's', input: 'cba', stack: 'ba', trans: '2', rem: 'Push b' },
        { state: 'f', input: 'ba', stack: 'ba', trans: '3', rem: 'Center c → switch to f' },
        { state: 'f', input: 'a', stack: 'a', trans: '5', rem: 'Pop b on b' },
        { state: 'f', input: 'e', stack: 'e', trans: '4', rem: 'Accepted ✓', accepted: true }
      ],
      'abca ✗': [
        { state: 's', input: 'abca', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'bca', stack: 'a', trans: '1', rem: 'Push a' },
        { state: 's', input: 'ca', stack: 'ba', trans: '2', rem: 'Push b' },
        { state: 'f', input: 'a', stack: 'ba', trans: '3', rem: 'Top=b != input a → Rejected ✗', rejected: true }
      ]
    }
  },
  {
    diff: 'medium',
    label: '5. Palindromes',
    header: 'PDA M = ({s, f}, {a, b}, {a, b}, Δ, s, {f}) · Exact Whiteboard 7 Transitions',
    mental: '<strong>Mental Model:</strong> Push first half in s. Non-deterministically guess midpoint: <span class="mono">e</span> (even), or skip <span class="mono">a</span>/<span class="mono">b</span> (odd). Pop matching second half in f.',
    deltas: [
      { num: 1, text: '((s, a, e), (s, a))', note: 'push a' },
      { num: 2, text: '((s, b, e), (s, b))', note: 'push b' },
      { num: 3, text: '((s, e, e), (f, e))', note: 'switch (even)' },
      { num: 4, text: '((s, a, e), (f, e))', note: 'skip middle a (odd)' },
      { num: 5, text: '((s, b, e), (f, e))', note: 'skip middle b (odd)' },
      { num: 6, text: '((f, a, a), (f, e))', note: 'pop a on a' },
      { num: 7, text: '((f, b, b), (f, e))', note: 'pop b on b' }
    ],
    traces: {
      'aabaa ✓': [
        { state: 's', input: 'aabaa', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'abaa', stack: 'a', trans: '1', rem: 'Push a' },
        { state: 's', input: 'baa', stack: 'aa', trans: '1', rem: 'Push a' },
        { state: 'f', input: 'aa', stack: 'aa', trans: '5', rem: 'Skip middle b, to f' },
        { state: 'f', input: 'a', stack: 'a', trans: '6', rem: 'Pop a on a' },
        { state: 'f', input: 'e', stack: 'e', trans: '6', rem: 'Accepted ✓', accepted: true }
      ],
      'abba ✓': [
        { state: 's', input: 'abba', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'bba', stack: 'a', trans: '1', rem: 'Push a' },
        { state: 's', input: 'ba', stack: 'ba', trans: '2', rem: 'Push b' },
        { state: 'f', input: 'ba', stack: 'ba', trans: '3', rem: 'Switch to f (even)' },
        { state: 'f', input: 'a', stack: 'a', trans: '7', rem: 'Pop b on b' },
        { state: 'f', input: 'e', stack: 'e', trans: '6', rem: 'Accepted ✓', accepted: true }
      ],
      'ab ✗': [
        { state: 's', input: 'ab', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'b', stack: 'a', trans: '1', rem: 'Push a' },
        { state: 'f', input: 'b', stack: 'a', trans: '3', rem: 'Top=a != input b → Rejected ✗', rejected: true }
      ]
    }
  },
  {
    diff: 'medium',
    label: '6. a^n b^(2n)',
    header: 'PDA M = ({s, f}, {a, b}, {a}, Δ, s, {f}) · Ratio Push',
    mental: '<strong>Mental Model:</strong> Push <span class="mono text-amberx">aa</span> for every input <span class="mono">a</span>, then pop one <span class="mono">a</span> per input <span class="mono">b</span>.',
    deltas: [
      { num: 1, text: '((s, a, e), (s, aa))', note: 'push aa per a' },
      { num: 2, text: '((s, e, e), (f, e))', note: 'switch to f' },
      { num: 3, text: '((f, b, a), (f, e))', note: 'pop 1 a per b' }
    ],
    traces: {
      'aabbbb ✓': [
        { state: 's', input: 'aabbbb', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'abbbb', stack: 'aa', trans: '1', rem: 'Push aa' },
        { state: 's', input: 'bbbb', stack: 'aaaa', trans: '1', rem: 'Push aa' },
        { state: 'f', input: 'bbbb', stack: 'aaaa', trans: '2', rem: 'Switch to f' },
        { state: 'f', input: 'bbb', stack: 'aaa', trans: '3', rem: 'Pop a' },
        { state: 'f', input: 'bb', stack: 'aa', trans: '3', rem: 'Pop a' },
        { state: 'f', input: 'b', stack: 'a', trans: '3', rem: 'Pop a' },
        { state: 'f', input: 'e', stack: 'e', trans: '3', rem: 'Accepted ✓', accepted: true }
      ],
      'aabbb ✗': [
        { state: 's', input: 'aabbb', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'abbb', stack: 'aa', trans: '1', rem: 'Push aa' },
        { state: 's', input: 'bbb', stack: 'aaaa', trans: '1', rem: 'Push aa' },
        { state: 'f', input: 'bbb', stack: 'aaaa', trans: '2', rem: 'Switch to f' },
        { state: 'f', input: 'e', stack: 'a', trans: '3', rem: '3 pops leave 1 a on stack → Rejected ✗', rejected: true }
      ]
    }
  },
  {
    diff: 'medium',
    label: '7. a^(2n) b^n',
    header: 'PDA M = ({s, f}, {a, b}, {a}, Δ, s, {f}) · Ratio Pop',
    mental: '<strong>Mental Model:</strong> Push one <span class="mono">a</span> per input a, switch to f, then pop <span class="mono text-amberx">aa</span> (two a\'s at once!) per input b.',
    deltas: [
      { num: 1, text: '((s, a, e), (s, a))', note: 'push a' },
      { num: 2, text: '((s, e, e), (f, e))', note: 'switch to f' },
      { num: 3, text: '((f, b, aa), (f, e))', note: 'pop aa per b' }
    ],
    traces: {
      'aaaabb ✓': [
        { state: 's', input: 'aaaabb', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'aaabb', stack: 'a', trans: '1', rem: 'Push a' },
        { state: 's', input: 'aabb', stack: 'aa', trans: '1', rem: 'Push a' },
        { state: 's', input: 'abb', stack: 'aaa', trans: '1', rem: 'Push a' },
        { state: 's', input: 'bb', stack: 'aaaa', trans: '1', rem: 'Push a' },
        { state: 'f', input: 'bb', stack: 'aaaa', trans: '2', rem: 'Switch to f' },
        { state: 'f', input: 'b', stack: 'aa', trans: '3', rem: 'Pop aa on b' },
        { state: 'f', input: 'e', stack: 'e', trans: '3', rem: 'Accepted ✓', accepted: true }
      ],
      'aaabb ✗': [
        { state: 's', input: 'aaabb', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'bb', stack: 'aaa', trans: '1', rem: 'Pushed 3 a\'s' },
        { state: 'f', input: 'bb', stack: 'aaa', trans: '2', rem: 'Switch to f' },
        { state: 'f', input: 'b', stack: 'a', trans: '3', rem: 'Need aa to pop, only 1 a left → Rejected ✗', rejected: true }
      ]
    }
  },
  {
    diff: 'medium',
    label: '8. a^n b^n c^m',
    header: 'PDA M = ({s, q1, f}, {a, b, c}, {a}, Δ, s, {f}) · Multi-Phase Tail',
    mental: '<strong>Mental Model:</strong> 3 phases: push a in <span class="mono">s</span>, pop a on b in <span class="mono">q1</span>, then ignore stack while reading c\'s in <span class="mono">f</span>.',
    deltas: [
      { num: 1, text: '((s, a, e), (s, a))', note: 'push a' },
      { num: 2, text: '((s, e, e), (q1, e))', note: 'to q1' },
      { num: 3, text: '((q1, b, a), (q1, e))', note: 'pop a on b' },
      { num: 4, text: '((q1, e, e), (f, e))', note: 'to f' },
      { num: 5, text: '((f, c, e), (f, e))', note: 'read c (no stack)' }
    ],
    traces: {
      'aabbcc ✓': [
        { state: 's', input: 'aabbcc', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'bbcc', stack: 'aa', trans: '1', rem: 'Pushed aa' },
        { state: 'q1', input: 'bbcc', stack: 'aa', trans: '2', rem: 'To q1' },
        { state: 'q1', input: 'cc', stack: 'e', trans: '3', rem: 'Popped aa on bb' },
        { state: 'f', input: 'cc', stack: 'e', trans: '4', rem: 'To f' },
        { state: 'f', input: 'c', stack: 'e', trans: '5', rem: 'Read c' },
        { state: 'f', input: 'e', stack: 'e', trans: '5', rem: 'Accepted ✓', accepted: true }
      ],
      'aabcc ✗': [
        { state: 's', input: 'aabcc', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'bcc', stack: 'aa', trans: '1', rem: 'Pushed aa' },
        { state: 'q1', input: 'cc', stack: 'a', trans: '3', rem: 'Only 1 b popped 1 a' },
        { state: 'f', input: 'e', stack: 'a', trans: '5', rem: 'Stack still has a → Rejected ✗', rejected: true }
      ]
    }
  },
  {
    diff: 'medium',
    label: '9. a^n b^m c^m',
    header: 'PDA M = ({s, q1, f}, {a, b, c}, {b}, Δ, s, {f}) · Skip Prefix + Match',
    mental: '<strong>Mental Model:</strong> Skip a\'s in <span class="mono">s</span> without touching stack, switch to <span class="mono">q1</span> to push b\'s, then switch to <span class="mono">f</span> to pop b on c.',
    deltas: [
      { num: 1, text: '((s, a, e), (s, e))', note: 'skip a' },
      { num: 2, text: '((s, e, e), (q1, e))', note: 'to q1' },
      { num: 3, text: '((q1, b, e), (q1, b))', note: 'push b' },
      { num: 4, text: '((q1, e, e), (f, e))', note: 'to f' },
      { num: 5, text: '((f, c, b), (f, e))', note: 'pop b on c' }
    ],
    traces: {
      'aaabbcc ✓': [
        { state: 's', input: 'aaabbcc', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'bbcc', stack: 'e', trans: '1', rem: 'Skipped aaa' },
        { state: 'q1', input: 'bbcc', stack: 'e', trans: '2', rem: 'To q1' },
        { state: 'q1', input: 'cc', stack: 'bb', trans: '3', rem: 'Pushed bb' },
        { state: 'f', input: 'cc', stack: 'bb', trans: '4', rem: 'To f' },
        { state: 'f', input: 'e', stack: 'e', trans: '5', rem: 'Popped bb on cc → Accepted ✓', accepted: true }
      ],
      'aabbccc ✗': [
        { state: 's', input: 'aabbccc', stack: 'e', trans: '—', rem: 'Start' },
        { state: 'q1', input: 'ccc', stack: 'bb', trans: '3', rem: 'Skipped aa, pushed bb' },
        { state: 'f', input: 'c', stack: 'e', trans: '5', rem: 'Stack empty, 1 c left → Rejected ✗', rejected: true }
      ]
    }
  },
  {
    diff: 'hard',
    label: '10. a^n b^m c^n',
    header: 'PDA M = ({s, q1, f}, {a, b, c}, {a}, Δ, s, {f}) · Outer Match + Inner Skip',
    mental: '<strong>Mental Model:</strong> Push a\'s in <span class="mono">s</span>, skip b\'s in <span class="mono">q1</span> (leaving a\'s untouched on stack!), then pop a on c in <span class="mono">f</span>.',
    deltas: [
      { num: 1, text: '((s, a, e), (s, a))', note: 'push a' },
      { num: 2, text: '((s, e, e), (q1, e))', note: 'to q1' },
      { num: 3, text: '((q1, b, e), (q1, e))', note: 'skip b (keep stack)' },
      { num: 4, text: '((q1, e, e), (f, e))', note: 'to f' },
      { num: 5, text: '((f, c, a), (f, e))', note: 'pop a on c' }
    ],
    traces: {
      'aabbbcc ✓': [
        { state: 's', input: 'aabbbcc', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'bbbcc', stack: 'aa', trans: '1', rem: 'Pushed aa' },
        { state: 'q1', input: 'cc', stack: 'aa', trans: '3', rem: 'Skipped bbb (stack still aa)' },
        { state: 'f', input: 'cc', stack: 'aa', trans: '4', rem: 'To f' },
        { state: 'f', input: 'e', stack: 'e', trans: '5', rem: 'Popped aa on cc → Accepted ✓', accepted: true }
      ],
      'aabbc ✗': [
        { state: 's', input: 'aabbc', stack: 'e', trans: '—', rem: 'Start' },
        { state: 'q1', input: 'c', stack: 'aa', trans: '3', rem: 'Pushed aa, skipped bb' },
        { state: 'f', input: 'e', stack: 'a', trans: '5', rem: '1 a left on stack → Rejected ✗', rejected: true }
      ]
    }
  },
  {
    diff: 'hard',
    label: '11. #a = #b',
    header: 'PDA M = ({s}, {a, b}, {a, b}, Δ, s, {s}) · Single-State Cancellation',
    mental: '<strong>Mental Model:</strong> Stack holds the <em>excess</em> of a\'s or b\'s. On reading a, either cancel a b on top or push a. On reading b, either cancel an a or push b.',
    deltas: [
      { num: 1, text: '((s, a, b), (s, e))', note: 'cancel b on a' },
      { num: 2, text: '((s, a, e), (s, a))', note: 'push a' },
      { num: 3, text: '((s, b, a), (s, e))', note: 'cancel a on b' },
      { num: 4, text: '((s, b, e), (s, b))', note: 'push b' }
    ],
    traces: {
      'abba ✓': [
        { state: 's', input: 'abba', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'bba', stack: 'a', trans: '2', rem: 'Push a' },
        { state: 's', input: 'ba', stack: 'e', trans: '3', rem: 'Cancel a on b' },
        { state: 's', input: 'a', stack: 'b', trans: '4', rem: 'Push b' },
        { state: 's', input: 'e', stack: 'e', trans: '1', rem: 'Cancel b on a → Accepted ✓', accepted: true }
      ],
      'aab ✗': [
        { state: 's', input: 'aab', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'ab', stack: 'a', trans: '2', rem: 'Push a' },
        { state: 's', input: 'b', stack: 'aa', trans: '2', rem: 'Push a' },
        { state: 's', input: 'e', stack: 'a', trans: '3', rem: '1 a left on stack → Rejected ✗', rejected: true }
      ]
    }
  },
  {
    diff: 'hard',
    label: '12. a^n b^m (n>m)',
    header: 'PDA M = ({s, q1, f}, {a, b}, {a}, Δ, s, {f}) · Inequality',
    mental: '<strong>Mental Model:</strong> Push a\'s in <span class="mono">s</span>, pop a on b in <span class="mono">q1</span>, then <strong>require popping at least one leftover a</strong> (<span class="mono text-amberx">((q1, e, a), (f, e))</span>) to reach f, and drain any remaining a\'s in f.',
    deltas: [
      { num: 1, text: '((s, a, e), (s, a))', note: 'push a' },
      { num: 2, text: '((s, e, e), (q1, e))', note: 'to q1' },
      { num: 3, text: '((q1, b, a), (q1, e))', note: 'pop a on b' },
      { num: 4, text: '((q1, e, a), (f, e))', note: 'pop >=1 extra a to f' },
      { num: 5, text: '((f, e, a), (f, e))', note: 'drain remaining a\'s' }
    ],
    traces: {
      'aaab ✓': [
        { state: 's', input: 'aaab', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: 'b', stack: 'aaa', trans: '1', rem: 'Pushed aaa' },
        { state: 'q1', input: 'b', stack: 'aaa', trans: '2', rem: 'To q1' },
        { state: 'q1', input: 'e', stack: 'aa', trans: '3', rem: 'Pop a on b' },
        { state: 'f', input: 'e', stack: 'a', trans: '4', rem: 'Pop 1st extra a → f' },
        { state: 'f', input: 'e', stack: 'e', trans: '5', rem: 'Drain extra a → Accepted ✓', accepted: true }
      ],
      'aabb ✗': [
        { state: 's', input: 'aabb', stack: 'e', trans: '—', rem: 'Start' },
        { state: 'q1', input: 'e', stack: 'e', trans: '3', rem: 'No leftover a to trigger rule 4 → Stuck in q1 ✗', rejected: true }
      ]
    }
  },
  {
    diff: 'hard',
    label: '13. () and []',
    header: "PDA M = ({s}, {'(', ')', '[', ']'}, {'(', '['}, Δ, s, {s}) · Two-Type Brackets",
    mental: '<strong>Mental Model:</strong> Single state <span class="mono">s</span>. Push <span class="mono">(</span> or <span class="mono">[</span>. Close symbols can only pop their exact matching open symbol from the top of the LIFO stack.',
    deltas: [
      { num: 1, text: '((s, (, e), (s, ())', note: 'push (' },
      { num: 2, text: '((s, [, e), (s, [))', note: 'push [' },
      { num: 3, text: '((s, ), (), (s, e))', note: 'pop ( on )' },
      { num: 4, text: '((s, ], [), (s, e))', note: 'pop [ on ]' }
    ],
    traces: {
      '([()]) ✓': [
        { state: 's', input: '([()])', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: '[()])', stack: '(', trans: '1', rem: 'Push (' },
        { state: 's', input: '()])', stack: '[(', trans: '2', rem: 'Push [' },
        { state: 's', input: ')])', stack: '([(', trans: '1', rem: 'Push (' },
        { state: 's', input: '])', stack: '[(', trans: '3', rem: 'Pop ( on )' },
        { state: 's', input: ')', stack: '(', trans: '4', rem: 'Pop [ on ]' },
        { state: 's', input: 'e', stack: 'e', trans: '3', rem: 'Accepted ✓', accepted: true }
      ],
      '([)] ✗': [
        { state: 's', input: '([)]', stack: 'e', trans: '—', rem: 'Start' },
        { state: 's', input: '[)]', stack: '(', trans: '1', rem: 'Push (' },
        { state: 's', input: ')]', stack: '[(', trans: '2', rem: 'Push [' },
        { state: 's', input: ')]', stack: '[(', trans: 'None', rem: 'Top is [, input is ) → Rejected ✗', rejected: true }
      ]
    }
  }
];
