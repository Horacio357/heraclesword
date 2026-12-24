import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  ChevronDown,
  Compass,
  Crosshair,
  Eye,
  GraduationCap,
  Lock,
  Map as MapIcon,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  ArtworkItem,
  DoorId,
  EditableBranchId,
  HoverTarget,
  PlayerTelemetry,
  ProximityAction,
  SectionMeta,
  ZoneId,
} from '../../types/scene';
import { ZONES } from '../../data/maps';
import { Minimap } from './Minimap';

interface HUDProps {
  zone: ZoneId;
  sections: Record<EditableBranchId, SectionMeta>;
  telemetry: PlayerTelemetry;
  artworks: ArtworkItem[];
  inspectedIds: Set<string>;
  doorsOpen: Record<DoorId, boolean>;
  branchCUnlocked: boolean;
  unlockBannerVisible: boolean;
  hoverTarget: HoverTarget | null;
  proximityAction: ProximityAction | null;
  isInspecting: boolean;
  gameMode: boolean;
  practiceMode: boolean;
  showGameButton: boolean;
  photoMode: boolean;
  autoTour: boolean;
  trainingActive: boolean;
  isMuted: boolean;
  highFx: boolean;
  isMobile: boolean;
  onToggleMute: () => void;
  onToggleFx: () => void;
  onToggleGameMode: () => void;
  onTogglePhotoMode: () => void;
  onToggleAutoTour: () => void;
  onStartTraining: () => void;
  onOpenAdmin: () => void;
  onJumpZone: (zone: ZoneId) => void;
  onHoldMove: (dir: -1 | 0 | 1) => void;
  onHoldTurn: (dir: -1 | 0 | 1) => void;
  onLookCenter: () => void;
  skyLookActive: boolean;
  onToggleLookSky: () => void;
  voidEclipse: boolean;
  onToggleVoidEclipse: () => void;
  chamberOverview: boolean;
  onToggleChamberOverview: () => void;
}

