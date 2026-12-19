import {
  CheckCircle2,
  Compass,
  Crosshair,
  Eye,
  Footprints,
  GraduationCap,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react';
import type { TrainingStepId } from '../../types/scene';

interface TrainingOverlayProps {
  active: boolean;
  step: TrainingStepId;
  practiceHits: number;
  lookLeftDone: boolean;
  lookRightDone: boolean;
  isMobile: boolean;
  showGameButton: boolean;
  showWelcomePrompt: boolean;
  onStartTraining: () => void;
  onDismissWelcome: () => void;
  onSkipStep: () => void;
  onFinishToGallery: () => void;
  onFinishToGame: () => void;
  onExit: () => void;
}

const STEP_LIST: { id: Exclude<TrainingStepId, 'done'>; label: string }[] = [
  { id: 'walk', label: 'Avanzar' },
  { id: 'look', label: 'Mirar' },
  { id: 'inspect', label: 'Obra' },
  { id: 'shoot', label: 'Tiro' },
];

export function TrainingOverlay({
  active,
  step,
  practiceHits,
  lookLeftDone,
  lookRightDone,
  isMobile,
  showGameButton,
  showWelcomePrompt,
  onStartTraining,
  onDismissWelcome,
  onSkipStep,
  onFinishToGallery,
  onFinishToGame,
  onExit,
}: TrainingOverlayProps) {
  // 1. Subtle first-visit invitation banner (non-blocking)
  if (!active && showWelcomePrompt) {
    return (
      <div
        className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center px-3 sm:bottom-20"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="pointer-events-auto flex w-full max-w-md flex-col gap-3 rounded-2xl border border-amber-400/35 bg-zinc-950/90 p-4 text-zinc-100 shadow-2xl backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300">
                Guía Rápida · 30s
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-zinc-300">
                ¿Primera vez en la galería? Probá el modo entrenamiento interactivo.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={onDismissWelcome}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-300 transition hover:bg-white/15"
            >
              Explorar
            </button>
            <button
              type="button"
              onClick={onStartTraining}
              className="rounded-lg bg-amber-500 px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-950 shadow-lg transition hover:bg-amber-400"
            >
              Entrenar
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!active) return null;

  // 2. Graduation / Completion card
  if (step === 'done') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md">
        <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-emerald-400/45 bg-zinc-950/95 p-6 text-center text-zinc-100 shadow-2xl">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-amber-400 to-cyan-400" />

          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
            <CheckCircle2 className="h-6 w-6" />
          </div>

          <div className="mt-3 font-mono text-[10px] uppercase tracking-[0.24em] text-emerald-300">
            Calibración Completa
          </div>
          <h2 className="mt-1 font-mono text-xl font-bold tracking-wider text-white sm:text-2xl">
            ENTRENAMIENTO SUPERADO
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            Ya dominás el desplazamiento, la inspección de obras y la defensa geométrica. Inspeccioná
            una obra en cada ala para desbloquear la Cámara del Núcleo.
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onFinishToGallery}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-white/20"
            >
              <Sparkles className="h-4 w-4 text-cyan-300" /> Explorar Galería
            </button>
            {showGameButton && (
              <button
                type="button"
                onClick={onFinishToGame}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:brightness-110"
              >
                <Crosshair className="h-4 w-4" /> Modo Juego Real
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 3. Active Live Mission Card (Steps 1–4)
  const currentIdx = STEP_LIST.findIndex((s) => s.id === step);

  const meta =
    step === 'walk'
      ? {
          icon: <Footprints className="h-4 w-4 text-amber-300" />,
          title: 'Paso 1 · Atravesá el Pórtico J / B',
          hint: isMobile
            ? 'Deslizá hacia arriba o mantené presionado el botón ↑ para avanzar hasta el Hub.'
            : 'Usá la rueda del mouse (Scroll) o la tecla W para avanzar y cruzar la compuerta.',
        }
      : step === 'look'
        ? {
            icon: <Compass className="h-4 w-4 text-cyan-300" />,
            title: 'Paso 2 · Explorá a izquierda y derecha',
            hint: isMobile
              ? 'Arrastrá el dedo a los costados o usá los botones ← y → para ver las alas.'
              : 'Arrastrá con el mouse o usá las flechas ← / → para girar la cámara en el Hub.',
          }
        : step === 'inspect'
          ? {
              icon: <Eye className="h-4 w-4 text-purple-300" />,
              title: 'Paso 3 · Inspeccioná una obra',
              hint: isMobile
                ? 'Entrá a Rama A o B, acercate a un cuadro y tocá el botón TAP o el marco para abrirlo y luego cerralo.'
                : 'Entrá a Rama A o B, acercate a cualquier cuadro y hacé clic o presioná [E] para inspeccionarlo.',
            }
          : {
              icon: <Crosshair className="h-4 w-4 text-rose-400" />,
              title: 'Paso 4 · Práctica contra Ángeles (Sin daño)',
              hint: isMobile
                ? 'Tocá los 3 Ángeles geométricos que flotan adelante o usá el botón FUEGO.'
                : 'Hacé clic sobre los 3 Ángeles geométricos o presioná [ESPACIO] cuando fijes objetivo.',
            };

  return (
    <div
      className="pointer-events-none fixed left-1/2 top-16 z-30 w-[calc(100%-1.5rem)] max-w-lg -translate-x-1/2 sm:top-20"
      style={{ marginTop: 'env(safe-area-inset-top)' }}
    >
      <div className="pointer-events-auto overflow-hidden rounded-xl border border-amber-400/35 bg-zinc-950/88 p-3 text-zinc-100 shadow-2xl backdrop-blur-md sm:p-3.5">
        {/* Progress Pills Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest text-amber-300">
              <GraduationCap className="h-3 w-3" /> Entrenamiento
            </span>

            <div className="hidden items-center gap-1 sm:flex">
              {STEP_LIST.map((item, idx) => {
                const done = idx < currentIdx;
                const current = idx === currentIdx;
                return (
                  <span
                    key={item.id}
                    className={`rounded px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider transition ${
                      done
                        ? 'bg-emerald-500/25 text-emerald-300'
                        : current
                          ? 'bg-white/20 font-semibold text-white'
                          : 'bg-white/5 text-zinc-500'
                    }`}
                  >
                    {idx + 1}. {item.label}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onSkipStep}
              className="flex items-center gap-1 rounded border border-white/15 bg-white/5 px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-zinc-300 transition hover:bg-white/15 hover:text-white"
              title="Saltar al siguiente paso"
            >
              <span>Saltar</span>
              <SkipForward className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={onExit}
              className="flex h-6 w-6 items-center justify-center rounded border border-white/15 bg-white/5 text-zinc-400 transition hover:bg-white/15 hover:text-white"
              title="Salir del entrenamiento"
              aria-label="Salir del entrenamiento"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Active Step Instruction */}
        <div className="mt-2.5 flex items-start gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5">
            {meta.icon}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-xs font-semibold text-white">{meta.title}</div>

              {step === 'look' && (
                <div className="flex items-center gap-1.5 font-mono text-[10px]">
                  <span
                    className={`rounded px-1.5 py-0.5 ${
                      lookLeftDone
                        ? 'bg-emerald-500/25 text-emerald-300'
                        : 'bg-white/10 text-zinc-400'
                    }`}
                  >
                    Izq {lookLeftDone ? '✓' : '·'}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 ${
                      lookRightDone
                        ? 'bg-emerald-500/25 text-emerald-300'
                        : 'bg-white/10 text-zinc-400'
                    }`}
                  >
                    Der {lookRightDone ? '✓' : '·'}
                  </span>
                </div>
              )}

              {step === 'shoot' && (
                <span className="rounded bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300">
                  Objetivos: {Math.min(3, practiceHits)} / 3
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-300">{meta.hint}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
