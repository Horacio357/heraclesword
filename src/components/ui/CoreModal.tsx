import { useEffect } from 'react';
import { ExternalLink, Sparkles, X } from 'lucide-react';
import type { SiteIdentity } from '../../types/scene';

interface CoreModalProps {
  open: boolean;
  identity: SiteIdentity;
  onClose: () => void;
}

export function CoreModal({ open, identity, onClose }: CoreModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const validExtraLinks = (identity.coreLinks ?? []).filter(
    (l) => l.label.trim() && l.url.trim()
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md sm:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="core-modal-title"
    >
      <div
        className="relative max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-xl border border-purple-400/30 bg-[#120d1d]/95 p-6 text-zinc-100 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-purple-500 via-amber-400 to-purple-500" />

        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded border border-purple-400/40 bg-purple-500/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.18em] text-purple-200">
            <Sparkles className="h-3 w-3 text-amber-300" />
            {identity.coreCode}
          </span>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-white/5 text-zinc-300 transition hover:border-white/30 hover:bg-white/10 hover:text-white"
            aria-label="Cerrar manifiesto (ESC)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="core-modal-title"
          className="mt-5 font-sans text-2xl font-semibold tracking-tight text-white sm:text-3xl"
        >
          {identity.coreTitle}
        </h2>

        <p className="mt-1 font-mono text-xs uppercase tracking-widest text-amber-300/85">
          {identity.coreSubtitle}
        </p>

        <div className="my-5 h-px w-full bg-white/10" />

        <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-300 sm:text-[15px]">
          {identity.coreDescription}
        </p>

        {validExtraLinks.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {validExtraLinks.map((link, idx) => (
              <a
                key={idx}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-200 transition hover:border-purple-400/50 hover:bg-purple-500/20 hover:text-white"
              >
                <span>{link.label}</span>
                <ExternalLink className="h-3 w-3 opacity-70" />
              </a>
            ))}
          </div>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
          {identity.coreCtaUrl && identity.coreCtaUrl.trim().length > 0 ? (
            <a
              href={identity.coreCtaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-amber-400/50 bg-gradient-to-r from-purple-600/35 to-amber-500/30 px-4 py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-white transition hover:brightness-115"
            >
              <span>{identity.coreCtaLabel || 'Abrir enlace'}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <span className="font-mono text-[11px] text-zinc-500">
              Editable desde el Panel Admin
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-2 rounded border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-200 transition hover:border-white/35 hover:bg-white/15"
          >
            <span>Cerrar</span>
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-zinc-400">ESC</kbd>
          </button>
        </div>
      </div>
    </div>
  );
}
