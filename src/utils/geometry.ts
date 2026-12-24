import type { EditorDoc, EditorElement, ShadowPreset } from '../types/editor';

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function rotateVector(dx: number, dy: number, deg: number): { dx: number; dy: number } {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return { dx: dx * cos - dy * sin, dy: dx * sin + dy * cos };
}

export interface BBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function unionBBox(items: Pick<EditorElement, 'x' | 'y' | 'width' | 'height'>[]): BBox {
  if (items.length === 0) return { x: 0, y: 0, w: 0, h: 0 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const it of items) {
    minX = Math.min(minX, it.x);
    minY = Math.min(minY, it.y);
    maxX = Math.max(maxX, it.x + it.width);
    maxY = Math.max(maxY, it.y + it.height);
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

export function computeSnap(
  box: BBox,
  others: EditorElement[],
  canvasW: number,
  canvasH: number,
  zoom: number,
): { dx: number; dy: number; v: number[]; h: number[] } {
  const threshold = 7 / zoom;
  const xTargets: number[] = [0, canvasW / 2, canvasW];
  const yTargets: number[] = [0, canvasH / 2, canvasH];
  for (const o of others) {
    if (o.hidden) continue;
    xTargets.push(o.x, o.x + o.width / 2, o.x + o.width);
    yTargets.push(o.y, o.y + o.height / 2, o.y + o.height);
  }
  const xEdges = [box.x, box.x + box.w / 2, box.x + box.w];
  const yEdges = [box.y, box.y + box.h / 2, box.y + box.h];

  let bestDx = Infinity;
  let v: number[] = [];
  for (const edge of xEdges) {
    for (const target of xTargets) {
      const d = target - edge;
      if (Math.abs(d) <= threshold && (Math.abs(d) < Math.abs(bestDx) - 0.001)) {
        bestDx = d;
        v = [target];
      } else if (Math.abs(d) <= threshold && Math.abs(d - bestDx) < 0.001 && !v.includes(target)) {
        v.push(target);
      }
    }
  }

  let bestDy = Infinity;
  let h: number[] = [];
  for (const edge of yEdges) {
    for (const target of yTargets) {
      const d = target - edge;
      if (Math.abs(d) <= threshold && (Math.abs(d) < Math.abs(bestDy) - 0.001)) {
        bestDy = d;
        h = [target];
      } else if (Math.abs(d) <= threshold && Math.abs(d - bestDy) < 0.001 && !h.includes(target)) {
        h.push(target);
      }
    }
  }

  return {
    dx: bestDx === Infinity ? 0 : bestDx,
    dy: bestDy === Infinity ? 0 : bestDy,
    v,
    h,
  };
}

export function shadowCss(preset: ShadowPreset, isText = false): string | undefined {
  if (preset === 'none') return undefined;
  if (isText) {
    switch (preset) {
      case 'soft':
        return '0 4px 16px rgba(0,0,0,0.22)';
      case 'medium':
        return '0 8px 28px rgba(0,0,0,0.35)';
      case 'hard':
        return '5px 5px 0 rgba(0,0,0,0.85)';
      case 'float':
        return '0 16px 40px rgba(0,0,0,0.45)';
      default:
        return undefined;
    }
  }
  switch (preset) {
    case 'soft':
      return '0 12px 32px rgba(0,0,0,0.16)';
    case 'medium':
      return '0 22px 50px rgba(0,0,0,0.28)';
    case 'hard':
      return '10px 10px 0 #111111';
    case 'float':
      return '0 30px 60px -12px rgba(0,0,0,0.45)';
    default:
      return undefined;
  }
}

export function starPoints(w: number, h: number): string {
  const cx = w / 2;
  const cy = h / 2;
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? 1 : 0.43;
    pts.push(`${(cx + cx * r * Math.cos(angle)).toFixed(2)},${(cy + cy * r * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(' ');
}

export function isValidDoc(value: unknown): value is EditorDoc {
  if (!value || typeof value !== 'object') return false;
  const d = value as Partial<EditorDoc>;
  return (
    typeof d.width === 'number' &&
    d.width >= 50 &&
    d.width <= 10000 &&
    typeof d.height === 'number' &&
    d.height >= 50 &&
    d.height <= 10000 &&
    !!d.background &&
    typeof d.background === 'object' &&
    Array.isArray(d.elements) &&
    d.elements.every(
      (e) =>
        e &&
        typeof e.id === 'string' &&
        ['text', 'shape', 'image', 'icon'].includes(e.type) &&
        typeof e.x === 'number' &&
        typeof e.y === 'number' &&
        typeof e.width === 'number' &&
        typeof e.height === 'number',
    )
  );
}

export function makeIdFromName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}
