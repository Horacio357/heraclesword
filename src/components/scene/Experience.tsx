import { useCallback, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import type {
  ArtworkItem,
  DoorId,
  EditableBranchId,
  GameDifficulty,
  GameStateSnapshot,
  HoverTarget,
  PlayerTelemetry,
  SectionMeta,
  SiteIdentity,
  ZoneId,
} from '../../types/scene';
import { CameraRig, type CameraControlHandle } from './CameraRig';
import { VoidZone } from './zones/VoidZone';
import { HubZone } from './zones/HubZone';
import { BranchZone } from './zones/BranchZone';
import { BranchCZone } from './zones/BranchCZone';
import { PostEffects } from './PostEffects';
import { GameArena, type GameControlHandle } from './game/GameArena';

interface ExperienceProps {
  zone: ZoneId;
  identity: SiteIdentity;
  sections: Record<EditableBranchId, SectionMeta>;
  artworks: ArtworkItem[];
  inspectedIds: Set<string>;
  doorsOpen: Record<DoorId, boolean>;
  branchCUnlocked: boolean;
  unlockedSteps: number;
  highFx: boolean;
  isMobile: boolean;
  maxDpr: number;
  selectedArtwork: ArtworkItem | null;
  inspectingCore: boolean;
  chamberOverview: boolean;
  voidEclipse: boolean;
  uiBlocking: boolean;
  autoTour: boolean;
  gameMode: boolean;
  practiceMode: boolean;
  gameDifficulty: GameDifficulty;
  skyFlashPulse: number;
  cameraControlRef: React.MutableRefObject<CameraControlHandle | null>;
  gameControlRef: React.MutableRefObject<GameControlHandle | null>;
  onReachVoidDoor: () => void;
  onEnterHubFromVoid: () => void;
  onActivateDoorA: () => void;
  onActivateDoorB: () => void;
  onActivateDoorC: () => void;
  onOpenMidDoor: (branch: 'branchA' | 'branchB') => void;
  onSelectArtwork: (artwork: ArtworkItem) => void;
  onSelectCore: () => void;
  onHoverChange: (target: HoverTarget | null) => void;
  onTelemetry: (telemetry: PlayerTelemetry) => void;
  onAutoTourZoneEnd: () => void;
  onUserInterruptTour: () => void;
  onGameStateChange: (snapshot: GameStateSnapshot) => void;
  onPracticeProgress: (hits: number) => void;
  onPyramidDefeated: () => void;
  onSkyPyramidHit: () => void;
  onGameHitMarker: () => void;
  onGameDamageFlash: () => void;
}

export function Experience({
  zone,
  identity,
  sections,
  artworks,
  inspectedIds,
  doorsOpen,
  branchCUnlocked,
  unlockedSteps,
  highFx,
  isMobile,
  maxDpr,
  selectedArtwork,
  inspectingCore,
  chamberOverview,
  voidEclipse,
  uiBlocking,
  autoTour,
  gameMode,
  practiceMode,
  gameDifficulty,
  skyFlashPulse,
  cameraControlRef,
  gameControlRef,
  onReachVoidDoor,
  onEnterHubFromVoid,
  onActivateDoorA,
  onActivateDoorB,
  onActivateDoorC,
  onOpenMidDoor,
  onSelectArtwork,
  onSelectCore,
  onHoverChange,
  onTelemetry,
  onAutoTourZoneEnd,
  onUserInterruptTour,
  onGameStateChange,
  onPracticeProgress,
  onPyramidDefeated,
  onSkyPyramidHit,
  onGameHitMarker,
  onGameDamageFlash,
}: ExperienceProps) {
  const [adaptiveScale, setAdaptiveScale] = useState(1);

  const handleDoorOpenPulse = useCallback(() => {
    cameraControlRef.current?.triggerDoorRumble();
  }, [cameraControlRef]);

  const handleRecoil = useCallback(
    (intensity?: number) => {
      cameraControlRef.current?.triggerRecoil(intensity);
    },
    [cameraControlRef]
  );

  // Adjacency-based culling: keep active pointLights <= 5–7 at any time (4x faster on mobile GPUs!)
  const voidActive = zone === 'void' || (zone === 'hub' && doorsOpen['void-entry']);
  const hubActive = zone === 'void' || zone === 'hub';
  const branchAActive = zone === 'branchA' || (zone === 'hub' && doorsOpen['hub-to-a']);
  const branchBActive = zone === 'branchB' || (zone === 'hub' && doorsOpen['hub-to-b']);
  const branchCActive = zone === 'branchC' || (zone === 'hub' && doorsOpen['hub-to-c']);

  const targetDpr = highFx ? Math.max(1, maxDpr * adaptiveScale) : Math.min(maxDpr, 1.5);
  const voidDaylight = zone === 'void' && !voidEclipse;

  return (
    <Canvas
      dpr={[1, targetDpr]}
      camera={{ fov: 56, near: 0.1, far: 95, position: [0, 1.68, 17.5] }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      className="block h-full w-full"
    >
      {/* Automatic DPR adaptation if a mobile/low-power GPU dips under target framerate */}
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => setAdaptiveScale(0.85)}
        onIncline={() => setAdaptiveScale(1)}
      />

      {/* Baked once on startup (resolution=64, frames=1): zero per-frame cost metallic specular reflections */}
      <Environment resolution={64} frames={1} environmentIntensity={voidDaylight ? 0.55 : 0.42}>
        <Lightformer
          form="rect"
          intensity={2.2}
          position={[0, 8, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[18, 6, 1]}
          color="#e2e8f0"
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          position={[-12, 2, -6]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[10, 4, 1]}
          color={sections.branchA.accent}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          position={[12, 2, -6]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[10, 4, 1]}
          color={sections.branchB.accent}
        />
      </Environment>

      {/* Clean baseline ambient/hemisphere fill */}
      <ambientLight intensity={voidDaylight ? 0.85 : 0.42} />
      <hemisphereLight
        args={[
          voidDaylight ? '#ffffff' : '#dce6f2',
          voidDaylight ? '#d4d8df' : '#1b1d22',
          voidDaylight ? 0.65 : 0.45,
        ]}
      />

      <CameraRig
        zone={zone}
        selectedArtwork={selectedArtwork}
        inspectingCore={inspectingCore}
        chamberOverview={chamberOverview}
        voidEclipse={voidEclipse}
        uiBlocking={uiBlocking}
        autoTour={autoTour}
        controlRef={cameraControlRef}
        onReachVoidDoor={onReachVoidDoor}
        onEnterHubFromVoid={onEnterHubFromVoid}
        onReachBranchMidDoor={onOpenMidDoor}
        onAutoTourZoneEnd={onAutoTourZoneEnd}
        onUserInterruptTour={onUserInterruptTour}
        onTelemetry={onTelemetry}
      />

      {/* Unified Architectural World with Adjacency Light & Particle Culling */}
      <VoidZone
        identity={identity}
        doorOpen={doorsOpen['void-entry']}
        active={voidActive}
        gameMode={gameMode || practiceMode}
        voidEclipse={voidEclipse}
        skyFlashPulse={skyFlashPulse}
        onDoorOpenPulse={handleDoorOpenPulse}
        onEnterHub={onEnterHubFromVoid}
        onShootSkyPyramid={onSkyPyramidHit}
        onHoverChange={onHoverChange}
      />

      <HubZone
        zone={zone}
        identity={identity}
        sections={sections}
        artworks={artworks}
        inspectedIds={inspectedIds}
        selectedArtworkId={selectedArtwork?.id ?? null}
        doorAOpen={doorsOpen['hub-to-a']}
        doorBOpen={doorsOpen['hub-to-b']}
        doorCOpen={doorsOpen['hub-to-c']}
        branchCUnlocked={branchCUnlocked}
        unlockedSteps={unlockedSteps}
        highFx={highFx}
        active={hubActive}
        isMobile={isMobile}
        onDoorOpenPulse={handleDoorOpenPulse}
        onActivateDoorA={onActivateDoorA}
        onActivateDoorB={onActivateDoorB}
        onActivateDoorC={onActivateDoorC}
        onSelectArtwork={onSelectArtwork}
        onHoverChange={onHoverChange}
      />

      <BranchZone
        branch="branchA"
        sectionMeta={sections.branchA}
        artworks={artworks}
        inspectedIds={inspectedIds}
        midDoorOpen={doorsOpen['branchA-mid']}
        highFx={highFx}
        active={branchAActive}
        isMobile={isMobile}
        selectedArtworkId={selectedArtwork?.id ?? null}
        onDoorOpenPulse={handleDoorOpenPulse}
        onActivateMidDoor={() => onOpenMidDoor('branchA')}
        onSelectArtwork={onSelectArtwork}
        onHoverChange={onHoverChange}
      />

      <BranchZone
        branch="branchB"
        sectionMeta={sections.branchB}
        artworks={artworks}
        inspectedIds={inspectedIds}
        midDoorOpen={doorsOpen['branchB-mid']}
        highFx={highFx}
        active={branchBActive}
        isMobile={isMobile}
        selectedArtworkId={selectedArtwork?.id ?? null}
        onDoorOpenPulse={handleDoorOpenPulse}
        onActivateMidDoor={() => onOpenMidDoor('branchB')}
        onSelectArtwork={onSelectArtwork}
        onHoverChange={onHoverChange}
      />

      <BranchCZone
        identity={identity}
        sectionMeta={sections.branchC}
        highFx={highFx}
        active={branchCActive}
        isMobile={isMobile}
        isInspectingCore={inspectingCore}
        pyramidBossActive={gameMode && !practiceMode && zone === 'branchC'}
        onSelectCore={onSelectCore}
        onHoverChange={onHoverChange}
      />

      {/* Playable 3D Ángeles Defense & Supreme Pyramid Boss + Safe Training Practice Range */}
      <GameArena
        active={gameMode || practiceMode}
        practiceMode={practiceMode}
        difficulty={gameDifficulty}
        zone={zone}
        gameControlRef={gameControlRef}
        onStateChange={onGameStateChange}
        onPracticeProgress={onPracticeProgress}
        onPyramidDefeated={onPyramidDefeated}
        onSkyPyramidHit={onSkyPyramidHit}
        onHitMarker={onGameHitMarker}
        onDamageFlash={onGameDamageFlash}
        onRecoil={handleRecoil}
      />

      {/* Selective Bloom & Cinematic Vignette (mobile-tuned) */}
      <PostEffects zone={zone} enabled={highFx} isMobile={isMobile} />
    </Canvas>
  );
}
