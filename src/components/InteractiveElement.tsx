import { useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import type { EditorElement } from '../types/editor';
import { computeSnap, rotateVector, unionBBox } from '../utils/geometry';
import { useEditorStore } from '../store/useEditorStore';
import { ElementContent } from './ElementContent';

type Handle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

const HANDLE_POS: Record<Handle, { left: string; top: string; cursor: string }> = {
  nw: { left: '0%', top: '0%', cursor: 'nwse-resize' },
  n: { left: '50%', top: '0%', cursor: 'ns-resize' },
  ne: { left: '100%', top: '0%', cursor: 'nesw-resize' },
  e: { left: '100%', top: '50%', cursor: 'ew-resize' },
  se: { left: '100%', top: '100%', cursor: 'nwse-resize' },
  s: { left: '50%', top: '100%', cursor: 'ns-resize' },
  sw: { left: '0%', top: '100%', cursor: 'nesw-resize' },
  w: { left: '0%', top: '50%', cursor: 'ew-resize' },
};

function normalizeAngle(a: number): number {
  return ((((a + 180) % 360) + 360) % 360) - 180;
}

export function InteractiveElement({
  el,
  artboardRef,
  spacePressed,
  onMeasureHeight,
}: {
  el: EditorElement;
  artboardRef: React.RefObject<HTMLDivElement | null>;
  spacePressed: React.RefObject<boolean>;
  onMeasureHeight: (id: string, height: number) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const selectedIds = useEditorStore((s) => s.selectedIds);
  const editingId = useEditorStore((s) => s.editingId);
  const zoom = useEditorStore((s) => s.zoom);

  const isSelected = selectedIds.includes(el.id);
  const isOnlySelected = isSelected && selectedIds.length === 1;
  const isEditing = editingId === el.id && el.type === 'text';

  const toCanvas = (clientX: number, clientY: number) => {
    const rect = artboardRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: (clientX - rect.left) / zoom, y: (clientY - rect.top) / zoom };
  };

  const startMove = (e: React.PointerEvent) => {
    if (e.button === 1 || spacePressed.current) return;
    if (e.button !== 0) return;
    if (isEditing) return;
    e.stopPropagation();

    const s = useEditorStore.getState();
    let ids: string[];
    if (e.shiftKey) {
      s.toggleSelect(el.id);
      ids = useEditorStore.getState().selectedIds;
    } else if (!s.selectedIds.includes(el.id)) {
      s.select([el.id]);
      ids = [el.id];
    } else {
      ids = s.selectedIds;
    }

    const target = useEditorStore.getState().doc.elements.find((x) => x.id === el.id);
    if (!target || target.locked) return;

    s.beginGesture();
    setDragging(true);
    const start = toCanvas(e.clientX, e.clientY);
    const stateAtStart = useEditorStore.getState();
    const others = stateAtStart.doc.elements.filter((o) => !ids.includes(o.id));
    const initial = new Map<string, { x: number; y: number }>();
    for (const o of stateAtStart.doc.elements) {
      if (ids.includes(o.id) && !o.locked) initial.set(o.id, { x: o.x, y: o.y });
    }
    const initialItems = Array.from(initial.entries()).map(([id, p]) => {
      const found = stateAtStart.doc.elements.find((o) => o.id === id)!;
      return { x: p.x, y: p.y, width: found.width, height: found.height };
    });
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const cur = toCanvas(ev.clientX, ev.clientY);
      let dx = cur.x - start.x;
      let dy = cur.y - start.y;
      if (!moved && Math.hypot(dx * zoom, dy * zoom) < 2.5) return;
      moved = true;

      const st = useEditorStore.getState();
      if (st.snapEnabled && !ev.altKey) {
        const b = unionBBox(initialItems);
        const snap = computeSnap(
          { x: b.x + dx, y: b.y + dy, w: b.w, h: b.h },
          others,
          st.doc.width,
          st.doc.height,
          zoom,
        );
        dx += snap.dx;
        dy += snap.dy;
        st.setGuides({ v: snap.v, h: snap.h });
      }

      const roundDx = Math.round(dx);
      const roundDy = Math.round(dy);
      st.mutateDoc(
        (d) => {
          for (const item of d.elements) {
            const p = initial.get(item.id);
            if (p) {
              item.x = p.x + roundDx;
              item.y = p.y + roundDy;
            }
          }
          return d;
        },
        false,
      );
    };

    const onUp = () => {
      setDragging(false);
      const st = useEditorStore.getState();
      st.setGuides({ v: [], h: [] });
      st.endGesture();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const startResize = (e: React.PointerEvent, handle: Handle) => {
    e.stopPropagation();
    e.preventDefault();
    if (el.locked) return;

    const s = useEditorStore.getState();
    s.beginGesture();
    setDragging(true);

    const sx = el.x;
    const sy = el.y;
    const sw = el.width;
    const sh = el.height;
    const angle = el.angle;
    const fontSize = el.type === 'text' ? el.fontSize : 16;
    const start = toCanvas(e.clientX, e.clientY);
    const signX = handle.includes('e') ? 1 : handle.includes('w') ? -1 : 0;
    const signY = handle.includes('s') ? 1 : handle.includes('n') ? -1 : 0;
    const isCorner = signX !== 0 && signY !== 0;

    const onMove = (ev: PointerEvent) => {
      const cur = toCanvas(ev.clientX, ev.clientY);
      const local = rotateVector(cur.x - start.x, cur.y - start.y, -angle);
      const st = useEditorStore.getState();

      if (el.type === 'text') {
        if (isCorner) {
          const rawScale = (sw + local.dx * signX) / sw;
          const scale = Math.max(0.12, Math.min(6, rawScale));
          const newW = Math.max(48, Math.round(sw * scale));
          const newFont = Math.max(8, Math.min(800, Math.round(fontSize * scale)));
          const newX = signX < 0 ? sx + sw - newW : sx;
          st.updateElements([el.id], (item) => ({ ...item, x: newX, width: newW, fontSize: newFont }), false);
        } else {
          const newW = Math.max(60, Math.round(sw + local.dx * signX));
          const newX = signX < 0 ? sx + sw - newW : sx;
          st.updateElements([el.id], (item) => ({ ...item, x: newX, width: newW }), false);
        }
        return;
      }

      let newW = signX !== 0 ? Math.max(16, Math.round(sw + local.dx * signX)) : sw;
      let newH = signY !== 0 ? Math.max(16, Math.round(sh + local.dy * signY)) : sh;
      if (ev.shiftKey && isCorner) {
        const ratio = sw / sh;
        if (newW / sw > newH / sh) newH = Math.round(newW / ratio);
        else newW = Math.round(newH * ratio);
      }

      const shiftLocalX = signX !== 0 ? ((newW - sw) * signX) / 2 : 0;
      const shiftLocalY = signY !== 0 ? ((newH - sh) * signY) / 2 : 0;
      const shiftWorld = rotateVector(shiftLocalX, shiftLocalY, angle);
      const cx0 = sx + sw / 2;
      const cy0 = sy + sh / 2;
      const newX = Math.round(cx0 + shiftWorld.dx - newW / 2);
      const newY = Math.round(cy0 + shiftWorld.dy - newH / 2);

      st.updateElements(
        [el.id],
        (item) => ({
          ...item,
          x: newX,
          y: newY,
          width: newW,
          height: newH,
          radius: item.type === 'shape' && item.shape === 'pill' ? newH / 2 : item.radius,
        }),
        false,
      );
    };

    const onUp = () => {
      setDragging(false);
      useEditorStore.getState().endGesture();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const startRotate = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (el.locked) return;

    const s = useEditorStore.getState();
    s.beginGesture();

    const artRect = artboardRef.current?.getBoundingClientRect();
    if (!artRect) return;
    const cxScreen = artRect.left + (el.x + el.width / 2) * zoom;
    const cyScreen = artRect.top + (el.y + el.height / 2) * zoom;
    const startPointerAngle = (Math.atan2(e.clientY - cyScreen, e.clientX - cxScreen) * 180) / Math.PI;
    const baseAngle = el.angle;

    const onMove = (ev: PointerEvent) => {
      const ang = (Math.atan2(ev.clientY - cyScreen, ev.clientX - cxScreen) * 180) / Math.PI;
      let next = baseAngle + (ang - startPointerAngle);
      if (ev.shiftKey) {
        next = Math.round(next / 15) * 15;
      } else {
        const snapTargets = [0, 90, -90, 180, -180];
        for (const t of snapTargets) {
          if (Math.abs(next - t) < 3) {
            next = t;
            break;
          }
        }
      }
      const rounded = Math.round(normalizeAngle(next) * 10) / 10;
      useEditorStore.getState().updateElements([el.id], (item) => ({ ...item, angle: rounded }), false);
    };

    const onUp = () => {
      useEditorStore.getState().endGesture();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handles: Handle[] =
    el.type === 'text' ? ['nw', 'ne', 'se', 'sw', 'e', 'w'] : ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

  const inv = 1 / zoom;
  const selectionColor = el.locked ? '#F59E0B' : '#7C5CFF';

  return (
    <div
      style={{
        position: 'absolute',
        left: el.x,
        top: el.y,
        width: el.width,
        height: el.type === 'text' ? undefined : el.height,
        opacity: el.opacity,
        transform: `rotate(${el.angle}deg)`,
        transformOrigin: 'center center',
        zIndex: isEditing ? 5 : undefined,
        cursor: el.locked ? 'default' : dragging ? 'grabbing' : spacePressed.current ? 'grab' : isEditing ? 'text' : 'move',
        touchAction: 'none',
      }}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onPointerDown={startMove}
      onDoubleClick={(e) => {
        if (el.type !== 'text' || el.locked) return;
        e.stopPropagation();
        useEditorStore.getState().setEditing(el.id);
        setTimeout(() => {
          textareaRef.current?.focus();
          textareaRef.current?.select();
        }, 0);
      }}
    >
      {/* Content */}
      <div style={{ width: '100%', height: el.type === 'text' ? undefined : '100%', visibility: isEditing ? 'hidden' : 'visible' }}>
        <ElementContent el={el} onMeasureHeight={onMeasureHeight} />
      </div>

      {/* Inline text editor */}
      {isEditing && el.type === 'text' && (
        <textarea
          ref={(node) => {
            textareaRef.current = node;
            if (node && !node.dataset.focused) {
              node.dataset.focused = '1';
              node.focus();
              node.select();
            }
          }}
          value={el.content}
          onChange={(e) => {
            const val = e.target.value;
            useEditorStore.getState().mutateDoc(
              (d) => {
                d.elements = d.elements.map((item) =>
                  item.id === el.id && item.type === 'text'
                    ? { ...item, content: val, name: val.split('\n')[0].slice(0, 20) || 'Text' }
                    : item,
                );
                return d;
              },
              false,
            );
          }}
          onFocus={() => useEditorStore.getState().beginGesture()}
          onBlur={() => {
            useEditorStore.getState().endGesture();
            useEditorStore.getState().setEditing(null);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Escape') {
              e.preventDefault();
              (e.target as HTMLTextAreaElement).blur();
            }
          }}
          onPointerDown={(e) => {
            if (!spacePressed.current) e.stopPropagation();
          }}
          spellCheck={false}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: '100%',
            height: '100%',
            minHeight: el.fontSize * el.lineHeight,
            fontFamily: el.fontFamily,
            fontSize: el.fontSize,
            fontWeight: el.fontWeight,
            fontStyle: el.fontStyle,
            textDecoration: el.textDecoration === 'none' ? undefined : el.textDecoration,
            textAlign: el.textAlign,
            textTransform: el.textTransform,
            color: el.color,
            lineHeight: el.lineHeight,
            letterSpacing: `${el.letterSpacing}px`,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            resize: 'none',
            overflow: 'hidden',
            padding: 0,
            margin: 0,
            whiteSpace: 'pre-wrap',
            overflowWrap: 'break-word',
          }}
        />
      )}

      {/* Hover outline */}
      {hovered && !isSelected && !spacePressed.current && !dragging && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            border: `${1 * inv}px solid rgba(124,92,255,0.6)`,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Selection frame */}
      {isSelected && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            border: `${1.5 * inv}px solid ${selectionColor}`,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Locked badge */}
      {isSelected && el.locked && (
        <div
          style={{
            position: 'absolute',
            top: -28 * inv,
            left: '50%',
            transform: `translateX(-50%)`,
            background: '#F59E0B',
            color: '#111',
            borderRadius: 4 * inv,
            padding: `${3 * inv}px ${6 * inv}px`,
            display: 'flex',
            alignItems: 'center',
            pointerEvents: 'none',
          }}
        >
          <Lock size={11 * inv} />
        </div>
      )}

      {/* Resize + rotate handles */}
      {isOnlySelected && !el.locked && !isEditing && !spacePressed.current && (
        <>
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: -22 * inv,
              width: 1.5 * inv,
              height: 22 * inv,
              background: '#7C5CFF',
              transform: 'translateX(-50%)',
              pointerEvents: 'none',
            }}
          />
          <div
            data-testid="rotate-handle"
            title="Drag to rotate · Shift to snap 15°"
            onPointerDown={startRotate}
            style={{
              position: 'absolute',
              left: '50%',
              top: -24 * inv,
              width: 12 * inv,
              height: 12 * inv,
              background: '#ffffff',
              border: `${1.5 * inv}px solid #7C5CFF`,
              borderRadius: '50%',
              transform: 'translate(-50%, -50%)',
              cursor: 'grab',
            }}
          />
          {handles.map((h) => (
            <div
              key={h}
              data-testid={`handle-${h}`}
              onPointerDown={(e) => startResize(e, h)}
              style={{
                position: 'absolute',
                left: HANDLE_POS[h].left,
                top: HANDLE_POS[h].top,
                width: 8 * inv,
                height: 8 * inv,
                background: '#ffffff',
                border: `${1.5 * inv}px solid #7C5CFF`,
                borderRadius: 1.5 * inv,
                transform: 'translate(-50%, -50%)',
                cursor: HANDLE_POS[h].cursor,
              }}
            />
          ))}
        </>
      )}
    </div>
  );
}
