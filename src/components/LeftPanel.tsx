import { useEffect, useRef, useState } from 'react';
import {
  Eye, EyeOff, Image as ImageIcon, Lock, Plus, Search, Star, Square, Circle,
  Diamond, Type, Upload, X, LockOpen, Shapes as ShapesIcon, Layers,
} from 'lucide-react';
import type { EditorElement, ShapeKind } from '../types/editor';
import { TEMPLATES, TEXT_PRESETS } from '../data/templates';
import { GRADIENT_PRESETS, SWATCH_COLORS } from '../data/fonts';
import { ICON_CATALOG } from '../data/icons';
import { useEditorStore } from '../store/useEditorStore';
import { StaticDocContent } from './ElementContent';
import { ColorControl } from './ui/Controls';
import { getImageSize, processImageFile } from '../utils/imageUpload';

const ART_ASSETS = [
  { src: '/assets/art-chrome-iris.jpg', label: 'Chrome Iris' },
  { src: '/assets/art-warm-mesh.jpg', label: 'Terracotta Form' },
  { src: '/assets/art-gradient-mesh.jpg', label: 'Aurora Silk' },
  { src: '/assets/art-editorial-photo.jpg', label: 'Concrete Spiral' },
];

function ThumbPreview({ doc, width }: { doc: (typeof TEMPLATES)[number]['doc']; width: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(width);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const update = () => setSize(node.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  const pad = 10;
  const inner = Math.max(40, size - pad * 2);
  const scale = Math.min(inner / doc.width, inner / doc.height);

  return (
    <div ref={ref} className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-[#0C0D12]">
      <div
        style={{
          width: doc.width,
          height: doc.height,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          flexShrink: 0,
        }}
        className="pointer-events-none shadow-lg"
      >
        <StaticDocContent doc={doc} width={doc.width} height={doc.height} />
      </div>
    </div>
  );
}

function TemplatesPanel() {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<string>('All');
  const loadTemplate = useEditorStore((s) => s.loadTemplate);
  const categories = ['All', 'Posters', 'Social', 'Quotes', 'Tech', 'Editorial'];

  const filtered = TEMPLATES.filter(
    (t) =>
      (cat === 'All' || t.category === cat) &&
      (t.title.toLowerCase().includes(query.toLowerCase()) || t.category.toLowerCase().includes(query.toLowerCase())),
  );

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-studio-muted" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search templates..."
          className="h-9 w-full rounded-md bg-studio-input pl-8 pr-3 text-xs text-neutral-100 placeholder:text-studio-muted outline-none focus:ring-1 focus:ring-studio-accent"
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
              cat === c ? 'bg-studio-accent text-white' : 'bg-studio-input text-neutral-300 hover:bg-studio-hover hover:text-white'
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <p className="py-8 text-center text-xs text-studio-muted">No templates match “{query}”.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((t) => (
            <button
              key={t.id}
              type="button"
              data-testid={`template-${t.id}`}
              onClick={() => loadTemplate(t)}
              className="group text-left"
              title={`Apply template “${t.title}”`}
            >
              <div className="relative overflow-hidden rounded-md ring-1 ring-white/10 transition group-hover:ring-2 group-hover:ring-studio-accent-bright">
                <ThumbPreview doc={t.doc} width={120} />
                <div className="absolute inset-x-1.5 bottom-1.5 translate-y-2 opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                  <div className="rounded bg-studio-accent py-1 text-center text-[10px] font-semibold text-white shadow">Use template</div>
                </div>
              </div>
              <p className="mt-1.5 truncate text-[11px] font-medium text-neutral-200 group-hover:text-white">{t.title}</p>
              <p className="text-[10px] text-studio-muted">{t.category}</p>
            </button>
          ))}
        </div>
      )}
      <p className="rounded-md bg-white/[0.03] p-2.5 text-[10.5px] leading-relaxed text-studio-muted">
        Switching a template is non-destructive — press <span className="font-mono text-neutral-300">Ctrl+Z</span> to go back.
      </p>
    </div>
  );
}

