import { useState } from 'react';
import {
  AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpToLine,
  Bold, CaseUpper, Copy, Italic, Lock, LockOpen, RotateCcw, Trash2, Underline, X,
} from 'lucide-react';
import type { AlignAction, EditorElement, ShadowPreset } from '../types/editor';
import { FONTS, FORMAT_PRESETS, GRADIENT_PRESETS } from '../data/fonts';
import { TEMPLATES } from '../data/templates';
import { useEditorStore } from '../store/useEditorStore';
import { ColorControl, NumberInput, Section, SelectControl, Segmented, SliderControl } from './ui/Controls';

function AlignIcon({ type }: { type: AlignAction }) {
  if (type === 'left' || type === 'top') {
    return type === 'left' ? (
      <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="2" width="1.8" height="12" /><rect x="5" y="3" width="8" height="4" /><rect x="5" y="9" width="5" height="4" /></svg>
    ) : (
      <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="1" width="12" height="1.8" /><rect x="3" y="5" width="4" height="8" /><rect x="9" y="5" width="4" height="5" /></svg>
    );
  }
  if (type === 'centerX' || type === 'middleY') {
    return type === 'centerX' ? (
      <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><rect x="7.1" y="2" width="1.8" height="12" /><rect x="3" y="3" width="10" height="4" /><rect x="5" y="9" width="6" height="4" /></svg>
    ) : (
      <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="7.1" width="12" height="1.8" /><rect x="3" y="3" width="4" height="10" /><rect x="9" y="5" width="4" height="6" /></svg>
    );
  }
  return type === 'right' ? (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><rect x="13.2" y="2" width="1.8" height="12" /><rect x="3" y="3" width="8" height="4" /><rect x="6" y="9" width="5" height="4" /></svg>
  ) : (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="13.2" width="12" height="1.8" /><rect x="3" y="3" width="4" height="8" /><rect x="9" y="6" width="4" height="5" /></svg>
  );
}

function CanvasSizeFields() {
  const doc = useEditorStore((s) => s.doc);
  const [w, setW] = useState(String(doc.width));
  const [h, setH] = useState(String(doc.height));

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <NumberInput label="W" value={Number(w) || doc.width} min={50} max={10000} onChange={(v) => setW(String(v))} />
        <NumberInput label="H" value={Number(h) || doc.height} min={50} max={10000} onChange={(v) => setH(String(v))} />
      </div>
      <button
        type="button"
        onClick={() => {
          const nw = Number(w);
          const nh = Number(h);
          if (nw >= 50 && nh >= 50 && (nw !== doc.width || nh !== doc.height)) {
            useEditorStore.getState().setCanvasSize(nw, nh);
          }
        }}
        className="h-8 w-full rounded-md bg-studio-input text-xs font-medium text-neutral-200 transition hover:bg-studio-hover"
      >
        Apply custom size ({w} × {h})
      </button>
      {Number(w) !== doc.width || Number(h) !== doc.height ? (
        <button type="button" onClick={() => { setW(String(doc.width)); setH(String(doc.height)); }} className="text-[10.5px] text-studio-muted hover:text-white">
          Reset fields to current
        </button>
      ) : null}
    </div>
  );
}

