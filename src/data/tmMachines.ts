import type { TMMachine, TMPreset } from '../types/turing';

function makeBitwiseGate(
  id: string,
  name: string,
  desc: string,
  presets: TMPreset[],
  table: Record<'00' | '01' | '10' | '11', 'X' | 'Y'>
): TMMachine {
  return {
    id,
    category: 'boolean',
    name,
    desc,
    strategy:
      'Right-to-left bitwise pass: erase rightmost bit of w2, scan left into w1 skipping X (=0) and Y (=1), write X or Y per truth table, return R_#^2. When w2 is empty, restore X→0, Y→1 and R_#.',
    presets,
    nodes: [
      { id: 's0', label: 'L', x: 75, y: 165, start: true },
      { id: 'g0', label: '# L_#', x: 205, y: 85, variant: 'marker' },
      { id: 'f0', label: 'L', x: 335, y: 85 },
      { id: 'g1', label: '# L_#', x: 205, y: 245, variant: 'marker' },
      { id: 'f1', label: 'L', x: 335, y: 245 },
      { id: 'wX', label: 'X R_#^2', x: 520, y: 85, variant: 'marker' },
      { id: 'wY', label: 'Y R_#^2', x: 520, y: 245, variant: 'marker' },
      { id: 'res', label: 'L', x: 165, y: 365 },
      { id: 'r0', label: '0', x: 330, y: 335, variant: 'marker' },
      { id: 'r1', label: '1', x: 330, y: 405, variant: 'marker' },
      { id: 'done', label: 'R_#', x: 520, y: 365, variant: 'accept' }
    ],
    edges: [
      { from: 's0', to: 'g0', on: ['0'], label: '0' },
      { from: 's0', to: 'g1', on: ['1'], label: '1' },
      { from: 's0', to: 'res', on: ['#'], label: '#', color: 'emerald' },
      { from: 'g0', to: 'f0', on: '', label: '' },
      { from: 'f0', to: 'f0', on: ['X', 'Y'], label: 'X, Y', route: 'self-top', color: 'amber' },
      { from: 'f0', to: table['00'] === 'Y' ? 'wY' : 'wX', on: ['0'], label: '0' },
      { from: 'f0', to: table['10'] === 'Y' ? 'wY' : 'wX', on: ['1'], label: '1' },
      { from: 'g1', to: 'f1', on: '', label: '' },
      { from: 'f1', to: 'f1', on: ['X', 'Y'], label: 'X, Y', route: 'self-bottom', color: 'amber' },
      { from: 'f1', to: table['01'] === 'Y' ? 'wY' : 'wX', on: ['0'], label: '0' },
      { from: 'f1', to: table['11'] === 'Y' ? 'wY' : 'wX', on: ['1'], label: '1' },
      { from: 'wX', to: 's0', on: '', label: '', route: 'top', channelY: 22, color: 'amber' },
      { from: 'wY', to: 's0', on: '', label: '', route: 'top', channelY: 4, color: 'amber' },
      { from: 'res', to: 'r0', on: ['X'], label: 'X' },
      { from: 'r0', to: 'res', on: '', label: '', route: 'curve-up', curve: 20, color: 'amber' },
      { from: 'res', to: 'r1', on: ['Y'], label: 'Y' },
      { from: 'r1', to: 'res', on: '', label: '', route: 'curve-down', curve: 20, color: 'amber' },
      { from: 'res', to: 'done', on: ['#'], label: '#', color: 'emerald' }
    ]
  };
}

function makeUnaryRelational(
  id: string,
  name: string,
  desc: string,
  presets: TMPreset[],
  outLt: 'Y' | 'N',
  outGt: 'Y' | 'N',
  outEq: 'Y' | 'N'
): TMMachine {
  return {
    id,
    category: 'relational',
    name,
    desc,
    strategy: `Unified Monus Relational Skeleton: cancel pairs of I's from y and x. Exit 1 (n < m): R_#^2 E L (${outLt}) R. Exit 2 (n > m): R_# E (${outGt}) R. Exit 3 (n == m): R (${outEq}) R.`,
    presets,
    nodes: [
      { id: 's0', label: 'L', x: 90, y: 120, start: true },
      { id: 'eY', label: '# L_# L', x: 265, y: 120, variant: 'marker' },
      { id: 'eX', label: '# R_#^2 S_L', x: 470, y: 120, variant: 'marker' },
      { id: 'chkX', label: 'L', x: 90, y: 265 },
      { id: 'lt', label: `R_#^2 E L (${outLt}) R`, x: 470, y: 265, variant: outLt === 'Y' ? 'accept' : 'reject' },
      { id: 'gt', label: `R_# E (${outGt}) R`, x: 265, y: 360, variant: outGt === 'Y' ? 'accept' : 'reject' },
      { id: 'eq', label: `R (${outEq}) R`, x: 90, y: 360, variant: outEq === 'Y' ? 'accept' : 'reject' }
    ],
    edges: [
      { from: 's0', to: 'eY', on: ['I'], label: 'I' },
      { from: 's0', to: 'chkX', on: ['#'], label: '#' },
      { from: 'eY', to: 'eX', on: ['I'], label: 'I' },
      { from: 'eY', to: 'lt', on: ['#'], label: '# (n < m)', color: outLt === 'Y' ? 'emerald' : 'rose' },
      { from: 'eX', to: 's0', on: '', label: '', route: 'top', channelY: 32, color: 'amber' },
      { from: 'chkX', to: 'gt', on: ['I'], label: 'I (n > m)', color: outGt === 'Y' ? 'emerald' : 'rose' },
      { from: 'chkX', to: 'eq', on: ['#'], label: '# (n == m)', color: outEq === 'Y' ? 'emerald' : 'rose' }
    ]
  };
}

