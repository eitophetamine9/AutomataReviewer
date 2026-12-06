import type { TMMachine, TMCategoryId } from '../types/turing';

export interface TMCategoryMeta {
  id: TMCategoryId;
  label: string;
}

export const TM_CATEGORIES: TMCategoryMeta[] = [
  { id: 'patterns', label: 'Patterns & Rules' },
  { id: 'regular', label: 'Regular (8)' },
  { id: 'cfg', label: 'CFG (10)' },
  { id: 'nonregular', label: 'Non-Regular & 3-Block (12)' },
  { id: 'arithmetic', label: 'Arithmetic & Mod (6)' },
  { id: 'boolean', label: 'Boolean (7)' },
  { id: 'relational', label: 'Relational (7)' }
];

export interface TMGroupMeta {
  id: string;
  label: string;
  machineIds: string[];
}

export const TM_MACHINE_GROUPS: Partial<Record<TMCategoryId, TMGroupMeta[]>> = {
  regular: [
    {
      id: 'reg_pattern',
      label: 'Prefix, Suffix & Substring',
      machineIds: ['reg_1', 'reg_2', 'reg_3', 'reg_6']
    },
    {
      id: 'reg_mod',
      label: 'Divisibility & Length',
      machineIds: ['reg_u3', 'reg_u4', 'reg_4', 'reg_5']
    }
  ],
  cfg: [
    {
      id: 'cfg_anbn',
      label: 'a^n b^n & Variations',
      machineIds: ['cfg_1', 'cfg_4', 'cfg_2', 'cfg_anbm_gt']
    },
    {
      id: 'cfg_pal',
      label: 'Palindromes',
      machineIds: ['cfg_3', 'cfg_pal_even', 'cfg_pal_odd', 'cfg_5']
    },
    {
      id: 'cfg_other',
      label: 'Reverse & Equal Counts',
      machineIds: ['cfg_reverse', 'cfg_6']
    }
  ],
  nonregular: [
    {
      id: 'nr_anbncn',
      label: 'a^n b^n c^n Family',
      machineIds: ['nr_1', 'nr_6', 'nr_5']
    },
    {
      id: 'nr_anbncm',
      label: 'a^n b^n c^m Family',
      machineIds: ['nr_2', 'nr_8', 'nr_7']
    },
    {
      id: 'nr_anbmcn',
      label: 'a^n b^m c^n Family',
      machineIds: ['nr_3', 'nr_10', 'nr_9']
    },
    {
      id: 'nr_ambncn',
      label: 'a^m b^n c^n Family',
      machineIds: ['nr_4', 'nr_12', 'nr_11']
    }
  ],
  arithmetic: [
    {
      id: 'arith_unary',
      label: 'Unary Arithmetic',
      machineIds: ['arith_1', 'arith_2', 'arith_3']
    },
    {
      id: 'arith_mod_bin',
      label: 'Modulo & Binary',
      machineIds: ['arith_4', 'arith_5', 'arith_6']
    }
  ],
  boolean: [
    {
      id: 'bool_basic',
      label: 'Basic Gates (NOT, AND, OR, XOR)',
      machineIds: ['bool_not', 'bool_and', 'bool_or', 'bool_xor']
    },
    {
      id: 'bool_derived',
      label: 'Inverted Gates (NAND, NOR, XNOR)',
      machineIds: ['bool_nand', 'bool_nor', 'bool_xnor']
    }
  ],
  relational: [
    {
      id: 'rel_unary',
      label: 'Unary Comparisons (<, <=, ==, !=, >, >=)',
      machineIds: ['rel_lt', 'rel_le', 'rel_eq', 'rel_ne', 'rel_gt', 'rel_ge']
    },
    {
      id: 'rel_string',
      label: 'String Comparison',
      machineIds: ['rel_str_eq']
    }
  ]
};

export interface TMPatternCard {
  name: string;
  desc: string;
  machine: TMMachine;
}

export const TM_PATTERNS: TMPatternCard[] = [
  {
    name: 'R_# and L_# (Scan to Blank)',
    desc: 'Moves right (or left) at least 1 cell and keeps moving until it lands on #.',
    machine: {
      nodes: [
        { id: 'p1', label: 'R', x: 110, y: 95, start: true },
        { id: 'p2', label: 'Halt', x: 280, y: 95, variant: 'halt' }
      ],
      edges: [
        { from: 'p1', to: 'p1', on: 'OTHER', label: 'σ ≠ #', route: 'self-top', color: 'amber' },
        { from: 'p1', to: 'p2', on: ['#'], label: '#', color: 'emerald' }
      ]
    }
  },
  {
    name: 'E (Erase Leftwards)',
    desc: 'Starts on trailing #. Erases every non-blank leftwards until #, then steps R to origin+1.',
    machine: {
      nodes: [
        { id: 'e1', label: 'L', x: 110, y: 95, start: true },
        { id: 'e2', label: '#', x: 270, y: 95, variant: 'marker' },
        { id: 'e3', label: 'R', x: 110, y: 185, variant: 'halt' }
      ],
      edges: [
        { from: 'e1', to: 'e2', on: 'OTHER', label: 'σ ≠ #', color: 'sky' },
        { from: 'e2', to: 'e1', on: '', label: '', route: 'top', channelY: 36, color: 'amber' },
        { from: 'e1', to: 'e3', on: ['#'], label: '#', color: 'emerald' }
      ]
    }
  },
  {
    name: 'S_L (Shift Left by 1)',
    desc: 'Starts on trailing # of a word. Shifts the entire word 1 cell left, overwriting the preceding #.',
    machine: {
      nodes: [
        { id: 's1', label: 'L_#', x: 90, y: 95, start: true },
        { id: 's2', label: 'R', x: 210, y: 95 },
        { id: 's3', label: 'L σ R', x: 365, y: 95, variant: 'marker' },
        { id: 's4', label: 'L #', x: 210, y: 185, variant: 'halt' }
      ],
      edges: [
        { from: 's1', to: 's2', on: '', label: '' },
        { from: 's2', to: 's3', on: 'OTHER', label: 'σ ≠ #' },
        { from: 's3', to: 's2', on: '', label: '', route: 'top', channelY: 36, color: 'amber' },
        { from: 's2', to: 's4', on: ['#'], label: '#', color: 'emerald' }
      ]
    }
  },
  {
    name: 'C (Copy Machine)',
    desc: 'Transforms #w# into #w#w# with the head ending on the new trailing #.',
    machine: {
      nodes: [
        { id: 'c1', label: 'L_#', x: 85, y: 95, start: true },
        { id: 'c2', label: 'R', x: 195, y: 95 },
        { id: 'c3', label: '# R_#^2 σ L_#^2 σ', x: 405, y: 95, variant: 'marker' },
        { id: 'c4', label: 'R_#', x: 195, y: 185, variant: 'halt' }
      ],
      edges: [
        { from: 'c1', to: 'c2', on: '', label: '' },
        { from: 'c2', to: 'c3', on: 'OTHER', label: 'σ ≠ #' },
        { from: 'c3', to: 'c2', on: '', label: '', route: 'top', channelY: 36, color: 'amber' },
        { from: 'c2', to: 'c4', on: ['#'], label: '#', color: 'emerald' }
      ]
    }
  }
];

