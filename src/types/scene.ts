export type ZoneId = 'void' | 'hub' | 'branchA' | 'branchB' | 'branchC';

export type DoorId =
  | 'void-entry'
  | 'hub-to-a'
  | 'hub-to-b'
  | 'hub-to-c'
  | 'branchA-mid'
  | 'branchB-mid';

export interface Waypoint {
  t: number;
  pos: [number, number, number];
  /** Base facing yaw in radians (0 = -Z, +PI/2 = -X, -PI/2 = +X) */
  baseYaw: number;
}

export interface ZoneConfig {
  id: ZoneId;
  code: string;
  name: string;
  subtitle: string;
  accent: string;
  accentSoft: string;
  bgColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  maxLateralYaw: number;
  waypoints: Waypoint[];
}

export interface SectionMeta {
  name: string;
  subtitle: string;
  accent: string;
}

export type EditableBranchId = 'branchA' | 'branchB' | 'branchC';

export type ProceduralArtVariant =
  | 'monolith-grid'
  | 'reactor-core'
  | 'vault-strata'
  | 'bio-lattice'
  | 'orbital-telemetry'
  | 'cryo-prism';

export type GameDifficulty = 'easy' | 'normal' | 'hard';

export type TrainingStepId = 'walk' | 'look' | 'inspect' | 'shoot' | 'done';

export type ArtworkClickBehavior = 'modal' | 'redirect' | 'both';

export interface ArtworkItem {
  id: string;
  zone: 'hub' | 'branchA' | 'branchB';
  code: string;
  title: string;
  subtitle: string;
  year: string;
  description: string;
  /** Etiquetas / tecnologías mostradas en el modal de lectura */
  tags?: string[];
  /** Imágenes o GIFs adicionales en carrusel dentro del modal */
  galleryImages?: string[];
  /** Toggle visibility of this frame from the Admin CMS (default true) */
  visible?: boolean;
  /** Real image / animated GIF URL, Data URL, or IndexedDB-backed Blob URL */
  imageUrl?: string;
  /** Optional IndexedDB blob key when a local animated GIF was uploaded in Admin */
  imageBlobKey?: string;
  /** True when the image asset is an animated GIF */
  isGif?: boolean;
  /** Real video URL (.mp4 / .webm) or IndexedDB-backed Blob object URL */
  videoUrl?: string;
  /** Optional IndexedDB blob key when a local video file was uploaded in Admin */
  videoBlobKey?: string;
  /** Action on click: open modal (text/images), redirect directly to ctaUrl, or both */
  clickBehavior?: ArtworkClickBehavior;
  /** Optional external project CTA / redirect URL */
  ctaLabel?: string;
  ctaUrl?: string;
  /** When true, opens ctaUrl inside the full-screen in-app portal iframe (for iframe-compatible sites) */
  embedInPortal?: boolean;
  proceduralVariant: ProceduralArtVariant;
  position: [number, number, number];
  rotation: [number, number, number];
  /** Outward normal vector pointing from the wall into the corridor */
  normal: [number, number, number];
  width: number;
  height: number;
  inspectDistance: number;
  accent: string;
}

export interface ContactLink {
  label: string;
  url: string;
}

export interface SiteIdentity {
  brandTitle: string;
  brandSubtitle: string;
  coreCode: string;
  coreTitle: string;
  coreSubtitle: string;
  coreDescription: string;
  coreCtaLabel: string;
  coreCtaUrl: string;
  coreLinks: ContactLink[];
  /** If true, Branch C is open to all visitors immediately without inspecting A + B */
  alwaysUnlockBranchC: boolean;
  /** Show or hide the Game Mode button for visitors */
  showGameButton: boolean;
  /** Show subtle Training Mode invitation banner on first visit */
  autoPromptTraining: boolean;
  /** Combat difficulty preset configured from Admin */
  gameDifficulty: GameDifficulty;
  /** Optional PIN protecting #admin access (empty string = disabled) */
  adminPin?: string;
  /** Optional custom personality/instructions for the Sector C Pyramid AI Oracle */
  oracleSystemPrompt?: string;
  /** Optional Gemini API key for local testing without Netlify Function env var */
  oracleApiKey?: string;
}

export interface GalleryContentState {
  identity: SiteIdentity;
  sections: Record<EditableBranchId, SectionMeta>;
  artworks: ArtworkItem[];
}

export interface HoverTarget {
  kind: 'door' | 'artwork' | 'artifact';
  id: string;
  title: string;
  actionHint: string;
  accent: string;
}

export interface ProximityAction {
  keyHint: string;
  label: string;
  accent: string;
  execute: () => void;
  secondaryAction?: {
    label: string;
    accent: string;
    execute: () => void;
  };
}

export interface PlayerTelemetry {
  x: number;
  z: number;
  yaw: number;
  progress: number;
  zone: ZoneId;
}

export type PowerUpKind = 'slowmo' | 'shield' | 'overcharge';

export type OracleStage = 'welcome' | 'chat';

export interface OracleMessage {
  role: 'user' | 'oracle';
  text: string;
  source?: 'gemini' | 'local';
}

export interface GameStateSnapshot {
  active: boolean;
  gameOver: boolean;
  wave: number;
  score: number;
  highScore: number;
  combo: number;
  shield: number;
  maxShield: number;
  kills: number;
  targetLocked: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  pyramidCharging: number;
  pyramidDefeated: boolean;
  activePowerUp: 'slowmo' | 'overcharge' | null;
  powerUpTimeLeft: number;
  bannerText: string | null;
  bannerAccent: string;
}

