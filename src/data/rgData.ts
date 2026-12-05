import type { RGExample } from '../types/grammar';

export const RG_EXAMPLES: RGExample[] = [
  {
    id: 'end_aa',
    diff: 'easy',
    title: '1. Ends with "aa": (a+b)*aa',
    walkthrough:
      '<strong>How to construct:</strong> Loop freely on <span class="mono text-amberx">S -> aS | bS</span> to generate any prefix, then terminate with <span class="mono text-amberx">S -> aa</span>.',
    sigma: '{a, b}',
    v: 'Σ ∪ {S}',
    rules: ['S -> aS', 'S -> bS', 'S -> aa'],
    svg: `<line x1="80" y1="110" x2="155" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><path d="M 168 88 C 152 45, 208 45, 192 88" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="180" y="52" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a, b</text><line x1="202" y1="110" x2="415" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="308" y="98" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">aa</text><g id="rgx-S" transform="translate(180,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">S</text></g><g id="rgx-f" transform="translate(440,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="14" class="mono">f</text></g>`,
    derivs: {
      baa: [
        { s: 'S', n: 'S', r: -1, d: 'Start at S.' },
        { s: 'bS', n: 'S', r: 1, d: 'Loop b.' },
        { s: 'baa', n: 'f', r: 2, d: 'Terminate with aa ✓' }
      ],
      aa: [
        { s: 'S', n: 'S', r: -1, d: 'Start at S.' },
        { s: 'aa', n: 'f', r: 2, d: 'Terminate immediately with aa ✓' }
      ]
    }
  },
  {
    id: 'start_aa',
    diff: 'easy',
    title: '2. Starts with "aa": aa(a+b)*',
    walkthrough:
      '<strong>How to construct:</strong> Emit the required prefix <span class="mono text-amberx">S -> aaT</span>, then let T loop on <span class="mono text-amberx">aT | bT</span> and stop with <span class="mono text-amberx">T -> e</span>.',
    sigma: '{a, b}',
    v: 'Σ ∪ {S, T}',
    rules: ['S -> aaT', 'T -> aT', 'T -> bT', 'T -> e'],
    svg: `<line x1="40" y1="110" x2="95" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><line x1="142" y1="110" x2="295" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="218" y="98" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">aa</text><path d="M 308 88 C 292 45, 348 45, 332 88" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="320" y="52" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a, b</text><line x1="342" y1="110" x2="495" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="418" y="98" text-anchor="middle" fill="var(--svg-cyan)" font-size="12" class="mono font-bold">e</text><g id="rgx-S" transform="translate(120,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">S</text></g><g id="rgx-T" transform="translate(320,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">T</text></g><g id="rgx-f" transform="translate(520,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="14" class="mono">f</text></g>`,
    derivs: {
      aab: [
        { s: 'S', n: 'S', r: -1, d: 'Start.' },
        { s: 'aaT', n: 'T', r: 0, d: 'Emit prefix aa.' },
        { s: 'aabT', n: 'T', r: 2, d: 'Loop b.' },
        { s: 'aab', n: 'f', r: 3, d: 'End T -> e ✓' }
      ]
    }
  },
  {
    id: 'contains_ab',
    diff: 'easy',
    title: '3. Contains "ab": (a+b)*ab(a+b)*',
    walkthrough:
      '<strong>How to construct:</strong> Loop in S for any prefix, jump to T on <span class="mono text-amberx">S -> abT</span>, then loop in T for any suffix and stop with <span class="mono text-amberx">T -> e</span>.',
    sigma: '{a, b}',
    v: 'Σ ∪ {S, T}',
    rules: ['S -> aS', 'S -> bS', 'S -> abT', 'T -> aT', 'T -> bT', 'T -> e'],
    svg: `<line x1="40" y1="110" x2="95" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><path d="M 108 88 C 92 45, 148 45, 132 88" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="120" y="52" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a, b</text><line x1="142" y1="110" x2="295" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="218" y="98" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">ab</text><path d="M 308 88 C 292 45, 348 45, 332 88" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="320" y="52" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a, b</text><line x1="342" y1="110" x2="495" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="418" y="98" text-anchor="middle" fill="var(--svg-cyan)" font-size="12" class="mono font-bold">e</text><g id="rgx-S" transform="translate(120,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">S</text></g><g id="rgx-T" transform="translate(320,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">T</text></g><g id="rgx-f" transform="translate(520,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="14" class="mono">f</text></g>`,
    derivs: {
      baba: [
        { s: 'S', n: 'S', r: -1, d: 'Start.' },
        { s: 'bS', n: 'S', r: 1, d: 'Prefix b.' },
        { s: 'babT', n: 'T', r: 2, d: 'Emit ab, move to T.' },
        { s: 'babaT', n: 'T', r: 3, d: 'Suffix a.' },
        { s: 'baba', n: 'f', r: 5, d: 'T -> e ✓' }
      ]
    }
  },
  {
    id: 'rg_ab',
    diff: 'easy',
    title: '4. L(a* b*) as Regular Grammar',
    walkthrough:
      '<strong>CFG vs RG Callout:</strong> In a CFG you can write <span class="mono text-rosex">S -> AB</span> (NOT regular because 2 non-terminals!). In a <strong>Regular Grammar</strong>, loop a\'s in S and switch to B with <span class="mono text-amberx">S -> B</span>.',
    sigma: '{a, b}',
    v: 'Σ ∪ {S, B}',
    rules: ['S -> aS', 'S -> B', 'B -> bB', 'B -> e'],
    svg: `<line x1="40" y1="110" x2="95" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><path d="M 108 88 C 92 45, 148 45, 132 88" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="120" y="52" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a</text><line x1="142" y1="110" x2="295" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="218" y="98" text-anchor="middle" fill="var(--svg-cyan)" font-size="12" class="mono font-bold">e</text><path d="M 308 88 C 292 45, 348 45, 332 88" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="320" y="52" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">b</text><line x1="342" y1="110" x2="495" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="418" y="98" text-anchor="middle" fill="var(--svg-cyan)" font-size="12" class="mono font-bold">e</text><g id="rgx-S" transform="translate(120,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">S</text></g><g id="rgx-B" transform="translate(320,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">B</text></g><g id="rgx-f" transform="translate(520,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="14" class="mono">f</text></g>`,
    derivs: {
      aab: [
        { s: 'S', n: 'S', r: -1, d: 'Start.' },
        { s: 'aS', n: 'S', r: 0, d: '1st a.' },
        { s: 'aaS', n: 'S', r: 0, d: '2nd a.' },
        { s: 'aaB', n: 'B', r: 1, d: 'Switch to B.' },
        { s: 'aabB', n: 'B', r: 2, d: '1 b.' },
        { s: 'aab', n: 'f', r: 3, d: 'B -> e ✓' }
      ]
    }
  },
  {
    id: 'board_b',
    diff: 'medium',
    title: '5. Board (b): aaa((aa+bb)*aba + bab(aa+bb)*)',
    walkthrough:
      '<strong>Exact Whiteboard Solution:</strong> Emit <span class="mono text-amberx">S -> aaaT</span>, branch <span class="mono text-amberx">T -> eA | B</span>, loop <span class="mono text-amberx">aa, bb</span> on A and C.',
    sigma: '{a, b}',
    v: 'Σ ∪ {S, T, A, B, C, f}',
    rules: ['S -> aaaT', 'T -> eA', 'T -> B', 'A -> aaA', 'A -> bbA', 'A -> abaf', 'f -> e', 'B -> babC', 'C -> aaC', 'C -> bbC', 'C -> e'],
    svg: `<line x1="12" y1="110" x2="48" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><line x1="94" y1="110" x2="178" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="136" y="100" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">aaa</text><path d="M 218 94 Q 258 58 312 56" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="256" y="64" text-anchor="middle" fill="var(--svg-cyan)" font-size="12" class="mono font-bold">e</text><path d="M 218 126 Q 258 162 312 164" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="256" y="168" text-anchor="middle" fill="var(--svg-cyan)" font-size="12" class="mono font-bold">e</text><path d="M 322 36 C 308 4, 362 4, 348 36" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="335" y="13" text-anchor="middle" fill="var(--svg-label-text)" font-size="11" class="mono">aa, bb</text><path d="M 358 56 Q 465 56 562 98" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="465" y="62" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">aba</text><line x1="358" y1="164" x2="442" y2="164" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="400" y="154" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">bab</text><path d="M 452 184 C 438 216, 492 216, 478 184" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="465" y="216" text-anchor="middle" fill="var(--svg-label-text)" font-size="11" class="mono">aa, bb</text><path d="M 488 158 Q 538 146 566 126" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="538" y="154" text-anchor="middle" fill="var(--svg-cyan)" font-size="12" class="mono font-bold">e</text><g id="rgx-S" transform="translate(72,110)"><circle r="21" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">S</text></g><g id="rgx-T" transform="translate(200,110)"><circle r="21" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">T</text></g><g id="rgx-A" transform="translate(335,56)"><circle r="21" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">A</text></g><g id="rgx-B" transform="translate(335,164)"><circle r="21" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">B</text></g><g id="rgx-C" transform="translate(465,164)"><circle r="21" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">C</text></g><g id="rgx-f" transform="translate(585,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="14" class="mono">f</text></g>`,
    derivs: {
      aaabbaba: [
        { s: 'S', n: 'S', r: -1, d: 'Start.' },
        { s: 'aaaT', n: 'T', r: 0, d: 'Prefix aaa.' },
        { s: 'aaaA', n: 'A', r: 1, d: 'Upper branch.' },
        { s: 'aaabbA', n: 'A', r: 4, d: 'Loop bb.' },
        { s: 'aaabbabaf', n: 'f', r: 5, d: 'Emit aba.' },
        { s: 'aaabbaba', n: 'f', r: 6, d: 'f -> e ✓' }
      ],
      aaababaa: [
        { s: 'S', n: 'S', r: -1, d: 'Start.' },
        { s: 'aaaT', n: 'T', r: 0, d: 'Prefix aaa.' },
        { s: 'aaaB', n: 'B', r: 2, d: 'Lower branch.' },
        { s: 'aaababC', n: 'C', r: 7, d: 'Emit bab.' },
        { s: 'aaababaaC', n: 'C', r: 8, d: 'Loop aa.' },
        { s: 'aaababaa', n: 'f', r: 10, d: 'C -> e ✓' }
      ]
    }
  },
  {
    id: 'even_a',
    diff: 'medium',
    title: '6. Even number of a\'s on {a, b}*',
    walkthrough:
      '<strong>How to construct:</strong> Use 2 parity states: <span class="mono text-mint">S</span> (even a\'s — can terminate with <span class="mono">e</span>) and <span class="mono text-amberx">A</span> (odd a\'s). Reading <span class="mono">a</span> toggles S ↔ A; reading <span class="mono">b</span> loops.',
    sigma: '{a, b}',
    v: 'Σ ∪ {S, A}',
    rules: ['S -> bS', 'S -> aA', 'S -> e', 'A -> bA', 'A -> aS'],
    svg: `<line x1="80" y1="110" x2="155" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><path d="M 168 88 C 152 45, 208 45, 192 88" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="180" y="52" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">b</text><path d="M 202 98 Q 310 68 418 98" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="310" y="75" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a</text><path d="M 418 122 Q 310 152 202 122" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="310" y="152" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a</text><path d="M 428 88 C 412 45, 468 45, 452 88" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="440" y="52" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">b</text><g id="rgx-S" transform="translate(180,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="14" class="mono">S</text></g><g id="rgx-A" transform="translate(440,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">A</text></g>`,
    derivs: {
      aba: [
        { s: 'S', n: 'S', r: -1, d: 'Start (0 a\'s = even).' },
        { s: 'aA', n: 'A', r: 1, d: '1 a (odd).' },
        { s: 'abA', n: 'A', r: 3, d: 'b keeps odd.' },
        { s: 'abaS', n: 'S', r: 4, d: '2 a\'s (even).' },
        { s: 'aba', n: 'S', r: 2, d: 'S -> e ✓' }
      ]
    }
  },
  {
    id: 'odd_len',
    diff: 'medium',
    title: '7. Odd length strings on {a, b}*',
    walkthrough:
      '<strong>How to construct:</strong> Toggle between <span class="mono">S</span> (even length so far) and <span class="mono text-mint">O</span> (odd length so far) on EVERY symbol <span class="mono">a</span> or <span class="mono">b</span>. Only <span class="mono">O -> e</span> can terminate.',
    sigma: '{a, b}',
    v: 'Σ ∪ {S, O}',
    rules: ['S -> aO', 'S -> bO', 'O -> aS', 'O -> bS', 'O -> e'],
    svg: `<line x1="80" y1="110" x2="155" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><path d="M 202 98 Q 310 68 418 98" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="310" y="75" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a, b</text><path d="M 418 122 Q 310 152 202 122" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="310" y="152" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a, b</text><g id="rgx-S" transform="translate(180,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">S</text></g><g id="rgx-O" transform="translate(440,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="14" class="mono">O</text></g>`,
    derivs: {
      aba: [
        { s: 'S', n: 'S', r: -1, d: 'Len 0.' },
        { s: 'aO', n: 'O', r: 0, d: 'Len 1.' },
        { s: 'abS', n: 'S', r: 3, d: 'Len 2.' },
        { s: 'abaO', n: 'O', r: 0, d: 'Len 3.' },
        { s: 'aba', n: 'O', r: 4, d: 'O -> e ✓' }
      ]
    }
  },
  {
    id: 'no_bb',
    diff: 'medium',
    title: '8. Does NOT contain "bb"',
    walkthrough:
      '<strong>How to construct:</strong> <span class="mono text-mint">S</span> = safe (last char not b), <span class="mono text-amberx">B</span> = just saw one b. From B, you can ONLY emit <span class="mono">a</span> (returning to S) or stop (<span class="mono">e</span>) — never another <span class="mono">b</span>!',
    sigma: '{a, b}',
    v: 'Σ ∪ {S, B}',
    rules: ['S -> aS', 'S -> bB', 'S -> e', 'B -> aS', 'B -> e'],
    svg: `<line x1="80" y1="110" x2="155" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><path d="M 168 88 C 152 45, 208 45, 192 88" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="180" y="52" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a</text><path d="M 202 98 Q 310 68 418 98" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="310" y="75" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">b</text><path d="M 418 122 Q 310 152 202 122" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="310" y="152" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a</text><g id="rgx-S" transform="translate(180,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="14" class="mono">S</text></g><g id="rgx-B" transform="translate(440,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="14" class="mono">B</text></g>`,
    derivs: {
      baba: [
        { s: 'S', n: 'S', r: -1, d: 'Start.' },
        { s: 'bB', n: 'B', r: 1, d: 'Saw b.' },
        { s: 'baS', n: 'S', r: 3, d: 'Reset on a.' },
        { s: 'babB', n: 'B', r: 1, d: 'Saw b.' },
        { s: 'babaS', n: 'S', r: 3, d: 'Reset on a.' },
        { s: 'baba', n: 'S', r: 2, d: 'S -> e ✓' }
      ]
    }
  },
  {
    id: 'no_abb',
    diff: 'hard',
    title: '9. Does NOT contain "abb" (Board d/e)',
    walkthrough:
      '<strong>How to construct:</strong> Track prefix of <span class="mono">abb</span>: <span class="mono">q0</span> (none), <span class="mono">q1</span> (saw a), <span class="mono">q2</span> (saw ab), <span class="mono text-rosex">q3</span> (trap — no <span class="mono">-> e</span> rule!).',
    sigma: '{a, b}',
    v: 'Σ ∪ {q0, q1, q2, q3}',
    rules: ['q0 -> bq0', 'q0 -> aq1', 'q0 -> e', 'q1 -> aq1', 'q1 -> bq2', 'q1 -> e', 'q2 -> aq1', 'q2 -> bq3', 'q2 -> e', 'q3 -> aq3', 'q3 -> bq3'],
    svg: `<line x1="15" y1="110" x2="52" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><path d="M 64 88 C 50 53, 102 53, 88 88" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="76" y="56" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">b</text><line x1="100" y1="110" x2="196" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="148" y="100" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a</text><path d="M 208 88 C 194 53, 246 53, 232 88" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="220" y="56" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a</text><line x1="244" y1="110" x2="340" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="292" y="100" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">b</text><path d="M 352 130 Q 292 185 232 130" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="292" y="175" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a</text><line x1="388" y1="110" x2="484" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="436" y="100" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">b</text><path d="M 496 88 C 482 53, 534 53, 520 88" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="508" y="56" text-anchor="middle" fill="var(--svg-reject-text)" font-size="12" class="mono">a, b</text><g id="rgx-q0" transform="translate(76,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="12" class="mono">q0</text></g><g id="rgx-q1" transform="translate(220,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="12" class="mono">q1</text></g><g id="rgx-q2" transform="translate(364,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="12" class="mono">q2</text></g><g id="rgx-q3" transform="translate(508,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-reject-stroke)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-reject-text)" font-size="12" class="mono">q3</text></g>`,
    derivs: {
      aba: [
        { s: 'q0', n: 'q0', r: -1, d: 'Start.' },
        { s: 'aq1', n: 'q1', r: 1, d: 'Saw a.' },
        { s: 'abq2', n: 'q2', r: 4, d: 'Saw ab.' },
        { s: 'abaq1', n: 'q1', r: 6, d: 'Back to q1 on a.' },
        { s: 'aba', n: 'q1', r: 5, d: 'q1 -> e ✓' }
      ]
    }
  },
  {
    id: 'same_ends',
    diff: 'hard',
    title: '10. Starts and ends with same symbol on {a, b}+',
    walkthrough:
      '<strong>How to construct:</strong> Handle length-1 strings (<span class="mono text-amberx">S -> a | b</span>). For length ≥ 2, branch <span class="mono text-amberx">S -> aA</span> (must end in a) or <span class="mono text-amberx">S -> bB</span> (must end in b).',
    sigma: '{a, b}',
    v: 'Σ ∪ {S, A, B}',
    rules: ['S -> a', 'S -> b', 'S -> aA', 'S -> bB', 'A -> aA', 'A -> bA', 'A -> a', 'B -> aB', 'B -> bB', 'B -> b'],
    svg: `<line x1="20" y1="110" x2="66" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><path d="M 108 94 Q 180 56 266 56" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="180" y="64" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a</text><path d="M 108 126 Q 180 164 266 164" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="180" y="168" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">b</text><path d="M 278 36 C 264 4, 316 4, 302 36" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="290" y="13" text-anchor="middle" fill="var(--svg-label-text)" font-size="11" class="mono">a, b</text><path d="M 278 184 C 264 216, 316 216, 302 184" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="290" y="216" text-anchor="middle" fill="var(--svg-label-text)" font-size="11" class="mono">a, b</text><path d="M 312 56 Q 410 56 480 96" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="400" y="62" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a</text><path d="M 312 164 Q 410 164 480 124" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="400" y="168" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">b</text><g id="rgx-S" transform="translate(90,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">S</text></g><g id="rgx-A" transform="translate(290,56)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">A</text></g><g id="rgx-B" transform="translate(290,164)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">B</text></g><g id="rgx-f" transform="translate(505,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="14" class="mono">f</text></g>`,
    derivs: {
      abba: [
        { s: 'S', n: 'S', r: -1, d: 'Start.' },
        { s: 'aA', n: 'A', r: 2, d: 'Starts with a.' },
        { s: 'abA', n: 'A', r: 5, d: 'Middle b.' },
        { s: 'abbA', n: 'A', r: 5, d: 'Middle b.' },
        { s: 'abba', n: 'f', r: 6, d: 'Ends with a ✓' }
      ]
    }
  },
  {
    id: 'even_a_odd_b',
    diff: 'hard',
    title: '11. Even a\'s AND Odd b\'s (4-State Product)',
    walkthrough:
      '<strong>How to construct:</strong> Track both parities simultaneously: <span class="mono">EE</span> (start), <span class="mono text-mint">EO</span> (accepting: <span class="mono">EO -> e</span>), <span class="mono">OE</span>, <span class="mono">OO</span>.',
    sigma: '{a, b}',
    v: 'Σ ∪ {EE, EO, OE, OO}',
    rules: ['EE -> aOE', 'EE -> bEO', 'EO -> aOO', 'EO -> bEE', 'EO -> e', 'OE -> aEE', 'OE -> bOO', 'OO -> aEO', 'OO -> bOE'],
    svg: `<line x1="120" y1="60" x2="176" y2="60" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><line x1="224" y1="54" x2="416" y2="54" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><line x1="416" y1="66" x2="224" y2="66" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="320" y="45" text-anchor="middle" fill="var(--svg-label-text)" font-size="11" class="mono">b</text><line x1="224" y1="154" x2="416" y2="154" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><line x1="416" y1="166" x2="224" y2="166" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="320" y="182" text-anchor="middle" fill="var(--svg-label-text)" font-size="11" class="mono">b</text><line x1="194" y1="84" x2="194" y2="136" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><line x1="206" y1="136" x2="206" y2="84" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="178" y="114" text-anchor="middle" fill="var(--svg-label-text)" font-size="11" class="mono">a</text><line x1="434" y1="84" x2="434" y2="136" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><line x1="446" y1="136" x2="446" y2="84" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="462" y="114" text-anchor="middle" fill="var(--svg-label-text)" font-size="11" class="mono">a</text><g id="rgx-EE" transform="translate(200,60)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="12" class="mono">EE</text></g><g id="rgx-EO" transform="translate(440,60)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="12" class="mono">EO</text></g><g id="rgx-OE" transform="translate(200,160)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="12" class="mono">OE</text></g><g id="rgx-OO" transform="translate(440,160)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="12" class="mono">OO</text></g>`,
    derivs: {
      aba: [
        { s: 'EE', n: 'EE', r: -1, d: 'Start (0a, 0b).' },
        { s: 'aOE', n: 'OE', r: 0, d: '1a, 0b.' },
        { s: 'abOO', n: 'OO', r: 6, d: '1a, 1b.' },
        { s: 'abaEO', n: 'EO', r: 7, d: '2a, 1b (Accept!).' },
        { s: 'aba', n: 'EO', r: 4, d: 'EO -> e ✓' }
      ]
    }
  },
  {
    id: 'ab_ba_a',
    diff: 'hard',
    title: '12. ((ab)* + (ba)*)a',
    walkthrough:
      '<strong>How to construct:</strong> Branch from S into <span class="mono text-amberx">A</span> (loops <span class="mono">abA</span>) or <span class="mono text-amberx">B</span> (loops <span class="mono">baB</span>). Both terminate by emitting the required suffix <span class="mono text-mint">a</span>.',
    sigma: '{a, b}',
    v: 'Σ ∪ {S, A, B}',
    rules: ['S -> A', 'S -> B', 'A -> abA', 'A -> a', 'B -> baB', 'B -> a'],
    svg: `<line x1="20" y1="110" x2="66" y2="110" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><path d="M 108 94 Q 180 56 266 56" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="180" y="64" text-anchor="middle" fill="var(--svg-cyan)" font-size="12" class="mono font-bold">e</text><path d="M 108 126 Q 180 164 266 164" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="180" y="168" text-anchor="middle" fill="var(--svg-cyan)" font-size="12" class="mono font-bold">e</text><path d="M 278 36 C 264 4, 316 4, 302 36" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="290" y="13" text-anchor="middle" fill="var(--svg-label-text)" font-size="11" class="mono">ab</text><path d="M 278 184 C 264 216, 316 216, 302 184" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="290" y="216" text-anchor="middle" fill="var(--svg-label-text)" font-size="11" class="mono">ba</text><path d="M 312 56 Q 410 56 480 96" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="400" y="62" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a</text><path d="M 312 164 Q 410 164 480 124" fill="none" stroke="var(--svg-edge-def)" stroke-width="2" marker-end="url(#arr-def)"/><text x="400" y="168" text-anchor="middle" fill="var(--svg-label-text)" font-size="12" class="mono">a</text><g id="rgx-S" transform="translate(90,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">S</text></g><g id="rgx-A" transform="translate(290,56)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">A</text></g><g id="rgx-B" transform="translate(290,164)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-edge-def)" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--svg-node-text)" font-size="14" class="mono">B</text></g><g id="rgx-f" transform="translate(505,110)"><circle r="22" fill="var(--svg-node-fill)" stroke="var(--svg-accept-stroke)" stroke-width="2"/><circle r="17" fill="none" stroke="var(--svg-accept-stroke)" stroke-width="1.5"/><text y="5" text-anchor="middle" fill="var(--svg-accept-text)" font-size="14" class="mono">f</text></g>`,
    derivs: {
      ababa: [
        { s: 'S', n: 'S', r: -1, d: 'Start.' },
        { s: 'A', n: 'A', r: 0, d: 'Choose (ab)* branch.' },
        { s: 'abA', n: 'A', r: 2, d: '1st ab.' },
        { s: 'ababA', n: 'A', r: 2, d: '2nd ab.' },
        { s: 'ababa', n: 'f', r: 3, d: 'End with a ✓' }
      ],
      baa: [
        { s: 'S', n: 'S', r: -1, d: 'Start.' },
        { s: 'B', n: 'B', r: 1, d: 'Choose (ba)* branch.' },
        { s: 'baB', n: 'B', r: 4, d: '1st ba.' },
        { s: 'baa', n: 'f', r: 5, d: 'End with a ✓' }
      ]
    }
  }
];
