import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ArtworkItem,
  DoorId,
  EditableBranchId,
  GalleryContentState,
  GameStateSnapshot,
  HoverTarget,
  PlayerTelemetry,
  ProximityAction,
  SectionMeta,
  SiteIdentity,
  ZoneId,
} from './types/scene';
import { ZONES } from './data/maps';
import {
  clearGalleryDb,
  getDefaultGalleryState,
  loadGalleryState,
  saveGalleryState,
} from './storage/galleryDb';
import { useDeviceProfile } from './hooks/useDeviceProfile';
import { soundEngine } from './audio/soundEngine';
import { Experience } from './components/scene/Experience';
import type { CameraControlHandle } from './components/scene/CameraRig';
import type { GameControlHandle } from './components/scene/game/GameArena';
import { HUD } from './components/ui/HUD';
import { GameHUD } from './components/ui/GameHUD';
import { ArtworkModal } from './components/ui/ArtworkModal';
import { CoreModal } from './components/ui/CoreModal';
import { AdminDashboard } from './components/admin/AdminDashboard';

const INITIAL_DOORS: Record<DoorId, boolean> = {
  'void-entry': false,
  'hub-to-a': false,
  'hub-to-b': false,
  'hub-to-c': false,
  'branchA-mid': false,
  'branchB-mid': false,
};

const INITIAL_GAME_STATE: GameStateSnapshot = {
  active: false,
  gameOver: false,
  wave: 1,
  score: 0,
  highScore: 0,
  combo: 0,
  shield: 3,
  maxShield: 3,
  kills: 0,
  targetLocked: false,
  bossHp: 0,
  bossMaxHp: 0,
  activePowerUp: null,
  powerUpTimeLeft: 0,
  bannerText: null,
  bannerAccent: '#ff6a2b',
};

