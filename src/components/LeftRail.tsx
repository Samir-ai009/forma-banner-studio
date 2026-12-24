import { Grid3X3, Layers, PaintBucket, Shapes, Sparkles, Type, Image as ImageIcon } from 'lucide-react';
import type { PanelKey } from '../types/editor';
import { useEditorStore } from '../store/useEditorStore';

const RAIL_ITEMS: { key: PanelKey; label: string; Icon: typeof Type }[] = [
  { key: 'templates', label: 'Templates', Icon: Grid3X3 },
  { key: 'text', label: 'Text', Icon: Type },
  { key: 'elements', label: 'Elements', Icon: Shapes },
  { key: 'uploads', label: 'Uploads', Icon: ImageIcon },
  { key: 'icons', label: 'Icons', Icon: Sparkles },
  { key: 'backgrounds', label: 'Background', Icon: PaintBucket },
  { key: 'layers', label: 'Layers', Icon: Layers },
];

export function LeftRail() {
  const activePanel = useEditorStore((s) => s.activePanel);
  const leftPanelOpen = useEditorStore((s) => s.leftPanelOpen);

  return (
    <nav
      data-testid="left-rail"
      className="z-40 flex w-16 shrink-0 flex-col items-center gap-1 border-r border-studio-border bg-studio-rail py-2"
      aria-label="Editor tools"
    >
      {RAIL_ITEMS.map(({ key, label, Icon }) => {
        const active = activePanel === key && leftPanelOpen;
        return (
          <button
            key={key}
            type="button"
            data-testid={`rail-${key}`}
            onClick={() => {
              const s = useEditorStore.getState();
              if (s.activePanel === key && s.leftPanelOpen) s.setLeftPanelOpen(false);
              else s.setActivePanel(key);
            }}
            className={`group relative flex w-full flex-col items-center gap-1.5 py-2.5 transition ${
              active ? 'text-white' : 'text-studio-muted hover:text-neutral-100'
            }`}
          >
            {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-studio-accent-bright" />}
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
                active ? 'bg-studio-accent/20 text-[#B7A6FF]' : 'group-hover:bg-white/5'
              }`}
            >
              <Icon size={19} strokeWidth={1.8} />
            </span>
            <span className="text-[9.5px] font-medium leading-none tracking-tight">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
