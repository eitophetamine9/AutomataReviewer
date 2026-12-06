import type { GrammarProblem } from '../types/grammar';
import type { PDAProblem } from '../types/pda';
import type { FAPracticeProblem, QuizQuestion, TMPracticeProblem } from '../types/practice';

export const FA_LAB_PROBLEMS: Record<string, FAPracticeProblem> = {
  rx_ends_ab: {
    diff: 'easy',
    kind: 'regex',
    label: '[Easy][Regex] Strings ending in "ab" over {a, b}*',
    prompt: 'Write a regular expression for all strings over Σ = {a, b} ending with "ab".',
    sigma: ['a', 'b'],
    pos: ['ab', 'aab', 'bab', 'bbab'],
    neg: ['e', 'a', 'b', 'aba', 'abb'],
    hint: 'Allow any prefix with (a+b)* followed by ab.',
    modelAnswer: '(a+b)*ab'
  },
  rx_even_a: {
    diff: 'medium',
    kind: 'regex',
    label: '[Medium][Regex] Even number of a\'s over {a, b}*',
    prompt: 'Write a regular expression for all strings over Σ = {a, b} with an EVEN number of a\'s.',
    sigma: ['a', 'b'],
    pos: ['e', 'b', 'bb', 'aa', 'aba', 'baab'],
    neg: ['a', 'ab', 'ba', 'aaa', 'babaa'],
    hint: 'Pair a\'s inside (ab*ab*)* with b* outside.',
    modelAnswer: 'b*(ab*ab*)*'
  },
  rx_start_ab_end_ba: {
    diff: 'hard',
    kind: 'regex',
    label: '[Hard][Regex] Starts with "ab" AND ends with "ba"',
    prompt: 'Write a regular expression for all strings over Σ = {a, b}* that start with "ab" AND end with "ba" (watch out for overlap!).',
    sigma: ['a', 'b'],
    pos: ['aba', 'abba', 'ababa', 'abbba', 'abbaaaba'],
    neg: ['e', 'a', 'ab', 'ba', 'abab', 'aabba'],
    hint: 'Include the length-3 overlap "aba" separately: aba + ab(a+b)*ba.',
    modelAnswer: 'aba + ab(a+b)*ba'
  },
  rx_even_a_even_b: {
    diff: 'hard',
    kind: 'regex',
    label: '[Hard][Regex] Even a\'s AND Even b\'s over {a, b}*',
    prompt: 'Write a regular expression for all strings over Σ = {a, b}* with BOTH an even number of a\'s AND an even number of b\'s.',
    sigma: ['a', 'b'],
    pos: ['e', 'aa', 'bb', 'abab', 'aabb', 'baab', 'abaaab'],
    neg: ['a', 'b', 'ab', 'aab', 'abb', 'aaab', 'babaab'],
    hint: 'Use (aa + bb + (ab + ba)(aa + bb)*(ab + ba))*.',
    modelAnswer: '(aa + bb + (ab + ba)(aa + bb)*(ab + ba))*'
  },
  dfa_starts_aa: {
    diff: 'easy',
    kind: 'dfa',
    label: '[Easy][DFA q0–q3] Strings starting with "aa"',
    prompt: 'Construct a DFA (states q0..q3, start = q0, F = q2, trap = q3) for strings over {a, b}* that start with "aa".',
    sigma: ['a', 'b'],
    pos: ['aa', 'aaa', 'aab', 'aabba'],
    neg: ['e', 'a', 'b', 'ba', 'aba'],
    hint: 'q0 --a--> q1 --a--> q2 (loops a, b); b from q0 or q1 drops to trap state q3 (loops a, b).',
    modelAnswer: 'q0, a -> q1\nq0, b -> q3\nq1, a -> q2\nq1, b -> q3\nq2, a, b -> q2\nq3, a, b -> q3'
  },
  dfa_no_bb: {
    diff: 'medium',
    kind: 'dfa',
    label: '[Medium][DFA q0–q2] Strings NOT containing "bb"',
    prompt: 'Construct a DFA (states q0..q2, start = q0, F = q0, q1) for strings over {a, b}* that do NOT contain "bb".',
    sigma: ['a', 'b'],
    pos: ['e', 'a', 'b', 'ab', 'aba', 'baba'],
    neg: ['bb', 'abb', 'bba', 'abba'],
    hint: 'q0 (safe) goes to q1 on b; q1 resets to q0 on a, or traps in q2 on b.',
    modelAnswer: 'q0, a -> q0\nq0, b -> q1\nq1, a -> q0\nq1, b -> q2\nq2, a, b -> q2'
  },
  nfa_ends_aa: {
    diff: 'easy',
    kind: 'nfa',
    label: '[Easy][NFA] Ends in "aa" — Whiteboard 2-State Style',
    prompt: 'Construct an NFA (start = q0, F = q1) for strings over {a, b}* ending in "aa" using multi-char transition syntax (q0, aa -> q1).',
    sigma: ['a', 'b'],
    pos: ['aa', 'aaa', 'baa', 'bbbaa'],
    neg: ['e', 'a', 'b', 'ab', 'aab'],
    hint: 'Loop q0 on a and b, then jump q0, aa -> q1 (2 states!).',
    modelAnswer: 'q0, a, b -> q0\nq0, aa -> q1'
  },
  nfa_starts_aa_or_ends_bb: {
    diff: 'medium',
    kind: 'nfa',
    label: '[Medium][NFA] aa(a+b)* + (a+b)*bb — Whiteboard Union',
    prompt: 'Construct an NFA (start = q0, F = q2, q4) for L = { w ∈ {a, b}* | w starts with "aa" OR ends with "bb" } using e-branching and multi-char edges.',
    sigma: ['a', 'b'],
    pos: ['aa', 'aab', 'bb', 'abb', 'aabb'],
    neg: ['e', 'a', 'b', 'aba', 'ba'],
    hint: 'Split from q0 via e to q1 and q3: q1 --aa--> q2 (loop a,b); q3 (loop a,b) --bb--> q4.',
    modelAnswer: 'q0, e -> q1\nq0, e -> q3\nq1, aa -> q2\nq2, a, b -> q2\nq3, a, b -> q3\nq3, bb -> q4'
  },
  nfa_3rd_last_a: {
    diff: 'hard',
    kind: 'nfa',
    label: '[Hard][NFA] 3rd symbol from the END is "a"',
    prompt: 'Construct a 4-state NFA (start = q0, F = q3) where the 3rd character from the end is "a".',
    sigma: ['a', 'b'],
    pos: ['aaa', 'aab', 'abb', 'babb', 'baaa'],
    neg: ['e', 'a', 'aa', 'baa', 'abbb'],
    hint: 'Loop q0 on a and b; guess "a" to q1; step a,b to q2; step a,b to q3.',
    modelAnswer: 'q0, a, b -> q0\nq0, a -> q1\nq1, a, b -> q2\nq2, a, b -> q3'
  },
  dfa_has_ab_no_bb: {
    diff: 'hard',
    kind: 'dfa',
    label: '[Hard][DFA q0–q5] Contains "ab" AND Does NOT contain "bb"',
    prompt: 'Construct a DFA (states q0..q5, start = q0, F = q3, q4, trap = q5) for strings over {a, b}* that contain "ab" AND do NOT contain "bb".',
    sigma: ['a', 'b'],
    pos: ['ab', 'aab', 'aba', 'baaba', 'ababa'],
    neg: ['e', 'a', 'b', 'bb', 'abb', 'baa', 'bba'],
    hint: 'q0 (start) -> q1(a), q2(b). q1 -> q1(a), q3(b, saw ab & last=b!). q3 -> q4(a, saw ab & last=a), q5(b, trap). q4 -> q4(a), q3(b).',
    modelAnswer: 'q0, a -> q1\nq0, b -> q2\nq1, a -> q1\nq1, b -> q3\nq2, a -> q1\nq2, b -> q5\nq3, a -> q4\nq3, b -> q5\nq4, a -> q4\nq4, b -> q3\nq5, a, b -> q5'
  },
  nfa_bb_then_aa: {
    diff: 'hard',
    kind: 'nfa',
    label: '[Hard][NFA] Contains "bb" AND Ends with "aa"',
    prompt: 'Construct a 3-state Whiteboard NFA (start = q0, F = q2) for strings over {a, b}* that contain "bb" AND end with "aa".',
    sigma: ['a', 'b'],
    pos: ['bbaa', 'abbbaa', 'aabbaa', 'bbaabaa'],
    neg: ['e', 'aa', 'bb', 'bbaaab', 'bbaba', 'ababa'],
    hint: 'Since bb and aa cannot overlap, loop q0 on a,b -> jump bb to q1 -> loop q1 on a,b -> jump aa to q2.',
    modelAnswer: 'q0, a, b -> q0\nq0, bb -> q1\nq1, a, b -> q1\nq1, aa -> q2'
  }
};