function TextPanel() {
  const addText = useEditorStore((s) => s.addText);
  return (
    <div className="space-y-3">
      <button
        type="button"
        data-testid="add-text-btn"
        onClick={() => addText()}
        className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-studio-accent text-xs font-semibold text-white transition hover:bg-[#5f49bd]"
      >
        <Plus size={15} /> Add a text box
      </button>
      <div className="pt-1 text-[10.5px] font-semibold uppercase tracking-wider text-studio-muted">Font combinations</div>
      <div className="space-y-2">
        {TEXT_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() =>
              addText({
                content: p.sample,
                fontFamily: p.fontFamily,
                fontSize: p.fontSize,
                fontWeight: p.fontWeight,
                lineHeight: p.lineHeight,
                letterSpacing: p.letterSpacing,
                name: p.label,
              })
            }
            className="w-full rounded-lg border border-studio-border bg-studio-input/40 px-3.5 py-3 text-left transition hover:border-studio-accent/60 hover:bg-studio-hover"
          >
            <div
              className="truncate text-neutral-100"
              style={{
                fontFamily: p.fontFamily,
                fontSize: Math.min(32, Math.max(17, p.fontSize * 0.28)),
                fontWeight: p.fontWeight,
                letterSpacing: p.letterSpacing > 0 ? 2 : 0,
                lineHeight: 1.2,
              }}
            >
              {p.label}
            </div>
            <div className="mt-1 text-[10px] text-studio-muted">{p.sub}</div>
          </button>
        ))}
      </div>
      <p className="text-[11px] leading-relaxed text-studio-muted">
        Double-click any text on the canvas to edit it inline. New text color adapts to the background.
      </p>
    </div>
  );
}

function ShapeGlyph({ kind }: { kind: ShapeKind }) {
  const common = 'h-7 w-7 text-neutral-200 group-hover:text-white';
  switch (kind) {
    case 'rect':
      return <Square size={26} className={common} fill="currentColor" />;
    case 'pill':
      return (
        <svg width="32" height="28" viewBox="0 0 32 28" className="text-neutral-200 group-hover:text-white">
          <rect x="1" y="7" width="30" height="14" rx="7" fill="currentColor" />
        </svg>
      );
    case 'circle':
      return <Circle size={26} className={common} fill="currentColor" />;
    case 'triangle':
      return (
        <svg width="28" height="28" viewBox="0 0 28 28" className="text-neutral-200 group-hover:text-white">
          <polygon points="14,3 26,24 2,24" fill="currentColor" />
        </svg>
      );
    case 'diamond':
      return <Diamond size={26} className={common} fill="currentColor" />;
    case 'star':
      return <Star size={26} className={common} fill="currentColor" />;
    case 'hexagon':
      return (
        <svg width="28" height="28" viewBox="0 0 28 28" className="text-neutral-200 group-hover:text-white">
          <polygon points="8,3 20,3 27,14 20,25 8,25 1,14" fill="currentColor" />
        </svg>
      );
    case 'semicircle':
      return (
        <svg width="28" height="28" viewBox="0 0 28 28" className="text-neutral-200 group-hover:text-white">
          <path d="M2 24 A12 20 0 0 1 26 24 Z" fill="currentColor" />
        </svg>
      );
    case 'line':
      return (
        <svg width="34" height="28" viewBox="0 0 34 28" className="text-neutral-200 group-hover:text-white">
          <rect x="2" y="12" width="30" height="4" rx="2" fill="currentColor" />
        </svg>
      );
  }
}

