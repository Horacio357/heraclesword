import { EffectComposer, Bloom, SMAA, Vignette } from '@react-three/postprocessing';
import { SMAAPreset } from 'postprocessing';
import type { ZoneId } from '../../types/scene';

interface PostEffectsProps {
  zone: ZoneId;
  enabled: boolean;
  isMobile: boolean;
}

/**
 * Selective Bloom + hardware MSAA + SMAA anti-aliasing + subtle cinematic Vignette.
 * Eliminates jagged stair-stepping on thin architectural edges, columns, and spinning rings.
 */
export function PostEffects({ zone, enabled, isMobile }: PostEffectsProps) {
  if (!enabled) return null;

  const isVoid = zone === 'void';

  return (
    <EffectComposer multisampling={isMobile ? 4 : 8} resolutionScale={1}>
      <Bloom
        mipmapBlur
        levels={isMobile ? 4 : 6}
        luminanceThreshold={isVoid ? 1.15 : 1.02}
        luminanceSmoothing={0.28}
        intensity={isVoid ? 0.32 : isMobile ? 0.52 : 0.62}
        radius={isMobile ? 0.54 : 0.62}
      />
      <SMAA preset={isMobile ? SMAAPreset.MEDIUM : SMAAPreset.HIGH} />
      <Vignette
        eskil={false}
        offset={isVoid ? 0.28 : 0.22}
        darkness={isVoid ? 0.2 : 0.46}
      />
    </EffectComposer>
  );
}