export const CFG_LAB_PROBLEMS: Record<string, GrammarProblem> = {
  anbn: { diff: 'easy', label: '[Easy] L = { a^n b^n | n ≥ 0 }', prompt: 'Construct a CFG for L = { a^n b^n | n ≥ 0 } over Σ = {a, b}.', mode: 'cfg', sigma: 'a, b', pos: ['e', 'ab', 'aabb', 'aaabbb'], neg: ['a', 'b', 'aab', 'abb', 'ba'], hint: 'S -> aSb | e', modelV: 'a, b, S', modelRules: 'S -> aSb\nS -> e' },
  pal: { diff: 'easy', label: '[Easy] Palindromes on {a, b}*', prompt: 'Construct a CFG for all palindromes over Σ = {a, b} (including e, a, b).', mode: 'cfg', sigma: 'a, b', pos: ['e', 'a', 'b', 'aa', 'aba', 'abba', 'aabaa'], neg: ['ab', 'ba', 'aab', 'abab'], hint: 'Wrap with aSa, bSb; base cases e, a, b.', modelV: 'a, b, S', modelRules: 'S -> aSa | bSb | a | b | e' },
  paren: { diff: 'easy', label: '[Easy] Balanced Parentheses ()', prompt: 'Construct a CFG for all balanced strings of parentheses over Σ = {(, )}.', mode: 'cfg', sigma: '(, )', pos: ['e', '()', '(())', '()()', '(()())'], neg: ['(', ')', ')(', '(()', '())'], hint: 'S -> (S) | SS | e', modelV: '(, ), S', modelRules: 'S -> (S) | SS | e' },
  anb2n: { diff: 'medium', label: '[Medium] L = { a^n b^(2n) | n ≥ 0 }', prompt: 'Construct a CFG for L = { a^n b^(2n) | n ≥ 0 } — twice as many b\'s as a\'s.', mode: 'cfg', sigma: 'a, b', pos: ['e', 'abb', 'aabbbb'], neg: ['a', 'b', 'ab', 'aabb', 'abbb'], hint: 'S -> aSbb | e', modelV: 'a, b, S', modelRules: 'S -> aSbb | e' },
  anbncm: { diff: 'medium', label: '[Medium] L = { a^n b^n c^m | n, m ≥ 0 }', prompt: 'Construct a CFG for L = { a^n b^n c^m | n, m ≥ 0 } over Σ = {a, b, c}.', mode: 'cfg', sigma: 'a, b, c', pos: ['e', 'c', 'ab', 'abc', 'aabbcc', 'aabb'], neg: ['a', 'b', 'aab', 'abb', 'bc', 'ac'], hint: 'S -> AB, A -> aAb | e, B -> cB | e.', modelV: 'a, b, c, S, A, B', modelRules: 'S -> AB\nA -> aAb | e\nB -> cB | e' },
  board_a: { diff: 'medium', label: '[Medium] Board (a): ((aa+bb)*aba + bab(aa+bb)*)aaa [NOT Regular]', prompt: 'Construct a CFG (NOT a regular grammar) for ((aa + bb)*aba + bab(aa + bb)*)aaa.', mode: 'non-regular', sigma: 'a, b', pos: ['abaaaa', 'babaaa', 'aaabaaaa', 'babbbaaa'], neg: ['aba', 'bab', 'aaa', 'abaa'], hint: 'Start with S -> Taaa so it is NOT regular! Then T -> Aaba | babB.', modelV: 'a, b, S, T, A, B', modelRules: 'S -> Taaa\nT -> Aaba | babB\nA -> aaA | bbA | e\nB -> aaB | bbB | e' },
  odd_pal: { diff: 'medium', label: '[Medium] Odd-length Palindromes on {a, b}*', prompt: 'Construct a CFG for all ODD-LENGTH palindromes over Σ = {a, b} (no e, no even-length strings).', mode: 'cfg', sigma: 'a, b', pos: ['a', 'b', 'aba', 'bab', 'aabaa'], neg: ['e', 'aa', 'bb', 'abba', 'ab'], hint: 'Same as Palindromes, just remove S -> e!', modelV: 'a, b, S', modelRules: 'S -> aSa | bSb | a | b' },
  more_a: { diff: 'hard', label: '[Hard] L = { a^n b^m | n > m ≥ 0 }', prompt: 'Construct a CFG for L = { a^n b^m | n > m ≥ 0 } (strictly more a\'s than b\'s).', mode: 'cfg', sigma: 'a, b', pos: ['a', 'aa', 'aab', 'aaab', 'aaabb'], neg: ['e', 'b', 'ab', 'aabb', 'abb', 'ba'], hint: 'S -> aS | aB, B -> aBb | e.', modelV: 'a, b, S, B', modelRules: 'S -> aS | aB\nB -> aBb | e' },
  eq_ab: { diff: 'hard', label: '[Hard] Equal # of a\'s and b\'s in any order', prompt: 'Construct a CFG for L = { w ∈ {a, b}* | #a(w) = #b(w) }.', mode: 'cfg', sigma: 'a, b', pos: ['e', 'ab', 'ba', 'aabb', 'abba', 'baba'], neg: ['a', 'b', 'aab', 'abb', 'baa'], hint: 'S -> aSb | bSa | SS | e.', modelV: 'a, b, S', modelRules: 'S -> aSb | bSa | SS | e' },
  wcwr: { diff: 'hard', label: '[Hard] L = { w c w^R | w ∈ {a, b}* }', prompt: 'Construct a CFG for center-marked palindromes L = { w c w^R | w ∈ {a, b}* } over Σ = {a, b, c}.', mode: 'cfg', sigma: 'a, b, c', pos: ['c', 'aca', 'bcb', 'abcba', 'aacaa'], neg: ['e', 'a', 'cc', 'acb', 'abca'], hint: 'S -> aSa | bSb | c.', modelV: 'a, b, c, S', modelRules: 'S -> aSa | bSb | c' },
  union_abc: { diff: 'hard', label: '[Hard] L = { a^i b^j c^k | i = j or j = k }', prompt: 'Construct a CFG for L = { a^i b^j c^k | i = j or j = k, i,j,k ≥ 0 }.', mode: 'cfg', sigma: 'a, b, c', pos: ['e', 'a', 'c', 'ab', 'bc', 'abcc', 'aabc', 'aabbcc'], neg: ['b', 'ba', 'cb', 'aab', 'abb', 'abbc'], hint: 'S -> XC | AY, X -> aXb | e, C -> cC | e, A -> aA | e, Y -> bYc | e.', modelV: 'a, b, c, S, X, C, A, Y', modelRules: 'S -> XC | AY\nX -> aXb | e\nC -> cC | e\nA -> aA | e\nY -> bYc | e' }
};

