import type { ConversionProblem, TraceCompletionProblem } from '../types/practice';

export interface ConvPdaStep {
  s: string;
  i: string;
  st: string;
  t: string;
  a: string;
}

export const CONV_PDA_TRACE: ConvPdaStep[] = [
  { s: 's', i: 'aabb', st: 'e', t: '—', a: 'Start' },
  { s: 'f', i: 'aabb', st: 'S', t: '1', a: 'Push S, move to f' },
  { s: 'f', i: 'aabb', st: 'aSb', t: '2', a: 'Replace S with aSb' },
  { s: 'f', i: 'abb', st: 'Sb', t: '4', a: 'Match & pop a' },
  { s: 'f', i: 'abb', st: 'aSbb', t: '2', a: 'Replace S with aSb' },
  { s: 'f', i: 'bb', st: 'Sbb', t: '4', a: 'Match & pop a' },
  { s: 'f', i: 'bb', st: 'bb', t: '3', a: 'Replace S with e' },
  { s: 'f', i: 'b', st: 'b', t: '5', a: 'Match & pop b' },
  { s: 'f', i: 'e', st: 'e', t: '5', a: 'aabb accepted ✓' }
];

export const TRACE_COMP_DATA: Record<string, TraceCompletionProblem> = {
  aabb: {
    ref: 'a^n b^n PDA Δ: 1:((s,a,e),(s,a)) | 2:((s,e,e),(f,e)) | 3:((f,b,a),(f,e))',
    rows: [
      { state: 's', input: 'aabb', stack: 'e', trans: '—', blanks: [] },
      { state: 's', input: 'abb', stack: 'a', trans: '1', blanks: ['stack', 'trans'] },
      { state: 's', input: 'bb', stack: 'aa', trans: '1', blanks: ['input', 'stack'] },
      { state: 'f', input: 'bb', stack: 'aa', trans: '2', blanks: ['state', 'trans'] },
      { state: 'f', input: 'b', stack: 'a', trans: '3', blanks: ['stack', 'trans'] },
      { state: 'f', input: 'e', stack: 'e', trans: '3', blanks: ['input', 'stack'] }
    ]
  },
  aabbbb: {
    ref: 'a^n b^(2n) PDA Δ: 1:((s,a,e),(s,aa)) | 2:((s,e,e),(f,e)) | 3:((f,b,a),(f,e))',
    rows: [
      { state: 's', input: 'aabbbb', stack: 'e', trans: '—', blanks: [] },
      { state: 's', input: 'abbbb', stack: 'aa', trans: '1', blanks: ['stack', 'trans'] },
      { state: 's', input: 'bbbb', stack: 'aaaa', trans: '1', blanks: ['input', 'stack'] },
      { state: 'f', input: 'bbbb', stack: 'aaaa', trans: '2', blanks: ['state', 'trans'] },
      { state: 'f', input: 'bbb', stack: 'aaa', trans: '3', blanks: ['stack'] },
      { state: 'f', input: 'bb', stack: 'aa', trans: '3', blanks: ['input', 'stack'] },
      { state: 'f', input: 'b', stack: 'a', trans: '3', blanks: ['stack', 'trans'] },
      { state: 'f', input: 'e', stack: 'e', trans: '3', blanks: ['input', 'stack'] }
    ]
  }
};

export const CONVERSION_PROBLEMS: Record<string, ConversionProblem> = {
  contains_ab: {
    label: 'DFA → RG: Strings containing "ab"',
    desc: 'Convert this 3-state DFA (F = {q2}) to a Regular Grammar (write all rules in R).',
    expected: ['q0->aq1', 'q0->bq0', 'q1->aq1', 'q1->bq2', 'q2->aq2', 'q2->bq2', 'q2->e'],
    svg: `<line x1="15" y1="105" x2="54" y2="105" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><path d="M 68 83 C 52 45, 108 45, 92 83" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="80" y="50" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">b</text><line x1="102" y1="105" x2="222" y2="105" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="162" y="95" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a</text><path d="M 234 83 C 218 45, 274 45, 258 83" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="246" y="50" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a</text><line x1="268" y1="105" x2="388" y2="105" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="328" y="95" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">b</text><path d="M 400 83 C 384 45, 440 45, 424 83" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="412" y="50" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a, b</text><g transform="translate(80,105)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="13" class="mono">q0</text></g><g transform="translate(246,105)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="13" class="mono">q1</text></g><g transform="translate(412,105)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="13" class="mono">q2</text></g>`
  },
  rg2nfa: {
    label: 'RG → NFA: S -> aaT, T -> aT | bT | e',
    desc: 'Convert this Regular Grammar to NFA transitions Δ in (A, w, B) or (A, w, f) format.',
    rgHtml: '<div>G = (V, {a, b}, R, S)</div><div class="text-amberx">R = { S -&gt; aaT, T -&gt; aT, T -&gt; bT, T -&gt; e }</div>',
    expected: ['(S,aa,T)', '(T,a,T)', '(T,b,T)', '(T,e,f)']
  },
  cfg2pda: {
    label: 'CFG → PDA: S -> aSb | e',
    desc: 'Convert CFG S -> aSb | e into Lewis & Papadimitriou PDA transitions Δ.',
    rgHtml: '<div>G = ({S, a, b}, {a, b}, { S -&gt; aSb, S -&gt; e }, S)</div>',
    expected: ['((s,e,e),(f,S))', '((f,e,S),(f,aSb))', '((f,e,S),(f,e))', '((f,a,a),(f,e))', '((f,b,b),(f,e))']
  },
  div3: {
    label: 'DFA → RG: Binary divisible by 3 (Σ = {0, 1})',
    desc: 'Convert this 3-state DFA (F = {q0}) to a Regular Grammar.',
    expected: ['q0->0q0', 'q0->1q1', 'q0->e', 'q1->0q2', 'q1->1q0', 'q2->0q1', 'q2->1q2'],
    svg: `<line x1="15" y1="105" x2="54" y2="105" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><path d="M 68 83 C 52 45, 108 45, 92 83" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="80" y="50" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">0</text><path d="M 102 95 Q 163 72 224 95" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="163" y="78" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">1</text><path d="M 224 115 Q 163 138 102 115" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="163" y="142" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">1</text><path d="M 268 95 Q 329 72 390 95" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="329" y="78" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">0</text><path d="M 390 115 Q 329 138 268 115" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="329" y="142" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">0</text><path d="M 400 83 C 384 45, 440 45, 424 83" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="412" y="50" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">1</text><g transform="translate(80,105)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="13" class="mono">q0</text></g><g transform="translate(246,105)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="13" class="mono">q1</text></g><g transform="translate(412,105)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="13" class="mono">q2</text></g>`
  }
};
