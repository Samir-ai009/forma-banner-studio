import { create } from 'zustand';
import type {
  AlignAction,
  EditorDoc,
  EditorElement,
  ImageElement,
  PanelKey,
  ReorderAction,
  ShapeElement,
  ShapeKind,
  TemplateItem,
  TextElement,
} from '../types/editor';
import { isValidDoc, uid, unionBBox } from '../utils/geometry';
import { TEMPLATES } from '../data/templates';

const DOC_KEY = 'forma-studio-doc-v1';
const UPLOADS_KEY = 'forma-studio-uploads-v1';
const HISTORY_LIMIT = 50;

let gestureBaseDoc: EditorDoc | null = null;
let gesturePushed = false;
let clipboard: EditorElement[] = [];
let pasteCounter = 0;
let toastTimer: ReturnType<typeof setTimeout> | null = null;
let persistTimer: ReturnType<typeof setTimeout> | null = null;

export interface ToastState {
  id: number;
  message: string;
  undoable?: boolean;
}

function cloneDoc(doc: EditorDoc): EditorDoc {
  return structuredClone(doc);
}

function loadInitialDoc(): EditorDoc {
  try {
    const raw = localStorage.getItem(DOC_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidDoc(parsed)) return parsed;
    }
  } catch {
    // Ignore corrupted storage and fall back to seed template
  }
  return cloneDoc(TEMPLATES[0].doc);
}

function loadInitialUploads(): string[] {
  try {
    const raw = localStorage.getItem(UPLOADS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((s) => typeof s === 'string');
    }
  } catch {
    // ignore
  }
  return [];
}

function staggerOffset(index: number): number {
  return ((index % 5) - 2) * 22;
}

export interface EditorState {
  doc: EditorDoc;
  past: EditorDoc[];
  future: EditorDoc[];
  selectedIds: string[];
  editingId: string | null;
  activePanel: PanelKey;
  rightTab: 'design' | 'page';
  zoom: number;
  pan: { x: number; y: number };
  showGrid: boolean;
  snapEnabled: boolean;
  uploads: string[];
  toast: ToastState | null;
  guides: { v: number[]; h: number[] };
  canvasRevision: number;
  leftPanelOpen: boolean;
  inspectorOpen: boolean;

  beginGesture: () => void;
  endGesture: () => void;
  mutateDoc: (fn: (d: EditorDoc) => EditorDoc, record?: boolean) => void;
  showToast: (message: string, undoable?: boolean) => void;

  select: (ids: string[]) => void;
  toggleSelect: (id: string) => void;
  selectAll: () => void;
  setEditing: (id: string | null) => void;
  setActivePanel: (p: PanelKey) => void;
  setLeftPanelOpen: (open: boolean) => void;
  setInspectorOpen: (open: boolean) => void;
  setRightTab: (t: 'design' | 'page') => void;
  setZoom: (z: number) => void;
  setPan: (p: { x: number; y: number }) => void;
  panBy: (dx: number, dy: number) => void;
  setGuides: (g: { v: number[]; h: number[] }) => void;
  toggleGrid: () => void;
  toggleSnap: () => void;

  updateElements: (ids: string[], updater: (el: EditorElement) => EditorElement, record?: boolean) => void;
  patchSelected: (patch: Record<string, unknown>, record?: boolean) => void;
  addText: (partial?: Partial<TextElement>) => void;
  addShape: (kind: ShapeKind, partial?: Partial<ShapeElement>) => void;
  addIcon: (iconName: string, partial?: Partial<EditorElement>) => void;
  insertImage: (src: string, naturalW: number, naturalH: number) => void;
  addUploadedImage: (src: string, naturalW: number, naturalH: number) => void;

  deleteSelected: () => void;
  duplicateSelected: () => void;
  copySelected: () => void;
  pasteClipboard: () => void;
  nudgeSelected: (dx: number, dy: number) => void;
  reorderSelected: (action: ReorderAction) => void;
  alignSelected: (action: AlignAction) => void;
  moveLayer: (fromIndex: number, toIndex: number) => void;

  undo: () => void;
  redo: () => void;
  loadTemplate: (tpl: TemplateItem) => void;
  setCanvasSize: (width: number, height: number) => void;
  setBackground: (bg: EditorDoc['background']) => void;
  renameDoc: (name: string) => void;
  clearCanvas: () => void;
  importDoc: (doc: EditorDoc) => boolean;
}

