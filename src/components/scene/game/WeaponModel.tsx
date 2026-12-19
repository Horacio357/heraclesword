import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface WeaponModelProps {
  recoilRef: React.MutableRefObject<number>;
  muzzleFlashRef: React.MutableRefObject<number>;
  powerUpRef: React.MutableRefObject<'slowmo' | 'overcharge' | null>;
}

/**
 * Minimalist Doom-inspired 3D first-person geometric plasma emitter.
 * Synced cleanly to camera transform in useFrame (zero camera reparenting),
 * with subtle idle sway, physical recoil kickback, spinning core, and muzzle flash.
 */
export function WeaponModel({ recoilRef, muzzleFlashRef, powerUpRef }: WeaponModelProps) {
  const { camera } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const gunRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const flashRef = useRef<THREE.Mesh>(null);
  const railMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const flashMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const normalColor = useMemo(() => new THREE.Color('#ff6a2b'), []);
  const overchargeColor = useMemo(() => new THREE.Color('#38bdf8'), []);
  const slowmoColor = useMemo(() => new THREE.Color('#fbbf24'), []);
  const workingColor = useMemo(() => new THREE.Color('#ff6a2b'), []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // Anchor root cleanly to active camera position & orientation
    if (rootRef.current) {
      rootRef.current.position.copy(camera.position);
      rootRef.current.quaternion.copy(camera.quaternion);
    }

    // Decay recoil & muzzle flash smoothly
    if (recoilRef.current > 0.001) {
      recoilRef.current = THREE.MathUtils.damp(recoilRef.current, 0, 16, delta);
    }
    if (muzzleFlashRef.current > 0.001) {
      muzzleFlashRef.current = Math.max(0, muzzleFlashRef.current - delta * 11);
    }

    const r = recoilRef.current;
    const f = muzzleFlashRef.current;

    if (gunRef.current) {
      // Lower-right camera-local placement + organic breathing sway + recoil kickback
      const swayX = Math.sin(t * 1.6) * 0.007;
      const swayY = Math.cos(t * 2.4) * 0.006;
      gunRef.current.position.set(0.28 + swayX, -0.25 + swayY + r * 0.014, -0.52 + r * 0.085);
      gunRef.current.rotation.set(0.05 + r * 0.22, -0.09, -0.04 + swayX * 1.5);
    }

    if (coreRef.current) {
      const spin = powerUpRef.current === 'overcharge' ? 7.5 : 3.2;
      coreRef.current.rotation.z += delta * spin;
      coreRef.current.rotation.x += delta * spin * 0.6;
    }

    // Smooth rail color transition based on active Power-Up
    const targetColor =
      powerUpRef.current === 'overcharge'
        ? overchargeColor
        : powerUpRef.current === 'slowmo'
          ? slowmoColor
          : normalColor;
    workingColor.lerp(targetColor, 1 - Math.exp(-9 * delta));

    if (railMatRef.current) {
      railMatRef.current.color.copy(workingColor);
      railMatRef.current.emissive.copy(workingColor);
      railMatRef.current.emissiveIntensity = 1.6 + f * 2.4;
    }

    if (flashRef.current && flashMatRef.current) {
      flashRef.current.visible = f > 0.02;
      flashRef.current.scale.setScalar(0.5 + f * 1.4);
      flashMatRef.current.color.copy(workingColor);
      flashMatRef.current.opacity = f * 0.95;
    }
  });

  return (
    <group ref={rootRef}>
      <group ref={gunRef} position={[0.28, -0.25, -0.52]}>
        {/* Main dark-titanium brutalist chassis */}
        <mesh position={[0, -0.015, 0.05]}>
          <boxGeometry args={[0.11, 0.09, 0.34]} />
          <meshStandardMaterial color="#1d2129" metalness={0.82} roughness={0.28} />
        </mesh>

        {/* Upper split magnetic accelerator rails */}
        {[-0.042, 0.042].map((rx) => (
          <mesh key={rx} position={[rx, 0.036, -0.05]}>
            <boxGeometry args={[0.026, 0.032, 0.36]} />
            <meshStandardMaterial color="#272c36" metalness={0.86} roughness={0.22} />
          </mesh>
        ))}

        {/* Glowing central plasma energy strip */}
        <mesh position={[0, 0.035, -0.04]}>
          <boxGeometry args={[0.026, 0.014, 0.34]} />
          <meshStandardMaterial
            ref={railMatRef}
            color="#ff6a2b"
            emissive="#ff6a2b"
            emissiveIntensity={1.6}
            toneMapped={false}
          />
        </mesh>

        {/* Floating spinning energy crystal suspended between the rails */}
        <mesh ref={coreRef} position={[0, 0.042, -0.18]}>
          <octahedronGeometry args={[0.024, 0]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>

        {/* Muzzle Flash burst */}
        <mesh ref={flashRef} position={[0, 0.036, -0.27]} visible={false}>
          <octahedronGeometry args={[0.065, 0]} />
          <meshBasicMaterial
            ref={flashMatRef}
            color="#ff6a2b"
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}
