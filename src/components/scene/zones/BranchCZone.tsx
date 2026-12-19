import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { HoverTarget, SectionMeta, SiteIdentity } from '../../../types/scene';
import {
  getConcreteBumpTexture,
  getConcreteRoughnessTexture,
  getConcreteTexture,
} from '../../../three/textures';
import { soundEngine } from '../../../audio/soundEngine';
import { AmbientParticles } from '../details/AmbientParticles';
import {
  FloorVentGrate,
  OverheadConduit,
  TelemetryConsole,
  VolumetricShaft,
} from '../details/ArchitecturalDetails';

interface BranchCZoneProps {
  identity: SiteIdentity;
  sectionMeta: SectionMeta;
  highFx: boolean;
  active: boolean;
  isMobile: boolean;
  isInspectingCore: boolean;
  onSelectCore: () => void;
  onHoverChange: (target: HoverTarget | null) => void;
}

export function BranchCZone({
  identity,
  sectionMeta,
  highFx,
  active,
  isMobile,
  isInspectingCore,
  onSelectCore,
  onHoverChange,
}: BranchCZoneProps) {
  const accent = sectionMeta.accent || '#c084fc';
  const coreGroupRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const crystalRef = useRef<THREE.Mesh>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);

  const [hovered, setHovered] = useState(false);
  const hoverAmt = useRef(0);

  const wallTex = useMemo(
    () => getConcreteTexture('branchC-wall', '#251e34', 'rgba(12,8,20,0.45)', 4, 2),
    []
  );
  const wallBump = useMemo(() => getConcreteBumpTexture(4, 2), []);
  const wallRough = useMemo(() => getConcreteRoughnessTexture(4, 2), []);

  const floorTex = useMemo(
    () => getConcreteTexture('branchC-floor', '#181424', 'rgba(6,4,12,0.55)', 4, 5),
    []
  );
  const floorBump = useMemo(() => getConcreteBumpTexture(4, 5), []);
  const floorRough = useMemo(() => getConcreteRoughnessTexture(4, 5), []);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame((state, rawDelta) => {
    if (!active) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const targetHover = hovered || isInspectingCore ? 1 : 0;
    hoverAmt.current = THREE.MathUtils.damp(hoverAmt.current, targetHover, 6, delta);

    const spinBoost = 1 + hoverAmt.current * 1.4;

    if (coreGroupRef.current) {
      coreGroupRef.current.position.y = 2.25 + Math.sin(t * 1.4) * 0.12;
    }
    if (crystalRef.current) {
      crystalRef.current.rotation.y += delta * 0.55 * spinBoost;
      crystalRef.current.rotation.x = Math.sin(t * 0.7) * 0.25;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * 0.42 * spinBoost;
      outerRingRef.current.rotation.x += delta * 0.28 * spinBoost;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.y -= delta * 0.65 * spinBoost;
      innerRingRef.current.rotation.z -= delta * 0.35 * spinBoost;
    }
    if (coreLightRef.current) {
      coreLightRef.current.intensity = 2.8 + hoverAmt.current * 2.2 + Math.sin(t * 2.6) * 0.35;
    }
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = 'pointer';
    soundEngine.playHoverTick();
    onHoverChange({
      kind: 'artifact',
      id: 'core-artifact',
      title: `${identity.coreCode} · ${identity.coreTitle}`,
      actionHint: 'CLIC O [E] PARA ABRIR MANIFIESTO',
      accent: '#c084fc',
    });
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(false);
    document.body.style.cursor = 'auto';
    onHoverChange(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelectCore();
  };

  // Sanctuary Chamber: x = -4.6..+4.6 (width 9.2), z = -19.5..-33.5 (length 14.0, center -26.5), height 5.4
  return (
    <group>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -26.5]}>
        <planeGeometry args={[9.2, 14.0]} />
        <meshStandardMaterial
          map={floorTex}
          bumpMap={floorBump}
          bumpScale={0.025}
          roughnessMap={floorRough}
          roughness={0.62}
          metalness={0.28}
        />
      </mesh>

      {/* Central golden-violet ceremonial runner */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -23.4]}>
        <planeGeometry args={[0.08, 7.6]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#fbbf24"
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>

      <FloorVentGrate
        position={[-2.4, 0, -24.0]}
        width={1.0}
        length={2.2}
        glowColor="#c084fc"
        glowIntensity={1.6}
      />
      <FloorVentGrate
        position={[2.4, 0, -24.0]}
        width={1.0}
        length={2.2}
        glowColor="#c084fc"
        glowIntensity={1.6}
      />

      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 5.4, -26.5]}>
        <planeGeometry args={[9.2, 14.0]} />
        <meshStandardMaterial color="#181224" roughness={0.82} />
      </mesh>

      {/* Glowing overhead sanctuary halo ring directly above the Core Artifact */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 5.32, -27.2]}>
        <torusGeometry args={[2.5, 0.06, 12, 48]} />
        <meshStandardMaterial
          color="#e9d5ff"
          emissive="#c084fc"
          emissiveIntensity={2.2}
          toneMapped={false}
        />
      </mesh>

      {/* Overhead conduits along side walls */}
      <OverheadConduit position={[-4.22, 4.92, -26.5]} length={13.2} color="#2c223f" />
      <OverheadConduit position={[4.1, 4.92, -26.5]} length={13.2} color="#2c223f" />

      {/* Left Wall (x = -4.6) */}
      <mesh position={[-4.6, 2.7, -26.5]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[14.0, 5.4]} />
        <meshStandardMaterial
          map={wallTex}
          bumpMap={wallBump}
          bumpScale={0.028}
          roughnessMap={wallRough}
          roughness={0.82}
        />
      </mesh>

      {/* Right Wall (x = +4.6) */}
      <mesh position={[4.6, 2.7, -26.5]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[14.0, 5.4]} />
        <meshStandardMaterial
          map={wallTex}
          bumpMap={wallBump}
          bumpScale={0.028}
          roughnessMap={wallRough}
          roughness={0.82}
        />
      </mesh>

      {/* Far North Wall (z = -33.5) */}
      <mesh position={[0, 2.7, -33.5]}>
        <planeGeometry args={[9.2, 5.4]} />
        <meshStandardMaterial
          map={wallTex}
          bumpMap={wallBump}
          bumpScale={0.028}
          roughnessMap={wallRough}
          roughness={0.82}
        />
      </mesh>

      {/* Baseboard violet-gold light strips */}
      {[-4.56, 4.56].map((x) => (
        <mesh key={x} position={[x, 0.14, -26.5]}>
          <boxGeometry args={[0.04, 0.05, 13.4]} />
          <meshStandardMaterial
            color="#c084fc"
            emissive="#c084fc"
            emissiveIntensity={1.5}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Monolithic Sanctuary Columns */}
      {[
        [-4.25, -22.5],
        [4.25, -22.5],
        [-4.25, -27.2],
        [4.25, -27.2],
        [-4.25, -31.8],
        [4.25, -31.8],
      ].map(([cx, cz], idx) => (
        <group key={idx} position={[cx, 0, cz]}>
          <mesh position={[0, 2.7, 0]}>
            <boxGeometry args={[0.56, 5.4, 0.56]} />
            <meshStandardMaterial color="#1b1528" metalness={0.72} roughness={0.32} />
          </mesh>
          <mesh position={[cx < 0 ? 0.29 : -0.29, 2.7, 0]}>
            <boxGeometry args={[0.035, 3.8, 0.05]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#fbbf24"
              emissiveIntensity={1.45}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Live Telemetry Consoles flanking the sanctuary */}
      <TelemetryConsole
        position={[-4.54, 1.9, -25.0]}
        rotation={[0, Math.PI / 2, 0]}
        title="NÚCLEO C // RESONANCIA"
        accent={accent}
        statusText="SINCRONIZADO"
        active={active}
      />
      <TelemetryConsole
        position={[4.54, 1.9, -25.0]}
        rotation={[0, -Math.PI / 2, 0]}
        title="NÚCLEO C // CONTENCIÓN"
        accent="#fbbf24"
        statusText="ESTABLE 100%"
        active={active}
      />

      {/* ===================== CENTRAL PEDESTAL & INTERACTIVE 3D CORE ARTIFACT ===================== */}
      <group position={[0, 0, -27.2]}>
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[2.1, 2.35, 0.32, 8]} />
          <meshStandardMaterial color="#1a1526" metalness={0.74} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.44, 0]}>
          <cylinderGeometry args={[1.38, 1.55, 0.28, 8]} />
          <meshStandardMaterial color="#231c33" metalness={0.78} roughness={0.28} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.59, 0]}>
          <torusGeometry args={[1.38, 0.03, 10, 36]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#fbbf24"
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>

        <group
          ref={coreGroupRef}
          position={[0, 2.25, 0]}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
          onClick={handleClick}
        >
          <mesh ref={crystalRef}>
            <octahedronGeometry args={[0.62, 0]} />
            <meshStandardMaterial
              color="#2e1065"
              emissive={hovered ? '#fbbf24' : accent}
              emissiveIntensity={hovered ? 2.4 : 1.55}
              metalness={0.88}
              roughness={0.14}
              toneMapped={false}
            />
          </mesh>

          <mesh ref={outerRingRef}>
            <torusGeometry args={[1.12, 0.045, 14, 48]} />
            <meshStandardMaterial
              color="#d4d4d8"
              emissive={accent}
              emissiveIntensity={hovered ? 1.5 : 0.7}
              metalness={0.9}
              roughness={0.18}
              toneMapped={false}
            />
          </mesh>

          <mesh ref={innerRingRef}>
            <torusGeometry args={[0.86, 0.032, 12, 40]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#fbbf24"
              emissiveIntensity={hovered ? 2.3 : 1.35}
              metalness={0.88}
              roughness={0.2}
              toneMapped={false}
            />
          </mesh>

          <mesh>
            <sphereGeometry args={[1.25, 16, 16]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>

        {active && (
          <pointLight
            ref={coreLightRef}
            position={[0, 2.4, 0]}
            color="#d8b4fe"
            intensity={2.8}
            distance={14}
            decay={2}
          />
        )}
      </group>

      {highFx && (
        <>
          <VolumetricShaft
            position={[0, 2.8, -27.2]}
            width={4.2}
            height={5.0}
            color={accent}
            opacity={0.11}
          />
          <AmbientParticles
            center={[0, 2.4, -26.8]}
            spread={[7.8, 4.2, 11.5]}
            count={isMobile ? 35 : 85}
            color="#e9d5ff"
            size={0.095}
            opacity={0.55}
            speed={0.22}
            active={active}
          />
        </>
      )}

      {active && (
        <>
          <pointLight position={[0, 4.4, -22.2]} intensity={1.7} distance={13} decay={2} color="#f5d0fe" />
          <pointLight position={[0, 4.2, -31.0]} intensity={1.9} distance={13} decay={2} color="#fde68a" />
        </>
      )}
    </group>
  );
}