export const useEditorStore = create<EditorState>((set, get) => {
  const commitFn = (fn: (d: EditorDoc) => EditorDoc) => {
    const s = get();
    const next = fn(cloneDoc(s.doc));
    set({ doc: next, past: [...s.past.slice(-(HISTORY_LIMIT - 1)), cloneDoc(s.doc)], future: [] });
  };

  return {
    doc: loadInitialDoc(),
    past: [],
    future: [],
    selectedIds: [],
    editingId: null,
    activePanel: 'templates',
    rightTab: 'design',
    zoom: 0.65,
    pan: { x: 0, y: 0 },
    showGrid: false,
    snapEnabled: true,
    uploads: loadInitialUploads(),
    toast: null,
    guides: { v: [], h: [] },
    canvasRevision: 0,
    leftPanelOpen: typeof window === 'undefined' || window.innerWidth >= 768,
    inspectorOpen: false,

    beginGesture: () => {
      gestureBaseDoc = cloneDoc(get().doc);
      gesturePushed = false;
    },
    endGesture: () => {
      gestureBaseDoc = null;
      gesturePushed = false;
    },
    mutateDoc: (fn, record = true) => {
      if (record) {
        commitFn(fn);
        return;
      }
      const s = get();
      const next = fn(cloneDoc(s.doc));
      if (gestureBaseDoc && !gesturePushed) {
        gesturePushed = true;
        set({
          doc: next,
          past: [...s.past.slice(-(HISTORY_LIMIT - 1)), cloneDoc(gestureBaseDoc)],
          future: [],
        });
      } else {
        set({ doc: next });
      }
    },
    showToast: (message, undoable = false) => {
      if (toastTimer) clearTimeout(toastTimer);
      set({ toast: { id: Date.now(), message, undoable } });
      toastTimer = setTimeout(() => set({ toast: null }), 3000);
    },

    select: (ids) => {
      set((s) => ({ selectedIds: ids, rightTab: ids.length > 0 ? 'design' : s.rightTab }));
    },
    toggleSelect: (id) =>
      set((s) => {
        const exists = s.selectedIds.includes(id);
        const next = exists ? s.selectedIds.filter((x) => x !== id) : [...s.selectedIds, id];
        return { selectedIds: next, rightTab: next.length > 0 ? 'design' : s.rightTab };
      }),
    selectAll: () =>
      set((s) => ({
        selectedIds: s.doc.elements.filter((e) => !e.hidden && !e.locked).map((e) => e.id),
        rightTab: 'design',
      })),
    setEditing: (id) => set({ editingId: id, selectedIds: id ? [id] : get().selectedIds }),
    setActivePanel: (p) => set({ activePanel: p, leftPanelOpen: true }),
    setLeftPanelOpen: (open) => set({ leftPanelOpen: open }),
    setInspectorOpen: (open) => set({ inspectorOpen: open }),
    setRightTab: (t) => set({ rightTab: t }),
    setZoom: (z) => set({ zoom: Math.min(4, Math.max(0.08, Math.round(z * 1000) / 1000)) }),
    setPan: (p) => set({ pan: p }),
    panBy: (dx, dy) => set((s) => ({ pan: { x: s.pan.x + dx, y: s.pan.y + dy } })),
    setGuides: (g) => set({ guides: g }),
    toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
    toggleSnap: () => set((s) => ({ snapEnabled: !s.snapEnabled })),

    updateElements: (ids, updater, record = true) => {
      get().mutateDoc(
        (d) => {
          d.elements = d.elements.map((el) => (ids.includes(el.id) && !el.locked ? updater(el) : el));
          return d;
        },
        record,
      );
    },

    patchSelected: (patch, record = true) => {
      const ids = get().selectedIds;
      get().updateElements(
        ids,
        (el) => ({ ...el, ...patch }) as EditorElement,
        record,
      );
    },

    addText: (partial = {}) => {
      const s = get();
      const width = partial.width ?? 680;
      const fontSize = partial.fontSize ?? 96;
      let autoColor = '#111111';
      const bg = s.doc.background;
      if (bg.type !== 'color') autoColor = '#FFFFFF';
      else {
        const hex = bg.value.replace('#', '');
        if (hex.length === 6) {
          const r = parseInt(hex.slice(0, 2), 16);
          const g = parseInt(hex.slice(2, 4), 16);
          const b = parseInt(hex.slice(4, 6), 16);
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          autoColor = lum < 0.45 ? '#FFFFFF' : '#111111';
        }
      }
      const el: TextElement = {
        id: uid(),
        type: 'text',
        name: (partial.content ?? 'New heading').split('\n')[0].slice(0, 20) || 'Text',
        x: partial.x ?? Math.round((s.doc.width - width) / 2),
        y: partial.y ?? Math.round((s.doc.height - 160) / 2),
        width,
        height: partial.height ?? fontSize * 1.4,
        angle: 0,
        opacity: 1,
        radius: 0,
        shadow: 'none',
        locked: false,
        hidden: false,
        content: partial.content ?? 'Your text here',
        fontFamily: partial.fontFamily ?? "'Space Grotesk', sans-serif",
        fontSize,
        fontWeight: partial.fontWeight ?? 600,
        fontStyle: partial.fontStyle ?? 'normal',
        textDecoration: partial.textDecoration ?? 'none',
        textAlign: partial.textAlign ?? 'left',
        textTransform: partial.textTransform ?? 'none',
        color: partial.color ?? autoColor,
        backgroundColor: partial.backgroundColor ?? 'transparent',
        lineHeight: partial.lineHeight ?? 1.1,
        letterSpacing: partial.letterSpacing ?? 0,
      };
      commitFn((d) => {
        d.elements.push(el);
        return d;
      });
      set({ selectedIds: [el.id], rightTab: 'design' });
    },

    addShape: (kind, partial = {}) => {
      const s = get();
      const sizes: Record<ShapeKind, [number, number]> = {
        rect: [360, 240],
        pill: [360, 120],
        circle: [280, 280],
        triangle: [280, 250],
        diamond: [260, 260],
        star: [280, 280],
        hexagon: [280, 250],
        semicircle: [320, 320],
        line: [440, 32],
      };
      const [w, h] = sizes[kind];
      const width = partial.width ?? w;
      const height = partial.height ?? h;
      const off = staggerOffset(s.doc.elements.length);
      const el: ShapeElement = {
        id: uid(),
        type: 'shape',
        name: `${kind.charAt(0).toUpperCase() + kind.slice(1)}`,
        shape: kind,
        x: partial.x ?? Math.round((s.doc.width - width) / 2 + off),
        y: partial.y ?? Math.round((s.doc.height - height) / 2 + off),
        width,
        height,
        angle: 0,
        opacity: 1,
        radius: kind === 'rect' ? 16 : kind === 'pill' ? height / 2 : 0,
        shadow: 'none',
        locked: false,
        hidden: false,
        fill: kind === 'line' ? '#111111' : '#6E56CF',
        stroke: 'transparent',
        strokeWidth: kind === 'line' ? 12 : 0,
        blur: 0,
        ...partial,
      };
      commitFn((d) => {
        d.elements.push(el);
        return d;
      });
      set({ selectedIds: [el.id], rightTab: 'design' });
    },

    addIcon: (iconName, partial = {}) => {
      const s = get();
      const off = staggerOffset(s.doc.elements.length);
      const el: EditorElement = {
        id: uid(),
        type: 'icon',
        iconName,
        name: `${iconName} icon`,
        x: Math.round((s.doc.width - 140) / 2 + off),
        y: Math.round((s.doc.height - 140) / 2 + off),
        width: 140,
        height: 140,
        angle: 0,
        opacity: 1,
        radius: 0,
        shadow: 'none',
        locked: false,
        hidden: false,
        color: '#6E56CF',
        strokeWidth: 2,
        ...partial,
      } as EditorElement;
      commitFn((d) => {
        d.elements.push(el);
        return d;
      });
      set({ selectedIds: [el.id], rightTab: 'design' });
    },

    insertImage: (src, naturalW, naturalH) => {
      const s = get();
      const maxW = s.doc.width * 0.55;
      const maxH = s.doc.height * 0.55;
      const ratio = Math.min(maxW / naturalW, maxH / naturalH, 1.5);
      const width = Math.max(80, Math.round(naturalW * ratio));
      const height = Math.max(80, Math.round(naturalH * ratio));
      const el: ImageElement = {
        id: uid(),
        type: 'image',
        name: 'Image',
        src,
        x: Math.round((s.doc.width - width) / 2),
        y: Math.round((s.doc.height - height) / 2),
        width,
        height,
        angle: 0,
        opacity: 1,
        radius: 0,
        shadow: 'soft',
        locked: false,
        hidden: false,
        objectFit: 'cover',
        brightness: 100,
        grayscale: 0,
      };
      commitFn((d) => {
        d.elements.push(el);
        return d;
      });
      set({ selectedIds: [el.id], rightTab: 'design' });
    },

    addUploadedImage: (src, naturalW, naturalH) => {
      get().insertImage(src, naturalW, naturalH);
      set((s) => ({ uploads: [src, ...s.uploads.filter((u) => u !== src)].slice(0, 30) }));
    },

    deleteSelected: () => {
      const s = get();
      if (s.selectedIds.length === 0) return;
      const removable = s.doc.elements.filter((e) => s.selectedIds.includes(e.id) && !e.locked);
      if (removable.length === 0) {
        get().showToast('Unlock element to delete');
        return;
      }
      commitFn((d) => {
        d.elements = d.elements.filter((e) => !(s.selectedIds.includes(e.id) && !e.locked));
        return d;
      });
      set({ selectedIds: [], editingId: null });
    },

    duplicateSelected: () => {
      const s = get();
      const source = s.doc.elements.filter((e) => s.selectedIds.includes(e.id) && !e.locked);
      if (source.length === 0) return;
      const clones = source.map((el) => ({
        ...structuredClone(el),
        id: uid(),
        x: el.x + 24,
        y: el.y + 24,
        name: `${el.name} copy`,
      }));
      commitFn((d) => {
        d.elements.push(...clones);
        return d;
      });
      set({ selectedIds: clones.map((c) => c.id), editingId: null });
    },

    copySelected: () => {
      const s = get();
      clipboard = s.doc.elements.filter((e) => s.selectedIds.includes(e.id)).map((e) => structuredClone(e));
      pasteCounter = 0;
      if (clipboard.length) get().showToast(`Copied ${clipboard.length} element${clipboard.length > 1 ? 's' : ''}`);
    },

    pasteClipboard: () => {
      if (clipboard.length === 0) return;
      pasteCounter += 1;
      const step = 24 * pasteCounter;
      const clones = clipboard.map((el) => ({
        ...structuredClone(el),
        id: uid(),
        x: el.x + step,
        y: el.y + step,
      }));
      commitFn((d) => {
        d.elements.push(...clones);
        return d;
      });
      set({ selectedIds: clones.map((c) => c.id), editingId: null });
    },

    nudgeSelected: (dx, dy) => {
      const ids = get().selectedIds;
      if (!ids.length) return;
      get().updateElements(ids, (el) => ({ ...el, x: el.x + dx, y: el.y + dy }), true);
    },

    reorderSelected: (action) => {
      const ids = get().selectedIds;
      if (!ids.length) return;
      commitFn((d) => {
        const selected = d.elements.filter((e) => ids.includes(e.id));
        const rest = d.elements.filter((e) => !ids.includes(e.id));
        if (action === 'front') d.elements = [...rest, ...selected];
        else if (action === 'back') d.elements = [...selected, ...rest];
        else if (action === 'forward') {
          const arr = [...d.elements];
          for (let i = arr.length - 2; i >= 0; i--) {
            if (ids.includes(arr[i].id) && !ids.includes(arr[i + 1].id)) {
              [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
            }
          }
          d.elements = arr;
        } else {
          const arr = [...d.elements];
          for (let i = 1; i < arr.length; i++) {
            if (ids.includes(arr[i].id) && !ids.includes(arr[i - 1].id)) {
              [arr[i], arr[i - 1]] = [arr[i - 1], arr[i]];
            }
          }
          d.elements = arr;
        }
        return d;
      });
    },

    alignSelected: (action) => {
      const s = get();
      const selected = s.doc.elements.filter((e) => s.selectedIds.includes(e.id) && !e.locked);
      if (!selected.length) return;
      const target =
        selected.length === 1
          ? { x: 0, y: 0, w: s.doc.width, h: s.doc.height }
          : unionBBox(selected);
      const positions = new Map<string, { x: number; y: number }>();
      for (const el of selected) {
        let { x, y } = el;
        if (action === 'left') x = target.x;
        if (action === 'centerX') x = target.x + (target.w - el.width) / 2;
        if (action === 'right') x = target.x + target.w - el.width;
        if (action === 'top') y = target.y;
        if (action === 'middleY') y = target.y + (target.h - el.height) / 2;
        if (action === 'bottom') y = target.y + target.h - el.height;
        positions.set(el.id, { x: Math.round(x), y: Math.round(y) });
      }
      get().updateElements(s.selectedIds, (el) => {
        const pos = positions.get(el.id);
        return pos ? { ...el, ...pos } : el;
      });
    },

    moveLayer: (fromIndex, toIndex) => {
      if (fromIndex === toIndex) return;
      commitFn((d) => {
        const arr = [...d.elements];
        const [item] = arr.splice(fromIndex, 1);
        arr.splice(Math.max(0, Math.min(arr.length, toIndex)), 0, item);
        d.elements = arr;
        return d;
      });
    },

    undo: () => {
      const s = get();
      if (s.past.length === 0) return;
      const prev = s.past[s.past.length - 1];
      const remaining = new Set(prev.elements.map((e) => e.id));
      set({
        doc: prev,
        past: s.past.slice(0, -1),
        future: [cloneDoc(s.doc), ...s.future].slice(0, HISTORY_LIMIT),
        selectedIds: s.selectedIds.filter((id) => remaining.has(id)),
        editingId: null,
      });
    },
    redo: () => {
      const s = get();
      if (s.future.length === 0) return;
      const next = s.future[0];
      const remaining = new Set(next.elements.map((e) => e.id));
      set({
        doc: next,
        past: [...s.past, cloneDoc(s.doc)],
        future: s.future.slice(1),
        selectedIds: s.selectedIds.filter((id) => remaining.has(id)),
        editingId: null,
      });
    },

    loadTemplate: (tpl) => {
      const next = cloneDoc(tpl.doc);
      next.elements.forEach((e) => {
        e.id = uid();
      });
      commitFn(() => next);
      set((s) => ({
        selectedIds: [],
        editingId: null,
        guides: { v: [], h: [] },
        canvasRevision: s.canvasRevision + 1,
      }));
      get().showToast(`Loaded “${tpl.title}”`, true);
    },

    setCanvasSize: (width, height) => {
      const w = Math.max(50, Math.min(10000, Math.round(width)));
      const h = Math.max(50, Math.min(10000, Math.round(height)));
      commitFn((d) => {
        const dx = (w - d.width) / 2;
        const dy = (h - d.height) / 2;
        d.elements = d.elements.map((e) => ({ ...e, x: Math.round(e.x + dx), y: Math.round(e.y + dy) }));
        d.width = w;
        d.height = h;
        return d;
      });
      set((s) => ({
        canvasRevision: s.canvasRevision + 1,
        selectedIds: s.selectedIds,
      }));
      get().showToast(`Canvas resized to ${w} × ${h}`, true);
    },

    setBackground: (bg) => {
      commitFn((d) => {
        d.background = bg;
        return d;
      });
    },
    renameDoc: (name) => set((s) => ({ doc: { ...s.doc, name } })),
    clearCanvas: () => {
      commitFn((d) => {
        d.elements = [];
        return d;
      });
      set({ selectedIds: [], editingId: null });
      get().showToast('Canvas cleared', true);
    },

    importDoc: (incoming) => {
      if (!isValidDoc(incoming)) {
        get().showToast('Invalid project file');
        return false;
      }
      const clean = cloneDoc(incoming);
      clean.elements.forEach((e) => {
        e.id = uid();
      });
      commitFn(() => clean);
      set((s) => ({
        selectedIds: [],
        editingId: null,
        canvasRevision: s.canvasRevision + 1,
      }));
      get().showToast('Project imported', true);
      return true;
    },
  };
});

// Debounced localStorage persistence
useEditorStore.subscribe((state, prev) => {
  if (state.doc === prev.doc && state.uploads === prev.uploads) return;
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    try {
      localStorage.setItem(DOC_KEY, JSON.stringify(useEditorStore.getState().doc));
      localStorage.setItem(UPLOADS_KEY, JSON.stringify(useEditorStore.getState().uploads));
    } catch {
      // Quota exceeded — editor continues in memory
    }
  }, 500);
});
