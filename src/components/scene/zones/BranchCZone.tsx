import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import type { HoverTarget, SectionMeta, SiteIdentity } from '../../../types/scene';
import {
  getConcreteBumpTexture,
  getConcreteRoughnessTexture,
  getConcreteTexture,
  getSacredEmblemTexture,
} from '../../../three/textures';
import { soundEngine } from '../../../audio/soundEngine';
import { AmbientParticles } from '../details/AmbientParticles';
import { PyramidMonument } from '../details/PyramidMonument';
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
  /** True while the Supreme Pyramid Boss is actively battling inside Sector C */
  pyramidBossActive: boolean;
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
  pyramidBossActive,
  onSelectCore,
  onHoverChange,
}: BranchCZoneProps) {
  const accent = sectionMeta.accent || '#c084fc';
  const coreLightRef = useRef<THREE.PointLight>(null);
  const ceilingEmblemRef = useRef<THREE.Mesh>(null);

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
  const sacredEmblemTex = useMemo(() => getSacredEmblemTexture(accent), [accent]);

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

    if (coreLightRef.current) {
      coreLightRef.current.intensity =
        (pyramidBossActive ? 4.2 : 2.9) + hoverAmt.current * 2.1 + Math.sin(t * 2.6) * 0.4;
    }
    if (ceilingEmblemRef.current) {
      ceilingEmblemRef.current.rotation.z += delta * 0.045;
    }
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (pyramidBossActive) return;
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = 'pointer';
    soundEngine.playHoverTick();
    onHoverChange({
      kind: 'artifact',
      id: 'core-artifact',
      title: `ORÁCULO PIRAMIDAL · ${identity.coreTitle}`,
      actionHint: 'CLIC O [E] PARA HABLAR CON EL ORÁCULO',
      accent: '#fbbf24',
    });
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(false);
    document.body.style.cursor = 'auto';
    onHoverChange(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (pyramidBossActive) return;
    e.stopPropagation();
    onSelectCore();
  };

  // Sanctuary Chamber: x = -4.6..+4.6 (width 9.2), z = -19.5..-33.5 (length 14.0, center -26.5), height 5.4
  return (
    <group>
      {/* Floor — Real-time Obsidian Mirror Reflection in High FX, PBR fallback in FX Lite */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -26.5]}>
        <planeGeometry args={[9.2, 14.0]} />
        {highFx && active ? (
          <MeshReflectorMaterial
            mirror={0.62}
            blur={[260, 90]}
            resolution={isMobile ? 256 : 512}
            mixBlur={0.82}
            mixStrength={2.15}
            mixContrast={1.08}
            depthScale={0.55}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.35}
            color="#151022"
            metalness={0.78}
            roughness={0.32}
            roughnessMap={floorRough}
            bumpMap={floorBump}
            bumpScale={0.015}
          />
        ) : (
          <meshStandardMaterial
            map={floorTex}
            bumpMap={floorBump}
            bumpScale={0.025}
            roughnessMap={floorRough}
            roughness={0.62}
            metalness={0.28}
          />
        )}
      </mesh>

      {/* Ceremonial Square & Compass (Escuadra y Compás) Floor Medallion before the Altar */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -23.1]}>
        <planeGeometry args={[4.4, 4.4]} />
        <meshStandardMaterial
          map={sacredEmblemTex}
          emissive="#fbbf24"
          emissiveMap={sacredEmblemTex}
          emissiveIntensity={0.38}
          transparent
          roughness={0.36}
          metalness={0.55}
        />
      </mesh>

      {/* Larger Subtle Sacred Ring Encircling the Central Pedestal */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, -27.2]}>
        <ringGeometry args={[2.55, 2.68, 96]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#fbbf24"
          emissiveIntensity={1.4}
          toneMapped={false}
        />
      </mesh>

      {/* Central golden ceremonial runner */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -20.2]}>
        <planeGeometry args={[0.08, 1.8]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#fbbf24"
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>

      <FloorVentGrate
        position={[-2.9, 0, -23.6]}
        width={0.95}
        length={2.2}
        glowColor="#c084fc"
        glowIntensity={1.6}
      />
      <FloorVentGrate
        position={[2.9, 0, -23.6]}
        width={0.95}
        length={2.2}
        glowColor="#c084fc"
        glowIntensity={1.6}
      />

      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 5.4, -26.5]}>
        <planeGeometry args={[9.2, 14.0]} />
        <meshStandardMaterial color="#181224" roughness={0.82} />
      </mesh>

      {/* Hidden Rotating Square & Compass + 3-5-7-9 Oculus Medallion on the Ceiling directly above the Pyramid */}
      <mesh
        ref={ceilingEmblemRef}
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 5.36, -27.2]}
      >
        <planeGeometry args={[5.4, 5.4]} />
        <meshStandardMaterial
          map={sacredEmblemTex}
          emissive={accent}
          emissiveMap={sacredEmblemTex}
          emissiveIntensity={0.48}
          transparent
          roughness={0.35}
          metalness={0.5}
        />
      </mesh>

      {/* Glowing overhead sanctuary halo ring directly above the Pyramid */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 5.32, -27.2]}>
        <torusGeometry args={[2.75, 0.055, 20, 96]} />
        <meshStandardMaterial
          color="#fef3c7"
          emissive="#fbbf24"
          emissiveIntensity={1.9}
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

      {/* Sealed South Entrance Wall framing Door C (z = -19.58) so 360° panoramic view is seamless */}
      <group position={[0, 0, -19.58]}>
        <mesh position={[-3.1, 2.7, 0]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[3.0, 5.4]} />
          <meshStandardMaterial
            map={wallTex}
            bumpMap={wallBump}
            bumpScale={0.028}
            roughnessMap={wallRough}
            roughness={0.82}
          />
        </mesh>
        <mesh position={[3.1, 2.7, 0]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[3.0, 5.4]} />
          <meshStandardMaterial
            map={wallTex}
            bumpMap={wallBump}
            bumpScale={0.028}
            roughnessMap={wallRough}
            roughness={0.82}
          />
        </mesh>
        <mesh position={[0, 4.5, 0]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[9.2, 1.8]} />
          <meshStandardMaterial
            map={wallTex}
            bumpMap={wallBump}
            bumpScale={0.028}
            roughnessMap={wallRough}
            roughness={0.82}
          />
        </mesh>
        {/* Inner Sanctuary Golden Portal Trim */}
        {[-1.66, 1.66].map((px) => (
          <mesh key={px} position={[px, 1.8, -0.05]}>
            <boxGeometry args={[0.14, 3.65, 0.1]} />
            <meshStandardMaterial color="#1f182e" metalness={0.78} roughness={0.28} />
          </mesh>
        ))}
        <mesh position={[0, 3.68, -0.05]}>
          <boxGeometry args={[3.48, 0.14, 0.1]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#fbbf24"
            emissiveIntensity={1.15}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Subtle golden equilateral triangle relief embedded on the far north sanctuary wall */}
      <mesh position={[0, 2.85, -33.42]} rotation={[0, 0, 0]}>
        <ringGeometry args={[1.95, 2.02, 3]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#fbbf24"
          emissiveIntensity={1.1}
          toneMapped={false}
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
        title="ORÁCULO // 3 · 5 · 7 · 9"
        accent={accent}
        statusText={pyramidBossActive ? 'COMBATE ACTIVO' : 'AUDIENCIA ABIERTA'}
        active={active}
      />
      <TelemetryConsole
        position={[4.54, 1.9, -25.0]}
        rotation={[0, -Math.PI / 2, 0]}
        title="PIRÁMIDE // TRES ANILLOS"
        accent="#fbbf24"
        statusText={pyramidBossActive ? 'RAYO CARGANDO' : 'RESONANCIA 100%'}
        active={active}
      />

      {/* ===================== 3-STEPPED PEDESTAL & SUPREME 3-RING PYRAMID ===================== */}
      <group position={[0, 0, -27.2]}>
        <mesh position={[0, 0.14, 0]}>
          <cylinderGeometry args={[2.3, 2.52, 0.28, 8]} />
          <meshStandardMaterial color="#1a1526" metalness={0.74} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.38, 0]}>
          <cylinderGeometry args={[1.76, 1.94, 0.22, 8]} />
          <meshStandardMaterial color="#231c33" metalness={0.78} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.58, 0]}>
          <cylinderGeometry args={[1.28, 1.44, 0.18, 8]} />
          <meshStandardMaterial color="#2c2340" metalness={0.8} roughness={0.26} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.68, 0]}>
          <torusGeometry args={[1.3, 0.03, 18, 72]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#fbbf24"
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>

        {/* Passive Interactive 3-Ring Pyramid (hidden during live Boss Battle so GameArena owns it) */}
        {!pyramidBossActive && (
          <group
            position={[0, 2.38, 0]}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
            onClick={handleClick}
          >
            <PyramidMonument
              variant="sanctuary"
              accent={accent}
              hovered={hovered || isInspectingCore}
              active={active}
            />
            <mesh>
              <sphereGeometry args={[1.75, 16, 16]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        )}

        {active && (
          <pointLight
            ref={coreLightRef}
            position={[0, 2.55, 0]}
            color={pyramidBossActive ? '#fda4af' : '#fde68a'}
            intensity={2.9}
            distance={15}
            decay={2}
          />
        )}
      </group>

      {highFx && (
        <>
          <VolumetricShaft
            position={[0, 2.8, -27.2]}
            width={4.4}
            height={5.0}
            color={pyramidBossActive ? '#f43f5e' : accent}
            opacity={0.11}
          />
          <AmbientParticles
            center={[0, 2.4, -26.8]}
            spread={[7.8, 4.2, 11.5]}
            count={isMobile ? 35 : 85}
            color="#fde68a"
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
