import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Crosshair,
  Loader2,
  Send,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import type { OracleMessage, OracleStage, SiteIdentity } from '../../types/scene';
import { askPyramidOracle } from '../../services/oracleService';
import { soundEngine } from '../../audio/soundEngine';

interface OracleModalProps {
  open: boolean;
  stage: OracleStage;
  identity: SiteIdentity;
  questionsLeft: number;
  maxQuestions: number;
  victoryUnlocked: boolean;
  visitUsed: boolean;
  messages: OracleMessage[];
  onChooseCombatPath: () => void;
  onChooseVisitPath: () => void;
  onConsumeQuestion: (userMsg: OracleMessage, oracleMsg: OracleMessage) => void;
  onOpenManifesto: () => void;
  onClose: () => void;
}

const SUGGESTED_QUESTIONS = [
  '¿Qué primer paso debería dar hoy en mi proyecto?',
  'Tengo una decisión difícil, ¿cómo encontrar claridad?',
  '¿Cómo superar el bloqueo creativo?',
];

export function OracleModal({
  open,
  stage,
  identity,
  questionsLeft,
  maxQuestions,
  victoryUnlocked,
  visitUsed,
  messages,
  onChooseCombatPath,
  onChooseVisitPath,
  onConsumeQuestion,
  onOpenManifesto,
  onClose,
}: OracleModalProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open && stage === 'chat') {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, stage, loading]);

  if (!open) return null;

  const handleSubmit = async (rawQuestion?: string) => {
    const q = (rawQuestion ?? input).trim();
    if (!q || loading || questionsLeft <= 0) return;

    setInput('');
    setLoading(true);
    try {
      const reply = await askPyramidOracle({
        question: q,
        history: messages,
        systemPrompt: identity.oracleSystemPrompt,
        clientApiKey: identity.oracleApiKey,
      });
      soundEngine.playOracleChime();
      onConsumeQuestion(
        { role: 'user', text: q },
        { role: 'oracle', text: reply.answer, source: reply.source }
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-3 backdrop-blur-md sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="oracle-modal-title"
    >
      <div
        className="relative flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-amber-400/35 bg-[#100b1a]/96 text-zinc-100 shadow-[0_0_60px_rgba(192,132,252,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sacred gold-violet top hairline */}
        <div className="h-[2px] w-full bg-gradient-to-r from-purple-500 via-amber-400 to-cyan-400" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Oráculo de la Pirámide · 3 · 5 · 7 · 9</span>
            </div>
            <h2
              id="oracle-modal-title"
              className="mt-1 font-sans text-lg font-semibold tracking-tight text-white sm:text-xl"
            >
              {stage === 'welcome'
                ? 'Audiencia ante los Tres Anillos'
                : victoryUnlocked
                  ? 'Oráculo Desbloqueado · Senda del Combate'
                  : 'Oráculo · Audiencia de Visita'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/5 text-zinc-300 transition hover:border-white/30 hover:bg-white/10 hover:text-white"
            aria-label="Cerrar Oráculo (ESC)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* ================= STAGE 1: CORDIAL GREETING & TWO PATHS ================= */}
        {stage === 'welcome' ? (
          <div className="overflow-y-auto p-5 sm:p-6">
            <div className="rounded-xl border border-purple-400/25 bg-purple-950/25 p-4 sm:p-5">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-purple-300">
                <Compass className="h-3.5 w-3.5 text-amber-300" /> Saludo de la Pirámide
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-200 sm:text-[15px]">
                Bienvenido al Santuario del Sector C, viajero. Has cruzado las columnas y llegado
                ante la Escuadra, el Compás y los Tres Anillos. Te recibo con respeto y pongo ante
                vos <strong>dos caminos</strong> para recibir mi consejo:
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {/* Path 1: Combat Trial -> 3 Questions */}
              <div className="flex flex-col justify-between rounded-xl border border-amber-400/40 bg-gradient-to-b from-amber-500/12 to-rose-950/20 p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      <Swords className="h-3 w-3" /> Modo Juego
                    </span>
                    <span className="font-mono text-xs font-bold text-amber-200">3 PREGUNTAS</span>
                  </div>
                  <h3 className="mt-3 font-mono text-sm font-semibold uppercase tracking-wide text-white">
                    Desafiar a la Pirámide
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                    Enfrentá a la Pirámide Suprema, interrumpí sus rayos de energía y derrotá a los
                    Ángeles que invoca. Si salís victorioso, responderé <strong>3 preguntas</strong>{' '}
                    tuyas con toda mi sabiduría.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onChooseCombatPath}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-rose-600 to-amber-500 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:brightness-110"
                >
                  <Crosshair className="h-4 w-4" />
                  {victoryUnlocked ? 'Volver a Combatir' : 'Aceptar Combate (3)'}
                </button>
              </div>

              {/* Path 2: Peaceful Visit -> 1 Question */}
              <div className="flex flex-col justify-between rounded-xl border border-purple-400/35 bg-gradient-to-b from-purple-500/12 to-zinc-900/60 p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded bg-purple-500/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-purple-200">
                      <Sparkles className="h-3 w-3" /> Modo Visita
                    </span>
                    <span className="font-mono text-xs font-bold text-purple-200">
                      {victoryUnlocked ? `${questionsLeft} RESTANTES` : '1 PREGUNTA'}
                    </span>
                  </div>
                  <h3 className="mt-3 font-mono text-sm font-semibold uppercase tracking-wide text-white">
                    Audiencia Pacífica
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                    {victoryUnlocked
                      ? 'Ya demostraste tu temple frente a la Pirámide. Continuá tu diálogo con el Oráculo.'
                      : visitUsed
                        ? 'Ya utilizaste tu consulta gratuita de visitante. Podés aceptar el desafío de combate para ganar 3 preguntas.'
                        : 'Entrá en paz sin combatir y formulá 1 pregunta directa sobre cualquier duda, proyecto o decisión.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onChooseVisitPath}
                  disabled={!victoryUnlocked && visitUsed && questionsLeft <= 0}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-purple-300/45 bg-purple-500/25 px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-purple-500/40 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  {victoryUnlocked
                    ? 'Abrir Oráculo'
                    : visitUsed && questionsLeft <= 0
                      ? 'Consulta de visita usada'
                      : 'Hacer 1 Pregunta'}
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={onOpenManifesto}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-300 transition hover:bg-white/15 hover:text-white"
              >
                <BookOpen className="h-3.5 w-3.5 text-purple-300" /> Leer Manifiesto & Enlaces
              </button>

              <button
                type="button"
                onClick={onClose}
                className="font-mono text-[11px] uppercase tracking-wider text-zinc-400 hover:text-white"
              >
                Decidir después [ESC]
              </button>
            </div>
          </div>
        ) : (
          /* ================= STAGE 2: AI ORACLE QUESTION & ADVICE CHAT ================= */
          <>
            {/* Remaining Questions Counter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-zinc-950/60 px-5 py-2.5 sm:px-6">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-zinc-300">
                <span>Consultas disponibles:</span>
                <span className="font-bold text-amber-300">
                  {questionsLeft} / {maxQuestions}
                </span>
                <div className="ml-1 flex items-center gap-1">
                  {Array.from({ length: maxQuestions }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-2 w-2 rotate-45 transition ${
                        i < questionsLeft
                          ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24]'
                          : 'bg-white/15'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenManifesto}
                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-purple-300 hover:text-purple-200"
              >
                <BookOpen className="h-3 w-3" /> Manifiesto
              </button>
            </div>

            {/* Conversation History */}
            <div className="flex-1 space-y-3 overflow-y-auto p-5 sm:p-6">
              {messages.length === 0 && (
                <div className="rounded-xl border border-amber-400/25 bg-amber-500/5 p-4 text-sm text-zinc-300">
                  <p className="leading-relaxed">
                    {victoryUnlocked
                      ? 'Has superado la prueba de los Tres Anillos. Disponés de 3 preguntas: escribime lo que quieras consultar y te ofreceré mi consejo.'
                      : 'Bienvenido en modo visita. Disponés de 1 pregunta: escribime aquello sobre lo que buscás consejo o claridad.'}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {SUGGESTED_QUESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => void handleSubmit(s)}
                        disabled={loading || questionsLeft <= 0}
                        className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-left text-[11px] text-zinc-200 transition hover:border-amber-400/50 hover:bg-amber-500/15"
                      >
                        “{s}”
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'border border-cyan-400/30 bg-cyan-950/45 text-cyan-50'
                        : 'border border-amber-400/30 bg-gradient-to-br from-purple-950/60 to-zinc-900/90 text-zinc-100 shadow-lg'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-3 font-mono text-[9px] uppercase tracking-[0.18em] opacity-70">
                      <span>{m.role === 'user' ? 'Tu Pregunta' : 'Pirámide Suprema'}</span>
                      {m.role === 'oracle' && (
                        <span className="text-amber-300">
                          {m.source === 'gemini' ? 'IA Gemini' : 'Oráculo Local'}
                        </span>
                      )}
                    </div>
                    <p className="whitespace-pre-line">{m.text}</p>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2.5 rounded-xl border border-purple-400/25 bg-purple-950/30 px-4 py-3 font-mono text-xs text-purple-200">
                  <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                  <span>Los Tres Anillos están alineando tu respuesta...</span>
                </div>
              )}
              <div ref={scrollEndRef} />
            </div>

            {/* Footer Input or Out-of-Questions Call to Action */}
            <div className="border-t border-white/10 bg-zinc-950/80 p-4 sm:px-6">
              {questionsLeft > 0 ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSubmit();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={loading}
                    placeholder="Escribí tu pregunta para la Pirámide..."
                    className="flex-1 rounded-xl border border-white/15 bg-zinc-900/90 px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-amber-400/70"
                  />
                  <button
                    type="submit"
                    disabled={loading || !input.trim()}
                    className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-purple-500 px-4 font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Consultar</span>
                  </button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-zinc-400">
                    {victoryUnlocked
                      ? 'Completaste tus 3 consultas del Oráculo. Podés volver a desafiar a la Pirámide cuando quieras.'
                      : 'Completaste tu consulta de visita. ¿Querés desafiar a la Pirámide para desbloquear 3 preguntas?'}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onChooseCombatPath}
                      className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-600 to-amber-500 px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-white transition hover:brightness-110"
                    >
                      <Swords className="h-3.5 w-3.5" />
                      {victoryUnlocked ? 'Revancha (3)' : 'Pelear por 3 Preguntas'}
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-zinc-200 hover:bg-white/15"
                    >
                      Cerrar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
