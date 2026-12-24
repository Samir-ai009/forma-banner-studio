import { useCallback, useState } from 'react';
import { useEditorStore } from './store/useEditorStore';
import { TopBar } from './components/TopBar';
import { LeftRail } from './components/LeftRail';
import { LeftPanel } from './components/LeftPanel';
import { Workspace } from './components/Workspace';
import { Inspector } from './components/Inspector';
import { ExportModal } from './components/ExportModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';

export default function App() {
  const [exportOpen, setExportOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const toast = useEditorStore((s) => s.toast);

  const openExport = useCallback(() => setExportOpen(true), []);
  const openHelp = useCallback(() => setHelpOpen(true), []);
  useKeyboardShortcuts(openExport, openHelp);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-studio-desk text-neutral-100">
      <TopBar onOpenExport={openExport} onOpenHelp={openHelp} />
      <div className="relative flex min-h-0 flex-1">
        <LeftRail />
        <LeftPanel />
        <Workspace />
        <Inspector />
      </div>

      {toast && (
        <div
          key={toast.id}
          className="toast-anim fixed left-1/2 top-[68px] z-[90] flex -translate-x-1/2 items-center gap-3 rounded-lg border border-white/10 bg-[#1E1F28] px-3.5 py-2 text-xs font-medium text-white shadow-2xl"
        >
          <span>{toast.message}</span>
          {toast.undoable && (
            <button
              type="button"
              onClick={() => {
                useEditorStore.getState().undo();
                useEditorStore.setState({ toast: null });
              }}
              className="rounded bg-studio-accent/25 px-2 py-0.5 text-[11px] font-semibold text-[#C4B5FD] hover:bg-studio-accent/40"
            >
              Undo
            </button>
          )}
        </div>
      )}

      <ExportModal open={exportOpen} onClose={() => setExportOpen(false)} />
      <ShortcutsModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