export const RG_LAB_PROBLEMS: Record<string, GrammarProblem> = {
  astar_bstar: { diff: 'easy', label: '[Easy] L(a*b*)', prompt: 'Construct a Right-Linear Regular Grammar for L(a*b*) over Σ = {a, b}.', mode: 'regular', sigma: 'a, b', pos: ['e', 'a', 'b', 'aa', 'ab', 'aabbb'], neg: ['ba', 'aba', 'bab'], hint: 'S -> aS | B, B -> bB | e.', modelV: 'a, b, S, B', modelRules: 'S -> aS | B\nB -> bB | e' },
  end_aa: { diff: 'easy', label: '[Easy] Strings ending in "aa"', prompt: 'Construct a Regular Grammar for all strings over {a, b}* ending with "aa".', mode: 'regular', sigma: 'a, b', pos: ['aa', 'aaa', 'baa', 'abaa', 'bbaa'], neg: ['e', 'a', 'b', 'ab', 'aab'], hint: 'S -> aS | bS | aa.', modelV: 'a, b, S', modelRules: 'S -> aS | bS | aa' },
  board_b: { diff: 'medium', label: '[Medium] Board (b): aaa((aa+bb)*aba + bab(aa+bb)*)', prompt: 'Construct a Regular Grammar directly for aaa((aa + bb)*aba + bab(aa + bb)*).', mode: 'regular', sigma: 'a, b', pos: ['aaaaba', 'aaabab', 'aaabbaba', 'aaababaa'], neg: ['aba', 'aaa', 'aaabbb', 'aaababa'], hint: 'S -> aaaT, T -> A | B, A -> aaA | bbA | aba, B -> babC, C -> aaC | bbC | e.', modelV: 'a, b, S, T, A, B, C', modelRules: 'S -> aaaT\nT -> A | B\nA -> aaA | bbA | aba\nB -> babC\nC -> aaC | bbC | e' },
  contains_aba: { diff: 'medium', label: '[Medium] Strings containing "aba"', prompt: 'Construct a Regular Grammar for all strings over {a, b}* that contain "aba" as a substring.', mode: 'regular', sigma: 'a, b', pos: ['aba', 'aaba', 'abab', 'babab'], neg: ['e', 'a', 'ab', 'ba', 'aab', 'bba'], hint: 'S -> aS | bS | abaT, T -> aT | bT | e.', modelV: 'a, b, S, T', modelRules: 'S -> aS | bS | abaT\nT -> aT | bT | e' },
  no_abb: { diff: 'hard', label: '[Hard] Strings NOT containing "abb"', prompt: 'Construct a Regular Grammar for all strings over {a, b}* that do NOT contain "abb".', mode: 'regular', sigma: 'a, b', pos: ['e', 'a', 'b', 'ab', 'aba', 'aab', 'bbba'], neg: ['abb', 'aabb', 'babb', 'abba'], hint: 'Track progress: S (none) -> bS | aA | e; A (saw a) -> aA | bB | e; B (saw ab) -> aA | e (no b transition!).', modelV: 'a, b, S, A, B', modelRules: 'S -> bS | aA | e\nA -> aA | bB | e\nB -> aA | e' },
  even_a: { diff: 'hard', label: '[Hard] Strings with an EVEN number of a\'s', prompt: 'Construct a Regular Grammar for all strings over {a, b}* with an EVEN number of a\'s (0, 2, 4, ...).', mode: 'regular', sigma: 'a, b', pos: ['e', 'b', 'bb', 'aa', 'aba', 'baab', 'aaaa'], neg: ['a', 'ab', 'ba', 'aaa', 'babaa'], hint: 'Two states: S (even) -> bS | aA | e; A (odd) -> bA | aS.', modelV: 'a, b, S, A', modelRules: 'S -> bS | aA | e\nA -> bA | aS' }
};

