import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface PyramidMonumentProps {
  variant?: 'sanctuary' | 'colossal';
  accent?: string;
  hovered?: boolean;
  active?: boolean;
  /** 0..1 combat intensity multiplier (speeds up rings & intensifies glow) */
  combatIntensity?: number;
  /** 0..1 beam charge progress on the pyramid apex */
  chargeAmount?: number;
  /** 0..1 white damage flash */
  hitFlash?: number;
  fog?: boolean;
}

const PYRAMID_GEO = new THREE.ConeGeometry(0.86, 1.36, 4);
const PYRAMID_EDGES = new THREE.EdgesGeometry(PYRAMID_GEO);
const APEX_EYE_GEO = new THREE.OctahedronGeometry(0.22, 0);
const RING_1_GEO = new THREE.TorusGeometry(1.16, 0.036, 24, 96);
const RING_2_GEO = new THREE.TorusGeometry(1.42, 0.03, 24, 104);
const RING_3_GEO = new THREE.TorusGeometry(1.68, 0.026, 24, 112);

export function PyramidMonument({
  variant = 'sanctuary',
  accent = '#c084fc',
  hovered = false,
  active = true,
  combatIntensity = 0,
  chargeAmount = 0,
  hitFlash = 0,
  fog = true,
}: PyramidMonumentProps) {
  const pyramidRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const eyeRef = useRef<THREE.Mesh>(null);
  const chargeOrbRef = useRef<THREE.Mesh>(null);
  const bodyMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const isColossal = variant === 'colossal';
  const baseEmissive = useMemo(
    () => new THREE.Color(isColossal ? '#6b7280' : accent),
    [accent, isColossal]
  );
  const goldColor = useMemo(() => new THREE.Color('#fbbf24'), []);
  const crimsonColor = useMemo(() => new THREE.Color('#f43f5e'), []);
  const whiteColor = useMemo(() => new THREE.Color('#ffffff'), []);

  useFrame((state, rawDelta) => {
    if (!active) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    const speedMult = isColossal
      ? 0.28
      : 1 + (hovered ? 0.9 : 0) + combatIntensity * 1.8 + chargeAmount * 1.4;

    if (pyramidRef.current) {
      pyramidRef.current.rotation.y += delta * 0.36 * speedMult;
      pyramidRef.current.position.y = Math.sin(t * (isColossal ? 0.55 : 1.5)) * (isColossal ? 0.14 : 0.09);
    }

    // 3 independent concentric rings spinning on orthogonal axes
    if (ring1Ref.current) {
      ring1Ref.current.rotation.x += delta * 0.62 * speedMult;
      ring1Ref.current.rotation.y += delta * 0.34 * speedMult;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y -= delta * 0.54 * speedMult;
      ring2Ref.current.rotation.z += delta * 0.48 * speedMult;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.x -= delta * 0.32 * speedMult;
      ring3Ref.current.rotation.z -= delta * 0.44 * speedMult;
    }

    if (eyeRef.current) {
      eyeRef.current.rotation.y -= delta * 1.4 * speedMult;
      const pulse = 1 + Math.sin(t * 3.8) * 0.12 + chargeAmount * 0.65;
      eyeRef.current.scale.setScalar(pulse);
    }

    if (chargeOrbRef.current) {
      const s = 0.01 + chargeAmount * 0.72;
      chargeOrbRef.current.scale.setScalar(s);
      chargeOrbRef.current.visible = chargeAmount > 0.02;
    }

    if (bodyMatRef.current && !isColossal) {
      bodyMatRef.current.emissive.copy(baseEmissive);
      if (chargeAmount > 0.05) {
        bodyMatRef.current.emissive.lerp(crimsonColor, chargeAmount * 0.8);
      } else if (hovered) {
        bodyMatRef.current.emissive.lerp(goldColor, 0.55);
      }
      if (hitFlash > 0.01) {
        bodyMatRef.current.emissive.lerp(whiteColor, Math.min(1, hitFlash));
      }
      bodyMatRef.current.emissiveIntensity =
        (hovered ? 1.35 : 0.75) + combatIntensity * 0.5 + chargeAmount * 1.4 + hitFlash * 2.5;
    }
  });

  return (
    <group>
      {/* Central 4-sided Monolithic Pyramid */}
      <group ref={pyramidRef}>
        <mesh geometry={PYRAMID_GEO} rotation={[0, Math.PI / 4, 0]}>
          <meshStandardMaterial
            ref={bodyMatRef}
            color={isColossal ? '#272b35' : '#1b132b'}
            emissive={isColossal ? '#3b4254' : accent}
            emissiveIntensity={isColossal ? 0.32 : 0.78}
            metalness={isColossal ? 0.55 : 0.86}
            roughness={isColossal ? 0.45 : 0.18}
            toneMapped={!isColossal ? false : true}
            fog={fog}
          />
        </mesh>

        {/* Sacred golden luminous edge filigree */}
        <lineSegments geometry={PYRAMID_EDGES} rotation={[0, Math.PI / 4, 0]} scale={1.008}>
          <lineBasicMaterial
            color={isColossal ? '#d4af37' : '#fbbf24'}
            transparent
            opacity={isColossal ? 0.72 : 0.92}
            fog={fog}
          />
        </lineSegments>

        {/* Floating Radiant Apex Eye above the Pyramid summit */}
        <mesh ref={eyeRef} geometry={APEX_EYE_GEO} position={[0, 0.94, 0]}>
          <meshStandardMaterial
            color="#fef3c7"
            emissive={chargeAmount > 0.15 ? '#f43f5e' : '#fbbf24'}
            emissiveIntensity={isColossal ? 1.3 : 2.1}
            metalness={0.6}
            roughness={0.15}
            toneMapped={false}
            fog={fog}
          />
        </mesh>

        {/* Beam Charge Energy Core on Summit (active during Pyramid Boss laser attack) */}
        <mesh ref={chargeOrbRef} position={[0, 0.94, 0]} visible={false}>
          <sphereGeometry args={[0.45, 16, 16]} />
          <meshBasicMaterial
            color="#fb7185"
            transparent
            opacity={0.78}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Ring 1 — Inner Golden Gyroscope Ring */}
      <mesh ref={ring1Ref} geometry={RING_1_GEO} rotation={[Math.PI / 3, 0, 0]}>
        <meshStandardMaterial
          color={isColossal ? '#d4af37' : '#fbbf24'}
          emissive={isColossal ? '#b88a28' : '#fbbf24'}
          emissiveIntensity={isColossal ? 0.55 : hovered ? 2.1 : 1.35}
          metalness={0.88}
          roughness={0.2}
          toneMapped={isColossal}
          fog={fog}
        />
      </mesh>

      {/* Ring 2 — Middle Violet / Obsidian Astrolabe Ring */}
      <mesh ref={ring2Ref} geometry={RING_2_GEO} rotation={[0, Math.PI / 4, Math.PI / 3]}>
        <meshStandardMaterial
          color={isColossal ? '#4b5563' : '#e4e4e7'}
          emissive={isColossal ? '#64748b' : accent}
          emissiveIntensity={isColossal ? 0.38 : hovered ? 1.7 : 0.95}
          metalness={0.9}
          roughness={0.22}
          toneMapped={isColossal}
          fog={fog}
        />
      </mesh>

      {/* Ring 3 — Outer Celestial Halo Ring */}
      <mesh ref={ring3Ref} geometry={RING_3_GEO} rotation={[-Math.PI / 4, Math.PI / 3, 0]}>
        <meshStandardMaterial
          color={isColossal ? '#94a3b8' : '#e9d5ff'}
          emissive={isColossal ? '#cbd5e1' : chargeAmount > 0.1 ? '#f43f5e' : '#38bdf8'}
          emissiveIntensity={isColossal ? 0.42 : hovered ? 1.85 : 1.05}
          metalness={0.85}
          roughness={0.22}
          toneMapped={isColossal}
          fog={fog}
        />
      </mesh>
    </group>
  );
}