export function HUD({
  zone,
  sections,
  telemetry,
  artworks,
  inspectedIds,
  doorsOpen,
  branchCUnlocked,
  unlockBannerVisible,
  hoverTarget,
  proximityAction,
  isInspecting,
  gameMode,
  practiceMode,
  showGameButton,
  photoMode,
  autoTour,
  trainingActive,
  isMuted,
  highFx,
  isMobile,
  onToggleMute,
  onToggleFx,
  onToggleGameMode,
  onTogglePhotoMode,
  onToggleAutoTour,
  onStartTraining,
  onOpenAdmin,
  onJumpZone,
  onHoldMove,
  onHoldTurn,
  onLookCenter,
  skyLookActive,
  onToggleLookSky,
  voidEclipse,
  onToggleVoidEclipse,
  chamberOverview,
  onToggleChamberOverview,
}: HUDProps) {
  const [mobileMapOpen, setMobileMapOpen] = useState(false);

  const cfg = ZONES[zone];
  const lightMode = zone === 'void' && !voidEclipse;
  const isInBranch = zone === 'branchA' || zone === 'branchB' || zone === 'branchC';

  // Photo Mode: hide all HUD chrome and leave only a discreet restore button
  if (photoMode) {
    return (
      <div
        className="pointer-events-none fixed right-3 top-3 z-40 sm:right-5 sm:top-5"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <button
          type="button"
          onClick={onTogglePhotoMode}
          className={`pointer-events-auto flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider opacity-60 backdrop-blur-md transition hover:opacity-100 ${
            lightMode
              ? 'border-zinc-900/20 bg-white/75 text-zinc-900'
              : 'border-white/20 bg-zinc-950/70 text-zinc-100'
          }`}
          title="Restaurar interfaz (H)"
        >
          <Camera className="h-3.5 w-3.5" />
          <span>Salir Modo Foto [H]</span>
        </button>
      </div>
    );
  }

  const activeName =
    zone === 'branchA' || zone === 'branchB' || zone === 'branchC'
      ? sections[zone].name
      : cfg.name;
  const activeAccent =
    zone === 'branchA' || zone === 'branchB' || zone === 'branchC'
      ? sections[zone].accent
      : cfg.accent;

  const quickZones: { id: ZoneId; label: string; dot: string }[] = [
    { id: 'void', label: 'Void', dot: '#a1a1aa' },
    { id: 'hub', label: 'Hub', dot: '#f4f4f5' },
    { id: 'branchA', label: sections.branchA.name.slice(0, 9), dot: sections.branchA.accent },
    { id: 'branchB', label: sections.branchB.name.slice(0, 9), dot: sections.branchB.accent },
    { id: 'branchC', label: sections.branchC.name.slice(0, 9), dot: sections.branchC.accent },
  ];

  const panelClass = lightMode
    ? 'border-zinc-900/15 bg-white/75 text-zinc-900 shadow-sm'
    : 'border-white/15 bg-zinc-950/65 text-zinc-100 shadow-lg';

  const btnClass = lightMode
    ? 'border-zinc-900/15 bg-white/75 text-zinc-800 hover:bg-zinc-900 hover:text-white active:scale-95'
    : 'border-white/15 bg-zinc-950/70 text-zinc-200 hover:border-white/40 hover:bg-white/15 hover:text-white active:scale-95';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-3 sm:p-5"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* ================= TOP BAR ================= */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Sector Status & Corridor Progress */}
        <div
          className={`pointer-events-auto flex items-center gap-2.5 rounded-lg border px-3 py-1.5 backdrop-blur-md transition-colors duration-500 sm:gap-3 sm:px-3.5 sm:py-2 ${panelClass}`}
        >
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{
              backgroundColor: lightMode ? '#18181b' : activeAccent,
              boxShadow: lightMode ? 'none' : `0 0 10px ${activeAccent}`,
            }}
          />
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.18em] opacity-65 sm:text-[10px]">
              <span>{cfg.code}</span>
              <span>·</span>
              <span>{Math.round(telemetry.progress * 100)}%</span>
            </div>
            <div className="font-mono text-xs font-semibold tracking-wider sm:text-sm">
              {activeName}
            </div>
          </div>
        </div>

        {/* Quick Navigation + Admin + FX + Audio */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          {isInBranch && (
            <button
              type="button"
              onClick={() => onJumpZone('hub')}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 font-mono text-[10px] uppercase tracking-wider backdrop-blur-md transition sm:px-3 sm:text-[11px] ${btnClass}`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden xs:inline sm:inline">Hub</span>
            </button>
          )}

          {/* Quick-jump zone switcher (desktop) */}
          <div
            className={`hidden items-center gap-1 rounded-lg border p-1 backdrop-blur-md transition-colors duration-500 lg:flex ${panelClass}`}
            aria-label="Navegación rápida de sectores"
          >
            {quickZones.map((item) => {
              const active = zone === item.id;
              const locked = item.id === 'branchC' && !branchCUnlocked;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={locked}
                  onClick={() => onJumpZone(item.id)}
                  title={
                    locked
                      ? 'Inspeccioná 1 obra en Rama A y 1 en Rama B para desbloquear'
                      : `Ir a ${item.label}`
                  }
                  className={`flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition ${
                    locked
                      ? 'cursor-not-allowed opacity-40'
                      : active
                        ? lightMode
                          ? 'bg-zinc-900 text-white'
                          : 'bg-white/20 text-white'
                        : lightMode
                          ? 'text-zinc-600 hover:bg-zinc-900/10 hover:text-zinc-900'
                          : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {locked ? (
                    <Lock className="h-2.5 w-2.5 text-rose-400" />
                  ) : (
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: item.dot }}
                    />
                  )}
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Auto-Tour (Autopilot) Toggle */}
          {!gameMode && !trainingActive && (
            <button
              type="button"
              onClick={onToggleAutoTour}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 font-mono text-[11px] uppercase tracking-wider backdrop-blur-md transition active:scale-95 ${
                autoTour
                  ? 'border-cyan-400/65 bg-cyan-500/25 text-cyan-200 shadow-[0_0_14px_rgba(34,211,238,0.35)] hover:bg-cyan-500/35'
                  : btnClass
              }`}
              title={autoTour ? 'Pausar recorrido automático' : 'Iniciar recorrido automático cinematográfico'}
            >
              {autoTour ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{autoTour ? 'Pausar' : 'Tour'}</span>
            </button>
          )}

          {/* Interactive Training Mode Button */}
          {!gameMode && (
            <button
              type="button"
              onClick={onStartTraining}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 font-mono text-[11px] uppercase tracking-wider backdrop-blur-md transition active:scale-95 ${
                trainingActive
                  ? 'border-amber-400/70 bg-amber-500/25 text-amber-200'
                  : btnClass
              }`}
              title="Iniciar Modo Entrenamiento interactivo (30s)"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Entrenar</span>
            </button>
          )}

          {/* Arcade Combat Mode Toggle */}
          {(showGameButton || gameMode) && (
            <button
              type="button"
              onClick={onToggleGameMode}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider backdrop-blur-md transition active:scale-95 ${
                gameMode
                  ? 'border-rose-400/70 bg-rose-600/85 text-white shadow-[0_0_16px_rgba(244,63,94,0.45)] hover:bg-rose-500'
                  : lightMode
                    ? 'border-amber-600/40 bg-amber-500/15 text-zinc-900 hover:bg-amber-500 hover:text-white'
                    : 'border-amber-400/45 bg-amber-500/20 text-amber-200 hover:bg-amber-500 hover:text-zinc-950'
              }`}
              title={gameMode ? 'Salir del Modo Juego (ESC)' : 'Activar Modo Juego — Defensa Geométrica'}
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>{gameMode ? 'Salir' : 'Jugar'}</span>
            </button>
          )}

          {/* Full Admin Studio Button */}
          <button
            type="button"
            onClick={onOpenAdmin}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 font-mono text-[11px] uppercase tracking-wider backdrop-blur-md transition ${btnClass}`}
            title="Abrir Panel Admin de Contenido (#admin)"
          >
            <Sliders className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Admin</span>
          </button>

          {/* Photo Mode Toggle */}
          <button
            type="button"
            onClick={onTogglePhotoMode}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 font-mono text-[11px] uppercase tracking-wider backdrop-blur-md transition ${btnClass}`}
            title="Modo Foto — Ocultar interfaz (H)"
            aria-label="Activar Modo Foto"
          >
            <Camera className="h-3.5 w-3.5" />
          </button>

          {/* Visual FX Toggle */}
          <button
            type="button"
            onClick={onToggleFx}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 font-mono text-[11px] uppercase tracking-wider backdrop-blur-md transition ${btnClass}`}
            title={highFx ? 'Cambiar a modo liviano (máximo FPS)' : 'Activar Bloom, partículas y haces de luz'}
            aria-label={highFx ? 'Modo gráfico alto' : 'Modo gráfico liviano'}
          >
            <Sparkles className={`h-3.5 w-3.5 ${highFx ? 'opacity-100' : 'opacity-45'}`} />
            <span className="hidden xl:inline">{highFx ? 'FX Alto' : 'FX Lite'}</span>
          </button>

          {/* Audio Mute / Unmute */}
          <button
            type="button"
            onClick={onToggleMute}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 font-mono text-[11px] uppercase tracking-wider backdrop-blur-md transition ${btnClass}`}
            title={isMuted ? 'Activar audio ambiental y pasos' : 'Silenciar audio'}
            aria-label={isMuted ? 'Activar audio' : 'Silenciar audio'}
          >
            {isMuted ? <VolumeX className="h-4 w-4 opacity-70" /> : <Volume2 className="h-4 w-4" />}
            <span className="hidden xl:inline">{isMuted ? 'Audio Off' : 'Audio On'}</span>
          </button>
        </div>
      </div>

      {/* ================= SECRET UNLOCK TOAST BANNER ================= */}
      {unlockBannerVisible && (
        <div className="pointer-events-auto fixed left-1/2 top-20 z-40 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-purple-400/50 bg-[#140d24]/92 px-4 py-2.5 text-white shadow-2xl backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <Unlock className="h-4 w-4 shrink-0 text-amber-300" />
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber-300">
                  Acceso Concedido
                </div>
                <div className="font-mono text-xs font-semibold">
                  Rama C — {sections.branchC.name} desbloqueada
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onJumpZone('branchC')}
              className="shrink-0 rounded-md border border-purple-300/40 bg-purple-500/30 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-white transition hover:bg-purple-500/50"
            >
              Ir ahora
            </button>
          </div>
        </div>
      )}

      {/* ================= CENTER RETICLE & CONTEXTUAL LABEL (Exploration Mode only) ================= */}
      {!isInspecting && !gameMode && !practiceMode && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          <div className="relative flex flex-col items-center">
            <div
              className="relative flex items-center justify-center transition-transform duration-200"
              style={{
                transform: hoverTarget ? 'scale(1.35)' : 'scale(1)',
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full transition-colors duration-200"
                style={{
                  backgroundColor: hoverTarget
                    ? hoverTarget.accent
                    : lightMode
                      ? 'rgba(24,24,27,0.5)'
                      : 'rgba(255,255,255,0.6)',
                }}
              />
              <span
                className="absolute h-5 w-5 rounded-full border transition-all duration-200"
                style={{
                  borderColor: hoverTarget
                    ? hoverTarget.accent
                    : lightMode
                      ? 'rgba(24,24,27,0.18)'
                      : 'rgba(255,255,255,0.22)',
                  opacity: hoverTarget ? 0.95 : 0.55,
                }}
              />
            </div>

            {hoverTarget && (
              <div className="mt-5 flex flex-col items-center rounded-md border border-white/20 bg-zinc-950/85 px-3.5 py-1.5 text-center text-white shadow-xl backdrop-blur-md">
                <span className="font-mono text-[11px] font-semibold tracking-wider">
                  {hoverTarget.title}
                </span>
                <span
                  className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.2em]"
                  style={{ color: hoverTarget.accent }}
                >
                  {hoverTarget.actionHint}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= BOTTOM BAR: MOBILE-FRIENDLY CONTROLS, [E] PROMPT & MINIMAP ================= */}
      <div className="flex flex-col gap-2">
        {/* Contextual [E] / Tap Action Button + Optional Direct Web Portal Button */}
        {!isInspecting && proximityAction && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={proximityAction.execute}
              className="pointer-events-auto flex items-center gap-2 rounded-lg border border-white/25 bg-zinc-950/88 px-3.5 py-2 font-mono text-[11px] uppercase tracking-wider text-white shadow-xl backdrop-blur-md transition hover:scale-[1.02] hover:border-white/50 active:scale-95"
            >
              <kbd
                className="rounded px-1.5 py-0.5 text-[10px] font-bold text-zinc-950"
                style={{ backgroundColor: proximityAction.accent }}
              >
                {isMobile ? 'TAP' : proximityAction.keyHint}
              </kbd>
              <span className="max-w-[210px] truncate sm:max-w-none">{proximityAction.label}</span>
            </button>

            {proximityAction.secondaryAction && (
              <button
                type="button"
                onClick={proximityAction.secondaryAction.execute}
                className="pointer-events-auto flex items-center gap-1.5 rounded-lg border px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-white shadow-xl backdrop-blur-md transition hover:scale-[1.02] hover:brightness-115 active:scale-95"
                style={{
                  borderColor: `${proximityAction.secondaryAction.accent}99`,
                  background: `linear-gradient(135deg, ${proximityAction.secondaryAction.accent}cc, ${proximityAction.secondaryAction.accent}66)`,
                  boxShadow: `0 0 18px ${proximityAction.secondaryAction.accent}44`,
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{proximityAction.secondaryAction.label}</span>
              </button>
            )}
          </div>
        )}

        <div className="flex items-end justify-between gap-2">
          {/* Bottom-left: Thumb-friendly Directional Controls + Mobile Quick-Nav */}
          <div className="pointer-events-auto flex flex-col gap-1.5">
            <div
              className={`flex flex-wrap items-center gap-1 rounded-lg border p-1 backdrop-blur-md lg:hidden ${panelClass}`}
            >
              {quickZones.map((item) => {
                const locked = item.id === 'branchC' && !branchCUnlocked;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={locked}
                    onClick={() => onJumpZone(item.id)}
                    className={`flex items-center gap-1 rounded px-2 py-1 font-mono text-[9px] uppercase ${
                      locked
                        ? 'opacity-35'
                        : zone === item.id
                          ? lightMode
                            ? 'bg-zinc-900 text-white'
                            : 'bg-white/20 text-white'
                          : 'opacity-75'
                    }`}
                  >
                    {locked && <Lock className="h-2.5 w-2.5 text-rose-400" />}
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 select-none">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onHoldTurn(1);
                  }}
                  onPointerUp={() => onHoldTurn(0)}
                  onPointerLeave={() => onHoldTurn(0)}
                  onPointerCancel={() => onHoldTurn(0)}
                  className={`flex h-11 w-11 items-center justify-center rounded-lg border backdrop-blur-md transition sm:h-9 sm:w-9 ${btnClass}`}
                  title="Mantener para girar a la izquierda (A / ←)"
                  aria-label="Mirar a la izquierda"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onLookCenter}
                  className={`flex h-11 w-11 items-center justify-center rounded-lg border backdrop-blur-md transition sm:h-9 sm:w-9 ${btnClass}`}
                  title="Centrar vista"
                  aria-label="Centrar vista"
                >
                  <Compass className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onHoldTurn(-1);
                  }}
                  onPointerUp={() => onHoldTurn(0)}
                  onPointerLeave={() => onHoldTurn(0)}
                  onPointerCancel={() => onHoldTurn(0)}
                  className={`flex h-11 w-11 items-center justify-center rounded-lg border backdrop-blur-md transition sm:h-9 sm:w-9 ${btnClass}`}
                  title="Mantener para girar a la derecha (D / →)"
                  aria-label="Mirar a la derecha"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onHoldMove(1);
                  }}
                  onPointerUp={() => onHoldMove(0)}
                  onPointerLeave={() => onHoldMove(0)}
                  onPointerCancel={() => onHoldMove(0)}
                  className={`flex h-11 w-11 items-center justify-center rounded-lg border backdrop-blur-md transition sm:h-9 sm:w-9 ${btnClass}`}
                  title="Mantener para avanzar (Scroll / W)"
                  aria-label="Avanzar"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onHoldMove(-1);
                  }}
                  onPointerUp={() => onHoldMove(0)}
                  onPointerLeave={() => onHoldMove(0)}
                  onPointerCancel={() => onHoldMove(0)}
                  className={`flex h-11 w-11 items-center justify-center rounded-lg border backdrop-blur-md transition sm:h-9 sm:w-9 ${btnClass}`}
                  title="Mantener para retroceder (Scroll / S)"
                  aria-label="Retroceder"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Bottom-center: Auto-Tour Indicator or Onboarding Prompts */}
          {!isInspecting && !proximityAction && autoTour && (
            <div className="pointer-events-none mb-1 hidden flex-col items-center text-center md:flex">
              <div className="rounded-full border border-cyan-400/35 bg-zinc-950/75 px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-200 backdrop-blur-md">
                Tour Automático · Tocá o scrolleá para tomar el control
              </div>
            </div>
          )}

          {/* Always-available Sky View & Eclipse Buttons in White Void + 360° Chamber Overview in Sector C */}
          <div className="pointer-events-none mb-1 flex flex-col items-center gap-2 text-center">
            {zone === 'void' && !isInspecting && !gameMode && (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleLookSky}
                  className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] shadow-md backdrop-blur-md transition active:scale-95 ${
                    voidEclipse
                      ? 'border-amber-400/45 bg-zinc-950/82 text-amber-100 hover:bg-amber-500/25'
                      : 'border-zinc-900/25 bg-white/88 text-zinc-900 hover:bg-zinc-900 hover:text-white'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  <span>{skyLookActive ? 'Volver al portal' : 'Mirar al cielo'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleVoidEclipse}
                  className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] shadow-md backdrop-blur-md transition active:scale-95 ${
                    voidEclipse
                      ? 'border-amber-400/70 bg-amber-500/25 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.35)] hover:bg-amber-500/35'
                      : 'border-zinc-900/25 bg-white/88 text-zinc-900 hover:bg-zinc-900 hover:text-amber-300'
                  }`}
                  title="Alternar modo Eclipse Solar en el White Void"
                >
                  {voidEclipse ? (
                    <>
                      <Sun className="h-3.5 w-3.5 text-amber-300" />
                      <span>Luz Solar</span>
                    </>
                  ) : (
                    <>
                      <Moon className="h-3.5 w-3.5 text-indigo-600" />
                      <span>Eclipse</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {zone === 'branchC' && !isInspecting && !gameMode && (
              <button
                type="button"
                onClick={onToggleChamberOverview}
                className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] shadow-lg backdrop-blur-md transition active:scale-95 ${
                  chamberOverview
                    ? 'border-amber-400/70 bg-amber-500/25 text-amber-100 hover:bg-amber-500/35'
                    : 'border-purple-400/45 bg-[#140d24]/85 text-amber-200 hover:border-amber-300/65 hover:bg-[#1e1435]'
                }`}
              >
                <Eye className="h-3.5 w-3.5 text-amber-300" />
                <span>{chamberOverview ? 'Volver a 1ª Persona' : 'Vista Cámara 360°'}</span>
              </button>
            )}

            {!isInspecting && !proximityAction && !autoTour && !trainingActive && (
              <>
                {zone === 'void' && telemetry.progress < 0.65 && !skyLookActive && (
                  <div className="animate-scroll-hint hidden flex-col items-center gap-1 text-zinc-700 md:flex">
                    <span className="font-mono text-[11px] font-medium uppercase tracking-[0.26em]">
                      {isMobile ? 'Mantené ↑ para avanzar · Arrastrá hacia arriba para mirar al cielo' : 'Scroll para avanzar · Arrastrá hacia arriba para mirar al cielo'}
                    </span>
                    <ChevronDown className="h-4 w-4 opacity-70" />
                  </div>
                )}

                {zone === 'hub' && (
                  <div className="hidden rounded-full border border-white/10 bg-zinc-950/60 px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-300 backdrop-blur-md md:block">
                    {telemetry.progress < 0.72
                      ? 'Scroll para avanzar · Clic en los cuadros del pasillo o avanzá a la bifurcación'
                      : branchCUnlocked
                        ? `${sections.branchA.name} (Izq) · ${sections.branchC.name} (Centro) · ${sections.branchB.name} (Der)`
                        : 'Arrastrá o usá ← / → para explorar las compuertas'}
                  </div>
                )}

                {(zone === 'branchA' || zone === 'branchB') && (
                  <div className="hidden rounded-full border border-white/10 bg-zinc-950/60 px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-300 backdrop-blur-md md:block">
                    Scroll para recorrer · Clic o [E] en un cuadro para inspeccionar
                  </div>
                )}

                {zone === 'branchC' && (
                  <div className="hidden rounded-full border border-purple-400/25 bg-[#140d24]/75 px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-amber-200 backdrop-blur-md md:block">
                    {chamberOverview
                      ? 'Vista Panorámica 360° · Arrastrá para orbitar toda la cámara · Scroll para acercar/alejar'
                      : 'Scroll para rodear la Pirámide · Arrastrá 360° (suelo a techo) · Clic o [E] en la Pirámide para hablar'}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Bottom-right: Live Minimap (collapsible on narrow phones for unobstructed 3D viewport) */}
          <div className="pointer-events-auto flex flex-col items-end gap-1.5">
            {mobileMapOpen && (
              <div className="sm:hidden">
                <Minimap
                  telemetry={telemetry}
                  artworks={artworks}
                  inspectedIds={inspectedIds}
                  doorsOpen={doorsOpen}
                  branchCUnlocked={branchCUnlocked}
                  onJumpZone={(z) => {
                    onJumpZone(z);
                    setMobileMapOpen(false);
                  }}
                  lightMode={lightMode}
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMapOpen((prev) => !prev)}
              className={`flex h-10 items-center gap-1.5 rounded-lg border px-3 font-mono text-[10px] uppercase tracking-wider backdrop-blur-md transition sm:hidden ${btnClass}`}
              aria-label="Mostrar u ocultar minimapa"
            >
              <MapIcon className="h-4 w-4" />
              <span>{mobileMapOpen ? 'Ocultar' : 'Mapa'}</span>
            </button>

            <div className="hidden sm:block">
              <Minimap
                telemetry={telemetry}
                artworks={artworks}
                inspectedIds={inspectedIds}
                doorsOpen={doorsOpen}
                branchCUnlocked={branchCUnlocked}
                onJumpZone={onJumpZone}
                lightMode={lightMode}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
