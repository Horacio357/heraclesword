import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Film, Maximize2, Sparkles, X } from 'lucide-react';
import type { ArtworkItem } from '../../types/scene';
import { getProceduralArtDataUrl } from '../../three/textures';

interface ArtworkModalProps {
  artwork: ArtworkItem | null;
  branchArtworks: ArtworkItem[];
  onClose: () => void;
  onSelectArtwork: (artwork: ArtworkItem) => void;
  onOpenPortal: (artwork: ArtworkItem) => void;
}

export function ArtworkModal({
  artwork,
  branchArtworks,
  onClose,
  onSelectArtwork,
  onOpenPortal,
}: ArtworkModalProps) {
  const [imgError, setImgError] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    setImgError(false);
    setVideoError(false);
    setSlideIdx(0);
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

  const mediaSlides = useMemo(() => {
    if (!artwork) return [] as { kind: 'video' | 'image'; src: string }[];
    const slides: { kind: 'video' | 'image'; src: string }[] = [];
    const hasVideo = Boolean(artwork.videoUrl && !videoError);
    const hasPrimaryImage = Boolean(artwork.imageUrl && !imgError);

    if (hasVideo && artwork.videoUrl) {
      slides.push({ kind: 'video', src: artwork.videoUrl });
      if (hasPrimaryImage && artwork.imageUrl) {
        slides.push({ kind: 'image', src: artwork.imageUrl });
      }
    } else if (hasPrimaryImage && artwork.imageUrl) {
      slides.push({ kind: 'image', src: artwork.imageUrl });
    } else {
      slides.push({ kind: 'image', src: fallbackUrl });
    }

    if (artwork.galleryImages && artwork.galleryImages.length > 0) {
      for (const extra of artwork.galleryImages) {
        if (extra && extra.trim().length > 0) {
          slides.push({ kind: 'image', src: extra });
        }
      }
    }
    return slides;
  }, [artwork, fallbackUrl, imgError, videoError]);

  if (!artwork) return null;

  const safeSlideIdx = Math.min(slideIdx, Math.max(0, mediaSlides.length - 1));
  const activeSlide = mediaSlides[safeSlideIdx] ?? { kind: 'image' as const, src: fallbackUrl };
  const hasCarousel = mediaSlides.length > 1;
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

  const handlePrevSlide = () => {
    setSlideIdx((prev) => (prev - 1 + mediaSlides.length) % mediaSlides.length);
  };

  const handleNextSlide = () => {
    setSlideIdx((prev) => (prev + 1) % mediaSlides.length);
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

        {/* High-res Artwork Media Area (Video or Multi-Image Carousel) */}
        <div className="relative flex flex-1 flex-col items-center justify-center bg-black/65 p-4 sm:p-6">
          <div className="relative flex w-full flex-1 items-center justify-center">
            {activeSlide.kind === 'video' ? (
              <video
                key={activeSlide.src}
                src={activeSlide.src}
                controls
                autoPlay
                loop
                playsInline
                onError={() => setVideoError(true)}
                className="max-h-[42vh] w-full rounded border border-white/10 object-contain shadow-xl md:max-h-[64vh]"
              />
            ) : (
              <img
                src={activeSlide.src}
                alt={`${artwork.title} — vista ${safeSlideIdx + 1}`}
                onError={() => {
                  if (safeSlideIdx === 0) setImgError(true);
                }}
                className="max-h-[42vh] w-full rounded border border-white/10 object-contain shadow-xl md:max-h-[64vh]"
              />
            )}

            {hasCarousel && (
              <>
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white backdrop-blur-sm transition hover:bg-black/90"
                  aria-label="Imagen anterior del carrusel"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white backdrop-blur-sm transition hover:bg-black/90"
                  aria-label="Siguiente imagen del carrusel"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {/* Thumbnail strip when multiple slides exist */}
          {hasCarousel && (
            <div className="mt-3 flex max-w-full items-center gap-2 overflow-x-auto pb-1">
              {mediaSlides.map((slide, idx) => {
                const isSelected = idx === safeSlideIdx;
                return (
                  <button
                    key={`${slide.kind}-${idx}`}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    className={`relative h-11 w-16 shrink-0 overflow-hidden rounded border transition ${
                      isSelected
                        ? 'border-white ring-1 ring-white/50'
                        : 'border-white/15 opacity-55 hover:opacity-90'
                    }`}
                    aria-label={`Ver diapositiva ${idx + 1}`}
                  >
                    {slide.kind === 'video' ? (
                      <div className="flex h-full w-full items-center justify-center bg-zinc-900 font-mono text-[9px] uppercase text-amber-300">
                        <Film className="h-3.5 w-3.5" />
                      </div>
                    ) : (
                      <img src={slide.src} alt="" className="h-full w-full object-cover" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Media badge & index */}
          <div className="mt-2 flex w-full items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] tracking-widest text-zinc-400">
                Obra {String(currentIndex + 1).padStart(2, '0')} /{' '}
                {String(branchArtworks.length).padStart(2, '0')}
              </span>
              {activeSlide.kind === 'video' && (
                <span className="inline-flex items-center gap-1 rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-200">
                  <Film className="h-3 w-3" /> Video
                </span>
              )}
              {activeSlide.kind === 'image' &&
                ((safeSlideIdx === 0 && artwork.isGif) ||
                  activeSlide.src.startsWith('data:image/gif') ||
                  /\.gif(\?|#|$)/i.test(activeSlide.src)) && (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-950/80 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                    GIF
                  </span>
                )}
            </div>
            {hasCarousel && (
              <span className="rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] tracking-widest text-zinc-300">
                Vista {safeSlideIdx + 1} / {mediaSlides.length}
              </span>
            )}
          </div>
        </div>

        {/* Clean Reading Info Column */}
        <div className="flex w-full flex-col justify-between overflow-y-auto border-t border-white/10 p-5 sm:p-7 md:w-[350px] md:border-l md:border-t-0">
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

            {artwork.tags && artwork.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {artwork.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-white/12 bg-white/5 px-2 py-0.5 font-mono text-[10px] tracking-wide text-zinc-300"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="my-4 h-px w-full bg-white/10" />

            <p className="text-sm leading-relaxed text-zinc-300">{artwork.description}</p>

            {/* Dimensional Portal CTA + Quick External Link */}
            {artwork.ctaUrl && artwork.ctaUrl.trim().length > 0 && (
              <div className="mt-5 flex items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => onOpenPortal(artwork)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-lg transition hover:brightness-115 active:scale-[0.98]"
                  style={{
                    borderColor: `${artwork.accent}aa`,
                    background: `linear-gradient(135deg, ${artwork.accent}55, ${artwork.accent}22)`,
                    boxShadow: `0 0 22px ${artwork.accent}33`,
                  }}
                >
                  {artwork.embedInPortal ? (
                    <Maximize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {artwork.embedInPortal
                      ? 'Entrar al Portal · Pantalla Completa'
                      : `Portal · ${artwork.ctaLabel || 'Ver Sitio Web'}`}
                  </span>
                </button>
                <a
                  href={
                    /^(https?:|mailto:|\/)/i.test(artwork.ctaUrl.trim())
                      ? artwork.ctaUrl.trim()
                      : `https://${artwork.ctaUrl.trim()}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Abrir directamente en una pestaña nueva"
                  aria-label="Abrir directamente en una pestaña nueva"
                  className="flex w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-zinc-200 transition hover:border-white/35 hover:bg-white/15 hover:text-white"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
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
