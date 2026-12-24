import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { ArtworkItem, PlayerTelemetry, ZoneId } from '../../types/scene';
import { ZONES, sampleZoneRail } from '../../data/maps';
import { soundEngine } from '../../audio/soundEngine';

export interface CameraControlHandle {
  stepProgress: (delta: number) => void;
  setLateralYaw: (yaw: number) => void;
  setLookPitch: (pitch: number) => void;
  nudgeLateralYaw: (delta: number) => void;
  setContinuousMove: (dir: -1 | 0 | 1) => void;
  setContinuousTurn: (dir: -1 | 0 | 1) => void;
  triggerDoorRumble: () => void;
  triggerRecoil: (intensity?: number) => void;
  triggerPortalWarp: () => void;
  resetForZone: (zone: ZoneId, progress: number, initialLateralYaw?: number) => void;
}

function getPitchLimits(zoneId: ZoneId): [number, number] {
  if (zoneId === 'void') return [-0.18, 1.28];
  if (zoneId === 'branchC') return [-1.24, 1.26];
  return [-0.36, 0.48];
}

interface CameraRigProps {
  zone: ZoneId;
  selectedArtwork: ArtworkItem | null;
  inspectingCore: boolean;
  chamberOverview: boolean;
  voidEclipse: boolean;
  uiBlocking: boolean;
  autoTour: boolean;
  controlRef: React.MutableRefObject<CameraControlHandle | null>;
  onReachVoidDoor: () => void;
  onEnterHubFromVoid: () => void;
  onReachBranchMidDoor: (branch: 'branchA' | 'branchB') => void;
  onAutoTourZoneEnd: () => void;
  onUserInterruptTour: () => void;
  onTelemetry: (telemetry: PlayerTelemetry) => void;
}

