import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getVentGrateTexture, getVolumetricBeamTexture } from '../../../three/textures';

/* ============================================================================
 * 1. FloorVentGrate — Recessed metallic ventilation pit with subtle under-glow
 * ========================================================================== */
interface FloorVentGrateProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  width?: number;
  length?: number;
  glowColor: string;
  glowIntensity?: number;
}

export function FloorVentGrate({
  position,
  rotation = [0, 0, 0],
  width = 1.1,
  length = 2.1,
  glowColor,
  glowIntensity = 1.4,
}: FloorVentGrateProps) {
  const grateTex = useMemo(() => getVentGrateTexture(), []);

  return (
    <group position={position} rotation={rotation}>
      {/* Glowing sub-floor cavity */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <planeGeometry args={[width - 0.1, length - 0.1]} />
        <meshStandardMaterial
          color={glowColor}
          emissive={glowColor}
          emissiveIntensity={glowIntensity}
          toneMapped={false}
        />
      </mesh>
      {/* Slatted industrial steel grate on top */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]}>
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial
          map={grateTex}
          transparent
          alphaTest={0.25}
          metalness={0.78}
          roughness={0.34}
        />
      </mesh>
    </group>
  );
}

/* ============================================================================
 * 2. VolumetricShaft — Lightweight fake volumetric light cone (additive planes)
 * ========================================================================== */
interface VolumetricShaftProps {
  position: [number, number, number];
  width?: number;
  height?: number;
  color: string;
  opacity?: number;
}

export function VolumetricShaft({
  position,
  width = 2.6,
  height = 3.8,
  color,
  opacity = 0.085,
}: VolumetricShaftProps) {
  const beamTex = useMemo(() => getVolumetricBeamTexture(), []);

  return (
    <group position={position}>
      {[0, Math.PI / 2].map((ry) => (
        <mesh key={ry} rotation={[0, ry, 0]}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial
            map={beamTex}
            color={color}
            transparent
            opacity={opacity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}

/* ============================================================================
 * 3. OverheadConduit — Industrial Doom-style paired ceiling pipes + brackets
 * ========================================================================== */
interface OverheadConduitProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  length: number;
  color?: string;
}

export function OverheadConduit({
  position,
  rotation = [0, 0, 0],
  length,
  color = '#2c313a',
}: OverheadConduitProps) {
  const clampCount = Math.max(2, Math.floor(length / 3.4));
  const clamps = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i < clampCount; i++) {
      const norm = clampCount === 1 ? 0 : i / (clampCount - 1) - 0.5;
      arr.push(norm * (length - 1.2));
    }
    return arr;
  }, [clampCount, length]);

  return (
    <group position={position} rotation={rotation}>
      {/* Primary thick pipe */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <cylinderGeometry args={[0.075, 0.075, length, 10]} />
        <meshStandardMaterial color={color} metalness={0.76} roughness={0.32} />
      </mesh>
      {/* Secondary thin conduit pipe */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0.14, -0.1, 0]}>
        <cylinderGeometry args={[0.038, 0.038, length, 8]} />
        <meshStandardMaterial color="#1f232a" metalness={0.8} roughness={0.28} />
      </mesh>
      {/* Mounting collars */}
      {clamps.map((z, idx) => (
        <mesh key={idx} position={[0.06, -0.04, z]}>
          <boxGeometry args={[0.26, 0.24, 0.14]} />
          <meshStandardMaterial color="#171a20" metalness={0.75} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

/* ============================================================================
 * 4. TelemetryConsole — Animated procedural sci-fi wall diagnostic display
 * ========================================================================== */
interface TelemetryConsoleProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  title: string;
  accent: string;
  statusText: string;
  active?: boolean;
}

export function TelemetryConsole({
  position,
  rotation = [0, 0, 0],
  title,
  accent,
  statusText,
  active = true,
}: TelemetryConsoleProps) {
  const lastDraw = useRef(-1);

  const { canvas, ctx, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    const context = c.getContext('2d')!;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas: c, ctx: context, texture: tex };
  }, []);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // Draw at least once on mount, then pause updates when zone is off-screen
    if (!active && lastDraw.current >= 0) return;
    if (lastDraw.current >= 0 && t - lastDraw.current < 0.12) return;
    lastDraw.current = t;

    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#090d12';
    ctx.fillRect(0, 0, w, h);

    // Subtle scanlines
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1);
    }

    // Header bar
    ctx.fillStyle = accent;
    ctx.fillRect(10, 10, w - 20, 3);
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(title, 12, 30);

    // Blinking status dot
    ctx.globalAlpha = Math.sin(t * 4) > 0 ? 1 : 0.3;
    ctx.beginPath();
    ctx.arc(w - 18, 25, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Animated oscilloscope waveform
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 14; x < w - 14; x += 4) {
      const norm = (x - 14) / (w - 28);
      const y =
        76 +
        Math.sin(norm * 14 + t * 3.4) * 14 * Math.sin(norm * Math.PI) +
        Math.cos(norm * 26 - t * 2.1) * 5;
      if (x === 14) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Animated diagnostic bars
    for (let i = 0; i < 6; i++) {
      const barH = 10 + Math.abs(Math.sin(t * 1.8 + i * 1.1)) * 22;
      ctx.fillStyle = i === 5 ? '#ffffff' : accent;
      ctx.globalAlpha = 0.78;
      ctx.fillRect(14 + i * 20, 134 - barH, 12, barH);
    }
    ctx.globalAlpha = 1;

    // Live numeric readout
    const temp = (21.4 + Math.sin(t * 0.7) * 0.6).toFixed(1);
    ctx.fillStyle = 'rgba(244,244,245,0.75)';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(statusText, w - 14, 118);
    ctx.fillStyle = accent;
    ctx.fillText(`PRES 101.${Math.floor(Math.abs(Math.sin(t) * 9))} kPa · ${temp}°C`, w - 14, 134);

    // Border frame
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    texture.needsUpdate = true;
  });

  return (
    <group position={position} rotation={rotation}>
      {/* Beveled metal wall housing */}
      <mesh position={[0, 0, 0.03]}>
        <boxGeometry args={[1.18, 0.78, 0.08]} />
        <meshStandardMaterial color="#181b21" metalness={0.78} roughness={0.34} />
      </mesh>
      {/* Glowing screen surface */}
      <mesh position={[0, 0, 0.074]}>
        <planeGeometry args={[1.06, 0.66]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}
