import type { TopicId } from '../types/common';
import { escapeHtml } from '../utils/dom';

export interface TopicMeta {
  id: TopicId;
  num: string;
  short: string;
  eyebrow: string;
  title: string;
  desc: string;
  reviewerStat: string;
  playgroundStat: string;
  quizStat: string;
}

export const TOPICS_META: TopicMeta[] = [
  {
    id: 'fa',
    num: '01',
    short: 'Regex / DFA / NFA',
    eyebrow: 'Regular Languages',
    title: 'Regex, DFA & NFA',
    desc: 'Thompson-NFA regex tester, q0–qn DFAs with trap & product patterns, and whiteboard multi-char + e NFAs.',
    reviewerStat: '9 DFAs · 7 NFAs',
    playgroundStat: 'FA Graph Studio',
    quizStat: '6 Labs · 5 Qs'
  },
  {
    id: 'rg',
    num: '02',
    short: 'Regular Grammars',
    eyebrow: 'Right-Linear',
    title: 'Regular Grammars',
    desc: 'Direct A → wB | w construction rules, valid vs. invalid checks, and 12 worked derivation examples.',
    reviewerStat: '12 Worked RGs',
    playgroundStat: 'RG Validator',
    quizStat: '6 Labs · 5 Qs'
  },
  {
    id: 'cfg',
    num: '03',
    short: 'CFG Construction',
    eyebrow: 'Context-Free',
    title: 'CFG Construction',
    desc: '5-Pattern Playbook covering nesting, inequalities, concatenation, and 15 worked step-by-step derivations.',
    reviewerStat: '15 Worked CFGs',
    playgroundStat: 'CFG Deriver',
    quizStat: '11 Labs · 5 Qs'
  },
  {
    id: 'pda',
    num: '04',
    short: 'PDA Construction',
    eyebrow: 'Stack Machine',
    title: 'PDA Construction',
    desc: 'Animated LIFO stack transitions, accept-by-empty-stack & state ∈ F traces across 13 worked examples.',
    reviewerStat: '13 Worked PDAs',
    playgroundStat: 'LIFO Stack Lab',
    quizStat: '8 Labs · 5 Qs'
  },
  {
    id: 'tm',
    num: '05',
    short: 'Turing Machines',
    eyebrow: 'Macro Notation',
    title: 'Turing Machines',
    desc: '50 verified CS313 machines across Regular, CFG, 3-Block Non-Regular, Arithmetic, Boolean, and Relational.',
    reviewerStat: '50 Verified TMs',
    playgroundStat: 'Macro Graph + Fn',
    quizStat: '6 Labs · 5 Qs'
  },
  {
    id: 'conv',
    num: '06',
    short: 'Conversions & Closure',
    eyebrow: 'Proofs & Trace',
    title: 'Conversions & Closure',
    desc: 'DFA ↔ RG, RG → NFA, CFG → PDA whiteboard traces, and CFL / Regular closure property proofs.',
    reviewerStat: '4 Conversions',
    playgroundStat: 'Live Converter',
    quizStat: '4 Labs · 5 Qs'
  }
];

export function renderTopicBarHtml(
  activeTopic: TopicId | 'all',
  dataAttr: string,
  includeAllLabel?: string
): string {
  return `
    <div class="p-2.5 rounded-2xl bg-surface border border-border flex items-center gap-1.5 overflow-x-auto">
      <span class="mono text-[10px] uppercase tracking-wider text-muted px-2 shrink-0">Topic:</span>
      ${TOPICS_META.map(t => {
        const active = t.id === activeTopic;
        return `<button ${dataAttr}="${t.id}" class="btn-press whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-mono border transition ${
          active
            ? 'bg-invertbg border-invertbg text-invertink font-bold'
            : 'bg-bg border-border text-muted hover:text-ink hover:border-ink/30'
        }">${escapeHtml(t.num)} · ${escapeHtml(t.short)}</button>`;
      }).join('')}
      ${
        includeAllLabel
          ? `<button ${dataAttr}="all" class="btn-press whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-mono border transition ${
              activeTopic === 'all'
                ? 'bg-cyanx/20 border-cyanx text-cyanx font-bold'
                : 'bg-bg border-border text-muted hover:text-ink hover:border-ink/30'
            }">${escapeHtml(includeAllLabel)}</button>`
          : ''
      }
    </div>
  `;
}
