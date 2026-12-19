import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { GameDifficulty, GameStateSnapshot, PowerUpKind, ZoneId } from '../../../types/scene';
import { soundEngine } from '../../../audio/soundEngine';
import { WeaponModel } from './WeaponModel';

export interface GameControlHandle {
  fireFromReticle: () => void;
  restartGame: () => void;
}

interface GameArenaProps {
  active: boolean;
  practiceMode?: boolean;
  difficulty: GameDifficulty;
  zone: ZoneId;
  gameControlRef: React.MutableRefObject<GameControlHandle | null>;
  onStateChange: (snapshot: GameStateSnapshot) => void;
  onPracticeProgress?: (hits: number) => void;
  onHitMarker: () => void;
  onDamageFlash: () => void;
  onRecoil: (intensity?: number) => void;
}

type EnemyKind = 'fast' | 'orbital' | 'armored' | 'boss';

interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  hp: number;
  maxHp: number;
  points: number;
  color: string;
  radius: number;
  speed: number;
  orbitAmpX: number;
  orbitAmpY: number;
  orbitFreq: number;
  phase: number;
  age: number;
  hitFlash: number;
  basePos: THREE.Vector3;
  worldPos: THREE.Vector3;
  spinSpeed: [number, number, number];
}

interface PowerUpEntity {
  id: number;
  kind: PowerUpKind;
  color: string;
  age: number;
  maxAge: number;
  basePos: THREE.Vector3;
  worldPos: THREE.Vector3;
  phase: number;
}

interface PooledShard {
  active: boolean;
  age: number;
  duration: number;
  heavy: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: [number, number, number];
  color: THREE.Color;
}

interface PooledRing {
  active: boolean;
  age: number;
  duration: number;
  maxScale: number;
  pos: THREE.Vector3;
  color: THREE.Color;
}

interface PooledTracer {
  active: boolean;
  age: number;
  duration: number;
  thick: boolean;
  start: THREE.Vector3;
  end: THREE.Vector3;
  color: THREE.Color;
}

const HIGHSCORE_KEY = 'zektor_defense_highscore_v1';
const MAX_SHIELD = 3;
const MAX_SHARDS = 160;
const MAX_RINGS = 10;
const MAX_TRACERS = 8;

function readHighScore(): number {
  try {
    return Number(localStorage.getItem(HIGHSCORE_KEY) || '0') || 0;
  } catch {
    return 0;
  }
}

function writeHighScore(score: number): void {
  try {
    localStorage.setItem(HIGHSCORE_KEY, String(score));
  } catch {
    /* ignore */
  }
}

// Shared static geometries (zero runtime GPU buffer allocation)
const OCT_GEO = new THREE.OctahedronGeometry(0.46, 0);
const ICO_GEO = new THREE.IcosahedronGeometry(0.48, 0);
const DOD_GEO = new THREE.DodecahedronGeometry(0.6, 0);
const BOSS_OUTER_GEO = new THREE.BoxGeometry(1.18, 1.18, 1.18);
const BOSS_CORE_GEO = new THREE.OctahedronGeometry(0.65, 0);
const POWERUP_GEO = new THREE.OctahedronGeometry(0.38, 0);
const SHARD_GEO = new THREE.TetrahedronGeometry(0.145, 0);
const RING_GEO = new THREE.TorusGeometry(0.46, 0.048, 10, 32);
const BEAM_GEO = new THREE.CylinderGeometry(0.022, 0.036, 1, 6, 1, true);
const UP_AXIS = new THREE.Vector3(0, 1, 0);

/* ============================================================================
 * EnemyMesh — Smooth 60fps ref-driven polyhedral sentinel (includes Boss)
 * ========================================================================== */