function PageSettings({ showHint }: { showHint: boolean }) {
  const doc = useEditorStore((s) => s.doc);
  const showGrid = useEditorStore((s) => s.showGrid);
  const snapEnabled = useEditorStore((s) => s.snapEnabled);

  return (
    <>
      {showHint && (
        <div className="border-b border-studio-border px-4 py-3.5">
          <p className="text-xs font-medium text-neutral-200">No element selected</p>
          <p className="mt-1 text-[11px] leading-relaxed text-studio-muted">
            Click an element on the artboard to edit its properties, or adjust the canvas below.
          </p>
        </div>
      )}
      <Section title="Canvas format">
        <div className="space-y-1.5">
          {FORMAT_PRESETS.map((p) => {
            const active = doc.width === p.width && doc.height === p.height;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => useEditorStore.getState().setCanvasSize(p.width, p.height)}
                className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs transition ${
                  active ? 'bg-studio-accent/20 text-white ring-1 ring-studio-accent' : 'bg-studio-input text-neutral-200 hover:bg-studio-hover'
                }`}
              >
                <span className="font-medium">{p.label}</span>
                <span className="font-mono text-[10.5px] text-studio-muted">{p.width}×{p.height}</span>
              </button>
            );
          })}
        </div>
        <CanvasSizeFields key={`${doc.width}-${doc.height}`} />
      </Section>

      <Section title="Background">
        {doc.background.type === 'color' ? (
          <ColorControl label="Color" value={doc.background.value} onChange={(c) => useEditorStore.getState().setBackground({ type: 'color', value: c, overlay: '' })} />
        ) : (
          <button
            type="button"
            onClick={() => useEditorStore.getState().setBackground({ type: 'color', value: '#F2EDE4', overlay: '' })}
            className="h-8 w-full rounded-md bg-studio-input text-xs text-neutral-200 hover:bg-studio-hover"
          >
            Switch to solid color
          </button>
        )}
        <div className="grid grid-cols-2 gap-1.5">
          {GRADIENT_PRESETS.slice(0, 6).map((g, i) => (
            <button
              key={i}
              type="button"
              onClick={() => useEditorStore.getState().setBackground({ type: 'gradient', value: g, overlay: '' })}
              className="h-8 rounded ring-1 ring-white/10 hover:ring-studio-accent-bright"
              style={{ background: g }}
              title="Apply gradient"
            />
          ))}
        </div>
      </Section>

      <Section title="Editor view">
        <label className="flex cursor-pointer items-center justify-between text-xs text-neutral-200">
          <span>Layout grid overlay</span>
          <input type="checkbox" checked={showGrid} onChange={() => useEditorStore.getState().toggleGrid()} className="accent-[#6E56CF]" />
        </label>
        <label className="flex cursor-pointer items-center justify-between text-xs text-neutral-200">
          <span>Smart snap guides</span>
          <input type="checkbox" checked={snapEnabled} onChange={() => useEditorStore.getState().toggleSnap()} className="accent-[#6E56CF]" />
        </label>
      </Section>

      <Section title="Reset">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => useEditorStore.getState().loadTemplate(TEMPLATES[0])}
            className="rounded-md bg-studio-input py-2 text-xs font-medium text-neutral-200 hover:bg-studio-hover"
          >
            Starter template
          </button>
          <button
            type="button"
            onClick={() => useEditorStore.getState().clearCanvas()}
            className="rounded-md border border-red-500/25 bg-red-500/10 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20"
          >
            Clear canvas
          </button>
        </div>
      </Section>
    </>
  );
}

function ElementInspector({ element }: { element: EditorElement }) {
  const patchSelected = useEditorStore((s) => s.patchSelected);
  const updateElements = useEditorStore((s) => s.updateElements);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const beginGesture = useEditorStore((s) => s.beginGesture);
  const endGesture = useEditorStore((s) => s.endGesture);

  const patchText = (patch: Record<string, unknown>) => {
    updateElements(selectedIds, (el) => (el.type === 'text' ? ({ ...el, ...patch } as EditorElement) : el));
  };

  const fontObj = element.type === 'text' ? FONTS.find((f) => f.value === element.fontFamily) : undefined;

  return (
    <>
      {element.locked && (
        <div className="border-b border-studio-border bg-amber-500/10 px-4 py-2.5">
          <button
            type="button"
            onClick={() => patchSelected({ locked: false })}
            className="flex items-center gap-2 text-xs font-medium text-amber-300 hover:text-amber-200"
          >
            <LockOpen size={13} /> Locked — click to unlock
          </button>
        </div>
      )}
      {selectedIds.length > 1 && (
        <div className="border-b border-studio-border px-4 py-2 text-[11px] text-[#C4B5FD]">
          {selectedIds.length} elements selected · editing primary
        </div>
      )}

      <Section title="Position & size">
        <div className="grid grid-cols-2 gap-2">
          <NumberInput label="X" value={element.x} onChange={(v) => patchSelected({ x: Math.round(v) })} />
          <NumberInput label="Y" value={element.y} onChange={(v) => patchSelected({ y: Math.round(v) })} />
          <NumberInput
            label="W"
            value={element.width}
            min={16}
            onChange={(v) => {
              if (element.type === 'text') {
                patchSelected({ width: Math.round(v) });
              } else {
                patchSelected({ width: Math.round(v) });
              }
            }}
          />
          {element.type === 'text' ? (
            <div className="flex h-8 flex-1 items-center rounded-md bg-studio-input/50 px-2 text-[11px] text-studio-muted" title="Text height adapts to content">
              H auto
            </div>
          ) : (
            <NumberInput label="H" value={element.height} min={16} onChange={(v) => patchSelected({ height: Math.round(v) })} />
          )}
        </div>
        <div className="flex items-center gap-2">
          <NumberInput label="Angle" value={element.angle} min={-180} max={180} onChange={(v) => patchSelected({ angle: v })} suffix="°" />
          <button
            type="button"
            title="Reset rotation"
            onClick={() => patchSelected({ angle: 0 })}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-studio-input text-studio-muted hover:bg-studio-hover hover:text-white"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </Section>

      <Section title="Align">
        <div className="grid grid-cols-6 gap-1">
          {(
            [
              ['left', 'Align left'],
              ['centerX', 'Align center horizontally'],
              ['right', 'Align right'],
              ['top', 'Align top'],
              ['middleY', 'Align middle vertically'],
              ['bottom', 'Align bottom'],
            ] as [AlignAction, string][]
          ).map(([action, title]) => (
            <button
              key={action}
              type="button"
              title={title}
              onClick={() => useEditorStore.getState().alignSelected(action)}
              className="flex h-8 items-center justify-center rounded bg-studio-input text-neutral-300 transition hover:bg-studio-hover hover:text-white"
            >
              <AlignIcon type={action} />
            </button>
          ))}
        </div>
      </Section>

      {element.type === 'text' && (
        <Section title="Text style">
          <textarea
            value={element.content}
            onChange={(e) => patchText({ content: e.target.value, name: e.target.value.split('\n')[0].slice(0, 20) || 'Text' })}
            rows={2}
            className="tool-scroll w-full resize-y rounded-md bg-studio-input px-2.5 py-2 text-xs text-neutral-100 outline-none focus:ring-1 focus:ring-studio-accent"
            aria-label="Text content"
          />
          <SelectControl
            value={element.fontFamily}
            options={FONTS.map((f) => ({ label: f.label, value: f.value }))}
            onChange={(v) => {
              const f = FONTS.find((x) => x.value === v);
              const fontWeight = f && !f.weights.includes(element.fontWeight) ? f.weights[0] : element.fontWeight;
              patchText({ fontFamily: v, fontWeight });
            }}
          />
          <SelectControl
            value={String(element.fontWeight)}
            options={(fontObj?.weights ?? [400, 700]).map((w) => ({ label: w >= 700 ? `Bold ${w}` : w === 400 ? 'Regular 400' : `Weight ${w}`, value: String(w) }))}
            onChange={(v) => patchText({ fontWeight: Number(v) })}
          />
          <div className="grid grid-cols-2 gap-2">
            <NumberInput label="Size" value={element.fontSize} min={8} max={600} onChange={(v) => patchText({ fontSize: Math.round(v) })} />
            <NumberInput label="Line" value={element.lineHeight} min={0.5} max={3} step={0.05} onChange={(v) => patchText({ lineHeight: v })} />
          </div>
          <NumberInput label="Tracking" value={element.letterSpacing} min={-20} max={40} step={0.5} onChange={(v) => patchText({ letterSpacing: v })} suffix="px" />
          <div className="flex gap-1">
            <button
              type="button"
              title="Bold"
              onClick={() => patchText({ fontWeight: element.fontWeight >= 700 ? 400 : 700 })}
              className={`flex h-8 flex-1 items-center justify-center rounded-md transition ${element.fontWeight >= 700 ? 'bg-studio-accent text-white' : 'bg-studio-input text-neutral-300 hover:bg-studio-hover'}`}
            >
              <Bold size={13} />
            </button>
            <button
              type="button"
              title="Italic"
              onClick={() => patchText({ fontStyle: element.fontStyle === 'italic' ? 'normal' : 'italic' })}
              className={`flex h-8 flex-1 items-center justify-center rounded-md transition ${element.fontStyle === 'italic' ? 'bg-studio-accent text-white' : 'bg-studio-input text-neutral-300 hover:bg-studio-hover'}`}
            >
              <Italic size={13} />
            </button>
            <button
              type="button"
              title="Underline"
              onClick={() => patchText({ textDecoration: element.textDecoration === 'underline' ? 'none' : 'underline' })}
              className={`flex h-8 flex-1 items-center justify-center rounded-md transition ${element.textDecoration === 'underline' ? 'bg-studio-accent text-white' : 'bg-studio-input text-neutral-300 hover:bg-studio-hover'}`}
            >
              <Underline size={13} />
            </button>
            <button
              type="button"
              title="Uppercase"
              onClick={() => patchText({ textTransform: element.textTransform === 'uppercase' ? 'none' : 'uppercase' })}
              className={`flex h-8 flex-1 items-center justify-center rounded-md transition ${element.textTransform === 'uppercase' ? 'bg-studio-accent text-white' : 'bg-studio-input text-neutral-300 hover:bg-studio-hover'}`}
            >
              <CaseUpper size={15} />
            </button>
          </div>
          <Segmented
            value={element.textAlign}
            options={[
              { value: 'left', label: <AlignLeft size={14} />, title: 'Align left' },
              { value: 'center', label: <AlignCenter size={14} />, title: 'Align center' },
              { value: 'right', label: <AlignRight size={14} />, title: 'Align right' },
            ]}
            onChange={(v) => patchText({ textAlign: v })}
          />
          <ColorControl label="Color" value={element.color} onChange={(c) => patchText({ color: c })} onLiveChange={(c) => updateElements(selectedIds, (el) => (el.type === 'text' ? { ...el, color: c } : el), false)} />
          <ColorControl
            label="Fill"
            value={element.backgroundColor}
            allowTransparent
            onChange={(c) => patchText({ backgroundColor: c })}
          />
        </Section>
      )}

      <Section title="Appearance">
        <SliderControl
          label="Opacity"
          value={element.opacity * 100}
          min={5}
          max={100}
          onChange={(v) => patchSelected({ opacity: v / 100 }, false)}
          onGestureStart={beginGesture}
          onGestureEnd={endGesture}
        />
        {element.type !== 'image' && (
          <SelectControl
            value={element.shadow}
            options={[
              { label: 'No shadow', value: 'none' },
              { label: 'Soft shadow', value: 'soft' },
              { label: 'Medium shadow', value: 'medium' },
              { label: 'Brutalist hard offset', value: 'hard' },
              { label: 'Deep float', value: 'float' },
            ]}
            onChange={(v) => patchSelected({ shadow: v as ShadowPreset })}
          />
        )}

        {element.type === 'shape' && element.shape === 'line' && (
          <>
            <ColorControl label="Color" value={element.fill} onChange={(c) => patchSelected({ fill: c })} />
            <NumberInput label="Thickness" value={element.strokeWidth || 10} min={1} max={120} onChange={(v) => patchSelected({ strokeWidth: v, height: Math.max(24, v * 2) })} suffix="px" />
          </>
        )}

        {element.type === 'shape' && element.shape !== 'line' && (
          <>
            <ColorControl label="Fill" value={element.fill} onChange={(c) => patchSelected({ fill: c })} allowTransparent />
            <ColorControl label="Border" value={element.stroke} allowTransparent onChange={(c) => patchSelected({ stroke: c, strokeWidth: c !== 'transparent' && element.strokeWidth === 0 ? 4 : element.strokeWidth })} />
            {element.stroke !== 'transparent' && (
              <NumberInput label="Stroke" value={element.strokeWidth} min={1} max={60} onChange={(v) => patchSelected({ strokeWidth: v })} suffix="px" />
            )}
            {element.shape === 'rect' && (
              <NumberInput label="Radius" value={element.radius} min={0} max={300} onChange={(v) => patchSelected({ radius: v })} suffix="px" />
            )}
            <SliderControl
              label="Blur glow"
              value={element.blur}
              min={0}
              max={80}
              unit="px"
              onChange={(v) => patchSelected({ blur: v }, false)}
              onGestureStart={beginGesture}
              onGestureEnd={endGesture}
            />
          </>
        )}

        {element.type === 'image' && (
          <>
            <NumberInput label="Radius" value={element.radius} min={0} max={500} onChange={(v) => patchSelected({ radius: v })} suffix="px" />
            <SelectControl
              value={element.objectFit}
              options={[
                { label: 'Fill crop (cover)', value: 'cover' },
                { label: 'Fit inside (contain)', value: 'contain' },
              ]}
              onChange={(v) => patchSelected({ objectFit: v })}
            />
            <SliderControl
              label="Brightness"
              value={element.brightness}
              min={30}
              max={160}
              onChange={(v) => patchSelected({ brightness: v }, false)}
              onGestureStart={beginGesture}
              onGestureEnd={endGesture}
            />
            <SliderControl
              label="Grayscale"
              value={element.grayscale}
              min={0}
              max={100}
              onChange={(v) => patchSelected({ grayscale: v }, false)}
              onGestureStart={beginGesture}
              onGestureEnd={endGesture}
            />
            <SelectControl
              value={element.shadow}
              options={[
                { label: 'No shadow', value: 'none' },
                { label: 'Soft shadow', value: 'soft' },
                { label: 'Medium shadow', value: 'medium' },
                { label: 'Deep float', value: 'float' },
              ]}
              onChange={(v) => patchSelected({ shadow: v as ShadowPreset })}
            />
          </>
        )}

        {element.type === 'icon' && (
          <>
            <ColorControl label="Color" value={element.color} onChange={(c) => patchSelected({ color: c })} />
            <SliderControl
              label="Stroke weight"
              value={element.strokeWidth}
              min={1}
              max={4}
              unit=""
              onChange={(v) => patchSelected({ strokeWidth: Math.round(v * 2) / 2 }, false)}
              onGestureStart={beginGesture}
              onGestureEnd={endGesture}
            />
          </>
        )}
      </Section>

      <Section title="Layer order & actions">
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              ['back', ArrowDownToLine, 'Send to back'],
              ['backward', ArrowDown, 'Send backward'],
              ['forward', ArrowUp, 'Bring forward'],
              ['front', ArrowUpToLine, 'Bring to front'],
            ] as const
          ).map(([action, Icon, title]) => (
            <button
              key={action}
              type="button"
              title={title}
              onClick={() => useEditorStore.getState().reorderSelected(action)}
              className="flex h-8 items-center justify-center rounded-md bg-studio-input text-neutral-300 hover:bg-studio-hover hover:text-white"
            >
              <Icon size={14} />
            </button>
          ))}
        </div>
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() => patchSelected({ locked: !element.locked })}
            className="flex h-8 flex-1 items-center justify-center gap-1 rounded-md bg-studio-input text-[11px] font-medium text-neutral-200 hover:bg-studio-hover"
          >
            {element.locked ? <LockOpen size={12} /> : <Lock size={12} />} {element.locked ? 'Unlock' : 'Lock'}
          </button>
          <button
            type="button"
            title="Duplicate"
            onClick={() => useEditorStore.getState().duplicateSelected()}
            className="flex h-8 w-9 items-center justify-center rounded-md bg-studio-input text-neutral-200 hover:bg-studio-hover"
          >
            <Copy size={13} />
          </button>
          <button
            type="button"
            title="Delete"
            onClick={() => useEditorStore.getState().deleteSelected()}
            className="flex h-8 w-9 items-center justify-center rounded-md bg-red-500/10 text-red-400 hover:bg-red-500/20"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </Section>
    </>
  );
}

export function Inspector() {
  const rightTab = useEditorStore((s) => s.rightTab);
  const doc = useEditorStore((s) => s.doc);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const inspectorOpen = useEditorStore((s) => s.inspectorOpen);

  const selectedElements = doc.elements.filter((e) => selectedIds.includes(e.id));
  const primary = selectedElements[selectedElements.length - 1];

  return (
    <aside
      data-testid="inspector"
      className={`${
        inspectorOpen ? 'flex' : 'hidden'
      } z-30 w-[272px] shrink-0 flex-col border-l border-studio-border bg-studio-panel xl:flex max-xl:fixed max-xl:bottom-0 max-xl:right-0 max-xl:top-14 max-xl:shadow-2xl`}
    >
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-studio-border px-4">
        <div className="flex h-full items-center gap-5">
          <button
            type="button"
            onClick={() => useEditorStore.getState().setRightTab('design')}
            className={`relative h-full text-xs font-medium transition ${rightTab === 'design' ? 'text-white' : 'text-studio-muted hover:text-neutral-200'}`}
          >
            Design
            {rightTab === 'design' && <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-studio-accent-bright" />}
          </button>
          <button
            type="button"
            onClick={() => useEditorStore.getState().setRightTab('page')}
            className={`relative h-full text-xs font-medium transition ${rightTab === 'page' ? 'text-white' : 'text-studio-muted hover:text-neutral-200'}`}
          >
            Page
            {rightTab === 'page' && <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-studio-accent-bright" />}
          </button>
        </div>
        <button
          type="button"
          onClick={() => useEditorStore.getState().setInspectorOpen(false)}
          className="rounded p-1 text-studio-muted hover:bg-white/5 hover:text-white xl:hidden"
          title="Close inspector"
        >
          <X size={14} />
        </button>
      </div>
      <div className="tool-scroll flex-1 overflow-y-auto">
        {rightTab === 'page' ? (
          <PageSettings showHint={false} />
        ) : primary ? (
          <ElementInspector element={primary} />
        ) : (
          <PageSettings showHint={true} />
        )}
      </div>
      {rightTab !== 'page' && primary && (
        <div className="border-t border-studio-border px-4 py-2.5 text-[10px] text-studio-muted">
          Tip: Hold Shift while resizing to keep proportions
        </div>
      )}
    </aside>
  );
}
