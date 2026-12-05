import type { Difficulty, TopicId } from './common';

export interface ConversionProblem {
  label: string;
  desc: string;
  expected: string[];
  svg?: string;
  rgHtml?: string;
}

export interface TraceCompletionRow {
  state: string;
  input: string;
  stack: string;
  trans: string;
  blanks: ('state' | 'input' | 'stack' | 'trans')[];
}

export interface TraceCompletionProblem {
  ref: string;
  rows: TraceCompletionRow[];
}

export interface QuizQuestion {
  topic: TopicId;
  diff: Difficulty;
  q: string;
  opts: string[];
  ans: number;
  exp: string;
}

export interface FAPracticeProblem {
  diff: Difficulty;
  kind: 'regex' | 'dfa' | 'nfa';
  label: string;
  prompt: string;
  sigma: string[];
  pos: string[];
  neg: string[];
  hint: string;
  modelAnswer: string;
}

export interface TMPracticeProblem {
  diff: Difficulty;
  label: string;
  prompt: string;
  tests: { input: string; expected: string }[];
  hint: string;
  modelDsl: string;
}
