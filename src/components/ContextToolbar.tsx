import { AlignCenter, AlignLeft, AlignRight, Bold, Copy, Italic, Lock, Trash2, Underline } from 'lucide-react';
import type { EditorElement } from '../types/editor';
import { FONTS } from '../data/fonts';
import { useEditorStore } from '../store/useEditorStore';
import { SelectControl } from './ui/Controls';

function SwatchButton({ color, onChange, title }: { color: string; onChange: (v: string) => void; title: string }) {
  return (
    <div className="relative h-7 w-7 rounded-md border border-white/10" title={title}>
      <div
        className="h-full w-full rounded-md"
        style={{ background: color === 'transparent' ? 'repeating-conic-gradient(#555 0% 25%, #222 0% 50%) 50% / 8px 8px' : color }}
      />
      <input
        type="color"
        value={/^#[0-9A-Fa-f]{6}$/.test(color) ? color : '#6E56CF'}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        aria-label={title}
      />
    </div>
  );
}

export function ContextToolbar({ el }: { el: EditorElement }) {
  const patchSelected = useEditorStore((s) => s.patchSelected);
  const duplicateSelected = useEditorStore((s) => s.duplicateSelected);
  const deleteSelected = useEditorStore((s) => s.deleteSelected);

  const alignIcon = el.type === 'text' ? (el.textAlign === 'left' ? AlignLeft : el.textAlign === 'center' ? AlignCenter : AlignRight) : AlignLeft;
  const AlignIcon = alignIcon;

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="absolute left-1/2 top-3 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-lg border border-studio-border bg-[#1A1B22] px-2.5 py-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
    >
      {el.locked ? (
        <button
          type="button"
          onClick={() => useEditorStore.getState().patchSelected({ locked: false })}
          className="flex items-center gap-1.5 px-2 text-xs font-medium text-amber-400 hover:text-amber-300"
        >
          <Lock size={13} /> Unlock to edit
        </button>
      ) : el.type === 'text' ? (
        <>
          <div className="w-[136px]">
            <SelectControl
              value={el.fontFamily}
              options={FONTS.map((f) => ({ label: f.label, value: f.value }))}
              onChange={(v) => {
                const f = FONTS.find((x) => x.value === v);
                const weight = f && !f.weights.includes(el.fontWeight) ? f.weights[0] : el.fontWeight;
                patchSelected({ fontFamily: v, fontWeight: weight });
              }}
            />
          </div>
          <div className="w-[66px]">
            <input
              type="number"
              value={el.fontSize}
              min={8}
              max={600}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (n >= 8 && n <= 600) patchSelected({ fontSize: Math.round(n) });
              }}
              className="h-8 w-full rounded-md bg-studio-input px-2 text-center text-xs font-medium text-neutral-100 outline-none focus:ring-1 focus:ring-studio-accent"
              aria-label="Font size"
            />
          </div>
          <button
            type="button"
            title="Bold"
            onClick={() => patchSelected({ fontWeight: el.fontWeight >= 700 ? 400 : 700 })}
            className={`flex h-8 w-8 items-center justify-center rounded-md transition ${el.fontWeight >= 700 ? 'bg-studio-accent text-white' : 'text-neutral-300 hover:bg-white/10'}`}
          >
            <Bold size={14} />
          </button>
          <button
            type="button"
            title="Italic"
            onClick={() => patchSelected({ fontStyle: el.fontStyle === 'italic' ? 'normal' : 'italic' })}
            className={`flex h-8 w-8 items-center justify-center rounded-md transition ${el.fontStyle === 'italic' ? 'bg-studio-accent text-white' : 'text-neutral-300 hover:bg-white/10'}`}
          >
            <Italic size={14} />
          </button>
          <button
            type="button"
            title="Underline"
            onClick={() => patchSelected({ textDecoration: el.textDecoration === 'underline' ? 'none' : 'underline' })}
            className={`flex h-8 w-8 items-center justify-center rounded-md transition ${el.textDecoration === 'underline' ? 'bg-studio-accent text-white' : 'text-neutral-300 hover:bg-white/10'}`}
          >
            <Underline size={14} />
          </button>
          <div className="mx-0.5 h-5 w-px bg-studio-border" />
          <SwatchButton color={el.color} onChange={(v) => patchSelected({ color: v })} title="Text color" />
          <button
            type="button"
            title="Text alignment"
            onClick={() =>
              patchSelected({ textAlign: el.textAlign === 'left' ? 'center' : el.textAlign === 'center' ? 'right' : 'left' })
            }
            className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-300 transition hover:bg-white/10 hover:text-white"
          >
            <AlignIcon size={14} />
          </button>
        </>
      ) : el.type === 'shape' ? (
        <>
          <span className="px-1 text-[11px] text-studio-muted">{el.shape === 'line' ? 'Color' : 'Fill'}</span>
          <SwatchButton color={el.fill} onChange={(v) => patchSelected({ fill: v })} title="Fill color" />
          {el.shape !== 'line' && (
            <>
              <span className="ml-1 text-[11px] text-studio-muted">Stroke</span>
              <SwatchButton color={el.stroke === 'transparent' ? '#6E56CF' : el.stroke} onChange={(v) => patchSelected({ stroke: v, strokeWidth: el.strokeWidth || 4 })} title="Stroke color" />
            </>
          )}
        </>
      ) : el.type === 'icon' ? (
        <>
          <span className="px-1 text-[11px] text-studio-muted">Color</span>
          <SwatchButton color={el.color} onChange={(v) => patchSelected({ color: v })} title="Icon color" />
        </>
      ) : (
        <>
          <span className="px-1 text-[11px] text-studio-muted">Radius</span>
          <div className="w-14">
            <input
              type="number"
              value={el.radius}
              min={0}
              max={500}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (n >= 0) patchSelected({ radius: n });
              }}
              className="h-8 w-full rounded-md bg-studio-input px-2 text-center text-xs text-neutral-100 outline-none focus:ring-1 focus:ring-studio-accent"
              aria-label="Corner radius"
            />
          </div>
        </>
      )}

      <div className="mx-0.5 h-5 w-px bg-studio-border" />
      <button
        type="button"
        title="Duplicate (Ctrl+D)"
        onClick={duplicateSelected}
        className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-300 transition hover:bg-white/10 hover:text-white"
      >
        <Copy size={14} />
      </button>
      <button
        type="button"
        title="Delete (Del)"
        onClick={deleteSelected}
        className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-300 transition hover:bg-red-500/20 hover:text-red-400"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}
