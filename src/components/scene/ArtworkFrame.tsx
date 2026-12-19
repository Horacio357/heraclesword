import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { ArtworkItem, HoverTarget } from '../../types/scene';
import { getProceduralArtTexture } from '../../three/textures';
import { soundEngine } from '../../audio/soundEngine';

interface ArtworkFrameProps {
  artwork: ArtworkItem;
  isSelected: boolean;
  isInspected: boolean;
  zoneActive: boolean;
  enablePointLight: boolean;
  onSelect: (artwork: ArtworkItem) => void;
  onHoverChange: (target: HoverTarget | null) => void;
}

export function ArtworkFrame({
  artwork,
  isSelected,
  isInspected,
  zoneActive,
  enablePointLight,
  onSelect,
  onHoverChange,
}: ArtworkFrameProps) {
  const [hovered, setHovered] = useState(false);
  const [loadedTexture, setLoadedTexture] = useState<THREE.Texture | null>(null);
  const [videoTexture, setVideoTexture] = useState<THREE.VideoTexture | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const trimMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const hoverAmt = useRef(0);

  const proceduralTexture = useMemo(
    () =>
      getProceduralArtTexture(
        artwork.proceduralVariant,
        artwork.code,
        artwork.title,
        artwork.accent
      ),
    [artwork.proceduralVariant, artwork.code, artwork.title, artwork.accent]
  );

  // Video texture loader if artwork.videoUrl is set
  useEffect(() => {
    if (!artwork.videoUrl || artwork.visible === false) {
      setVideoTexture(null);
      videoElRef.current = null;
      return;
    }

    const video = document.createElement('video');
    video.src = artwork.videoUrl;
    video.crossOrigin = 'anonymous';
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;
    videoElRef.current = video;

    const vTex = new THREE.VideoTexture(video);
    vTex.colorSpace = THREE.SRGBColorSpace;
    vTex.minFilter = THREE.LinearFilter;
    vTex.magFilter = THREE.LinearFilter;

    let cancelled = false;

    const handleCanPlay = () => {
      if (cancelled) return;
      if (zoneActive) {
        void video.play().catch(() => {});
      }
      setVideoTexture(vTex);
    };

    const handleError = () => {
      if (!cancelled) setVideoTexture(null);
    };

    video.addEventListener('canplay', handleCanPlay);
    video.addEventListener('error', handleError);
    video.load();

    return () => {
      cancelled = true;
      videoElRef.current = null;
      video.removeEventListener('canplay', handleCanPlay);
      video.removeEventListener('error', handleError);
      video.pause();
      video.removeAttribute('src');
      video.load();
      vTex.dispose();
    };
  }, [artwork.videoUrl, artwork.visible, zoneActive]);

  // Pause background video decoding when user is in a different zone
  useEffect(() => {
    const vid = videoElRef.current;
    if (!vid) return;
    if (zoneActive) {
      void vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [zoneActive]);

  // Image texture loader if artwork.imageUrl is set
  useEffect(() => {
    if (!artwork.imageUrl || artwork.visible === false) {
      setLoadedTexture(null);
      return;
    }
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.load(
      artwork.imageUrl,
      (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        setLoadedTexture(tex);
      },
      undefined,
      () => {
        if (!cancelled) setLoadedTexture(null);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [artwork.imageUrl, artwork.visible]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame((_, rawDelta) => {
    const target = hovered || isSelected ? 1 : 0;
    if (Math.abs(hoverAmt.current - target) < 0.001) return;

    const delta = Math.min(rawDelta, 0.05);
    hoverAmt.current = THREE.MathUtils.damp(hoverAmt.current, target, 9, delta);

    if (trimMatRef.current) {
      trimMatRef.current.emissiveIntensity = 0.65 + hoverAmt.current * 1.95;
    }
    if (lightRef.current) {
      lightRef.current.intensity = 1.05 + hoverAmt.current * 1.1;
    }
  });

  if (artwork.visible === false) return null;

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = 'pointer';
    soundEngine.playHoverTick();
    onHoverChange({
      kind: 'artwork',
      id: artwork.id,
      title: `${artwork.code} · ${artwork.title}`,
      actionHint: artwork.videoUrl ? 'CLIC O [E] · VIDEO + FICHA' : 'CLIC O [E] PARA INSPECCIONAR',
      accent: artwork.accent,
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
    onSelect(artwork);
  };

  const activeMap = videoTexture ?? loadedTexture ?? proceduralTexture;
  const framePad = 0.14;

  return (
    <group position={artwork.position} rotation={artwork.rotation}>
      {/* Heavy industrial outer casing */}
      <mesh position={[0, 0, 0.03]}>
        <boxGeometry args={[artwork.width + framePad * 2, artwork.height + framePad * 2, 0.08]} />
        <meshStandardMaterial color="#181b20" metalness={0.72} roughness={0.35} />
      </mesh>

      {/* Thin reactive perimeter accent light */}
      <mesh position={[0, 0, 0.068]}>
        <boxGeometry args={[artwork.width + 0.05, artwork.height + 0.05, 0.015]} />
        <meshStandardMaterial
          ref={trimMatRef}
          color={artwork.accent}
          emissive={artwork.accent}
          emissiveIntensity={0.65}
          toneMapped={false}
        />
      </mesh>

      {/* Artwork canvas plane */}
      <mesh
        position={[0, 0, 0.082]}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <planeGeometry args={[artwork.width, artwork.height]} />
        <meshStandardMaterial
          map={activeMap}
          roughness={0.35}
          metalness={0.08}
          emissive="#ffffff"
          emissiveMap={activeMap}
          emissiveIntensity={videoTexture ? 0.45 : enablePointLight ? 0.24 : 0.36}
        />
      </mesh>

      {/* Inspected status micro-LED on bottom-right frame corner */}
      <mesh position={[artwork.width * 0.5 + 0.05, -(artwork.height * 0.5 + 0.05), 0.075]}>
        <boxGeometry args={[0.06, 0.06, 0.02]} />
        <meshStandardMaterial
          color={isInspected ? '#4ade80' : '#52525b'}
          emissive={isInspected ? '#4ade80' : '#27272a'}
          emissiveIntensity={isInspected ? 2.0 : 0.2}
          toneMapped={false}
        />
      </mesh>

      {/* Top gallery light bar sconce */}
      <mesh position={[0, artwork.height * 0.5 + 0.22, 0.16]}>
        <boxGeometry args={[artwork.width * 0.65, 0.045, 0.12]} />
        <meshStandardMaterial color="#1f232a" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, artwork.height * 0.5 + 0.195, 0.18]}>
        <boxGeometry args={[artwork.width * 0.58, 0.014, 0.04]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive={artwork.accent}
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>

      {/* Individual museum point light (disabled on mobile or inactive zones for max FPS) */}
      {enablePointLight && (
        <pointLight
          ref={lightRef}
          position={[0, artwork.height * 0.4, 1.15]}
          color="#f8fafc"
          intensity={1.05}
          distance={4.8}
          decay={2}
        />
      )}
    </group>
  );
}
