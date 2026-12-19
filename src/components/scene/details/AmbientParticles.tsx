import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getParticleSpriteTexture } from '../../../three/textures';

interface AmbientParticlesProps {
  center: [number, number, number];
  spread: [number, number, number];
  count?: number;
  color: string;
  size?: number;
  opacity?: number;
  speed?: number;
  active?: boolean;
}

/**
 * Lightweight GPU-friendly floating atmospheric dust / cleanroom motes.
 * Pauses CPU updates completely when the zone is not active/adjacent.
 */
export function AmbientParticles({
  center,
  spread,
  count = 65,
  color,
  size = 0.09,
  opacity = 0.42,
  speed = 0.25,
  active = true,
}: AmbientParticlesProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const sprite = useMemo(() => getParticleSpriteTexture(), []);

  const { basePositions, phases } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const ph = new Float32Array(count * 3);
    let seed = Math.abs(Math.floor(center[0] * 31 + center[2] * 17 + count * 13)) + 7;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < count; i++) {
      pos[i * 3] = center[0] + (rand() - 0.5) * spread[0];
      pos[i * 3 + 1] = center[1] + (rand() - 0.5) * spread[1];
      pos[i * 3 + 2] = center[2] + (rand() - 0.5) * spread[2];

      ph[i * 3] = rand() * Math.PI * 2;
      ph[i * 3 + 1] = 0.6 + rand() * 0.9;
      ph[i * 3 + 2] = rand() * Math.PI * 2;
    }

    return { basePositions: pos, phases: ph };
  }, [center, spread, count]);

  const livePositions = useMemo(() => new Float32Array(basePositions), [basePositions]);

  useFrame((state) => {
    if (!active || !pointsRef.current) return;
    const attr = pointsRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const t = state.clock.elapsedTime * speed;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const p0 = phases[i3];
      const p1 = phases[i3 + 1];
      const p2 = phases[i3 + 2];

      arr[i3] = basePositions[i3] + Math.sin(t * p1 + p0) * 0.22;
      arr[i3 + 1] = basePositions[i3 + 1] + Math.cos(t * 0.8 * p1 + p2) * 0.18;
      arr[i3 + 2] = basePositions[i3 + 2] + Math.sin(t * 0.65 + p2) * 0.22;
    }
    attr.needsUpdate = true;
  });

  if (!active) return null;

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={livePositions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        map={sprite}
        color={color}
        size={size}
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}
