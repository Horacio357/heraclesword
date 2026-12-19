import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import type { ZoneId } from '../../types/scene';

interface PostEffectsProps {
  zone: ZoneId;
  enabled: boolean;
  isMobile: boolean;
}

/**
 * Selective Bloom + subtle cinematic Vignette.
 * Uses lighter mipmap levels and resolutionScale on mobile GPUs for smooth 60fps.
 */
export function PostEffects({ zone, enabled, isMobile }: PostEffectsProps) {
  if (!enabled) return null;

  const isVoid = zone === 'void';

  return (
    <EffectComposer multisampling={0} resolutionScale={isMobile ? 0.65 : 1}>
      <Bloom
        mipmapBlur
        levels={isMobile ? 4 : 6}
        luminanceThreshold={isVoid ? 1.15 : 1.02}
        luminanceSmoothing={0.28}
        intensity={isVoid ? 0.32 : isMobile ? 0.52 : 0.62}
        radius={isMobile ? 0.54 : 0.62}
      />
      <Vignette
        eskil={false}
        offset={isVoid ? 0.28 : 0.22}
        darkness={isVoid ? 0.2 : 0.46}
      />
    </EffectComposer>
  );
}