function ElementsPanel() {
  const addShape = useEditorStore((s) => s.addShape);
  const shapes: { kind: ShapeKind; label: string }[] = [
    { kind: 'rect', label: 'Rectangle' },
    { kind: 'pill', label: 'Pill' },
    { kind: 'circle', label: 'Circle' },
    { kind: 'triangle', label: 'Triangle' },
    { kind: 'diamond', label: 'Diamond' },
    { kind: 'star', label: 'Star' },
    { kind: 'hexagon', label: 'Hexagon' },
    { kind: 'semicircle', label: 'Arch' },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-2">
        {shapes.map(({ kind, label }) => (
          <button
            key={kind}
            type="button"
            data-testid={`add-shape-${kind}`}
            title={label}
            onClick={() => addShape(kind)}
            className="group flex aspect-square items-center justify-center rounded-lg bg-studio-input transition hover:bg-studio-hover"
          >
            <ShapeGlyph kind={kind} />
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => addShape('line')}
        className="flex h-12 w-full items-center justify-center rounded-lg bg-studio-input transition hover:bg-studio-hover"
        title="Add line"
      >
        <ShapeGlyph kind="line" />
      </button>
      <div className="pt-1 text-[10.5px] font-semibold uppercase tracking-wider text-studio-muted">Pre-styled accents</div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => addShape('circle', { fill: '#E63B2E', width: 220, height: 220 })}
          className="flex h-24 flex-col items-center justify-center gap-2 rounded-lg border border-studio-border bg-[#F2EDE4]"
        >
          <span className="h-10 w-10 rounded-full bg-[#E63B2E]" />
          <span className="text-[10px] font-medium text-neutral-800">Signal red</span>
        </button>
        <button
          type="button"
          onClick={() => addShape('rect', { fill: '#E8FF3A', width: 240, height: 120, radius: 0, shadow: 'hard' })}
          className="flex h-24 flex-col items-center justify-center gap-2 rounded-lg border border-studio-border bg-[#1A1B20]"
        >
          <span className="h-7 w-12 bg-[#E8FF3A] shadow-[4px_4px_0_#fff]" />
          <span className="text-[10px] font-medium text-neutral-200">Brutalist block</span>
        </button>
        <button
          type="button"
          onClick={() => addShape('circle', { fill: '#6E56CF', width: 240, height: 240, opacity: 0.45, blur: 36, name: 'Glow orb' })}
          className="flex h-24 flex-col items-center justify-center gap-2 rounded-lg border border-studio-border bg-[#0E0B1A]"
        >
          <span className="h-8 w-8 rounded-full bg-[#8B5CF6] blur-[6px]" />
          <span className="text-[10px] font-medium text-neutral-200">Glow orb</span>
        </button>
        <button
          type="button"
          onClick={() => addShape('semicircle', { fill: '#1D1A16', width: 200, height: 200 })}
          className="flex h-24 flex-col items-center justify-center gap-2 rounded-lg border border-studio-border bg-[#ECE6DA]"
        >
          <span className="h-8 w-8 rounded-t-full bg-[#1D1A16]" />
          <span className="text-[10px] font-medium text-neutral-800">Ink arch</span>
        </button>
      </div>
    </div>
  );
}

function UploadsPanel() {
  const uploads = useEditorStore((s) => s.uploads);
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    for (const file of Array.from(files)) {
      try {
        const { url, width, height } = await processImageFile(file);
        useEditorStore.getState().addUploadedImage(url, width, height);
      } catch (err) {
        useEditorStore.getState().showToast((err as Error).message || 'Upload failed');
      }
    }
    setBusy(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-studio-border bg-studio-input/30 py-6 transition hover:border-studio-accent hover:bg-studio-accent/5"
      >
        <Upload size={20} className="text-[#B7A6FF]" />
        <span className="text-xs font-semibold text-neutral-100">{busy ? 'Processing…' : 'Upload images'}</span>
        <span className="text-[10px] text-studio-muted">PNG, JPG, SVG, WebP — or drop onto canvas</span>
      </button>
      {uploads.length > 0 && (
        <>
          <div className="text-[10.5px] font-semibold uppercase tracking-wider text-studio-muted">Your uploads · {uploads.length}</div>
          <div className="grid grid-cols-2 gap-2">
            {uploads.map((u, i) => (
              <button
                key={`${u.slice(-20)}-${i}`}
                type="button"
                onClick={async () => {
                  const { width, height } = await getImageSize(u);
                  useEditorStore.getState().insertImage(u, width, height);
                }}
                className="group relative aspect-square overflow-hidden rounded-md border border-studio-border bg-studio-input"
                title="Insert onto canvas"
              >
                <img src={u} alt="" className="h-full w-full object-cover transition group-hover:scale-105" />
                <div className="absolute inset-x-0 bottom-0 bg-black/65 py-1 text-center text-[10px] text-white opacity-0 transition group-hover:opacity-100">
                  Insert
                </div>
              </button>
            ))}
          </div>
        </>
      )}
      {uploads.length === 0 && (
        <p className="text-[11px] leading-relaxed text-studio-muted">
          Images are compressed locally in your browser and saved on your device — no server involved.
        </p>
      )}
    </div>
  );
}

function IconsPanel() {
  const [q, setQ] = useState('');
  const addIcon = useEditorStore((s) => s.addIcon);
  const list = ICON_CATALOG.filter((i) => i.label.toLowerCase().includes(q.toLowerCase()) || i.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-studio-muted" />
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search icons..."
          className="h-9 w-full rounded-md bg-studio-input pl-8 pr-3 text-xs text-neutral-100 placeholder:text-studio-muted outline-none focus:ring-1 focus:ring-studio-accent"
        />
      </div>
      <div className="grid grid-cols-4 gap-2">
        {list.map(({ name, label, Icon }) => (
          <button
            key={name}
            type="button"
            title={label}
            onClick={() => addIcon(name)}
            className="flex aspect-square items-center justify-center rounded-md bg-studio-input text-neutral-200 transition hover:bg-studio-hover hover:text-[#B7A6FF]"
          >
            <Icon size={20} strokeWidth={1.8} />
          </button>
        ))}
      </div>
    </div>
  );
}

function BackgroundsPanel() {
  const background = useEditorStore((s) => s.doc.background);
  const setBackground = useEditorStore((s) => s.setBackground);
  const bg = useEditorStore((s) => s.doc.background);

  const overlayPresets = [
    { label: 'None', value: '' },
    { label: 'Bottom dark', value: 'linear-gradient(180deg, rgba(8,10,20,0) 30%, rgba(8,10,20,0.82) 100%)' },
    { label: 'Left dark', value: 'linear-gradient(100deg, rgba(9,7,22,0.85) 0%, rgba(9,7,22,0.25) 65%, rgba(9,7,22,0) 100%)' },
    { label: 'Soft dim', value: 'rgba(10,10,18,0.38)' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-studio-muted">Solid color</div>
        <ColorControl value={background.type === 'color' ? background.value : '#F2EDE4'} onChange={(c) => setBackground({ type: 'color', value: c, overlay: '' })} />
        <div className="mt-3 grid grid-cols-8 gap-1.5">
          {SWATCH_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setBackground({ type: 'color', value: c, overlay: '' })}
              title={c}
              className={`aspect-square rounded border ${background.value === c ? 'ring-2 ring-studio-accent-bright' : 'border-white/10'}`}
              style={{ background: c }}
            />
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-studio-muted">Gradients</div>
        <div className="grid grid-cols-2 gap-2">
          {GRADIENT_PRESETS.map((g, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setBackground({ type: 'gradient', value: g, overlay: '' })}
              title="Apply gradient background"
              className={`h-14 rounded-md ring-1 transition hover:scale-[1.02] ${
                background.value === g ? 'ring-2 ring-studio-accent-bright' : 'ring-white/10'
              }`}
              style={{ background: g }}
            />
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-studio-muted">Studio art backgrounds</div>
        <div className="grid grid-cols-2 gap-2">
          {ART_ASSETS.map((a) => (
            <button
              key={a.src}
              type="button"
              onClick={() =>
                setBackground({
                  type: 'image',
                  value: a.src,
                  overlay: a.src.includes('editorial-photo') ? overlayPresets[1].value : a.src.includes('chrome-iris') ? overlayPresets[2].value : '',
                })
              }
              className={`group overflow-hidden rounded-md text-left ring-1 transition ${
                background.value === a.src ? 'ring-2 ring-studio-accent-bright' : 'ring-white/10 hover:ring-white/30'
              }`}
            >
              <img src={a.src} alt={a.label} className="aspect-square w-full object-cover" />
              <span className="block bg-studio-input px-2 py-1.5 text-[10.5px] font-medium text-neutral-200">{a.label}</span>
            </button>
          ))}
        </div>
      </div>

      {bg.type === 'image' && (
        <div>
          <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-wider text-studio-muted">Readability overlay</div>
          <div className="grid grid-cols-2 gap-1.5">
            {overlayPresets.map((o) => (
              <button
                key={o.label}
                type="button"
                onClick={() => setBackground({ ...bg, overlay: o.value })}
                className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition ${
                  bg.overlay === o.value ? 'bg-studio-accent text-white' : 'bg-studio-input text-neutral-300 hover:bg-studio-hover'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function LayerTypeIcon({ el }: { el: EditorElement }) {
  if (el.type === 'text') return <Type size={13} className="shrink-0 text-studio-muted" />;
  if (el.type === 'image') return <ImageIcon size={13} className="shrink-0 text-studio-muted" />;
  if (el.type === 'icon') return <Star size={13} className="shrink-0 text-studio-muted" />;
  return <ShapesIcon size={13} className="shrink-0 text-studio-muted" />;
}

function LayersPanel() {
  const doc = useEditorStore((s) => s.doc);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const [dragVisualIndex, setDragVisualIndex] = useState<number | null>(null);

  const reversed = [...doc.elements].reverse();
  const n = doc.elements.length;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] text-studio-muted">
        <span>{n} layers · topmost first</span>
        {selectedIds.length > 0 && (
          <button type="button" onClick={() => useEditorStore.getState().select([])} className="text-[#B7A6FF] hover:underline">
            Deselect
          </button>
        )}
      </div>
      {reversed.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center text-xs text-studio-muted">
          <Layers size={22} className="opacity-50" />
          Canvas is empty. Add text or shapes to get started.
        </div>
      ) : (
        <div className="space-y-1">
          {reversed.map((el, visualIndex) => {
            const selected = selectedIds.includes(el.id);
            return (
              <div
                key={el.id}
                draggable
                onDragStart={() => setDragVisualIndex(visualIndex)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragVisualIndex !== null && dragVisualIndex !== visualIndex) {
                    const fromArray = n - 1 - dragVisualIndex;
                    const toIndex = n - 1 - visualIndex;
                    useEditorStore.getState().moveLayer(fromArray, toIndex);
                  }
                  setDragVisualIndex(null);
                }}
                onDragEnd={() => setDragVisualIndex(null)}
                onClick={(e) => {
                  if (e.shiftKey) useEditorStore.getState().toggleSelect(el.id);
                  else useEditorStore.getState().select([el.id]);
                }}
                className={`group flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-2 text-xs transition ${
                  selected ? 'bg-[#2A234D] text-white ring-1 ring-studio-accent/50' : 'text-neutral-300 hover:bg-white/5'
                } ${el.hidden ? 'opacity-45' : ''}`}
              >
                <button
                  type="button"
                  title={el.hidden ? 'Show layer' : 'Hide layer'}
                  onClick={(e) => {
                    e.stopPropagation();
                    useEditorStore.getState().updateElements([el.id], (x) => ({ ...x, hidden: !x.hidden }));
                  }}
                  className="text-studio-muted hover:text-white"
                >
                  {el.hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <LayerTypeIcon el={el} />
                <span className="min-w-0 flex-1 truncate text-[11.5px]">{el.name}</span>
                <button
                  type="button"
                  title={el.locked ? 'Unlock layer' : 'Lock layer'}
                  onClick={(e) => {
                    e.stopPropagation();
                    useEditorStore.getState().updateElements([el.id], (x) => ({ ...x, locked: !x.locked }), true);
                  }}
                  className={`${el.locked ? 'text-amber-400' : 'text-studio-muted opacity-0 group-hover:opacity-100'} hover:text-white`}
                >
                  {el.locked ? <Lock size={12} /> : <LockOpen size={12} />}
                </button>
              </div>
            );
          })}
        </div>
      )}
      <p className="pt-1 text-[10.5px] leading-relaxed text-studio-muted">Drag rows to reorder stacking. Top of list = front.</p>
    </div>
  );
}

export function LeftPanel() {
  const activePanel = useEditorStore((s) => s.activePanel);
  const leftPanelOpen = useEditorStore((s) => s.leftPanelOpen);

  const titles: Record<string, string> = {
    templates: 'Templates',
    text: 'Text',
    elements: 'Elements',
    uploads: 'Uploads',
    icons: 'Icons',
    backgrounds: 'Background',
    layers: 'Layers',
  };

  return (
    <aside
      data-testid="left-panel"
      className={`${
        leftPanelOpen ? 'flex' : 'hidden'
      } relative z-30 w-[260px] shrink-0 flex-col border-r border-studio-border bg-studio-panel max-md:absolute max-md:bottom-0 max-md:left-16 max-md:top-0 max-md:shadow-2xl`}
    >
      <div className="flex h-13 shrink-0 items-center justify-between border-b border-studio-border px-4 py-3.5">
        <h2 className="text-[14px] font-semibold tracking-tight text-white">{titles[activePanel]}</h2>
        <button
          type="button"
          onClick={() => useEditorStore.getState().setLeftPanelOpen(false)}
          className="rounded p-1 text-studio-muted hover:bg-white/5 hover:text-white"
          title="Collapse panel"
        >
          <X size={14} />
        </button>
      </div>
      <div className="tool-scroll flex-1 overflow-y-auto p-3.5">
        {activePanel === 'templates' && <TemplatesPanel />}
        {activePanel === 'text' && <TextPanel />}
        {activePanel === 'elements' && <ElementsPanel />}
        {activePanel === 'uploads' && <UploadsPanel />}
        {activePanel === 'icons' && <IconsPanel />}
        {activePanel === 'backgrounds' && <BackgroundsPanel />}
        {activePanel === 'layers' && <LayersPanel />}
      </div>
    </aside>
  );
}
