import { Clock, Crosshair, Flame, RotateCcw, Shield, Skull, Trophy, X, Zap } from 'lucide-react';
import type { GameStateSnapshot } from '../../types/scene';

interface GameHUDProps {
  state: GameStateSnapshot;
  hitFlash: boolean;
  damageFlash: boolean;
  isMobile: boolean;
  practiceMode?: boolean;
  onFire: () => void;
  onRestart: () => void;
  onExitGame: () => void;
}

export function GameHUD({
  state,
  hitFlash,
  damageFlash,
  isMobile,
  practiceMode = false,
  onFire,
  onRestart,
  onExitGame,
}: GameHUDProps) {
  if (!state.active) return null;

  const isNewRecord = state.score > 0 && state.score >= state.highScore;
  const isSlowMo = state.activePowerUp === 'slowmo';
  const isOvercharge = state.activePowerUp === 'overcharge';
  const hasBoss = state.bossMaxHp > 0 && state.bossHp > 0;

  return (
    <>
      {/* Red Shield Impact Edge Flash */}
      <div
        className={`pointer-events-none fixed inset-0 z-30 transition-opacity duration-300 ${
          damageFlash ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          boxShadow: 'inset 0 0 95px rgba(244, 63, 94, 0.72)',
          background: 'radial-gradient(circle, transparent 58%, rgba(244,63,94,0.22) 100%)',
        }}
      />

      {/* Subtle Bullet-Time / Overcharge Atmospheric Edge Aura */}
      <div
        className={`pointer-events-none fixed inset-0 z-20 transition-opacity duration-500 ${
          isSlowMo || isOvercharge ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          boxShadow: isSlowMo
            ? 'inset 0 0 80px rgba(251, 191, 36, 0.34)'
            : 'inset 0 0 80px rgba(56, 189, 248, 0.34)',
        }}
      />

      {/* Top-Center Combat Telemetry Bar + Boss HP + Active Power-Up (hidden in safe practiceMode) */}
      {!practiceMode && (
      <div
        className="pointer-events-none fixed left-1/2 top-16 z-30 flex w-[calc(100%-1.5rem)] max-w-lg -translate-x-1/2 flex-col items-center gap-2 sm:top-5"
        style={{ marginTop: 'env(safe-area-inset-top)' }}
      >
        <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-zinc-950/82 px-3.5 py-2 text-zinc-100 shadow-2xl backdrop-blur-md sm:gap-5 sm:px-5">
          {/* Wave */}
          <div className="text-center">
            <div className="font-mono text-[8px] uppercase tracking-[0.2em] text-zinc-400">
              Oleada
            </div>
            <div className="font-mono text-sm font-bold text-amber-400 sm:text-base">
              {String(state.wave).padStart(2, '0')}
            </div>
          </div>

          <div className="h-6 w-px bg-white/10" />

          {/* Score + Combo */}
          <div className="text-center">
            <div className="flex items-center justify-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.2em] text-zinc-400">
              <span>Puntos</span>
              {state.combo > 1 && (
                <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1 text-[8px] font-bold text-amber-300">
                  <Flame className="h-2.5 w-2.5" /> ×{Math.min(5, 1 + Math.floor((state.combo - 1) / 3))}
                </span>
              )}
            </div>
            <div className="font-mono text-sm font-bold tracking-wider text-white sm:text-base">
              {String(state.score).padStart(5, '0')}
            </div>
          </div>

          <div className="h-6 w-px bg-white/10" />

          {/* Shield Bars */}
          <div>
            <div className="flex items-center gap-1 font-mono text-[8px] uppercase tracking-[0.2em] text-zinc-400">
              <Shield className="h-2.5 w-2.5 text-cyan-400" /> Escudo
            </div>
            <div className="mt-1 flex items-center gap-1">
              {Array.from({ length: state.maxShield }).map((_, idx) => {
                const filled = idx < state.shield;
                return (
                  <span
                    key={idx}
                    className={`h-2 w-5 rounded-sm transition-all duration-300 ${
                      filled
                        ? state.shield === 1
                          ? 'bg-rose-500 shadow-[0_0_8px_#f43f5e]'
                          : 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]'
                        : 'bg-white/15'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* High Score (desktop) */}
          <div className="hidden items-center gap-1.5 border-l border-white/10 pl-4 sm:flex">
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            <div>
              <div className="font-mono text-[8px] uppercase tracking-[0.2em] text-zinc-400">
                Récord
              </div>
              <div className="font-mono text-xs font-semibold text-zinc-200">
                {String(state.highScore).padStart(5, '0')}
              </div>
            </div>
          </div>
        </div>

        {/* Live Boss Health Bar (Supreme Pyramid or Archangel Monolith) */}
        {hasBoss && (
          <div className="w-64 rounded-lg border border-rose-500/45 bg-zinc-950/88 px-3 py-1.5 shadow-xl backdrop-blur-md sm:w-80">
            <div className="flex items-center justify-between font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-amber-200">
              <span className="flex items-center gap-1">
                <Skull className="h-3 w-3 text-rose-400" /> {state.bossName || 'Arcángel Monolito'}
              </span>
              <span>
                {state.bossHp} / {state.bossMaxHp}
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-600 via-amber-400 to-purple-500 transition-all duration-150"
                style={{ width: `${(state.bossHp / state.bossMaxHp) * 100}%` }}
              />
            </div>

            {state.pyramidCharging > 0.04 && (
              <div className="mt-1.5">
                <div className="flex items-center justify-between font-mono text-[9px] font-bold uppercase tracking-wider text-rose-300">
                  <span>⚡ RAYO CARGANDO — DISPARÁ PARA INTERRUMPIR</span>
                  <span>{Math.round(state.pyramidCharging * 100)}%</span>
                </div>
                <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-rose-950/90">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500 transition-all duration-75"
                    style={{ width: `${Math.min(100, state.pyramidCharging * 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Active Power-Up Countdown Pill */}
        {state.activePowerUp && state.powerUpTimeLeft > 0 && (
          <div
            className={`flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] shadow-lg backdrop-blur-md ${
              isSlowMo
                ? 'border-amber-400/50 bg-amber-950/75 text-amber-200'
                : 'border-sky-400/50 bg-sky-950/75 text-sky-200'
            }`}
          >
            {isSlowMo ? <Clock className="h-3 w-3 text-amber-300" /> : <Zap className="h-3 w-3 text-sky-300" />}
            <span>{isSlowMo ? 'Cámara Lenta' : 'Sobrecarga'}</span>
            <span className="opacity-80">{state.powerUpTimeLeft.toFixed(1)}s</span>
          </div>
        )}

        {/* Transient Event / Wave Announcement Banner */}
        {state.bannerText && !state.gameOver && (
          <div
            className="rounded-md border bg-zinc-950/85 px-4 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-white shadow-xl backdrop-blur-md"
            style={{ borderColor: `${state.bannerAccent}88`, color: state.bannerAccent }}
          >
            {state.bannerText}
          </div>
        )}
      </div>
      )}

      {/* Tactical Combat Crosshair + Hitmarker (×) */}
      {!state.gameOver && (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
          <div className="relative flex items-center justify-center">
            <div
              className={`h-11 w-11 rounded-full border transition-all duration-150 ${
                state.targetLocked
                  ? isOvercharge
                    ? 'scale-90 border-sky-300 shadow-[0_0_18px_rgba(56,189,248,0.75)]'
                    : 'scale-90 border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.6)]'
                  : 'scale-100 border-white/40'
              }`}
            />
            <span
              className={`absolute h-3 w-[1.5px] -translate-y-6 transition-colors ${
                state.targetLocked ? 'bg-amber-400' : 'bg-white/55'
              }`}
            />
            <span
              className={`absolute h-3 w-[1.5px] translate-y-6 transition-colors ${
                state.targetLocked ? 'bg-amber-400' : 'bg-white/55'
              }`}
            />
            <span
              className={`absolute h-[1.5px] w-3 -translate-x-6 transition-colors ${
                state.targetLocked ? 'bg-amber-400' : 'bg-white/55'
              }`}
            />
            <span
              className={`absolute h-[1.5px] w-3 translate-x-6 transition-colors ${
                state.targetLocked ? 'bg-amber-400' : 'bg-white/55'
              }`}
            />
            <span
              className={`absolute h-1.5 w-1.5 rounded-full ${
                state.targetLocked ? 'bg-rose-500' : 'bg-white'
              }`}
            />

            {/* Diagonal X Hitmarker flash */}
            <div
              className={`absolute transition-all duration-100 ${
                hitFlash ? 'scale-110 opacity-100' : 'scale-75 opacity-0'
              }`}
            >
              <span className="absolute left-1/2 top-1/2 h-[2px] w-6 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-amber-300 shadow-[0_0_8px_#fbbf24]" />
              <span className="absolute left-1/2 top-1/2 h-[2px] w-6 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-amber-300 shadow-[0_0_8px_#fbbf24]" />
            </div>

            {state.targetLocked && (
              <span className="absolute top-9 rounded bg-zinc-950/80 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-amber-300">
                OBJETIVO FIJADO
              </span>
            )}
          </div>
        </div>
      )}

      {/* Dedicated Thumb-Friendly FIRE Button */}
      {!state.gameOver && (
        <div
          className="pointer-events-auto fixed bottom-20 right-4 z-40 flex flex-col items-end gap-2 sm:bottom-44 sm:right-5"
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        >
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onFire();
            }}
            className={`flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 font-mono text-[10px] font-bold uppercase tracking-wider text-white shadow-2xl backdrop-blur-md transition active:scale-90 sm:h-14 sm:w-auto sm:flex-row sm:gap-2 sm:rounded-xl sm:px-4 ${
              isOvercharge
                ? 'border-sky-300 bg-gradient-to-br from-sky-600/90 to-cyan-400/90 shadow-[0_0_24px_rgba(56,189,248,0.75)]'
                : state.targetLocked
                  ? 'border-amber-300 bg-gradient-to-br from-rose-600/90 to-amber-500/90 shadow-[0_0_24px_rgba(255,106,43,0.65)]'
                  : 'border-rose-400/70 bg-rose-600/75 hover:bg-rose-500/90'
            }`}
            aria-label="Disparar (Espacio)"
          >
            <Crosshair className="h-5 w-5" />
            <span>Fuego</span>
          </button>

          <span className="hidden rounded bg-zinc-950/75 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-zinc-300 backdrop-blur-sm sm:block">
            {isMobile ? 'Tocá Ángeles o FUEGO' : 'Clic · Espacio · Tap'}
          </span>
        </div>
      )}

      {/* Clean Game Over Summary Modal */}
      {state.gameOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-rose-500/40 bg-zinc-950/95 p-6 text-center text-zinc-100 shadow-2xl">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 via-amber-400 to-rose-500" />

            <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-rose-400">
              Escudo Agotado
            </div>
            <h2 className="mt-1 font-mono text-2xl font-bold tracking-wider text-white">
              DEFENSA FINALIZADA
            </h2>

            {isNewRecord && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-amber-300">
                <Trophy className="h-3 w-3" /> Nuevo Récord
              </div>
            )}

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-white/5 p-3">
              <div>
                <div className="font-mono text-[9px] uppercase text-zinc-400">Puntos</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-white">{state.score}</div>
              </div>
              <div>
                <div className="font-mono text-[9px] uppercase text-zinc-400">Oleada</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-amber-400">{state.wave}</div>
              </div>
              <div>
                <div className="font-mono text-[9px] uppercase text-zinc-400">Ángeles</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-cyan-400">{state.kills}</div>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:brightness-110"
              >
                <RotateCcw className="h-4 w-4" /> Reintentar
              </button>
              <button
                type="button"
                onClick={onExitGame}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-zinc-200 transition hover:bg-white/15"
              >
                <X className="h-4 w-4" /> Salir
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
