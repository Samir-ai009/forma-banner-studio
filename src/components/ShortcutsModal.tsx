import { X } from 'lucide-react';

const SHORTCUTS: [string, string][] = [
  ['Move element', 'Drag'],
  ['Multi-select', 'Shift + Click'],
  ['Pan canvas', 'Space + Drag'],
  ['Zoom canvas', 'Ctrl + Scroll'],
  ['Edit text inline', 'Double-click text'],
  ['Snap rotate 15°', 'Shift + Rotate'],
  ['Constrain resize', 'Shift + Corner'],
  ['Duplicate', 'Ctrl / ⌘ + D'],
  ['Copy / Paste', 'Ctrl / ⌘ + C / V'],
  ['Undo / Redo', 'Ctrl / ⌘ + Z · ⇧Z'],
  ['Delete', 'Del / Backspace'],
  ['Nudge (1px / 10px)', 'Arrows / Shift+Arrows'],
  ['Select all', 'Ctrl / ⌘ + A'],
  ['Save project JSON', 'Ctrl / ⌘ + S'],
  ['Open export dialog', 'Ctrl / ⌘ + E'],
  ['New text / Rectangle', 'T / R'],
];

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-2xl border border-studio-border bg-studio-panel p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Keyboard shortcuts & tips</h2>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-studio-muted hover:bg-white/5 hover:text-white">
            <X size={16} />
          </button>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
          {SHORTCUTS.map(([label, keys]) => (
            <div key={label} className="flex items-center justify-between border-b border-white/[0.04] py-1.5 text-xs">
              <span className="text-neutral-300">{label}</span>
              <kbd className="rounded bg-studio-input px-1.5 py-0.5 font-mono text-[10.5px] text-neutral-200">{keys}</kbd>
            </div>
          ))}
        </div>
        <p className="mt-5 text-[11px] leading-relaxed text-studio-muted">
          FORMA runs 100% in your browser: Zustand state with gesture-based history, SVG vector shapes, inline text editing, magnetic alignment guides and PNG export via DOM rasterization.
        </p>
      </div>
    </div>
  );
}
