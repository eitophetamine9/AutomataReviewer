import type { Difficulty } from '../types/common';

export function normEpsilon(str: string): string {
  return str.replace(/ε|λ/g, 'e');
}

export function diffBadgeClass(diff: Difficulty): string {
  if (diff === 'easy') return 'bg-mint/15 text-mint border-mint/50';
  if (diff === 'medium') return 'bg-amberx/15 text-amberx border-amberx/50';
  return 'bg-rosex/15 text-rosex border-rosex/50';
}

export function diffTextClass(diff: Difficulty): string {
  if (diff === 'easy') return 'text-mint';
  if (diff === 'medium') return 'text-amberx';
  return 'text-rosex';
}