export const PDA_LAB_PROBLEMS: Record<string, PDAProblem> = {
  anbn: { diff: 'easy', label: '[Easy] L = { a^n b^n | n ≥ 0 }', prompt: 'Construct a PDA from scratch for L = { a^n b^n | n ≥ 0 } (start state s).', k: 's, f', sigma: 'a, b', gamma: 'a', f: 'f', pos: ['e', 'ab', 'aabb', 'aaabbb'], neg: ['a', 'b', 'aab', 'abb', 'ba'], hint: 'Push a in s, switch s->f on e, pop a on b in f.', model: '((s, a, e), (s, a))\n((s, e, e), (f, e))\n((f, b, a), (f, e))' },
  paren: { diff: 'easy', label: '[Easy] Balanced Parentheses ()', prompt: 'Construct a PDA from scratch for all balanced parentheses over Σ = {(, )}.', k: 's', sigma: '(, )', gamma: '(', f: 's', pos: ['e', '()', '(())', '()()', '(()())'], neg: ['(', ')', ')(', '(()', '())'], hint: 'Single state s (F={s}): push ( on (, pop ( on ).', model: '((s, (, e), (s, ())\n((s, ), (), (s, e))' },
  astar_bstar: { diff: 'easy', label: '[Easy] L(a*b*)', prompt: 'Construct a PDA for L(a*b*) (remember: a PDA does not have to use its stack!).', k: 's, f', sigma: 'a, b', gamma: '', f: 'f', pos: ['e', 'a', 'b', 'aa', 'ab', 'aabbb'], neg: ['ba', 'aba', 'bab'], hint: 'Read a in s with stack e, switch s->f on e, read b in f with stack e.', model: '((s, a, e), (s, e))\n((s, e, e), (f, e))\n((f, b, e), (f, e))' },
  pal: { diff: 'medium', label: '[Medium] Palindromes on {a, b}*', prompt: 'Construct a PDA for all palindromes over Σ = {a, b} (both even and odd length).', k: 's, f', sigma: 'a, b', gamma: 'a, b', f: 'f', pos: ['e', 'a', 'b', 'aa', 'aba', 'abba', 'aabaa'], neg: ['ab', 'ba', 'aab', 'abab'], hint: 'Push a/b in s; switch to f on e (even), a (odd), or b (odd); pop matching a/b in f.', model: '((s, a, e), (s, a))\n((s, b, e), (s, b))\n((s, e, e), (f, e))\n((s, a, e), (f, e))\n((s, b, e), (f, e))\n((f, a, a), (f, e))\n((f, b, b), (f, e))' },
  wcwr: { diff: 'medium', label: '[Medium] L = { w c w^R | w ∈ {a, b}* }', prompt: 'Construct a PDA for center-marked palindromes L = { w c w^R | w ∈ {a, b}* }.', k: 's, f', sigma: 'a, b, c', gamma: 'a, b', f: 'f', pos: ['c', 'aca', 'bcb', 'abcba', 'aacaa'], neg: ['e', 'a', 'cc', 'acb', 'abca'], hint: 'Push a/b in s, switch to f ONLY when reading c: ((s, c, e), (f, e)), then pop matching a/b in f.', model: '((s, a, e), (s, a))\n((s, b, e), (s, b))\n((s, c, e), (f, e))\n((f, a, a), (f, e))\n((f, b, b), (f, e))' },
  anb2n: { diff: 'medium', label: '[Medium] L = { a^n b^(2n) | n ≥ 0 }', prompt: 'Construct a PDA for L = { a^n b^(2n) | n ≥ 0 }.', k: 's, f', sigma: 'a, b', gamma: 'a', f: 'f', pos: ['e', 'abb', 'aabbbb'], neg: ['a', 'b', 'ab', 'aabb', 'abbb'], hint: 'Push "aa" on each input a: ((s, a, e), (s, aa)), switch to f, pop one a per b.', model: '((s, a, e), (s, aa))\n((s, e, e), (f, e))\n((f, b, a), (f, e))' },
  anbncm: { diff: 'hard', label: '[Hard] L = { a^n b^n c^m | n, m ≥ 0 }', prompt: 'Construct a PDA for L = { a^n b^n c^m | n, m ≥ 0 } over Σ = {a, b, c}.', k: 's, q1, f', sigma: 'a, b, c', gamma: 'a', f: 'f', pos: ['e', 'c', 'ab', 'abc', 'aabbcc', 'aabb'], neg: ['a', 'b', 'aab', 'abb', 'bc', 'ac'], hint: '3 states: push a in s, switch to q1 and pop a on b, switch to f and consume c without touching stack.', model: '((s, a, e), (s, a))\n((s, e, e), (q1, e))\n((q1, b, a), (q1, e))\n((q1, e, e), (f, e))\n((f, c, e), (f, e))' },
  eq_ab: { diff: 'hard', label: '[Hard] Equal # of a\'s and b\'s in any order', prompt: 'Construct a single-state PDA (K={s}, F={s}) for L = { w ∈ {a, b}* | #a(w) = #b(w) }.', k: 's', sigma: 'a, b', gamma: 'a, b', f: 's', pos: ['e', 'ab', 'ba', 'aabb', 'abba', 'baba'], neg: ['a', 'b', 'aab', 'abb', 'baa'], hint: 'In state s: if reading a, either pop b or push a; if reading b, either pop a or push b.', model: '((s, a, b), (s, e))\n((s, a, e), (s, a))\n((s, b, a), (s, e))\n((s, b, e), (s, b))' },
  cfg_to_pda_anbn: {
    diff: 'medium',
    label: '[Medium] CFG -> PDA: a^n b^n (G -> Top-Down M)',
    prompt: 'Convert CFG G = ({S, a, b}, {a, b}, {S -> aSb | e}, S) into top-down PDA M = (K, Σ, Γ, s, F) and Δ.',
    k: 's, f',
    sigma: 'a, b',
    gamma: 'S',
    f: 'f',
    pos: ['e', 'ab', 'aabb', 'aaabbb'],
    neg: ['a', 'b', 'aab', 'abb', 'ba'],
    hint: 'Push S on ((s, e, e), (f, S)); expand S via ((f, e, S), (f, aSb)) and ((f, e, S), (f, e)); match terminals with ((f, a, a), (f, e)) and ((f, b, b), (f, e)).',
    model: '((s, e, e), (f, S))\n((f, e, S), (f, aSb))\n((f, e, S), (f, e))\n((f, a, a), (f, e))\n((f, b, b), (f, e))'
  }
};

