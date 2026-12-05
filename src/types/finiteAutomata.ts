import type { Difficulty } from './common';

export interface RegexPatternItem {
  title: string;
  regex: string;
  desc: string;
  accepts: string[];
  rejects: string[];
}

export interface FAStateNode {
  id: string;
  x: number;
  y: number;
  start?: boolean;
  accept?: boolean;
  trap?: boolean;
}

export interface FATransitionEdge {
  from: string;
  to: string;
  label: string;
  symbols: string[];
  route?: 'self-top' | 'self-bottom' | 'curve-up' | 'curve-down';
  curve?: number;
}

export interface FAExample {
  id: string;
  kind: 'dfa' | 'nfa';
  diff: Difficulty;
  title: string;
  pattern: string;
  walkthrough: string;
  formal: {
    K: string;
    sigma: string;
    s: string;
    F: string;
  };
  states: FAStateNode[];
  transitions: FATransitionEdge[];
  presets: { label: string; value: string; expected: boolean }[];
}

export interface FASimStep {
  stepNum: number;
  consumed: string;
  remaining: string;
  activeStates: string[];
  symbolRead: string;
  explanation: string;
  accepted?: boolean;
  rejected?: boolean;
}
