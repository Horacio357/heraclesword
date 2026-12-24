import { useEffect } from 'react';
import { ArrowLeft, ExternalLink, Globe, Sparkles, X } from 'lucide-react';
import type { ArtworkItem } from '../../types/scene';

export interface ActivePortalState {
  artwork: ArtworkItem;
  url: string;
  phase: 'warping' | 'viewer' | 'handoff';
}

interface WebPortalOverlayProps {
  portal: ActivePortalState | null;
  onClose: () => void;
}

export function WebPortalOverlay({ portal, onClose }: WebPortalOverlayProps) {
  useEffect(() => {
    if (!portal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [portal, onClose]);

  if (!portal) return null;

  const { artwork, url, phase } = portal;
  const accent = artwork.accent || '#fbbf24';

  // Phase 1: Dimensional Vortex Warp (~680ms)
  if (phase === 'warping') {
    return (
      <div
        className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-zinc-950/75 backdrop-blur-sm"
        aria-live="polite"
      >
        {/* Radial energy backdrop */}
        <div
          className="absolute inset-0 opacity-70"
          style={{
            background: `radial-gradient(circle at center, ${accent}55 0%, #09090d 62%, #000000 100%)`,
          }}
        />

        {/* Expanding concentric geometric portal rings */}
        {[0, 90, 180, 270].map((delay, i) => (
          <div
            key={delay}
            className="animate-portal-ring pointer-events-none absolute rounded-full border-2"
            style={{
              width: `${170 + i * 70}px`,
              height: `${170 + i * 70}px`,
              borderColor: i % 2 === 0 ? accent : '#ffffff',
              boxShadow: `0 0 36px ${accent}, inset 0 0 24px ${accent}`,
              animationDelay: `${delay}ms`,
            }}
          />
        ))}

        {/* Portal status badge */}
        <div className="relative z-10 flex flex-col items-center text-center px-6">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-white shadow-lg"
            style={{ borderColor: `${accent}aa`, backgroundColor: `${accent}26` }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Abriendo Portal Dimensional</span>
          </div>
          <h2 className="mt-3 font-sans text-2xl font-bold tracking-tight text-white drop-shadow sm:text-3xl">
            {artwork.title}
          </h2>
          <p className="mt-1 font-mono text-[11px] tracking-wider text-zinc-300 opacity-80">
            {url.replace(/^https?:\/\//, '')}
          </p>
        </div>

        {/* Final white immersion flash */}
        <div className="animate-portal-flash pointer-events-none absolute inset-0 bg-white" />
      </div>
    );
  }

  // Phase 2A: Full-Screen Embedded Interactive Web Viewer (iframe-compatible sites)
  if (phase === 'viewer') {
    return (
      <div
        className="fixed inset-0 z-[70] flex flex-col bg-zinc-950 text-zinc-100"
        role="dialog"
        aria-modal="true"
        aria-label={`Visor pantalla completa — ${artwork.title}`}
      >
        <div
          className="h-[2px] w-full shrink-0"
          style={{ background: `linear-gradient(90deg, ${accent}, #ffffff, ${accent})` }}
        />

        {/* Sleek Top Portal Navigation Bar */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-zinc-950/95 px-3 py-2.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-white transition hover:bg-white/20 active:scale-95"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Volver a Zektor</span>
            </button>

            <div className="hidden min-w-0 items-center gap-2 sm:flex">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: accent, boxShadow: `0 0 8px ${accent}` }}
              />
              <span className="truncate font-mono text-xs font-semibold text-white">
                {artwork.title}
              </span>
              <span className="truncate font-mono text-[10px] text-zinc-400">
                {url.replace(/^https?:\/\//, '')}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white transition hover:brightness-110"
              style={{ borderColor: `${accent}88`, backgroundColor: `${accent}28` }}
            >
              <span>Abrir afuera</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-zinc-300 transition hover:bg-white/15 hover:text-white"
              aria-label="Cerrar visor pantalla completa (ESC)"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Live Interactive Website */}
        <div className="relative flex-1 bg-zinc-900">
          <iframe
            src={url}
            title={artwork.title}
            className="h-full w-full border-0 bg-white"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      </div>
    );
  }

  // Phase 2B: External Portal Handoff (for CSP-protected sites like Hostinger, guarantees mobile & desktop access)
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-2xl border bg-zinc-950/95 p-6 text-center text-zinc-100 shadow-2xl"
        style={{ borderColor: `${accent}66` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute inset-x-0 top-0 h-[2px]" style={{ backgroundColor: accent }} />
        <div
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border"
          style={{ borderColor: `${accent}88`, backgroundColor: `${accent}20`, color: accent }}
        >
          <Globe className="h-6 w-6" />
        </div>
        <h3 className="mt-4 font-sans text-xl font-bold text-white">{artwork.title}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
          El portal abrió el sitio en una pestaña nueva. Si tu navegador bloqueó la ventana emergente,
          tocá el botón de abajo para entrar directo:
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:brightness-110"
            style={{ backgroundColor: accent }}
          >
            <span>Entrar a {url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
            <ExternalLink className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-zinc-300 transition hover:bg-white/10 hover:text-white"
          >
            Seguir recorriendo Zektor [ESC]
          </button>
        </div>
      </div>
    </div>
  );
}