export default function App() {
  const device = useDeviceProfile();

  const [content, setContent] = useState<GalleryContentState>(() => getDefaultGalleryState());
  const [dbLoaded, setDbLoaded] = useState(false);

  const [adminMode, setAdminMode] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === '#admin'
  );

  const [zone, setZone] = useState<ZoneId>('void');
  const [doorsOpen, setDoorsOpen] = useState<Record<DoorId, boolean>>(INITIAL_DOORS);
  const [inspectedIds, setInspectedIds] = useState<Set<string>>(() => new Set());

  const [selectedArtworkId, setSelectedArtworkId] = useState<string | null>(null);
  const [inspectingCore, setInspectingCore] = useState(false);
  const [unlockBannerVisible, setUnlockBannerVisible] = useState(false);

  const [gameMode, setGameMode] = useState(false);
  const [gameState, setGameState] = useState<GameStateSnapshot>(INITIAL_GAME_STATE);
  const [hitFlash, setHitFlash] = useState(false);
  const [damageFlash, setDamageFlash] = useState(false);

  const [hoverTarget, setHoverTarget] = useState<HoverTarget | null>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [highFx, setHighFx] = useState(true);

  const [telemetry, setTelemetry] = useState<PlayerTelemetry>({
    x: 0,
    z: 17.5,
    yaw: 0,
    progress: 0,
    zone: 'void',
  });

  const cameraControlRef = useRef<CameraControlHandle | null>(null);
  const gameControlRef = useRef<GameControlHandle | null>(null);
  const pendingTransitionRef = useRef<number | null>(null);
  const hitTimerRef = useRef<number | null>(null);
  const dmgTimerRef = useRef<number | null>(null);
  const prevUnlockedRef = useRef(false);

  // Hydrate persistent gallery state & videos from IndexedDB on startup
  useEffect(() => {
    let active = true;
    void loadGalleryState().then((loaded) => {
      if (!active) return;
      setContent(loaded);
      setDbLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist changes to IndexedDB automatically after initial hydration
  useEffect(() => {
    if (!dbLoaded) return;
    void saveGalleryState(content);
  }, [content, dbLoaded]);

  // Sync #admin URL hash cleanly
  useEffect(() => {
    const onHashChange = () => {
      setAdminMode(window.location.hash === '#admin');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openAdmin = useCallback(() => {
    setSelectedArtworkId(null);
    setInspectingCore(false);
    setHoverTarget(null);
    setAdminMode(true);
    if (window.location.hash !== '#admin') {
      window.history.replaceState(null, '', '#admin');
    }
  }, []);

  const { identity, sections, artworks } = content;

  // Derived Secret Branch C unlock state
  const hasInspectedA = useMemo(
    () => artworks.some((a) => a.zone === 'branchA' && inspectedIds.has(a.id)),
    [artworks, inspectedIds]
  );
  const hasInspectedB = useMemo(
    () => artworks.some((a) => a.zone === 'branchB' && inspectedIds.has(a.id)),
    [artworks, inspectedIds]
  );
  const unlockedSteps = identity.alwaysUnlockBranchC
    ? 2
    : (hasInspectedA ? 1 : 0) + (hasInspectedB ? 1 : 0);
  const branchCUnlocked = identity.alwaysUnlockBranchC || (hasInspectedA && hasInspectedB);

  const selectedArtwork = useMemo(
    () => artworks.find((a) => a.id === selectedArtworkId) ?? null,
    [artworks, selectedArtworkId]
  );

  // Trigger unlock toast & sound when Branch C unlocks through exploration
  useEffect(() => {
    if (branchCUnlocked && !prevUnlockedRef.current) {
      prevUnlockedRef.current = true;
      if (!identity.alwaysUnlockBranchC) {
        soundEngine.playUnlockChime();
        setUnlockBannerVisible(true);
        const timer = window.setTimeout(() => setUnlockBannerVisible(false), 6200);
        return () => window.clearTimeout(timer);
      }
    }
  }, [branchCUnlocked, identity.alwaysUnlockBranchC]);

  useEffect(() => {
    soundEngine.setZone(zone);
  }, [zone]);

  useEffect(() => {
    return () => {
      if (pendingTransitionRef.current) {
        window.clearTimeout(pendingTransitionRef.current);
      }
    };
  }, []);

  const clearPendingTransition = () => {
    if (pendingTransitionRef.current) {
      window.clearTimeout(pendingTransitionRef.current);
      pendingTransitionRef.current = null;
    }
  };

  const openDoor = useCallback((doorId: DoorId) => {
    setDoorsOpen((prev) => (prev[doorId] ? prev : { ...prev, [doorId]: true }));
  }, []);

  const handleReachVoidDoor = useCallback(() => {
    openDoor('void-entry');
  }, [openDoor]);

  const handleEnterHubFromVoid = useCallback(() => {
    clearPendingTransition();
    openDoor('void-entry');
    setHoverTarget(null);

    if (!doorsOpen['void-entry']) {
      pendingTransitionRef.current = window.setTimeout(() => {
        setZone('hub');
        cameraControlRef.current?.resetForZone('hub', 0.08, 0);
      }, 360);
    } else {
      setZone('hub');
      cameraControlRef.current?.resetForZone('hub', 0.08, 0);
    }
  }, [doorsOpen, openDoor]);

  const enterBranch = useCallback(
    (branch: 'branchA' | 'branchB' | 'branchC') => {
      clearPendingTransition();
      const doorId: DoorId =
        branch === 'branchA' ? 'hub-to-a' : branch === 'branchB' ? 'hub-to-b' : 'hub-to-c';
      const wasOpen = doorsOpen[doorId];
      openDoor(doorId);
      setHoverTarget(null);

      const aimYaw = branch === 'branchA' ? Math.PI / 2 : branch === 'branchB' ? -Math.PI / 2 : 0;
      cameraControlRef.current?.setLateralYaw(aimYaw);

      pendingTransitionRef.current = window.setTimeout(
        () => {
          setZone(branch);
          cameraControlRef.current?.resetForZone(branch, 0.05, 0);
        },
        wasOpen ? 120 : 420
      );
    },
    [doorsOpen, openDoor]
  );

  const handleActivateDoorA = useCallback(() => {
    if (zone === 'branchA') {
      clearPendingTransition();
      setHoverTarget(null);
      setZone('hub');
      cameraControlRef.current?.resetForZone('hub', 0.96, 0);
      return;
    }
    enterBranch('branchA');
  }, [enterBranch, zone]);

  const handleActivateDoorB = useCallback(() => {
    if (zone === 'branchB') {
      clearPendingTransition();
      setHoverTarget(null);
      setZone('hub');
      cameraControlRef.current?.resetForZone('hub', 0.96, 0);
      return;
    }
    enterBranch('branchB');
  }, [enterBranch, zone]);

  const handleActivateDoorC = useCallback(() => {
    if (zone === 'branchC') {
      clearPendingTransition();
      setHoverTarget(null);
      setZone('hub');
      cameraControlRef.current?.resetForZone('hub', 0.96, 0);
      return;
    }
    if (!branchCUnlocked) {
      soundEngine.playLockedBeep();
      return;
    }
    enterBranch('branchC');
  }, [branchCUnlocked, enterBranch, zone]);

  const handleOpenMidDoor = useCallback(
    (branch: 'branchA' | 'branchB') => {
      openDoor(branch === 'branchA' ? 'branchA-mid' : 'branchB-mid');
    },
    [openDoor]
  );

  const handleJumpZone = useCallback(
    (targetZone: ZoneId) => {
      if (targetZone === 'branchC' && !branchCUnlocked) {
        soundEngine.playLockedBeep();
        return;
      }

      clearPendingTransition();
      setSelectedArtworkId(null);
      setInspectingCore(false);
      setHoverTarget(null);

      if (targetZone === 'void') {
        setDoorsOpen((prev) => ({ ...prev, 'void-entry': false }));
        setZone('void');
        cameraControlRef.current?.resetForZone('void', 0, 0);
        return;
      }

      if (targetZone === 'hub') {
        openDoor('void-entry');
        setZone('hub');
        const startProgress =
          zone === 'branchA' || zone === 'branchB' || zone === 'branchC' ? 0.95 : 0.12;
        cameraControlRef.current?.resetForZone('hub', startProgress, 0);
        return;
      }

      openDoor('void-entry');
      openDoor(
        targetZone === 'branchA'
          ? 'hub-to-a'
          : targetZone === 'branchB'
            ? 'hub-to-b'
            : 'hub-to-c'
      );
      setZone(targetZone);
      cameraControlRef.current?.resetForZone(targetZone, 0.08, 0);
    },
    [branchCUnlocked, openDoor, zone]
  );

  const handleExitAdmin = useCallback(
    (jumpZone?: ZoneId) => {
      setAdminMode(false);
      if (window.location.hash === '#admin') {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      if (jumpZone) {
        if (jumpZone === 'branchC' && !branchCUnlocked) {
          setContent((prev) => ({
            ...prev,
            identity: { ...prev.identity, alwaysUnlockBranchC: true },
          }));
        }
        window.setTimeout(() => {
          openDoor('void-entry');
          if (jumpZone === 'branchA') openDoor('hub-to-a');
          if (jumpZone === 'branchB') openDoor('hub-to-b');
          if (jumpZone === 'branchC') openDoor('hub-to-c');
          setZone(jumpZone);
          cameraControlRef.current?.resetForZone(jumpZone, jumpZone === 'hub' ? 0.9 : 0.08, 0);
        }, 60);
      }
    },
    [branchCUnlocked, openDoor]
  );

  const handleSelectArtwork = useCallback(
    (artwork: ArtworkItem) => {
      if (gameMode) return;
      setHoverTarget(null);
      setInspectingCore(false);
      setSelectedArtworkId(artwork.id);
      setInspectedIds((prev) => {
        if (prev.has(artwork.id)) return prev;
        const next = new Set(prev);
        next.add(artwork.id);
        return next;
      });
      soundEngine.playInspect(true);
    },
    [gameMode]
  );

  const handleCloseArtwork = useCallback(() => {
    setSelectedArtworkId(null);
    soundEngine.playInspect(false);
  }, []);

  const handleSelectCore = useCallback(() => {
    if (gameMode) return;
    setHoverTarget(null);
    setSelectedArtworkId(null);
    setInspectingCore(true);
    soundEngine.playInspect(true);
  }, [gameMode]);

  const handleCloseCore = useCallback(() => {
    setInspectingCore(false);
    soundEngine.playInspect(false);
  }, []);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  // Admin CMS mutations
  const handleUpdateIdentity = useCallback((patch: Partial<SiteIdentity>) => {
    setContent((prev) => ({ ...prev, identity: { ...prev.identity, ...patch } }));
  }, []);

  const handleUpdateSection = useCallback(
    (branch: EditableBranchId, patch: Partial<SectionMeta>) => {
      setContent((prev) => ({
        ...prev,
        sections: {
          ...prev.sections,
          [branch]: { ...prev.sections[branch], ...patch },
        },
      }));
    },
    []
  );

  const handleUpdateArtwork = useCallback((id: string, patch: Partial<ArtworkItem>) => {
    setContent((prev) => ({
      ...prev,
      artworks: prev.artworks.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  }, []);

  // Swap editable content between two wall slots while preserving exact 3D wall coordinates
  const handleSwapArtworks = useCallback((idA: string, idB: string) => {
    setContent((prev) => {
      const a = prev.artworks.find((x) => x.id === idA);
      const b = prev.artworks.find((x) => x.id === idB);
      if (!a || !b) return prev;

      const copyContent = (src: ArtworkItem) => ({
        code: src.code,
        title: src.title,
        subtitle: src.subtitle,
        year: src.year,
        description: src.description,
        visible: src.visible,
        imageUrl: src.imageUrl,
        videoUrl: src.videoUrl,
        videoBlobKey: src.videoBlobKey,
        ctaLabel: src.ctaLabel,
        ctaUrl: src.ctaUrl,
        proceduralVariant: src.proceduralVariant,
      });

      const contentA = copyContent(a);
      const contentB = copyContent(b);

      return {
        ...prev,
        artworks: prev.artworks.map((item) => {
          if (item.id === idA) return { ...item, ...contentB };
          if (item.id === idB) return { ...item, ...contentA };
          return item;
        }),
      };
    });
  }, []);

  const handleImportState = useCallback((imported: GalleryContentState) => {
    setContent(imported);
  }, []);

  const handleResetAll = useCallback(() => {
    void clearGalleryDb();
    setContent(getDefaultGalleryState());
  }, []);

  const branchArtworks = useMemo(() => {
    if (!selectedArtwork) return [];
    return artworks.filter((a) => a.zone === selectedArtwork.zone && a.visible !== false);
  }, [artworks, selectedArtwork]);

  const uiBlocking = Boolean(selectedArtwork || inspectingCore || adminMode);

  // Contextual [E] / TAP proximity action
  const proximityAction = useMemo<ProximityAction | null>(() => {
    if (uiBlocking) return null;

    if (zone === 'void' && telemetry.progress > 0.48) {
      return {
        keyHint: 'E',
        label: 'Entrar al Hub Central',
        accent: '#ff6a2b',
        execute: handleEnterHubFromVoid,
      };
    }

    if (zone === 'hub' && telemetry.progress > 0.78) {
      if (telemetry.yaw > 0.45) {
        return {
          keyHint: 'E',
          label: `Entrar a ${sections.branchA.name}`,
          accent: sections.branchA.accent,
          execute: handleActivateDoorA,
        };
      }
      if (telemetry.yaw < -0.45) {
        return {
          keyHint: 'E',
          label: `Entrar a ${sections.branchB.name}`,
          accent: sections.branchB.accent,
          execute: handleActivateDoorB,
        };
      }
      if (branchCUnlocked) {
        return {
          keyHint: 'E',
          label: `Entrar a ${sections.branchC.name}`,
          accent: sections.branchC.accent,
          execute: handleActivateDoorC,
        };
      }
    }

    if (zone === 'branchA' || zone === 'branchB') {
      const candidates = artworks.filter((a) => a.zone === zone && a.visible !== false);
      let closest: ArtworkItem | null = null;
      let minDist = 4.6;
      for (const art of candidates) {
        const dx = art.position[0] - telemetry.x;
        const dz = art.position[2] - telemetry.z;
        const dist = Math.hypot(dx, dz);
        if (dist < minDist) {
          minDist = dist;
          closest = art;
        }
      }
      if (closest) {
        const target = closest;
        return {
          keyHint: 'E',
          label: `Inspeccionar: ${target.title}`,
          accent: sections[zone].accent,
          execute: () => handleSelectArtwork(target),
        };
      }
    }

    if (zone === 'branchC' && telemetry.progress > 0.35) {
      return {
        keyHint: 'E',
        label: `Inspeccionar: ${identity.coreTitle}`,
        accent: sections.branchC.accent,
        execute: handleSelectCore,
      };
    }

    return null;
  }, [
    artworks,
    branchCUnlocked,
    handleActivateDoorA,
    handleActivateDoorB,
    handleActivateDoorC,
    handleEnterHubFromVoid,
    handleSelectArtwork,
    handleSelectCore,
    identity.coreTitle,
    sections,
    telemetry.progress,
    telemetry.x,
    telemetry.yaw,
    telemetry.z,
    uiBlocking,
    zone,
  ]);

  const handleToggleGameMode = useCallback(() => {
    setGameMode((prev) => {
      const next = !prev;
      if (next) {
        setSelectedArtworkId(null);
        setInspectingCore(false);
        setHoverTarget(null);
      }
      return next;
    });
  }, []);

  const handleGameHitMarker = useCallback(() => {
    setHitFlash(true);
    if (hitTimerRef.current) window.clearTimeout(hitTimerRef.current);
    hitTimerRef.current = window.setTimeout(() => setHitFlash(false), 115);
  }, []);

  const handleGameDamageFlash = useCallback(() => {
    setDamageFlash(true);
    if (dmgTimerRef.current) window.clearTimeout(dmgTimerRef.current);
    dmgTimerRef.current = window.setTimeout(() => setDamageFlash(false), 320);
  }, []);

  // Global [E] / [Enter] proximity shortcut + [Space] Fire / [ESC] Exit in Combat Mode
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (gameMode && !adminMode) {
        if (e.code === 'Space' && !gameState.gameOver) {
          e.preventDefault();
          gameControlRef.current?.fireFromReticle();
          return;
        }
        if (e.code === 'Escape') {
          setGameMode(false);
          return;
        }
      }

      if (uiBlocking || gameMode || !proximityAction) return;
      if (e.code === 'KeyE' || e.code === 'Enter') {
        e.preventDefault();
        proximityAction.execute();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [adminMode, gameMode, gameState.gameOver, proximityAction, uiBlocking]);

  const handleLookLeft = useCallback(() => {
    const maxYaw = ZONES[zone].maxLateralYaw;
    if (zone === 'hub') {
      cameraControlRef.current?.setLateralYaw(Math.min(maxYaw, Math.PI / 2));
    } else {
      cameraControlRef.current?.nudgeLateralYaw(0.55);
    }
  }, [zone]);

  const handleLookRight = useCallback(() => {
    const maxYaw = ZONES[zone].maxLateralYaw;
    if (zone === 'hub') {
      cameraControlRef.current?.setLateralYaw(-Math.min(maxYaw, Math.PI / 2));
    } else {
      cameraControlRef.current?.nudgeLateralYaw(-0.55);
    }
  }, [zone]);

  const handleLookCenter = useCallback(() => {
    cameraControlRef.current?.setLateralYaw(0);
  }, []);

  const handleStepForward = useCallback(() => {
    cameraControlRef.current?.stepProgress(0.16);
  }, []);

  const handleStepBack = useCallback(() => {
    cameraControlRef.current?.stepProgress(-0.16);
  }, []);

  // Dedicated Full-Screen Admin CMS View (#admin)
  if (adminMode) {
    return (
      <AdminDashboard
        content={content}
        onUpdateIdentity={handleUpdateIdentity}
        onUpdateSection={handleUpdateSection}
        onUpdateArtwork={handleUpdateArtwork}
        onSwapArtworks={handleSwapArtworks}
        onImportState={handleImportState}
        onResetAll={handleResetAll}
        onExitAdmin={handleExitAdmin}
      />
    );
  }

  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden bg-[#f3f4f6]">
      <Experience
        zone={zone}
        identity={identity}
        sections={sections}
        artworks={artworks}
        inspectedIds={inspectedIds}
        doorsOpen={doorsOpen}
        branchCUnlocked={branchCUnlocked}
        unlockedSteps={unlockedSteps}
        highFx={highFx}
        isMobile={device.isMobile}
        maxDpr={device.maxDpr}
        selectedArtwork={selectedArtwork}
        inspectingCore={inspectingCore}
        uiBlocking={uiBlocking}
        gameMode={gameMode}
        cameraControlRef={cameraControlRef}
        gameControlRef={gameControlRef}
        onReachVoidDoor={handleReachVoidDoor}
        onEnterHubFromVoid={handleEnterHubFromVoid}
        onActivateDoorA={handleActivateDoorA}
        onActivateDoorB={handleActivateDoorB}
        onActivateDoorC={handleActivateDoorC}
        onOpenMidDoor={handleOpenMidDoor}
        onSelectArtwork={handleSelectArtwork}
        onSelectCore={handleSelectCore}
        onHoverChange={setHoverTarget}
        onTelemetry={setTelemetry}
        onGameStateChange={setGameState}
        onGameHitMarker={handleGameHitMarker}
        onGameDamageFlash={handleGameDamageFlash}
      />

      <HUD
        zone={zone}
        sections={sections}
        telemetry={telemetry}
        artworks={artworks.filter((a) => a.visible !== false)}
        inspectedIds={inspectedIds}
        doorsOpen={doorsOpen}
        branchCUnlocked={branchCUnlocked}
        unlockBannerVisible={unlockBannerVisible}
        hoverTarget={hoverTarget}
        proximityAction={gameMode ? null : proximityAction}
        isInspecting={Boolean(selectedArtwork || inspectingCore)}
        gameMode={gameMode}
        isMuted={isMuted}
        highFx={highFx}
        isMobile={device.isMobile}
        onToggleMute={handleToggleMute}
        onToggleFx={() => setHighFx((prev) => !prev)}
        onToggleGameMode={handleToggleGameMode}
        onOpenAdmin={() => {
          setGameMode(false);
          openAdmin();
        }}
        onJumpZone={handleJumpZone}
        onStepForward={handleStepForward}
        onStepBack={handleStepBack}
        onLookLeft={handleLookLeft}
        onLookCenter={handleLookCenter}
        onLookRight={handleLookRight}
      />

      <GameHUD
        state={gameState}
        hitFlash={hitFlash}
        damageFlash={damageFlash}
        isMobile={device.isMobile}
        onFire={() => gameControlRef.current?.fireFromReticle()}
        onRestart={() => gameControlRef.current?.restartGame()}
        onExitGame={() => setGameMode(false)}
      />

      <ArtworkModal
        artwork={selectedArtwork}
        branchArtworks={branchArtworks}
        onClose={handleCloseArtwork}
        onSelectArtwork={handleSelectArtwork}
      />

      <CoreModal open={inspectingCore} identity={identity} onClose={handleCloseCore} />
    </main>
  );
}
