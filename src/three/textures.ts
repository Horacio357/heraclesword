import * as THREE from 'three';
import type { ProceduralArtVariant } from '../types/scene';

const textureCache = new Map<string, THREE.CanvasTexture>();
const artDataUrlCache = new Map<string, string>();

/** Deterministic pseudo-random generator for consistent architectural grain */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a tileable architectural matte concrete texture with subtle panel seams.
 */
export function getConcreteTexture(
  key: string,
  baseHex: string,
  seamHex: string,
  repeatX = 4,
  repeatY = 2
): THREE.CanvasTexture {
  const cacheKey = `concrete:${key}:${repeatX}x${repeatY}`;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(key.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 17));

  // Subtle matte concrete aggregate noise
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.5;
    const light = rand() > 0.5;
    ctx.fillStyle = light ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.042)';
    ctx.fillRect(x, y, r, r);
  }

  // Broad subtle tonal patches
  for (let i = 0; i < 24; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 60 + rand() * 140;
    const h = 40 + rand() * 120;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.028)';
    ctx.fillRect(x, y, w, h);
  }

  // Brutalist formwork seams & tie-rod holes
  ctx.strokeStyle = seamHex;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.5);
  ctx.lineTo(size, size * 0.5);
  ctx.moveTo(size * 0.5, 0);
  ctx.lineTo(size * 0.5, size);
  ctx.stroke();

  ctx.fillStyle = seamHex;
  const holes = [
    [size * 0.12, size * 0.25],
    [size * 0.38, size * 0.25],
    [size * 0.62, size * 0.25],
    [size * 0.88, size * 0.25],
    [size * 0.12, size * 0.75],
    [size * 0.38, size * 0.75],
    [size * 0.62, size * 0.75],
    [size * 0.88, size * 0.75],
  ];
  holes.forEach(([hx, hy]) => {
    ctx.beginPath();
    ctx.arc(hx, hy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  textureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Generates an industrial Doom-inspired blast door panel texture with bevels & markings.
 */
export function getDoorPanelTexture(
  label: string,
  accentHex: string,
  baseHex = '#2b2f36'
): THREE.CanvasTexture {
  const cacheKey = `door:${label}:${accentHex}:${baseHex}`;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base metallic gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(0.5, '#20242a');
  grad.addColorStop(1, '#171a1f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle brushed metal horizontal streaks
  const rand = mulberry32(label.length * 131 + 42);
  for (let i = 0; i < 650; i++) {
    const y = rand() * h;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(0, y, w, 1 + rand() * 1.5);
  }

  // Heavy recessed geometric armor plates (Doom architectural silhouette)
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.lineWidth = 6;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  // Chamfered inner frame
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  ctx.beginPath();
  ctx.moveTo(64, 58);
  ctx.lineTo(w - 64, 58);
  ctx.lineTo(w - 44, 78);
  ctx.lineTo(w - 44, h - 78);
  ctx.lineTo(w - 64, h - 58);
  ctx.lineTo(64, h - 58);
  ctx.lineTo(44, h - 78);
  ctx.lineTo(44, 78);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Horizontal reinforcement ribs
  [145, 256, 367].forEach((ry) => {
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(46, ry - 4, w - 92, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(46, ry + 4, w - 92, 2);
  });

  // Top & bottom thin accent stripes
  ctx.fillStyle = accentHex;
  ctx.fillRect(72, 76, w - 144, 5);
  ctx.fillRect(72, h - 81, w - 144, 4);

  // Subtle downward chevron motif indicating top-to-bottom guillotine slide
  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 3;
  for (let i = 0; i < 2; i++) {
    const cy = 286 + i * 24;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - 22, cy);
    ctx.lineTo(w * 0.5, cy + 14);
    ctx.lineTo(w * 0.5 + 22, cy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Stenciled sector label
  ctx.fillStyle = 'rgba(244,244,246,0.85)';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, w * 0.5, 212);

  ctx.fillStyle = 'rgba(244,244,246,0.36)';
  ctx.font = '500 12px "JetBrains Mono", monospace';
  ctx.fillText('COMPUERTA VERTICAL // ACCESO', w * 0.5, 236);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  textureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Generates the architectural directional wall sign above the Secret Core door in the Hub.
 */
export function getHubSignTexture(
  brandTitle = 'SECTOR 00',
  branchCUnlocked = false,
  unlockedSteps = 0
): THREE.CanvasTexture {
  const cacheKey = `hub:sign:${brandTitle}:${branchCUnlocked}:${unlockedSteps}`;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#191c22';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // Left: Rama A (Archivo - Amber)
  ctx.fillStyle = '#ff6a2b';
  ctx.fillRect(36, 44, 240, 4);
  ctx.font = '600 30px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('← RAMA A', 36, 98);
  ctx.fillStyle = '#f4f4f5';
  ctx.font = '500 20px "Inter", sans-serif';
  ctx.fillText('ARCHIVO INDUSTRIAL', 36, 134);
  ctx.fillStyle = 'rgba(255,173,90,0.72)';
  ctx.font = '400 13px "JetBrains Mono", monospace';
  ctx.fillText('ROJO-ÁMBAR · 03 OBRAS', 36, 166);

  // Center: Brand + Secret Branch C Status
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(334, 34, 2, h - 68);
  ctx.fillRect(w - 336, 34, 2, h - 68);

  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(brandTitle.toUpperCase().slice(0, 24), w * 0.5, 58);

  ctx.fillStyle = branchCUnlocked ? '#c084fc' : '#f43f5e';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText(branchCUnlocked ? '▼ NÚCLEO ACTIVO ▼' : `NÚCLEO [${unlockedSteps}/2]`, w * 0.5, 114);

  ctx.fillStyle = branchCUnlocked ? 'rgba(251,191,36,0.9)' : 'rgba(244,244,245,0.52)';
  ctx.font = '400 12px "JetBrains Mono", monospace';
  ctx.fillText(
    branchCUnlocked ? 'COMPUERTA C DESBLOQUEADA' : 'INSPECCIONÁ 1 OBRA EN A Y 1 EN B',
    w * 0.5,
    148
  );

  // Right: Rama B (Laboratorio - Cyan)
  ctx.fillStyle = '#00d4ff';
  ctx.fillRect(w - 276, 44, 240, 4);
  ctx.font = '600 30px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('RAMA B →', w - 36, 98);
  ctx.fillStyle = '#f4f4f5';
  ctx.font = '500 20px "Inter", sans-serif';
  ctx.fillText('LABORATORIO', w - 36, 134);
  ctx.fillStyle = 'rgba(155,238,255,0.75)';
  ctx.font = '400 13px "JetBrains Mono", monospace';
  ctx.fillText('CIAN-BLANCO · 03 OBRAS', w - 36, 166);

  // Bottom architectural bar
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = '400 12px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ARRASTRÁ O USÁ ← / → PARA GIRAR · CLIC O [E] PARA INTERACTUAR', w * 0.5, h - 26);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  textureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Generates the minimalist architectural stencil branding plate mounted on the White Void facade.
 */
export function getVoidBrandTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const cleanTitle = (title || 'Zektor 3-5-7/9').toUpperCase().slice(0, 28);
  const cleanSub = (subtitle || 'GALERÍA ARQUITECTÓNICA').toUpperCase().slice(0, 56);
  const cacheKey = `void:brand:${cleanTitle}:${cleanSub}`;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#eceef2';
  ctx.fillRect(0, 0, w, h);

  // Minimal hairline framing
  ctx.strokeStyle = 'rgba(24,24,27,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Crisp orange architectural micro-bar
  ctx.fillStyle = '#ff6a2b';
  ctx.fillRect(w * 0.5 - 42, 44, 84, 4);

  // Adaptive font size for crisp monumental readability
  const titleFontSize = cleanTitle.length > 16 ? 52 : 62;
  ctx.fillStyle = '#18181b';
  ctx.font = `600 ${titleFontSize}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(cleanTitle, w * 0.5, 134);

  // Subtitle
  ctx.fillStyle = 'rgba(39,39,42,0.62)';
  ctx.font = '500 19px "JetBrains Mono", monospace';
  ctx.fillText(cleanSub, w * 0.5, 186);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  textureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Generates high-contrast engraved architectural monogram plate ('J' or 'B')
 * for the monumental columns flanking the White Void entrance door.
 */
export function getColumnEmblemTexture(letter: 'J' | 'B'): THREE.CanvasTexture {
  const cacheKey = `void:column-emblem:${letter}`;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Matte pale stone recessed plaque
  ctx.fillStyle = '#dfe3ea';
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural stone texture
  const rand = mulberry32(letter.charCodeAt(0) * 97);
  for (let i = 0; i < 2200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Outer recessed dark hairline frame + corner architectural ticks
  ctx.strokeStyle = 'rgba(24,24,27,0.34)';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, size - 52, size - 52);

  ctx.strokeStyle = 'rgba(24,24,27,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(44, 44, size - 88, size - 88);

  // Subtle accent micro-bar at top and bottom of emblem
  ctx.fillStyle = '#ff6a2b';
  ctx.fillRect(size * 0.5 - 28, 66, 56, 5);
  ctx.fillStyle = 'rgba(24,24,27,0.28)';
  ctx.fillRect(size * 0.5 - 28, size - 72, 56, 3);

  // Deep engraved monumental letter with subtle highlight edge
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 280px "JetBrains Mono", "Inter", sans-serif';

  // Light bevel edge
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText(letter, size * 0.5 + 3, size * 0.52 + 3);

  // Primary obsidian-charcoal engraved letter
  ctx.fillStyle = '#18181b';
  ctx.fillText(letter, size * 0.5, size * 0.52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  textureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Draws high-resolution procedural sci-fi architectural artworks (1024x680)
 * used both in 3D frames and in the full-resolution inspection modal.
 */
function renderProceduralArtCanvas(
  variant: ProceduralArtVariant,
  code: string,
  title: string,
  accent: string
): HTMLCanvasElement {
  const w = 1024;
  const h = 680;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const isLab = variant === 'bio-lattice' || variant === 'orbital-telemetry' || variant === 'cryo-prism';

  // Background tone
  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (isLab) {
    bg.addColorStop(0, '#0a161f');
    bg.addColorStop(1, '#122836');
  } else {
    bg.addColorStop(0, '#160d0a');
    bg.addColorStop(1, '#26140d');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Architectural blueprint grid
  ctx.strokeStyle = isLab ? 'rgba(0,212,255,0.08)' : 'rgba(255,115,45,0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Variant-specific architectural graphic centerpiece
  ctx.save();
  if (variant === 'monolith-grid') {
    // Brutalist perspective portal rings
    for (let i = 0; i < 6; i++) {
      const inset = 90 + i * 44;
      ctx.strokeStyle = i === 0 ? accent : `rgba(255,150,85,${0.6 - i * 0.08})`;
      ctx.lineWidth = i === 0 ? 5 : 2;
      ctx.strokeRect(inset, inset * 0.62, w - inset * 2, h - inset * 1.24);
    }
    // Central vertical monolith slab
    const slab = ctx.createLinearGradient(w * 0.42, 120, w * 0.58, h - 120);
    slab.addColorStop(0, '#ff7733');
    slab.addColorStop(1, '#4c1c0c');
    ctx.fillStyle = slab;
    ctx.fillRect(w * 0.43, 140, w * 0.14, h - 280);
    ctx.fillStyle = '#160d0a';
    ctx.fillRect(w * 0.485, 175, w * 0.03, h - 350);
  } else if (variant === 'reactor-core') {
    // Concentric industrial turbine / reactor rings
    const cx = w * 0.5;
    const cy = h * 0.49;
    [225, 175, 122, 68].forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = idx % 2 === 0 ? accent : 'rgba(255,200,150,0.45)';
      ctx.lineWidth = idx === 0 ? 6 : 2.5;
      ctx.stroke();
    });
    // Radial segments
    for (let a = 0; a < 12; a++) {
      const angle = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * 76, cy + Math.sin(angle) * 76);
      ctx.lineTo(cx + Math.cos(angle) * 218, cy + Math.sin(angle) * 218);
      ctx.strokeStyle = 'rgba(255,115,50,0.4)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    const coreGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 86);
    coreGlow.addColorStop(0, '#ffd4a6');
    coreGlow.addColorStop(0.5, accent);
    coreGlow.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, 86, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 'vault-strata') {
    // Five layered guillotine blast door strata
    for (let i = 0; i < 5; i++) {
      const y = 115 + i * 86;
      ctx.fillStyle = `rgba(255,${95 + i * 18},45,${0.18 + i * 0.12})`;
      ctx.fillRect(118, y, w - 236, 56);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(118, y, w - 236, 56);

      // Vertical locking pins
      ctx.fillStyle = '#fff0e6';
      ctx.fillRect(142 + i * 70, y + 16, 18, 24);
      ctx.fillRect(w - 160 - i * 70, y + 16, 18, 24);
    }
    // Center axis line
    ctx.strokeStyle = 'rgba(255,240,220,0.65)';
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 86);
    ctx.lineTo(w * 0.5, h - 108);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (variant === 'bio-lattice') {
    // Cleanroom optical calibration hex/diamond lattice
    const cx = w * 0.5;
    const cy = h * 0.48;
    for (let r = 55; r <= 235; r += 45) {
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const ang = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = r === 190 ? '#ffffff' : accent;
      ctx.globalAlpha = 0.25 + (240 - r) / 300;
      ctx.lineWidth = r === 190 ? 3 : 2;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Crosshair optical axis
    ctx.strokeStyle = 'rgba(220,250,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 290, cy);
    ctx.lineTo(cx + 290, cy);
    ctx.moveTo(cx, cy - 230);
    ctx.lineTo(cx, cy + 230);
    ctx.stroke();
  } else if (variant === 'orbital-telemetry') {
    // Harmonic signal waves & telemetry nodes
    for (let layer = 0; layer < 4; layer++) {
      ctx.beginPath();
      for (let x = 96; x <= w - 96; x += 6) {
        const norm = (x - 96) / (w - 192);
        const y =
          h * 0.48 +
          Math.sin(norm * Math.PI * (3 + layer) + layer * 0.9) * (64 + layer * 22) * Math.sin(norm * Math.PI);
        if (x === 96) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = layer === 0 ? '#ffffff' : accent;
      ctx.globalAlpha = 0.95 - layer * 0.18;
      ctx.lineWidth = layer === 0 ? 3.5 : 2;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Telemetry anchor nodes
    [0.2, 0.38, 0.55, 0.74, 0.86].forEach((p) => {
      const nx = 96 + p * (w - 192);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(nx, h * 0.48, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(nx, h * 0.48, 15, 0, Math.PI * 2);
      ctx.stroke();
    });
  } else {
    // cryo-prism: isometric crystalline monolith prism
    const cx = w * 0.5;
    const cy = h * 0.48;
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 240);
    glow.addColorStop(0, 'rgba(180,248,255,0.45)');
    glow.addColorStop(0.5, 'rgba(0,212,255,0.16)');
    glow.addColorStop(1, 'rgba(0,212,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Outer & inner diamond prism
    const drawDiamond = (rx: number, ry: number, stroke: string, width: number) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry);
      ctx.lineTo(cx + rx, cy);
      ctx.lineTo(cx, cy + ry);
      ctx.lineTo(cx - rx, cy);
      ctx.closePath();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    drawDiamond(240, 195, accent, 4);
    drawDiamond(168, 136, 'rgba(255,255,255,0.75)', 2);
    drawDiamond(92, 74, '#ffffff', 3);

    // Facet lines
    ctx.strokeStyle = 'rgba(160,240,255,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 240, cy);
    ctx.lineTo(cx + 240, cy);
    ctx.moveTo(cx, cy - 195);
    ctx.lineTo(cx, cy + 195);
    ctx.stroke();
  }
  ctx.restore();

  // Outer technical frame border & corner brackets
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  ctx.fillStyle = accent;
  ctx.fillRect(42, 42, 10, 10);
  ctx.fillRect(w - 52, 42, 10, 10);

  // Caption bar at bottom
  ctx.fillStyle = 'rgba(8,10,14,0.72)';
  ctx.fillRect(28, h - 98, w - 56, 70);

  ctx.fillStyle = accent;
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(code, 50, h - 66);

  ctx.fillStyle = '#f4f4f5';
  ctx.font = '500 22px "Inter", sans-serif';
  ctx.fillText(title.toUpperCase(), 50, h - 40);

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '400 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('FIG. // ARCHIVO PROCEDURAL 1024×680', w - 50, h - 42);

  return canvas;
}

export function getProceduralArtTexture(
  variant: ProceduralArtVariant,
  code: string,
  title: string,
  accent: string
): THREE.CanvasTexture {
  const cacheKey = `art:${variant}:${code}`;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const canvas = renderProceduralArtCanvas(variant, code, title, accent);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  textureCache.set(cacheKey, tex);
  return tex;
}

export function getProceduralArtDataUrl(
  variant: ProceduralArtVariant,
  code: string,
  title: string,
  accent: string
): string {
  const cacheKey = `art-url:${variant}:${code}`;
  const cached = artDataUrlCache.get(cacheKey);
  if (cached) return cached;

  const canvas = renderProceduralArtCanvas(variant, code, title, accent);
  const url = canvas.toDataURL('image/png');
  artDataUrlCache.set(cacheKey, url);
  return url;
}

/**
 * Procedural grayscale bump map matching concrete formwork seams and aggregate pitting.
 */
export function getConcreteBumpTexture(repeatX = 4, repeatY = 2): THREE.CanvasTexture {
  const cacheKey = `concrete-bump:${repeatX}x${repeatY}`;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(90125);

  // Fine aggregate micro-relief
  for (let i = 0; i < 8500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 3;
    const v = Math.floor(96 + rand() * 68);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, s, s);
  }

  // Recessed formwork grooves
  ctx.strokeStyle = '#242424';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.5);
  ctx.lineTo(size, size * 0.5);
  ctx.moveTo(size * 0.5, 0);
  ctx.lineTo(size * 0.5, size);
  ctx.stroke();

  // Subtle recessed tie-rod dimples
  ctx.fillStyle = '#181818';
  const holes = [
    [size * 0.12, size * 0.25],
    [size * 0.38, size * 0.25],
    [size * 0.62, size * 0.25],
    [size * 0.88, size * 0.25],
    [size * 0.12, size * 0.75],
    [size * 0.38, size * 0.75],
    [size * 0.62, size * 0.75],
    [size * 0.88, size * 0.75],
  ];
  holes.forEach(([hx, hy]) => {
    ctx.beginPath();
    ctx.arc(hx, hy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  textureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Procedural roughness map for architectural floor/wall sheen variation.
 */
export function getConcreteRoughnessTexture(repeatX = 4, repeatY = 2): THREE.CanvasTexture {
  const cacheKey = `concrete-rough:${repeatX}x${repeatY}`;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(44119);
  for (let i = 0; i < 48; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 48;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const v = rand() > 0.5 ? 165 : 225;
    g.addColorStop(0, `rgba(${v},${v},${v},0.45)`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  textureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Procedural bump map for industrial blast doors (bevels, ribs, brushed grooves).
 */
export function getDoorBumpTexture(): THREE.CanvasTexture {
  const cacheKey = 'door-bump:standard';
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7c7c7c';
  ctx.fillRect(0, 0, w, h);

  // Horizontal brushed grain
  const rand = mulberry32(7731);
  for (let i = 0; i < 900; i++) {
    const y = rand() * h;
    const v = rand() > 0.5 ? 142 : 108;
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.fillRect(0, y, w, 1.2);
  }

  // Raised chamfered armor plate
  ctx.fillStyle = '#a8a8a8';
  ctx.beginPath();
  ctx.moveTo(64, 58);
  ctx.lineTo(w - 64, 58);
  ctx.lineTo(w - 44, 78);
  ctx.lineTo(w - 44, h - 78);
  ctx.lineTo(w - 64, h - 58);
  ctx.lineTo(64, h - 58);
  ctx.lineTo(44, h - 78);
  ctx.lineTo(44, 78);
  ctx.closePath();
  ctx.fill();

  // Deep recessed outer groove & horizontal ribs
  ctx.strokeStyle = '#1d1d1d';
  ctx.lineWidth = 8;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  [145, 256, 367].forEach((ry) => {
    ctx.fillStyle = '#262626';
    ctx.fillRect(46, ry - 4, w - 92, 8);
    ctx.fillStyle = '#d4d4d4';
    ctx.fillRect(46, ry + 4, w - 92, 3);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  textureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Soft circular radial bokeh texture for ambient drifting dust/cleanroom particles.
 */
export function getParticleSpriteTexture(): THREE.CanvasTexture {
  const cacheKey = 'particle-sprite';
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.65)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  textureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Soft vertical gradient light shaft texture for lightweight volumetric cones.
 */
export function getVolumetricBeamTexture(): THREE.CanvasTexture {
  const cacheKey = 'volumetric-beam';
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Horizontal falloff
  const horiz = ctx.createLinearGradient(0, 0, w, 0);
  horiz.addColorStop(0, 'rgba(255,255,255,0)');
  horiz.addColorStop(0.5, 'rgba(255,255,255,1)');
  horiz.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = horiz;
  ctx.fillRect(0, 0, w, h);

  // Multiply by vertical attenuation (bright at ceiling, fading to floor)
  ctx.globalCompositeOperation = 'destination-in';
  const vert = ctx.createLinearGradient(0, 0, 0, h);
  vert.addColorStop(0, 'rgba(255,255,255,0.9)');
  vert.addColorStop(0.45, 'rgba(255,255,255,0.35)');
  vert.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = vert;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  textureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Slatted metallic floor ventilation grate texture with transparent gaps for under-glow.
 */
export function getVentGrateTexture(): THREE.CanvasTexture {
  const cacheKey = 'vent-grate';
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Outer metal frame
  ctx.fillStyle = '#252a32';
  ctx.fillRect(0, 0, w, 16);
  ctx.fillRect(0, h - 16, w, 16);
  ctx.fillRect(0, 0, 16, h);
  ctx.fillRect(w - 16, 0, 16, h);

  // Horizontal metal louvers leaving clear slots
  for (let y = 24; y < h - 20; y += 22) {
    ctx.fillStyle = '#2e343e';
    ctx.fillRect(14, y, w - 28, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(14, y, w - 28, 2);
  }

  // Central support bar
  ctx.fillStyle = '#20242b';
  ctx.fillRect(w * 0.5 - 5, 12, 10, h - 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  textureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Soft multi-lobe volumetric cloud puff sprite texture for the White Void sky
 * framing the colossal floating Pyramid monument.
 */
export function getCloudTexture(): THREE.CanvasTexture {
  const cacheKey = 'void:cloud-puff';
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const puffs = [
    { x: 0.5, y: 0.52, r: 0.36, a: 0.52 },
    { x: 0.34, y: 0.56, r: 0.28, a: 0.44 },
    { x: 0.67, y: 0.55, r: 0.29, a: 0.45 },
    { x: 0.46, y: 0.41, r: 0.25, a: 0.36 },
    { x: 0.58, y: 0.44, r: 0.24, a: 0.32 },
  ];

  for (const p of puffs) {
    const cx = p.x * size;
    const cy = p.y * size;
    const rad = p.r * size;
    const grad = ctx.createRadialGradient(cx, cy, rad * 0.08, cx, cy, rad);
    grad.addColorStop(0, `rgba(255,255,255,${p.a})`);
    grad.addColorStop(0.55, `rgba(232,236,244,${p.a * 0.55})`);
    grad.addColorStop(1, 'rgba(226,232,240,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Generates an intricate architectural floor/ceiling medallion for Sector C
 * featuring an inlaid Square & Compass (Escuadra y Compás), subtle mosaic
 * geometry, and hidden 3 · 5 · 7 · 9 and J / B ceremonial markings.
 */
export function getSacredEmblemTexture(accent = '#c084fc'): THREE.CanvasTexture {
  const cacheKey = `branchC:sacred-emblem:${accent}`;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Subtle dark-violet stone circular medallion base
  const baseGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 495);
  baseGrad.addColorStop(0, 'rgba(30, 22, 46, 0.92)');
  baseGrad.addColorStop(0.68, 'rgba(22, 16, 36, 0.88)');
  baseGrad.addColorStop(0.95, 'rgba(18, 13, 28, 0.45)');
  baseGrad.addColorStop(1, 'rgba(18, 13, 28, 0)');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 495, 0, Math.PI * 2);
  ctx.fill();

  // Hidden subtle checkered mosaic ring inside inner circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 352, 0, Math.PI * 2);
  ctx.clip();
  const tile = 32;
  for (let y = cy - 360; y < cy + 360; y += tile) {
    for (let x = cx - 360; x < cx + 360; x += tile) {
      const alt = (Math.floor(x / tile) + Math.floor(y / tile)) % 2 === 0;
      ctx.fillStyle = alt ? 'rgba(255,255,255,0.032)' : 'rgba(8,6,14,0.22)';
      ctx.fillRect(x, y, tile, tile);
    }
  }
  ctx.restore();

  // Concentric golden astrolabe rings & degree ticks
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 468, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.36)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 412, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 352, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Degree tick marks around outer band
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const major = i % 6 === 0;
    const r0 = major ? 416 : 434;
    const r1 = 464;
    ctx.strokeStyle = major ? 'rgba(251, 191, 36, 0.7)' : 'rgba(251, 191, 36, 0.25)';
    ctx.lineWidth = major ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Hidden cardinal numbers 3 · 5 · 7 · 9 & subtle J / B glyphs in the outer astrolabe band
  ctx.fillStyle = 'rgba(253, 224, 130, 0.78)';
  ctx.font = '600 32px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const glyphs: [string, number][] = [
    ['3', -Math.PI / 2],
    ['5', 0],
    ['7', Math.PI / 2],
    ['9', Math.PI],
  ];
  for (const [label, angle] of glyphs) {
    ctx.fillText(label, cx + Math.cos(angle) * 440, cy + Math.sin(angle) * 440);
  }
  ctx.fillStyle = 'rgba(216, 180, 254, 0.52)';
  ctx.font = '600 26px "JetBrains Mono", monospace';
  ctx.fillText('J', cx - 382, cy);
  ctx.fillText('B', cx + 382, cy);

  // Subtle geometric triangle & radiant lines behind the Square & Compass
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
    const px = cx + Math.cos(a) * 310;
    const py = cy + Math.sin(a) * 310;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();

  // ================= SQUARE (ESCUADRA — lower V pointing down) =================
  ctx.save();
  ctx.strokeStyle = '#fbbf24';
  ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
  ctx.lineWidth = 10;
  ctx.lineJoin = 'miter';

  // Outer & inner right-angle builder's square rotated 45 deg
  ctx.beginPath();
  ctx.moveTo(cx - 210, cy + 48);
  ctx.lineTo(cx, cy + 258);
  ctx.lineTo(cx + 210, cy + 48);
  ctx.lineTo(cx + 178, cy + 16);
  ctx.lineTo(cx, cy + 194);
  ctx.lineTo(cx - 178, cy + 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Precision ruler markings along the arms of the Square
  ctx.strokeStyle = 'rgba(255, 245, 200, 0.65)';
  ctx.lineWidth = 2;
  for (let step = 1; step <= 8; step++) {
    const t = step / 9;
    const lx = cx - 194 * t;
    const ly = cy + 226 - 194 * t;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + 10, ly - 10);
    ctx.stroke();

    const rx = cx + 194 * t;
    const ry = cy + 226 - 194 * t;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 10, ry - 10);
    ctx.stroke();
  }
  ctx.restore();

  // ================= COMPASS (COMPÁS — apex at top, two legs opening downward) =================
  ctx.save();
  ctx.strokeStyle = '#e4e4e7';
  ctx.fillStyle = 'rgba(228, 228, 238, 0.18)';
  ctx.lineWidth = 9;
  ctx.lineJoin = 'miter';

  // Left leg
  ctx.beginPath();
  ctx.moveTo(cx - 14, cy - 232);
  ctx.lineTo(cx - 196, cy + 166);
  ctx.lineTo(cx - 166, cy + 150);
  ctx.lineTo(cx + 2, cy - 198);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right leg
  ctx.beginPath();
  ctx.moveTo(cx + 14, cy - 232);
  ctx.lineTo(cx + 196, cy + 166);
  ctx.lineTo(cx + 166, cy + 150);
  ctx.lineTo(cx - 2, cy - 198);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Graduated arc bar linking the two compass legs
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy - 220, 210, Math.PI * 0.34, Math.PI * 0.66);
  ctx.stroke();

  // Compass hinge pivot circle at apex
  ctx.fillStyle = '#181326';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(cx, cy - 238, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(cx, cy - 238, 10, 0, Math.PI * 2);
  ctx.fill();

  // Center luminous geometric star/eye glyph inside the union
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.82)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy - 10, 48, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(253, 224, 130, 0.9)';
  ctx.font = '700 44px "JetBrains Mono", serif';
  ctx.fillText('G', cx, cy - 8);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  textureCache.set(cacheKey, tex);
  return tex;
}


