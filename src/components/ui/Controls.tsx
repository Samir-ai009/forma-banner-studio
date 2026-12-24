import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SWATCH_COLORS } from '../../data/fonts';

export function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="border-b border-studio-border px-4 py-4 last:border-b-0">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-studio-muted">{title}</h3>
        {action}
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

export function NumberInput({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
}: {
  label?: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}) {
  const [draft, setDraft] = useState(String(Math.round(value * 100) / 100));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setDraft(String(Math.round(value * 100) / 100));
  }, [value, focused]);

  const commit = (raw: string) => {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && raw.trim() !== '') {
      let next = parsed;
      if (min !== undefined) next = Math.max(min, next);
      if (max !== undefined) next = Math.min(max, next);
      onChange(next);
      setDraft(String(next));
    } else {
      setDraft(String(Math.round(value * 100) / 100));
    }
  };

  return (
    <label className="flex h-8 min-w-0 flex-1 items-center gap-1.5 rounded-md border border-transparent bg-studio-input px-2 text-xs text-neutral-200 transition focus-within:border-studio-accent">
      {label ? <span className="shrink-0 text-[11px] font-medium text-studio-muted">{label}</span> : null}
      <input
        type="number"
        value={draft}
        min={min}
        max={max}
        step={step}
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          setFocused(false);
          commit(e.target.value);
        }}
        onChange={(e) => {
          setDraft(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value.trim() !== '' && Number.isFinite(n)) {
            if ((min === undefined || n >= min) && (max === undefined || n <= max)) onChange(n);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        }}
        className="w-full min-w-0 bg-transparent text-xs font-medium text-neutral-100 outline-none"
      />
      {suffix ? <span className="shrink-0 text-[10px] text-studio-muted">{suffix}</span> : null}
    </label>
  );
}

export function ColorControl({
  label,
  value,
  onChange,
  onLiveChange,
  allowTransparent = false,
  compact = false,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  onLiveChange?: (v: string) => void;
  allowTransparent?: boolean;
  compact?: boolean;
}) {
  const isTransparent = value === 'transparent';
  const hexValue = isTransparent || !/^#[0-9A-Fa-f]{6}$/.test(value) ? '#000000' : value;
  const [draft, setDraft] = useState(value.toUpperCase());
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setDraft(isTransparent ? '' : value.toUpperCase());
  }, [value, isTransparent, focused]);

  return (
    <div className={compact ? '' : 'space-y-2'}>
      <div className="flex items-center gap-2">
        {label ? <span className="w-14 shrink-0 text-[11px] text-studio-muted">{label}</span> : null}
        <div className="relative h-8 w-9 shrink-0 overflow-hidden rounded-md border border-studio-border">
          {isTransparent ? <div className="checkerboard absolute inset-0" /> : <div className="absolute inset-0" style={{ background: value }} />}
          <input
            type="color"
            value={hexValue}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            title="Pick color"
          />
        </div>
        <div className="flex h-8 min-w-0 flex-1 items-center rounded-md bg-studio-input px-2 text-xs">
          {isTransparent ? (
            <button type="button" onClick={() => onChange('#6E56CF')} className="text-xs text-studio-muted hover:text-white">
              Transparent — click to set color
            </button>
          ) : (
            <input
              type="text"
              value={focused ? draft : value.toUpperCase()}
              onFocus={() => {
                setDraft(value.toUpperCase());
                setFocused(true);
              }}
              onChange={(e) => {
                setDraft(e.target.value);
                const v = e.target.value.trim();
                if (/^#[0-9A-Fa-f]{6}$/.test(v)) (onLiveChange ?? onChange)(v.toUpperCase());
              }}
              onBlur={() => {
                setFocused(false);
                const v = draft.trim();
                if (/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(v)) onChange(v.toUpperCase());
              }}
              className="w-full bg-transparent font-mono text-[11px] text-neutral-200 outline-none"
              aria-label={label ? `${label} hex` : 'Hex color'}
            />
          )}
        </div>
      </div>
      {!compact && (
        <div className="flex flex-wrap gap-1.5">
          {allowTransparent && (
            <button
              type="button"
              onClick={() => onChange('transparent')}
              title="No color (transparent)"
              className={`relative h-5 w-5 rounded border ${isTransparent ? 'ring-2 ring-studio-accent-bright' : 'border-studio-border'} overflow-hidden`}
            >
              <span className="checkerboard absolute inset-0" />
              <span className="absolute left-0 top-1/2 h-[1.5px] w-full -rotate-45 bg-red-500" />
            </button>
          )}
          {SWATCH_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onChange(c)}
              title={c}
              className={`h-5 w-5 rounded border transition hover:scale-110 ${
                value.toUpperCase() === c ? 'ring-2 ring-studio-accent-bright ring-offset-1 ring-offset-studio-panel' : 'border-white/10'
              }`}
              style={{ background: c }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function SelectControl({
  value,
  options,
  onChange,
  style,
}: {
  value: string;
  options: { label: string; value: string | number }[];
  onChange: (v: string) => void;
  style?: React.CSSProperties;
}) {
  return (
    <div className="relative flex h-8 w-full items-center rounded-md bg-studio-input px-2.5 text-xs text-neutral-100 transition focus-within:ring-1 focus-within:ring-studio-accent" style={style}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none bg-transparent pr-5 text-xs font-medium text-neutral-100 outline-none [&>option]:bg-[#1E2028] [&>option]:text-neutral-100"
      >
        {options.map((o) => (
          <option key={String(o.value)} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={13} className="pointer-events-none absolute right-2 text-studio-muted" />
    </div>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label?: React.ReactNode; title?: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex rounded-md bg-studio-input p-0.5">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            title={opt.title}
            onClick={() => onChange(opt.value)}
            className={`flex h-7 flex-1 items-center justify-center rounded text-xs font-semibold transition ${
              active ? 'bg-studio-accent text-white shadow-sm' : 'text-neutral-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function SliderControl({
  label,
  value,
  min,
  max,
  onChange,
  unit = '%',
  onGestureStart,
  onGestureEnd,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  unit?: string;
  onGestureStart?: () => void;
  onGestureEnd?: () => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-neutral-300">{label}</span>
        <span className="rounded bg-studio-input px-1.5 py-0.5 font-mono text-[10.5px] text-neutral-300">
          {Math.round(value)}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onPointerDown={() => onGestureStart?.()}
        onPointerUp={() => onGestureEnd?.()}
        onKeyDown={() => onGestureStart?.()}
        onKeyUp={() => onGestureEnd?.()}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-range w-full"
      />
    </div>
  );
}
