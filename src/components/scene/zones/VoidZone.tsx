import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { HoverTarget, SiteIdentity } from '../../../types/scene';
import {
  getCloudTexture,
  getColumnEmblemTexture,
  getConcreteBumpTexture,
  getConcreteTexture,
  getVoidBrandTexture,
} from '../../../three/textures';
import { GuillotineDoor } from '../GuillotineDoor';
import { PyramidMonument } from '../details/PyramidMonument';

interface VoidZoneProps {
  identity: SiteIdentity;
  doorOpen: boolean;
  active: boolean;
  gameMode: boolean;
  skyFlashPulse: number;
  onDoorOpenPulse: () => void;
  onEnterHub: () => void;
  onShootSkyPyramid: () => void;
  onHoverChange: (target: HoverTarget | null) => void;
}

const SKY_CLOUDS: {
  pos: [number, number, number];
  scale: [number, number, number];
  speed: number;
  opacity: number;
  tint: string;
}[] = [
  { pos: [-11.5, 17.5, 1.0], scale: [18, 7.8, 1], speed: 0.24, opacity: 0.72, tint: '#cbd5e1' },
  { pos: [11.5, 18.2, 0.5], scale: [19, 8.2, 1], speed: -0.2, opacity: 0.7, tint: '#cbd5e1' },
  { pos: [0, 15.8, 4.2], scale: [20, 6.8, 1], speed: 0.16, opacity: 0.52, tint: '#e2e8f0' },
  { pos: [-7.5, 24.0, -3.5], scale: [22, 9.5, 1], speed: 0.18, opacity: 0.65, tint: '#94a3b8' },
  { pos: [8.5, 24.5, -4.0], scale: [22, 9.5, 1], speed: -0.15, opacity: 0.65, tint: '#94a3b8' },
  { pos: [0, 26.5, -6.0], scale: [28, 11.0, 1], speed: 0.12, opacity: 0.48, tint: '#cbd5e1' },
];

