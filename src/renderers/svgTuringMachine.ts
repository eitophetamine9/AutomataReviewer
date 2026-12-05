import type { TMMachine } from '../types/turing';
import { escapeHtml } from '../utils/dom';

const COLOR_MAP: Record<string, { stroke: string; text: string }> = {
  sky: { stroke: 'var(--svg-cyan)', text: 'var(--svg-cyan)' },
  amber: { stroke: 'var(--svg-amber)', text: 'var(--svg-amber)' },
  emerald: { stroke: 'var(--svg-accept-stroke)', text: 'var(--svg-accept-text)' },
  rose: { stroke: 'var(--svg-reject-stroke)', text: 'var(--svg-reject-text)' },
  slate: { stroke: 'var(--svg-edge-def)', text: 'var(--svg-label-text)' }
};

function getNodeSize(label: string): { w: number; h: number } {
  const w = Math.max(54, label.length * 9.5 + 24);
  return { w, h: 36 };
}

export interface RenderTMSVGOptions {
  interactive?: boolean;
  mode?: 'move' | 'connect';
  selectedNodeId?: string | null;
  selectedEdgeIdx?: number | null;
  connectFromId?: string | null;
  activeEdgeIdx?: number;
  zoom?: number;
  panX?: number;
  panY?: number;
}

