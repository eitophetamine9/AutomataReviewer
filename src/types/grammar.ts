import type { Difficulty } from './common';

export interface PlaybookPattern {
  title: string;
  tag: string;
  template: string;
  why: string;
  example: string;
}

export interface CFGDerivStep {
  s: string;
  r: number;
  d: string;
}

export interface CFGExample {
  id: string;
  diff: Difficulty;
  title: string;
  pattern: string;
  walkthrough: string;
  sigma: string;
  v: string;
  rules: string[];
  derivs: Record<string, CFGDerivStep[]>;
}

export interface RGDerivStep {
  s: string;
  n: string;
  r: number;
  d: string;
}

export interface RGExample {
  id: string;
  diff: Difficulty;
  title: string;
  walkthrough: string;
  sigma: string;
  v: string;
  rules: string[];
  svg: string;
  derivs: Record<string, RGDerivStep[]>;
}

export interface GrammarProblem {
  diff: Difficulty;
  label: string;
  prompt: string;
  mode: 'cfg' | 'non-regular' | 'regular';
  sigma: string;
  pos: string[];
  neg: string[];
  hint: string;
  modelV: string;
  modelRules: string;
}