export function CameraRig({
  zone,
  selectedArtwork,
  inspectingCore,
  chamberOverview,
  voidEclipse,
  uiBlocking,
  autoTour,
  controlRef,
  onReachVoidDoor,
  onEnterHubFromVoid,
  onReachBranchMidDoor,
  onAutoTourZoneEnd,
  onUserInterruptTour,
  onTelemetry,
}: CameraRigProps) {
  const { camera, scene, gl } = useThree();

  const targetProgress = useRef(0);
  const currentProgress = useRef(0);

  const targetLateralYaw = useRef(0);
  const currentLateralYaw = useRef(0);

  const targetPitch = useRef(0);
  const currentPitch = useRef(0);

  // Sector C 360° panoramic chamber overview orbit state
  const orbitAngle = useRef(0.62);
  const orbitElev = useRef(0.32);
  const orbitRadius = useRef(5.35);

  const pointerNdc = useRef({ x: 0, y: 0 });
  const smoothPointer = useRef({ x: 0, y: 0 });

  const isDragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const dragDistance = useRef(0);
  const keysHeld = useRef<Set<string>>(new Set());
  const continuousMove = useRef<-1 | 0 | 1>(0);
  const continuousTurn = useRef<-1 | 0 | 1>(0);

  const bobPhase = useRef(0);
  const prevBobSin = useRef(0);
  const rumbleStrength = useRef(0);
  const recoilStrength = useRef(0);
  const portalWarpStrength = useRef(0);

  const currentPos = useRef(new THREE.Vector3(0, 1.68, 17.5));
  const currentLookAt = useRef(new THREE.Vector3(0, 1.68, 0));
  const desiredPos = useRef(new THREE.Vector3());
  const desiredLookAt = useRef(new THREE.Vector3());
  const forwardVec = useRef(new THREE.Vector3());

  const bgColor = useRef(new THREE.Color(ZONES.void.bgColor));
  const fogColor = useRef(new THREE.Color(ZONES.void.fogColor));
  const targetBgColor = useRef(new THREE.Color(ZONES.void.bgColor));
  const targetFogColor = useRef(new THREE.Color(ZONES.void.fogColor));

  const voidCrossLock = useRef(false);
  const tourEndLock = useRef(false);
  const lastTelemetryTime = useRef(0);
  const activeZoneRef = useRef<ZoneId>(zone);
  const blockedRef = useRef<boolean>(uiBlocking);
  const autoTourRef = useRef<boolean>(autoTour);
  const chamberOverviewRef = useRef<boolean>(chamberOverview);

  activeZoneRef.current = zone;
  blockedRef.current = uiBlocking;
  autoTourRef.current = autoTour;
  chamberOverviewRef.current = chamberOverview;

  useEffect(() => {
    if (chamberOverview) {
      orbitAngle.current = 0.62;
      orbitElev.current = 0.34;
      orbitRadius.current = 5.45;
    }
  }, [chamberOverview]);

  useEffect(() => {
    tourEndLock.current = false;
  }, [zone, autoTour]);

  useEffect(() => {
    if (uiBlocking) {
      keysHeld.current.clear();
      continuousMove.current = 0;
      continuousTurn.current = 0;
      isDragging.current = false;
    }
  }, [uiBlocking]);

  useEffect(() => {
    const cfg = ZONES[zone];
    if (zone === 'void' && voidEclipse) {
      targetBgColor.current.set('#080b16');
      targetFogColor.current.set('#0d1224');
    } else {
      targetBgColor.current.set(cfg.bgColor);
      targetFogColor.current.set(cfg.fogColor);
    }
    const [minP, maxP] = getPitchLimits(zone);
    targetPitch.current = THREE.MathUtils.clamp(targetPitch.current, minP, maxP);
    if (zone !== 'void') {
      voidCrossLock.current = false;
    }
  }, [zone, voidEclipse]);

  // Expose imperative camera controls
  useEffect(() => {
    controlRef.current = {
      stepProgress: (delta: number) => {
        if (blockedRef.current) return;
        targetProgress.current = THREE.MathUtils.clamp(targetProgress.current + delta, 0, 1);
      },
      setLateralYaw: (yaw: number) => {
        const maxYaw = ZONES[activeZoneRef.current].maxLateralYaw;
        targetLateralYaw.current = THREE.MathUtils.clamp(yaw, -maxYaw, maxYaw);
      },
      setLookPitch: (pitch: number) => {
        const [minP, maxP] = getPitchLimits(activeZoneRef.current);
        targetPitch.current = THREE.MathUtils.clamp(pitch, minP, maxP);
      },
      nudgeLateralYaw: (delta: number) => {
        const maxYaw = ZONES[activeZoneRef.current].maxLateralYaw;
        targetLateralYaw.current = THREE.MathUtils.clamp(
          targetLateralYaw.current + delta,
          -maxYaw,
          maxYaw
        );
      },
      setContinuousMove: (dir: -1 | 0 | 1) => {
        if (dir !== 0 && autoTourRef.current) onUserInterruptTour();
        continuousMove.current = dir;
      },
      setContinuousTurn: (dir: -1 | 0 | 1) => {
        if (dir !== 0 && autoTourRef.current) onUserInterruptTour();
        continuousTurn.current = dir;
      },
      triggerDoorRumble: () => {
        rumbleStrength.current = 1.0;
      },
      triggerRecoil: (intensity = 1.0) => {
        recoilStrength.current = Math.min(1.6, recoilStrength.current + intensity);
      },
      triggerPortalWarp: () => {
        portalWarpStrength.current = 1.0;
        rumbleStrength.current = 1.0;
      },
      resetForZone: (_nextZone: ZoneId, progress: number, initialLateralYaw = 0) => {
        targetProgress.current = progress;
        currentProgress.current = progress;
        targetLateralYaw.current = initialLateralYaw;
        currentLateralYaw.current = initialLateralYaw;
        targetPitch.current = 0;
        currentPitch.current = 0;
      },
    };
    return () => {
      controlRef.current = null;
    };
  }, [controlRef, onUserInterruptTour]);

  // Input listeners with intuitive direct FPS look (yaw + vertical pitch)
  useEffect(() => {
    const dom = gl.domElement;

    const handleWheel = (e: WheelEvent) => {
      if (blockedRef.current) return;
      e.preventDefault();
      if (autoTourRef.current) onUserInterruptTour();
      if (chamberOverviewRef.current && activeZoneRef.current === 'branchC') {
        orbitRadius.current = THREE.MathUtils.clamp(
          orbitRadius.current + e.deltaY * 0.0032,
          2.9,
          5.85
        );
        return;
      }
      const speed = activeZoneRef.current === 'void' ? 0.00055 : 0.00045;
      const next = targetProgress.current + e.deltaY * speed;
      targetProgress.current = THREE.MathUtils.clamp(next, 0, 1);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (blockedRef.current) return;
      isDragging.current = true;
      dragDistance.current = 0;
      lastPointer.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      if (e.pointerType !== 'touch') {
        pointerNdc.current = { x: nx, y: ny };
      }

      if (isDragging.current && !blockedRef.current) {
        const dx = e.clientX - lastPointer.current.x;
        const dy = e.clientY - lastPointer.current.y;
        lastPointer.current = { x: e.clientX, y: e.clientY };
        dragDistance.current += Math.hypot(dx, dy);

        if (dragDistance.current > 14 && autoTourRef.current) {
          onUserInterruptTour();
        }

        const currentZone = activeZoneRef.current;

        if (chamberOverviewRef.current && currentZone === 'branchC') {
          const orbitSens = e.pointerType === 'touch' ? 0.0075 : 0.0055;
          const elevSens = e.pointerType === 'touch' ? 0.0052 : 0.0042;
          orbitAngle.current -= dx * orbitSens;
          orbitElev.current = THREE.MathUtils.clamp(
            orbitElev.current + dy * elevSens,
            -0.36,
            0.72
          );
          return;
        }

        const maxYaw = ZONES[currentZone].maxLateralYaw;
        const yawSens = e.pointerType === 'touch' ? 0.0058 : 0.0042;
        const nextYaw = targetLateralYaw.current - dx * yawSens;
        targetLateralYaw.current =
          maxYaw >= Math.PI ? nextYaw : THREE.MathUtils.clamp(nextYaw, -maxYaw, maxYaw);

        const [minP, maxP] = getPitchLimits(currentZone);
        const pitchSens = e.pointerType === 'touch' ? 0.0056 : 0.0044;

        // Direct natural vertical look: drag UP (dy < 0) looks UP toward the sky/ceiling,
        // drag DOWN (dy > 0) looks DOWN toward the floor emblems
        targetPitch.current = THREE.MathUtils.clamp(
          targetPitch.current - dy * pitchSens,
          minP,
          maxP
        );
      }
    };

    const handlePointerUp = () => {
      isDragging.current = false;
    };

    const handleClickCapture = (e: MouseEvent) => {
      if (dragDistance.current > 10) {
        e.stopPropagation();
        dragDistance.current = 0;
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (blockedRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (
        autoTourRef.current &&
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
          e.code
        )
      ) {
        onUserInterruptTour();
      }
      keysHeld.current.add(e.code);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysHeld.current.delete(e.code);
    };

    dom.addEventListener('wheel', handleWheel, { passive: false });
    dom.addEventListener('pointerdown', handlePointerDown);
    dom.addEventListener('click', handleClickCapture, true);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      dom.removeEventListener('wheel', handleWheel);
      dom.removeEventListener('pointerdown', handlePointerDown);
      dom.removeEventListener('click', handleClickCapture, true);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gl, onUserInterruptTour]);

  useEffect(() => {
    scene.background = bgColor.current;
    scene.fog = new THREE.Fog(
      ZONES.void.fogColor,
      ZONES.void.fogNear,
      ZONES.void.fogFar
    );
  }, [scene]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const cfg = ZONES[zone];

    // 1. Auto-Tour cinematic glide OR manual continuous movement & turning
    if (!uiBlocking) {
      if (autoTour) {
        const tourSpeed = zone === 'void' ? 0.14 : zone === 'branchC' ? 0.16 : 0.125;
        targetProgress.current = THREE.MathUtils.clamp(
          targetProgress.current + tourSpeed * delta,
          0,
          1
        );
        // Gentle panoramic sightseeing sweep while gliding
        const sweepAmp = zone === 'void' ? 0.06 : zone === 'hub' ? 0.34 : 0.28;
        targetLateralYaw.current = Math.sin(state.clock.elapsedTime * 0.65) * sweepAmp;

        if (currentProgress.current >= 0.96 && zone !== 'void' && !tourEndLock.current) {
          tourEndLock.current = true;
          onAutoTourZoneEnd();
        }
      } else {
        const keys = keysHeld.current;
        const moveSpeed = 0.36;
        const turnSpeed = 1.75;

        const moveDir =
          (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
          (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) +
          continuousMove.current;

        const turnDir =
          (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) -
          (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) +
          continuousTurn.current;

        if (chamberOverview && zone === 'branchC') {
          if (moveDir !== 0) {
            orbitRadius.current = THREE.MathUtils.clamp(
              orbitRadius.current - Math.sign(moveDir) * 2.4 * delta,
              2.9,
              5.85
            );
          }
          if (turnDir !== 0) {
            orbitAngle.current += Math.sign(turnDir) * 1.45 * delta;
          } else if (!isDragging.current) {
            orbitAngle.current += delta * 0.13;
          }
        } else {
          if (moveDir !== 0) {
            targetProgress.current = THREE.MathUtils.clamp(
              targetProgress.current + Math.sign(moveDir) * moveSpeed * delta,
              0,
              1
            );
          }
          if (turnDir !== 0) {
            const nextYaw = targetLateralYaw.current + Math.sign(turnDir) * turnSpeed * delta;
            targetLateralYaw.current =
              cfg.maxLateralYaw >= Math.PI
                ? nextYaw
                : THREE.MathUtils.clamp(nextYaw, -cfg.maxLateralYaw, cfg.maxLateralYaw);
          }
        }
      }
    }

    // 2. Smooth atmosphere blending
    bgColor.current.lerp(targetBgColor.current, 1 - Math.exp(-3.5 * delta));
    fogColor.current.lerp(targetFogColor.current, 1 - Math.exp(-3.5 * delta));
    scene.background = bgColor.current;
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(fogColor.current);
      scene.fog.near = THREE.MathUtils.damp(scene.fog.near, cfg.fogNear, 3.5, delta);
      scene.fog.far = THREE.MathUtils.damp(scene.fog.far, cfg.fogFar, 3.5, delta);
    }

    // 3. Smooth pointer parallax
    smoothPointer.current.x = THREE.MathUtils.damp(
      smoothPointer.current.x,
      pointerNdc.current.x,
      6,
      delta
    );
    smoothPointer.current.y = THREE.MathUtils.damp(
      smoothPointer.current.y,
      pointerNdc.current.y,
      6,
      delta
    );

    // 4. Advance rail progress & trigger automatic proximity doors
    const prevProgress = currentProgress.current;
    currentProgress.current = THREE.MathUtils.damp(
      currentProgress.current,
      targetProgress.current,
      5.5,
      delta
    );

    if (zone === 'void') {
      if (currentProgress.current >= 0.7) {
        onReachVoidDoor();
      }
      if (currentProgress.current >= 0.94 && !voidCrossLock.current) {
        voidCrossLock.current = true;
        onEnterHubFromVoid();
      }
    } else if (zone === 'branchA' || zone === 'branchB') {
      if (currentProgress.current >= 0.38) {
        onReachBranchMidDoor(zone);
      }
    }

    // Decay subtle door opening camera rumble & laser shot recoil kick
    let rumbleX = 0;
    let rumbleY = 0;
    if (rumbleStrength.current > 0.005) {
      rumbleStrength.current = THREE.MathUtils.damp(rumbleStrength.current, 0, 12, delta);
      const t = state.clock.elapsedTime * 54;
      rumbleX = Math.sin(t) * 0.014 * rumbleStrength.current;
      rumbleY = Math.cos(t * 1.3) * 0.018 * rumbleStrength.current;
    }

    let recoilPitch = 0;
    if (recoilStrength.current > 0.004) {
      recoilStrength.current = THREE.MathUtils.damp(recoilStrength.current, 0, 18, delta);
      recoilPitch = recoilStrength.current * 0.028;
    }

    // 5. Compute desired camera position, lookAt & Dynamic Cinematic FOV
    let targetFov = 56;

    if (selectedArtwork) {
      const [ax, ay, az] = selectedArtwork.position;
      const [nx, ny, nz] = selectedArtwork.normal;
      const d = selectedArtwork.inspectDistance;

      desiredPos.current.set(ax + nx * d, ay + ny * d - 0.04, az + nz * d);
      desiredLookAt.current.set(ax, ay, az);
      targetFov = 48; // Telephoto compression while inspecting artwork
    } else if (inspectingCore) {
      desiredPos.current.set(0, 2.02, -23.7);
      desiredLookAt.current.set(0, 2.25, -27.2);
      targetFov = 50;
    } else if (chamberOverview && zone === 'branchC') {
      const r = orbitRadius.current;
      const cosE = Math.cos(orbitElev.current);
      const ox = THREE.MathUtils.clamp(Math.sin(orbitAngle.current) * r * cosE, -3.95, 3.95);
      const oy = THREE.MathUtils.clamp(2.45 + Math.sin(orbitElev.current) * r * 0.82, 0.85, 4.82);
      const oz = THREE.MathUtils.clamp(-26.85 + Math.cos(orbitAngle.current) * r * cosE, -32.6, -20.4);
      desiredPos.current.set(ox, oy, oz);
      desiredLookAt.current.set(0, 2.22, -26.95);
      targetFov = 68; // Wide-angle architectural lens to view the entire sanctuary chamber
    } else {
      const rail = sampleZoneRail(zone, currentProgress.current);
      currentLateralYaw.current = THREE.MathUtils.damp(
        currentLateralYaw.current,
        targetLateralYaw.current,
        6.5,
        delta
      );
      currentPitch.current = THREE.MathUtils.damp(
        currentPitch.current,
        targetPitch.current,
        6.5,
        delta
      );

      const railSpeed = Math.abs(currentProgress.current - prevProgress) / Math.max(delta, 0.001);
      const bobIntensity = THREE.MathUtils.clamp(railSpeed * 0.45, 0, 1);
      bobPhase.current += delta * (4.2 + bobIntensity * 6.8);

      // Subtle dynamic FOV kick when advancing rapidly through corridors
      targetFov = 56 + bobIntensity * 3.2;

      const bobSin = Math.sin(bobPhase.current);
      if (bobIntensity > 0.14 && prevBobSin.current > -0.75 && bobSin <= -0.75) {
        soundEngine.playFootstep(zone);
      }
      prevBobSin.current = bobSin;

      const bobY = bobSin * 0.026 * bobIntensity;
      const bobX = Math.cos(bobPhase.current * 0.5) * 0.012 * bobIntensity;

      const parallaxYaw = -smoothPointer.current.x * 0.14;
      const totalPitch = THREE.MathUtils.clamp(
        currentPitch.current - smoothPointer.current.y * 0.07 + recoilPitch,
        -1.28,
        1.32
      );
      const totalYaw = rail.baseYaw + currentLateralYaw.current + parallaxYaw;

      desiredPos.current.set(
        rail.pos[0] + bobX + smoothPointer.current.x * 0.04 + rumbleX,
        rail.pos[1] + bobY - smoothPointer.current.y * 0.02 + rumbleY,
        rail.pos[2]
      );

      forwardVec.current.set(
        -Math.sin(totalYaw) * Math.cos(totalPitch),
        Math.sin(totalPitch),
        -Math.cos(totalYaw) * Math.cos(totalPitch)
      );
      desiredLookAt.current.copy(desiredPos.current).addScaledVector(forwardVec.current, 8);
    }

    const dampLambda = selectedArtwork || inspectingCore ? 6.0 : 5.2;
    currentPos.current.x = THREE.MathUtils.damp(currentPos.current.x, desiredPos.current.x, dampLambda, delta);
    currentPos.current.y = THREE.MathUtils.damp(currentPos.current.y, desiredPos.current.y, dampLambda, delta);
    currentPos.current.z = THREE.MathUtils.damp(currentPos.current.z, desiredPos.current.z, dampLambda, delta);

    currentLookAt.current.x = THREE.MathUtils.damp(
      currentLookAt.current.x,
      desiredLookAt.current.x,
      dampLambda + 1.2,
      delta
    );
    currentLookAt.current.y = THREE.MathUtils.damp(
      currentLookAt.current.y,
      desiredLookAt.current.y,
      dampLambda + 1.2,
      delta
    );
    currentLookAt.current.z = THREE.MathUtils.damp(
      currentLookAt.current.z,
      desiredLookAt.current.z,
      dampLambda + 1.2,
      delta
    );

    if (portalWarpStrength.current > 0.005) {
      portalWarpStrength.current = THREE.MathUtils.damp(portalWarpStrength.current, 0, 3.8, delta);
      targetFov += portalWarpStrength.current * 24;
    }

    camera.position.copy(currentPos.current);
    camera.lookAt(currentLookAt.current);

    if (camera instanceof THREE.PerspectiveCamera) {
      const nextFov = THREE.MathUtils.damp(camera.fov, targetFov, 7.5, delta);
      if (Math.abs(nextFov - camera.fov) > 0.015) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
    }

    // 6. Throttled telemetry (~16Hz)
    const elapsed = state.clock.elapsedTime;
    if (elapsed - lastTelemetryTime.current > 0.06) {
      lastTelemetryTime.current = elapsed;
      const lookDirX = currentLookAt.current.x - currentPos.current.x;
      const lookDirZ = currentLookAt.current.z - currentPos.current.z;
      const liveYaw = Math.atan2(-lookDirX, -lookDirZ);

      onTelemetry({
        x: currentPos.current.x,
        z: currentPos.current.z,
        yaw: liveYaw,
        progress: currentProgress.current,
        zone,
      });
    }
  });

  return null;
}
