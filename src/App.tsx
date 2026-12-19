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
  TrainingStepId,
  ZoneId,
} from './types/scene';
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
import { TrainingOverlay } from './components/ui/TrainingOverlay';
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

const TRAINING_SEEN_KEY = 'zektor_training_seen';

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

  const [photoMode, setPhotoMode] = useState(false);
  const [autoTour, setAutoTour] = useState(false);

  const [trainingActive, setTrainingActive] = useState(false);
  const [trainingStep, setTrainingStep] = useState<TrainingStepId>('walk');
  const [practiceHits, setPracticeHits] = useState(0);
  const [lookLeftDone, setLookLeftDone] = useState(false);
  const [lookRightDone, setLookRightDone] = useState(false);
  const [welcomeDismissed, setWelcomeDismissed] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && Boolean(window.localStorage.getItem(TRAINING_SEEN_KEY));
    } catch {
      return false;
    }
  });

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
  const inspectedDuringTrainingRef = useRef(false);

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

  const practiceMode = trainingActive && trainingStep === 'shoot';

  const handleSelectArtwork = useCallback(
    (artwork: ArtworkItem) => {
      if (gameMode || practiceMode) return;
      setAutoTour(false);
      setHoverTarget(null);
      setInspectingCore(false);
      setSelectedArtworkId(artwork.id);
      setInspectedIds((prev) => {
        if (prev.has(artwork.id)) return prev;
        const next = new Set(prev);
        next.add(artwork.id);
        return next;
      });
      if (trainingActive && trainingStep === 'inspect') {
        inspectedDuringTrainingRef.current = true;
      }
      soundEngine.playInspect(true);
    },
    [gameMode, practiceMode, trainingActive, trainingStep]
  );

  const handleCloseArtwork = useCallback(() => {
    setSelectedArtworkId(null);
    soundEngine.playInspect(false);
    if (trainingActive && trainingStep === 'inspect' && inspectedDuringTrainingRef.current) {
      setPracticeHits(0);
      setTrainingStep('shoot');
    }
  }, [trainingActive, trainingStep]);

  const handleSelectCore = useCallback(() => {
    if (gameMode || practiceMode) return;
    setAutoTour(false);
    setHoverTarget(null);
    setSelectedArtworkId(null);
    setInspectingCore(true);
    soundEngine.playInspect(true);
  }, [gameMode, practiceMode]);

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
        artworks:
          patch.accent && (branch === 'branchA' || branch === 'branchB')
            ? prev.artworks.map((a) => (a.zone === branch ? { ...a, accent: patch.accent! } : a))
            : prev.artworks,
      }));
    },
    []
  );

  const handleApplyPreset = useCallback((nextSections: Record<EditableBranchId, SectionMeta>) => {
    setContent((prev) => ({
      ...prev,
      sections: {
        branchA: { ...nextSections.branchA },
        branchB: { ...nextSections.branchB },
        branchC: { ...nextSections.branchC },
      },
      artworks: prev.artworks.map((a) => ({
        ...a,
        accent: a.zone === 'branchA' ? nextSections.branchA.accent : nextSections.branchB.accent,
      })),
    }));
  }, []);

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
        tags: src.tags,
        galleryImages: src.galleryImages,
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

  // ================= TRAINING MODE STATE MACHINE =================
  const markTrainingSeen = useCallback(() => {
    setWelcomeDismissed(true);
    try {
      window.localStorage.setItem(TRAINING_SEEN_KEY, '1');
    } catch {
      /* ignore storage restrictions */
    }
  }, []);

  const handleStartTraining = useCallback(() => {
    markTrainingSeen();
    clearPendingTransition();
    setGameMode(false);
    setAutoTour(false);
    setPhotoMode(false);
    setSelectedArtworkId(null);
    setInspectingCore(false);
    setHoverTarget(null);

    setTrainingActive(true);
    setTrainingStep('walk');
    setPracticeHits(0);
    setLookLeftDone(false);
    setLookRightDone(false);
    inspectedDuringTrainingRef.current = false;

    setDoorsOpen((prev) => ({ ...prev, 'void-entry': false }));
    setZone('void');
    cameraControlRef.current?.resetForZone('void', 0, 0);
  }, [markTrainingSeen]);

  // Step 1 ('walk') -> Step 2 ('look') when entering Hub
  useEffect(() => {
    if (trainingActive && trainingStep === 'walk' && zone === 'hub') {
      setTrainingStep('look');
      soundEngine.playInspect(true);
    }
  }, [trainingActive, trainingStep, zone]);

  // Step 2 ('look') -> Step 3 ('inspect') once player looks both left & right (or enters a branch)
  useEffect(() => {
    if (!trainingActive || trainingStep !== 'look') return;
    if (zone === 'branchA' || zone === 'branchB') {
      setLookLeftDone(true);
      setLookRightDone(true);
      setTrainingStep('inspect');
      soundEngine.playInspect(true);
      return;
    }
    if (telemetry.yaw > 0.45 && !lookLeftDone) {
      setLookLeftDone(true);
    }
    if (telemetry.yaw < -0.45 && !lookRightDone) {
      setLookRightDone(true);
    }
  }, [lookLeftDone, lookRightDone, telemetry.yaw, trainingActive, trainingStep, zone]);

  useEffect(() => {
    if (trainingActive && trainingStep === 'look' && lookLeftDone && lookRightDone) {
      const t = window.setTimeout(() => {
        setTrainingStep('inspect');
        soundEngine.playInspect(true);
      }, 380);
      return () => window.clearTimeout(t);
    }
  }, [lookLeftDone, lookRightDone, trainingActive, trainingStep]);

  const handlePracticeProgress = useCallback(
    (hits: number) => {
      setPracticeHits(hits);
      if (trainingActive && trainingStep === 'shoot' && hits >= 3) {
        soundEngine.playUnlockChime();
        setTrainingStep('done');
      }
    },
    [trainingActive, trainingStep]
  );

  const handleSkipTrainingStep = useCallback(() => {
    if (!trainingActive) return;
    if (trainingStep === 'walk') {
      openDoor('void-entry');
      setZone('hub');
      cameraControlRef.current?.resetForZone('hub', 0.45, 0);
      setTrainingStep('look');
    } else if (trainingStep === 'look') {
      openDoor('void-entry');
      openDoor('hub-to-a');
      setZone('branchA');
      cameraControlRef.current?.resetForZone('branchA', 0.14, 0);
      setTrainingStep('inspect');
    } else if (trainingStep === 'inspect') {
      setPracticeHits(0);
      setTrainingStep('shoot');
    } else if (trainingStep === 'shoot') {
      soundEngine.playUnlockChime();
      setTrainingStep('done');
    }
  }, [openDoor, trainingActive, trainingStep]);

  const handleFinishTrainingToGallery = useCallback(() => {
    setTrainingActive(false);
  }, []);

  const handleFinishTrainingToGame = useCallback(() => {
    setTrainingActive(false);
    setSelectedArtworkId(null);
    setInspectingCore(false);
    setHoverTarget(null);
    setGameMode(true);
  }, []);

  const handleExitTraining = useCallback(() => {
    setTrainingActive(false);
  }, []);

  // ================= AUTO-TOUR (AUTOPILOT) CONTROLLER =================
  const handleToggleAutoTour = useCallback(() => {
    setAutoTour((prev) => {
      const next = !prev;
      if (next) {
        setGameMode(false);
        setTrainingActive(false);
        setSelectedArtworkId(null);
        setInspectingCore(false);
        setHoverTarget(null);
        if (zone === 'branchC' && telemetry.progress > 0.85) {
          setDoorsOpen((d) => ({ ...d, 'void-entry': false }));
          setZone('void');
          cameraControlRef.current?.resetForZone('void', 0, 0);
        }
      }
      return next;
    });
  }, [telemetry.progress, zone]);

  const handleAutoTourZoneEnd = useCallback(() => {
    if (!autoTour) return;
    if (zone === 'void') {
      handleEnterHubFromVoid();
      return;
    }
    if (zone === 'hub') {
      enterBranch('branchA');
      return;
    }
    if (zone === 'branchA') {
      openDoor('hub-to-b');
      setZone('branchB');
      cameraControlRef.current?.resetForZone('branchB', 0.05, 0);
      return;
    }
    if (zone === 'branchB') {
      if (branchCUnlocked) {
        openDoor('hub-to-c');
        setZone('branchC');
        cameraControlRef.current?.resetForZone('branchC', 0.05, 0);
      } else {
        setZone('hub');
        cameraControlRef.current?.resetForZone('hub', 0.2, 0);
        setAutoTour(false);
      }
      return;
    }
    if (zone === 'branchC') {
      setZone('hub');
      cameraControlRef.current?.resetForZone('hub', 0.2, 0);
      setAutoTour(false);
    }
  }, [autoTour, branchCUnlocked, enterBranch, handleEnterHubFromVoid, openDoor, zone]);

  const handleUserInterruptTour = useCallback(() => {
    setAutoTour(false);
  }, []);

  const branchArtworks = useMemo(() => {
    if (!selectedArtwork) return [];
    return artworks.filter((a) => a.zone === selectedArtwork.zone && a.visible !== false);
  }, [artworks, selectedArtwork]);

  const uiBlocking = Boolean(
    selectedArtwork || inspectingCore || adminMode || (trainingActive && trainingStep === 'done')
  );

  const showWelcomePrompt =
    dbLoaded &&
    identity.autoPromptTraining &&
    !welcomeDismissed &&
    !trainingActive &&
    !gameMode &&
    !adminMode &&
    !photoMode &&
    !autoTour &&
    !selectedArtwork &&
    !inspectingCore;

  // Contextual [E] / TAP proximity action
  const proximityAction = useMemo<ProximityAction | null>(() => {
    if (uiBlocking || practiceMode) return null;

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
    practiceMode,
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
        setTrainingActive(false);
        setAutoTour(false);
        setPhotoMode(false);
        setSelectedArtworkId(null);
        setInspectingCore(false);
        setHoverTarget(null);
      }
      return next;
    });
  }, []);

  const triggerHaptic = useCallback((pattern: number | number[]) => {
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(pattern);
      }
    } catch {
      /* ignore unsupported browsers */
    }
  }, []);

  const handleGameHitMarker = useCallback(() => {
    triggerHaptic(14);
    setHitFlash(true);
    if (hitTimerRef.current) window.clearTimeout(hitTimerRef.current);
    hitTimerRef.current = window.setTimeout(() => setHitFlash(false), 115);
  }, [triggerHaptic]);

  const handleGameDamageFlash = useCallback(() => {
    triggerHaptic([28, 30, 40]);
    setDamageFlash(true);
    if (dmgTimerRef.current) window.clearTimeout(dmgTimerRef.current);
    dmgTimerRef.current = window.setTimeout(() => setDamageFlash(false), 320);
  }, [triggerHaptic]);

  // Global [H] Photo Mode + [E]/[Enter] proximity + [Space] Fire / [ESC] Exit in Combat/Practice
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (!adminMode && !selectedArtwork && !inspectingCore && e.code === 'KeyH') {
        e.preventDefault();
        setPhotoMode((prev) => !prev);
        return;
      }

      if ((gameMode || practiceMode) && !adminMode) {
        if (e.code === 'Space' && !gameState.gameOver) {
          e.preventDefault();
          gameControlRef.current?.fireFromReticle();
          return;
        }
        if (e.code === 'Escape') {
          if (gameMode) setGameMode(false);
          else if (trainingActive) setTrainingActive(false);
          return;
        }
      }

      if (uiBlocking || gameMode || practiceMode || !proximityAction) return;
      if (e.code === 'KeyE' || e.code === 'Enter') {
        e.preventDefault();
        proximityAction.execute();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    adminMode,
    gameMode,
    gameState.gameOver,
    inspectingCore,
    practiceMode,
    proximityAction,
    selectedArtwork,
    trainingActive,
    uiBlocking,
  ]);

  const handleHoldMove = useCallback((dir: -1 | 0 | 1) => {
    if (dir !== 0) setAutoTour(false);
    cameraControlRef.current?.setContinuousMove(dir);
  }, []);

  const handleHoldTurn = useCallback((dir: -1 | 0 | 1) => {
    if (dir !== 0) setAutoTour(false);
    cameraControlRef.current?.setContinuousTurn(dir);
  }, []);

  const handleLookCenter = useCallback(() => {
    cameraControlRef.current?.setLateralYaw(0);
  }, []);

  // Dedicated Full-Screen Admin CMS View (#admin)
  if (adminMode) {
    return (
      <AdminDashboard
        content={content}
        onUpdateIdentity={handleUpdateIdentity}
        onUpdateSection={handleUpdateSection}
        onApplyPreset={handleApplyPreset}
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
        autoTour={autoTour}
        gameMode={gameMode}
        practiceMode={practiceMode}
        gameDifficulty={identity.gameDifficulty}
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
        onAutoTourZoneEnd={handleAutoTourZoneEnd}
        onUserInterruptTour={handleUserInterruptTour}
        onGameStateChange={setGameState}
        onPracticeProgress={handlePracticeProgress}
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
        proximityAction={gameMode || practiceMode ? null : proximityAction}
        isInspecting={Boolean(selectedArtwork || inspectingCore)}
        gameMode={gameMode}
        practiceMode={practiceMode}
        showGameButton={identity.showGameButton}
        photoMode={photoMode}
        autoTour={autoTour}
        trainingActive={trainingActive}
        isMuted={isMuted}
        highFx={highFx}
        isMobile={device.isMobile}
        onToggleMute={handleToggleMute}
        onToggleFx={() => setHighFx((prev) => !prev)}
        onToggleGameMode={handleToggleGameMode}
        onTogglePhotoMode={() => setPhotoMode((prev) => !prev)}
        onToggleAutoTour={handleToggleAutoTour}
        onStartTraining={handleStartTraining}
        onOpenAdmin={() => {
          setGameMode(false);
          setAutoTour(false);
          setTrainingActive(false);
          openAdmin();
        }}
        onJumpZone={(z) => {
          setAutoTour(false);
          handleJumpZone(z);
        }}
        onHoldMove={handleHoldMove}
        onHoldTurn={handleHoldTurn}
        onLookCenter={handleLookCenter}
      />

      {!photoMode && (
        <GameHUD
          state={gameState}
          hitFlash={hitFlash}
          damageFlash={damageFlash}
          isMobile={device.isMobile}
          practiceMode={practiceMode}
          onFire={() => {
            triggerHaptic(10);
            gameControlRef.current?.fireFromReticle();
          }}
          onRestart={() => gameControlRef.current?.restartGame()}
          onExitGame={() => setGameMode(false)}
        />
      )}

      {!photoMode && (
        <TrainingOverlay
          active={trainingActive}
          step={trainingStep}
          practiceHits={practiceHits}
          lookLeftDone={lookLeftDone}
          lookRightDone={lookRightDone}
          isMobile={device.isMobile}
          showGameButton={identity.showGameButton}
          showWelcomePrompt={showWelcomePrompt}
          onStartTraining={handleStartTraining}
          onDismissWelcome={markTrainingSeen}
          onSkipStep={handleSkipTrainingStep}
          onFinishToGallery={handleFinishTrainingToGallery}
          onFinishToGame={handleFinishTrainingToGame}
          onExit={handleExitTraining}
        />
      )}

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
