import { useMemo } from 'react';
import type { ArtworkItem, DoorId, HoverTarget, SectionMeta } from '../../../types/scene';
import {
  getConcreteBumpTexture,
  getConcreteRoughnessTexture,
  getConcreteTexture,
} from '../../../three/textures';
import { GuillotineDoor } from '../GuillotineDoor';
import { ArtworkFrame } from '../ArtworkFrame';
import { AmbientParticles } from '../details/AmbientParticles';
import {
  FloorVentGrate,
  OverheadConduit,
  TelemetryConsole,
  VolumetricShaft,
} from '../details/ArchitecturalDetails';

interface BranchZoneProps {
  branch: 'branchA' | 'branchB';
  sectionMeta: SectionMeta;
  artworks: ArtworkItem[];
  inspectedIds: Set<string>;
  midDoorOpen: boolean;
  highFx: boolean;
  active: boolean;
  isMobile: boolean;
  selectedArtworkId: string | null;
  onDoorOpenPulse: () => void;
  onActivateMidDoor: () => void;
  onSelectArtwork: (artwork: ArtworkItem) => void;
  onHoverChange: (target: HoverTarget | null) => void;
}

export function BranchZone({
  branch,
  sectionMeta,
  artworks,
  inspectedIds,
  midDoorOpen,
  highFx,
  active,
  isMobile,
  selectedArtworkId,
  onDoorOpenPulse,
  onActivateMidDoor,
  onSelectArtwork,
  onHoverChange,
}: BranchZoneProps) {
  const isA = branch === 'branchA';
  const side = isA ? -1 : 1;

  const palette = isA
    ? {
        wallHex: '#463832',
        wallSeam: 'rgba(18,10,8,0.42)',
        floorHex: '#251d1a',
        ceilHex: '#332925',
        ribColor: '#281f1c',
        pipeColor: '#3a2b24',
        accent: sectionMeta.accent || '#ff6a2b',
        accentHover: '#ffd1a9',
        lightTint: '#ffbe8a',
        particleColor: '#ffa866',
        doorId: 'branchA-mid' as DoorId,
        doorLabel: 'BÓVEDA A-02',
        doorTitle: `COMPUERTA INTERNA · ${sectionMeta.name}`,
        consoleTitle: `${sectionMeta.name.slice(0, 12)} // REGISTRO`,
        consoleStatus: 'PRESURIZADO',
      }
    : {
        wallHex: '#d9e3ea',
        wallSeam: 'rgba(30,65,84,0.18)',
        floorHex: '#2f3b44',
        ceilHex: '#c9d7e0',
        ribColor: '#50616e',
        pipeColor: '#667b8a',
        accent: sectionMeta.accent || '#00d4ff',
        accentHover: '#e6fcff',
        lightTint: '#cef6ff',
        particleColor: '#a6f3ff',
        doorId: 'branchB-mid' as DoorId,
        doorLabel: 'SALA LIMPIA B-02',
        doorTitle: `COMPUERTA INTERNA · ${sectionMeta.name}`,
        consoleTitle: `${sectionMeta.name.slice(0, 12)} // TELEMETRÍA`,
        consoleStatus: 'ISO CLASE 3',
      };

  const wallTex = useMemo(
    () => getConcreteTexture(`${branch}-wall`, palette.wallHex, palette.wallSeam, 4, 2),
    [branch, palette.wallHex, palette.wallSeam]
  );
  const wallBump = useMemo(() => getConcreteBumpTexture(4, 2), []);
  const wallRough = useMemo(() => getConcreteRoughnessTexture(4, 2), []);

  const floorTex = useMemo(
    () => getConcreteTexture(`${branch}-floor`, palette.floorHex, 'rgba(0,0,0,0.4)', 4, 4),
    [branch, palette.floorHex]
  );
  const floorBump = useMemo(() => getConcreteBumpTexture(4, 4), []);
  const floorRough = useMemo(() => getConcreteRoughnessTexture(4, 4), []);

  const ceilTex = useMemo(
    () => getConcreteTexture(`${branch}-ceil`, palette.ceilHex, palette.wallSeam, 3, 4),
    [branch, palette.ceilHex, palette.wallSeam]
  );

  const branchArtworks = useMemo(
    () => artworks.filter((art) => art.zone === branch),
    [artworks, branch]
  );

  return (
    <group>
      {/* ===================== SEGMENT 1 (Lateral Approach Corridor) ===================== */}
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[side * 10.5, 0, -15.0]}>
        <planeGeometry args={[12.6, 4.8]} />
        <meshStandardMaterial
          map={floorTex}
          bumpMap={floorBump}
          bumpScale={0.024}
          roughnessMap={floorRough}
          roughness={0.74}
          metalness={0.2}
        />
      </mesh>
      {/* Floor accent runner */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[side * 10.5, 0.012, -15.0]}>
        <planeGeometry args={[12.6, 0.06]} />
        <meshStandardMaterial
          color={palette.accent}
          emissive={palette.accent}
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>

      {/* Recessed metallic ventilation grates along Segment 1 */}
      <FloorVentGrate
        position={[side * 8.6, 0, -15.0]}
        rotation={[0, Math.PI / 2, 0]}
        width={1.05}
        length={2.0}
        glowColor={palette.accent}
        glowIntensity={1.55}
      />
      <FloorVentGrate
        position={[side * 12.8, 0, -15.0]}
        rotation={[0, Math.PI / 2, 0]}
        width={1.05}
        length={2.0}
        glowColor={palette.accent}
        glowIntensity={1.55}
      />

      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[side * 10.5, 4.2, -15.0]}>
        <planeGeometry args={[12.6, 4.8]} />
        <meshStandardMaterial map={ceilTex} roughness={0.82} />
      </mesh>
      {/* Ceiling light strip */}
      <mesh position={[side * 10.5, 4.15, -15.0]}>
        <boxGeometry args={[11.8, 0.05, 0.16]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive={palette.accent}
          emissiveIntensity={2.0}
          toneMapped={false}
        />
      </mesh>

      {/* Overhead industrial pipe runs along Segment 1 ceiling corners */}
      <OverheadConduit
        position={[side * 10.5, 3.76, -17.08]}
        rotation={[0, Math.PI / 2, 0]}
        length={12.0}
        color={palette.pipeColor}
      />
      <OverheadConduit
        position={[side * 10.5, 3.76, -12.92]}
        rotation={[0, -Math.PI / 2, 0]}
        length={12.0}
        color={palette.pipeColor}
      />

      {/* North wall (z = -17.4, facing +Z) */}
      <mesh position={[side * 10.5, 2.1, -17.4]}>
        <planeGeometry args={[12.6, 4.2]} />
        <meshStandardMaterial
          map={wallTex}
          bumpMap={wallBump}
          bumpScale={0.026}
          roughnessMap={wallRough}
          roughness={0.82}
        />
      </mesh>
      {/* South wall (z = -12.6, facing -Z) */}
      <mesh position={[side * 10.5, 2.1, -12.6]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[12.6, 4.2]} />
        <meshStandardMaterial
          map={wallTex}
          bumpMap={wallBump}
          bumpScale={0.026}
          roughnessMap={wallRough}
          roughness={0.82}
        />
      </mesh>

      {/* Skirting accent strips along Segment 1 */}
      {[-17.36, -12.64].map((z) => (
        <mesh key={z} position={[side * 10.5, 0.14, z]}>
          <boxGeometry args={[12.2, 0.045, 0.04]} />
          <meshStandardMaterial
            color={palette.accent}
            emissive={palette.accent}
            emissiveIntensity={1.35}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Structural industrial ribs along Segment 1 */}
      {[6.4, 10.7, 14.8].map((dist) => (
        <group key={dist} position={[side * dist, 0, -15.0]}>
          <mesh position={[0, 2.1, -2.24]}>
            <boxGeometry args={[0.38, 4.2, 0.34]} />
            <meshStandardMaterial color={palette.ribColor} metalness={0.65} roughness={0.36} />
          </mesh>
          <mesh position={[0, 2.1, 2.24]}>
            <boxGeometry args={[0.38, 4.2, 0.34]} />
            <meshStandardMaterial color={palette.ribColor} metalness={0.65} roughness={0.36} />
          </mesh>
          <mesh position={[0, 4.02, 0]}>
            <boxGeometry args={[0.38, 0.36, 4.8]} />
            <meshStandardMaterial color={palette.ribColor} metalness={0.68} roughness={0.34} />
          </mesh>
        </group>
      ))}

      {/* ===================== INTERMEDIATE PARTITION & GUILLOTINE DOOR (x = side * 16.8) ===================== */}
      <mesh position={[side * 16.8, 2.1, -16.95]}>
        <boxGeometry args={[0.32, 4.2, 0.9]} />
        <meshStandardMaterial map={wallTex} bumpMap={wallBump} bumpScale={0.024} roughness={0.84} />
      </mesh>
      <mesh position={[side * 16.8, 2.1, -13.05]}>
        <boxGeometry args={[0.32, 4.2, 0.9]} />
        <meshStandardMaterial map={wallTex} bumpMap={wallBump} bumpScale={0.024} roughness={0.84} />
      </mesh>
      <mesh position={[side * 16.8, 3.7, -15.0]}>
        <boxGeometry args={[0.32, 1.0, 3.0]} />
        <meshStandardMaterial map={wallTex} bumpMap={wallBump} bumpScale={0.024} roughness={0.84} />
      </mesh>

      <GuillotineDoor
        id={palette.doorId}
        position={[side * 16.8, 0, -15.0]}
        rotation={[0, isA ? Math.PI / 2 : -Math.PI / 2, 0]}
        width={3.0}
        height={3.2}
        label={palette.doorLabel}
        hoverTitle={palette.doorTitle}
        hoverHint={midDoorOpen ? 'COMPUERTA ABIERTA' : 'CLIC O SCROLL PARA ABRIR'}
        accentColor={palette.accent}
        hoverColor={palette.accentHover}
        panelBaseColor={isA ? '#2c201c' : '#22313a'}
        isOpen={midDoorOpen}
        lightActive={active}
        onOpenPulse={onDoorOpenPulse}
        onActivate={onActivateMidDoor}
        onHoverChange={onHoverChange}
      />

      {/* ===================== SEGMENT 2 (Inner Vault / Cleanroom Turn toward -Z) ===================== */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[side * 19.2, 0, -20.0]}>
        <planeGeometry args={[4.8, 14.8]} />
        <meshStandardMaterial
          map={floorTex}
          bumpMap={floorBump}
          bumpScale={0.024}
          roughnessMap={floorRough}
          roughness={0.74}
          metalness={0.2}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[side * 19.2, 0.012, -21.0]}>
        <planeGeometry args={[0.06, 12.0]} />
        <meshStandardMaterial
          color={palette.accent}
          emissive={palette.accent}
          emissiveIntensity={1.65}
          toneMapped={false}
        />
      </mesh>

      <FloorVentGrate
        position={[side * 19.2, 0, -21.4]}
        width={1.1}
        length={2.2}
        glowColor={palette.accent}
        glowIntensity={1.6}
      />

      <mesh rotation={[Math.PI / 2, 0, 0]} position={[side * 19.2, 4.2, -20.0]}>
        <planeGeometry args={[4.8, 14.8]} />
        <meshStandardMaterial map={ceilTex} roughness={0.82} />
      </mesh>
      <mesh position={[side * 19.2, 4.15, -20.5]}>
        <boxGeometry args={[0.16, 0.05, 11.4]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive={palette.accent}
          emissiveIntensity={2.1}
          toneMapped={false}
        />
      </mesh>

      <OverheadConduit
        position={[side * 19.2 - 2.08, 3.76, -20.4]}
        length={13.2}
        color={palette.pipeColor}
      />
      <OverheadConduit
        position={[side * 19.2 + 1.96, 3.76, -20.4]}
        length={13.2}
        color={palette.pipeColor}
      />

      <mesh
        position={[side * 21.6, 2.1, -20.0]}
        rotation={[0, isA ? Math.PI / 2 : -Math.PI / 2, 0]}
      >
        <planeGeometry args={[14.8, 4.2]} />
        <meshStandardMaterial
          map={wallTex}
          bumpMap={wallBump}
          bumpScale={0.026}
          roughnessMap={wallRough}
          roughness={0.82}
        />
      </mesh>

      {/* Live animated Telemetry Console on far corner wall (pauses redraws when zone is off-screen) */}
      <TelemetryConsole
        position={[side * 21.53, 1.84, -15.0]}
        rotation={[0, isA ? Math.PI / 2 : -Math.PI / 2, 0]}
        title={palette.consoleTitle}
        accent={palette.accent}
        statusText={palette.consoleStatus}
        active={active}
      />

      <mesh
        position={[side * 16.8, 2.1, -22.4]}
        rotation={[0, isA ? -Math.PI / 2 : Math.PI / 2, 0]}
      >
        <planeGeometry args={[10.0, 4.2]} />
        <meshStandardMaterial
          map={wallTex}
          bumpMap={wallBump}
          bumpScale={0.026}
          roughnessMap={wallRough}
          roughness={0.82}
        />
      </mesh>

      <mesh position={[side * 19.2, 2.1, -12.6]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[4.8, 4.2]} />
        <meshStandardMaterial
          map={wallTex}
          bumpMap={wallBump}
          bumpScale={0.026}
          roughnessMap={wallRough}
          roughness={0.82}
        />
      </mesh>

      <mesh position={[side * 19.2, 2.1, -27.4]}>
        <planeGeometry args={[4.8, 4.2]} />
        <meshStandardMaterial
          map={wallTex}
          bumpMap={wallBump}
          bumpScale={0.026}
          roughnessMap={wallRough}
          roughness={0.82}
        />
      </mesh>

      {[-19.2, -23.4].map((z) => (
        <group key={z} position={[side * 19.2, 0, z]}>
          <mesh position={[-2.24, 2.1, 0]}>
            <boxGeometry args={[0.34, 4.2, 0.38]} />
            <meshStandardMaterial color={palette.ribColor} metalness={0.65} roughness={0.36} />
          </mesh>
          <mesh position={[2.24, 2.1, 0]}>
            <boxGeometry args={[0.34, 4.2, 0.38]} />
            <meshStandardMaterial color={palette.ribColor} metalness={0.65} roughness={0.36} />
          </mesh>
          <mesh position={[0, 4.02, 0]}>
            <boxGeometry args={[4.8, 0.36, 0.38]} />
            <meshStandardMaterial color={palette.ribColor} metalness={0.68} roughness={0.34} />
          </mesh>
        </group>
      ))}

      {/* Atmospheric Particles & Volumetric Shafts (culled when zone inactive) */}
      {highFx && (
        <>
          <VolumetricShaft
            position={[side * 10.5, 2.25, -15.0]}
            width={2.6}
            height={3.8}
            color={palette.accent}
            opacity={isA ? 0.08 : 0.065}
          />
          <VolumetricShaft
            position={[side * 19.2, 2.25, -24.6]}
            width={3.0}
            height={3.9}
            color={palette.accent}
            opacity={isA ? 0.095 : 0.075}
          />
          <AmbientParticles
            center={[side * 10.5, 2.0, -15.0]}
            spread={[11.5, 3.2, 3.8]}
            count={isMobile ? 24 : isA ? 55 : 42}
            color={palette.particleColor}
            size={isA ? 0.085 : 0.065}
            opacity={isA ? 0.48 : 0.36}
            speed={isA ? 0.24 : 0.3}
            active={active}
          />
          <AmbientParticles
            center={[side * 19.2, 2.0, -20.5]}
            spread={[3.8, 3.2, 12.5]}
            count={isMobile ? 24 : isA ? 55 : 42}
            color={palette.particleColor}
            size={isA ? 0.09 : 0.068}
            opacity={isA ? 0.5 : 0.38}
            speed={isA ? 0.22 : 0.28}
            active={active}
          />
        </>
      )}

      {/* Balanced Branch Lighting (active only when player is in or peering into this branch) */}
      {active && (
        <>
          <pointLight
            position={[side * 9.5, 3.6, -15.0]}
            intensity={isA ? 2.1 : 2.3}
            distance={13}
            decay={2}
            color={palette.lightTint}
          />
          <pointLight
            position={[side * 19.2, 3.6, -16.0]}
            intensity={isA ? 1.9 : 2.2}
            distance={13}
            decay={2}
            color={palette.lightTint}
          />
          <pointLight
            position={[side * 19.2, 3.6, -24.0]}
            intensity={isA ? 2.3 : 2.5}
            distance={13}
            decay={2}
            color={palette.lightTint}
          />
        </>
      )}

      {/* Mounted Wall Artworks */}
      {branchArtworks.map((art) => (
        <ArtworkFrame
          key={art.id}
          artwork={{ ...art, accent: palette.accent }}
          isSelected={selectedArtworkId === art.id}
          isInspected={inspectedIds.has(art.id)}
          zoneActive={active}
          enablePointLight={active && !isMobile}
          onSelect={onSelectArtwork}
          onHoverChange={onHoverChange}
        />
      ))}
    </group>
  );
}