export interface PlaygroundTemplate {
  name: string;
  input: string;
  tests: { input: string; expected: string }[];
  dsl: string;
}

export const PLAYGROUND_TEMPLATES: Record<string, PlaygroundTemplate> = {
  ancmbn: {
    name: 'Compact Outside-In: a^n c^m b^n',
    input: 'aacbb',
    tests: [
      { input: 'aacbb', expected: 'Y' },
      { input: 'ccc', expected: 'Y' },
      { input: '', expected: 'Y' },
      { input: 'aacbbcc', expected: 'N' },
      { input: 'abb', expected: 'N' }
    ],
    dsl: `> s0: L @95,120
mB: X L_# @265,120
rA: R @435,120
mA: X R_# @605,120
vC: L @95,290
acc: R_# E (Y) R @305,290
rejS: R_# E (N) R @535,290
rejH: E (N) R @745,290

s0 --(X)--> s0
s0 --(b)--> mB
s0 --(c)--> vC
s0 --(#)--> acc
s0 --(a)--> rejS
mB --> rA
rA --(X)--> rA
rA --(a)--> mA
rA --(b, c)--> rejS
rA --(#)--> rejH
mA --> s0
vC --(c, X)--> vC
vC --(#)--> acc
vC --(a, b)--> rejS`
  },
  anbncn: {
    name: 'Compact Outside-In: a^n b^n c^n',
    input: 'aabbcc',
    tests: [
      { input: 'abc', expected: 'Y' },
      { input: 'aabbcc', expected: 'Y' },
      { input: '', expected: 'Y' },
      { input: 'abcc', expected: 'N' },
      { input: 'aabbc', expected: 'N' }
    ],
    dsl: `> s0: L @75,120
mC: X L_# @205,120
rA: R @335,120
mA: X @465,120
rB: R @595,120
mB: Y R_# @735,120
acc: R_# E (Y) R @165,295
rejS: R_# E (N) R @455,295
rejH: E (N) R @715,295

s0 --(X, Y)--> s0
s0 --(c)--> mC
s0 --(#)--> acc
s0 --(a, b)--> rejS
mC --> rA
rA --(X)--> rA
rA --(a)--> mA
rA --(b, c, Y)--> rejS
rA --(#)--> rejH
mA --> rB
rB --(a, Y)--> rB
rB --(b)--> mB
rB --(c, X)--> rejS
rB --(#)--> rejH
mB --> s0`
  },
  reverse: {
    name: 'Reverse String: w → w^R',
    input: 'abc',
    tests: [
      { input: 'abc', expected: 'cba' },
      { input: 'aab', expected: 'baa' },
      { input: 'abba', expected: 'abba' },
      { input: '', expected: '' }
    ],
    dsl: `> s0: L @90,170
wA: # R_#^2 a S_L L_# @350,75
wB: # R_#^2 b S_L L_# @350,170
wC: # R_#^2 c S_L L_# @350,265
done: R R_# S_L @90,330

s0 --(a)--> wA
s0 --(b)--> wB
s0 --(c)--> wC
s0 --(#)--> done
wA --> s0
wB --> s0
wC --> s0`
  },
  palindrome: {
    name: 'Zero-Marker Palindromes (w = w^R)',
    input: 'abba',
    tests: [
      { input: 'abba', expected: 'Y' },
      { input: 'aba', expected: 'Y' },
      { input: 'a', expected: 'Y' },
      { input: '', expected: 'Y' },
      { input: 'ab', expected: 'N' },
      { input: 'aabb', expected: 'N' }
    ],
    dsl: `> s0: L @85,175
mA: # L_# R @270,80
mB: # L_# R @270,270
clr: # R_# S_L @470,175
accO: (Y) R @655,175
accE: R (Y) R @85,370
rejS: R_# E (N) R @470,370

s0 --(a)--> mA
s0 --(b)--> mB
s0 --(#)--> accE
s0 --(c)--> rejS
mA --(a)--> clr
mA --(#)--> accO
mA --(b, c)--> rejS
mB --(b)--> clr
mB --(#)--> accO
mB --(a, c)--> rejS
clr --> s0`
  },
  blank: {
    name: 'Blank Canvas',
    input: 'ab',
    tests: [],
    dsl: ''
  }
};
