import { useMemo } from 'react';
import type {
  ArtworkItem,
  EditableBranchId,
  HoverTarget,
  SectionMeta,
  SiteIdentity,
  ZoneId,
} from '../../../types/scene';
import {
  getConcreteBumpTexture,
  getConcreteRoughnessTexture,
  getConcreteTexture,
  getHubSignTexture,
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

interface HubZoneProps {
  zone: ZoneId;
  identity: SiteIdentity;
  sections: Record<EditableBranchId, SectionMeta>;
  artworks: ArtworkItem[];
  inspectedIds: Set<string>;
  selectedArtworkId: string | null;
  doorAOpen: boolean;
  doorBOpen: boolean;
  doorCOpen: boolean;
  branchCUnlocked: boolean;
  unlockedSteps: number;
  highFx: boolean;
  active: boolean;
  isMobile: boolean;
  onDoorOpenPulse: () => void;
  onActivateDoorA: () => void;
  onActivateDoorB: () => void;
  onActivateDoorC: () => void;
  onSelectArtwork: (artwork: ArtworkItem) => void;
  onHoverChange: (target: HoverTarget | null) => void;
}

export function HubZone({
  zone,
  identity,
  sections,
  artworks,
  inspectedIds,
  selectedArtworkId,
  doorAOpen,
  doorBOpen,
  doorCOpen,
  branchCUnlocked,
  unlockedSteps,
  highFx,
  active,
  isMobile,
  onDoorOpenPulse,
  onActivateDoorA,
  onActivateDoorB,
  onActivateDoorC,
  onSelectArtwork,
  onHoverChange,
}: HubZoneProps) {
  const hubArtworks = useMemo(() => artworks.filter((a) => a.zone === 'hub'), [artworks]);
  const accentA = sections.branchA.accent;
  const accentB = sections.branchB.accent;
  const accentC = sections.branchC.accent;
  const wallTex = useMemo(
    () => getConcreteTexture('hub-wall', '#cfd3d9', 'rgba(38,42,50,0.22)', 4, 2),
    []
  );
  const wallBump = useMemo(() => getConcreteBumpTexture(4, 2), []);
  const wallRough = useMemo(() => getConcreteRoughnessTexture(4, 2), []);

  const floorTex = useMemo(
    () => getConcreteTexture('hub-floor', '#3a3f47', 'rgba(12,14,18,0.45)', 3, 6),
    []
  );
  const floorBump = useMemo(() => getConcreteBumpTexture(3, 6), []);
  const floorRough = useMemo(() => getConcreteRoughnessTexture(3, 6), []);

  const ceilingTex = useMemo(
    () => getConcreteTexture('hub-ceil', '#aeb4bd', 'rgba(30,34,40,0.25)', 3, 5),
    []
  );
  const signTex = useMemo(
    () => getHubSignTexture(identity.brandTitle, branchCUnlocked, unlockedSteps),
    [identity.brandTitle, branchCUnlocked, unlockedSteps]
  );

  return (
    <group>
      {/* ===================== MAIN CORRIDOR (z = 0 to -10.5, width 5.4, height 4.4) ===================== */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -5.25]}>
        <planeGeometry args={[5.4, 10.5]} />
        <meshStandardMaterial
          map={floorTex}
          bumpMap={floorBump}
          bumpScale={0.022}
          roughnessMap={floorRough}
          roughness={0.78}
          metalness={0.18}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -9.5]}>
        <planeGeometry args={[1.6, 19.0]} />
        <meshStandardMaterial color="#2a2e35" roughness={0.44} metalness={0.5} />
      </mesh>
      {[-0.84, 0.84].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.014, -9.5]}>
          <planeGeometry args={[0.04, 19.0]} />
          <meshStandardMaterial
            color="#e4e7ec"
            emissive="#dce6f2"
            emissiveIntensity={0.6}
            toneMapped={false}
          />
        </mesh>
      ))}

      <FloorVentGrate position={[0, 0, -3.9]} width={1.08} length={1.9} glowColor="#93c5fd" glowIntensity={1.2} />
      <FloorVentGrate position={[0, 0, -8.1]} width={1.08} length={1.9} glowColor="#93c5fd" glowIntensity={1.2} />

      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 4.4, -5.25]}>
        <planeGeometry args={[5.4, 10.5]} />
        <meshStandardMaterial map={ceilingTex} roughness={0.85} metalness={0.08} />
      </mesh>

      <OverheadConduit position={[-2.35, 3.92, -5.25]} length={10.2} />
      <OverheadConduit position={[2.22, 3.92, -5.25]} length={10.2} />

      <mesh position={[-2.7, 2.2, -5.25]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[10.5, 4.4]} />
        <meshStandardMaterial
          map={wallTex}
          bumpMap={wallBump}
          bumpScale={0.025}
          roughnessMap={wallRough}
          roughness={0.86}
          metalness={0.06}
        />
      </mesh>
      <mesh position={[2.7, 2.2, -5.25]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[10.5, 4.4]} />
        <meshStandardMaterial
          map={wallTex}
          bumpMap={wallBump}
          bumpScale={0.025}
          roughnessMap={wallRough}
          roughness={0.86}
          metalness={0.06}
        />
      </mesh>

      <mesh position={[0, 4.35, -5.25]}>
        <boxGeometry args={[0.18, 0.05, 9.6]} />
        <meshStandardMaterial
          color="#f8fafc"
          emissive="#eef4ff"
          emissiveIntensity={2.1}
          toneMapped={false}
        />
      </mesh>

      {[-2.66, 2.66].map((x) => (
        <mesh key={x} position={[x, 0.14, -5.25]}>
          <boxGeometry args={[0.04, 0.045, 9.8]} />
          <meshStandardMaterial
            color="#d4dce6"
            emissive="#b8cde6"
            emissiveIntensity={1.05}
            toneMapped={false}
          />
        </mesh>
      ))}

      {[-2.4, -5.4, -8.4].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh position={[-2.52, 2.2, 0]}>
            <boxGeometry args={[0.38, 4.4, 0.44]} />
            <meshStandardMaterial color="#252930" metalness={0.65} roughness={0.38} />
          </mesh>
          <mesh position={[2.52, 2.2, 0]}>
            <boxGeometry args={[0.38, 4.4, 0.44]} />
            <meshStandardMaterial color="#252930" metalness={0.65} roughness={0.38} />
          </mesh>
          <mesh position={[0, 4.2, 0]}>
            <boxGeometry args={[5.4, 0.42, 0.44]} />
            <meshStandardMaterial color="#22262d" metalness={0.68} roughness={0.36} />
          </mesh>
          {[-2.32, 2.32].map((rx) => (
            <mesh key={rx} position={[rx, 2.2, 0]}>
              <boxGeometry args={[0.03, 3.1, 0.04]} />
              <meshStandardMaterial
                color="#eef3f8"
                emissive="#c5d7ec"
                emissiveIntensity={1.25}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Entry Corridor Exhibition Artworks (between structural ribs at z = -3.9 & -6.9) */}
      {hubArtworks.map((art) => (
        <ArtworkFrame
          key={art.id}
          artwork={art}
          isSelected={selectedArtworkId === art.id}
          isInspected={inspectedIds.has(art.id)}
          zoneActive={active}
          enablePointLight={false}
          onSelect={onSelectArtwork}
          onHoverChange={onHoverChange}
        />
      ))}

      {/* ===================== BIFURCATION CHAMBER (z = -10.5 to -19.5, width 8.4, height 4.8) ===================== */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -15.0]}>
        <planeGeometry args={[8.4, 9.0]} />
        <meshStandardMaterial
          map={floorTex}
          bumpMap={floorBump}
          bumpScale={0.022}
          roughnessMap={floorRough}
          roughness={0.78}
          metalness={0.18}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.011, -15.0]}>
        <planeGeometry args={[8.4, 2.2]} />
        <meshStandardMaterial color="#282c33" roughness={0.44} metalness={0.5} />
      </mesh>

      {/* Floor color-coded directional strips leading toward A, B, and Secret Core C */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-2.4, 0.016, -15.0]}>
        <planeGeometry args={[3.4, 0.06]} />
        <meshStandardMaterial color={accentA} emissive={accentA} emissiveIntensity={1.7} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.4, 0.016, -15.0]}>
        <planeGeometry args={[3.4, 0.06]} />
        <meshStandardMaterial color={accentB} emissive={accentB} emissiveIntensity={1.7} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, -17.3]}>
        <planeGeometry args={[0.065, 4.3]} />
        <meshStandardMaterial
          color={branchCUnlocked ? accentC : '#f43f5e'}
          emissive={branchCUnlocked ? accentC : '#9f1239'}
          emissiveIntensity={branchCUnlocked ? 1.9 : 0.7}
          toneMapped={false}
        />
      </mesh>

      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 4.8, -15.0]}>
        <planeGeometry args={[8.4, 9.0]} />
        <meshStandardMaterial map={ceilingTex} roughness={0.85} metalness={0.08} />
      </mesh>
      <mesh position={[0, 4.74, -15.0]}>
        <boxGeometry args={[4.4, 0.06, 0.16]} />
        <meshStandardMaterial color="#ffffff" emissive="#eef6ff" emissiveIntensity={2.1} toneMapped={false} />
      </mesh>
      <mesh position={[0, 4.74, -15.0]}>
        <boxGeometry args={[0.16, 0.06, 4.4]} />
        <meshStandardMaterial color="#ffffff" emissive="#eef6ff" emissiveIntensity={2.1} toneMapped={false} />
      </mesh>

      {highFx && (
        <>
          <VolumetricShaft position={[0, 2.6, -15.0]} width={3.6} height={4.4} color="#dbeafe" opacity={0.07} />
          <VolumetricShaft position={[-3.0, 2.2, -15.0]} width={2.2} height={3.8} color={accentA} opacity={0.065} />
          <VolumetricShaft position={[3.0, 2.2, -15.0]} width={2.2} height={3.8} color={accentB} opacity={0.065} />
          {branchCUnlocked && (
            <VolumetricShaft position={[0, 2.2, -18.4]} width={2.4} height={3.8} color={accentC} opacity={0.08} />
          )}
          <AmbientParticles
            center={[0, 2.2, -14.8]}
            spread={[7.4, 3.6, 8.0]}
            count={isMobile ? 22 : 45}
            color="#e2e8f0"
            size={0.07}
            opacity={0.32}
            speed={0.2}
            active={active}
          />
        </>
      )}

      {/* Front transition shoulder walls at z = -10.5 */}
      <mesh position={[-3.45, 2.4, -10.5]}>
        <boxGeometry args={[1.5, 4.8, 0.24]} />
        <meshStandardMaterial map={wallTex} bumpMap={wallBump} bumpScale={0.022} roughness={0.85} />
      </mesh>
      <mesh position={[3.45, 2.4, -10.5]}>
        <boxGeometry args={[1.5, 4.8, 0.24]} />
        <meshStandardMaterial map={wallTex} bumpMap={wallBump} bumpScale={0.022} roughness={0.85} />
      </mesh>
      <mesh position={[0, 4.6, -10.5]}>
        <boxGeometry args={[5.4, 0.4, 0.24]} />
        <meshStandardMaterial color="#23272e" metalness={0.62} roughness={0.38} />
      </mesh>

      {/* Back end wall at z = -19.5 with centered doorway cutout for Secret Branch C */}
      <mesh position={[-2.9, 2.4, -19.5]}>
        <boxGeometry args={[2.6, 4.8, 0.28]} />
        <meshStandardMaterial map={wallTex} bumpMap={wallBump} bumpScale={0.024} roughness={0.86} />
      </mesh>
      <mesh position={[2.9, 2.4, -19.5]}>
        <boxGeometry args={[2.6, 4.8, 0.28]} />
        <meshStandardMaterial map={wallTex} bumpMap={wallBump} bumpScale={0.024} roughness={0.86} />
      </mesh>
      <mesh position={[0, 4.05, -19.5]}>
        <boxGeometry args={[3.2, 1.5, 0.28]} />
        <meshStandardMaterial map={wallTex} bumpMap={wallBump} bumpScale={0.024} roughness={0.86} />
      </mesh>

      {/* Elevated Architectural Directional Signage directly above the Secret Core door */}
      <mesh position={[0, 4.08, -19.34]}>
        <boxGeometry args={[4.7, 1.18, 0.1]} />
        <meshStandardMaterial color="#181b20" metalness={0.75} roughness={0.35} />
      </mesh>
      <mesh position={[0, 4.08, -19.28]}>
        <planeGeometry args={[4.52, 1.06]} />
        <meshStandardMaterial
          map={signTex}
          emissive="#ffffff"
          emissiveMap={signTex}
          emissiveIntensity={0.48}
          roughness={0.3}
        />
      </mesh>

      {/* Live animated telemetry wall consoles flanking the Secret Core door */}
      <TelemetryConsole
        position={[-2.92, 1.78, -19.34]}
        title={`RAMA A // ${sections.branchA.name.slice(0, 12)}`}
        accent={accentA}
        statusText="BÓVEDA ACTIVA"
        active={active}
      />
      <TelemetryConsole
        position={[2.92, 1.78, -19.34]}
        title={`RAMA B // ${sections.branchB.name.slice(0, 12)}`}
        accent={accentB}
        statusText="SALA ESTÉRIL"
        active={active}
      />

      {/* Left chamber wall at x = -4.2 */}
      <mesh position={[-4.2, 2.4, -11.95]}>
        <boxGeometry args={[0.26, 4.8, 2.9]} />
        <meshStandardMaterial map={wallTex} bumpMap={wallBump} bumpScale={0.022} roughness={0.86} />
      </mesh>
      <mesh position={[-4.2, 2.4, -18.05]}>
        <boxGeometry args={[0.26, 4.8, 2.9]} />
        <meshStandardMaterial map={wallTex} bumpMap={wallBump} bumpScale={0.022} roughness={0.86} />
      </mesh>
      <mesh position={[-4.2, 4.1, -15.0]}>
        <boxGeometry args={[0.26, 1.4, 3.2]} />
        <meshStandardMaterial map={wallTex} bumpMap={wallBump} bumpScale={0.022} roughness={0.86} />
      </mesh>

      {/* Right chamber wall at x = +4.2 */}
      <mesh position={[4.2, 2.4, -11.95]}>
        <boxGeometry args={[0.26, 4.8, 2.9]} />
        <meshStandardMaterial map={wallTex} bumpMap={wallBump} bumpScale={0.022} roughness={0.86} />
      </mesh>
      <mesh position={[4.2, 2.4, -18.05]}>
        <boxGeometry args={[0.26, 4.8, 2.9]} />
        <meshStandardMaterial map={wallTex} bumpMap={wallBump} bumpScale={0.022} roughness={0.86} />
      </mesh>
      <mesh position={[4.2, 4.1, -15.0]}>
        <boxGeometry args={[0.26, 1.4, 3.2]} />
        <meshStandardMaterial map={wallTex} bumpMap={wallBump} bumpScale={0.022} roughness={0.86} />
      </mesh>

      {/* Structural corner pillars inside bifurcation chamber */}
      {[
        [-4.02, -10.75],
        [4.02, -10.75],
        [-4.02, -19.25],
        [4.02, -19.25],
      ].map(([px, pz], idx) => (
        <mesh key={idx} position={[px, 2.4, pz]}>
          <boxGeometry args={[0.42, 4.8, 0.42]} />
          <meshStandardMaterial color="#23272f" metalness={0.65} roughness={0.4} />
        </mesh>
      ))}

      {/* Clean balanced Hub illumination (culled when deep inside branches) */}
      {active && (
        <>
          <pointLight position={[0, 3.8, -3.5]} intensity={1.9} distance={14} decay={2} color="#f1f5f9" />
          <pointLight position={[0, 3.8, -9.0]} intensity={1.8} distance={14} decay={2} color="#f1f5f9" />
          <pointLight position={[0, 4.1, -15.0]} intensity={2.4} distance={16} decay={2} color="#f8fafc" />
        </>
      )}

      {/* Left Lateral Door <-> Rama A */}
      <GuillotineDoor
        id="hub-to-a"
        position={[-4.2, 0, -15.0]}
        rotation={[0, Math.PI / 2, 0]}
        width={3.2}
        height={3.4}
        label={`RAMA A · ${sections.branchA.name.slice(0, 10)}`}
        hoverTitle={zone === 'branchA' ? 'VOLVER AL HUB CENTRAL' : `RAMA A — ${sections.branchA.name}`}
        hoverHint={zone === 'branchA' ? 'CLIC PARA SALIR AL HUB' : 'CLIC O [E] PARA ABRIR Y ENTRAR'}
        accentColor={accentA}
        hoverColor="#ffd4a8"
        panelBaseColor="#2b211e"
        isOpen={doorAOpen}
        lightActive={active || zone === 'branchA'}
        onOpenPulse={onDoorOpenPulse}
        onActivate={onActivateDoorA}
        onHoverChange={onHoverChange}
      />

      {/* Right Lateral Door <-> Rama B */}
      <GuillotineDoor
        id="hub-to-b"
        position={[4.2, 0, -15.0]}
        rotation={[0, -Math.PI / 2, 0]}
        width={3.2}
        height={3.4}
        label={`RAMA B · ${sections.branchB.name.slice(0, 10)}`}
        hoverTitle={zone === 'branchB' ? 'VOLVER AL HUB CENTRAL' : `RAMA B — ${sections.branchB.name}`}
        hoverHint={zone === 'branchB' ? 'CLIC PARA SALIR AL HUB' : 'CLIC O [E] PARA ABRIR Y ENTRAR'}
        accentColor={accentB}
        hoverColor="#dffaff"
        panelBaseColor="#1e2a31"
        isOpen={doorBOpen}
        lightActive={active || zone === 'branchB'}
        onOpenPulse={onDoorOpenPulse}
        onActivate={onActivateDoorB}
        onHoverChange={onHoverChange}
      />

      {/* Center North Secret Door <-> Rama C */}
      <GuillotineDoor
        id="hub-to-c"
        position={[0, 0, -19.5]}
        rotation={[0, 0, 0]}
        width={3.2}
        height={3.3}
        label={branchCUnlocked ? `RAMA C · ${sections.branchC.name.slice(0, 10)}` : `NÚCLEO [${unlockedSteps}/2]`}
        hoverTitle={
          zone === 'branchC'
            ? 'VOLVER AL HUB CENTRAL'
            : branchCUnlocked
              ? `RAMA C — ${sections.branchC.name}`
              : `ACCESO SELLADO (${unlockedSteps}/2)`
        }
        hoverHint={
          zone === 'branchC'
            ? 'CLIC PARA SALIR AL HUB'
            : branchCUnlocked
              ? 'CLIC O [E] PARA ENTRAR AL NÚCLEO'
              : 'INSPECCIONÁ 1 OBRA EN RAMA A Y 1 EN RAMA B'
        }
        accentColor={branchCUnlocked ? accentC : '#e11d48'}
        hoverColor={branchCUnlocked ? '#fde68a' : '#fda4af'}
        panelBaseColor={branchCUnlocked ? '#241a35' : '#26181f'}
        isOpen={doorCOpen}
        lightActive={active || zone === 'branchC'}
        onOpenPulse={onDoorOpenPulse}
        onActivate={onActivateDoorC}
        onHoverChange={onHoverChange}
      />
    </group>
  );
}