function CelestialVoidSky({
  active,
  gameMode,
  skyFlashPulse,
  onShootSkyPyramid,
}: {
  active: boolean;
  gameMode: boolean;
  skyFlashPulse: number;
  onShootSkyPyramid: () => void;
}) {
  const cloudTex = useMemo(() => getCloudTexture(), []);
  const cloudRefs = useRef<(THREE.Sprite | null)[]>([]);
  const flashSphereMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const flashLevelRef = useRef(0);
  const baseX = useMemo(() => SKY_CLOUDS.map((c) => c.pos[0]), []);

  useEffect(() => {
    if (skyFlashPulse > 0) {
      flashLevelRef.current = 1.0;
    }
  }, [skyFlashPulse]);

  useFrame((state, rawDelta) => {
    if (!active) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    for (let i = 0; i < SKY_CLOUDS.length; i++) {
      const sprite = cloudRefs.current[i];
      if (!sprite) continue;
      sprite.position.x =
        baseX[i] + Math.sin(t * 0.16 + i * 1.4) * (2.6 * Math.sign(SKY_CLOUDS[i].speed));
    }
    if (flashLevelRef.current > 0.005) {
      flashLevelRef.current = THREE.MathUtils.damp(flashLevelRef.current, 0, 5.5, delta);
      if (flashSphereMatRef.current) {
        flashSphereMatRef.current.opacity = flashLevelRef.current * 0.9;
      }
    } else if (flashSphereMatRef.current && flashSphereMatRef.current.opacity > 0) {
      flashSphereMatRef.current.opacity = 0;
    }
  });

  if (!active) return null;

  const handlePyramidClick = (e: { stopPropagation: () => void }) => {
    if (!gameMode) return;
    e.stopPropagation();
    flashLevelRef.current = 1.0;
    onShootSkyPyramid();
  };

  return (
    <group>
      {/* Subtle mystical sky halo backdrop behind the colossal pyramid for crisp contrast */}
      <mesh position={[0, 21.5, -6.5]}>
        <circleGeometry args={[17, 48]} />
        <meshBasicMaterial
          color="#cbd5e1"
          transparent
          opacity={0.34}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Colossal floating Pyramid with 3 giant spinning rings high above the J/B portal */}
      <group position={[0, 20.5, 2.5]} scale={4.6}>
        <PyramidMonument variant="colossal" active={active} fog={false} />

        {/* Blinding white flash aura when shot in Game Mode */}
        <mesh>
          <sphereGeometry args={[2.15, 20, 20]} />
          <meshBasicMaterial
            ref={flashSphereMatRef}
            color="#ffffff"
            transparent
            opacity={0}
            depthWrite={false}
            fog={false}
            toneMapped={false}
          />
        </mesh>

        {/* Generous hitbox so shooting/tapping the colossal sky pyramid triggers the blinding flash */}
        <mesh onClick={handlePyramidClick}>
          <sphereGeometry args={[2.1, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>

      {/* Mystical golden-white light shaft descending from the colossal sky pyramid */}
      <mesh position={[0, 13.0, 2.5]}>
        <cylinderGeometry args={[2.8, 6.4, 15, 24, 1, true]} />
        <meshBasicMaterial
          color="#fbbf24"
          transparent
          opacity={0.075}
          side={THREE.DoubleSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Soft drifting cloud layers framing the colossal sky pyramid */}
      {SKY_CLOUDS.map((c, idx) => (
        <sprite
          key={idx}
          ref={(el) => {
            cloudRefs.current[idx] = el;
          }}
          position={c.pos}
          scale={c.scale}
        >
          <spriteMaterial
            map={cloudTex}
            color={c.tint}
            transparent
            opacity={c.opacity}
            depthWrite={false}
            fog={false}
          />
        </sprite>
      ))}
    </group>
  );
}

export function VoidZone({
  identity,
  doorOpen,
  active,
  gameMode,
  skyFlashPulse,
  onDoorOpenPulse,
  onEnterHub,
  onShootSkyPyramid,
  onHoverChange,
}: VoidZoneProps) {
  const whiteConcrete = useMemo(
    () => getConcreteTexture('void-facade', '#eceef2', 'rgba(120,126,138,0.14)', 6, 3),
    []
  );
  const columnConcrete = useMemo(
    () => getConcreteTexture('void-column', '#e5e8ee', 'rgba(80,86,98,0.18)', 2, 4),
    []
  );
  const facadeBump = useMemo(() => getConcreteBumpTexture(6, 3), []);
  const columnBump = useMemo(() => getConcreteBumpTexture(2, 4), []);

  const brandTex = useMemo(
    () => getVoidBrandTexture(identity.brandTitle, identity.brandSubtitle),
    [identity.brandTitle, identity.brandSubtitle]
  );
  const emblemJ = useMemo(() => getColumnEmblemTexture('J'), []);
  const emblemB = useMemo(() => getColumnEmblemTexture('B'), []);

  const columns: { x: number; letter: 'J' | 'B'; emblem: typeof emblemJ }[] = [
    { x: -3.15, letter: 'J', emblem: emblemJ },
    { x: 3.15, letter: 'B', emblem: emblemB },
  ];

  const buttresses = [-6.4, 6.4, -10.6, 10.6, -15.0, 15.0];
  const reliefPanels = [-8.5, 8.5, -12.8, 12.8];

  return (
    <group>
      {/* Colossal Sky Pyramid & Drifting Clouds overhead when looking up in the Void */}
      <CelestialVoidSky
        active={active}
        gameMode={gameMode}
        skyFlashPulse={skyFlashPulse}
        onShootSkyPyramid={onShootSkyPyramid}
      />

      {/* Minimalist expansive bright white void floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 22]}>
        <planeGeometry args={[76, 44]} />
        <meshStandardMaterial color="#f1f2f5" roughness={0.92} metalness={0.02} />
      </mesh>

      {/* Subtle architectural perspective guide rails leading straight toward the door */}
      {[-1.85, 1.85].map((x) => (
        <mesh key={x} position={[x, 0.008, 12]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.045, 24]} />
          <meshBasicMaterial color="#c9ced6" />
        </mesh>
      ))}

      {/* Subtle cross-distance floor ticks for architectural depth perception */}
      {[3, 6, 9, 12, 15, 18].map((z) => (
        <mesh key={z} position={[0, 0.007, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.74, 0.028]} />
          <meshBasicMaterial color="#d4d8df" />
        </mesh>
      ))}

      {/* Monolithic architectural facade wall at z = 0 with rectangular opening (width 3.4, height 3.6) */}
      <mesh position={[-13.35, 7, 0]}>
        <boxGeometry args={[23.3, 14, 0.48]} />
        <meshStandardMaterial
          map={whiteConcrete}
          bumpMap={facadeBump}
          bumpScale={0.012}
          color="#f2f3f6"
          roughness={0.86}
        />
      </mesh>
      <mesh position={[13.35, 7, 0]}>
        <boxGeometry args={[23.3, 14, 0.48]} />
        <meshStandardMaterial
          map={whiteConcrete}
          bumpMap={facadeBump}
          bumpScale={0.012}
          color="#f2f3f6"
          roughness={0.86}
        />
      </mesh>
      <mesh position={[0, 8.8, 0]}>
        <boxGeometry args={[3.4, 10.4, 0.48]} />
        <meshStandardMaterial
          map={whiteConcrete}
          bumpMap={facadeBump}
          bumpScale={0.012}
          color="#f2f3f6"
          roughness={0.86}
        />
      </mesh>

      {/* ================= MONUMENTAL BRUTALIST FACADE RELIEF DETAILS ================= */}
      {/* Continuous stepped stone plinth baseboard running along left and right facade wings */}
      {[-13.6, 13.6].map((x) => (
        <group key={`base-${x}`}>
          <mesh position={[x, 0.24, 0.34]}>
            <boxGeometry args={[18.8, 0.48, 0.28]} />
            <meshStandardMaterial color="#d9dde5" roughness={0.78} metalness={0.1} />
          </mesh>
          <mesh position={[x, 0.51, 0.36]}>
            <boxGeometry args={[18.8, 0.06, 0.22]} />
            <meshStandardMaterial color="#272b34" roughness={0.42} metalness={0.62} />
          </mesh>
          {/* Mid-height horizontal architectural shadow reveal */}
          <mesh position={[x, 4.54, 0.27]}>
            <boxGeometry args={[18.8, 0.14, 0.08]} />
            <meshStandardMaterial color="#d4d8e1" roughness={0.75} metalness={0.12} />
          </mesh>
          <mesh position={[x, 4.44, 0.3]}>
            <boxGeometry args={[18.8, 0.045, 0.05]} />
            <meshStandardMaterial color="#2d313b" roughness={0.44} metalness={0.58} />
          </mesh>
        </group>
      ))}

      {/* Stepped lateral brutalist buttresses flanking the J & B portal */}
      {buttresses.map((bx) => (
        <group key={`buttress-${bx}`} position={[bx, 0, 0.34]}>
          <mesh position={[0, 5.1, 0]}>
            <boxGeometry args={[0.92, 10.2, 0.46]} />
            <meshStandardMaterial
              map={columnConcrete}
              bumpMap={columnBump}
              bumpScale={0.014}
              color="#e6e9f0"
              roughness={0.82}
            />
          </mesh>
          {/* Recessed vertical metallic seam down the center of each buttress */}
          <mesh position={[0, 5.1, 0.24]}>
            <boxGeometry args={[0.07, 9.4, 0.04]} />
            <meshStandardMaterial color="#262a33" metalness={0.65} roughness={0.38} />
          </mesh>
          {/* Upper buttress cap */}
          <mesh position={[0, 10.32, 0.06]}>
            <boxGeometry args={[1.14, 0.28, 0.58]} />
            <meshStandardMaterial color="#d3d7e0" roughness={0.72} metalness={0.16} />
          </mesh>
        </group>
      ))}

      {/* Architectural bas-relief framed bays between buttresses */}
      {reliefPanels.map((px) => (
        <group key={`panel-${px}`} position={[px, 0, 0.26]}>
          {/* Lower framed concrete slab */}
          <mesh position={[0, 2.45, 0]}>
            <boxGeometry args={[2.55, 3.1, 0.1]} />
            <meshStandardMaterial color="#e3e6ee" roughness={0.82} metalness={0.06} />
          </mesh>
          <mesh position={[0, 2.45, 0.06]}>
            <boxGeometry args={[2.15, 2.68, 0.03]} />
            <meshStandardMaterial color="#edf0f5" roughness={0.86} />
          </mesh>
          {/* Subtle recessed accent slit at top of lower bay */}
          <mesh position={[0, 3.88, 0.065]}>
            <boxGeometry args={[1.4, 0.04, 0.03]} />
            <meshStandardMaterial color="#252931" metalness={0.65} roughness={0.4} />
          </mesh>

          {/* Upper framed concrete slab */}
          <mesh position={[0, 7.1, 0]}>
            <boxGeometry args={[2.55, 3.9, 0.1]} />
            <meshStandardMaterial color="#e3e6ee" roughness={0.82} metalness={0.06} />
          </mesh>
          <mesh position={[0, 7.1, 0.06]}>
            <boxGeometry args={[2.15, 3.45, 0.03]} />
            <meshStandardMaterial color="#edf0f5" roughness={0.86} />
          </mesh>
        </group>
      ))}

      {/* Industrial recessed ventilation louvers & subtle vertical light slits flanking J & B */}
      {[-4.75, 4.75].map((vx) => (
        <group key={`vent-${vx}`} position={[vx, 0, 0.28]}>
          {/* Recessed dark louver frame near base */}
          <mesh position={[0, 1.05, 0]}>
            <boxGeometry args={[1.08, 0.72, 0.08]} />
            <meshStandardMaterial color="#22262e" metalness={0.7} roughness={0.38} />
          </mesh>
          {[-0.2, 0, 0.2].map((ly) => (
            <mesh key={ly} position={[0, 1.05 + ly, 0.05]}>
              <boxGeometry args={[0.92, 0.055, 0.04]} />
              <meshStandardMaterial color="#525866" metalness={0.62} roughness={0.4} />
            </mesh>
          ))}

          {/* Tall slender vertical architectural light strip framing the outer edge of J & B */}
          <mesh position={[0, 2.95, 0.02]}>
            <boxGeometry args={[0.14, 2.35, 0.06]} />
            <meshStandardMaterial color="#252931" metalness={0.72} roughness={0.35} />
          </mesh>
          <mesh position={[0, 2.95, 0.055]}>
            <boxGeometry args={[0.04, 2.15, 0.02]} />
            <meshStandardMaterial
              color="#fff7ed"
              emissive="#ff9f68"
              emissiveIntensity={1.15}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Monumental Upper Entablature & Double Crown Cornice spanning the facade */}
      <mesh position={[0, 9.52, 0.42]}>
        <boxGeometry args={[32.0, 0.46, 0.56]} />
        <meshStandardMaterial color="#d8dce4" roughness={0.74} metalness={0.14} />
      </mesh>
      <mesh position={[0, 9.25, 0.68]}>
        <boxGeometry args={[31.8, 0.06, 0.06]} />
        <meshStandardMaterial color="#252931" metalness={0.68} roughness={0.36} />
      </mesh>
      <mesh position={[0, 12.75, 0.48]}>
        <boxGeometry args={[34.0, 0.62, 0.74]} />
        <meshStandardMaterial color="#d2d6df" roughness={0.72} metalness={0.15} />
      </mesh>

      {/* Sacred Geometric Triangular Crest above Zektor 3-5-7/9 pointing toward the Sky Pyramid */}
      <group position={[0, 7.72, 0.32]}>
        <mesh rotation={[0, 0, 0]}>
          <ringGeometry args={[0.88, 0.96, 3]} />
          <meshStandardMaterial
            color="#252931"
            emissive="#fbbf24"
            emissiveIntensity={0.42}
            metalness={0.75}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[0, -0.04, 0.01]}>
          <ringGeometry args={[0.32, 0.37, 32]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#fbbf24"
            emissiveIntensity={0.75}
            metalness={0.8}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Monumental thick architectural columns flanking the main door — engraved J (left) & B (right) */}
      {columns.map(({ x, letter, emblem }) => (
        <group key={letter} position={[x, 0, 0.72]}>
          {/* Heavy stepped stone plinth base */}
          <mesh position={[0, 0.28, 0]}>
            <boxGeometry args={[1.82, 0.56, 1.66]} />
            <meshStandardMaterial color="#d4d8e0" roughness={0.78} metalness={0.12} />
          </mesh>
          <mesh position={[0, 0.64, 0]}>
            <boxGeometry args={[1.64, 0.18, 1.48]} />
            <meshStandardMaterial color="#252931" roughness={0.42} metalness={0.65} />
          </mesh>

          {/* Main thick brutalist column shaft */}
          <mesh position={[0, 4.85, 0]}>
            <boxGeometry args={[1.48, 8.3, 1.34]} />
            <meshStandardMaterial
              map={columnConcrete}
              bumpMap={columnBump}
              bumpScale={0.018}
              roughness={0.8}
              metalness={0.08}
            />
          </mesh>

          {/* Architectural vertical metallic bevel ribs on shaft sides */}
          {[-0.74, 0.74].map((sx) => (
            <mesh key={sx} position={[sx, 4.85, 0.56]}>
              <boxGeometry args={[0.06, 8.2, 0.12]} />
              <meshStandardMaterial color="#262a33" metalness={0.68} roughness={0.36} />
            </mesh>
          ))}

          {/* Monumental capital crown & metallic neck collar */}
          <mesh position={[0, 4.46, 0]}>
            <boxGeometry args={[1.64, 0.16, 1.48]} />
            <meshStandardMaterial color="#252931" roughness={0.4} metalness={0.68} />
          </mesh>
          <mesh position={[0, 9.16, 0]}>
            <boxGeometry args={[1.82, 0.42, 1.66]} />
            <meshStandardMaterial color="#d4d8e0" roughness={0.74} metalness={0.14} />
          </mesh>

          {/* Recessed dark metallic frame + Engraved J / B Monogram Plaque on front face */}
          <mesh position={[0, 2.55, 0.685]}>
            <boxGeometry args={[1.22, 1.22, 0.05]} />
            <meshStandardMaterial color="#1f232b" metalness={0.72} roughness={0.35} />
          </mesh>
          <mesh position={[0, 2.55, 0.715]}>
            <planeGeometry args={[1.1, 1.1]} />
            <meshStandardMaterial map={emblem} roughness={0.72} metalness={0.08} />
          </mesh>
        </group>
      ))}

      {/* Heavy monolithic cornice lintel bridging the J & B columns above the portal */}
      <mesh position={[0, 4.54, 0.62]}>
        <boxGeometry args={[8.1, 0.44, 1.12]} />
        <meshStandardMaterial color="#d6dae2" roughness={0.72} metalness={0.14} />
      </mesh>
      <mesh position={[0, 4.32, 1.18]}>
        <boxGeometry args={[4.8, 0.05, 0.04]} />
        <meshStandardMaterial color="#252931" metalness={0.7} roughness={0.35} />
      </mesh>

      {/* Customizable Architectural Brand Monolith Plate above the lintel */}
      <mesh position={[0, 5.72, 0.28]}>
        <planeGeometry args={[4.6, 1.15]} />
        <meshStandardMaterial map={brandTex} roughness={0.8} metalness={0.05} />
      </mesh>

      {/* Ambient bright soft light in the White Void (culled when deep inside branches) */}
      {active && (
        <>
          <directionalLight position={[4, 12, 14]} intensity={1.35} color="#ffffff" />
          <pointLight position={[0, 5.2, 7.5]} intensity={1.1} distance={24} color="#ffffff" />
        </>
      )}

      {/* Entrance Vertical Guillotine Door */}
      <GuillotineDoor
        id="void-entry"
        position={[0, 0, 0]}
        width={3.4}
        height={3.6}
        label="ZEKTOR"
        hoverTitle="ACCESO AL HUB CENTRAL"
        hoverHint={doorOpen ? 'CLIC, [E] O SCROLL PARA CRUZAR' : 'CLIC, [E] O SCROLL PARA ABRIR'}
        accentColor="#ff6a2b"
        hoverColor="#ffd2b8"
        panelBaseColor="#252931"
        isOpen={doorOpen}
        lightActive={active}
        onOpenPulse={onDoorOpenPulse}
        onActivate={onEnterHub}
        onHoverChange={onHoverChange}
      />
    </group>
  );
}
