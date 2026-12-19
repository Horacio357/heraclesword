import { useMemo } from 'react';
import type { HoverTarget, SiteIdentity } from '../../../types/scene';
import {
  getColumnEmblemTexture,
  getConcreteBumpTexture,
  getConcreteTexture,
  getVoidBrandTexture,
} from '../../../three/textures';
import { GuillotineDoor } from '../GuillotineDoor';

interface VoidZoneProps {
  identity: SiteIdentity;
  doorOpen: boolean;
  active: boolean;
  onDoorOpenPulse: () => void;
  onEnterHub: () => void;
  onHoverChange: (target: HoverTarget | null) => void;
}

export function VoidZone({
  identity,
  doorOpen,
  active,
  onDoorOpenPulse,
  onEnterHub,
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

  return (
    <group>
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