export const TM_LAB_PROBLEMS: Record<string, TMPracticeProblem> = {
  tm_starts_aa: {
    diff: 'easy',
    label: '[Easy] Starts with "aa" over {a, b}',
    prompt: 'Construct a macro TM that outputs #Y# if the input starts with "aa", and #N# otherwise (CS313 Leftmost Output Rule).',
    tests: [
      { input: 'aab', expected: 'Y' },
      { input: 'aa', expected: 'Y' },
      { input: 'a', expected: 'N' },
      { input: 'baa', expected: 'N' },
      { input: '', expected: 'N' }
    ],
    hint: 'Jump left with L_# R (1st char), check a -> R (2nd char), check a -> R_# E (Y) R. On # go directly to E (N) R; on b go to R_# E (N) R.',
    modelDsl: `> s0: L_# R @90,120
s1: R @260,120
acc: R_# E (Y) R @470,120
rejH: E (N) R @180,260
rejS: R_# E (N) R @390,260

s0 --(a)--> s1
s0 --(#)--> rejH
s0 --(b)--> rejS
s1 --(a)--> acc
s1 --(#)--> rejH
s1 --(b)--> rejS`
  },
  tm_unary_add: {
    diff: 'easy',
    label: '[Easy] Unary Addition (x + y)',
    prompt: 'Construct a macro TM that transforms #I^x#I^y# into #I^(x+y)#.',
    tests: [
      { input: 'III#II', expected: 'IIIII' },
      { input: '#II', expected: 'II' },
      { input: 'II#', expected: 'II' },
      { input: '#', expected: '' }
    ],
    hint: 'A single node with S_L shifts the second unary block left by 1 cell over the separating #.',
    modelDsl: `> s0: S_L @180,120`
  },
  tm_bitwise_not: {
    diff: 'easy',
    label: '[Easy] Bitwise NOT (~w)',
    prompt: 'Construct a macro TM that flips every bit of a binary string #w# (0 ↔ 1) and returns to the trailing #.',
    tests: [
      { input: '1010', expected: '0101' },
      { input: '0', expected: '1' },
      { input: '111', expected: '000' }
    ],
    hint: 'Step L from the trailing #: if 0 write 1 and loop; if 1 write 0 and loop; when # is reached, return with R_#.',
    modelDsl: `> s0: L @110,140
w1: 1 @280,80
w0: 0 @280,200
done: R_# @110,270

s0 --(0)--> w1
w1 --> s0
s0 --(1)--> w0
w0 --> s0
s0 --(#)--> done`
  },
  tm_anbn: {
    diff: 'medium',
    label: '[Medium] L = { a^n b^n | n ≥ 0 }',
    prompt: 'Construct a macro TM that decides L = { a^n b^n | n ≥ 0 } (output #Y# or #N#).',
    tests: [
      { input: 'aabb', expected: 'Y' },
      { input: 'ab', expected: 'Y' },
      { input: '', expected: 'Y' },
      { input: 'aab', expected: 'N' },
      { input: 'abb', expected: 'N' },
      { input: 'aba', expected: 'N' }
    ],
    hint: 'From L_#, scan R (skip X) to mark a->X, scan R (skip a, Y) to mark b->Y, then loop back to L_#. When Y or # is reached in rA, verify Y* #.',
    modelDsl: `> s0: L_# @75,120
rA: R @195,120
wX: X @325,120
rB: R @455,120
wY: Y @585,120
vY: R @195,255
acc: E (Y) R @385,255
rejH: E (N) R @585,255
rejS: R_# E (N) R @385,360

s0 --> rA
rA --(X)--> rA
rA --(a)--> wX
rA --(Y)--> vY
rA --(#)--> acc
rA --(other)--> rejS
wX --> rB
rB --(a, Y)--> rB
rB --(b)--> wY
rB --(#)--> rejH
rB --(other)--> rejS
wY --> s0
vY --(Y)--> vY
vY --(#)--> acc
vY --(other)--> rejS`
  },
  tm_mod3: {
    diff: 'medium',
    label: '[Medium] Unary Mod 3 (n mod 3)',
    prompt: 'Construct a macro TM that computes #I^n# -> #I^(n mod 3)# at Index 1.',
    tests: [
      { input: 'IIIII', expected: 'II' },
      { input: 'IIII', expected: 'I' },
      { input: 'III', expected: '' },
      { input: 'II', expected: 'II' },
      { input: '', expected: '' }
    ],
    hint: 'Step L three times. If all 3 are I, jump R_# and erase 3 I\'s (L # L # L #) and loop. If # is hit on step 1, halt with R; on step 2 or 3, halt with R_#.',
    modelDsl: `> l1: L @85,125
l2: L @220,125
l3: L @355,125
sub: R_# L # L # L # @560,125
h0: R @85,260
hR: R_# @290,260

l1 --(I)--> l2
l1 --(#)--> h0
l2 --(I)--> l3
l2 --(#)--> hR
l3 --(I)--> sub
l3 --(#)--> hR
sub --> l1`
  },
  tm_anbmcn: {
    diff: 'hard',
    label: '[Hard] L = { a^n b^m c^n | n, m ≥ 0 }',
    prompt: 'Construct a macro TM using the Compact Outside-In Template to decide L = { a^n b^m c^n | n, m ≥ 0 }.',
    tests: [
      { input: 'abbbc', expected: 'Y' },
      { input: 'aabcc', expected: 'Y' },
      { input: 'bbb', expected: 'Y' },
      { input: '', expected: 'Y' },
      { input: 'aac', expected: 'N' },
      { input: 'acc', expected: 'N' },
      { input: 'abcb', expected: 'N' }
    ],
    hint: 'Outside-In: > L (loop X), mark c -> X L_#, scan R (loop X), mark a -> X R_#, loop back. On b, verify (b, X)* # -> R_# E (Y) R.',
    modelDsl: `> s0: L @95,120
mC: X L_# @265,120
rA: R @435,120
mA: X R_# @605,120
vB: L @95,290
acc: R_# E (Y) R @305,290
rejS: R_# E (N) R @535,290
rejH: E (N) R @745,290

s0 --(X)--> s0
s0 --(c)--> mC
s0 --(b)--> vB
s0 --(#)--> acc
s0 --(a)--> rejS
mC --> rA
rA --(X)--> rA
rA --(a)--> mA
rA --(b, c)--> rejS
rA --(#)--> rejH
mA --> s0
vB --(b, X)--> vB
vB --(#)--> acc
vB --(a, c)--> rejS`
  }
};

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  // FA: Regex, DFA & NFA (5 Qs)
  { topic: 'fa', diff: 'easy', q: 'Which regular expression matches strings over {a, b}* that contain at least one "a"?', opts: ['(a+b)*', 'b*ab*', '(a+b)*a(a+b)*', 'a*b*'], ans: 2, exp: '(a+b)*a(a+b)* allows anything before and after at least one "a".' },
  { topic: 'fa', diff: 'easy', q: 'In a DFA with states q0..qn, how many outgoing transitions must each state have for every symbol in Σ?', opts: ['At least 0', 'Exactly 1', 'At most 2', 'Depends on e-transitions'], ans: 1, exp: 'A DFA has a total transition function δ: K × Σ → K, so every (state, symbol) pair has exactly 1 transition.' },
  { topic: 'fa', diff: 'easy', q: 'Using multi-character NFA edges, how many states are needed for L = { w ∈ {a, b}* | w ends in aa }?', opts: ['2 states (q0 loops a,b and q0 --aa-> q1)', '3 states (q0, q1, q2)', '4 states including a trap state', '5 states with e-transitions'], ans: 0, exp: 'With multi-character NFA edges, looping q0 on a, b and jumping q0 --aa--> ((q1)) takes only 2 states!' },
  { topic: 'fa', diff: 'medium', q: 'In an NFA, when is an input string w accepted?', opts: ['Every computation path ends in F', 'At least one computation path ends in F after reading all of w', 'No e-transitions are used', 'The NFA never enters a dead state'], ans: 1, exp: 'Nondeterminism accepts if ANY valid path (including e-closures and multi-char transitions) ends in an accepting state.' },
  { topic: 'fa', diff: 'hard', q: 'How many states are required for a minimal DFA vs. NFA to accept strings where the k-th symbol from the end is "a"?', opts: ['DFA: k+1, NFA: 2^k', 'DFA: 2^k, NFA: k+1', 'Both require k+1 states', 'Both require 2^k states'], ans: 1, exp: 'An NFA only needs k+1 states (guess the position), whereas a DFA must remember the last k symbols (2^k states).' },

  // RG: Regular Grammars (5 Qs)
  { topic: 'rg', diff: 'easy', q: 'In G = (V, Σ, R, S), what does (V - Σ) represent?', opts: ['Set of terminals', 'Set of non-terminals', 'Final states', 'Empty string'], ans: 1, exp: 'V contains both terminals and non-terminals, so V - Σ is the set of non-terminals.' },
  { topic: 'rg', diff: 'easy', q: 'Which rule makes a grammar NOT a Regular Grammar?', opts: ['S -> aaaT', 'A -> abaf', 'S -> Taaa', 'C -> e'], ans: 2, exp: 'In a Regular Grammar, a non-terminal on the RHS must be at the rightmost end. S -> Taaa violates this.' },
  { topic: 'rg', diff: 'medium', q: 'Which Regular Grammar accepts all strings over {a, b}* ending with "aa"?', opts: ['S -> aaS | bS | e', 'S -> aS | bS | aa', 'S -> Saa | e', 'S -> aA | bS, A -> a'], ans: 1, exp: 'S -> aS | bS | aa loops freely on a or b and terminates cleanly with "aa".' },
  { topic: 'rg', diff: 'medium', q: 'In a Regular Grammar for "strings with even a\'s", why must S -> e exist while A -> e does not?', opts: ['S represents an odd number of a\'s', 'S represents even a\'s (accepting state), while A represents odd a\'s', 'Regular grammars allow only one terminal rule', 'A is a start-only variable'], ans: 1, exp: 'Only variables corresponding to accepting conditions derive e.' },
  { topic: 'rg', diff: 'hard', q: 'Why does the Regular Grammar for "strings NOT containing abb" omit "q3 -> e"?', opts: ['q3 is the start state', 'q3 is the trap state (q3 ∉ F), so derivations entering q3 must not terminate', 'e is not allowed in Regular Grammars', 'q3 has no incoming transitions'], ans: 1, exp: 'Only accepting states q ∈ F get q -> e; omitting q3 -> e ensures strings containing "abb" cannot terminate.' },

  // CFG: Context-Free Grammars (5 Qs)
  { topic: 'cfg', diff: 'easy', q: 'Which CFG rule generates L = { a^n b^n | n ≥ 0 }?', opts: ['S -> aSb | e', 'S -> Sa | b', 'S -> abS | e', 'S -> aA, A -> b'], ans: 0, exp: 'S -> aSb adds balanced pairs around the center, and S -> e finishes the recursion.' },
  { topic: 'cfg', diff: 'medium', q: 'Which CFG rule generates L = { a^n b^(2n) | n ≥ 0 }?', opts: ['S -> aaSb | e', 'S -> aSbb | e', 'S -> aSb | bb', 'S -> abS | e'], ans: 1, exp: 'S -> aSbb adds one a on the left and two b\'s on the right at each step.' },
  { topic: 'cfg', diff: 'medium', q: 'How do you construct a CFG for L = { a^n b^n c^m | n, m ≥ 0 }?', opts: ['S -> aSbc | e', 'S -> AB, A -> aAb | e, B -> cB | e', 'S -> aSb | cS | e', 'S -> ABC'], ans: 1, exp: 'Use independent concatenation S -> AB where A generates a^n b^n and B generates c^m.' },
  { topic: 'cfg', diff: 'hard', q: 'Which CFG generates L = { a^n b^m | n > m ≥ 0 } (strictly more a\'s than b\'s)?', opts: ['S -> aSb | e', 'S -> aS | aB, B -> aBb | e', 'S -> aSb | a', 'S -> aaSb | e'], ans: 1, exp: 'S -> aB guarantees at least one extra a, S -> aS allows more extra a\'s, and B -> aBb | e matches equal pairs.' },
  { topic: 'cfg', diff: 'hard', q: 'Which CFG generates L = { w ∈ {a, b}* | #a(w) = #b(w) }?', opts: ['S -> aSb | bSa | e', 'S -> aSb | bSa | SS | e', 'S -> abS | baS | e', 'S -> aS | bS | e'], ans: 1, exp: 'S -> SS is essential so strings like "abba" or "abab" (concatenation of balanced blocks) can be derived.' },

  // PDA: Pushdown Automata (5 Qs)
  { topic: 'pda', diff: 'easy', q: 'What are the 3 conditions for a PDA to accept a string in Lewis & Papadimitriou notation?', opts: ['Input = e, Stack = S, State ∈ F', 'Input = e, Stack = e, State ∈ F', 'Input = e, Stack = anything, State ∈ F', 'Input = e, Stack = e, State = s'], ans: 1, exp: 'Acceptance requires empty input (e), empty stack (e), AND current state ∈ F.' },
  { topic: 'pda', diff: 'easy', q: 'What does the PDA transition ((f, b, a), (f, e)) do?', opts: ['Reads a, pushes b', 'Reads b, pushes a', 'Reads b, pops a from top of stack', 'Replaces b with a'], ans: 2, exp: 'Format is ((p, input, pop), (q, push)). It reads b and pops a.' },
  { topic: 'pda', diff: 'medium', q: 'In the Palindrome PDA on {a, b}*, why are ((s, a, e), (f, e)) and ((s, b, e), (f, e)) needed?', opts: ['To push the first half', 'To skip the single middle symbol of odd-length palindromes', 'To pop the second half', 'To accept e'], ans: 1, exp: 'Odd-length palindromes like "aba" have a center character that does not need to be matched.' },
  { topic: 'pda', diff: 'medium', q: 'In a PDA for L = { a^n b^(2n) | n ≥ 0 }, what is the cleanest push transition?', opts: ['((s, a, e), (s, a))', '((s, a, e), (s, aa))', '((s, aa, e), (s, a))', '((s, a, a), (s, aa))'], ans: 1, exp: 'Push "aa" onto the stack for each input "a", then pop one "a" for each input "b".' },
  { topic: 'pda', diff: 'hard', q: 'Which single-state PDA (K={s}, F={s}) accepts { w ∈ {a, b}* | #a(w) = #b(w) }?', opts: ['Push a on a, pop a on b only', '((s,a,b),(s,e)), ((s,a,e),(s,a)), ((s,b,a),(s,e)), ((s,b,e),(s,b))', '((s,a,e),(s,a)), ((s,b,e),(s,b))', 'Not possible with a PDA'], ans: 1, exp: 'Each a either cancels a b on top of the stack or pushes a; each b either cancels an a or pushes b.' },

  // TM: Turing Machines (5 Qs)
  { topic: 'tm', diff: 'easy', q: 'In CS313 Turing Machine notation, where does the head start on #w# and where must output #u# end?', opts: ['Starts at index 0; output anywhere', 'Starts on rightmost #; output at index 1 with head on trailing #', 'Starts on index 1; head at index 0', 'Starts on leftmost #; head on origin'], ans: 1, exp: 'Input #w# starts with head on rightmost #; output #u# must satisfy the Leftmost Output Rule (starts at index 1, head on trailing #).' },
  { topic: 'tm', diff: 'easy', q: 'What does the macro machine E (N) R do if called when the head stands right on the rightmost #?', opts: ['Erases backwards through the word, writes N at index 1, moves R to trailing #', 'Writes N inside the origin cell', 'Throws an infinite scan error', 'Shifts the tape right'], ans: 0, exp: 'E erases symbols moving left until it reaches the leftmost #, steps back right (index 1), then (N) R writes N and moves to the trailing #.' },
  { topic: 'tm', diff: 'medium', q: 'Why do reject branches from a rightward R-scan on "#" go to E (N) R instead of R_# E (N) R?', opts: ['R_# would skip past the trailing # to a further blank, breaking the Leftmost Rule', 'E (N) R accepts instead of rejects', 'R scans leave the head at index 0', 'E (N) R runs faster in memory'], ans: 0, exp: 'On an R scan hitting #, the head is already at the trailing #. Running R_# first moves one cell past it and leaves old characters un-erased.' },
  { topic: 'tm', diff: 'medium', q: 'Why must a marker write like "X" be separated from a scanning self-loop "R"?', opts: ['Loops on a single "X R" node would overwrite every skipped cell with X', 'X is a reserved halt symbol', 'R cannot read X', 'Markers only work at index 0'], ans: 0, exp: 'Every entry into a node executes its entire label; looping back into an "X R" node overwrites symbols with X on every iteration.' },
  { topic: 'tm', diff: 'hard', q: 'For #x#y# (unary addition x + y), which single CS313 macro erases the separator # and merges both blocks?', opts: ['C (Copy)', 'S_L (Shift Left)', 'E (Erase)', 'L_# R'], ans: 1, exp: 'S_L shifts the right unary block left by one cell over the middle separator #, producing #I^(x+y)# at index 1.' },

  // Conv: Conversions & Closure (5 Qs)
  { topic: 'conv', diff: 'easy', q: 'CFLs are CLOSED under which operations?', opts: ['Union, Intersection, Complementation', 'Union, Concatenation, Kleene Star', 'Intersection, Concatenation, Kleene Star', 'Complementation, Union, Kleene Star'], ans: 1, exp: 'CFLs are closed under Union, Concatenation, and Kleene Star.' },
  { topic: 'conv', diff: 'easy', q: 'When converting a Regular Grammar rule A -> wB to an NFA transition, what do you add to Δ?', opts: ['(B, w, A)', '(A, w, B)', '(s, w, A)', '(A, e, B)'], ans: 1, exp: 'Each rule A -> wB maps directly to NFA transition (A, w, B); terminal rule A -> w maps to (A, w, f).' },
  { topic: 'conv', diff: 'medium', q: 'What is the intersection of a Context-Free Language and a Regular Language?', opts: ['Always Regular', 'Always Context-Free', 'Never Context-Free', 'Always Finite'], ans: 1, exp: 'The intersection of a CFL and a Regular Language is always Context-Free.' },
  { topic: 'conv', diff: 'medium', q: 'When converting CFG G = (V, Σ, R, S) into a PDA M = ({s, f}, Σ, V, Δ, s, {f}), what is the initial transition?', opts: ['((s, S, e), (f, e))', '((s, e, e), (f, S))', '((f, e, S), (f, e))', '((s, e, S), (f, e))'], ans: 1, exp: 'First push start variable S onto the empty stack without consuming input: ((s, e, e), (f, S)).' },
  { topic: 'conv', diff: 'hard', q: 'Which pair of CFLs proves CFLs are NOT closed under intersection?', opts: ['{a^n b^n} and {b^n c^n}', '{a^n b^n c^m} and {a^m b^n c^n}', '{a^n b^m} and {b^m c^n}', '{a^n} and {b^n c^n}'], ans: 1, exp: 'L1 = {a^n b^n c^m} and L2 = {a^m b^n c^n} are CFLs, but L1 ∩ L2 = {a^n b^n c^n} is NOT a CFL.' }
];
