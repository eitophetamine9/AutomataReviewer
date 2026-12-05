import type { Difficulty } from './common';

export interface PDADeltaRule {
  num: number;
  text: string;
  note: string;
}

export interface PDATraceStep {
  state: string;
  input: string;
  stack: string;
  trans: string;
  rem: string;
  accepted?: boolean;
  rejected?: boolean;
}

export interface PDAExample {
  diff: Difficulty;
  label: string;
  header: string;
  mental: string;
  deltas: PDADeltaRule[];
  traces: Record<string, PDATraceStep[]>;
}

export interface ParsedPDATransition {
  num: number;
  from: string;
  read: string;
  pop: string;
  to: string;
  push: string;
}

export interface PDAProblem {
  diff: Difficulty;
  label: string;
  prompt: string;
  k: string;
  sigma: string;
  gamma: string;
  f: string;
  pos: string[];
  neg: string[];
  hint: string;
  model: string;
}
