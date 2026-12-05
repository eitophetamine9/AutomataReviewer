export type TMCategoryId =
  | 'patterns'
  | 'regular'
  | 'cfg'
  | 'nonregular'
  | 'arithmetic'
  | 'boolean'
  | 'relational'
  | 'playground';

export type TMNodeVariant = 'default' | 'accept' | 'reject' | 'marker' | 'halt';
export type TMColor = 'sky' | 'amber' | 'emerald' | 'rose' | 'slate';

export interface TMNode {
  id: string;
  label: string;
  x: number;
  y: number;
  start?: boolean;
  variant?: TMNodeVariant;
}

export interface TMEdge {
  from: string;
  to: string;
  on: string | string[] | null;
  label: string;
  color?: TMColor;
  route?: 'self-top' | 'self-bottom' | 'top' | 'bottom' | 'curve-up' | 'curve-down';
  channelY?: number;
  curve?: number;
}

export interface TMPreset {
  label: string;
  value: string;
  expected: string;
}

export interface TMMachine {
  id?: string;
  category?: TMCategoryId;
  name?: string;
  desc?: string;
  strategy?: string;
  bugFix?: string;
  presets?: TMPreset[];
  nodes: TMNode[];
  edges: TMEdge[];
  customFuncs?: Record<string, string>;
}

export interface TMStep {
  stepNum: number;
  nodeId: string | null;
  edgeIdx?: number;
  action: string;
  edgeLabel: string;
  tape: string[];
  origin: number;
  head: number;
}

export interface TMTapeSummary {
  output: string;
  formatted: string;
  leftmostOk: boolean;
  firstNonBlank: number;
  lastNonBlank: number;
}

export interface TMSimResult {
  steps: TMStep[];
  halted: boolean;
  error: string | null;
  finalSummary: TMTapeSummary | null;
}

export interface PlaygroundTestCase {
  input: string;
  expected: string;
  status: 'pass' | 'fail' | null;
  actual: string | null;
}
