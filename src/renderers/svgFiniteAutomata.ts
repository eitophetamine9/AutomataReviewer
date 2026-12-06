import type { FAExample } from '../types/finiteAutomata';
import { escapeHtml } from '../utils/dom';

export interface RenderFASVGOptions {
  interactive?: boolean;
  mode?: 'move' | 'connect';
  selectedStateId?: string | null;
  selectedEdgeIdx?: number | null;
  connectFromId?: string | null;
  zoom?: number;
  panX?: number;
  panY?: number;
}

export function renderFiniteAutomatonSVG(
  example: FAExample,
  activeStates: string[] = [],
  uniquePrefix = 'fa',
  opts: RenderFASVGOptions = {}
): string {
  const states = example.states;
  const transitions = example.transitions;
  const interactive = !!opts.interactive;
  const activeSet = new Set(activeStates);
  const stateMap = new Map(states.map(s => [s.id, s]));

  let minX = interactive ? 0 : Infinity;
  let maxX = interactive ? 720 : -Infinity;
  let minY = interactive ? 0 : Infinity;
  let maxY = interactive ? 340 : -Infinity;

  states.forEach(s => {
    minX = Math.min(minX, s.x - (s.start ? 58 : 34));
    maxX = Math.max(maxX, s.x + 34);
    minY = Math.min(minY, s.y - 54);
    maxY = Math.max(maxY, s.y + 54);
  });

  const R = 22;
  let edgesSvg = '';
  let labelsSvg = '';

  transitions.forEach((t, eIdx) => {
    const a = stateMap.get(t.from);
    const b = stateMap.get(t.to);
    if (!a || !b) return;

    const isFromActive = activeSet.has(a.id);
    const isSelectedEdge = interactive && opts.selectedEdgeIdx === eIdx;
    const isEpsilon = t.symbols.includes('e');
    const stroke = isSelectedEdge
      ? 'var(--svg-amber)'
      : isEpsilon
        ? 'var(--svg-cyan)'
        : isFromActive
          ? 'var(--svg-amber)'
          : 'var(--svg-edge-def)';
    const markerId =
      isSelectedEdge || isFromActive
        ? `fa-arr-${uniquePrefix}-amber`
        : isEpsilon
          ? `fa-arr-${uniquePrefix}-cyan`
          : `fa-arr-${uniquePrefix}-def`;

    let d = '';
    let lx = (a.x + b.x) / 2;
    let ly = (a.y + b.y) / 2 - 12;

    if (a.id === b.id) {
      const isBot = t.route === 'self-bottom';
      const dir = isBot ? 1 : -1;
      const x1 = a.x - 10;
      const x2 = a.x + 10;
      const yEdge = a.y + dir * R;
      const yPeak = a.y + dir * (R + 36);
      d = `M ${x1} ${yEdge} C ${x1 - 16} ${yPeak}, ${x2 + 16} ${yPeak}, ${x2} ${yEdge}`;
      lx = a.x;
      ly = yPeak + dir * 10;
      minY = Math.min(minY, ly - 16);
      maxY = Math.max(maxY, ly + 16);
    } else if (t.route === 'curve-up' || t.route === 'curve-down') {
      const sign = t.route === 'curve-up' ? -1 : 1;
      const curve = t.curve ?? 38;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const mx = (a.x + b.x) / 2 + nx * sign * curve;
      const my = (a.y + b.y) / 2 + ny * sign * curve;
      const p1x = a.x + (mx - a.x) * (R / Math.hypot(mx - a.x, my - a.y));
      const p1y = a.y + (my - a.y) * (R / Math.hypot(mx - a.x, my - a.y));
      const p2x = b.x + (mx - b.x) * ((R + 3) / Math.hypot(mx - b.x, my - b.y));
      const p2y = b.y + (my - b.y) * ((R + 3) / Math.hypot(mx - b.x, my - b.y));
      d = `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)}`;
      lx = 0.25 * p1x + 0.5 * mx + 0.25 * p2x;
      ly = 0.25 * p1y + 0.5 * my + 0.25 * p2y + sign * 12;
      minY = Math.min(minY, ly - 16);
      maxY = Math.max(maxY, ly + 16);
    } else {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const p1x = a.x + ux * R;
      const p1y = a.y + uy * R;
      const p2x = b.x - ux * (R + 3);
      const p2y = b.y - uy * (R + 3);
      d = `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} L ${p2x.toFixed(1)} ${p2y.toFixed(1)}`;
      lx = (p1x + p2x) / 2;
      ly = (p1y + p2y) / 2 - (Math.abs(dy) < 16 ? 12 : 0);
    }

    const edgeAttrs = interactive ? `data-fa-edge="${eIdx}" style="cursor: pointer;"` : '';
    edgesSvg += `<g ${edgeAttrs}><path d="${d}" fill="none" stroke="transparent" stroke-width="14" /><path d="${d}" fill="none" stroke="${stroke}" stroke-width="${isSelectedEdge ? 3 : 2}" ${isEpsilon ? 'stroke-dasharray="4 3"' : ''} marker-end="url(#${markerId})" /></g>`;
    const lw = Math.max(20, t.label.length * 7.2 + 12);
    labelsSvg += `
      <g ${edgeAttrs}>
        <rect x="${(lx - lw / 2).toFixed(1)}" y="${(ly - 9).toFixed(1)}" width="${lw.toFixed(1)}" height="18" rx="5" fill="var(--svg-label-bg)" stroke="${stroke}" stroke-width="${isSelectedEdge ? 1.8 : 1}" />
        <text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" fill="${isEpsilon ? 'var(--svg-cyan)' : 'var(--svg-label-text)'}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600">${escapeHtml(t.label)}</text>
      </g>`;
  });

  let nodesSvg = '';
  states.forEach(s => {
    const isActive = activeSet.has(s.id);
    const isSelected = interactive && opts.selectedStateId === s.id;
    const isConnSrc = interactive && opts.connectFromId === s.id;
    const stroke = isConnSrc
      ? '#a855f7'
      : isSelected
        ? 'var(--svg-amber)'
        : isActive
          ? 'var(--svg-amber)'
          : s.accept
            ? 'var(--svg-accept-stroke)'
            : s.trap
              ? 'var(--svg-reject-stroke)'
              : 'var(--svg-edge-def)';
    const fill = isActive
      ? 'var(--svg-marker-fill)'
      : s.accept
        ? 'var(--svg-accept-fill)'
        : 'var(--svg-node-fill)';
    const textCol = isActive
      ? 'var(--svg-marker-text)'
      : s.accept
        ? 'var(--svg-accept-text)'
        : s.trap
          ? 'var(--svg-reject-text)'
          : 'var(--svg-node-text)';

    if (s.start) {
      nodesSvg += `<line x1="${s.x - 52}" y1="${s.y}" x2="${s.x - R - 3}" y2="${s.y}" stroke="var(--svg-cyan)" stroke-width="2" marker-end="url(#fa-arr-${uniquePrefix}-cyan)" />`;
    }

    const nodeAttrs = interactive
      ? `data-fa-node="${escapeHtml(s.id)}" style="cursor: ${opts.mode === 'connect' ? 'crosshair' : 'grab'};"`
      : '';

    nodesSvg += `
      <g transform="translate(${s.x}, ${s.y})" ${nodeAttrs}>
        ${isSelected || isConnSrc ? `<circle r="${R + 5}" fill="none" stroke="${isConnSrc ? '#a855f7' : 'var(--svg-amber)'}" stroke-width="1.5" stroke-dasharray="4 3" />` : ''}
        <circle r="${R}" fill="${fill}" stroke="${stroke}" stroke-width="${isActive || isSelected ? 3 : 2}" />
        ${s.accept ? `<circle r="${R - 5}" fill="none" stroke="${stroke}" stroke-width="1.5" />` : ''}
        <text y="4.5" text-anchor="middle" fill="${textCol}" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700" pointer-events="none">${escapeHtml(s.id)}</text>
      </g>`;
  });

  const pad = 22;
  const baseX = Math.floor(minX - pad);
  const baseY = Math.floor(minY - pad);
  const baseW = Math.ceil(maxX - minX + pad * 2);
  const baseH = Math.ceil(maxY - minY + pad * 2);
  const zoom = interactive && opts.zoom && opts.zoom > 0 ? Math.max(0.45, Math.min(2.5, opts.zoom)) : 1;
  const baseCx = baseX + baseW / 2;
  const baseCy = baseY + baseH / 2;
  const cx = baseCx + (interactive ? opts.panX || 0 : 0);
  const cy = baseCy + (interactive ? opts.panY || 0 : 0);
  const vbW = Math.round(baseW / zoom);
  const vbH = Math.round(baseH / zoom);
  const vbX = Math.round(cx - vbW / 2);
  const vbY = Math.round(cy - vbH / 2);

  const bgX = Math.min(baseX, vbX) - 3000;
  const bgY = Math.min(baseY, vbY) - 3000;
  const bgW = Math.max(baseW, vbW) + 6000;
  const bgH = Math.max(baseH, vbH) + 6000;
  const baseAttrs = interactive
    ? `id="${uniquePrefix}-svg" data-base-cx="${baseCx}" data-base-cy="${baseCy}" data-base-w="${baseW}" data-base-h="${baseH}"`
    : '';

  return `
    <svg ${baseAttrs} viewBox="${vbX} ${vbY} ${vbW} ${vbH}" width="100%" ${interactive ? 'height="100%"' : ''} class="w-full h-auto min-w-[340px] ${interactive ? '' : 'max-h-[260px]'} select-none" style="${interactive ? 'height: 100%; min-height: 380px;' : ''} touch-action: none;">
      <defs>
        ${
          interactive
            ? `<pattern id="fa-grid-${uniquePrefix}" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1" fill="var(--svg-grid)" /></pattern>`
            : ''
        }
        <marker id="fa-arr-${uniquePrefix}-def" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--svg-edge-def)" />
        </marker>
        <marker id="fa-arr-${uniquePrefix}-cyan" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--svg-cyan)" />
        </marker>
        <marker id="fa-arr-${uniquePrefix}-amber" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--svg-amber)" />
        </marker>
      </defs>
      ${interactive ? `<rect x="${bgX}" y="${bgY}" width="${bgW}" height="${bgH}" fill="url(#fa-grid-${uniquePrefix})" data-fa-bg="true" style="cursor: grab;" />` : ''}
      ${edgesSvg}
      ${nodesSvg}
      ${labelsSvg}
    </svg>`;
}
