import { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Grid3X3, Magnet, Maximize2, Minus, Plus } from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';
import { InteractiveElement } from './InteractiveElement';
import { PageBackgroundLayer } from './ElementContent';
import { ContextToolbar } from './ContextToolbar';
import { processImageFile } from '../utils/imageUpload';

export function Workspace() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const artboardRef = useRef<HTMLDivElement>(null);
  const spacePressed = useRef(false);
  const [isSpaceDown, setIsSpaceDown] = useState(false);
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const doc = useEditorStore((s) => s.doc);
  const zoom = useEditorStore((s) => s.zoom);
  const pan = useEditorStore((s) => s.pan);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const guides = useEditorStore((s) => s.guides);
  const showGrid = useEditorStore((s) => s.showGrid);
  const snapEnabled = useEditorStore((s) => s.snapEnabled);
  const canvasRevision = useEditorStore((s) => s.canvasRevision);

  const fitView = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const st = useEditorStore.getState();
    const w = vp.clientWidth;
    const h = vp.clientHeight;
    if (w <= 0 || h <= 0) return;
    const fit = Math.min((w - 110) / st.doc.width, (h - 170) / st.doc.height);
    st.setZoom(Math.min(2, Math.max(0.08, Math.round(fit * 1000) / 1000)));
    st.setPan({ x: 0, y: 0 });
  }, []);

  // Fit on first mount and when template/canvas size changes
  useEffect(() => {
    const raf = requestAnimationFrame(fitView);
    return () => cancelAnimationFrame(raf);
  }, [canvasRevision, fitView]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      if (e.code === 'Space' && !inField) {
        e.preventDefault();
        spacePressed.current = true;
        setIsSpaceDown(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spacePressed.current = false;
        setIsSpaceDown(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onKeyUp as EventListener);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onKeyUp as EventListener);
    };
  }, []);

  // Wheel zoom / pan
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const st = useEditorStore.getState();
      if (e.ctrlKey || e.metaKey) {
        const factor = e.deltaY < 0 ? 1.08 : 1 / 1.08;
        st.setZoom(st.zoom * factor);
      } else {
        st.panBy(-e.deltaX, -e.deltaY);
      }
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, []);

  const startPanOrMarquee = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.button !== 1) return;
    const st = useEditorStore.getState();

    if (spacePressed.current || e.button === 1) {
      const startX = e.clientX;
      const startY = e.clientY;
      const basePan = { ...st.pan };
      const onMove = (ev: PointerEvent) => {
        st.setPan({ x: basePan.x + (ev.clientX - startX), y: basePan.y + (ev.clientY - startY) });
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      return;
    }

    if (st.editingId) st.setEditing(null);
    const rect = artboardRef.current!.getBoundingClientRect();
    const sx = (e.clientX - rect.left) / zoom;
    const sy = (e.clientY - rect.top) / zoom;
    if (!e.shiftKey) st.select([]);
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const cx = (ev.clientX - rect.left) / zoom;
      const cy = (ev.clientY - rect.top) / zoom;
      if (!moved && Math.hypot((cx - sx) * zoom, (cy - sy) * zoom) < 3) return;
      moved = true;
      setMarquee({ x: Math.min(sx, cx), y: Math.min(sy, cy), w: Math.abs(cx - sx), h: Math.abs(cy - sy) });
    };
    const onUp = (ev: PointerEvent) => {
      if (moved) {
        const cx = (ev.clientX - rect.left) / zoom;
        const cy = (ev.clientY - rect.top) / zoom;
        const box = { x1: Math.min(sx, cx), y1: Math.min(sy, cy), x2: Math.max(sx, cx), y2: Math.max(sy, cy) };
        const hits = st.doc.elements
          .filter(
            (el) =>
              !el.hidden &&
              !el.locked &&
              el.x < box.x2 &&
              el.x + el.width > box.x1 &&
              el.y < box.y2 &&
              el.y + el.height > box.y1,
          )
          .map((el) => el.id);
        useEditorStore.getState().select(e.shiftKey ? Array.from(new Set([...st.selectedIds, ...hits])) : hits);
      }
      setMarquee(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleMeasureHeight = useCallback((id: string, height: number) => {
    useEditorStore.getState().updateElements([id], (el) => ({ ...el, height }), false);
  }, []);

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    try {
      const { url, width, height } = await processImageFile(file);
      useEditorStore.getState().addUploadedImage(url, width, height);
      useEditorStore.getState().showToast('Image added to canvas');
    } catch {
      useEditorStore.getState().showToast('Could not import this image');
    }
  };

  const singleSelected = selectedIds.length === 1 ? doc.elements.find((e) => e.id === selectedIds[0]) : undefined;

  return (
    <div
      ref={viewportRef}
      data-testid="workspace"
      className={`dot-desk relative flex min-w-0 flex-1 items-center justify-center overflow-hidden select-none ${
        isSpaceDown ? 'cursor-grab' : ''
      } ${dragOver ? 'ring-2 ring-inset ring-studio-accent-bright' : ''}`}
      onPointerDownCapture={(e) => {
        // Panning from empty desk outside artboard
        if (spacePressed.current || e.button === 1) startPanOrMarquee(e);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      {/* Centered artboard wrapper sized in screen pixels */}
      <div
        style={{
          width: doc.width * zoom,
          height: doc.height * zoom,
          transform: `translate(${pan.x}px, ${pan.y}px)`,
        }}
        className="relative shrink-0"
      >
        <div
          id="forma-artboard"
          ref={artboardRef}
          data-testid="artboard"
          onPointerDown={(e) => {
            if (e.target !== e.currentTarget && e.target !== artboardRef.current) {
              // Background layer div is also a child — allow background clicks to marquee/deselect
              const elTarget = e.target as HTMLElement;
              if (elTarget.closest('[data-element-node]')) return;
            }
            startPanOrMarquee(e);
          }}
          style={{
            width: doc.width,
            height: doc.height,
            transform: `scale(${zoom})`,
            transformOrigin: '0 0',
            backgroundColor: '#ffffff',
          }}
          className="relative overflow-hidden shadow-[0_30px_90px_rgba(0,0,0,0.55)] ring-1 ring-white/10"
        >
          <PageBackgroundLayer background={doc.background} width={doc.width} height={doc.height} />

          {showGrid && (
            <div className="pointer-events-none absolute inset-0" style={{ width: doc.width, height: doc.height }}>
              {[1 / 3, 2 / 3].map((f) => (
                <div key={`v-${f}`} style={{ position: 'absolute', left: doc.width * f, top: 0, width: 2 / zoom, height: doc.height, background: 'rgba(124,92,255,0.35)' }} />
              ))}
              {[1 / 3, 2 / 3].map((f) => (
                <div key={`h-${f}`} style={{ position: 'absolute', top: doc.height * f, left: 0, height: 2 / zoom, width: doc.width, background: 'rgba(124,92,255,0.35)' }} />
              ))}
              <div style={{ position: 'absolute', left: doc.width / 2, top: 0, width: 1 / zoom, height: doc.height, background: 'rgba(124,92,255,0.25)' }} />
              <div style={{ position: 'absolute', top: doc.height / 2, left: 0, height: 1 / zoom, width: doc.width, background: 'rgba(124,92,255,0.25)' }} />
            </div>
          )}

          {doc.elements.map((el) =>
            el.hidden ? null : (
              <div key={el.id} data-element-node={el.id} style={{ display: 'contents' }}>
                <InteractiveElement
                  el={el}
                  artboardRef={artboardRef}
                  spacePressed={spacePressed}
                  onMeasureHeight={handleMeasureHeight}
                />
              </div>
            ),
          )}

          {/* Alignment snap guides */}
          {guides.v.map((x, i) => (
            <div
              key={`gv-${i}`}
              style={{
                position: 'absolute',
                left: x,
                top: -2000,
                width: 1.5 / zoom,
                height: doc.height + 4000,
                background: '#F43F5E',
                pointerEvents: 'none',
              }}
            />
          ))}
          {guides.h.map((y, i) => (
            <div
              key={`gh-${i}`}
              style={{
                position: 'absolute',
                top: y,
                left: -2000,
                height: 1.5 / zoom,
                width: doc.width + 4000,
                background: '#F43F5E',
                pointerEvents: 'none',
              }}
            />
          ))}

          {marquee && (
            <div
              style={{
                position: 'absolute',
                left: marquee.x,
                top: marquee.y,
                width: marquee.w,
                height: marquee.h,
                border: `${1.5 / zoom}px solid #7C5CFF`,
                background: 'rgba(124,92,255,0.1)',
                pointerEvents: 'none',
              }}
            />
          )}
        </div>
      </div>

      {/* Floating context toolbar */}
      {singleSelected && <ContextToolbar el={singleSelected} />}

      {/* Bottom zoom pill */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-studio-border bg-[#191A21]/95 p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur"
      >
        <button
          type="button"
          title="Zoom out"
          onClick={() => useEditorStore.getState().setZoom(zoom / 1.15)}
          className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-300 hover:bg-white/10 hover:text-white"
        >
          <Minus size={15} />
        </button>
        <button
          type="button"
          title="Reset to 100%"
          onClick={() => useEditorStore.getState().setZoom(1)}
          className="h-8 min-w-[52px] rounded-md px-1.5 text-xs font-medium text-neutral-200 hover:bg-white/10"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          title="Zoom in"
          onClick={() => useEditorStore.getState().setZoom(zoom * 1.15)}
          className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-300 hover:bg-white/10 hover:text-white"
        >
          <Plus size={15} />
        </button>
        <button
          type="button"
          title="Fit to screen"
          onClick={fitView}
          className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-neutral-200 hover:bg-white/10"
        >
          <Maximize2 size={13} className="text-studio-muted" /> Fit
        </button>
        <div className="mx-1 h-5 w-px bg-studio-border" />
        <button
          type="button"
          title="Toggle 3×3 layout grid"
          onClick={() => useEditorStore.getState().toggleGrid()}
          className={`flex h-8 w-8 items-center justify-center rounded-md transition ${showGrid ? 'bg-studio-accent/25 text-[#B7A6FF]' : 'text-neutral-300 hover:bg-white/10'}`}
        >
          <Grid3X3 size={15} />
        </button>
        <button
          type="button"
          title="Smart snap guides"
          onClick={() => useEditorStore.getState().toggleSnap()}
          className={`flex h-8 w-8 items-center justify-center rounded-md transition ${snapEnabled ? 'bg-studio-accent/25 text-[#B7A6FF]' : 'text-neutral-300 hover:bg-white/10'}`}
        >
          {snapEnabled ? <Magnet size={15} /> : <Crosshair size={15} />}
        </button>
      </div>

      {/* Subtle canvas meta bottom-right */}
      <div className="pointer-events-none absolute bottom-5 right-4 hidden rounded-md bg-black/40 px-2.5 py-1 font-mono text-[10.5px] text-studio-muted xl:block">
        {doc.width} × {doc.height} · {doc.elements.length} layers
      </div>
    </div>
  );
}
