import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { DoorId, HoverTarget } from '../../types/scene';
import { getDoorBumpTexture, getDoorPanelTexture } from '../../three/textures';
import { soundEngine } from '../../audio/soundEngine';

interface GuillotineDoorProps {
  id: DoorId;
  position: [number, number, number];
  rotation?: [number, number, number];
  width?: number;
  height?: number;
  label: string;
  hoverTitle: string;
  hoverHint: string;
  accentColor: string;
  hoverColor?: string;
  panelBaseColor?: string;
  isOpen: boolean;
  lightActive?: boolean;
  onOpenPulse?: () => void;
  onActivate: () => void;
  onHoverChange: (target: HoverTarget | null) => void;
}

export function GuillotineDoor({
  id,
  position,
  rotation = [0, 0, 0],
  width = 3.2,
  height = 3.4,
  label,
  hoverTitle,
  hoverHint,
  accentColor,
  hoverColor = '#ffffff',
  panelBaseColor = '#282c34',
  isOpen,
  lightActive = true,
  onOpenPulse,
  onActivate,
  onHoverChange,
}: GuillotineDoorProps) {
  const panelRef = useRef<THREE.Mesh>(null);
  const stripMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const [hovered, setHovered] = useState(false);
  const openProgress = useRef(isOpen ? 1 : 0);
  const hoverProgress = useRef(0);
  const prevOpen = useRef(isOpen);

  const baseColorObj = useMemo(() => new THREE.Color(accentColor), [accentColor]);
  const hoverColorObj = useMemo(() => new THREE.Color(hoverColor), [hoverColor]);
  const workingColor = useMemo(() => new THREE.Color(accentColor), [accentColor]);

  const panelTexture = useMemo(
    () => getDoorPanelTexture(label, accentColor, panelBaseColor),
    [label, accentColor, panelBaseColor]
  );
  const doorBump = useMemo(() => getDoorBumpTexture(), []);

  // Trigger hydraulic slide audio & subtle camera micro-rumble only on state transitions
  useEffect(() => {
    if (prevOpen.current !== isOpen) {
      soundEngine.playDoorSlide(isOpen);
      if (isOpen && onOpenPulse) {
        onOpenPulse();
      }
      prevOpen.current = isOpen;
    }
  }, [isOpen, onOpenPulse]);

  // Reset hover cursor on unmount
  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame((_, rawDelta) => {
    const targetOpen = isOpen ? 1 : 0;
    const targetHover = hovered ? 1 : 0;

    // Early exit when door slide & hover glow have completely settled
    if (
      Math.abs(openProgress.current - targetOpen) < 0.0006 &&
      Math.abs(hoverProgress.current - targetHover) < 0.0006
    ) {
      return;
    }

    const delta = Math.min(rawDelta, 0.05);

    // Smooth top-to-bottom guillotine slide animation
    openProgress.current = THREE.MathUtils.damp(openProgress.current, targetOpen, 4.4, delta);

    if (panelRef.current) {
      const closedY = height * 0.5;
      const openY = -height * 0.5 - 0.14;
      panelRef.current.position.y = THREE.MathUtils.lerp(closedY, openY, openProgress.current);
      panelRef.current.visible = openProgress.current < 0.992;
    }

    // Reactive lighting on hover
    hoverProgress.current = THREE.MathUtils.damp(hoverProgress.current, targetHover, 8, delta);

    workingColor.copy(baseColorObj).lerp(hoverColorObj, hoverProgress.current * 0.42);

    if (stripMatRef.current) {
      stripMatRef.current.emissive.copy(workingColor);
      stripMatRef.current.color.copy(workingColor);
      stripMatRef.current.emissiveIntensity =
        1.15 + hoverProgress.current * 1.85 + (isOpen ? 0.35 : 0);
    }

    if (lightRef.current) {
      lightRef.current.color.copy(workingColor);
      lightRef.current.intensity = 0.75 + hoverProgress.current * 1.65;
    }
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = 'pointer';
    soundEngine.playHoverTick();
    onHoverChange({
      kind: 'door',
      id,
      title: hoverTitle,
      actionHint: hoverHint,
      accent: accentColor,
    });
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(false);
    document.body.style.cursor = 'auto';
    onHoverChange(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onActivate();
  };

  const jambThickness = 0.28;
  const frameDepth = 0.68;

  return (
    <group position={position} rotation={rotation}>
      {/* Heavy Doom-style industrial frame (left, right, header, recessed floor slot) */}
      <mesh position={[-(width * 0.5 + jambThickness * 0.5), height * 0.5, 0]}>
        <boxGeometry args={[jambThickness, height + 0.32, frameDepth]} />
        <meshStandardMaterial color="#1f2329" metalness={0.68} roughness={0.38} />
      </mesh>

      <mesh position={[width * 0.5 + jambThickness * 0.5, height * 0.5, 0]}>
        <boxGeometry args={[jambThickness, height + 0.32, frameDepth]} />
        <meshStandardMaterial color="#1f2329" metalness={0.68} roughness={0.38} />
      </mesh>

      <mesh position={[0, height + 0.18, 0]}>
        <boxGeometry args={[width + jambThickness * 2 + 0.16, 0.36, frameDepth + 0.1]} />
        <meshStandardMaterial color="#1b1f25" metalness={0.72} roughness={0.34} />
      </mesh>

      {/* Recessed threshold slot where the guillotine slab descends */}
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[width + 0.16, 0.04, frameDepth + 0.18]} />
        <meshStandardMaterial color="#121418" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Hover-reactive emissive light strips on jambs & lintel (front & back faces) */}
      <mesh position={[-(width * 0.5 + 0.04), height * 0.5, frameDepth * 0.5 + 0.01]}>
        <boxGeometry args={[0.055, height - 0.18, 0.025]} />
        <meshStandardMaterial
          ref={stripMatRef}
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={1.2}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[width * 0.5 + 0.04, height * 0.5, frameDepth * 0.5 + 0.01]}>
        <boxGeometry args={[0.055, height - 0.18, 0.025]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={hovered ? 2.6 : 1.15}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, height + 0.04, frameDepth * 0.5 + 0.01]}>
        <boxGeometry args={[width + 0.12, 0.06, 0.025]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={hovered ? 2.8 : 1.25}
          toneMapped={false}
        />
      </mesh>

      {/* Back-side subtle accent lintel so the portal reads cleanly from inside too */}
      <mesh position={[0, height + 0.04, -(frameDepth * 0.5 + 0.01)]}>
        <boxGeometry args={[width + 0.12, 0.05, 0.025]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={0.85}
          toneMapped={false}
        />
      </mesh>

      {/* Reactive local point light (culled when zone is inactive to save GPU fragment loops) */}
      {lightActive && (
        <pointLight
          ref={lightRef}
          position={[0, height * 0.72, 1.05]}
          color={accentColor}
          intensity={0.75}
          distance={6.5}
          decay={2}
        />
      )}

      {/* Sliding Guillotine Door Slab (moves vertically top-to-bottom) */}
      <mesh
        ref={panelRef}
        position={[0, height * 0.5, 0]}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <boxGeometry args={[width, height, 0.24]} />
        <meshStandardMaterial
          map={panelTexture}
          bumpMap={doorBump}
          bumpScale={0.032}
          metalness={0.62}
          roughness={0.36}
        />
      </mesh>

      {/* Invisible doorway click hitbox when open so user can still click doorway to enter */}
      {isOpen && (
        <mesh
          position={[0, height * 0.5, 0]}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
          onClick={handleClick}
        >
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}
