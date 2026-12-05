import type { CFGExample, PlaybookPattern } from '../types/grammar';

export const CFG_PATTERNS: PlaybookPattern[] = [
  {
    title: '1. Nested Matching',
    tag: 'a^n b^n, a^n b^(2n), w c w^R',
    template: 'S -> aSb | e   (or S -> aSbb | e)',
    why: 'Wrap the recursive variable S with matching symbols on the left and right. Each step adds one layer simultaneously on both ends.',
    example: 'G = ({S, a, b}, {a, b}, { S -> aSbb, S -> e }, S)\nDerivation: S => aSbb => aaSbbbb => aabbbb ✓'
  },
  {
    title: '2. Independent Concat',
    tag: 'S -> AB (a*b*, a^n b^n c^m)',
    template: 'S -> AB,  A -> ...,  B -> ...',
    why: 'When two parts of a string have independent counts (like a^n b^n followed by c^m), split them into separate non-terminals A and B.',
    example: 'G = ({S, A, B, a, b, c}, {a, b, c}, R, S)\nR = { S -> AB, A -> aAb | e, B -> cB | e }'
  },
  {
    title: '3. Union / Branching',
    tag: 'S -> X | Y (i=j or j=k)',
    template: 'S -> X,  S -> Y',
    why: 'Whenever a language has an "OR" (+ or ∪), create one start rule per branch so the grammar chooses which constraint to satisfy.',
    example: 'L = { a^i b^j c^k | i = j or j = k }\nR = { S -> XC | AY, X -> aXb | e, C -> cC | e, A -> aA | e, Y -> bYc | e }'
  },
  {
    title: '4. Inequalities',
    tag: 'a^n b^m where n > m',
    template: 'S -> aS | aB,  B -> aBb | e',
    why: 'To force n > m, generate at least ONE extra "a" first (via S -> aB, optionally looping S -> aS), then match equal pairs in B.',
    example: 'G = ({S, B, a, b}, {a, b}, { S -> aS, S -> aB, B -> aBb, B -> e }, S)\nDerivation: S => aB => aaBb => aab ✓'
  },
  {
    title: '5. Recursive Blocks',
    tag: 'Balanced (), #a = #b',
    template: 'S -> (S) | SS | e',
    why: 'When valid blocks can be both NESTED inside each other and placed SIDE-BY-SIDE, combine wrapping (S -> (S)) with concatenation (S -> SS).',
    example: 'Equal #a = #b:\nR = { S -> aSb | bSa | SS | e }\nDerivation: S => SS => aSbS => abS => abbSa => abba ✓'
  }
];