export const TM_MACHINES: TMMachine[] = [
  // -------------------- REGULAR (8) --------------------
  {
    id: 'reg_1',
    category: 'regular',
    name: 'aaa(a+b)* — Starts with aaa',
    desc: 'Decides whether the input string begins with three consecutive a\'s.',
    strategy: 'Jump to the leftmost blank (L_#), then step right 3 times checking for a, a, a. On any mismatch, scan to rightmost # before erasing with E.',
    presets: [
      { label: 'aaabb (Y)', value: 'aaabb', expected: 'Y' },
      { label: 'aaa (Y)', value: 'aaa', expected: 'Y' },
      { label: 'aa (N)', value: 'aa', expected: 'N' },
      { label: 'baaa (N)', value: 'baaa', expected: 'N' },
      { label: 'ε (N)', value: '', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_# R', x: 100, y: 110, start: true },
      { id: 's1', label: 'R', x: 265, y: 110 },
      { id: 's2', label: 'R', x: 430, y: 110 },
      { id: 'acc', label: 'R_# E (Y) R', x: 625, y: 110, variant: 'accept' },
      { id: 'rejH', label: 'E (N) R', x: 195, y: 280, variant: 'reject' },
      { id: 'rejS', label: 'R_# E (N) R', x: 485, y: 280, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 's1', on: ['a'], label: 'a' },
      { from: 's1', to: 's2', on: ['a'], label: 'a' },
      { from: 's2', to: 'acc', on: ['a'], label: 'a', color: 'emerald' },
      { from: 's0', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 's1', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 's2', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 's0', to: 'rejS', on: ['b'], label: 'b', color: 'rose' },
      { from: 's1', to: 'rejS', on: ['b'], label: 'b', color: 'rose' },
      { from: 's2', to: 'rejS', on: ['b'], label: 'b', color: 'rose' }
    ]
  },
  {
    id: 'reg_2',
    category: 'regular',
    name: '(a+b)*aaa — Ends with aaa (Right-to-Left Trick)',
    desc: 'Decides whether the input string ends with three consecutive a\'s.',
    strategy: 'Since the TM head starts at the rightmost #, simply step Left (L) three times instead of simulating a full left-to-right DFA!',
    presets: [
      { label: 'babaaa (Y)', value: 'babaaa', expected: 'Y' },
      { label: 'aaa (Y)', value: 'aaa', expected: 'Y' },
      { label: 'aaab (N)', value: 'aaab', expected: 'N' },
      { label: 'aa (N)', value: 'aa', expected: 'N' },
      { label: 'ε (N)', value: '', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L', x: 110, y: 120, start: true },
      { id: 's1', label: 'L', x: 250, y: 120 },
      { id: 's2', label: 'L', x: 390, y: 120 },
      { id: 'acc', label: 'R_# E (Y) R', x: 575, y: 120, variant: 'accept' },
      { id: 'rej0', label: 'R (N) R', x: 110, y: 245, variant: 'reject' },
      { id: 'rejS', label: 'R_# E (N) R', x: 340, y: 245, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 's1', on: ['a'], label: 'a' },
      { from: 's1', to: 's2', on: ['a'], label: 'a' },
      { from: 's2', to: 'acc', on: ['a'], label: 'a', color: 'emerald' },
      { from: 's0', to: 'rej0', on: ['#'], label: '#', color: 'rose' },
      { from: 's0', to: 'rejS', on: ['b'], label: 'b', color: 'rose' },
      { from: 's1', to: 'rejS', on: ['b', '#'], label: 'b, #', color: 'rose' },
      { from: 's2', to: 'rejS', on: ['b', '#'], label: 'b, #', color: 'rose' }
    ]
  },
  {
    id: 'reg_3',
    category: 'regular',
    name: 'a*b* — All a\'s Before b\'s',
    desc: 'Accepts strings with zero or more a\'s followed by zero or more b\'s.',
    strategy: 'Scan left to #, then loop right on a\'s. On first b, transition to a b-only loop. Reject if an a appears after a b.',
    presets: [
      { label: 'aabbb (Y)', value: 'aabbb', expected: 'Y' },
      { label: 'aaa (Y)', value: 'aaa', expected: 'Y' },
      { label: 'bbb (Y)', value: 'bbb', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'aba (N)', value: 'aba', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_#', x: 95, y: 130, start: true },
      { id: 'rA', label: 'R', x: 240, y: 130 },
      { id: 'rB', label: 'R', x: 410, y: 130 },
      { id: 'acc', label: 'E (Y) R', x: 590, y: 130, variant: 'accept' },
      { id: 'rej', label: 'R_# E (N) R', x: 410, y: 250, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['a'], label: 'a', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'rB', on: ['b'], label: 'b' },
      { from: 'rA', to: 'acc', on: ['#'], label: '#', route: 'top', channelY: 42, color: 'emerald' },
      { from: 'rB', to: 'rB', on: ['b'], label: 'b', route: 'self-top', color: 'amber' },
      { from: 'rB', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rB', to: 'rej', on: ['a'], label: 'a', color: 'rose' }
    ]
  },
  {
    id: 'reg_u3',
    category: 'regular',
    name: 'Unary Divisible by 3 (n mod 3 == 0)',
    desc: 'Decides whether unary input #I^n# is divisible by 3 (accepts #Y# or rejects #N#).',
    strategy: 'General k-Ring Pattern: chain 3 L-nodes (r0 → r1 → r2 → r0). Step left from the trailing #. Only r0 accepts on # via R_# E (Y) R; r1 and r2 reject via R_# E (N) R.',
    presets: [
      { label: '0 mod 3 == 0 (Y)', value: '', expected: 'Y' },
      { label: '3 mod 3 == 0 (Y)', value: 'III', expected: 'Y' },
      { label: '6 mod 3 == 0 (Y)', value: 'IIIIII', expected: 'Y' },
      { label: '1 mod 3 == 0 (N)', value: 'I', expected: 'N' },
      { label: '2 mod 3 == 0 (N)', value: 'II', expected: 'N' },
      { label: '4 mod 3 == 0 (N)', value: 'IIII', expected: 'N' }
    ],
    nodes: [
      { id: 'r0', label: 'L', x: 110, y: 120, start: true },
      { id: 'r1', label: 'L', x: 270, y: 120 },
      { id: 'r2', label: 'L', x: 430, y: 120 },
      { id: 'acc', label: 'R_# E (Y) R', x: 110, y: 260, variant: 'accept' },
      { id: 'rej', label: 'R_# E (N) R', x: 350, y: 260, variant: 'reject' }
    ],
    edges: [
      { from: 'r0', to: 'r1', on: ['I'], label: 'I' },
      { from: 'r0', to: 'acc', on: ['#'], label: '# (rem 0)', color: 'emerald' },
      { from: 'r1', to: 'r2', on: ['I'], label: 'I' },
      { from: 'r1', to: 'rej', on: ['#'], label: '# (rem 1)', color: 'rose' },
      { from: 'r2', to: 'r0', on: ['I'], label: 'I', route: 'top', channelY: 36, color: 'amber' },
      { from: 'r2', to: 'rej', on: ['#'], label: '# (rem 2)', color: 'rose' }
    ]
  },
  {
    id: 'reg_u4',
    category: 'regular',
    name: 'Unary Divisible by 4 (n mod 4 == 0)',
    desc: 'Decides whether unary input #I^n# (e.g. #IIII#) is divisible by 4 (accepts #Y# or rejects #N#).',
    strategy: 'General k-Ring Pattern: chain 4 L-nodes (r0 → r1 → r2 → r3 → r0). Step left through I\'s; when # is reached, accept only from r0 using R_# E (Y) R (works for both ε and 4k I\'s).',
    presets: [
      { label: '4 mod 4 == 0 (Y)', value: 'IIII', expected: 'Y' },
      { label: '8 mod 4 == 0 (Y)', value: 'IIIIIIII', expected: 'Y' },
      { label: '0 mod 4 == 0 (Y)', value: '', expected: 'Y' },
      { label: '1 mod 4 == 0 (N)', value: 'I', expected: 'N' },
      { label: '2 mod 4 == 0 (N)', value: 'II', expected: 'N' },
      { label: '3 mod 4 == 0 (N)', value: 'III', expected: 'N' },
      { label: '5 mod 4 == 0 (N)', value: 'IIIII', expected: 'N' }
    ],
    nodes: [
      { id: 'r0', label: 'L', x: 100, y: 120, start: true },
      { id: 'r1', label: 'L', x: 255, y: 120 },
      { id: 'r2', label: 'L', x: 410, y: 120 },
      { id: 'r3', label: 'L', x: 565, y: 120 },
      { id: 'acc', label: 'R_# E (Y) R', x: 100, y: 270, variant: 'accept' },
      { id: 'rej', label: 'R_# E (N) R', x: 410, y: 270, variant: 'reject' }
    ],
    edges: [
      { from: 'r0', to: 'r1', on: ['I'], label: 'I' },
      { from: 'r0', to: 'acc', on: ['#'], label: '# (rem 0)', color: 'emerald' },
      { from: 'r1', to: 'r2', on: ['I'], label: 'I' },
      { from: 'r1', to: 'rej', on: ['#'], label: '# (rem 1)', color: 'rose' },
      { from: 'r2', to: 'r3', on: ['I'], label: 'I' },
      { from: 'r2', to: 'rej', on: ['#'], label: '# (rem 2)', color: 'rose' },
      { from: 'r3', to: 'r0', on: ['I'], label: 'I', route: 'top', channelY: 36, color: 'amber' },
      { from: 'r3', to: 'rej', on: ['#'], label: '# (rem 3)', color: 'rose' }
    ]
  },
  {
    id: 'reg_4',
    category: 'regular',
    name: 'Binary Divisible by 3 (n mod 3 == 0)',
    desc: 'Accepts non-empty binary strings whose base-2 value is a multiple of 3.',
    strategy: 'DFA-to-TM: track remainder mod 3 in states r0, r1, r2 using r\' = (2r + bit) mod 3. Accept when # is reached in r0.',
    presets: [
      { label: '0 (Y)', value: '0', expected: 'Y' },
      { label: '11 = 3 (Y)', value: '11', expected: 'Y' },
      { label: '110 = 6 (Y)', value: '110', expected: 'Y' },
      { label: '1001 = 9 (Y)', value: '1001', expected: 'Y' },
      { label: '101 = 5 (N)', value: '101', expected: 'N' },
      { label: 'ε (N)', value: '', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_# R', x: 95, y: 140, start: true },
      { id: 'r0', label: 'R', x: 250, y: 140 },
      { id: 'r1', label: 'R', x: 420, y: 140 },
      { id: 'r2', label: 'R', x: 590, y: 140 },
      { id: 'acc', label: 'E (Y) R', x: 250, y: 265, variant: 'accept' },
      { id: 'rej', label: 'E (N) R', x: 495, y: 265, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'r0', on: ['0'], label: '0' },
      { from: 's0', to: 'r1', on: ['1'], label: '1', route: 'top', channelY: 42 },
      { from: 's0', to: 'rej', on: ['#'], label: '#', route: 'bottom', channelY: 320, color: 'rose' },
      { from: 'r0', to: 'r0', on: ['0'], label: '0', route: 'self-top', color: 'amber' },
      { from: 'r0', to: 'r1', on: ['1'], label: '1', route: 'curve-up', curve: 26 },
      { from: 'r0', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'r1', to: 'r0', on: ['1'], label: '1', route: 'curve-down', curve: 26 },
      { from: 'r1', to: 'r2', on: ['0'], label: '0', route: 'curve-up', curve: 26 },
      { from: 'r1', to: 'rej', on: ['#'], label: '#', color: 'rose' },
      { from: 'r2', to: 'r1', on: ['0'], label: '0', route: 'curve-down', curve: 26 },
      { from: 'r2', to: 'r2', on: ['1'], label: '1', route: 'self-top', color: 'amber' },
      { from: 'r2', to: 'rej', on: ['#'], label: '#', color: 'rose' }
    ]
  },
  {
    id: 'reg_5',
    category: 'regular',
    name: 'Even Length over {a, b} (|w| mod 2 == 0)',
    desc: 'Accepts strings over {a, b} whose length is even (including ε).',
    strategy: '2-Ring Right-to-Left Trick: alternate between two L-nodes (r0 ↔ r1) on any a or b. Accept if # is reached from r0 (even), reject from r1 (odd).',
    presets: [
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'ab (Y)', value: 'ab', expected: 'Y' },
      { label: 'abba (Y)', value: 'abba', expected: 'Y' },
      { label: 'a (N)', value: 'a', expected: 'N' },
      { label: 'aab (N)', value: 'aab', expected: 'N' }
    ],
    nodes: [
      { id: 'r0', label: 'L', x: 130, y: 120, start: true },
      { id: 'r1', label: 'L', x: 330, y: 120 },
      { id: 'acc', label: 'R_# E (Y) R', x: 130, y: 260, variant: 'accept' },
      { id: 'rej', label: 'R_# E (N) R', x: 330, y: 260, variant: 'reject' }
    ],
    edges: [
      { from: 'r0', to: 'r1', on: ['a', 'b'], label: 'a, b', route: 'curve-up', curve: 28 },
      { from: 'r0', to: 'acc', on: ['#'], label: '# (even)', color: 'emerald' },
      { from: 'r1', to: 'r0', on: ['a', 'b'], label: 'a, b', route: 'curve-down', curve: 28, color: 'amber' },
      { from: 'r1', to: 'rej', on: ['#'], label: '# (odd)', color: 'rose' }
    ]
  },
  {
    id: 'reg_6',
    category: 'regular',
    name: '(a+b)*ab(a+b)* — Contains Substring "ab"',
    desc: 'Decides whether the input string contains "ab" anywhere.',
    strategy: 'DFA-to-TM: scan left to #, then track whether the previous symbol was a (gotA) or not (noA). On seeing b from gotA, accept immediately with R_# E (Y) R.',
    presets: [
      { label: 'ab (Y)', value: 'ab', expected: 'Y' },
      { label: 'baab (Y)', value: 'baab', expected: 'Y' },
      { label: 'bbaba (Y)', value: 'bbaba', expected: 'Y' },
      { label: 'bba (N)', value: 'bba', expected: 'N' },
      { label: 'bbb (N)', value: 'bbb', expected: 'N' },
      { label: 'ε (N)', value: '', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_#', x: 85, y: 130, start: true },
      { id: 'noA', label: 'R', x: 230, y: 130 },
      { id: 'gotA', label: 'R', x: 400, y: 130 },
      { id: 'acc', label: 'R_# E (Y) R', x: 595, y: 130, variant: 'accept' },
      { id: 'rejH', label: 'E (N) R', x: 315, y: 270, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'noA', on: '', label: '' },
      { from: 'noA', to: 'noA', on: ['b'], label: 'b', route: 'self-top', color: 'amber' },
      { from: 'noA', to: 'gotA', on: ['a'], label: 'a' },
      { from: 'noA', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'gotA', to: 'gotA', on: ['a'], label: 'a', route: 'self-top', color: 'amber' },
      { from: 'gotA', to: 'acc', on: ['b'], label: 'b', color: 'emerald' },
      { from: 'gotA', to: 'rejH', on: ['#'], label: '#', color: 'rose' }
    ]
  },

  // -------------------- CFG (6) --------------------
  {
    id: 'cfg_1',
    category: 'cfg',
    name: 'a^n b^n — Classic CFL Matcher',
    desc: 'Accepts strings with equal numbers of a\'s followed by b\'s.',
    strategy: 'Base 2-Block Template: scan from L_# to mark 1 a→X, then scan right skipping a and Y to mark 1 b→Y, and loop back. When no a\'s remain, verify Y* #.',
    presets: [
      { label: 'aabb (Y)', value: 'aabb', expected: 'Y' },
      { label: 'ab (Y)', value: 'ab', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'aab (N)', value: 'aab', expected: 'N' },
      { label: 'abb (N)', value: 'abb', expected: 'N' },
      { label: 'aba (N)', value: 'aba', expected: 'N' },
      { label: 'b (N)', value: 'b', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_#', x: 75, y: 120, start: true },
      { id: 'rA', label: 'R', x: 195, y: 120 },
      { id: 'wX', label: 'X', x: 325, y: 120, variant: 'marker' },
      { id: 'rB', label: 'R', x: 455, y: 120 },
      { id: 'wY', label: 'Y', x: 585, y: 120, variant: 'marker' },
      { id: 'vY', label: 'R', x: 195, y: 255 },
      { id: 'acc', label: 'E (Y) R', x: 385, y: 255, variant: 'accept' },
      { id: 'rejH', label: 'E (N) R', x: 585, y: 255, variant: 'reject' },
      { id: 'rejS', label: 'R_# E (N) R', x: 385, y: 360, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'wX', on: ['a'], label: 'a' },
      { from: 'rA', to: 'vY', on: ['Y'], label: 'Y' },
      { from: 'rA', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rA', to: 'rejS', on: 'OTHER', label: 'b', color: 'rose' },
      { from: 'wX', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['a', 'Y'], label: 'a, Y', route: 'self-top', color: 'amber' },
      { from: 'rB', to: 'wY', on: ['b'], label: 'b' },
      { from: 'rB', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'rB', to: 'rejS', on: 'OTHER', label: 'c', color: 'rose' },
      { from: 'wY', to: 's0', on: '', label: '', route: 'top', channelY: 36, color: 'amber' },
      { from: 'vY', to: 'vY', on: ['Y'], label: 'Y', route: 'self-bottom', color: 'amber' },
      { from: 'vY', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'vY', to: 'rejS', on: 'OTHER', label: 'a, b', color: 'rose' }
    ]
  },
  {
    id: 'cfg_4',
    category: 'cfg',
    name: 'a^n b^(2n) — Double-Tap b',
    desc: 'Accepts strings with n a\'s followed by exactly 2n b\'s.',
    strategy: 'Same skeleton as a^n b^n, just split [Y] into [Y R] --(b)--> [Y] to mark two b\'s for every a.',
    presets: [
      { label: 'abb (Y)', value: 'abb', expected: 'Y' },
      { label: 'aabbbb (Y)', value: 'aabbbb', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'ab (N)', value: 'ab', expected: 'N' },
      { label: 'abbb (N)', value: 'abbb', expected: 'N' },
      { label: 'abba (N)', value: 'abba', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_#', x: 70, y: 120, start: true },
      { id: 'rA', label: 'R', x: 185, y: 120 },
      { id: 'wX', label: 'X', x: 305, y: 120, variant: 'marker' },
      { id: 'rB', label: 'R', x: 425, y: 120 },
      { id: 'wY1', label: 'Y R', x: 555, y: 120, variant: 'marker' },
      { id: 'wY2', label: 'Y', x: 685, y: 120, variant: 'marker' },
      { id: 'vY', label: 'R', x: 185, y: 255 },
      { id: 'acc', label: 'E (Y) R', x: 425, y: 255, variant: 'accept' },
      { id: 'rejH', label: 'E (N) R', x: 585, y: 255, variant: 'reject' },
      { id: 'rejS', label: 'R_# E (N) R', x: 325, y: 365, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'wX', on: ['a'], label: 'a' },
      { from: 'rA', to: 'vY', on: ['Y'], label: 'Y' },
      { from: 'rA', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rA', to: 'rejS', on: 'OTHER', label: 'b', color: 'rose' },
      { from: 'wX', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['a', 'Y'], label: 'a, Y', route: 'self-top', color: 'amber' },
      { from: 'rB', to: 'wY1', on: ['b'], label: 'b' },
      { from: 'rB', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'rB', to: 'rejS', on: 'OTHER', label: 'c', color: 'rose' },
      { from: 'wY1', to: 'wY2', on: ['b'], label: 'b' },
      { from: 'wY1', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'wY1', to: 'rejS', on: 'OTHER', label: 'a', color: 'rose' },
      { from: 'wY2', to: 's0', on: '', label: '', route: 'top', channelY: 36, color: 'amber' },
      { from: 'vY', to: 'vY', on: ['Y'], label: 'Y', route: 'self-bottom', color: 'amber' },
      { from: 'vY', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'vY', to: 'rejS', on: 'OTHER', label: 'a, b', color: 'rose' }
    ]
  },
  {
    id: 'cfg_2',
    category: 'cfg',
    name: 'a^n c^m b^n — Compact Outside-In (Exam #4)',
    desc: 'Equal a\'s and b\'s separated by zero or more c\'s.',
    bugFix: 'Upgraded to the 5-node compact outside-in design: splits X L_# → R (no infinite L_# loop on n ≥ 2) and sends rightmost # directly to E (N) R (never R_# E).',
    strategy: 'Outside-In Template: from > L (loop X), mark rightmost b→X, jump L_#, then R (loop X) to mark leftmost a→X and return via R_#. When c is reached, scan left through c, X to leftmost # → R_# E (Y) R.',
    presets: [
      { label: 'aacbb (Y)', value: 'aacbb', expected: 'Y' },
      { label: 'accb (Y)', value: 'accb', expected: 'Y' },
      { label: 'aabb (Y)', value: 'aabb', expected: 'Y' },
      { label: 'ccc (Y)', value: 'ccc', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'aacbbcc (N)', value: 'aacbbcc', expected: 'N' },
      { label: 'abb (N)', value: 'abb', expected: 'N' },
      { label: 'a (N)', value: 'a', expected: 'N' },
      { label: 'b (N)', value: 'b', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L', x: 95, y: 120, start: true },
      { id: 'mB', label: 'X L_#', x: 265, y: 120, variant: 'marker' },
      { id: 'rA', label: 'R', x: 435, y: 120 },
      { id: 'mA', label: 'X R_#', x: 605, y: 120, variant: 'marker' },
      { id: 'vC', label: 'L', x: 95, y: 290 },
      { id: 'acc', label: 'R_# E (Y) R', x: 305, y: 290, variant: 'accept' },
      { id: 'rejS', label: 'R_# E (N) R', x: 535, y: 290, variant: 'reject' },
      { id: 'rejH', label: 'E (N) R', x: 745, y: 290, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 's0', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 's0', to: 'mB', on: ['b'], label: 'b' },
      { from: 's0', to: 'vC', on: ['c'], label: 'c' },
      { from: 's0', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 's0', to: 'rejS', on: ['a'], label: 'a', color: 'rose' },
      { from: 'mB', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'mA', on: ['a'], label: 'a' },
      { from: 'rA', to: 'rejS', on: ['b', 'c'], label: 'b, c', color: 'rose' },
      { from: 'rA', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mA', to: 's0', on: '', label: '', route: 'top', channelY: 34, color: 'amber' },
      { from: 'vC', to: 'vC', on: ['c', 'X'], label: 'c, X', route: 'self-bottom', color: 'amber' },
      { from: 'vC', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'vC', to: 'rejS', on: ['a', 'b'], label: 'a, b', color: 'rose' }
    ]
  },
  {
    id: 'cfg_3',
    category: 'cfg',
    name: 'Palindromes (Both Even & Odd: w = w^R)',
    desc: 'Accepts even and odd palindromes over {a, b} (including ε).',
    strategy: 'Outside-In Peel: > L skips X, marks rightmost a/b→X L_#, R skips X and verifies leftmost match (X R_#). Even-all-matched (s0 hits # → R_# E (Y) R) AND odd-center (rA/rB hits # → E (Y) R) both accept.',
    presets: [
      { label: 'abba (Y)', value: 'abba', expected: 'Y' },
      { label: 'aba (Y)', value: 'aba', expected: 'Y' },
      { label: 'a (Y)', value: 'a', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'ab (N)', value: 'ab', expected: 'N' },
      { label: 'abca (N)', value: 'abca', expected: 'N' },
      { label: 'aabb (N)', value: 'aabb', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L', x: 85, y: 180, start: true },
      { id: 'mA', label: 'X L_#', x: 245, y: 75, variant: 'marker' },
      { id: 'rA', label: 'R', x: 420, y: 75 },
      { id: 'mB', label: 'X L_#', x: 245, y: 285, variant: 'marker' },
      { id: 'rB', label: 'R', x: 420, y: 285 },
      { id: 'clr', label: 'X R_#', x: 610, y: 180, variant: 'marker' },
      { id: 'acc', label: 'R_# E (Y) R', x: 245, y: 395, variant: 'accept' },
      { id: 'accR', label: 'E (Y) R', x: 420, y: 180, variant: 'accept' },
      { id: 'rej', label: 'R_# E (N) R', x: 610, y: 395, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 's0', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 's0', to: 'mA', on: ['a'], label: 'a' },
      { from: 's0', to: 'mB', on: ['b'], label: 'b' },
      { from: 's0', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 's0', to: 'rej', on: 'OTHER', label: 'c', route: 'bottom', channelY: 445, color: 'rose' },
      { from: 'mA', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'clr', on: ['a'], label: 'a' },
      { from: 'rA', to: 'accR', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rA', to: 'rej', on: 'OTHER', label: 'b, c', color: 'rose' },
      { from: 'mB', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['X'], label: 'X', route: 'self-bottom', color: 'amber' },
      { from: 'rB', to: 'clr', on: ['b'], label: 'b' },
      { from: 'rB', to: 'accR', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rB', to: 'rej', on: 'OTHER', label: 'a, c', color: 'rose' },
      { from: 'clr', to: 's0', on: '', label: '', route: 'top', channelY: 18, color: 'amber' }
    ]
  },
  {
    id: 'cfg_pal_even',
    category: 'cfg',
    name: 'Even-Length Palindromes (w = w^R, |w| even)',
    desc: 'Accepts only even-length palindromes over {a, b} (ε, aa, abba); rejects odd length (a, aba).',
    strategy: 'Same Outside-In Peel as Both-Palindromes: s0 hitting # means all chars paired evenly → Accept (R_# E (Y) R). If rA/rB hits # while seeking a partner, 1 odd middle char remains → Reject directly with E (N) R.',
    presets: [
      { label: 'abba (Y)', value: 'abba', expected: 'Y' },
      { label: 'baab (Y)', value: 'baab', expected: 'Y' },
      { label: 'aa (Y)', value: 'aa', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'aba (N)', value: 'aba', expected: 'N' },
      { label: 'a (N)', value: 'a', expected: 'N' },
      { label: 'aabb (N)', value: 'aabb', expected: 'N' },
      { label: 'ab (N)', value: 'ab', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L', x: 85, y: 180, start: true },
      { id: 'mA', label: 'X L_#', x: 245, y: 75, variant: 'marker' },
      { id: 'rA', label: 'R', x: 420, y: 75 },
      { id: 'mB', label: 'X L_#', x: 245, y: 285, variant: 'marker' },
      { id: 'rB', label: 'R', x: 420, y: 285 },
      { id: 'clr', label: 'X R_#', x: 610, y: 180, variant: 'marker' },
      { id: 'acc', label: 'R_# E (Y) R', x: 245, y: 395, variant: 'accept' },
      { id: 'rejH', label: 'E (N) R', x: 420, y: 180, variant: 'reject' },
      { id: 'rej', label: 'R_# E (N) R', x: 610, y: 395, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 's0', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 's0', to: 'mA', on: ['a'], label: 'a' },
      { from: 's0', to: 'mB', on: ['b'], label: 'b' },
      { from: 's0', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 's0', to: 'rej', on: 'OTHER', label: 'c', route: 'bottom', channelY: 445, color: 'rose' },
      { from: 'mA', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'clr', on: ['a'], label: 'a' },
      { from: 'rA', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'rA', to: 'rej', on: 'OTHER', label: 'b, c', color: 'rose' },
      { from: 'mB', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['X'], label: 'X', route: 'self-bottom', color: 'amber' },
      { from: 'rB', to: 'clr', on: ['b'], label: 'b' },
      { from: 'rB', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'rB', to: 'rej', on: 'OTHER', label: 'a, c', color: 'rose' },
      { from: 'clr', to: 's0', on: '', label: '', route: 'top', channelY: 18, color: 'amber' }
    ]
  },
  {
    id: 'cfg_pal_odd',
    category: 'cfg',
    name: 'Odd-Length Palindromes (w = w^R, |w| odd)',
    desc: 'Accepts only odd-length palindromes over {a, b} (a, aba, aabaa); rejects ε, aa, abba.',
    strategy: 'Outside-In Peel: if rA/rB hits # seeking a partner, an unpaired center symbol remains and all outer pairs matched → Accept directly (E (Y) R). If s0 hits #, length is even (or ε) → Reject (R_# E (N) R).',
    presets: [
      { label: 'aba (Y)', value: 'aba', expected: 'Y' },
      { label: 'aabaa (Y)', value: 'aabaa', expected: 'Y' },
      { label: 'a (Y)', value: 'a', expected: 'Y' },
      { label: 'b (Y)', value: 'b', expected: 'Y' },
      { label: 'abba (N)', value: 'abba', expected: 'N' },
      { label: 'aa (N)', value: 'aa', expected: 'N' },
      { label: 'ε (N)', value: '', expected: 'N' },
      { label: 'abca (N)', value: 'abca', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L', x: 85, y: 180, start: true },
      { id: 'mA', label: 'X L_#', x: 245, y: 75, variant: 'marker' },
      { id: 'rA', label: 'R', x: 420, y: 75 },
      { id: 'mB', label: 'X L_#', x: 245, y: 285, variant: 'marker' },
      { id: 'rB', label: 'R', x: 420, y: 285 },
      { id: 'clr', label: 'X R_#', x: 610, y: 180, variant: 'marker' },
      { id: 'accR', label: 'E (Y) R', x: 420, y: 180, variant: 'accept' },
      { id: 'rej', label: 'R_# E (N) R', x: 245, y: 395, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 's0', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 's0', to: 'mA', on: ['a'], label: 'a' },
      { from: 's0', to: 'mB', on: ['b'], label: 'b' },
      { from: 's0', to: 'rej', on: ['#'], label: '#', color: 'rose' },
      { from: 's0', to: 'rej', on: 'OTHER', label: 'c', route: 'bottom', channelY: 445, color: 'rose' },
      { from: 'mA', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'clr', on: ['a'], label: 'a' },
      { from: 'rA', to: 'accR', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rA', to: 'rej', on: 'OTHER', label: 'b, c', color: 'rose' },
      { from: 'mB', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['X'], label: 'X', route: 'self-bottom', color: 'amber' },
      { from: 'rB', to: 'clr', on: ['b'], label: 'b' },
      { from: 'rB', to: 'accR', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rB', to: 'rej', on: 'OTHER', label: 'a, c', color: 'rose' },
      { from: 'clr', to: 's0', on: '', label: '', route: 'top', channelY: 18, color: 'amber' }
    ]
  },
  {
    id: 'cfg_reverse',
    category: 'cfg',
    name: 'Reverse String (w → w^R over {a, b, c})',
    desc: 'Reverses #w# into #w^R# starting at Index 1 (CS313 Leftmost Output Rule).',
    strategy: 'Phase 1 (Right-to-Left Copy): mark rightmost symbol→X, jump R_#^2 across the separator # to append it to the reversed tail, return L_# to the separator #. Phase 2 (Left Shift): peel X\'s right-to-left with # R_#^2 S_L L_#, sliding #w^R# onto Index 1.',
    presets: [
      { label: 'abc → cba', value: 'abc', expected: 'cba' },
      { label: 'aab → baa', value: 'aab', expected: 'baa' },
      { label: 'abb → bba', value: 'abb', expected: 'bba' },
      { label: 'abba → abba', value: 'abba', expected: 'abba' },
      { label: 'a → a', value: 'a', expected: 'a' },
      { label: 'ε → ε', value: '', expected: '' }
    ],
    nodes: [
      { id: 's0', label: 'L', x: 75, y: 175, start: true },
      { id: 'accE', label: 'R', x: 75, y: 335, variant: 'accept' },
      { id: 'wA', label: 'X R_#^2 a L_#', x: 265, y: 85, variant: 'marker' },
      { id: 'wB', label: 'X R_#^2 b L_#', x: 265, y: 175, variant: 'marker' },
      { id: 'wC', label: 'X R_#^2 c L_#', x: 265, y: 265, variant: 'marker' },
      { id: 'loop', label: 'L', x: 485, y: 175 },
      { id: 'prep', label: 'R_#', x: 485, y: 335 },
      { id: 'chk', label: 'L', x: 645, y: 335 },
      { id: 'slide', label: '# R_#^2 S_L L_#', x: 835, y: 215, variant: 'marker' },
      { id: 'done', label: 'R_#^2 S_L', x: 835, y: 385, variant: 'accept' }
    ],
    edges: [
      { from: 's0', to: 'wA', on: ['a'], label: 'a' },
      { from: 's0', to: 'wB', on: ['b'], label: 'b' },
      { from: 's0', to: 'wC', on: ['c'], label: 'c' },
      { from: 's0', to: 'accE', on: ['#'], label: '#', color: 'emerald' },
      { from: 'wA', to: 'loop', on: '', label: '' },
      { from: 'wB', to: 'loop', on: '', label: '' },
      { from: 'wC', to: 'loop', on: '', label: '' },
      { from: 'loop', to: 'loop', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'loop', to: 'wA', on: ['a'], label: 'a', route: 'top', channelY: 22 },
      { from: 'loop', to: 'wB', on: ['b'], label: 'b', route: 'curve-up', curve: 28 },
      { from: 'loop', to: 'wC', on: ['c'], label: 'c', route: 'curve-down', curve: 28 },
      { from: 'loop', to: 'prep', on: ['#'], label: '#', color: 'emerald' },
      { from: 'prep', to: 'chk', on: '', label: '' },
      { from: 'chk', to: 'slide', on: ['X'], label: 'X', color: 'amber' },
      { from: 'slide', to: 'chk', on: '', label: '', route: 'curve-up', curve: 28, color: 'amber' },
      { from: 'chk', to: 'done', on: ['#'], label: '#', color: 'emerald' }
    ]
  },
  {
    id: 'cfg_anbm_gt',
    category: 'cfg',
    name: 'a^n b^m (n > m ≥ 0) — Strictly More a\'s',
    desc: 'Accepts strings of a\'s followed by strictly fewer b\'s (aa, aab, aaab).',
    strategy: 'Base 2-Block Matcher: mark a→X, scan R through remaining a\'s then Y\'s to mark b→Y. Separating rB (loops a) from rY (loops Y) prevents skipping a\'s after b\'s. Reaching # inside rB or rY proves an unmatched a remains (n > m) → E (Y) R!',
    presets: [
      { label: 'aa (Y)', value: 'aa', expected: 'Y' },
      { label: 'aab (Y)', value: 'aab', expected: 'Y' },
      { label: 'aaabb (Y)', value: 'aaabb', expected: 'Y' },
      { label: 'ab (N)', value: 'ab', expected: 'N' },
      { label: 'abb (N)', value: 'abb', expected: 'N' },
      { label: 'aaba (N)', value: 'aaba', expected: 'N' },
      { label: 'ε (N)', value: '', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_#', x: 70, y: 125, start: true },
      { id: 'rA', label: 'R', x: 185, y: 125 },
      { id: 'wX', label: 'X', x: 310, y: 125, variant: 'marker' },
      { id: 'rB', label: 'R', x: 440, y: 125 },
      { id: 'wY', label: 'Y', x: 715, y: 125, variant: 'marker' },
      { id: 'rY', label: 'R', x: 580, y: 215 },
      { id: 'rejH', label: 'E (N) R', x: 185, y: 270, variant: 'reject' },
      { id: 'rejS', label: 'R_# E (N) R', x: 300, y: 270, variant: 'reject' },
      { id: 'accH', label: 'E (Y) R', x: 440, y: 335, variant: 'accept' }
    ],
    edges: [
      { from: 's0', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'wX', on: ['a'], label: 'a' },
      { from: 'rA', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'rA', to: 'rejS', on: ['b', 'Y'], label: 'b, Y', color: 'rose' },
      { from: 'wX', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['a'], label: 'a', route: 'self-top', color: 'amber' },
      { from: 'rB', to: 'rY', on: ['Y'], label: 'Y' },
      { from: 'rB', to: 'wY', on: ['b'], label: 'b' },
      { from: 'rB', to: 'accH', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rY', to: 'rY', on: ['Y'], label: 'Y', route: 'self-top', color: 'amber' },
      { from: 'rY', to: 'wY', on: ['b'], label: 'b' },
      { from: 'rY', to: 'accH', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rY', to: 'rejS', on: ['a'], label: 'a', color: 'rose' },
      { from: 'wY', to: 's0', on: '', label: '', route: 'top', channelY: 32, color: 'amber' }
    ]
  },
  {
    id: 'cfg_5',
    category: 'cfg',
    name: 'w c w^R — Center-Marked Palindrome',
    desc: 'Accepts strings of the form w c w^R where w ∈ {a, b}*.',
    strategy: 'Outside-In Peel with X markers: match rightmost a/b against leftmost a/b (marking X) until center marker c is reached from s0, then verify all remaining symbols left of c are X.',
    presets: [
      { label: 'abcba (Y)', value: 'abcba', expected: 'Y' },
      { label: 'c (Y)', value: 'c', expected: 'Y' },
      { label: 'aacaa (Y)', value: 'aacaa', expected: 'Y' },
      { label: 'abcab (N)', value: 'abcab', expected: 'N' },
      { label: 'ac (N)', value: 'ac', expected: 'N' },
      { label: 'cc (N)', value: 'cc', expected: 'N' },
      { label: 'ε (N)', value: '', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L', x: 85, y: 155, start: true },
      { id: 'mA', label: 'X L_#', x: 245, y: 80, variant: 'marker' },
      { id: 'rA', label: 'R', x: 410, y: 80 },
      { id: 'mB', label: 'X L_#', x: 245, y: 230, variant: 'marker' },
      { id: 'rB', label: 'R', x: 410, y: 230 },
      { id: 'chkC', label: 'L', x: 245, y: 370 },
      { id: 'clr', label: 'X R_#', x: 585, y: 155, variant: 'marker' },
      { id: 'acc', label: 'R_# E (Y) R', x: 410, y: 370, variant: 'accept' },
      { id: 'rej', label: 'R_# E (N) R', x: 585, y: 370, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 's0', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 's0', to: 'mA', on: ['a'], label: 'a' },
      { from: 's0', to: 'mB', on: ['b'], label: 'b' },
      { from: 's0', to: 'chkC', on: ['c'], label: 'c' },
      { from: 's0', to: 'rej', on: ['#'], label: '#', color: 'rose' },
      { from: 'mA', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'clr', on: ['a'], label: 'a' },
      { from: 'rA', to: 'rej', on: ['b', 'c', '#'], label: 'b, c, #', color: 'rose' },
      { from: 'mB', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['X'], label: 'X', route: 'self-bottom', color: 'amber' },
      { from: 'rB', to: 'clr', on: ['b'], label: 'b' },
      { from: 'rB', to: 'rej', on: ['a', 'c', '#'], label: 'a, c, #', color: 'rose' },
      { from: 'clr', to: 's0', on: '', label: '', route: 'top', channelY: 20, color: 'amber' },
      { from: 'chkC', to: 'chkC', on: ['X'], label: 'X', route: 'self-bottom', color: 'amber' },
      { from: 'chkC', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'chkC', to: 'rej', on: ['a', 'b', 'c'], label: 'a, b, c', color: 'rose' }
    ]
  },
  {
    id: 'cfg_6',
    category: 'cfg',
    name: '|w|_a = |w|_b — Equal a\'s & b\'s (Any Order)',
    desc: 'Accepts strings over {a, b} with equal numbers of a\'s and b\'s in any order.',
    strategy: 'From L_#, scan R (skip X). If you see a, mark X and hunt right for b→X; if you see b, mark X and hunt right for a→X; loop back to L_#. Accept when R reaches #.',
    presets: [
      { label: 'abba (Y)', value: 'abba', expected: 'Y' },
      { label: 'baba (Y)', value: 'baba', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'aab (N)', value: 'aab', expected: 'N' },
      { label: 'b (N)', value: 'b', expected: 'N' },
      { label: 'abb (N)', value: 'abb', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_#', x: 75, y: 165, start: true },
      { id: 'r1', label: 'R', x: 195, y: 165 },
      { id: 'mA', label: 'X', x: 325, y: 85, variant: 'marker' },
      { id: 'fB', label: 'R', x: 455, y: 85 },
      { id: 'mB', label: 'X', x: 325, y: 245, variant: 'marker' },
      { id: 'fA', label: 'R', x: 455, y: 245 },
      { id: 'done', label: 'X', x: 595, y: 165, variant: 'marker' },
      { id: 'acc', label: 'E (Y) R', x: 195, y: 335, variant: 'accept' },
      { id: 'rej', label: 'E (N) R', x: 595, y: 335, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'r1', on: '', label: '' },
      { from: 'r1', to: 'r1', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'r1', to: 'mA', on: ['a'], label: 'a' },
      { from: 'r1', to: 'mB', on: ['b'], label: 'b' },
      { from: 'r1', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'mA', to: 'fB', on: '', label: '' },
      { from: 'fB', to: 'fB', on: ['a', 'X'], label: 'a, X', route: 'self-top', color: 'amber' },
      { from: 'fB', to: 'done', on: ['b'], label: 'b' },
      { from: 'fB', to: 'rej', on: ['#'], label: '#', color: 'rose' },
      { from: 'mB', to: 'fA', on: '', label: '' },
      { from: 'fA', to: 'fA', on: ['b', 'X'], label: 'b, X', route: 'self-bottom', color: 'amber' },
      { from: 'fA', to: 'done', on: ['a'], label: 'a' },
      { from: 'fA', to: 'rej', on: ['#'], label: '#', color: 'rose' },
      { from: 'done', to: 's0', on: '', label: '', route: 'top', channelY: 22, color: 'amber' }
    ]
  },

  // -------------------- NON-REGULAR & 3-BLOCK (12) --------------------
  {
    id: 'nr_1',
    category: 'nonregular',
    name: 'a^n b^n c^n — Unified Template',
    desc: 'Classic non-context-free language: equal counts of a, b, and c in order.',
    strategy: 'Unified Template: from > L_# -> R (loop X), mark a→X, scan R (loop a, Y) to mark b→Y, scan R (loop b, Z) to mark c→Z and loop back. Verify Y* Z* #.',
    presets: [
      { label: 'abc (Y)', value: 'abc', expected: 'Y' },
      { label: 'aabbcc (Y)', value: 'aabbcc', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'aabbc (N)', value: 'aabbc', expected: 'N' },
      { label: 'abcc (N)', value: 'abcc', expected: 'N' },
      { label: 'acb (N)', value: 'acb', expected: 'N' },
      { label: 'acbc (N)', value: 'acbc', expected: 'N' },
      { label: 'c (N)', value: 'c', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_#', x: 60, y: 120, start: true },
      { id: 'rA', label: 'R', x: 155, y: 120 },
      { id: 'mA', label: 'X', x: 255, y: 120, variant: 'marker' },
      { id: 'rB', label: 'R', x: 355, y: 120 },
      { id: 'mB', label: 'Y', x: 455, y: 120, variant: 'marker' },
      { id: 'rC', label: 'R', x: 555, y: 120 },
      { id: 'mC', label: 'Z', x: 655, y: 120, variant: 'marker' },
      { id: 'vYZ', label: 'R', x: 155, y: 285 },
      { id: 'acc', label: 'E (Y) R', x: 350, y: 285, variant: 'accept' },
      { id: 'rejS', label: 'R_# E (N) R', x: 525, y: 285, variant: 'reject' },
      { id: 'rejH', label: 'E (N) R', x: 695, y: 285, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'mA', on: ['a'], label: 'a' },
      { from: 'rA', to: 'vYZ', on: ['Y'], label: 'Y' },
      { from: 'rA', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rA', to: 'rejS', on: ['b', 'c', 'Z'], label: 'b, c, Z', color: 'rose' },
      { from: 'mA', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['a', 'Y'], label: 'a, Y', route: 'self-top', color: 'amber' },
      { from: 'rB', to: 'mB', on: ['b'], label: 'b' },
      { from: 'rB', to: 'rejS', on: ['c', 'X', 'Z'], label: 'c, X, Z', color: 'rose' },
      { from: 'rB', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mB', to: 'rC', on: '', label: '' },
      { from: 'rC', to: 'rC', on: ['b', 'Z'], label: 'b, Z', route: 'self-top', color: 'amber' },
      { from: 'rC', to: 'mC', on: ['c'], label: 'c' },
      { from: 'rC', to: 'rejS', on: ['a', 'X', 'Y'], label: 'a, X, Y', color: 'rose' },
      { from: 'rC', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mC', to: 's0', on: '', label: '', route: 'top', channelY: 34, color: 'amber' },
      { from: 'vYZ', to: 'vYZ', on: ['Y', 'Z'], label: 'Y, Z', route: 'self-bottom', color: 'amber' },
      { from: 'vYZ', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'vYZ', to: 'rejS', on: ['a', 'b', 'c', 'X'], label: 'a, b, c, X', color: 'rose' }
    ]
  },
  {
    id: 'nr_6',
    category: 'nonregular',
    name: 'a^(2n) b^n c^n — Unified Template + Double-Tap a',
    desc: '2n a\'s, n b\'s, and n c\'s.',
    strategy: 'Same unified template as a^n b^n c^n: mark two a\'s via [X R] --(a)--> [X] before scanning R for b.',
    presets: [
      { label: 'aabc (Y)', value: 'aabc', expected: 'Y' },
      { label: 'aaaabbcc (Y)', value: 'aaaabbcc', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'abc (N)', value: 'abc', expected: 'N' },
      { label: 'aaabc (N)', value: 'aaabc', expected: 'N' },
      { label: 'aacb (N)', value: 'aacb', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_#', x: 55, y: 120, start: true },
      { id: 'rA', label: 'R', x: 145, y: 120 },
      { id: 'mA1', label: 'X R', x: 245, y: 120, variant: 'marker' },
      { id: 'mA2', label: 'X', x: 345, y: 120, variant: 'marker' },
      { id: 'rB', label: 'R', x: 435, y: 120 },
      { id: 'mB', label: 'Y', x: 525, y: 120, variant: 'marker' },
      { id: 'rC', label: 'R', x: 615, y: 120 },
      { id: 'mC', label: 'Z', x: 705, y: 120, variant: 'marker' },
      { id: 'vYZ', label: 'R', x: 145, y: 285 },
      { id: 'acc', label: 'E (Y) R', x: 345, y: 285, variant: 'accept' },
      { id: 'rejS', label: 'R_# E (N) R', x: 525, y: 285, variant: 'reject' },
      { id: 'rejH', label: 'E (N) R', x: 705, y: 285, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'mA1', on: ['a'], label: 'a' },
      { from: 'rA', to: 'vYZ', on: ['Y'], label: 'Y' },
      { from: 'rA', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rA', to: 'rejS', on: ['b', 'c', 'Z'], label: 'b, c, Z', color: 'rose' },
      { from: 'mA1', to: 'mA2', on: ['a'], label: 'a' },
      { from: 'mA1', to: 'rejS', on: ['b', 'c', 'X', 'Y', 'Z'], label: 'other', color: 'rose' },
      { from: 'mA1', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mA2', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['a', 'Y'], label: 'a, Y', route: 'self-top', color: 'amber' },
      { from: 'rB', to: 'mB', on: ['b'], label: 'b' },
      { from: 'rB', to: 'rejS', on: ['c', 'X', 'Z'], label: 'c, X, Z', color: 'rose' },
      { from: 'rB', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mB', to: 'rC', on: '', label: '' },
      { from: 'rC', to: 'rC', on: ['b', 'Z'], label: 'b, Z', route: 'self-top', color: 'amber' },
      { from: 'rC', to: 'mC', on: ['c'], label: 'c' },
      { from: 'rC', to: 'rejS', on: ['a', 'X', 'Y'], label: 'a, X, Y', color: 'rose' },
      { from: 'rC', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mC', to: 's0', on: '', label: '', route: 'top', channelY: 34, color: 'amber' },
      { from: 'vYZ', to: 'vYZ', on: ['Y', 'Z'], label: 'Y, Z', route: 'self-bottom', color: 'amber' },
      { from: 'vYZ', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'vYZ', to: 'rejS', on: ['a', 'b', 'c', 'X'], label: 'a, b, c, X', color: 'rose' }
    ]
  },
  {
    id: 'nr_5',
    category: 'nonregular',
    name: 'a^n b^n c^(2n) — Unified Template + Double-Tap c',
    desc: 'n a\'s, n b\'s, and exactly 2n c\'s.',
    strategy: 'Same unified template as a^n b^n c^n: mark two c\'s via [Z R] --(c)--> [Z] at the end of each pass.',
    presets: [
      { label: 'abcc (Y)', value: 'abcc', expected: 'Y' },
      { label: 'aabbcccc (Y)', value: 'aabbcccc', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'abc (N)', value: 'abc', expected: 'N' },
      { label: 'abccc (N)', value: 'abccc', expected: 'N' },
      { label: 'acbc (N)', value: 'acbc', expected: 'N' },
      { label: 'c (N)', value: 'c', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_#', x: 55, y: 120, start: true },
      { id: 'rA', label: 'R', x: 145, y: 120 },
      { id: 'mA', label: 'X', x: 240, y: 120, variant: 'marker' },
      { id: 'rB', label: 'R', x: 335, y: 120 },
      { id: 'mB', label: 'Y', x: 430, y: 120, variant: 'marker' },
      { id: 'rC', label: 'R', x: 525, y: 120 },
      { id: 'mC1', label: 'Z R', x: 625, y: 120, variant: 'marker' },
      { id: 'mC2', label: 'Z', x: 725, y: 120, variant: 'marker' },
      { id: 'vYZ', label: 'R', x: 145, y: 285 },
      { id: 'acc', label: 'E (Y) R', x: 335, y: 285, variant: 'accept' },
      { id: 'rejS', label: 'R_# E (N) R', x: 525, y: 285, variant: 'reject' },
      { id: 'rejH', label: 'E (N) R', x: 710, y: 285, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'mA', on: ['a'], label: 'a' },
      { from: 'rA', to: 'vYZ', on: ['Y'], label: 'Y' },
      { from: 'rA', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rA', to: 'rejS', on: ['b', 'c', 'Z'], label: 'b, c, Z', color: 'rose' },
      { from: 'mA', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['a', 'Y'], label: 'a, Y', route: 'self-top', color: 'amber' },
      { from: 'rB', to: 'mB', on: ['b'], label: 'b' },
      { from: 'rB', to: 'rejS', on: ['c', 'X', 'Z'], label: 'c, X, Z', color: 'rose' },
      { from: 'rB', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mB', to: 'rC', on: '', label: '' },
      { from: 'rC', to: 'rC', on: ['b', 'Z'], label: 'b, Z', route: 'self-top', color: 'amber' },
      { from: 'rC', to: 'mC1', on: ['c'], label: 'c' },
      { from: 'rC', to: 'rejS', on: ['a', 'X', 'Y'], label: 'a, X, Y', color: 'rose' },
      { from: 'rC', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mC1', to: 'mC2', on: ['c'], label: 'c' },
      { from: 'mC1', to: 'rejS', on: ['a', 'b', 'X', 'Y', 'Z'], label: 'other', color: 'rose' },
      { from: 'mC1', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mC2', to: 's0', on: '', label: '', route: 'top', channelY: 34, color: 'amber' },
      { from: 'vYZ', to: 'vYZ', on: ['Y', 'Z'], label: 'Y, Z', route: 'self-bottom', color: 'amber' },
      { from: 'vYZ', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'vYZ', to: 'rejS', on: ['a', 'b', 'c', 'X'], label: 'a, b, c, X', color: 'rose' }
    ]
  },
  {
    id: 'nr_2',
    category: 'nonregular',
    name: 'a^n b^n c^m (≡ a^m b^m c^n) — Unified Template',
    desc: 'Equal a\'s and b\'s followed by any number (m ≥ 0) of c\'s.',
    strategy: 'Unified Template: L_# -> R (loop X) -> X -> R (loop a, Y) -> Y (loop back). On Y or c, verify (Y, c)* # -> E (Y) R.',
    presets: [
      { label: 'aabbc (Y)', value: 'aabbc', expected: 'Y' },
      { label: 'aabb (Y)', value: 'aabb', expected: 'Y' },
      { label: 'ccc (Y)', value: 'ccc', expected: 'Y' },
      { label: 'abcc (Y)', value: 'abcc', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'aab (N)', value: 'aab', expected: 'N' },
      { label: 'abb (N)', value: 'abb', expected: 'N' },
      { label: 'abcb (N)', value: 'abcb', expected: 'N' },
      { label: 'acb (N)', value: 'acb', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_#', x: 75, y: 120, start: true },
      { id: 'rA', label: 'R', x: 195, y: 120 },
      { id: 'mA', label: 'X', x: 325, y: 120, variant: 'marker' },
      { id: 'rB', label: 'R', x: 455, y: 120 },
      { id: 'mB', label: 'Y', x: 585, y: 120, variant: 'marker' },
      { id: 'vYC', label: 'R', x: 195, y: 285 },
      { id: 'acc', label: 'E (Y) R', x: 385, y: 285, variant: 'accept' },
      { id: 'rejS', label: 'R_# E (N) R', x: 565, y: 285, variant: 'reject' },
      { id: 'rejH', label: 'E (N) R', x: 735, y: 285, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'mA', on: ['a'], label: 'a' },
      { from: 'rA', to: 'vYC', on: ['Y', 'c'], label: 'Y, c' },
      { from: 'rA', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rA', to: 'rejS', on: ['b'], label: 'b', color: 'rose' },
      { from: 'mA', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['a', 'Y'], label: 'a, Y', route: 'self-top', color: 'amber' },
      { from: 'rB', to: 'mB', on: ['b'], label: 'b' },
      { from: 'rB', to: 'rejS', on: ['c', 'X'], label: 'c, X', color: 'rose' },
      { from: 'rB', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mB', to: 's0', on: '', label: '', route: 'top', channelY: 34, color: 'amber' },
      { from: 'vYC', to: 'vYC', on: ['Y', 'c'], label: 'Y, c', route: 'self-bottom', color: 'amber' },
      { from: 'vYC', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'vYC', to: 'rejS', on: ['a', 'b', 'X'], label: 'a, b, X', color: 'rose' }
    ]
  },
  {
    id: 'nr_8',
    category: 'nonregular',
    name: 'a^(2n) b^n c^m — Unified Template + Double-Tap a',
    desc: '2n a\'s, n b\'s, followed by any number (m ≥ 0) of c\'s.',
    strategy: 'Same template as a^n b^n c^m: mark two a\'s via [X R] --(a)--> [X] before scanning R for b.',
    presets: [
      { label: 'aabc (Y)', value: 'aabc', expected: 'Y' },
      { label: 'aaaabbcc (Y)', value: 'aaaabbcc', expected: 'Y' },
      { label: 'ccc (Y)', value: 'ccc', expected: 'Y' },
      { label: 'aab (Y)', value: 'aab', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'abc (N)', value: 'abc', expected: 'N' },
      { label: 'a (N)', value: 'a', expected: 'N' },
      { label: 'aaabc (N)', value: 'aaabc', expected: 'N' },
      { label: 'aabcb (N)', value: 'aabcb', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_#', x: 65, y: 120, start: true },
      { id: 'rA', label: 'R', x: 170, y: 120 },
      { id: 'mA1', label: 'X R', x: 290, y: 120, variant: 'marker' },
      { id: 'mA2', label: 'X', x: 405, y: 120, variant: 'marker' },
      { id: 'rB', label: 'R', x: 515, y: 120 },
      { id: 'mB', label: 'Y', x: 630, y: 120, variant: 'marker' },
      { id: 'vYC', label: 'R', x: 170, y: 285 },
      { id: 'acc', label: 'E (Y) R', x: 375, y: 285, variant: 'accept' },
      { id: 'rejS', label: 'R_# E (N) R', x: 565, y: 285, variant: 'reject' },
      { id: 'rejH', label: 'E (N) R', x: 740, y: 285, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'mA1', on: ['a'], label: 'a' },
      { from: 'rA', to: 'vYC', on: ['Y', 'c'], label: 'Y, c' },
      { from: 'rA', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rA', to: 'rejS', on: ['b'], label: 'b', color: 'rose' },
      { from: 'mA1', to: 'mA2', on: ['a'], label: 'a' },
      { from: 'mA1', to: 'rejS', on: ['b', 'c', 'X', 'Y'], label: 'b, c, X, Y', color: 'rose' },
      { from: 'mA1', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mA2', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['a', 'Y'], label: 'a, Y', route: 'self-top', color: 'amber' },
      { from: 'rB', to: 'mB', on: ['b'], label: 'b' },
      { from: 'rB', to: 'rejS', on: ['c', 'X'], label: 'c, X', color: 'rose' },
      { from: 'rB', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mB', to: 's0', on: '', label: '', route: 'top', channelY: 34, color: 'amber' },
      { from: 'vYC', to: 'vYC', on: ['Y', 'c'], label: 'Y, c', route: 'self-bottom', color: 'amber' },
      { from: 'vYC', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'vYC', to: 'rejS', on: ['a', 'b', 'X'], label: 'a, b, X', color: 'rose' }
    ]
  },
  {
    id: 'nr_7',
    category: 'nonregular',
    name: 'a^n b^(2n) c^m — Unified Template + Double-Tap b',
    desc: 'n a\'s, 2n b\'s, followed by any number (m ≥ 0) of c\'s.',
    strategy: 'Same template as a^n b^n c^m: mark two b\'s via [Y R] --(b)--> [Y].',
    presets: [
      { label: 'abbc (Y)', value: 'abbc', expected: 'Y' },
      { label: 'aabbbbcc (Y)', value: 'aabbbbcc', expected: 'Y' },
      { label: 'ccc (Y)', value: 'ccc', expected: 'Y' },
      { label: 'abb (Y)', value: 'abb', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'abc (N)', value: 'abc', expected: 'N' },
      { label: 'ab (N)', value: 'ab', expected: 'N' },
      { label: 'abbb (N)', value: 'abbb', expected: 'N' },
      { label: 'abbcb (N)', value: 'abbcb', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_#', x: 65, y: 120, start: true },
      { id: 'rA', label: 'R', x: 170, y: 120 },
      { id: 'mA', label: 'X', x: 280, y: 120, variant: 'marker' },
      { id: 'rB', label: 'R', x: 390, y: 120 },
      { id: 'mB1', label: 'Y R', x: 515, y: 120, variant: 'marker' },
      { id: 'mB2', label: 'Y', x: 635, y: 120, variant: 'marker' },
      { id: 'vYC', label: 'R', x: 170, y: 285 },
      { id: 'acc', label: 'E (Y) R', x: 375, y: 285, variant: 'accept' },
      { id: 'rejS', label: 'R_# E (N) R', x: 565, y: 285, variant: 'reject' },
      { id: 'rejH', label: 'E (N) R', x: 740, y: 285, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'mA', on: ['a'], label: 'a' },
      { from: 'rA', to: 'vYC', on: ['Y', 'c'], label: 'Y, c' },
      { from: 'rA', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rA', to: 'rejS', on: ['b'], label: 'b', color: 'rose' },
      { from: 'mA', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['a', 'Y'], label: 'a, Y', route: 'self-top', color: 'amber' },
      { from: 'rB', to: 'mB1', on: ['b'], label: 'b' },
      { from: 'rB', to: 'rejS', on: ['c', 'X'], label: 'c, X', color: 'rose' },
      { from: 'rB', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mB1', to: 'mB2', on: ['b'], label: 'b' },
      { from: 'mB1', to: 'rejS', on: ['a', 'c', 'X', 'Y'], label: 'a, c, X, Y', color: 'rose' },
      { from: 'mB1', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mB2', to: 's0', on: '', label: '', route: 'top', channelY: 34, color: 'amber' },
      { from: 'vYC', to: 'vYC', on: ['Y', 'c'], label: 'Y, c', route: 'self-bottom', color: 'amber' },
      { from: 'vYC', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'vYC', to: 'rejS', on: ['a', 'b', 'X'], label: 'a, b, X', color: 'rose' }
    ]
  },
  {
    id: 'nr_3',
    category: 'nonregular',
    name: 'a^n b^m c^n — Unified 5-Node Template',
    desc: 'Equal a\'s and c\'s separated by any number (m ≥ 0) of b\'s.',
    bugFix: 'Matches your exact 5-node template, with rightmost # going directly to E (N) R so empty and trailing-# edge cases pass 100%.',
    strategy: 'Exact 5-Node Template: > L (loop X) -> X L_# -> R (loop X) -> X R_# (loop back). On b, verify (b, X)* # -> R_# E (Y) R.',
    presets: [
      { label: 'abbbc (Y)', value: 'abbbc', expected: 'Y' },
      { label: 'aabcc (Y)', value: 'aabcc', expected: 'Y' },
      { label: 'ac (Y)', value: 'ac', expected: 'Y' },
      { label: 'bbb (Y)', value: 'bbb', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'aac (N)', value: 'aac', expected: 'N' },
      { label: 'acc (N)', value: 'acc', expected: 'N' },
      { label: 'abcb (N)', value: 'abcb', expected: 'N' },
      { label: 'c (N)', value: 'c', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L', x: 95, y: 120, start: true },
      { id: 'mC', label: 'X L_#', x: 265, y: 120, variant: 'marker' },
      { id: 'rA', label: 'R', x: 435, y: 120 },
      { id: 'mA', label: 'X R_#', x: 605, y: 120, variant: 'marker' },
      { id: 'vB', label: 'L', x: 95, y: 290 },
      { id: 'acc', label: 'R_# E (Y) R', x: 305, y: 290, variant: 'accept' },
      { id: 'rejS', label: 'R_# E (N) R', x: 535, y: 290, variant: 'reject' },
      { id: 'rejH', label: 'E (N) R', x: 745, y: 290, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 's0', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 's0', to: 'mC', on: ['c'], label: 'c' },
      { from: 's0', to: 'vB', on: ['b'], label: 'b' },
      { from: 's0', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 's0', to: 'rejS', on: ['a'], label: 'a', color: 'rose' },
      { from: 'mC', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'mA', on: ['a'], label: 'a' },
      { from: 'rA', to: 'rejS', on: ['b', 'c'], label: 'b, c', color: 'rose' },
      { from: 'rA', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mA', to: 's0', on: '', label: '', route: 'top', channelY: 34, color: 'amber' },
      { from: 'vB', to: 'vB', on: ['b', 'X'], label: 'b, X', route: 'self-bottom', color: 'amber' },
      { from: 'vB', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'vB', to: 'rejS', on: ['a', 'c'], label: 'a, c', color: 'rose' }
    ]
  },
  {
    id: 'nr_10',
    category: 'nonregular',
    name: 'a^(2n) b^m c^n — Unified Template + Double-Tap a',
    desc: '2n a\'s, any number (m ≥ 0) of middle b\'s, and n c\'s.',
    strategy: 'Exact same 5-node template as a^n b^m c^n: just split [X R_#] into [X R] --(a)--> [X R_#].',
    presets: [
      { label: 'aabbbc (Y)', value: 'aabbbc', expected: 'Y' },
      { label: 'aaaabcc (Y)', value: 'aaaabcc', expected: 'Y' },
      { label: 'aac (Y)', value: 'aac', expected: 'Y' },
      { label: 'bbb (Y)', value: 'bbb', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'abc (N)', value: 'abc', expected: 'N' },
      { label: 'aaabc (N)', value: 'aaabc', expected: 'N' },
      { label: 'aabcb (N)', value: 'aabcb', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L', x: 85, y: 120, start: true },
      { id: 'mC', label: 'X L_#', x: 230, y: 120, variant: 'marker' },
      { id: 'rA', label: 'R', x: 375, y: 120 },
      { id: 'mA1', label: 'X R', x: 520, y: 120, variant: 'marker' },
      { id: 'mA2', label: 'X R_#', x: 675, y: 120, variant: 'marker' },
      { id: 'vB', label: 'L', x: 85, y: 295 },
      { id: 'acc', label: 'R_# E (Y) R', x: 285, y: 295, variant: 'accept' },
      { id: 'rejS', label: 'R_# E (N) R', x: 515, y: 295, variant: 'reject' },
      { id: 'rejH', label: 'E (N) R', x: 735, y: 295, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 's0', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 's0', to: 'mC', on: ['c'], label: 'c' },
      { from: 's0', to: 'vB', on: ['b'], label: 'b' },
      { from: 's0', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 's0', to: 'rejS', on: ['a'], label: 'a', color: 'rose' },
      { from: 'mC', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'mA1', on: ['a'], label: 'a' },
      { from: 'rA', to: 'rejS', on: ['b', 'c'], label: 'b, c', color: 'rose' },
      { from: 'rA', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mA1', to: 'mA2', on: ['a'], label: 'a' },
      { from: 'mA1', to: 'rejS', on: ['b', 'c', 'X'], label: 'b, c, X', color: 'rose' },
      { from: 'mA1', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mA2', to: 's0', on: '', label: '', route: 'top', channelY: 34, color: 'amber' },
      { from: 'vB', to: 'vB', on: ['b', 'X'], label: 'b, X', route: 'self-bottom', color: 'amber' },
      { from: 'vB', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'vB', to: 'rejS', on: ['a', 'c'], label: 'a, c', color: 'rose' }
    ]
  },
  {
    id: 'nr_9',
    category: 'nonregular',
    name: 'a^n b^m c^(2n) — Unified Template + Double-Tap c',
    desc: 'n a\'s, any number (m ≥ 0) of middle b\'s, and 2n c\'s.',
    strategy: 'Exact same 5-node template as a^n b^m c^n: just split [X L_#] into [X L] --(c)--> [X L_#].',
    presets: [
      { label: 'abbbcc (Y)', value: 'abbbcc', expected: 'Y' },
      { label: 'aabcccc (Y)', value: 'aabcccc', expected: 'Y' },
      { label: 'acc (Y)', value: 'acc', expected: 'Y' },
      { label: 'bbb (Y)', value: 'bbb', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'abc (N)', value: 'abc', expected: 'N' },
      { label: 'aacc (N)', value: 'aacc', expected: 'N' },
      { label: 'abcb (N)', value: 'abcb', expected: 'N' },
      { label: 'abcca (N)', value: 'abcca', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L', x: 85, y: 120, start: true },
      { id: 'mC1', label: 'X L', x: 225, y: 120, variant: 'marker' },
      { id: 'mC2', label: 'X L_#', x: 370, y: 120, variant: 'marker' },
      { id: 'rA', label: 'R', x: 515, y: 120 },
      { id: 'mA', label: 'X R_#', x: 670, y: 120, variant: 'marker' },
      { id: 'vB', label: 'L', x: 85, y: 295 },
      { id: 'acc', label: 'R_# E (Y) R', x: 285, y: 295, variant: 'accept' },
      { id: 'rejS', label: 'R_# E (N) R', x: 515, y: 295, variant: 'reject' },
      { id: 'rejH', label: 'E (N) R', x: 735, y: 295, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 's0', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 's0', to: 'mC1', on: ['c'], label: 'c' },
      { from: 's0', to: 'vB', on: ['b'], label: 'b' },
      { from: 's0', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 's0', to: 'rejS', on: ['a'], label: 'a', color: 'rose' },
      { from: 'mC1', to: 'mC2', on: ['c'], label: 'c' },
      { from: 'mC1', to: 'rejS', on: ['a', 'b', 'X', '#'], label: 'other', color: 'rose' },
      { from: 'mC2', to: 'rA', on: '', label: '' },
      { from: 'rA', to: 'rA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'rA', to: 'mA', on: ['a'], label: 'a' },
      { from: 'rA', to: 'rejS', on: ['b', 'c'], label: 'b, c', color: 'rose' },
      { from: 'rA', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mA', to: 's0', on: '', label: '', route: 'top', channelY: 34, color: 'amber' },
      { from: 'vB', to: 'vB', on: ['b', 'X'], label: 'b, X', route: 'self-bottom', color: 'amber' },
      { from: 'vB', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'vB', to: 'rejS', on: ['a', 'c'], label: 'a, c', color: 'rose' }
    ]
  },
  {
    id: 'nr_4',
    category: 'nonregular',
    name: 'a^m b^n c^n — Unified Template',
    desc: 'Any number (m ≥ 0) of leading a\'s followed by equal b\'s and c\'s.',
    strategy: 'Unified Template: L_# -> R (loop a, X) -> X -> R (loop b, X, Y) -> Y (loop back). On Y, verify Y* # -> E (Y) R.',
    presets: [
      { label: 'aaabc (Y)', value: 'aaabc', expected: 'Y' },
      { label: 'abbcc (Y)', value: 'abbcc', expected: 'Y' },
      { label: 'aaa (Y)', value: 'aaa', expected: 'Y' },
      { label: 'bc (Y)', value: 'bc', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'abcc (N)', value: 'abcc', expected: 'N' },
      { label: 'abbc (N)', value: 'abbc', expected: 'N' },
      { label: 'abca (N)', value: 'abca', expected: 'N' },
      { label: 'abac (N)', value: 'abac', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_#', x: 75, y: 120, start: true },
      { id: 'rB', label: 'R', x: 195, y: 120 },
      { id: 'mB', label: 'X', x: 325, y: 120, variant: 'marker' },
      { id: 'rC', label: 'R', x: 455, y: 120 },
      { id: 'mC', label: 'Y', x: 585, y: 120, variant: 'marker' },
      { id: 'vY', label: 'R', x: 195, y: 285 },
      { id: 'acc', label: 'E (Y) R', x: 385, y: 285, variant: 'accept' },
      { id: 'rejS', label: 'R_# E (N) R', x: 565, y: 285, variant: 'reject' },
      { id: 'rejH', label: 'E (N) R', x: 735, y: 285, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['a', 'X'], label: 'a, X', route: 'self-top', color: 'amber' },
      { from: 'rB', to: 'mB', on: ['b'], label: 'b' },
      { from: 'rB', to: 'vY', on: ['Y'], label: 'Y' },
      { from: 'rB', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rB', to: 'rejS', on: ['c'], label: 'c', color: 'rose' },
      { from: 'mB', to: 'rC', on: '', label: '' },
      { from: 'rC', to: 'rC', on: ['b', 'X', 'Y'], label: 'b, X, Y', route: 'self-top', color: 'amber' },
      { from: 'rC', to: 'mC', on: ['c'], label: 'c' },
      { from: 'rC', to: 'rejS', on: ['a'], label: 'a', color: 'rose' },
      { from: 'rC', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mC', to: 's0', on: '', label: '', route: 'top', channelY: 34, color: 'amber' },
      { from: 'vY', to: 'vY', on: ['Y'], label: 'Y', route: 'self-bottom', color: 'amber' },
      { from: 'vY', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'vY', to: 'rejS', on: ['a', 'b', 'c', 'X'], label: 'a, b, c, X', color: 'rose' }
    ]
  },
  {
    id: 'nr_12',
    category: 'nonregular',
    name: 'a^m b^(2n) c^n — Unified Template + Double-Tap b',
    desc: 'Any number (m ≥ 0) of leading a\'s, 2n b\'s, and n c\'s.',
    strategy: 'Same template as a^m b^n c^n: mark two b\'s via [X R] --(b)--> [X].',
    presets: [
      { label: 'aaabbc (Y)', value: 'aaabbc', expected: 'Y' },
      { label: 'abbbbcc (Y)', value: 'abbbbcc', expected: 'Y' },
      { label: 'aaa (Y)', value: 'aaa', expected: 'Y' },
      { label: 'bbc (Y)', value: 'bbc', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'abc (N)', value: 'abc', expected: 'N' },
      { label: 'ab (N)', value: 'ab', expected: 'N' },
      { label: 'abbbac (N)', value: 'abbbac', expected: 'N' },
      { label: 'abbca (N)', value: 'abbca', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_#', x: 65, y: 120, start: true },
      { id: 'rB', label: 'R', x: 170, y: 120 },
      { id: 'mB1', label: 'X R', x: 290, y: 120, variant: 'marker' },
      { id: 'mB2', label: 'X', x: 405, y: 120, variant: 'marker' },
      { id: 'rC', label: 'R', x: 515, y: 120 },
      { id: 'mC', label: 'Y', x: 630, y: 120, variant: 'marker' },
      { id: 'vY', label: 'R', x: 170, y: 285 },
      { id: 'acc', label: 'E (Y) R', x: 375, y: 285, variant: 'accept' },
      { id: 'rejS', label: 'R_# E (N) R', x: 565, y: 285, variant: 'reject' },
      { id: 'rejH', label: 'E (N) R', x: 740, y: 285, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['a', 'X'], label: 'a, X', route: 'self-top', color: 'amber' },
      { from: 'rB', to: 'mB1', on: ['b'], label: 'b' },
      { from: 'rB', to: 'vY', on: ['Y'], label: 'Y' },
      { from: 'rB', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rB', to: 'rejS', on: ['c'], label: 'c', color: 'rose' },
      { from: 'mB1', to: 'mB2', on: ['b'], label: 'b' },
      { from: 'mB1', to: 'rejS', on: ['a', 'c', 'X', 'Y'], label: 'a, c, X, Y', color: 'rose' },
      { from: 'mB1', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mB2', to: 'rC', on: '', label: '' },
      { from: 'rC', to: 'rC', on: ['b', 'X', 'Y'], label: 'b, X, Y', route: 'self-top', color: 'amber' },
      { from: 'rC', to: 'mC', on: ['c'], label: 'c' },
      { from: 'rC', to: 'rejS', on: ['a'], label: 'a', color: 'rose' },
      { from: 'rC', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mC', to: 's0', on: '', label: '', route: 'top', channelY: 34, color: 'amber' },
      { from: 'vY', to: 'vY', on: ['Y'], label: 'Y', route: 'self-bottom', color: 'amber' },
      { from: 'vY', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'vY', to: 'rejS', on: ['a', 'b', 'c', 'X'], label: 'a, b, c, X', color: 'rose' }
    ]
  },
  {
    id: 'nr_11',
    category: 'nonregular',
    name: 'a^m b^n c^(2n) — Unified Template + Double-Tap c',
    desc: 'Any number (m ≥ 0) of leading a\'s, n b\'s, and 2n c\'s.',
    strategy: 'Same template as a^m b^n c^n: mark two c\'s via [Y R] --(c)--> [Y].',
    presets: [
      { label: 'aaabcc (Y)', value: 'aaabcc', expected: 'Y' },
      { label: 'abbcccc (Y)', value: 'abbcccc', expected: 'Y' },
      { label: 'aaa (Y)', value: 'aaa', expected: 'Y' },
      { label: 'bcc (Y)', value: 'bcc', expected: 'Y' },
      { label: 'ε (Y)', value: '', expected: 'Y' },
      { label: 'abc (N)', value: 'abc', expected: 'N' },
      { label: 'abcb (N)', value: 'abcb', expected: 'N' },
      { label: 'abcca (N)', value: 'abcca', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L_#', x: 65, y: 120, start: true },
      { id: 'rB', label: 'R', x: 170, y: 120 },
      { id: 'mB', label: 'X', x: 280, y: 120, variant: 'marker' },
      { id: 'rC', label: 'R', x: 390, y: 120 },
      { id: 'mC1', label: 'Y R', x: 515, y: 120, variant: 'marker' },
      { id: 'mC2', label: 'Y', x: 635, y: 120, variant: 'marker' },
      { id: 'vY', label: 'R', x: 170, y: 285 },
      { id: 'acc', label: 'E (Y) R', x: 375, y: 285, variant: 'accept' },
      { id: 'rejS', label: 'R_# E (N) R', x: 565, y: 285, variant: 'reject' },
      { id: 'rejH', label: 'E (N) R', x: 740, y: 285, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'rB', on: '', label: '' },
      { from: 'rB', to: 'rB', on: ['a', 'X'], label: 'a, X', route: 'self-top', color: 'amber' },
      { from: 'rB', to: 'mB', on: ['b'], label: 'b' },
      { from: 'rB', to: 'vY', on: ['Y'], label: 'Y' },
      { from: 'rB', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'rB', to: 'rejS', on: ['c'], label: 'c', color: 'rose' },
      { from: 'mB', to: 'rC', on: '', label: '' },
      { from: 'rC', to: 'rC', on: ['b', 'X', 'Y'], label: 'b, X, Y', route: 'self-top', color: 'amber' },
      { from: 'rC', to: 'mC1', on: ['c'], label: 'c' },
      { from: 'rC', to: 'rejS', on: ['a'], label: 'a', color: 'rose' },
      { from: 'rC', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mC1', to: 'mC2', on: ['c'], label: 'c' },
      { from: 'mC1', to: 'rejS', on: ['a', 'b', 'X', 'Y'], label: 'a, b, X, Y', color: 'rose' },
      { from: 'mC1', to: 'rejH', on: ['#'], label: '#', color: 'rose' },
      { from: 'mC2', to: 's0', on: '', label: '', route: 'top', channelY: 34, color: 'amber' },
      { from: 'vY', to: 'vY', on: ['Y'], label: 'Y', route: 'self-bottom', color: 'amber' },
      { from: 'vY', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'vY', to: 'rejS', on: ['a', 'b', 'c', 'X'], label: 'a, b, c, X', color: 'rose' }
    ]
  },

  // -------------------- ARITHMETIC & MODULO (6) --------------------
  {
    id: 'arith_1',
    category: 'arithmetic',
    name: 'Unary Addition (x + y)',
    desc: 'Computes x + y in unary: #I^x#I^y# -> #I^(x+y)#.',
    strategy: 'Literally 1 macro: S_L shifts the second unary block left by 1 cell, closing the separating blank #.',
    presets: [
      { label: '3 + 2 = 5', value: 'III#II', expected: 'IIIII' },
      { label: '0 + 2 = 2', value: '#II', expected: 'II' },
      { label: '2 + 0 = 2', value: 'II#', expected: 'II' },
      { label: '0 + 0 = 0', value: '#', expected: '' }
    ],
    nodes: [{ id: 's0', label: 'S_L', x: 180, y: 120, start: true, variant: 'accept' }],
    edges: []
  },
  {
    id: 'arith_2',
    category: 'arithmetic',
    name: 'Unary Doubling (2 * n)',
    desc: 'Computes 2n in unary: #I^n# -> #I^(2n)#.',
    strategy: 'Copy the word with C (#I^n#I^n#), then merge the two blocks with S_L (#I^(2n)#).',
    presets: [
      { label: '2 * 3 = 6', value: 'III', expected: 'IIIIII' },
      { label: '2 * 1 = 2', value: 'I', expected: 'II' },
      { label: '2 * 0 = 0', value: '', expected: '' }
    ],
    nodes: [{ id: 's0', label: 'C S_L', x: 180, y: 120, start: true, variant: 'accept' }],
    edges: []
  },
  {
    id: 'arith_3',
    category: 'arithmetic',
    name: 'Unary Proper Subtraction / Monus (x ∸ y)',
    desc: 'Computes max(0, x - y) in unary: #I^x#I^y# -> #I^(x ∸ y)#.',
    strategy: 'Cancel 1 I from y (# L_# L) and 1 I from x (# R_#^2 S_L) per loop. If y hits # first, halt! If x hits # first, erase leftover y with R_#^2 E L.',
    presets: [
      { label: '5 ∸ 2 = 3', value: 'IIIII#II', expected: 'III' },
      { label: '2 ∸ 2 = 0', value: 'II#II', expected: '' },
      { label: '1 ∸ 3 = 0', value: 'I#III', expected: '' },
      { label: '0 ∸ 1 = 0', value: '#I', expected: '' },
      { label: '3 ∸ 0 = 3', value: 'III#', expected: 'III' },
      { label: '0 ∸ 0 = 0', value: '#', expected: '' }
    ],
    nodes: [
      { id: 's0', label: 'L', x: 95, y: 125, start: true },
      { id: 'eY', label: '# L_# L', x: 265, y: 125, variant: 'marker' },
      { id: 'eX', label: '# R_#^2 S_L', x: 465, y: 125, variant: 'marker' },
      { id: 'clr', label: 'R_#^2 E L', x: 265, y: 260, variant: 'accept' }
    ],
    edges: [
      { from: 's0', to: 'eY', on: ['I'], label: 'I' },
      { from: 'eY', to: 'eX', on: ['I'], label: 'I' },
      { from: 'eY', to: 'clr', on: ['#'], label: '#', color: 'emerald' },
      { from: 'eX', to: 's0', on: '', label: '', route: 'top', channelY: 34, color: 'amber' }
    ]
  },
  {
    id: 'arith_4',
    category: 'arithmetic',
    name: 'Unary Mod 3 (n mod 3)',
    desc: 'Computes remainder n mod 3 in unary: #I^n# -> #I^(n mod 3)#.',
    strategy: 'Step L 3 times without erasing. If all 3 are I, jump R_# and erase 3 I\'s from the right (keeping the leftmost remainder untouched!).',
    presets: [
      { label: '5 mod 3 = 2', value: 'IIIII', expected: 'II' },
      { label: '4 mod 3 = 1', value: 'IIII', expected: 'I' },
      { label: '3 mod 3 = 0', value: 'III', expected: '' },
      { label: '2 mod 3 = 2', value: 'II', expected: 'II' },
      { label: '0 mod 3 = 0', value: '', expected: '' }
    ],
    nodes: [
      { id: 'l1', label: 'L', x: 85, y: 125, start: true },
      { id: 'l2', label: 'L', x: 220, y: 125 },
      { id: 'l3', label: 'L', x: 355, y: 125 },
      { id: 'sub', label: 'R_# L # L # L #', x: 560, y: 125, variant: 'marker' },
      { id: 'h0', label: 'R', x: 85, y: 260, variant: 'accept' },
      { id: 'hR', label: 'R_#', x: 290, y: 260, variant: 'accept' }
    ],
    edges: [
      { from: 'l1', to: 'l2', on: ['I'], label: 'I' },
      { from: 'l1', to: 'h0', on: ['#'], label: '#', color: 'emerald' },
      { from: 'l2', to: 'l3', on: ['I'], label: 'I' },
      { from: 'l2', to: 'hR', on: ['#'], label: '#', color: 'emerald' },
      { from: 'l3', to: 'sub', on: ['I'], label: 'I' },
      { from: 'l3', to: 'hR', on: ['#'], label: '#', color: 'emerald' },
      { from: 'sub', to: 'l1', on: '', label: '', route: 'top', channelY: 34, color: 'amber' }
    ]
  },
  {
    id: 'arith_5',
    category: 'arithmetic',
    name: 'Unary Mod 4 (n mod 4)',
    desc: 'Computes remainder n mod 4 in unary: #I^n# -> #I^(n mod 4)#.',
    bugFix: 'Checks 4 I\'s from the right before erasing, preserving remainders 1, 2, and 3 cleanly at Index 1 (no S_L blank-deletion bug!).',
    strategy: 'Step L 4 times without erasing. If all 4 are I, erase 4 I\'s from the right and repeat. Otherwise return to trailing # via R (rem 0) or R_# (rem 1..3).',
    presets: [
      { label: '5 mod 4 = 1', value: 'IIIII', expected: 'I' },
      { label: '6 mod 4 = 2', value: 'IIIIII', expected: 'II' },
      { label: '7 mod 4 = 3', value: 'IIIIIII', expected: 'III' },
      { label: '4 mod 4 = 0', value: 'IIII', expected: '' },
      { label: '3 mod 4 = 3', value: 'III', expected: 'III' },
      { label: '0 mod 4 = 0', value: '', expected: '' }
    ],
    nodes: [
      { id: 'l1', label: 'L', x: 75, y: 125, start: true },
      { id: 'l2', label: 'L', x: 195, y: 125 },
      { id: 'l3', label: 'L', x: 315, y: 125 },
      { id: 'l4', label: 'L', x: 435, y: 125 },
      { id: 'sub', label: 'R_# L # L # L # L #', x: 650, y: 125, variant: 'marker' },
      { id: 'h0', label: 'R', x: 75, y: 265, variant: 'accept' },
      { id: 'hR', label: 'R_#', x: 315, y: 265, variant: 'accept' }
    ],
    edges: [
      { from: 'l1', to: 'l2', on: ['I'], label: 'I' },
      { from: 'l1', to: 'h0', on: ['#'], label: '#', color: 'emerald' },
      { from: 'l2', to: 'l3', on: ['I'], label: 'I' },
      { from: 'l2', to: 'hR', on: ['#'], label: '#', color: 'emerald' },
      { from: 'l3', to: 'l4', on: ['I'], label: 'I' },
      { from: 'l3', to: 'hR', on: ['#'], label: '#', color: 'emerald' },
      { from: 'l4', to: 'sub', on: ['I'], label: 'I' },
      { from: 'l4', to: 'hR', on: ['#'], label: '#', color: 'emerald' },
      { from: 'sub', to: 'l1', on: '', label: '', route: 'top', channelY: 34, color: 'amber' }
    ]
  },
  {
    id: 'arith_6',
    category: 'arithmetic',
    name: 'Binary Increment (n + 1)',
    desc: 'Adds 1 to a non-empty binary number: #w# -> #(w + 1)#.',
    strategy: 'Scan L from rightmost #: flip trailing 1\'s to 0 until you hit 0 (write 1 R_#) or overflow to # (shift right with R_# S_R L_# 1 R_#).',
    presets: [
      { label: '0 + 1 = 1', value: '0', expected: '1' },
      { label: '1 + 1 = 10', value: '1', expected: '10' },
      { label: '101 + 1 = 110', value: '101', expected: '110' },
      { label: '111 + 1 = 1000', value: '111', expected: '1000' }
    ],
    nodes: [
      { id: 's0', label: 'L', x: 110, y: 130, start: true },
      { id: 'w0', label: '0', x: 260, y: 130, variant: 'marker' },
      { id: 'done', label: '1 R_#', x: 430, y: 130, variant: 'accept' },
      { id: 'ovf', label: 'R_# S_R 1 R_#', x: 260, y: 265, variant: 'accept' }
    ],
    edges: [
      { from: 's0', to: 'w0', on: ['1'], label: '1' },
      { from: 'w0', to: 's0', on: '', label: '', route: 'top', channelY: 40, color: 'amber' },
      { from: 's0', to: 'done', on: ['0'], label: '0', route: 'top', channelY: 20, color: 'emerald' },
      { from: 's0', to: 'ovf', on: ['#'], label: '#', color: 'emerald' }
    ]
  },

  // -------------------- BOOLEAN (7) --------------------
  {
    id: 'bool_not',
    category: 'boolean',
    name: 'Bitwise NOT (~w)',
    desc: 'Flips every bit in a binary string: 0 ↔ 1.',
    strategy: 'Step L from rightmost #, flipping 0→1 and 1→0 until leftmost #, then return via R_#.',
    presets: [
      { label: '~1010 = 0101', value: '1010', expected: '0101' },
      { label: '~0 = 1', value: '0', expected: '1' },
      { label: '~111 = 000', value: '111', expected: '000' }
    ],
    nodes: [
      { id: 's0', label: 'L', x: 110, y: 140, start: true },
      { id: 'w1', label: '1', x: 280, y: 80, variant: 'marker' },
      { id: 'w0', label: '0', x: 280, y: 200, variant: 'marker' },
      { id: 'done', label: 'R_#', x: 110, y: 270, variant: 'accept' }
    ],
    edges: [
      { from: 's0', to: 'w1', on: ['0'], label: '0' },
      { from: 'w1', to: 's0', on: '', label: '', route: 'top', channelY: 26, color: 'amber' },
      { from: 's0', to: 'w0', on: ['1'], label: '1' },
      { from: 'w0', to: 's0', on: '', label: '', route: 'curve-down', curve: 32, color: 'amber' },
      { from: 's0', to: 'done', on: ['#'], label: '#', color: 'emerald' }
    ]
  },
  makeBitwiseGate('bool_and', 'Bitwise AND (w1 & w2)', 'Computes bitwise AND on equal-length binary strings #w1#w2#.', [
    { label: '1010 & 1100 = 1000', value: '1010#1100', expected: '1000' },
    { label: '1 & 1 = 1', value: '1#1', expected: '1' },
    { label: '1 & 0 = 0', value: '1#0', expected: '0' }
  ], { '00': 'X', '01': 'X', '10': 'X', '11': 'Y' }),
  makeBitwiseGate('bool_or', 'Bitwise OR (w1 | w2)', 'Computes bitwise OR on equal-length binary strings #w1#w2#.', [
    { label: '1010 | 1100 = 1110', value: '1010#1100', expected: '1110' },
    { label: '0 | 0 = 0', value: '0#0', expected: '0' },
    { label: '0 | 1 = 1', value: '0#1', expected: '1' }
  ], { '00': 'X', '01': 'Y', '10': 'Y', '11': 'Y' }),
  makeBitwiseGate('bool_xor', 'Bitwise XOR (w1 ^ w2)', 'Computes bitwise XOR on equal-length binary strings #w1#w2#.', [
    { label: '010 ^ 101 = 111', value: '010#101', expected: '111' },
    { label: '1010 ^ 1100 = 0110', value: '1010#1100', expected: '0110' },
    { label: '1 ^ 1 = 0', value: '1#1', expected: '0' }
  ], { '00': 'X', '01': 'Y', '10': 'Y', '11': 'X' }),
  makeBitwiseGate('bool_nand', 'Bitwise NAND (~(w1 & w2))', 'Computes bitwise NAND on equal-length binary strings #w1#w2#.', [
    { label: '1010 NAND 1100 = 0111', value: '1010#1100', expected: '0111' },
    { label: '1 NAND 1 = 0', value: '1#1', expected: '0' },
    { label: '0 NAND 1 = 1', value: '0#1', expected: '1' }
  ], { '00': 'Y', '01': 'Y', '10': 'Y', '11': 'X' }),
  makeBitwiseGate('bool_nor', 'Bitwise NOR (~(w1 | w2))', 'Computes bitwise NOR on equal-length binary strings #w1#w2#.', [
    { label: '1010 NOR 1100 = 0001', value: '1010#1100', expected: '0001' },
    { label: '0 NOR 0 = 1', value: '0#0', expected: '1' },
    { label: '1 NOR 0 = 0', value: '1#0', expected: '0' }
  ], { '00': 'Y', '01': 'X', '10': 'X', '11': 'X' }),
  makeBitwiseGate('bool_xnor', 'Bitwise XNOR (~(w1 ^ w2))', 'Computes bitwise XNOR on equal-length binary strings #w1#w2#.', [
    { label: '1010 XNOR 1100 = 1001', value: '1010#1100', expected: '1001' },
    { label: '0 XNOR 0 = 1', value: '0#0', expected: '1' },
    { label: '0 XNOR 1 = 0', value: '0#1', expected: '0' }
  ], { '00': 'Y', '01': 'X', '10': 'X', '11': 'Y' }),

  // -------------------- RELATIONAL (7) --------------------
  makeUnaryRelational('rel_lt', 'Unary Less Than (n < m)', 'Decides n < m for unary #I^n#I^m#.', [
    { label: '2 < 3 (Y)', value: 'II#III', expected: 'Y' },
    { label: '0 < 1 (Y)', value: '#I', expected: 'Y' },
    { label: '2 < 2 (N)', value: 'II#II', expected: 'N' },
    { label: '3 < 1 (N)', value: 'III#I', expected: 'N' },
    { label: '0 < 0 (N)', value: '#', expected: 'N' }
  ], 'Y', 'N', 'N'),
  makeUnaryRelational('rel_le', 'Unary Less or Equal (n <= m)', 'Decides n <= m for unary #I^n#I^m#.', [
    { label: '2 <= 3 (Y)', value: 'II#III', expected: 'Y' },
    { label: '2 <= 2 (Y)', value: 'II#II', expected: 'Y' },
    { label: '0 <= 0 (Y)', value: '#', expected: 'Y' },
    { label: '3 <= 1 (N)', value: 'III#I', expected: 'N' },
    { label: '1 <= 0 (N)', value: 'I#', expected: 'N' }
  ], 'Y', 'N', 'Y'),
  makeUnaryRelational('rel_eq', 'Unary Equal (n == m)', 'Decides n == m for unary #I^n#I^m#.', [
    { label: '2 == 2 (Y)', value: 'II#II', expected: 'Y' },
    { label: '0 == 0 (Y)', value: '#', expected: 'Y' },
    { label: '1 == 2 (N)', value: 'I#II', expected: 'N' },
    { label: '2 == 1 (N)', value: 'II#I', expected: 'N' }
  ], 'N', 'N', 'Y'),
  makeUnaryRelational('rel_ne', 'Unary Not Equal (n != m)', 'Decides n != m for unary #I^n#I^m#.', [
    { label: '1 != 2 (Y)', value: 'I#II', expected: 'Y' },
    { label: '2 != 1 (Y)', value: 'II#I', expected: 'Y' },
    { label: '0 != 1 (Y)', value: '#I', expected: 'Y' },
    { label: '2 != 2 (N)', value: 'II#II', expected: 'N' },
    { label: '0 != 0 (N)', value: '#', expected: 'N' }
  ], 'Y', 'Y', 'N'),
  makeUnaryRelational('rel_gt', 'Unary Greater Than (n > m)', 'Decides n > m for unary #I^n#I^m#.', [
    { label: '3 > 1 (Y)', value: 'III#I', expected: 'Y' },
    { label: '1 > 0 (Y)', value: 'I#', expected: 'Y' },
    { label: '2 > 2 (N)', value: 'II#II', expected: 'N' },
    { label: '1 > 3 (N)', value: 'I#III', expected: 'N' },
    { label: '0 > 0 (N)', value: '#', expected: 'N' }
  ], 'N', 'Y', 'N'),
  makeUnaryRelational('rel_ge', 'Unary Greater or Equal (n >= m)', 'Decides n >= m for unary #I^n#I^m#.', [
    { label: '3 >= 1 (Y)', value: 'III#I', expected: 'Y' },
    { label: '2 >= 2 (Y)', value: 'II#II', expected: 'Y' },
    { label: '0 >= 0 (Y)', value: '#', expected: 'Y' },
    { label: '1 >= 3 (N)', value: 'I#III', expected: 'N' },
    { label: '0 >= 1 (N)', value: '#I', expected: 'N' }
  ], 'N', 'Y', 'Y'),
  {
    id: 'rel_str_eq',
    category: 'relational',
    name: 'String Equality (w1 == w2 over {a, b})',
    desc: 'Decides whether two strings #w1#w2# over {a, b}* are identical.',
    strategy: 'Erase rightmost char of w2, jump L_# into w1 skipping X, verify matching char and mark X, return R_#^2. When w2 is empty, verify all of w1 is X.',
    presets: [
      { label: 'aba == aba (Y)', value: 'aba#aba', expected: 'Y' },
      { label: 'ε == ε (Y)', value: '#', expected: 'Y' },
      { label: 'ab == ba (N)', value: 'ab#ba', expected: 'N' },
      { label: 'a == aa (N)', value: 'a#aa', expected: 'N' },
      { label: 'aa == a (N)', value: 'aa#a', expected: 'N' },
      { label: 'ε == a (N)', value: '#a', expected: 'N' }
    ],
    nodes: [
      { id: 's0', label: 'L', x: 75, y: 155, start: true },
      { id: 'gA', label: '# L_#', x: 205, y: 80, variant: 'marker' },
      { id: 'fA', label: 'L', x: 335, y: 80 },
      { id: 'gB', label: '# L_#', x: 205, y: 230, variant: 'marker' },
      { id: 'fB', label: 'L', x: 335, y: 230 },
      { id: 'mX', label: 'X R_#^2', x: 505, y: 155, variant: 'marker' },
      { id: 'chk', label: 'L', x: 75, y: 325 },
      { id: 'acc', label: 'R_# E (Y) R', x: 255, y: 395, variant: 'accept' },
      { id: 'rChk', label: 'R_# R', x: 505, y: 305 },
      { id: 'rej1', label: 'L E (N) R', x: 695, y: 245, variant: 'reject' },
      { id: 'rej2', label: 'R_# E L E (N) R', x: 695, y: 375, variant: 'reject' },
      { id: 'rejW1', label: 'R_# E (N) R', x: 255, y: 315, variant: 'reject' }
    ],
    edges: [
      { from: 's0', to: 'gA', on: ['a'], label: 'a' },
      { from: 's0', to: 'gB', on: ['b'], label: 'b' },
      { from: 's0', to: 'chk', on: ['#'], label: '#' },
      { from: 'gA', to: 'fA', on: '', label: '' },
      { from: 'fA', to: 'fA', on: ['X'], label: 'X', route: 'self-top', color: 'amber' },
      { from: 'fA', to: 'mX', on: ['a'], label: 'a' },
      { from: 'fA', to: 'rChk', on: ['b', '#'], label: 'b, #', color: 'rose' },
      { from: 'gB', to: 'fB', on: '', label: '' },
      { from: 'fB', to: 'fB', on: ['X'], label: 'X', route: 'self-bottom', color: 'amber' },
      { from: 'fB', to: 'mX', on: ['b'], label: 'b' },
      { from: 'fB', to: 'rChk', on: ['a', '#'], label: 'a, #', color: 'rose' },
      { from: 'mX', to: 's0', on: '', label: '', route: 'top', channelY: 20, color: 'amber' },
      { from: 'rChk', to: 'rej1', on: ['#'], label: '#', color: 'rose' },
      { from: 'rChk', to: 'rej2', on: ['a', 'b'], label: 'a, b', color: 'rose' },
      { from: 'chk', to: 'chk', on: ['X'], label: 'X', route: 'self-bottom', color: 'amber' },
      { from: 'chk', to: 'acc', on: ['#'], label: '#', color: 'emerald' },
      { from: 'chk', to: 'rejW1', on: ['a', 'b'], label: 'a, b', color: 'rose' }
    ]
  }
];
