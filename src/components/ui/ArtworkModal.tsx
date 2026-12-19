import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Film, X } from 'lucide-react';
import type { ArtworkItem } from '../../types/scene';
import { getProceduralArtDataUrl } from '../../three/textures';

interface ArtworkModalProps {
  artwork: ArtworkItem | null;
  branchArtworks: ArtworkItem[];
  onClose: () => void;
  onSelectArtwork: (artwork: ArtworkItem) => void;
}

export function ArtworkModal({
  artwork,
  branchArtworks,
  onClose,
  onSelectArtwork,
}: ArtworkModalProps) {
  const [imgError, setImgError] = useState(false);
  const [videoError, setVideoError] = useState(false);

  useEffect(() => {
    setImgError(false);
    setVideoError(false);
  }, [artwork?.id, artwork?.imageUrl, artwork?.videoUrl]);

  // Close with ESC and support arrow navigation between branch artworks
  useEffect(() => {
    if (!artwork) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && branchArtworks.length > 1) {
        const idx = branchArtworks.findIndex((a) => a.id === artwork.id);
        const next = branchArtworks[(idx + 1) % branchArtworks.length];
        if (next) onSelectArtwork(next);
      } else if (e.key === 'ArrowLeft' && branchArtworks.length > 1) {
        const idx = branchArtworks.findIndex((a) => a.id === artwork.id);
        const prev = branchArtworks[(idx - 1 + branchArtworks.length) % branchArtworks.length];
        if (prev) onSelectArtwork(prev);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [artwork, branchArtworks, onClose, onSelectArtwork]);

  const fallbackUrl = useMemo(() => {
    if (!artwork) return '';
    return getProceduralArtDataUrl(
      artwork.proceduralVariant,
      artwork.code,
      artwork.title,
      artwork.accent
    );
  }, [artwork]);

  if (!artwork) return null;

  const hasVideo = Boolean(artwork.videoUrl && !videoError);
  const displaySrc = artwork.imageUrl && !imgError ? artwork.imageUrl : fallbackUrl;
  const currentIndex = branchArtworks.findIndex((a) => a.id === artwork.id);

  const handlePrev = () => {
    const prev =
      branchArtworks[(currentIndex - 1 + branchArtworks.length) % branchArtworks.length];
    if (prev) onSelectArtwork(prev);
  };

  const handleNext = () => {
    const next = branchArtworks[(currentIndex + 1) % branchArtworks.length];
    if (next) onSelectArtwork(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/68 p-4 backdrop-blur-md transition-opacity duration-300 sm:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="artwork-modal-title"
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-white/15 bg-zinc-950/92 text-zinc-100 shadow-2xl md:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top accent line */}
        <div
          className="absolute inset-x-0 top-0 h-[2px]"
          style={{ backgroundColor: artwork.accent }}
        />

        {/* High-res Artwork Media Area (Video or Image) */}
        <div className="relative flex flex-1 items-center justify-center bg-black/65 p-4 sm:p-6">
          {hasVideo ? (
            <video
              key={artwork.videoUrl}
              src={artwork.videoUrl}
              controls
              autoPlay
              loop
              playsInline
              onError={() => setVideoError(true)}
              className="max-h-[46vh] w-full rounded border border-white/10 object-contain shadow-xl md:max-h-[72vh]"
            />
          ) : (
            <img
              src={displaySrc}
              alt={artwork.title}
              onError={() => setImgError(true)}
              className="max-h-[46vh] w-full rounded border border-white/10 object-contain shadow-xl md:max-h-[72vh]"
            />
          )}

          {/* Media badge & index */}
          <div className="absolute bottom-3 left-4 flex items-center gap-2">
            <span className="rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] tracking-widest text-zinc-400">
              {String(currentIndex + 1).padStart(2, '0')} /{' '}
              {String(branchArtworks.length).padStart(2, '0')}
            </span>
            {hasVideo && (
              <span className="inline-flex items-center gap-1 rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-200">
                <Film className="h-3 w-3" /> Video
              </span>
            )}
          </div>
        </div>

        {/* Clean Reading Info Column */}
        <div className="flex w-full flex-col justify-between border-t border-white/10 p-5 sm:p-7 md:w-[350px] md:border-l md:border-t-0">
          <div>
            <div className="flex items-start justify-between gap-3">
              <span
                className="inline-flex items-center rounded border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em]"
                style={{
                  borderColor: `${artwork.accent}66`,
                  color: artwork.accent,
                  backgroundColor: `${artwork.accent}14`,
                }}
              >
                {artwork.code}
              </span>

              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-white/5 text-zinc-300 transition hover:border-white/30 hover:bg-white/10 hover:text-white"
                aria-label="Cerrar inspección (ESC)"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h2
              id="artwork-modal-title"
              className="mt-4 font-sans text-xl font-semibold tracking-tight text-white sm:text-2xl"
            >
              {artwork.title}
            </h2>

            <div className="mt-1 flex items-center gap-2 font-mono text-xs text-zinc-400">
              <span>{artwork.subtitle}</span>
              <span className="opacity-40">·</span>
              <span>{artwork.year}</span>
            </div>

            <div className="my-4 h-px w-full bg-white/10" />

            <p className="text-sm leading-relaxed text-zinc-300">{artwork.description}</p>

            {/* Optional Project CTA Link */}
            {artwork.ctaUrl && artwork.ctaUrl.trim().length > 0 && (
              <a
                href={artwork.ctaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-white transition hover:brightness-110"
                style={{
                  borderColor: `${artwork.accent}88`,
                  backgroundColor: `${artwork.accent}26`,
                }}
              >
                <span>{artwork.ctaLabel || 'Abrir proyecto'}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {/* Footer controls */}
          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrev}
                className="flex h-8 w-8 items-center justify-center rounded border border-white/15 bg-white/5 text-zinc-200 transition hover:bg-white/15"
                title="Cuadro anterior"
                aria-label="Cuadro anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="flex h-8 w-8 items-center justify-center rounded border border-white/15 bg-white/5 text-zinc-200 transition hover:bg-white/15"
                title="Siguiente cuadro"
                aria-label="Siguiente cuadro"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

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
    </div>
  );
}
