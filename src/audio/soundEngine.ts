import type { ZoneId } from '../types/scene';

/**
 * Motor de audio procedural ligero basado en Web Audio API.
 * - Arranca desactivado (muted = true) hasta la interacción explícita del usuario.
 * - Genera ambiente arquitectónico sutil por sector, pasos sincronizados según piso,
 *   apertura hidráulica de compuertas, desbloqueo del Núcleo y feedback de hover/inspección.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;
  private muted = true;
  private currentZone: ZoneId = 'void';
  private lastStepTime = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);

      this.droneFilter = this.ctx.createBiquadFilter();
      this.droneFilter.type = 'lowpass';
      this.droneFilter.frequency.value = 180;
      this.droneFilter.Q.value = 1.2;

      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.08;

      this.droneOscA = this.ctx.createOscillator();
      this.droneOscA.type = 'triangle';
      this.droneOscA.frequency.value = 55;

      this.droneOscB = this.ctx.createOscillator();
      this.droneOscB.type = 'sine';
      this.droneOscB.frequency.value = 82.5;

      this.droneOscA.connect(this.droneFilter);
      this.droneOscB.connect(this.droneFilter);
      this.droneFilter.connect(this.droneGain);
      this.droneGain.connect(this.masterGain);

      this.droneOscA.start();
      this.droneOscB.start();
      this.applyZoneTone(this.currentZone);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (!mute) {
      const ctx = this.ensureContext();
      if (ctx && this.masterGain) {
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.32, now, 0.15);
      }
    } else if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.12);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setZone(zone: ZoneId): void {
    this.currentZone = zone;
    this.applyZoneTone(zone);
  }

  private applyZoneTone(zone: ZoneId): void {
    if (!this.ctx || !this.droneOscA || !this.droneOscB || !this.droneFilter || !this.droneGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const profiles: Record<ZoneId, { fA: number; fB: number; cutoff: number; level: number }> = {
      void: { fA: 98, fB: 147, cutoff: 260, level: 0.035 },
      hub: { fA: 58, fB: 87, cutoff: 185, level: 0.075 },
      branchA: { fA: 49, fB: 73.4, cutoff: 155, level: 0.09 },
      branchB: { fA: 65.4, fB: 130.8, cutoff: 290, level: 0.065 },
      branchC: { fA: 73.4, fB: 110, cutoff: 340, level: 0.095 },
    };
    const p = profiles[zone];
    this.droneOscA.frequency.setTargetAtTime(p.fA, now, 0.45);
    this.droneOscB.frequency.setTargetAtTime(p.fB, now, 0.45);
    this.droneFilter.frequency.setTargetAtTime(p.cutoff, now, 0.45);
    this.droneGain.gain.setTargetAtTime(p.level, now, 0.45);
  }

  /**
   * Procedural footsteps synced with CameraRig head-bob cycle.
   * Distinct acoustic texture per architectural floor material.
   */
  public playFootstep(zone: ZoneId): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    if (now - this.lastStepTime < 0.24) return;
    this.lastStepTime = now;

    // Slight natural pitch variation per step
    const jitter = 0.92 + Math.random() * 0.16;

    const surface: Record<
      ZoneId,
      { freq: number; q: number; bodyHz: number; dur: number; gain: number }
    > = {
      void: { freq: 1150, q: 1.4, bodyHz: 115, dur: 0.075, gain: 0.055 },
      hub: { freq: 520, q: 1.8, bodyHz: 78, dur: 0.095, gain: 0.09 },
      branchA: { freq: 880, q: 3.4, bodyHz: 92, dur: 0.09, gain: 0.085 },
      branchB: { freq: 1380, q: 2.8, bodyHz: 108, dur: 0.08, gain: 0.075 },
      branchC: { freq: 420, q: 2.6, bodyHz: 62, dur: 0.14, gain: 0.095 },
    };
    const s = surface[zone];

    // Filtered short impact noise
    const bufSize = Math.floor(ctx.sampleRate * s.dur);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const ch = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.pow(1 - i / bufSize, 2.2);
      ch[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(s.freq * jitter, now);
    band.Q.value = s.q;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(s.gain, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + s.dur);

    noise.connect(band);
    band.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);

    // Subtle heel thump
    const body = ctx.createOscillator();
    const bGain = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(s.bodyHz * jitter, now);
    body.frequency.exponentialRampToValueAtTime(34, now + s.dur);
    bGain.gain.setValueAtTime(s.gain * 0.9, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + s.dur);

    body.connect(bGain);
    bGain.connect(this.masterGain);
    body.start(now);
    body.stop(now + s.dur + 0.02);
  }

  /** Hydraulic slide + subtle mechanical latch for vertical guillotine doors */
  public playDoorSlide(opening: boolean): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const duration = 0.72;

    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.6;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.4;
    filter.frequency.setValueAtTime(opening ? 480 : 280, now);
    filter.frequency.exponentialRampToValueAtTime(opening ? 140 : 420, now + duration);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.18, now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + duration);

    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(opening ? 95 : 78, now + 0.02);
    thud.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    thudGain.gain.setValueAtTime(0.16, now + 0.02);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    thud.connect(thudGain);
    thudGain.connect(this.masterGain);
    thud.start(now + 0.02);
    thud.stop(now + 0.3);
  }

  /** Dramatic sci-fi harmonic triad when Branch C Core Chamber unlocks */
  public playUnlockChime(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const notes = [293.66, 440, 587.33, 880]; // D4 -> A4 -> D5 -> A5
    notes.forEach((freq, i) => {
      const start = now + i * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.7);
    });
  }

  /** Subtle double low pulse when clicking a sealed door */
  public playLockedBeep(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    [0, 0.11].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, now + offset);
      gain.gain.setValueAtTime(0.05, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.08);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.09);
    });
  }

  /** Subtle tactile tick when aiming at interactive doors, artworks, or artifacts */
  public playHoverTick(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.045);

    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /** Soft harmonic chime when focusing on an artwork or core artifact */
  public playInspect(open: boolean): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const freqs = open ? [392, 523.25] : [440, 329.6];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.04);
      gain.gain.setValueAtTime(0.001, now + idx * 0.04);
      gain.gain.linearRampToValueAtTime(0.055, now + idx * 0.04 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.26);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.28);
    });
  }

  /** Punchy Doom-sci-fi plasma/railgun shot (enhanced harmonic layer when Overcharged) */
  public playLaserShot(overcharged = false): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(overcharged ? 1280 : 980, now);
    osc.frequency.exponentialRampToValueAtTime(overcharged ? 120 : 165, now + (overcharged ? 0.17 : 0.12));

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(overcharged ? 3600 : 2800, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.15);

    gain.gain.setValueAtTime(overcharged ? 0.2 : 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (overcharged ? 0.18 : 0.13));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);

    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(overcharged ? 240 : 190, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    sGain.gain.setValueAtTime(overcharged ? 0.24 : 0.18, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    sub.connect(sGain);
    sGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.11);
  }

  /** Metallic ricochet ping when cracking an armored target or boss */
  public playArmorHit(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.11);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /** Layered bass boom + crystalline geometric shatter explosion */
  public playExplosion(heavy = false): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const dur = heavy ? 0.56 : 0.36;

    const boom = ctx.createOscillator();
    const bGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(heavy ? 125 : 105, now);
    boom.frequency.exponentialRampToValueAtTime(22, now + dur * 0.85);
    bGain.gain.setValueAtTime(heavy ? 0.34 : 0.24, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    boom.connect(bGain);
    bGain.connect(this.masterGain);
    boom.start(now);
    boom.stop(now + dur + 0.02);

    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const ch = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.pow(1 - i / bufSize, 1.8);
      ch[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(heavy ? 720 : 1050, now);
    band.frequency.exponentialRampToValueAtTime(150, now + dur);
    band.Q.value = 1.1;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(heavy ? 0.3 : 0.2, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(band);
    band.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);

    const chime = ctx.createOscillator();
    const cGain = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(heavy ? 587.3 : 784, now + 0.01);
    chime.frequency.exponentialRampToValueAtTime(heavy ? 880 : 1174, now + 0.14);
    cGain.gain.setValueAtTime(0.06, now + 0.01);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    chime.connect(cGain);
    cGain.connect(this.masterGain);
    chime.start(now + 0.01);
    chime.stop(now + 0.18);
  }

  /** Heavy warning impact when an enemy hits the player's shield */
  public playShieldHit(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.28);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 480;

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  /** Sci-fi pickup chime for Power-Ups (slowmo warp / shield restore / overcharge surge) */
  public playPowerUp(kind: 'slowmo' | 'shield' | 'overcharge'): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    if (kind === 'slowmo') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(130, now + 0.48);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.52);
      return;
    }

    const notes = kind === 'shield' ? [440, 554.37, 659.25] : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const start = now + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.35);
    });
  }

  /** Ominous Doom-style dual-tone industrial horn when a Geometric Boss spawns */
  public playBossAlert(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    [65.4, 98.0].forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.94, now + 0.72);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(380, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.13, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.8);
    });
  }

  /** Rising harmonic tension hum while the Supreme Pyramid charges its beam */
  public playBeamCharge(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 1.15);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(1800, now + 1.15);
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.85);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.22);
  }

  /** Heavy energy discharge when the Supreme Pyramid fires its golden-crimson beam */
  public playBeamFire(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.42);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  /** Ethereal golden-violet harmonic chord when the Pyramid Oracle speaks */
  public playOracleChime(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const notes = [293.66, 440.0, 587.33, 880.0]; // D4, A4, D5, A5 sacred fifths
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.001, now + i * 0.08);
      gain.gain.linearRampToValueAtTime(0.075, now + i * 0.08 + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 1.35);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 1.4);
    });
  }

  /** Blinding celestial burst + sub-bass thunder when shooting the Colossal Void Sky Pyramid */
  public playSkyFlash(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Deep resonant monolith sub-thunder
    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.85);
    sGain.gain.setValueAtTime(0.28, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    sub.connect(sGain);
    sGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.95);

    // Shimmering high harmonic flash chord
    [880, 1318.5, 1760].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.03);
      gain.gain.setValueAtTime(0.001, now + idx * 0.03);
      gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.03 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.03);
      osc.stop(now + 1.0);
    });
  }

  /** Dimensional warp whoosh + crystalline chord when entering a project web portal */
  public playPortalWarp(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Rising sub-bass hyper-warp sweep
    const sweep = ctx.createOscillator();
    const sGain = ctx.createGain();
    sweep.type = 'sine';
    sweep.frequency.setValueAtTime(58, now);
    sweep.frequency.exponentialRampToValueAtTime(240, now + 0.52);
    sweep.frequency.exponentialRampToValueAtTime(96, now + 0.72);
    sGain.gain.setValueAtTime(0.001, now);
    sGain.gain.linearRampToValueAtTime(0.22, now + 0.25);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.76);
    sweep.connect(sGain);
    sGain.connect(this.masterGain);
    sweep.start(now);
    sweep.stop(now + 0.78);

    // Shimmering portal ring harmonics
    [330, 495, 660, 990].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const start = now + idx * 0.06;
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, start + 0.45);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.065, start + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.62);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.65);
    });
  }

  /** Atmospheric resonant shift when toggling Void Solar Eclipse mode */
  public playEclipseShift(toEclipse: boolean): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(toEclipse ? 196 : 110, now);
    osc.frequency.exponentialRampToValueAtTime(toEclipse ? 73.4 : 293.6, now + 0.75);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.95);
  }
}

export const soundEngine = new SoundEngine();
