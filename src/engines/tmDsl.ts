import type { TMColor, TMEdge, TMMachine, TMNode, TMNodeVariant } from '../types/turing';

export function inferNodeVariant(
  label: string,
  customFuncs: Record<string, string> = {}
): TMNodeVariant {
  const s = (label || '').trim();
  if (/\(Y\)/.test(s)) return 'accept';
  if (/\(N\)/.test(s)) return 'reject';
  if (/^[XYZ01#]\b/.test(s) || customFuncs[s]) return 'marker';
  return 'default';
}

export function parsePlaygroundDSL(dsl: string): { machine: TMMachine; errors: string[] } {
  const nodes: TMNode[] = [];
  const edges: TMEdge[] = [];
  const customFuncs: Record<string, string> = {};
  const errors: string[] = [];
  const lines = (dsl || '').split(/\r?\n/);

  lines.forEach((raw, idx) => {
    const line = raw.trim();
    if (!line || line.startsWith('//')) return;

    const fnMatch = line.match(/^fn\s+([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/);
    if (fnMatch) {
      customFuncs[fnMatch[1]] = fnMatch[2].trim();
      return;
    }

    const edgeMatch = line.match(
      /^([A-Za-z0-9_]+)\s*(?:-->|--\(([^)]*)\)-->)\s*([A-Za-z0-9_]+)$/
    );
    if (edgeMatch) {
      const from = edgeMatch[1];
      const cond = (edgeMatch[2] || '').trim();
      const to = edgeMatch[3];
      let on: string | string[] = '';
      let label = '';
      let color: TMColor = 'sky';
      if (cond) {
        if (cond.toLowerCase() === 'other') {
          on = 'OTHER';
          label = 'other';
          color = 'rose';
        } else {
          const syms = cond
            .split(',')
            .map(s => s.trim())
            .filter(Boolean);
          on = syms;
          label = syms.join(', ');
          if (syms.includes('#')) color = 'emerald';
        }
      }
      const edge: TMEdge = { from, to, on, label, color };
      if (from === to) {
        edge.route = 'self-top';
        edge.color = 'amber';
      }
      edges.push(edge);
      return;
    }

    const nodeMatch = line.match(
      /^(>\s*)?([A-Za-z0-9_]+)\s*:\s*([^@]+?)(?:\s*@(-?\d+)\s*,\s*(-?\d+))?$/
    );
    if (nodeMatch) {
      const start = !!nodeMatch[1];
      const id = nodeMatch[2];
      const label = nodeMatch[3].trim();
      const x = nodeMatch[4]
        ? parseInt(nodeMatch[4], 10)
        : 120 + (nodes.length % 4) * 180;
      const y = nodeMatch[5]
        ? parseInt(nodeMatch[5], 10)
        : 110 + Math.floor(nodes.length / 4) * 140;
      nodes.push({
        id,
        label,
        x,
        y,
        start,
        variant: inferNodeVariant(label, customFuncs)
      });
      return;
    }

    errors.push(`Line ${idx + 1}: Could not parse "${line}"`);
  });

  if (nodes.length && !nodes.some(n => n.start)) nodes[0].start = true;
  return { machine: { nodes, edges, customFuncs }, errors };
}

export function serializePlaygroundDSL(machine: TMMachine): string {
  const lines: string[] = [];
  Object.entries(machine.customFuncs || {}).forEach(([k, v]) => {
    lines.push(`fn ${k} = ${v}`);
  });
  if (lines.length) lines.push('');
  (machine.nodes || []).forEach(n => {
    lines.push(`${n.start ? '> ' : ''}${n.id}: ${n.label} @${Math.round(n.x)},${Math.round(n.y)}`);
  });
  if ((machine.edges || []).length) lines.push('');
  (machine.edges || []).forEach(e => {
    const cond =
      e.on === 'OTHER' ? 'other' : Array.isArray(e.on) ? e.on.join(', ') : '';
    lines.push(cond ? `${e.from} --(${cond})--> ${e.to}` : `${e.from} --> ${e.to}`);
  });
  return lines.join('\n');
}
