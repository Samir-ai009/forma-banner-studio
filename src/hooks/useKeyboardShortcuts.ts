import { useEffect } from 'react';
import { useEditorStore } from '../store/useEditorStore';
import { exportProjectJson } from '../utils/projectFile';

export function useKeyboardShortcuts(onOpenExport: () => void, onOpenHelp: () => void) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        !!target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      const mod = e.ctrlKey || e.metaKey;
      const s = useEditorStore.getState();

      if (e.key === 'Escape') {
        if (inField && target) (target as HTMLElement).blur();
        if (s.editingId) s.setEditing(null);
        else s.select([]);
        return;
      }

      if (inField) return;

      if (mod) {
        const k = e.key.toLowerCase();
        if (k === 'z') {
          e.preventDefault();
          if (e.shiftKey) s.redo();
          else s.undo();
        } else if (k === 'y') {
          e.preventDefault();
          s.redo();
        } else if (k === 'd') {
          e.preventDefault();
          s.duplicateSelected();
        } else if (k === 'c') {
          if (s.selectedIds.length) {
            e.preventDefault();
            s.copySelected();
          }
        } else if (k === 'v') {
          e.preventDefault();
          s.pasteClipboard();
        } else if (k === 'a') {
          e.preventDefault();
          s.selectAll();
        } else if (k === 's') {
          e.preventDefault();
          exportProjectJson(s.doc);
          s.showToast('Project JSON saved');
        } else if (k === 'e') {
          e.preventDefault();
          onOpenExport();
        } else if (e.key === '[') {
          e.preventDefault();
          s.reorderSelected(e.shiftKey ? 'back' : 'backward');
        } else if (e.key === ']') {
          e.preventDefault();
          s.reorderSelected(e.shiftKey ? 'front' : 'forward');
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (s.selectedIds.length) {
          e.preventDefault();
          s.deleteSelected();
        }
      } else if (e.key.startsWith('Arrow')) {
        if (s.selectedIds.length) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
          const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
          s.nudgeSelected(dx, dy);
        }
      } else if (e.key.toLowerCase() === 't' && !e.altKey) {
        s.addText();
      } else if (e.key.toLowerCase() === 'r' && !e.altKey) {
        s.addShape('rect');
      } else if (e.key === '?') {
        onOpenHelp();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onOpenExport, onOpenHelp]);
}
