import { useRef, useState } from 'react';
import {
  Check, ChevronDown, Download, FileJson, FolderOpen, HelpCircle, Redo2, SlidersHorizontal, Undo2,
} from 'lucide-react';
import { FORMAT_PRESETS } from '../data/fonts';
import { useEditorStore } from '../store/useEditorStore';
import { exportProjectJson } from '../utils/projectFile';

export function LogoMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
      <polygon points="16,2 29,9.5 16,17 3,9.5" fill="#8E75FF" />
      <polygon points="3,9.5 16,17 16,30 3,22.5" fill="#6E56CF" />
      <polygon points="16,17 29,9.5 29,22.5 16,30" fill="#4B369E" />
    </svg>
  );
}

export function TopBar({ onOpenExport, onOpenHelp }: { onOpenExport: () => void; onOpenHelp: () => void }) {
  const doc = useEditorStore((s) => s.doc);
  const pastLen = useEditorStore((s) => s.past.length);
  const futureLen = useEditorStore((s) => s.future.length);
  const [presetOpen, setPresetOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activePreset = FORMAT_PRESETS.find((p) => p.width === doc.width && p.height === doc.height);

  const handleImport = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        useEditorStore.getState().importDoc(parsed.doc ?? parsed);
      } catch {
        useEditorStore.getState().showToast('Could not parse JSON file');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <header className="relative z-50 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-studio-border bg-studio-topbar px-4">
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <span className="text-[15px] font-extrabold tracking-[0.16em] text-white">FORMA</span>
        </div>
        <div className="hidden h-6 w-px bg-studio-border sm:block" />
        <div className="hidden min-w-0 items-center gap-1.5 sm:flex">
          <input
            type="text"
            value={doc.name}
            onChange={(e) => useEditorStore.getState().renameDoc(e.target.value)}
            className="h-8 w-40 truncate rounded-md px-2 text-xs font-medium text-neutral-200 outline-none transition hover:bg-white/5 focus:bg-studio-input md:w-52"
            aria-label="Project name"
          />
          <button
            type="button"
            title="Browse templates"
            onClick={() => useEditorStore.getState().setActivePanel('templates')}
            className="rounded p-1 text-studio-muted hover:bg-white/5 hover:text-white"
          >
            <ChevronDown size={14} />
          </button>
        </div>
        <div className="hidden h-6 w-px bg-studio-border md:block" />
        <div className="hidden items-center gap-1 md:flex">
          <button
            type="button"
            title="Undo (Ctrl+Z)"
            disabled={pastLen === 0}
            onClick={() => useEditorStore.getState().undo()}
            className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-200 transition hover:bg-white/5 disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <Undo2 size={16} />
          </button>
          <button
            type="button"
            title="Redo (Ctrl+Shift+Z)"
            disabled={futureLen === 0}
            onClick={() => useEditorStore.getState().redo()}
            className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-200 transition hover:bg-white/5 disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <Redo2 size={16} />
          </button>
        </div>
      </div>

      {/* Canvas format preset selector */}
      <div className="relative hidden lg:block">
        <button
          type="button"
          onClick={() => setPresetOpen((v) => !v)}
          className="flex h-9 items-center gap-2.5 rounded-lg border border-studio-border bg-studio-panel px-3.5 text-xs font-medium text-neutral-100 transition hover:border-white/20"
        >
          <span>{activePreset ? activePreset.label : 'Custom size'}</span>
          <span className="text-studio-muted">·</span>
          <span className="font-mono text-[11px] text-studio-muted">{doc.width} × {doc.height}</span>
          <ChevronDown size={14} className={`text-studio-muted transition ${presetOpen ? 'rotate-180' : ''}`} />
        </button>
        {presetOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setPresetOpen(false)} />
            <div className="absolute left-1/2 top-11 z-20 w-72 -translate-x-1/2 rounded-xl border border-studio-border bg-[#1A1B22] p-1.5 shadow-2xl">
              <div className="px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-studio-muted">Presets — recenter content</div>
              {FORMAT_PRESETS.map((p) => {
                const active = p.width === doc.width && p.height === doc.height;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      useEditorStore.getState().setCanvasSize(p.width, p.height);
                      setPresetOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs transition ${
                      active ? 'bg-studio-accent/20 text-white' : 'text-neutral-200 hover:bg-white/5'
                    }`}
                  >
                    <span>{p.label}</span>
                    <span className="flex items-center gap-2 font-mono text-[11px] text-studio-muted">
                      {p.width} × {p.height}
                      {active && <Check size={13} className="text-studio-accent-bright" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="mr-1 hidden items-center gap-1.5 text-[11px] text-studio-muted xl:flex" title="Autosaved to browser localStorage">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Autosave
        </div>
        <input ref={fileInputRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => handleImport(e.target.files)} />
        <button
          type="button"
          title="Import project JSON"
          onClick={() => fileInputRef.current?.click()}
          className="hidden h-9 w-9 items-center justify-center rounded-lg border border-studio-border bg-studio-panel text-neutral-300 transition hover:bg-studio-hover hover:text-white sm:flex"
        >
          <FolderOpen size={15} />
        </button>
        <button
          type="button"
          onClick={() => {
            exportProjectJson(doc);
            useEditorStore.getState().showToast('Project JSON downloaded');
          }}
          className="hidden h-9 items-center gap-2 rounded-lg border border-studio-border bg-studio-panel px-3 text-xs font-medium text-neutral-200 transition hover:bg-studio-hover hover:text-white md:flex"
        >
          <FileJson size={14} /> Save JSON
        </button>
        <button
          type="button"
          title="Keyboard shortcuts"
          onClick={onOpenHelp}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-studio-muted transition hover:bg-white/5 hover:text-white"
        >
          <HelpCircle size={17} />
        </button>
        <button
          type="button"
          title="Toggle inspector panel"
          onClick={() => useEditorStore.getState().setInspectorOpen(!useEditorStore.getState().inspectorOpen)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-studio-border bg-studio-panel text-neutral-200 xl:hidden"
        >
          <SlidersHorizontal size={15} />
        </button>
        <button
          type="button"
          data-testid="open-export-btn"
          onClick={onOpenExport}
          className="flex h-9 items-center gap-2 rounded-lg bg-studio-accent px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#5f49bd]"
        >
          <Download size={14} /> Export PNG
        </button>
      </div>
    </header>
  );
}
