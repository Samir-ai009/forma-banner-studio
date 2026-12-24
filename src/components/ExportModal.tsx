import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { toJpeg, toPng } from 'html-to-image';
import { Check, Copy, Download, X } from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';
import { StaticDocContent } from './ElementContent';
import { downloadDataUrl } from '../utils/projectFile';
import { getFontEmbedCss } from '../utils/fontEmbed';

export function ExportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const doc = useEditorStore((s) => s.doc);
  const exportRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(2);
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [dataUrl, setDataUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const [, fontEmbedCSS] = await Promise.all([
          document.fonts.ready,
          getFontEmbedCss(),
        ]);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        if (cancelled || !exportRef.current) return;
        const options = { width: doc.width, height: doc.height, pixelRatio: scale, cacheBust: true, fontEmbedCSS };
        const url =
          format === 'png'
            ? await toPng(exportRef.current, options)
            : await toJpeg(exportRef.current, { ...options, quality: 0.94, backgroundColor: '#ffffff' });
        if (!cancelled) {
          setDataUrl(url);
          setLoading(false);
        }
      } catch (err) {
        console.error('Export failed', err);
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, scale, format, doc]);

  if (!open) return null;

  const sizeKb = dataUrl ? Math.round((dataUrl.length * 0.75) / 1024) : 0;
  const filename = `${doc.name.toLowerCase().replace(/[^a-z0-9а-яё]+/gi, '-') || 'banner'}-${doc.width * scale}x${doc.height * scale}.${format === 'png' ? 'png' : 'jpg'}`;

  const handleCopy = async () => {
    if (!dataUrl) return;
    try {
      const blob = await (await fetch(dataUrl)).blob();
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      useEditorStore.getState().showToast('Clipboard copy blocked by browser — use Download');
    }
  };

  return (
    <>
      {createPortal(
        <div style={{ position: 'fixed', left: -20000, top: 0, width: doc.width, height: doc.height, pointerEvents: 'none' }} aria-hidden="true">
          <div ref={exportRef}>
            <StaticDocContent doc={doc} width={doc.width} height={doc.height} />
          </div>
        </div>,
        document.body,
      )}
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
        <div
          data-testid="export-modal"
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-xl overflow-hidden rounded-2xl border border-studio-border bg-studio-panel shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-studio-border px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-white">Export artwork</h2>
              <p className="mt-0.5 text-[11px] text-studio-muted">Rendered straight from vector layers — crisp at any scale</p>
            </div>
            <button type="button" onClick={onClose} className="rounded-md p-1.5 text-studio-muted hover:bg-white/5 hover:text-white">
              <X size={16} />
            </button>
          </div>

          <div className="checkerboard flex min-h-[240px] max-h-[46vh] items-center justify-center overflow-hidden p-5">
            {loading ? (
              <div className="rounded-lg bg-black/70 px-4 py-2.5 text-xs font-medium text-neutral-200">Rendering preview…</div>
            ) : dataUrl ? (
              <img
                src={dataUrl}
                alt="Export preview"
                data-testid="export-preview-img"
                className="max-h-[36vh] max-w-full rounded-sm object-contain shadow-2xl"
              />
            ) : (
              <div className="rounded-lg bg-black/70 px-4 py-2.5 text-xs text-red-300">Export failed — try again</div>
            )}
          </div>

          <div className="space-y-4 px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="mb-1.5 text-[11px] font-medium text-studio-muted">Resolution multiplier</div>
                <div className="flex gap-1.5">
                  {[1, 2, 3].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setScale(s)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                        scale === s ? 'bg-studio-accent text-white' : 'bg-studio-input text-neutral-300 hover:bg-studio-hover'
                      }`}
                    >
                      {s}× · {doc.width * s}×{doc.height * s}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1.5 text-[11px] font-medium text-studio-muted">Format</div>
                <div className="flex gap-1.5">
                  {(['png', 'jpeg'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFormat(f)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold uppercase transition ${
                        format === f ? 'bg-studio-accent text-white' : 'bg-studio-input text-neutral-300 hover:bg-studio-hover'
                      }`}
                    >
                      {f === 'png' ? 'PNG' : 'JPG'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-studio-border pt-4">
              <span className="font-mono text-[11px] text-studio-muted">
                {dataUrl && !loading ? `~${(sizeKb / 1024).toFixed(2)} MB` : 'Preparing…'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={loading || !dataUrl}
                  onClick={handleCopy}
                  className="flex h-9 items-center gap-1.5 rounded-lg border border-studio-border bg-studio-input px-3 text-xs font-medium text-neutral-200 transition hover:bg-studio-hover disabled:opacity-40"
                >
                  {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  data-testid="download-png-btn"
                  disabled={loading || !dataUrl}
                  onClick={() => {
                    downloadDataUrl(dataUrl, filename);
                    useEditorStore.getState().showToast(`Downloaded ${doc.width * scale}×${doc.height * scale} ${format.toUpperCase()}`);
                    onClose();
                  }}
                  className="flex h-9 items-center gap-2 rounded-lg bg-studio-accent px-4 text-xs font-semibold text-white transition hover:bg-[#5f49bd] disabled:opacity-40"
                >
                  <Download size={14} /> Download {format === 'png' ? 'PNG' : 'JPG'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