function EnemyMesh({
  enemy,
  onDirectShoot,
}: {
  enemy: EnemyEntity;
  onDirectShoot: (enemy: EnemyEntity) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const bossShellRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  const isBoss = enemy.kind === 'boss';
  const geo =
    enemy.kind === 'fast'
      ? OCT_GEO
      : enemy.kind === 'orbital'
        ? ICO_GEO
        : enemy.kind === 'armored'
          ? DOD_GEO
          : BOSS_CORE_GEO;

  const baseColor = useMemo(() => new THREE.Color(enemy.color), [enemy.color]);
  const whiteColor = useMemo(() => new THREE.Color('#ffffff'), []);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (groupRef.current) {
      groupRef.current.position.copy(enemy.worldPos);
    }
    if (coreRef.current) {
      coreRef.current.rotation.x += enemy.spinSpeed[0] * delta;
      coreRef.current.rotation.y += enemy.spinSpeed[1] * delta;
      coreRef.current.rotation.z += enemy.spinSpeed[2] * delta;
    }
    if (bossShellRef.current) {
      bossShellRef.current.rotation.x -= delta * 0.9;
      bossShellRef.current.rotation.y -= delta * 1.1;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * (isBoss ? 1.9 : 2.6);
      ringRef.current.rotation.x += delta * 1.4;
    }
    if (matRef.current) {
      if (enemy.hitFlash > 0) {
        enemy.hitFlash = Math.max(0, enemy.hitFlash - delta * 6.5);
      }
      matRef.current.emissive.copy(baseColor).lerp(whiteColor, enemy.hitFlash);
      const pulse = 1.4 + Math.sin(enemy.age * (isBoss ? 5 : 7)) * 0.35;
      matRef.current.emissiveIntensity = pulse + enemy.hitFlash * 2.8;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onDirectShoot(enemy);
  };

  return (
    <group ref={groupRef} position={enemy.worldPos}>
      {/* Main spinning geometric body */}
      <mesh ref={coreRef} geometry={geo} onClick={handleClick}>
        <meshStandardMaterial
          ref={matRef}
          color="#16181f"
          emissive={enemy.color}
          emissiveIntensity={1.55}
          metalness={0.82}
          roughness={0.2}
          toneMapped={false}
        />
      </mesh>

      {/* Boss Hypercube wireframe outer cage */}
      {isBoss && (
        <mesh ref={bossShellRef} geometry={BOSS_OUTER_GEO} onClick={handleClick}>
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#fbbf24"
            emissiveIntensity={1.3}
            wireframe
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Outer orbiting ring */}
      <mesh
        ref={ringRef}
        scale={isBoss ? 2.45 : enemy.kind === 'armored' ? 1.55 : 1.15}
        geometry={RING_GEO}
      >
        <meshBasicMaterial
          color={
            isBoss
              ? '#fbbf24'
              : enemy.kind === 'armored' && enemy.hp > 1
                ? '#fbbf24'
                : enemy.color
          }
          transparent
          opacity={isBoss || enemy.kind === 'armored' ? 0.85 : 0.45}
          toneMapped={false}
        />
      </mesh>

      {/* Generous invisible hitbox for effortless mobile tapping */}
      <mesh onClick={handleClick}>
        <sphereGeometry args={[enemy.radius * 1.55, 10, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ============================================================================
 * PowerUpOrb — Shootable floating collectible (Slow-Mo / Shield / Overcharge)
 * ========================================================================== */
function PowerUpOrb({
  item,
  onShoot,
}: {
  item: PowerUpEntity;
  onShoot: (item: PowerUpEntity) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (groupRef.current) {
      groupRef.current.position.copy(item.worldPos);
    }
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 3.4;
      meshRef.current.rotation.z += delta * 1.8;
    }
    if (haloRef.current) {
      haloRef.current.rotation.x -= delta * 2.8;
      haloRef.current.rotation.y += delta * 2.2;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onShoot(item);
  };

  return (
    <group ref={groupRef} position={item.worldPos}>
      <mesh ref={meshRef} geometry={POWERUP_GEO} onClick={handleClick}>
        <meshStandardMaterial
          color="#ffffff"
          emissive={item.color}
          emissiveIntensity={2.3}
          metalness={0.5}
          roughness={0.15}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={haloRef} scale={1.15} geometry={RING_GEO}>
        <meshBasicMaterial color={item.color} transparent opacity={0.85} toneMapped={false} />
      </mesh>
      <mesh onClick={handleClick}>
        <sphereGeometry args={[0.75, 10, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ============================================================================
 * GameArena 2.0 — InstancedMesh Shard Pool, Fixed VFX Pools, Power-Ups & Boss
 * ========================================================================== */
export function GameArena({
  active,
  practiceMode = false,
  difficulty,
  zone,
  gameControlRef,
  onStateChange,
  onPracticeProgress,
  onHitMarker,
  onDamageFlash,
  onRecoil,
}: GameArenaProps) {
  const { camera, gl, size } = useThree();
  const practiceHitsRef = useRef(0);

  const nextId = useRef(1);
  const lastDirectShotTime = useRef(0);
  const enemiesRef = useRef<EnemyEntity[]>([]);
  const powerUpsRef = useRef<PowerUpEntity[]>([]);

  // WeaponModel shared refs (zero React re-renders!)
  const weaponRecoilRef = useRef(0);
  const muzzleFlashRef = useRef(0);
  const activePowerUpRef = useRef<'slowmo' | 'overcharge' | null>(null);
  const powerUpTimerRef = useRef(0);

  // Banner timer
  const bannerTimerRef = useRef(0);
  const bossWaveSpawnedRef = useRef(0);

  // Only enemies & powerups trigger lightweight React list updates on spawn/death
  const [renderVersion, setRenderVersion] = useState(0);
  const bumpRender = useCallback(() => setRenderVersion((v) => v + 1), []);

  // ---- PRE-ALLOCATED ZERO-RE-RENDER VFX POOLS ----
  const shardInstRef = useRef<THREE.InstancedMesh>(null);
  const shardPool = useRef<PooledShard[]>(
    Array.from({ length: MAX_SHARDS }, () => ({
      active: false,
      age: 0,
      duration: 0.6,
      heavy: false,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      rot: new THREE.Euler(),
      rotVel: [0, 0, 0],
      color: new THREE.Color('#ffffff'),
    }))
  );
  const shardCursor = useRef(0);

  const ringMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const ringMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const ringPool = useRef<PooledRing[]>(
    Array.from({ length: MAX_RINGS }, () => ({
      active: false,
      age: 0,
      duration: 0.42,
      maxScale: 2.5,
      pos: new THREE.Vector3(),
      color: new THREE.Color('#ff6a2b'),
    }))
  );
  const ringCursor = useRef(0);

  const tracerMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const tracerMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const tracerPool = useRef<PooledTracer[]>(
    Array.from({ length: MAX_TRACERS }, () => ({
      active: false,
      age: 0,
      duration: 0.14,
      thick: false,
      start: new THREE.Vector3(),
      end: new THREE.Vector3(),
      color: new THREE.Color('#ff6a2b'),
    }))
  );
  const tracerCursor = useRef(0);

  const statsRef = useRef<GameStateSnapshot>({
    active: false,
    gameOver: false,
    wave: 1,
    score: 0,
    highScore: readHighScore(),
    combo: 0,
    shield: MAX_SHIELD,
    maxShield: MAX_SHIELD,
    kills: 0,
    targetLocked: false,
    bossHp: 0,
    bossMaxHp: 0,
    activePowerUp: null,
    powerUpTimeLeft: 0,
    bannerText: null,
    bannerAccent: '#fbbf24',
  });

  const spawnTimer = useRef(0.4);
  const powerUpSpawnTimer = useRef(9.5);
  const lastUiSync = useRef(0);

  // Reusable scratch objects (zero per-frame heap allocations!)
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const camForward = useMemo(() => new THREE.Vector3(), []);
  const camRight = useMemo(() => new THREE.Vector3(), []);
  const camUp = useMemo(() => new THREE.Vector3(), []);
  const forwardXZ = useMemo(() => new THREE.Vector3(), []);
  const rightXZ = useMemo(() => new THREE.Vector3(), []);
  const tempVec = useMemo(() => new THREE.Vector3(), []);
  const tempVecB = useMemo(() => new THREE.Vector3(), []);
  const tempQuat = useMemo(() => new THREE.Quaternion(), []);
  const projVec = useMemo(() => new THREE.Vector3(), []);
  const whiteCol = useMemo(() => new THREE.Color('#ffffff'), []);

  // Zero-out InstancedMesh matrices on initial mount so no stray shard renders at origin
  useEffect(() => {
    const inst = shardInstRef.current;
    if (!inst) return;
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    for (let i = 0; i < MAX_SHARDS; i++) {
      inst.setMatrixAt(i, dummy.matrix);
      inst.setColorAt(i, whiteCol);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }, [active, dummy, whiteCol]);

  const publishStats = useCallback(() => {
    onStateChange({ ...statsRef.current });
  }, [onStateChange]);

  const showBanner = useCallback(
    (text: string, accent: string, duration = 2.1) => {
      statsRef.current.bannerText = text;
      statsRef.current.bannerAccent = accent;
      bannerTimerRef.current = duration;
      publishStats();
    },
    [publishStats]
  );

  // Spawn pooled InstancedMesh shards + pooled shockwave ring (ZERO React re-renders!)
  const spawnExplosion = useCallback(
    (origin: THREE.Vector3, hexColor: string, heavy: boolean) => {
      const count = heavy ? 18 : 11;
      for (let i = 0; i < count; i++) {
        const idx = shardCursor.current;
        shardCursor.current = (idx + 1) % MAX_SHARDS;
        const s = shardPool.current[idx];

        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = (heavy ? 4.2 : 3.1) + Math.random() * 3.0;

        s.active = true;
        s.age = 0;
        s.duration = heavy ? 0.78 : 0.56;
        s.heavy = heavy;
        s.pos.copy(origin);
        s.vel.set(
          Math.sin(phi) * Math.cos(theta) * speed,
          (Math.cos(phi) * 0.8 + 0.35) * speed,
          Math.sin(phi) * Math.sin(theta) * speed
        );
        s.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        s.rotVel = [
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
        ];
        s.color.set(i % 3 === 0 ? '#ffffff' : hexColor);
      }

      const rIdx = ringCursor.current;
      ringCursor.current = (rIdx + 1) % MAX_RINGS;
      const ring = ringPool.current[rIdx];
      ring.active = true;
      ring.age = 0;
      ring.duration = heavy ? 0.52 : 0.38;
      ring.maxScale = heavy ? 3.8 : 2.3;
      ring.pos.copy(origin);
      ring.color.set(hexColor);
    },
    []
  );

  // Spawn pooled plasma tracer beam from the 3D weapon muzzle (ZERO React re-renders!)
  const spawnTracer = useCallback(
    (endPoint: THREE.Vector3, hexColor: string, thick = false) => {
      camera.getWorldDirection(camForward);
      camRight.crossVectors(camForward, camera.up).normalize();
      camUp.crossVectors(camRight, camForward).normalize();

      const tIdx = tracerCursor.current;
      tracerCursor.current = (tIdx + 1) % MAX_TRACERS;
      const tr = tracerPool.current[tIdx];

      tr.active = true;
      tr.age = 0;
      tr.duration = thick ? 0.19 : 0.14;
      tr.thick = thick;
      tr.start
        .copy(camera.position)
        .addScaledVector(camRight, 0.25)
        .addScaledVector(camUp, -0.21)
        .addScaledVector(camForward, 0.72);
      tr.end.copy(endPoint);
      tr.color.set(hexColor);

      weaponRecoilRef.current = Math.min(1.4, weaponRecoilRef.current + (thick ? 1.15 : 0.85));
      muzzleFlashRef.current = 1.0;
    },
    [camera, camForward, camRight, camUp]
  );

  const destroyEnemy = useCallback(
    (enemy: EnemyEntity, fromChain = false) => {
      const isBoss = enemy.kind === 'boss';
      const heavy = enemy.kind === 'armored' || isBoss;

      if (!fromChain) {
        soundEngine.playExplosion(heavy);
      }
      spawnExplosion(enemy.worldPos, enemy.color, heavy);
      if (isBoss) {
        // Multi-burst dramatic boss collapse
        tempVec.copy(enemy.worldPos).add(new THREE.Vector3(0.55, 0.35, 0));
        spawnExplosion(tempVec, '#fbbf24', true);
        tempVec.copy(enemy.worldPos).add(new THREE.Vector3(-0.55, -0.25, 0.3));
        spawnExplosion(tempVec, '#ffffff', true);
        onRecoil(1.45);
      }

      enemiesRef.current = enemiesRef.current.filter((e) => e.id !== enemy.id);

      if (practiceMode) {
        practiceHitsRef.current += 1;
        onPracticeProgress?.(practiceHitsRef.current);
        return;
      }

      const s = statsRef.current;
      s.combo += 1;
      s.kills += 1;
      const mult = Math.min(5, 1 + Math.floor((s.combo - 1) / 3));
      s.score += enemy.points * mult;

      if (isBoss) {
        s.bossHp = 0;
        s.bossMaxHp = 0;
        showBanner(`JEFE DESTRUIDO +${enemy.points * mult}`, '#fbbf24', 2.4);
      }

      const nextWave = 1 + Math.floor(s.kills / 7);
      if (nextWave > s.wave) {
        s.wave = nextWave;
        showBanner(`OLEADA ${String(nextWave).padStart(2, '0')}`, '#ff6a2b', 2.0);
      }

      if (s.score > s.highScore) {
        s.highScore = s.score;
        writeHighScore(s.highScore);
      }
    },
    [onRecoil, showBanner, spawnExplosion, tempVec]
  );

  const damageEnemy = useCallback(
    (enemy: EnemyEntity) => {
      if (statsRef.current.gameOver) return;

      const overcharged = activePowerUpRef.current === 'overcharge';
      const beamColor = overcharged ? '#38bdf8' : enemy.color;
      spawnTracer(enemy.worldPos, beamColor, overcharged);
      soundEngine.playLaserShot(overcharged);
      onRecoil(overcharged ? 1.15 : 0.85);
      onHitMarker();

      const dmg = overcharged ? 2 : 1;
      enemy.hp -= dmg;

      if (enemy.kind === 'boss') {
        statsRef.current.bossHp = Math.max(0, enemy.hp);
      }

      if (enemy.hp <= 0) {
        const deathPos = enemy.worldPos.clone();
        destroyEnemy(enemy, false);

        // Overcharge chain explosion: detonate nearby enemies within 3.4m!
        if (overcharged) {
          const nearby = enemiesRef.current.filter(
            (other) => other.worldPos.distanceTo(deathPos) < 3.4
          );
          for (const other of nearby) {
            other.hp -= 2;
            if (other.kind === 'boss') {
              statsRef.current.bossHp = Math.max(0, other.hp);
            }
            if (other.hp <= 0) {
              destroyEnemy(other, true);
            } else {
              other.hitFlash = 1.0;
              spawnExplosion(other.worldPos, '#38bdf8', false);
            }
          }
        }

        publishStats();
        bumpRender();
      } else {
        enemy.hitFlash = 1.0;
        soundEngine.playArmorHit();
        spawnExplosion(enemy.worldPos, '#fbbf24', false);
        publishStats();
      }
    },
    [bumpRender, destroyEnemy, onHitMarker, onRecoil, publishStats, spawnExplosion, spawnTracer]
  );

  const collectPowerUp = useCallback(
    (item: PowerUpEntity) => {
      if (statsRef.current.gameOver) return;

      spawnTracer(item.worldPos, item.color, true);
      soundEngine.playLaserShot(false);
      soundEngine.playPowerUp(item.kind);
      spawnExplosion(item.worldPos, item.color, false);
      onRecoil(0.65);
      onHitMarker();

      powerUpsRef.current = powerUpsRef.current.filter((p) => p.id !== item.id);

      if (item.kind === 'shield') {
        statsRef.current.shield = Math.min(MAX_SHIELD, statsRef.current.shield + 1);
        showBanner('+1 ESCUDO RESTAURADO', '#34d399', 2.0);
      } else if (item.kind === 'slowmo') {
        activePowerUpRef.current = 'slowmo';
        powerUpTimerRef.current = 4.8;
        statsRef.current.activePowerUp = 'slowmo';
        statsRef.current.powerUpTimeLeft = 4.8;
        showBanner('CÁMARA LENTA ACTIVA', '#fbbf24', 2.0);
      } else {
        activePowerUpRef.current = 'overcharge';
        powerUpTimerRef.current = 6.2;
        statsRef.current.activePowerUp = 'overcharge';
        statsRef.current.powerUpTimeLeft = 6.2;
        showBanner('SOBRECARGA // CADENA', '#38bdf8', 2.0);
      }

      publishStats();
      bumpRender();
    },
    [bumpRender, onHitMarker, onRecoil, publishStats, showBanner, spawnExplosion, spawnTracer]
  );

  // Aspect-ratio corrected circular reticle distance for equal precision on portrait phones & desktop
  const getReticleDist = useCallback(
    (worldPos: THREE.Vector3): number => {
      projVec.copy(worldPos).project(camera);
      if (projVec.z > 1) return 999;
      const aspect = Math.max(0.5, size.width / Math.max(1, size.height));
      const rx = aspect < 1 ? projVec.x * aspect : projVec.x;
      const ry = aspect < 1 ? projVec.y : projVec.y / aspect;
      return Math.hypot(rx, ry);
    },
    [camera, projVec, size.height, size.width]
  );

  const fireFromReticle = useCallback(() => {
    if (!active || statsRef.current.gameOver) return;

    const coneRadius = 0.2;

    // Check Power-Up orbs first if aimed right at one
    let bestPower: PowerUpEntity | null = null;
    let bestPowerDist = coneRadius;
    for (const orb of powerUpsRef.current) {
      const d = getReticleDist(orb.worldPos);
      if (d < bestPowerDist) {
        bestPowerDist = d;
        bestPower = orb;
      }
    }

    let bestEnemy: EnemyEntity | null = null;
    let bestEnemyDist = coneRadius;
    for (const enemy of enemiesRef.current) {
      const d = getReticleDist(enemy.worldPos);
      if (d < bestEnemyDist) {
        bestEnemyDist = d;
        bestEnemy = enemy;
      }
    }

    if (bestPower && (!bestEnemy || bestPowerDist < bestEnemyDist)) {
      collectPowerUp(bestPower);
      return;
    }

    if (bestEnemy) {
      damageEnemy(bestEnemy);
    } else {
      const overcharged = activePowerUpRef.current === 'overcharge';
      camera.getWorldDirection(camForward);
      tempVec.copy(camera.position).addScaledVector(camForward, 18);
      spawnTracer(tempVec, overcharged ? '#38bdf8' : '#ff6a2b', overcharged);
      soundEngine.playLaserShot(overcharged);
      onRecoil(0.7);
    }
  }, [active, camera, camForward, collectPowerUp, damageEnemy, getReticleDist, onRecoil, spawnTracer, tempVec]);

  const restartGame = useCallback(() => {
    enemiesRef.current = [];
    powerUpsRef.current = [];
    shardPool.current.forEach((s) => {
      s.active = false;
    });
    ringPool.current.forEach((r) => {
      r.active = false;
    });
    tracerPool.current.forEach((t) => {
      t.active = false;
    });

    activePowerUpRef.current = null;
    powerUpTimerRef.current = 0;
    bossWaveSpawnedRef.current = 0;
    practiceHitsRef.current = 0;
    spawnTimer.current = 0.35;
    powerUpSpawnTimer.current = 8.5;

    statsRef.current = {
      active: true,
      gameOver: false,
      wave: 1,
      score: 0,
      highScore: readHighScore(),
      combo: 0,
      shield: MAX_SHIELD,
      maxShield: MAX_SHIELD,
      kills: 0,
      targetLocked: false,
      bossHp: 0,
      bossMaxHp: 0,
      activePowerUp: null,
      powerUpTimeLeft: 0,
      bannerText: practiceMode ? 'PRÁCTICA SEGURA // SIN DAÑO' : 'OLEADA 01 // DEFENSA ACTIVA',
      bannerAccent: practiceMode ? '#38bdf8' : '#ff6a2b',
    };
    bannerTimerRef.current = 2.0;

    // Spawn 3 calm holographic practice targets right ahead when in Training Practice Mode
    if (practiceMode) {
      camera.getWorldDirection(camForward);
      forwardXZ.set(camForward.x, 0, camForward.z);
      if (forwardXZ.lengthSq() < 0.001) forwardXZ.set(0, 0, -1);
      else forwardXZ.normalize();
      rightXZ.set(-forwardXZ.z, 0, forwardXZ.x);

      const offsets: { lat: number; dist: number; y: number; color: string; kind: EnemyKind }[] = [
        { lat: -1.45, dist: 7.4, y: 1.85, color: '#00e5ff', kind: 'orbital' },
        { lat: 0, dist: 8.6, y: 2.05, color: '#ff4d2e', kind: 'fast' },
        { lat: 1.45, dist: 7.4, y: 1.85, color: '#c084fc', kind: 'fast' },
      ];

      offsets.forEach((o, idx) => {
        const pos = new THREE.Vector3()
          .copy(camera.position)
          .addScaledVector(forwardXZ, o.dist)
          .addScaledVector(rightXZ, o.lat);
        pos.y = o.y;

        enemiesRef.current.push({
          id: nextId.current++,
          kind: o.kind,
          hp: 1,
          maxHp: 1,
          points: 100,
          color: o.color,
          radius: 0.56,
          speed: 0, // Safe hover — never crashes into player!
          orbitAmpX: 0.32,
          orbitAmpY: 0.2,
          orbitFreq: 1.8,
          phase: idx * 2.1,
          age: 0,
          hitFlash: 0,
          basePos: pos.clone(),
          worldPos: pos.clone(),
          spinSpeed: [1.5, 2.0, 0.9],
        });
      });

      // Spawn 1 glowing Overcharge Power-Up orb slightly above center for training
      const orbPos = new THREE.Vector3()
        .copy(camera.position)
        .addScaledVector(forwardXZ, 6.8);
      orbPos.y = 2.65;
      powerUpsRef.current.push({
        id: nextId.current++,
        kind: 'overcharge',
        color: '#38bdf8',
        age: 0,
        maxAge: 90,
        basePos: orbPos.clone(),
        worldPos: orbPos.clone(),
        phase: 0,
      });
    }

    publishStats();
    bumpRender();
  }, [bumpRender, camera, camForward, forwardXZ, practiceMode, publishStats, rightXZ]);

  useEffect(() => {
    if (active) {
      restartGame();
    } else {
      enemiesRef.current = [];
      powerUpsRef.current = [];
      activePowerUpRef.current = null;
      powerUpTimerRef.current = 0;
      statsRef.current = {
        ...statsRef.current,
        active: false,
        targetLocked: false,
        bossHp: 0,
        bossMaxHp: 0,
        activePowerUp: null,
        powerUpTimeLeft: 0,
        bannerText: null,
      };
      publishStats();
      bumpRender();
    }
  }, [active, practiceMode, bumpRender, publishStats, restartGame]);

  const handleDirectTapEnemy = useCallback(
    (enemy: EnemyEntity) => {
      lastDirectShotTime.current = performance.now();
      damageEnemy(enemy);
    },
    [damageEnemy]
  );

  const handleDirectTapPowerUp = useCallback(
    (orb: PowerUpEntity) => {
      lastDirectShotTime.current = performance.now();
      collectPowerUp(orb);
    },
    [collectPowerUp]
  );

  // Fire from crosshair on any non-drag canvas click/tap
  useEffect(() => {
    if (!active) return;
    const dom = gl.domElement;
    const onCanvasClick = () => {
      if (performance.now() - lastDirectShotTime.current < 80) return;
      fireFromReticle();
    };
    dom.addEventListener('click', onCanvasClick);
    return () => dom.removeEventListener('click', onCanvasClick);
  }, [active, fireFromReticle, gl]);

  useEffect(() => {
    gameControlRef.current = {
      fireFromReticle,
      restartGame,
    };
    return () => {
      gameControlRef.current = null;
    };
  }, [fireFromReticle, gameControlRef, restartGame]);

  const computeSpawnOrigin = useCallback(
    (minDist: number, maxDist: number, lateralFactor = 1): THREE.Vector3 => {
      camera.getWorldDirection(camForward);
      forwardXZ.set(camForward.x, 0, camForward.z);
      if (forwardXZ.lengthSq() < 0.001) forwardXZ.set(0, 0, -1);
      else forwardXZ.normalize();
      rightXZ.set(-forwardXZ.z, 0, forwardXZ.x);

      const isNarrow = zone === 'branchA' || zone === 'branchB';
      const lateralSpread = (isNarrow ? 1.45 : 2.65) * lateralFactor;
      const dist = minDist + Math.random() * (maxDist - minDist);
      const lateral = (Math.random() - 0.5) * 2 * lateralSpread;
      const height = 1.3 + Math.random() * 1.45;

      const origin = new THREE.Vector3()
        .copy(camera.position)
        .addScaledVector(forwardXZ, dist)
        .addScaledVector(rightXZ, lateral);
      origin.y = height;
      return origin;
    },
    [camera, camForward, forwardXZ, rightXZ, zone]
  );

  const spawnBoss = useCallback(
    (wave: number) => {
      const origin = computeSpawnOrigin(14.5, 16.0, 0.35);
      origin.y = 2.15;
      const diffMult = difficulty === 'easy' ? 0.78 : difficulty === 'hard' ? 1.25 : 1.0;
      const maxHp = Math.max(5, Math.round((7 + wave) * diffMult));

      enemiesRef.current.push({
        id: nextId.current++,
        kind: 'boss',
        hp: maxHp,
        maxHp,
        points: 1000,
        color: '#f43f5e',
        radius: 1.05,
        speed: (1.05 + Math.min(0.6, wave * 0.06)) * diffMult,
        orbitAmpX: 1.15,
        orbitAmpY: 0.32,
        orbitFreq: 1.15,
        phase: 0,
        age: 0,
        hitFlash: 0,
        basePos: origin.clone(),
        worldPos: origin.clone(),
        spinSpeed: [0.9, 1.35, 0.6],
      });

      statsRef.current.bossHp = maxHp;
      statsRef.current.bossMaxHp = maxHp;
      soundEngine.playBossAlert();
      showBanner(`⚠ JEFE GEOMÉTRICO // OLEADA ${String(wave).padStart(2, '0')}`, '#f43f5e', 2.6);
      bumpRender();
    },
    [bumpRender, computeSpawnOrigin, difficulty, showBanner]
  );

  const spawnPowerUp = useCallback(() => {
    if (powerUpsRef.current.length >= 1) return;
    const needShield = statsRef.current.shield < MAX_SHIELD;
    const roll = Math.random();
    let kind: PowerUpKind = 'overcharge';
    if (needShield && roll < 0.42) kind = 'shield';
    else if (roll < 0.72) kind = 'slowmo';

    const colors: Record<PowerUpKind, string> = {
      slowmo: '#fbbf24',
      shield: '#34d399',
      overcharge: '#38bdf8',
    };

    const origin = computeSpawnOrigin(10.0, 12.5, 0.9);
    powerUpsRef.current.push({
      id: nextId.current++,
      kind,
      color: colors[kind],
      age: 0,
      maxAge: 8.5,
      basePos: origin.clone(),
      worldPos: origin.clone(),
      phase: Math.random() * Math.PI * 2,
    });
    bumpRender();
  }, [bumpRender, computeSpawnOrigin]);

  const spawnEnemy = useCallback(() => {
    const wave = statsRef.current.wave;
    const roll = Math.random();
    let kind: EnemyKind = 'fast';
    if (wave >= 2 && roll > 0.72) kind = 'armored';
    else if (roll > 0.42) kind = 'orbital';

    const origin = computeSpawnOrigin(11.5, 15.5, 1);
    const isNarrow = zone === 'branchA' || zone === 'branchB';
    const diffMult = difficulty === 'easy' ? 0.72 : difficulty === 'hard' ? 1.28 : 1.0;
    const waveSpeedBoost = (1 + Math.min(0.85, (wave - 1) * 0.14)) * diffMult;

    const presets = {
      fast: {
        hp: 1,
        pts: 100,
        color: '#ff4d2e',
        r: 0.48,
        spd: 2.85 * waveSpeedBoost,
        ampX: 0.42,
        ampY: 0.22,
        freq: 2.6,
      },
      orbital: {
        hp: 1,
        pts: 150,
        color: '#00e5ff',
        r: 0.5,
        spd: 2.35 * waveSpeedBoost,
        ampX: isNarrow ? 0.8 : 1.25,
        ampY: 0.42,
        freq: 2.1,
      },
      armored: {
        hp: 2,
        pts: 300,
        color: '#c084fc',
        r: 0.62,
        spd: 1.85 * waveSpeedBoost,
        ampX: 0.5,
        ampY: 0.28,
        freq: 1.5,
      },
    };

    const p = presets[kind];
    enemiesRef.current.push({
      id: nextId.current++,
      kind,
      hp: p.hp,
      maxHp: p.hp,
      points: p.pts,
      color: p.color,
      radius: p.r,
      speed: p.spd,
      orbitAmpX: p.ampX,
      orbitAmpY: p.ampY,
      orbitFreq: p.freq,
      phase: Math.random() * Math.PI * 2,
      age: 0,
      hitFlash: 0,
      basePos: origin.clone(),
      worldPos: origin.clone(),
      spinSpeed: [
        (Math.random() > 0.5 ? 1 : -1) * (1.8 + Math.random() * 1.6),
        (Math.random() > 0.5 ? 1 : -1) * (2.2 + Math.random() * 1.8),
        (Math.random() - 0.5) * 1.6,
      ],
    });
    bumpRender();
  }, [bumpRender, computeSpawnOrigin, difficulty, zone]);

  // Main 60fps simulation + zero-allocation InstancedMesh & VFX Pool updates
  useFrame((state, rawDelta) => {
    if (!active) return;
    const delta = Math.min(rawDelta, 0.05);
    const enemyTimeScale = activePowerUpRef.current === 'slowmo' ? 0.32 : 1.0;
    const scaledDelta = delta * enemyTimeScale;
    let entityListMutated = false;

    // 1. Timers: Power-Up countdown & Event Banner
    if (powerUpTimerRef.current > 0) {
      powerUpTimerRef.current = Math.max(0, powerUpTimerRef.current - delta);
      statsRef.current.powerUpTimeLeft = powerUpTimerRef.current;
      if (powerUpTimerRef.current <= 0) {
        activePowerUpRef.current = null;
        statsRef.current.activePowerUp = null;
        publishStats();
      }
    }
    if (bannerTimerRef.current > 0) {
      bannerTimerRef.current -= delta;
      if (bannerTimerRef.current <= 0) {
        statsRef.current.bannerText = null;
        publishStats();
      }
    }

    // 2. Spawning (disabled during safe practiceMode — uses fixed 3 targets)
    if (!practiceMode && !statsRef.current.gameOver) {
      const wave = statsRef.current.wave;
      const hasBoss = enemiesRef.current.some((e) => e.kind === 'boss');
      if (wave % 3 === 0 && bossWaveSpawnedRef.current < wave && !hasBoss) {
        bossWaveSpawnedRef.current = wave;
        spawnBoss(wave);
      }

      const diffCapBonus = difficulty === 'hard' ? 2 : difficulty === 'easy' ? -1 : 0;
      const diffRateMult = difficulty === 'hard' ? 0.8 : difficulty === 'easy' ? 1.3 : 1.0;
      const maxConcurrent = Math.max(2, Math.min(8, 3 + wave + diffCapBonus));
      const interval = Math.max(0.58, (1.85 - (wave - 1) * 0.16) * diffRateMult);

      spawnTimer.current -= scaledDelta;
      if (spawnTimer.current <= 0 && enemiesRef.current.length < maxConcurrent) {
        spawnEnemy();
        spawnTimer.current = interval;
      }

      powerUpSpawnTimer.current -= delta;
      if (powerUpSpawnTimer.current <= 0) {
        spawnPowerUp();
        powerUpSpawnTimer.current = 11.5 + Math.random() * 4.5;
      }
    }

    // 3. Advance spinning enemies toward player
    const survivingEnemies: EnemyEntity[] = [];
    for (const enemy of enemiesRef.current) {
      enemy.age += scaledDelta;
      tempVec.subVectors(camera.position, enemy.basePos);
      const dist = tempVec.length();

      if (dist > 0.001) {
        tempVec.divideScalar(dist);
        enemy.basePos.addScaledVector(tempVec, enemy.speed * scaledDelta);
      }

      const weaveAtten = THREE.MathUtils.clamp((dist - 1.5) / 5.0, 0, 1);
      rightXZ.set(-tempVec.z, 0, tempVec.x).normalize();

      const offsetX =
        Math.sin(enemy.age * enemy.orbitFreq + enemy.phase) * enemy.orbitAmpX * weaveAtten;
      const offsetY =
        Math.cos(enemy.age * enemy.orbitFreq * 1.2 + enemy.phase) * enemy.orbitAmpY * weaveAtten;

      enemy.worldPos.copy(enemy.basePos);
      enemy.worldPos.addScaledVector(rightXZ, offsetX);
      enemy.worldPos.y = Math.max(0.9, Math.min(3.4, enemy.basePos.y + offsetY));

      const hitThreshold = enemy.kind === 'boss' ? 1.85 : 1.42;
      if (dist < hitThreshold && !statsRef.current.gameOver) {
        entityListMutated = true;
        soundEngine.playShieldHit();
        spawnExplosion(enemy.worldPos, '#f43f5e', true);
        onDamageFlash();
        onRecoil(1.45);

        const s = statsRef.current;
        s.shield = Math.max(0, s.shield - 1);
        s.combo = 0;
        if (enemy.kind === 'boss') {
          s.bossHp = 0;
          s.bossMaxHp = 0;
        }
        if (s.shield <= 0) s.gameOver = true;
        publishStats();
        continue;
      }

      survivingEnemies.push(enemy);
    }
    if (entityListMutated) enemiesRef.current = survivingEnemies;

    // 4. Advance floating Power-Up orbs gently
    if (powerUpsRef.current.length > 0) {
      const nextPowers: PowerUpEntity[] = [];
      for (const orb of powerUpsRef.current) {
        orb.age += delta;
        if (orb.age >= orb.maxAge) {
          entityListMutated = true;
          continue;
        }
        orb.worldPos.copy(orb.basePos);
        orb.worldPos.y = orb.basePos.y + Math.sin(orb.age * 2.5 + orb.phase) * 0.28;
        nextPowers.push(orb);
      }
      if (nextPowers.length !== powerUpsRef.current.length) {
        powerUpsRef.current = nextPowers;
      }
    }

    if (entityListMutated) bumpRender();

    // 5. Update Single-Draw-Call InstancedMesh Explosion Shards (ZERO React renders!)
    const inst = shardInstRef.current;
    if (inst) {
      let anyUpdated = false;
      for (let i = 0; i < MAX_SHARDS; i++) {
        const s = shardPool.current[i];
        if (!s.active) continue;
        anyUpdated = true;
        s.age += delta;
        if (s.age >= s.duration) {
          s.active = false;
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
          continue;
        }

        const t = s.age / s.duration;
        const drag = 1 - t * 0.45;
        dummy.position.set(
          s.pos.x + s.vel.x * s.age * drag,
          s.pos.y + s.vel.y * s.age * drag - 2.5 * s.age * s.age,
          s.pos.z + s.vel.z * s.age * drag
        );
        s.rot.x += s.rotVel[0] * delta;
        s.rot.y += s.rotVel[1] * delta;
        s.rot.z += s.rotVel[2] * delta;
        dummy.rotation.copy(s.rot);
        dummy.scale.setScalar(Math.max(0.001, (1 - t) * (s.heavy ? 1.4 : 1.0)));
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        inst.setColorAt(i, s.color);
      }
      if (anyUpdated) {
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      }
    }

    // 6. Update Pooled Shockwave Rings
    for (let i = 0; i < MAX_RINGS; i++) {
      const r = ringPool.current[i];
      const mesh = ringMeshRefs.current[i];
      const mat = ringMatRefs.current[i];
      if (!mesh || !mat) continue;

      if (!r.active) {
        mesh.visible = false;
        continue;
      }
      r.age += delta;
      if (r.age >= r.duration) {
        r.active = false;
        mesh.visible = false;
        continue;
      }
      const t = r.age / r.duration;
      mesh.visible = true;
      mesh.position.copy(r.pos);
      mesh.scale.setScalar(0.35 + t * r.maxScale);
      mesh.rotation.x += delta * 2.2;
      mesh.rotation.y += delta * 1.8;
      mat.color.copy(r.color);
      mat.opacity = Math.max(0, (1 - t) * 0.92);
    }

    // 7. Update Pooled Plasma Tracers
    for (let i = 0; i < MAX_TRACERS; i++) {
      const tr = tracerPool.current[i];
      const mesh = tracerMeshRefs.current[i];
      const mat = tracerMatRefs.current[i];
      if (!mesh || !mat) continue;

      if (!tr.active) {
        mesh.visible = false;
        continue;
      }
      tr.age += delta;
      if (tr.age >= tr.duration) {
        tr.active = false;
        mesh.visible = false;
        continue;
      }
      const t = tr.age / tr.duration;
      tempVec.subVectors(tr.end, tr.start);
      const len = Math.max(0.1, tempVec.length());
      tempVecB.addVectors(tr.start, tr.end).multiplyScalar(0.5);
      tempQuat.setFromUnitVectors(UP_AXIS, tempVec.divideScalar(len));

      mesh.visible = true;
      mesh.position.copy(tempVecB);
      mesh.quaternion.copy(tempQuat);
      const girth = tr.thick ? 1.85 : 1.0;
      mesh.scale.set(girth, len, girth);
      mat.color.copy(tr.color);
      mat.opacity = Math.max(0, 1 - t);
    }

    // 8. Sync target lock & Power-Up timer to HUD (~12Hz)
    const now = state.clock.elapsedTime;
    if (now - lastUiSync.current > 0.085) {
      lastUiSync.current = now;
      let locked = false;
      for (const enemy of enemiesRef.current) {
        if (getReticleDist(enemy.worldPos) < 0.2) {
          locked = true;
          break;
        }
      }
      if (!locked) {
        for (const orb of powerUpsRef.current) {
          if (getReticleDist(orb.worldPos) < 0.2) {
            locked = true;
            break;
          }
        }
      }
      if (locked !== statsRef.current.targetLocked || activePowerUpRef.current !== null) {
        statsRef.current.targetLocked = locked;
        publishStats();
      }
    }
  });

  if (!active) return null;

  void renderVersion;

  return (
    <group>
      {/* First-Person Minimalist 3D Geometric Plasma Weapon */}
      <WeaponModel
        recoilRef={weaponRecoilRef}
        muzzleFlashRef={muzzleFlashRef}
        powerUpRef={activePowerUpRef}
      />

      {/* Active Spinning Geometric Enemies & Wave Bosses */}
      {enemiesRef.current.map((enemy) => (
        <EnemyMesh key={enemy.id} enemy={enemy} onDirectShoot={handleDirectTapEnemy} />
      ))}

      {/* Active Shootable Power-Up Orbs */}
      {powerUpsRef.current.map((orb) => (
        <PowerUpOrb key={orb.id} item={orb} onShoot={handleDirectTapPowerUp} />
      ))}

      {/* Single-Draw-Call InstancedMesh Explosion Shard Pool */}
      <instancedMesh
        ref={shardInstRef}
        args={[SHARD_GEO, undefined, MAX_SHARDS]}
        frustumCulled={false}
      >
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>

      {/* Fixed Pooled Shockwave Rings */}
      {Array.from({ length: MAX_RINGS }).map((_, i) => (
        <mesh
          key={`ring-${i}`}
          ref={(el) => {
            ringMeshRefs.current[i] = el;
          }}
          geometry={RING_GEO}
          visible={false}
        >
          <meshBasicMaterial
            ref={(el) => {
              ringMatRefs.current[i] = el;
            }}
            color="#ff6a2b"
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Fixed Pooled Plasma Tracer Beams */}
      {Array.from({ length: MAX_TRACERS }).map((_, i) => (
        <mesh
          key={`tracer-${i}`}
          ref={(el) => {
            tracerMeshRefs.current[i] = el;
          }}
          geometry={BEAM_GEO}
          visible={false}
        >
          <meshBasicMaterial
            ref={(el) => {
              tracerMatRefs.current[i] = el;
            }}
            color="#ff6a2b"
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}