export function renderMachineSVG(
  machine: TMMachine,
  activeNodeId: string | null = null,
  uniquePrefix = 'm',
  opts: RenderTMSVGOptions = {}
): string {
  const nodes = machine.nodes || [];
  const edges = machine.edges || [];
  const interactive = !!opts.interactive;
  if (!nodes.length && !interactive) {
    return '<div class="text-xs text-muted p-6 font-mono">No nodes defined.</div>';
  }

  const sizes = new Map<string, { w: number; h: number }>();
  let minX = interactive ? 0 : Infinity;
  let maxX = interactive ? 980 : -Infinity;
  let minY = interactive ? 0 : Infinity;
  let maxY = interactive ? 520 : -Infinity;

  nodes.forEach(n => {
    const s = getNodeSize(n.label);
    sizes.set(n.id, s);
    minX = Math.min(minX, n.x - s.w / 2 - (n.start ? 48 : 20));
    maxX = Math.max(maxX, n.x + s.w / 2 + 28);
    minY = Math.min(minY, n.y - s.h / 2 - 54);
    maxY = Math.max(maxY, n.y + s.h / 2 + 54);
  });

  edges.forEach(e => {
    if (typeof e.channelY === 'number') {
      minY = Math.min(minY, e.channelY - 28);
      maxY = Math.max(maxY, e.channelY + 28);
    }
  });

  const nodeMap = new Map(nodes.map(n => [n.id, n]));

  const pointHitsRect = (
    px: number,
    py: number,
    rx: number,
    ry: number,
    rw: number,
    rh: number,
    pad = 0
  ) => Math.abs(px - rx) < rw / 2 + pad && Math.abs(py - ry) < rh / 2 + pad;

  const rectsOverlap = (
    ax: number,
    ay: number,
    aw: number,
    ah: number,
    bx: number,
    by: number,
    bw: number,
    bh: number,
    padX = 0,
    padY = 0
  ) =>
    Math.abs(ax - bx) < (aw + bw) / 2 + padX &&
    Math.abs(ay - by) < (ah + bh) / 2 + padY;

  const quadPoint = (
    p0: { x: number; y: number },
    ctrl: { x: number; y: number },
    p2: { x: number; y: number },
    t: number
  ) => {
    const mt = 1 - t;
    return {
      x: mt * mt * p0.x + 2 * mt * t * ctrl.x + t * t * p2.x,
      y: mt * mt * p0.y + 2 * mt * t * ctrl.y + t * t * p2.y
    };
  };

  const countNodeHitsOnSampler = (
    sampler: (t: number) => { x: number; y: number },
    excludeIds: Set<string>,
    pad = 12
  ) => {
    let hits = 0;
    for (let k = 1; k <= 15; k++) {
      const pt = sampler(k / 16);
      for (const n of nodes) {
        if (excludeIds.has(n.id)) continue;
        const s = sizes.get(n.id)!;
        if (pointHitsRect(pt.x, pt.y, n.x, n.y, s.w, s.h, pad)) {
          hits++;
          break;
        }
      }
    }
    return hits;
  };

  const clipToBox = (
    cx: number,
    cy: number,
    w: number,
    h: number,
    vx: number,
    vy: number
  ) => {
    const hw = w / 2 + 2;
    const hh = h / 2 + 2;
    const tx = vx !== 0 ? hw / Math.abs(vx) : Infinity;
    const ty = vy !== 0 ? hh / Math.abs(vy) : Infinity;
    const t = Math.min(tx, ty);
    return { x: cx + vx * t, y: cy + vy * t };
  };

  const selfLoopBoxes: {
    nodeId: string;
    x: number;
    y: number;
    w: number;
    h: number;
    topY: number;
    bottomY: number;
  }[] = [];

  edges.forEach(e => {
    if (e.from !== e.to) return;
    const a = nodeMap.get(e.from);
    if (!a) return;
    const sa = sizes.get(a.id)!;
    const isBottom = e.route === 'self-bottom';
    const dir = isBottom ? 1 : -1;
    const yPeak = a.y + dir * (sa.h / 2 + 34);
    selfLoopBoxes.push({
      nodeId: a.id,
      x: a.x,
      y: a.y + dir * (sa.h / 2 + 26),
      w: 58,
      h: 48,
      topY: isBottom ? a.y + sa.h / 2 : yPeak - 24,
      bottomY: isBottom ? yPeak + 24 : a.y - sa.h / 2
    });
  });

  const incomingGroups = new Map<string, { idx: number; ax: number; ay: number }[]>();
  edges.forEach((e, idx) => {
    if (
      e.from === e.to ||
      e.route === 'top' ||
      e.route === 'bottom' ||
      e.route === 'curve-up' ||
      e.route === 'curve-down'
    ) {
      return;
    }
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (!a || !b) return;
    if (!incomingGroups.has(e.to)) incomingGroups.set(e.to, []);
    incomingGroups.get(e.to)!.push({ idx, ax: a.x, ay: a.y });
  });

  const targetPortOffset = new Map<number, number>();
  incomingGroups.forEach((list, toId) => {
    if (list.length <= 1) return;
    const sb = sizes.get(toId)!;
    list.sort((u, v) => u.ax - v.ax);
    const span = Math.min(sb.w - 18, Math.max(24, (list.length - 1) * 14));
    list.forEach((item, i) => {
      const ratio = list.length === 1 ? 0 : i / (list.length - 1) - 0.5;
      targetPortOffset.set(item.idx, ratio * span);
    });
  });

  const usedTopChannels: number[] = [];
  const usedBottomChannels: number[] = [];

  interface RawEdgeObj {
    eIdx: number;
    d: string;
    col: { stroke: string; text: string };
    marker: string;
    isSelectedEdge: boolean;
    isActiveEdge: boolean;
    displayLabel: string;
    sampler: ((t: number) => { x: number; y: number }) | null;
    fixedLabelPos: { x: number; y: number } | null;
    isSelf: boolean;
    samplePts: { x: number; y: number }[];
    isReject: boolean;
    labelPos?: { lx: number; ly: number; lw: number; lh: number } | null;
  }

  const rawEdges: RawEdgeObj[] = [];

  edges.forEach((e, eIdx) => {
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (!a || !b) return;
    const sa = sizes.get(a.id)!;
    const sb = sizes.get(b.id)!;
    const isSelectedEdge = interactive && opts.selectedEdgeIdx === eIdx;
    const isActiveEdge = typeof opts.activeEdgeIdx === 'number' && opts.activeEdgeIdx === eIdx;
    const colKey = isSelectedEdge || isActiveEdge ? 'amber' : e.color || 'sky';
    const col = COLOR_MAP[colKey] || COLOR_MAP.sky;
    const marker = `url(#arr-${uniquePrefix}-${colKey})`;
    const excludeIds = new Set([a.id, b.id]);

    let d = '';
    let sampler: ((t: number) => { x: number; y: number }) | null = null;
    let fixedLabelPos: { x: number; y: number } | null = null;
    let isSelf = false;
    const samplePts: { x: number; y: number }[] = [];

    if (e.from === e.to) {
      isSelf = true;
      const isBottom = e.route === 'self-bottom';
      const dir = isBottom ? 1 : -1;
      const yEdge = a.y + dir * (sa.h / 2);
      const yPeak = a.y + dir * (sa.h / 2 + 34);
      const x1 = a.x - 10;
      const x2 = a.x + 10;
      d = `M ${x1} ${yEdge} C ${x1 - 14} ${yPeak}, ${x2 + 14} ${yPeak}, ${x2} ${yEdge}`;
      fixedLabelPos = { x: a.x, y: yPeak + dir * 13 };
      minY = Math.min(minY, fixedLabelPos.y - 16);
      maxY = Math.max(maxY, fixedLabelPos.y + 16);
    } else if (e.route === 'top' || e.route === 'bottom') {
      const isTop = e.route === 'top';
      let cy =
        typeof e.channelY === 'number'
          ? e.channelY
          : isTop
            ? Math.min(a.y, b.y) - 72
            : Math.max(a.y, b.y) + 72;
      const spanMinX = Math.min(a.x, b.x) - 16;
      const spanMaxX = Math.max(a.x, b.x) + 16;

      if (isTop) {
        let safeY = cy;
        nodes.forEach(n => {
          if (n.x >= spanMinX && n.x <= spanMaxX) {
            const s = sizes.get(n.id)!;
            safeY = Math.min(safeY, n.y - s.h / 2 - 22);
          }
        });
        selfLoopBoxes.forEach(box => {
          if (box.x >= spanMinX && box.x <= spanMaxX) {
            safeY = Math.min(safeY, box.topY - 14);
          }
        });
        while (usedTopChannels.some(u => Math.abs(u - safeY) < 15)) safeY -= 16;
        cy = safeY;
        usedTopChannels.push(cy);
      } else {
        let safeY = cy;
        nodes.forEach(n => {
          if (n.x >= spanMinX && n.x <= spanMaxX) {
            const s = sizes.get(n.id)!;
            safeY = Math.max(safeY, n.y + s.h / 2 + 22);
          }
        });
        selfLoopBoxes.forEach(box => {
          if (box.x >= spanMinX && box.x <= spanMaxX) {
            safeY = Math.max(safeY, box.bottomY + 14);
          }
        });
        while (usedBottomChannels.some(u => Math.abs(u - safeY) < 15)) safeY += 16;
        cy = safeY;
        usedBottomChannels.push(cy);
      }

      const y1 = a.y + (isTop ? -sa.h / 2 : sa.h / 2);
      const y2 = b.y + (isTop ? -sb.h / 2 : sb.h / 2);
      const r = 10;
      const dx = b.x >= a.x ? 1 : -1;
      const dy1 = cy >= y1 ? 1 : -1;
      const dy2 = y2 >= cy ? 1 : -1;
      if (Math.abs(b.x - a.x) > 24 && Math.abs(cy - y1) > 12 && Math.abs(y2 - cy) > 12) {
        d = `M ${a.x} ${y1} L ${a.x} ${cy - dy1 * r} Q ${a.x} ${cy} ${a.x + dx * r} ${cy} L ${b.x - dx * r} ${cy} Q ${b.x} ${cy} ${b.x} ${cy + dy2 * r} L ${b.x} ${y2}`;
      } else {
        d = `M ${a.x} ${y1} L ${a.x} ${cy} L ${b.x} ${cy} L ${b.x} ${y2}`;
      }
      sampler = t => ({ x: a.x + (b.x - a.x) * t, y: cy + (isTop ? -13 : 14) });
      for (let k = 1; k <= 10; k++) samplePts.push({ x: a.x + (b.x - a.x) * (k / 11), y: cy });
      minY = Math.min(minY, cy - 28);
      maxY = Math.max(maxY, cy + 28);
    } else if (e.route === 'curve-up' || e.route === 'curve-down') {
      const sign = e.route === 'curve-up' ? -1 : 1;
      const curve = e.curve || 44;
      if (Math.abs(b.x - a.x) < 25) {
        const p1 = { x: a.x + sign * (sa.w / 2), y: a.y };
        const p2 = { x: b.x + sign * (sb.w / 2), y: b.y };
        const ctrl = { x: (p1.x + p2.x) / 2 + sign * curve, y: (p1.y + p2.y) / 2 };
        d = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${ctrl.x.toFixed(1)} ${ctrl.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
        sampler = t => quadPoint(p1, ctrl, p2, t);
        for (let k = 1; k <= 10; k++) samplePts.push(sampler(k / 11));
        minX = Math.min(minX, ctrl.x - 30);
        maxX = Math.max(maxX, ctrl.x + 30);
      } else {
        const p1 = { x: a.x + (b.x > a.x ? sa.w / 2 : -sa.w / 2), y: a.y };
        const p2 = { x: b.x + (b.x > a.x ? -sb.w / 2 : sb.w / 2), y: b.y };
        const ctrl = { x: (p1.x + p2.x) / 2, y: (a.y + b.y) / 2 + sign * curve };
        d = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${ctrl.x.toFixed(1)} ${ctrl.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
        sampler = t => quadPoint(p1, ctrl, p2, t);
        for (let k = 1; k <= 10; k++) samplePts.push(sampler(k / 11));
        minY = Math.min(minY, ctrl.y - 24);
        maxY = Math.max(maxY, ctrl.y + 24);
      }
    } else {
      const portOff = targetPortOffset.get(eIdx) || 0;
      const targetX = b.x + portOff;
      const dx = targetX - a.x;
      const dy = b.y - a.y;
      const p1 = clipToBox(a.x, a.y, sa.w, sa.h, dx, dy);
      let p2 = clipToBox(b.x, b.y, sb.w, sb.h, a.x - targetX, a.y - b.y);
      if (Math.abs(dy) >= 40 && portOff !== 0) {
        p2 = { x: targetX, y: b.y + (dy > 0 ? -(sb.h / 2 + 2) : sb.h / 2 + 2) };
      }
      const straightSampler = (t: number) => ({
        x: p1.x + (p2.x - p1.x) * t,
        y: p1.y + (p2.y - p1.y) * t
      });

      const straightHits = countNodeHitsOnSampler(straightSampler, excludeIds, 12);
      if (straightHits === 0) {
        d = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
        sampler = t => {
          const pt = straightSampler(t);
          return { x: pt.x, y: pt.y - (Math.abs(dy) < 18 ? 14 : 0) };
        };
        for (let k = 1; k <= 10; k++) samplePts.push(straightSampler(k / 11));
      } else {
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        let bestCtrl = { x: mx + nx * 80, y: my + ny * 80 };
        let bestHits = Infinity;
        for (const off of [75, -75, 115, -115, 160, -160, 210, -210]) {
          const candCtrl = { x: mx + nx * off, y: my + ny * off };
          const candSampler = (t: number) => quadPoint(p1, candCtrl, p2, t);
          const hits = countNodeHitsOnSampler(candSampler, excludeIds, 12);
          if (hits < bestHits) {
            bestHits = hits;
            bestCtrl = candCtrl;
            if (hits === 0) break;
          }
        }
        const cp1 = clipToBox(a.x, a.y, sa.w, sa.h, bestCtrl.x - a.x, bestCtrl.y - a.y);
        const cp2 =
          Math.abs(dy) >= 40 && portOff !== 0
            ? p2
            : clipToBox(b.x, b.y, sb.w, sb.h, bestCtrl.x - b.x, bestCtrl.y - b.y);
        d = `M ${cp1.x.toFixed(1)} ${cp1.y.toFixed(1)} Q ${bestCtrl.x.toFixed(1)} ${bestCtrl.y.toFixed(1)} ${cp2.x.toFixed(1)} ${cp2.y.toFixed(1)}`;
        sampler = t => quadPoint(cp1, bestCtrl, cp2, t);
        for (let k = 1; k <= 12; k++) samplePts.push(sampler(k / 13));
        const apex = quadPoint(cp1, bestCtrl, cp2, 0.5);
        minX = Math.min(minX, apex.x - 40);
        maxX = Math.max(maxX, apex.x + 40);
        minY = Math.min(minY, apex.y - 30);
        maxY = Math.max(maxY, apex.y + 30);
      }
    }

    const displayLabel = e.label || (interactive ? 'ε' : '');
    rawEdges.push({
      eIdx,
      d,
      col,
      marker,
      isSelectedEdge,
      isActiveEdge,
      displayLabel,
      sampler,
      fixedLabelPos,
      isSelf,
      samplePts,
      isReject: colKey === 'rose'
    });
  });

  const placedLabels: { x: number; y: number; w: number; h: number }[] = [];
  const placeLabelSafely = (edgeObj: RawEdgeObj) => {
    const text = edgeObj.displayLabel;
    const lw = Math.max(24, text.length * 7.2 + 14);
    const lh = 19;

    const isHardClear = (cx: number, cy: number, nodePad = 9) => {
      for (const n of nodes) {
        const s = sizes.get(n.id)!;
        if (rectsOverlap(cx, cy, lw, lh, n.x, n.y, s.w, s.h, nodePad, nodePad)) return false;
      }
      if (!edgeObj.isSelf) {
        for (const box of selfLoopBoxes) {
          if (rectsOverlap(cx, cy, lw, lh, box.x, box.y, box.w, box.h, 4, 4)) return false;
        }
      }
      for (const p of placedLabels) {
        if (rectsOverlap(cx, cy, lw, lh, p.x, p.y, p.w, p.h, 7, 6)) return false;
      }
      return true;
    };

    const crossShaftPenalty = (cx: number, cy: number) => {
      let pen = 0;
      for (const other of rawEdges) {
        if (other.eIdx === edgeObj.eIdx) continue;
        for (const pt of other.samplePts) {
          if (pointHitsRect(pt.x, pt.y, cx, cy, lw, lh, 5)) {
            pen += 1;
            break;
          }
        }
      }
      return pen;
    };

    if (edgeObj.fixedLabelPos) {
      const fx = edgeObj.fixedLabelPos.x;
      let fy = edgeObj.fixedLabelPos.y;
      if (!isHardClear(fx, fy, 4)) {
        for (const dy of [0, -18, 18, -32, 32]) {
          if (isHardClear(fx, fy + dy, 4)) {
            fy += dy;
            break;
          }
        }
      }
      placedLabels.push({ x: fx, y: fy, w: lw, h: lh });
      return { lx: fx, ly: fy, lw, lh };
    }

    let best: { x: number; y: number } | null = null;
    let bestScore = Infinity;
    const tCandidates = [0.46, 0.54, 0.36, 0.64, 0.28, 0.72, 0.22, 0.78, 0.17, 0.83];
    for (const t of tCandidates) {
      const pt = edgeObj.sampler!(t);
      if (isHardClear(pt.x, pt.y, 9)) {
        const score = crossShaftPenalty(pt.x, pt.y) * 10 + Math.abs(t - 0.45);
        if (score < bestScore) {
          bestScore = score;
          best = pt;
          if (score < 0.2) break;
        }
      }
    }

    if (!best) {
      const offsets = [
        [0, -17],
        [0, 17],
        [-20, -15],
        [20, -15],
        [-20, 15],
        [20, 15],
        [0, -32],
        [0, 32],
        [-32, 0],
        [32, 0],
        [0, -48],
        [0, 48],
        [-44, -22],
        [44, 22]
      ];
      for (const t of [0.45, 0.32, 0.62, 0.24, 0.74]) {
        const pt = edgeObj.sampler!(t);
        for (const [ox, oy] of offsets) {
          const cx = pt.x + ox;
          const cy = pt.y + oy;
          if (isHardClear(cx, cy, 6)) {
            const score = crossShaftPenalty(cx, cy) * 10 + Math.hypot(ox, oy) * 0.08;
            if (score < bestScore) {
              bestScore = score;
              best = { x: cx, y: cy };
            }
          }
        }
      }
    }

    const chosen = best || edgeObj.sampler!(0.5);
    placedLabels.push({ x: chosen.x, y: chosen.y, w: lw, h: lh });
    return { lx: chosen.x, ly: chosen.y, lw, lh };
  };

  const sortedForLabels = [...rawEdges].sort((u, v) => (v.isSelf ? 1 : 0) - (u.isSelf ? 1 : 0));
  sortedForLabels.forEach(edgeObj => {
    if (!edgeObj.displayLabel) {
      edgeObj.labelPos = null;
      return;
    }
    const lp = placeLabelSafely(edgeObj);
    edgeObj.labelPos = lp;
    minX = Math.min(minX, lp.lx - lp.lw / 2 - 10);
    maxX = Math.max(maxX, lp.lx + lp.lw / 2 + 10);
    minY = Math.min(minY, lp.ly - lp.lh / 2 - 10);
    maxY = Math.max(maxY, lp.ly + lp.lh / 2 + 10);
  });

  const pad = interactive ? 20 : 28;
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

  let defs = '<defs>';
  if (interactive) {
    defs += `
      <pattern id="pg-grid" width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="12" cy="12" r="1" fill="var(--svg-grid)" />
      </pattern>`;
  }
  Object.entries(COLOR_MAP).forEach(([name, c]) => {
    defs += `
      <marker id="arr-${uniquePrefix}-${name}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="${c.stroke}" />
      </marker>`;
  });
  defs += '</defs>';

  let edgePathsSvg = '';
  let edgeLabelsSvg = '';
  rawEdges.forEach(
    ({ eIdx, d, col, marker, isSelectedEdge, isActiveEdge, displayLabel, labelPos, isReject }) => {
      const edgeClick = interactive ? `data-pg-edge="${eIdx}" style="cursor:pointer;"` : '';
      const isHighlighted = isSelectedEdge || isActiveEdge;
      const baseOpacity = isHighlighted ? '1' : isReject ? '0.85' : '0.95';
      edgePathsSvg += `<g class="tm-edge-group" ${edgeClick}>`;
      edgePathsSvg += `<path d="${d}" fill="none" stroke="transparent" stroke-width="14" />`;
      edgePathsSvg += `<path d="${d}" fill="none" stroke="${col.stroke}" stroke-width="${isHighlighted ? 3.2 : 1.85}" marker-end="${marker}" opacity="${baseOpacity}" ${isActiveEdge ? 'style="filter: drop-shadow(0 0 6px rgba(245, 158, 11, 0.55));"' : ''} />`;
      edgePathsSvg += `</g>`;

      if (displayLabel && labelPos) {
        edgeLabelsSvg += `
        <g ${edgeClick}>
          <rect x="${(labelPos.lx - labelPos.lw / 2).toFixed(1)}" y="${(labelPos.ly - labelPos.lh / 2).toFixed(1)}" width="${labelPos.lw.toFixed(1)}" height="${labelPos.lh}" rx="5" fill="var(--svg-label-bg)" stroke="${col.stroke}" stroke-width="${isHighlighted ? 1.8 : 1}" opacity="0.98" />
          <text x="${labelPos.lx.toFixed(1)}" y="${(labelPos.ly + 4).toFixed(1)}" text-anchor="middle" fill="${col.text}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600">${escapeHtml(displayLabel)}</text>
        </g>`;
      }
    }
  );

  let nodeSvg = '';
  nodes.forEach(n => {
    const s = sizes.get(n.id)!;
    const x = n.x - s.w / 2;
    const y = n.y - s.h / 2;
    const isActive = activeNodeId && activeNodeId === n.id;
    const isSelected = interactive && opts.selectedNodeId === n.id;
    const isConnectSrc = interactive && opts.connectFromId === n.id;

    let fill = 'var(--svg-node-fill)';
    let stroke = 'var(--svg-cyan)';
    let textCol = 'var(--svg-node-text)';
    if (n.variant === 'accept') {
      fill = 'var(--svg-accept-fill)';
      stroke = 'var(--svg-accept-stroke)';
      textCol = 'var(--svg-accept-text)';
    } else if (n.variant === 'reject') {
      fill = 'var(--svg-reject-fill)';
      stroke = 'var(--svg-reject-stroke)';
      textCol = 'var(--svg-reject-text)';
    } else if (n.variant === 'marker') {
      fill = 'var(--svg-marker-fill)';
      stroke = 'var(--svg-marker-stroke)';
      textCol = 'var(--svg-marker-text)';
    } else if (n.variant === 'halt') {
      fill = 'var(--svg-node-fill)';
      stroke = 'var(--svg-edge-def)';
      textCol = 'var(--svg-node-text)';
    }
    if (isConnectSrc) stroke = '#a855f7';
    else if (isSelected) stroke = 'var(--svg-amber)';

    if (n.start) {
      nodeSvg += `
        <line x1="${x - 32}" y1="${n.y}" x2="${x - 4}" y2="${n.y}" stroke="var(--svg-cyan)" stroke-width="2.2" marker-end="url(#arr-${uniquePrefix}-sky)" />
        <text x="${x - 38}" y="${n.y + 4}" text-anchor="end" fill="var(--svg-cyan)" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">&gt;</text>`;
    }

    const dragAttrs = interactive
      ? `data-pg-node="${escapeHtml(n.id)}" style="cursor: ${opts.mode === 'connect' ? 'crosshair' : 'grab'};"`
      : '';

    nodeSvg += `
      <g class="${isActive ? 'svg-node-active' : ''}" ${dragAttrs}>
        ${isSelected || isConnectSrc ? `<rect x="${(x - 4).toFixed(1)}" y="${(y - 4).toFixed(1)}" width="${(s.w + 8).toFixed(1)}" height="${s.h + 8}" rx="12" fill="none" stroke="${isConnectSrc ? '#a855f7' : 'var(--svg-amber)'}" stroke-width="1.5" stroke-dasharray="4 3" />` : ''}
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${s.w.toFixed(1)}" height="${s.h}" rx="9" fill="${fill}" stroke="${stroke}" stroke-width="${isSelected ? 2.6 : 2}" />
        <text x="${n.x}" y="${n.y + 4.5}" text-anchor="middle" fill="${textCol}" font-family="JetBrains Mono, monospace" font-size="12.5" font-weight="700" pointer-events="none">${escapeHtml(n.label)}</text>
        ${interactive ? `<text x="${n.x}" y="${y - 6}" text-anchor="middle" fill="var(--svg-edge-def)" font-family="JetBrains Mono, monospace" font-size="9.5" pointer-events="none">${escapeHtml(n.id)}</text>` : ''}
      </g>`;
  });

  const bgX = Math.min(baseX, vbX) - 3000;
  const bgY = Math.min(baseY, vbY) - 3000;
  const bgW = Math.max(baseW, vbW) + 6000;
  const bgH = Math.max(baseH, vbH) + 6000;
  const bgRect = interactive
    ? `<rect x="${bgX}" y="${bgY}" width="${bgW}" height="${bgH}" fill="url(#pg-grid)" data-pg-bg="true" style="cursor: grab;" />`
    : '';

  const baseAttrs = interactive
    ? `id="pg-svg" data-base-cx="${baseCx}" data-base-cy="${baseCy}" data-base-w="${baseW}" data-base-h="${baseH}"`
    : '';

  return `
    <svg ${baseAttrs} viewBox="${vbX} ${vbY} ${vbW} ${vbH}" width="100%" ${interactive ? 'height="100%"' : ''} style="${interactive ? 'height: 100%; min-height: 480px;' : 'max-height: 520px; min-height: 220px;'} touch-action: none;" class="tm-svg block select-none">
      ${defs}
      ${bgRect}
      <g class="tm-edges">${edgePathsSvg}</g>
      <g class="tm-nodes">${nodeSvg}</g>
      <g class="tm-labels">${edgeLabelsSvg}</g>
    </svg>`;
}