export const CFG_EXAMPLES: CFGExample[] = [
  {
    id: 'anbn',
    diff: 'easy',
    title: '1. L = { a^n b^n | n >= 0 }',
    pattern: 'Nested Matching',
    walkthrough:
      '<strong>How to think:</strong> Each step adds one <span class="mono text-mint">a</span> on the left and one <span class="mono text-mint">b</span> on the right simultaneously using <span class="mono text-amberx">S -> aSb</span>. Stop with <span class="mono text-amberx">S -> e</span>.',
    sigma: '{a, b}',
    v: '{S, a, b}',
    rules: ['S -> aSb', 'S -> e'],
    derivs: {
      e: [
        { s: 'S', r: -1, d: 'Start at S.' },
        { s: 'e', r: 1, d: 'Apply S -> e (n = 0). Accepted ✓' }
      ],
      aabb: [
        { s: 'S', r: -1, d: 'Start at S.' },
        { s: 'aSb', r: 0, d: 'Wrap with a...b.' },
        { s: 'aaSbb', r: 0, d: 'Wrap again.' },
        { s: 'aabb', r: 1, d: 'Terminate S -> e. Accepted ✓' }
      ]
    }
  },
  {
    id: 'pal',
    diff: 'easy',
    title: '2. Palindromes on {a, b}*',
    pattern: 'Nested Matching',
    walkthrough:
      '<strong>How to think:</strong> A palindrome reads the same forwards and backwards. Wrap with <span class="mono text-amberx">aSa</span> or <span class="mono text-amberx">bSb</span>. Base cases: <span class="mono text-amberx">e</span> (even) and <span class="mono text-amberx">a, b</span> (odd center).',
    sigma: '{a, b}',
    v: 'Σ ∪ {S}',
    rules: ['S -> aSa', 'S -> bSb', 'S -> a', 'S -> b', 'S -> e'],
    derivs: {
      abba: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'aSa', r: 0, d: 'Outer a...a.' },
        { s: 'abSba', r: 1, d: 'Inner b...b.' },
        { s: 'abba', r: 4, d: 'Even center S -> e ✓' }
      ],
      aabaa: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'aSa', r: 0, d: 'Outer a...a.' },
        { s: 'aaSaa', r: 0, d: 'Second a...a.' },
        { s: 'aabaa', r: 3, d: 'Odd center S -> b ✓' }
      ]
    }
  },
  {
    id: 'paren',
    diff: 'easy',
    title: '3. Balanced Parentheses ()',
    pattern: 'Recursive Blocks',
    walkthrough:
      '<strong>How to think:</strong> Balanced parentheses can be nested <span class="mono text-amberx">S -> (S)</span> OR placed side-by-side <span class="mono text-amberx">S -> SS</span>. Empty string <span class="mono text-amberx">S -> e</span> is balanced.',
    sigma: "{'(', ')'}",
    v: 'Σ ∪ {S}',
    rules: ['S -> (S)', 'S -> SS', 'S -> e'],
    derivs: {
      '()()': [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'SS', r: 1, d: 'Split into two blocks.' },
        { s: '(S)S', r: 0, d: 'Wrap first S.' },
        { s: '()S', r: 2, d: 'First S -> e.' },
        { s: '()(S)', r: 0, d: 'Wrap second S.' },
        { s: '()()', r: 2, d: 'Second S -> e ✓' }
      ],
      '(())': [
        { s: 'S', r: -1, d: 'Start.' },
        { s: '(S)', r: 0, d: 'Outer pair.' },
        { s: '((S))', r: 0, d: 'Inner pair.' },
        { s: '(())', r: 2, d: 'S -> e ✓' }
      ]
    }
  },
  {
    id: 'astar_bstar',
    diff: 'easy',
    title: '4. L(a* b*)',
    pattern: 'Independent Concat',
    walkthrough:
      '<strong>How to think:</strong> All a\'s come before all b\'s, with independent counts. Split into <span class="mono text-amberx">S -> AB</span>, where A generates a* and B generates b*.',
    sigma: '{a, b}',
    v: 'Σ ∪ {S, A, B}',
    rules: ['S -> AB', 'A -> aA', 'A -> e', 'B -> bB', 'B -> e'],
    derivs: {
      ab: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'AB', r: 0, d: 'Split into A and B.' },
        { s: 'aAB', r: 1, d: 'Generate a.' },
        { s: 'aB', r: 2, d: 'End A.' },
        { s: 'abB', r: 3, d: 'Generate b.' },
        { s: 'ab', r: 4, d: 'End B ✓' }
      ],
      bbb: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'AB', r: 0, d: 'Split.' },
        { s: 'B', r: 2, d: '0 a\'s (A -> e).' },
        { s: 'bB', r: 3, d: '1st b.' },
        { s: 'bbB', r: 3, d: '2nd b.' },
        { s: 'bbbB', r: 3, d: '3rd b.' },
        { s: 'bbb', r: 4, d: 'End B ✓' }
      ]
    }
  },
  {
    id: 'board_a',
    diff: 'medium',
    title: '5. Board (a): ((aa+bb)*aba + bab(aa+bb)*)aaa [NOT Regular]',
    pattern: 'Non-Regular CFG',
    walkthrough:
      '<strong>How to think:</strong> To guarantee the CFG is <strong>NOT a Regular Grammar</strong>, put a non-terminal <em>before</em> terminals: <span class="mono text-amberx">S -> Taaa</span>. Then branch <span class="mono text-amberx">T -> Aaba | babB</span>.',
    sigma: '{a, b}',
    v: 'Σ ∪ {S, T, A, B}',
    rules: [
      'S -> Taaa',
      'T -> Aaba',
      'T -> babB',
      'A -> aaA',
      'A -> bbA',
      'A -> e',
      'B -> aaB',
      'B -> bbB',
      'B -> e'
    ],
    derivs: {
      aaabaaaa: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'Taaa', r: 0, d: 'Non-regular rule S -> Taaa.' },
        { s: 'Aabaaaa', r: 1, d: 'Left branch.' },
        { s: 'aaAabaaaa', r: 3, d: 'Loop aa.' },
        { s: 'aaabaaaa', r: 5, d: 'A -> e ✓' }
      ],
      babbbaaa: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'Taaa', r: 0, d: 'Apply S -> Taaa.' },
        { s: 'babBaaa', r: 2, d: 'Right branch.' },
        { s: 'babbbBaaa', r: 7, d: 'Loop bb.' },
        { s: 'babbbaaa', r: 8, d: 'B -> e ✓' }
      ]
    }
  },
  {
    id: 'anb2n',
    diff: 'medium',
    title: '6. L = { a^n b^(2n) | n >= 0 }',
    pattern: 'Nested Matching',
    walkthrough:
      '<strong>How to think:</strong> Twice as many b\'s as a\'s. For every 1 <span class="mono text-mint">a</span> on the left, emit 2 <span class="mono text-mint">b</span>\'s on the right: <span class="mono text-amberx">S -> aSbb | e</span>.',
    sigma: '{a, b}',
    v: 'Σ ∪ {S}',
    rules: ['S -> aSbb', 'S -> e'],
    derivs: {
      abb: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'aSbb', r: 0, d: '1 a, 2 b\'s.' },
        { s: 'abb', r: 1, d: 'S -> e ✓' }
      ],
      aabbbb: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'aSbb', r: 0, d: '1st layer.' },
        { s: 'aaSbbbb', r: 0, d: '2nd layer.' },
        { s: 'aabbbb', r: 1, d: 'S -> e ✓' }
      ]
    }
  },
  {
    id: 'a2nbn',
    diff: 'medium',
    title: '7. L = { a^(2n) b^n | n >= 0 }',
    pattern: 'Nested Matching',
    walkthrough:
      '<strong>How to think:</strong> Twice as many a\'s as b\'s. Emit 2 <span class="mono text-mint">a</span>\'s on the left for every 1 <span class="mono text-mint">b</span> on the right: <span class="mono text-amberx">S -> aaSb | e</span>.',
    sigma: '{a, b}',
    v: 'Σ ∪ {S}',
    rules: ['S -> aaSb', 'S -> e'],
    derivs: {
      aab: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'aaSb', r: 0, d: '2 a\'s, 1 b.' },
        { s: 'aab', r: 1, d: 'S -> e ✓' }
      ],
      aaaabb: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'aaSb', r: 0, d: '1st layer.' },
        { s: 'aaaaSbb', r: 0, d: '2nd layer.' },
        { s: 'aaaabb', r: 1, d: 'S -> e ✓' }
      ]
    }
  },
  {
    id: 'anbncm',
    diff: 'medium',
    title: '8. L = { a^n b^n c^m | n, m >= 0 }',
    pattern: 'Independent Concat',
    walkthrough:
      '<strong>How to think:</strong> Match a\'s and b\'s in <span class="mono text-amberx">A -> aAb | e</span>, and generate independent trailing c\'s in <span class="mono text-amberx">C -> cC | e</span>. Join with <span class="mono text-amberx">S -> AC</span>.',
    sigma: '{a, b, c}',
    v: 'Σ ∪ {S, A, C}',
    rules: ['S -> AC', 'A -> aAb', 'A -> e', 'C -> cC', 'C -> e'],
    derivs: {
      aabbcc: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'AC', r: 0, d: 'Split into A (a^n b^n) and C (c^m).' },
        { s: 'aAbC', r: 1, d: '1st ab.' },
        { s: 'aaAbbC', r: 1, d: '2nd ab.' },
        { s: 'aabbC', r: 2, d: 'End A.' },
        { s: 'aabbcC', r: 3, d: '1st c.' },
        { s: 'aabbccC', r: 3, d: '2nd c.' },
        { s: 'aabbcc', r: 4, d: 'End C ✓' }
      ],
      c: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'AC', r: 0, d: 'Split.' },
        { s: 'C', r: 2, d: 'n=0 (A -> e).' },
        { s: 'cC', r: 3, d: '1 c.' },
        { s: 'c', r: 4, d: 'End C ✓' }
      ]
    }
  },
  {
    id: 'anbmcm',
    diff: 'medium',
    title: '9. L = { a^n b^m c^m | n, m >= 0 }',
    pattern: 'Independent Concat',
    walkthrough:
      '<strong>How to think:</strong> Independent prefix <span class="mono text-amberx">A -> aA | e</span> followed by matched <span class="mono text-amberx">B -> bBc | e</span>. Join with <span class="mono text-amberx">S -> AB</span>.',
    sigma: '{a, b, c}',
    v: 'Σ ∪ {S, A, B}',
    rules: ['S -> AB', 'A -> aA', 'A -> e', 'B -> bBc', 'B -> e'],
    derivs: {
      aabbcc: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'AB', r: 0, d: 'Split into A (a^n) and B (b^m c^m).' },
        { s: 'aAB', r: 1, d: '1st a.' },
        { s: 'aaAB', r: 1, d: '2nd a.' },
        { s: 'aaB', r: 2, d: 'End A.' },
        { s: 'aabBc', r: 3, d: '1st bc.' },
        { s: 'aabbBcc', r: 3, d: '2nd bc.' },
        { s: 'aabbcc', r: 4, d: 'End B ✓' }
      ],
      abc: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'AB', r: 0, d: 'Split.' },
        { s: 'aAB', r: 1, d: '1 a.' },
        { s: 'aB', r: 2, d: 'End A.' },
        { s: 'abBc', r: 3, d: '1 bc.' },
        { s: 'abc', r: 4, d: 'End B ✓' }
      ]
    }
  },
  {
    id: 'anbmcn',
    diff: 'medium',
    title: '10. L = { a^n b^m c^n | n, m >= 0 }',
    pattern: 'Outer Match + Inner Star',
    walkthrough:
      '<strong>How to think:</strong> Outer a\'s and c\'s must match (<span class="mono text-amberx">S -> aSc</span>). Once done, transition to inner b\'s (<span class="mono text-amberx">S -> B</span>, <span class="mono text-amberx">B -> bB | e</span>).',
    sigma: '{a, b, c}',
    v: 'Σ ∪ {S, B}',
    rules: ['S -> aSc', 'S -> B', 'B -> bB', 'B -> e'],
    derivs: {
      aabbbcc: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'aSc', r: 0, d: 'Outer a...c.' },
        { s: 'aaScc', r: 0, d: 'Second a...c.' },
        { s: 'aaBcc', r: 1, d: 'Switch to inner B.' },
        { s: 'aabBcc', r: 2, d: '1st b.' },
        { s: 'aabbBcc', r: 2, d: '2nd b.' },
        { s: 'aabbbBcc', r: 2, d: '3rd b.' },
        { s: 'aabbbcc', r: 3, d: 'End B ✓' }
      ],
      ac: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'aSc', r: 0, d: 'Match a...c.' },
        { s: 'aBc', r: 1, d: 'Switch to B.' },
        { s: 'ac', r: 3, d: '0 b\'s (B -> e) ✓' }
      ]
    }
  },
  {
    id: 'more_a',
    diff: 'hard',
    title: '11. L = { a^n b^m | n > m >= 0 }',
    pattern: 'Inequalities',
    walkthrough:
      '<strong>How to think:</strong> Guarantee at least ONE extra <span class="mono text-mint">a</span> via <span class="mono text-amberx">S -> aA</span>. Inside A, either add more extra a\'s (<span class="mono text-amberx">A -> aA</span>), match pairs (<span class="mono text-amberx">A -> aAb</span>), or stop (<span class="mono text-amberx">A -> e</span>).',
    sigma: '{a, b}',
    v: 'Σ ∪ {S, A}',
    rules: ['S -> aA', 'A -> aAb', 'A -> aA', 'A -> e'],
    derivs: {
      a: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'aA', r: 0, d: 'Force >=1 extra a.' },
        { s: 'a', r: 3, d: 'A -> e (n=1, m=0) ✓' }
      ],
      aaab: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'aA', r: 0, d: '1st extra a.' },
        { s: 'aaA', r: 2, d: '2nd extra a.' },
        { s: 'aaaAb', r: 1, d: 'Match 1 ab pair.' },
        { s: 'aaab', r: 3, d: 'A -> e (n=3 > m=1) ✓' }
      ]
    }
  },
  {
    id: 'neq',
    diff: 'hard',
    title: '12. L = { a^n b^m | n != m }',
    pattern: 'Union of Inequalities',
    walkthrough:
      '<strong>How to think:</strong> <span class="mono">n != m</span> means EITHER <span class="mono text-mint">n > m</span> (branch A) OR <span class="mono text-mint">n < m</span> (branch B). Start with <span class="mono text-amberx">S -> A | B</span>.',
    sigma: '{a, b}',
    v: 'Σ ∪ {S, A, B, M}',
    rules: ['S -> A', 'S -> B', 'A -> aA', 'A -> aM', 'B -> Bb', 'B -> Mb', 'M -> aMb', 'M -> e'],
    derivs: {
      aab: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'A', r: 0, d: 'Choose n > m branch.' },
        { s: 'aM', r: 3, d: 'Force 1 extra a.' },
        { s: 'aaMb', r: 6, d: 'Match 1 ab.' },
        { s: 'aab', r: 7, d: 'M -> e ✓' }
      ],
      abb: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'B', r: 1, d: 'Choose n < m branch.' },
        { s: 'Mb', r: 5, d: 'Force 1 extra b.' },
        { s: 'aMbb', r: 6, d: 'Match 1 ab.' },
        { s: 'abb', r: 7, d: 'M -> e ✓' }
      ]
    }
  },
  {
    id: 'eq_ab',
    diff: 'hard',
    title: '13. Equal #a(w) = #b(w) in ANY order',
    pattern: 'Recursive Blocks',
    walkthrough:
      '<strong>How to think:</strong> Wrap balanced strings in either order (<span class="mono text-amberx">aSb</span> or <span class="mono text-amberx">bSa</span>) AND allow concatenating balanced blocks (<span class="mono text-amberx">SS</span>) so strings like <span class="mono">abba</span> work.',
    sigma: '{a, b}',
    v: 'Σ ∪ {S}',
    rules: ['S -> aSb', 'S -> bSa', 'S -> SS', 'S -> e'],
    derivs: {
      abba: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'SS', r: 2, d: 'Split into two balanced blocks.' },
        { s: 'aSbS', r: 0, d: 'First block: aSb.' },
        { s: 'abS', r: 3, d: 'S -> e.' },
        { s: 'abbSa', r: 1, d: 'Second block: bSa.' },
        { s: 'abba', r: 3, d: 'S -> e ✓' }
      ],
      baab: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'SS', r: 2, d: 'Split.' },
        { s: 'bSaS', r: 1, d: 'First: bSa.' },
        { s: 'baS', r: 3, d: 'S -> e.' },
        { s: 'baaSb', r: 0, d: 'Second: aSb.' },
        { s: 'baab', r: 3, d: 'S -> e ✓' }
      ]
    }
  },
  {
    id: 'union_abc',
    diff: 'hard',
    title: '14. L = { a^i b^j c^k | i = j or j = k }',
    pattern: 'Union / Branching',
    walkthrough:
      '<strong>How to think:</strong> Split on the OR: <span class="mono text-amberx">S -> XC | AY</span>. Left branch (<span class="mono">XC</span>) matches a\'s &amp; b\'s with free c\'s; right branch (<span class="mono">AY</span>) has free a\'s with matched b\'s &amp; c\'s.',
    sigma: '{a, b, c}',
    v: 'Σ ∪ {S, X, C, A, Y}',
    rules: ['S -> XC', 'S -> AY', 'X -> aXb', 'X -> e', 'C -> cC', 'C -> e', 'A -> aA', 'A -> e', 'Y -> bYc', 'Y -> e'],
    derivs: {
      abcc: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'XC', r: 0, d: 'Choose i = j branch.' },
        { s: 'aXbC', r: 2, d: 'Match 1 ab.' },
        { s: 'abC', r: 3, d: 'End X.' },
        { s: 'abcC', r: 4, d: '1st c.' },
        { s: 'abccC', r: 4, d: '2nd c.' },
        { s: 'abcc', r: 5, d: 'End C ✓' }
      ],
      aabc: [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'AY', r: 1, d: 'Choose j = k branch.' },
        { s: 'aAY', r: 6, d: '1st a.' },
        { s: 'aaAY', r: 6, d: '2nd a.' },
        { s: 'aaY', r: 7, d: 'End A.' },
        { s: 'aabYc', r: 8, d: 'Match 1 bc.' },
        { s: 'aabc', r: 9, d: 'End Y ✓' }
      ]
    }
  },
  {
    id: 'two_brackets',
    diff: 'hard',
    title: '15. Two-Type Balanced Brackets () and []',
    pattern: 'Recursive Blocks',
    walkthrough:
      '<strong>How to think:</strong> Extend balanced parentheses by adding a second wrapping rule <span class="mono text-amberx">S -> [S]</span>. Nesting and concatenation automatically prevent crossing like <span class="mono">([)]</span>.',
    sigma: "{'(', ')', '[', ']'}",
    v: 'Σ ∪ {S}',
    rules: ['S -> (S)', 'S -> [S]', 'S -> SS', 'S -> e'],
    derivs: {
      '([()])': [
        { s: 'S', r: -1, d: 'Start.' },
        { s: '(S)', r: 0, d: 'Outer ().' },
        { s: '([S])', r: 1, d: 'Middle [].' },
        { s: '([(S)])', r: 0, d: 'Inner ().' },
        { s: '([()])', r: 3, d: 'S -> e ✓' }
      ],
      '()[]': [
        { s: 'S', r: -1, d: 'Start.' },
        { s: 'SS', r: 2, d: 'Concatenate.' },
        { s: '(S)S', r: 0, d: 'First ().' },
        { s: '()S', r: 3, d: 'S -> e.' },
        { s: '()[S]', r: 1, d: 'Second [].' },
        { s: '()[]', r: 3, d: 'S -> e ✓' }
      ]
    }
  }
];
