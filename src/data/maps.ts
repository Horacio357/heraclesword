import type {
  ArtworkItem,
  EditableBranchId,
  SectionMeta,
  SiteIdentity,
  ZoneConfig,
  ZoneId,
} from '../types/scene';

/**
 * Identidad editable desde el Panel Admin (#admin) o directamente acá.
 */
export const DEFAULT_IDENTITY: SiteIdentity = {
  brandTitle: 'Zektor 3-5-7/9',
  brandSubtitle: 'GALERÍA ARQUITECTÓNICA // PORTFOLIO INTERACTIVO',
  coreCode: 'NÚCLEO C-00 // ACCESO CONCEDIDO',
  coreTitle: 'Manifiesto del Núcleo',
  coreSubtitle: 'Arquitectura Digital & Experiencias 3D',
  coreDescription:
    'Has atravesado el Archivo y el Laboratorio para desbloquear la Cámara del Núcleo de Zektor 3-5-7/9. Este espacio reúne visión, arquitectura digital y desarrollo interactivo de vanguardia.\n\nExplorá cada sector, atravesá los portales de los proyectos en vivo o consultá directamente al Oráculo de la Pirámide.',
  coreCtaLabel: 'Portfolio / Contacto',
  coreCtaUrl: 'https://github.com',
  coreLinks: [
    { label: 'GitHub', url: 'https://github.com' },
    { label: 'LinkedIn', url: 'https://linkedin.com' },
  ],
  alwaysUnlockBranchC: false,
  showGameButton: true,
  autoPromptTraining: true,
  gameDifficulty: 'normal',
  adminPin: '',
  oracleSystemPrompt:
    'Eres la Pirámide Suprema de los Tres Anillos, el Oráculo del Sector C en Zektor 3-5-7/9. Hablas en español con tono sereno, cordial, sabio y levemente simbólico-arquitectónico (escuadra, compás, proporción, claridad). Ofreces consejos concretos, profundos y útiles en 3 a 5 oraciones claras, sin divagar ni ser genérico.',
  oracleApiKey: '',
};

export interface ThemePreset {
  id: string;
  label: string;
  description: string;
  sections: Record<EditableBranchId, SectionMeta>;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'brutalist-doom',
    label: 'Brutalista Doom',
    description: 'Ámbar industrial + Cian clínico + Núcleo violeta',
    sections: {
      branchA: { name: 'ARCHIVO', subtitle: 'Bóveda Industrial · Rojo-Ámbar', accent: '#ff6a2b' },
      branchB: { name: 'LABORATORIO', subtitle: 'Sala Limpia · Cian-Blanco', accent: '#00d4ff' },
      branchC: { name: 'CÁMARA DEL NÚCLEO', subtitle: 'Santuario Central · Violeta-Ámbar', accent: '#c084fc' },
    },
  },
  {
    id: 'cyber-noir',
    label: 'Cyber-Noir',
    description: 'Neón carmesí + Turquesa + Oro sintético',
    sections: {
      branchA: { name: 'DISTRITO ROJO', subtitle: 'Protocolo Nocturno · Carmesí', accent: '#f43f5e' },
      branchB: { name: 'RED NEURAL', subtitle: 'Nodos de Telemetría · Esmeralda', accent: '#2dd4bf' },
      branchC: { name: 'ORÁCULO', subtitle: 'Núcleo Dorado · Manifiesto', accent: '#fbbf24' },
    },
  },
  {
    id: 'editorial-museum',
    label: 'Museo Editorial',
    description: 'Terracota cálido + Azul acero + Amatista sobrio',
    sections: {
      branchA: { name: 'COLECCIÓN I', subtitle: 'Obras & Estudios', accent: '#ea580c' },
      branchB: { name: 'COLECCIÓN II', subtitle: 'Proyectos & Prototipos', accent: '#38bdf8' },
      branchC: { name: 'MANIFIESTO', subtitle: 'Visión & Contacto', accent: '#a855f7' },
    },
  },
  {
    id: 'bio-cyan',
    label: 'Bio-Laboratorio',
    description: 'Ámbar solar + Cian glaciar + Verde cuántico',
    sections: {
      branchA: { name: 'BIOMA SOLAR', subtitle: 'Energía & Materia', accent: '#f59e0b' },
      branchB: { name: 'CRIOGENIA', subtitle: 'Óptica & Precisión', accent: '#22d3ee' },
      branchC: { name: 'SÍNTESIS', subtitle: 'Cámara Terminal', accent: '#34d399' },
    },
  },
];

/**
 * Metadatos personalizables por sección desde el Panel Admin.
 */
export const DEFAULT_SECTIONS: Record<EditableBranchId, SectionMeta> = {
  branchA: {
    name: 'ARCHIVO',
    subtitle: 'Bóveda Industrial · Rojo-Ámbar',
    accent: '#ff6a2b',
  },
  branchB: {
    name: 'LABORATORIO',
    subtitle: 'Sala Limpia · Cian-Blanco',
    accent: '#00d4ff',
  },
  branchC: {
    name: 'CÁMARA DEL NÚCLEO',
    subtitle: 'Santuario Central · Violeta-Ámbar',
    accent: '#c084fc',
  },
};

/**
 * Definición centralizada de zonas y recorridos sobre rieles 3D unificados.
 */
export const ZONES: Record<ZoneId, ZoneConfig> = {
  void: {
    id: 'void',
    code: 'ZEKTOR 3-5-7/9',
    name: 'WHITE VOID',
    subtitle: 'Umbral de Acceso',
    accent: '#18181b',
    accentSoft: '#71717a',
    bgColor: '#f3f4f6',
    fogColor: '#f3f4f6',
    fogNear: 12,
    fogFar: 36,
    maxLateralYaw: 0.45,
    waypoints: [
      { t: 0, pos: [0, 1.68, 17.5], baseYaw: 0 },
      { t: 1, pos: [0, 1.68, 1.6], baseYaw: 0 },
    ],
  },
  hub: {
    id: 'hub',
    code: 'SECTOR 01',
    name: 'HUB CENTRAL',
    subtitle: 'Pasillo de Bifurcación',
    accent: '#e4e4e7',
    accentSoft: '#a1a1aa',
    bgColor: '#1b1d21',
    fogColor: '#23262c',
    fogNear: 8,
    fogFar: 34,
    maxLateralYaw: 1.62,
    waypoints: [
      { t: 0, pos: [0, 1.68, -0.6], baseYaw: 0 },
      { t: 0.65, pos: [0, 1.68, -10.5], baseYaw: 0 },
      { t: 1, pos: [0, 1.68, -15.0], baseYaw: 0 },
    ],
  },
  branchA: {
    id: 'branchA',
    code: 'RAMA A',
    name: 'ARCHIVO',
    subtitle: 'Bóveda Industrial · Rojo-Ámbar',
    accent: '#ff6a2b',
    accentSoft: '#ffad5a',
    bgColor: '#18110e',
    fogColor: '#241712',
    fogNear: 5,
    fogFar: 26,
    maxLateralYaw: 1.35,
    waypoints: [
      { t: 0, pos: [-5.6, 1.68, -15.0], baseYaw: Math.PI / 2 },
      { t: 0.52, pos: [-14.8, 1.68, -15.0], baseYaw: Math.PI / 2 },
      { t: 0.72, pos: [-19.2, 1.68, -15.0], baseYaw: Math.PI / 4 },
      { t: 0.82, pos: [-19.2, 1.68, -18.2], baseYaw: 0 },
      { t: 1, pos: [-19.2, 1.68, -23.6], baseYaw: 0 },
    ],
  },
  branchB: {
    id: 'branchB',
    code: 'RAMA B',
    name: 'LABORATORIO',
    subtitle: 'Sala Limpia · Cian-Blanco',
    accent: '#00d4ff',
    accentSoft: '#9beeff',
    bgColor: '#10181d',
    fogColor: '#17242c',
    fogNear: 6,
    fogFar: 28,
    maxLateralYaw: 1.35,
    waypoints: [
      { t: 0, pos: [5.6, 1.68, -15.0], baseYaw: -Math.PI / 2 },
      { t: 0.52, pos: [14.8, 1.68, -15.0], baseYaw: -Math.PI / 2 },
      { t: 0.72, pos: [19.2, 1.68, -15.0], baseYaw: -Math.PI / 4 },
      { t: 0.82, pos: [19.2, 1.68, -18.2], baseYaw: 0 },
      { t: 1, pos: [19.2, 1.68, -23.6], baseYaw: 0 },
    ],
  },
  branchC: {
    id: 'branchC',
    code: 'RAMA C // SECRETA',
    name: 'CÁMARA DEL NÚCLEO',
    subtitle: 'Santuario Central · Violeta-Ámbar',
    accent: '#c084fc',
    accentSoft: '#fbbf24',
    bgColor: '#110d1a',
    fogColor: '#1a1228',
    fogNear: 9,
    fogFar: 36,
    maxLateralYaw: Math.PI,
    waypoints: [
      { t: 0, pos: [0, 1.68, -20.5], baseYaw: 0 },
      { t: 0.25, pos: [0, 1.68, -23.9], baseYaw: 0 },
      { t: 0.42, pos: [3.05, 1.68, -25.1], baseYaw: 0.88 },
      { t: 0.56, pos: [3.2, 1.68, -28.6], baseYaw: 1.72 },
      { t: 0.72, pos: [0, 1.68, -31.8], baseYaw: Math.PI },
      { t: 0.86, pos: [-3.2, 1.68, -28.6], baseYaw: Math.PI + 1.42 },
      { t: 1, pos: [-3.05, 1.68, -25.0], baseYaw: Math.PI + 2.26 },
    ],
  },
};

export const ARTWORKS: ArtworkItem[] = [
  // ---- HUB CENTRAL: PASILLO DE ENTRADA (4 PROYECTOS REALES EN VIVO) ----
  {
    id: 'hub-01',
    zone: 'hub',
    code: 'WEB-01 // FITNESS & COACHING',
    title: 'Pablo Di Bello Coach',
    subtitle: 'Entrenamiento Personal · Planes & App Fitness',
    year: '2026',
    description:
      'Plataforma integral de entrenamiento personalizado, preparación fitness competitiva y capacitación para entrenadores e instituciones deportivas en Tucumán. Incluye tienda online de guías descargables, planes a medida, asistente virtual con IA y evaluación interactiva (db-app).',
    tags: ['Fitness', 'E-Commerce', 'Chatbot IA', 'Web'],
    visible: true,
    clickBehavior: 'modal',
    imageUrl: '/artworks/pablo-dibello.jpg',
    ctaLabel: 'Visitar pablodibellocoach.com',
    ctaUrl: 'https://pablodibellocoach.com/',
    proceduralVariant: 'monolith-grid',
    position: [-2.68, 1.92, -3.9],
    rotation: [0, Math.PI / 2, 0],
    normal: [1, 0, 0],
    width: 2.05,
    height: 1.38,
    inspectDistance: 2.05,
    accent: '#ff4d2e',
  },
  {
    id: 'hub-02',
    zone: 'hub',
    code: 'WEB-02 // E-COMMERCE',
    title: 'Tucumán Celíacos',
    subtitle: 'Tienda Online · Pastelería & Alimentos Sin TACC',
    year: '2026',
    description:
      'Tienda online de referencia en San Miguel de Tucumán especializada en pastelería artesanal, panificación y alimentos 100% libres de gluten. Cuenta con catálogo dinámico por categorías, fichas detalladas de productos y pedidos directos integrados con WhatsApp.',
    tags: ['E-Commerce', 'Sin TACC', 'Catálogo', 'WhatsApp'],
    visible: true,
    clickBehavior: 'modal',
    imageUrl: '/artworks/tucuman-celiacos.jpg',
    ctaLabel: 'Visitar tucumanceliacos.com',
    ctaUrl: 'https://www.tucumanceliacos.com/',
    proceduralVariant: 'orbital-telemetry',
    position: [2.68, 1.92, -3.9],
    rotation: [0, -Math.PI / 2, 0],
    normal: [-1, 0, 0],
    width: 2.05,
    height: 1.38,
    inspectDistance: 2.05,
    accent: '#00d4ff',
  },
  {
    id: 'hub-03',
    zone: 'hub',
    code: 'WEB-03 // MEDIO DIGITAL',
    title: 'Fijaciones.ar',
    subtitle: 'Tu Punto de Noticias · Portal de Actualidad',
    year: '2026',
    description:
      'Portal digital argentino de noticias e información nacional e internacional. Arquitectura editorial ágil con clasificación por categorías, publicación diaria continua, optimización SEO y lectura fluida en escritorio y dispositivos móviles.',
    tags: ['Portal Web', 'Editorial', 'Noticias', 'SEO'],
    visible: true,
    clickBehavior: 'modal',
    imageUrl: '/artworks/fijaciones-ar.jpg',
    ctaLabel: 'Recorrer fijaciones.ar',
    ctaUrl: 'https://fijaciones.ar/',
    embedInPortal: true,
    proceduralVariant: 'reactor-core',
    position: [-2.68, 1.92, -6.9],
    rotation: [0, Math.PI / 2, 0],
    normal: [1, 0, 0],
    width: 2.05,
    height: 1.38,
    inspectDistance: 2.05,
    accent: '#ff8a3d',
  },
  {
    id: 'hub-04',
    zone: 'hub',
    code: 'WEB-04 // TELECOM & ISP',
    title: 'Internet Cadillal',
    subtitle: 'Internet Inalámbrico · Cobertura & Soporte',
    year: '2026',
    description:
      'Sitio web comercial y de soporte para proveedor de internet inalámbrico de alta velocidad en El Cadillal y zonas rurales de Tucumán. Presenta planes mensuales, mapa interactivo de cobertura, servicio de instalación de antenas y asistente virtual con IA.',
    tags: ['Telecom', 'GIF Animado', 'Mapa', 'Chatbot IA'],
    visible: true,
    clickBehavior: 'modal',
    imageUrl: '/artworks/intercadillal.gif',
    isGif: true,
    ctaLabel: 'Visitar intercadillal.com',
    ctaUrl: 'https://intercadillal.com/',
    proceduralVariant: 'cryo-prism',
    position: [2.68, 1.92, -6.9],
    rotation: [0, -Math.PI / 2, 0],
    normal: [-1, 0, 0],
    width: 2.05,
    height: 1.38,
    inspectDistance: 2.05,
    accent: '#38e4ff',
  },

  // ---- RAMA A: ARCHIVO (ROJO-ÁMBAR) ----
  {
    id: 'arc-01',
    zone: 'branchA',
    code: 'APP-01 // ENTRENAMIENTO',
    title: 'H3RACL3S',
    subtitle: 'App Web Progresiva · Entrenamiento Inteligente',
    year: '2026',
    description:
      'Aplicación web progresiva (PWA) de entrenamiento de fuerza y seguimiento físico con estética dark-brutalista. Optimizada para celulares y escritorio, permite gestionar rutinas, progresión de cargas y rendimiento en vivo directamente desde el navegador.',
    tags: ['PWA', 'Fitness', 'Entrenamiento', 'App Web'],
    visible: true,
    clickBehavior: 'modal',
    imageUrl: '/artworks/h3racl3s.jpg',
    ctaLabel: 'Abrir app H3RACL3S',
    ctaUrl: 'https://h3racl3s.site/',
    embedInPortal: true,
    proceduralVariant: 'monolith-grid',
    position: [-8.8, 1.88, -17.32],
    rotation: [0, 0, 0],
    normal: [0, 0, 1],
    width: 2.35,
    height: 1.55,
    inspectDistance: 2.25,
    accent: '#ff6a2b',
  },
  {
    id: 'arc-02',
    zone: 'branchA',
    code: 'APP-02 // LEGALTECH',
    title: 'micontrato',
    subtitle: 'Contratos Legales en Minutos · Firma Digital',
    year: '2026',
    description:
      'Plataforma web legaltech para crear contratos legales personalizados para Argentina en minutos (inmobiliarios, laborales, comerciales y civiles) con firma digital incluida. Interfaz clara, rápida y lista como aplicación web progresiva.',
    tags: ['LegalTech', 'PWA', 'Firma Digital', 'Argentina'],
    visible: true,
    clickBehavior: 'modal',
    imageUrl: '/artworks/micontrato.jpg',
    ctaLabel: 'Visitar micontratos.com',
    ctaUrl: 'https://micontratos.com/',
    proceduralVariant: 'reactor-core',
    position: [-12.6, 1.88, -12.68],
    rotation: [0, Math.PI, 0],
    normal: [0, 0, -1],
    width: 2.35,
    height: 1.55,
    inspectDistance: 2.25,
    accent: '#ff8a3d',
  },
  {
    id: 'arc-03',
    zone: 'branchA',
    code: 'ARC-03 // BÓVEDA',
    title: 'Estratigrafía del Subnivel',
    subtitle: 'Sección Geológica y Compuertas',
    year: '2154',
    description:
      'Pieza central del Archivo. Documenta las cinco capas de blindaje vertical —inspiradas en compuertas de guillotina presurizadas— que aíslan cada corredor en caso de brecha estructural.',
    tags: ['Bóveda', 'Compuertas', '3D'],
    visible: true,
    ctaLabel: 'Abrir demo',
    ctaUrl: '',
    proceduralVariant: 'vault-strata',
    position: [-19.2, 1.98, -27.3],
    rotation: [0, 0, 0],
    normal: [0, 0, 1],
    width: 2.9,
    height: 1.85,
    inspectDistance: 2.7,
    accent: '#ff5226',
  },

  // ---- RAMA B: LABORATORIO (CIAN-BLANCO) ----
  {
    id: 'lab-01',
    zone: 'branchB',
    code: 'STUDIO-01 // AGENCIA 8-BIT',
    title: 'Saku Studio',
    subtitle: 'Estudio Digital · Web, Agentes IA & Software',
    year: '2026',
    description:
      'Estudio digital de estética retro 8-bit especializado en soluciones web modernas, agentes de Inteligencia Artificial, bots automatizados y desarrollo de software a medida. Combina creatividad interactiva con ingeniería de alto rendimiento.',
    tags: ['Estudio Web', 'Agentes IA', 'Bots', '8-Bit'],
    visible: true,
    clickBehavior: 'modal',
    imageUrl: '/artworks/sakustudio.jpg',
    ctaLabel: 'Explorar Saku Studio',
    ctaUrl: 'https://sakustudioo.com/',
    embedInPortal: true,
    proceduralVariant: 'bio-lattice',
    position: [8.8, 1.88, -17.32],
    rotation: [0, 0, 0],
    normal: [0, 0, 1],
    width: 2.35,
    height: 1.55,
    inspectDistance: 2.25,
    accent: '#00d4ff',
  },
  {
    id: 'lab-02',
    zone: 'branchB',
    code: 'WEB-06 // E-COMMERCE',
    title: 'Sobre Ruedas',
    subtitle: 'Patines Artísticos · Edea, Risport & Roll-Line',
    year: '2026',
    description:
      'Tienda especializada en patinaje artístico profesional en Argentina: botas Edea y Risport, planchas y ruedas Roll-Line. Permite armar tu patín a medida, consultar talles, recibir asesoramiento por WhatsApp y envíos a todo el país.',
    tags: ['E-Commerce', 'Patinaje', 'Catálogo', 'Argentina'],
    visible: true,
    clickBehavior: 'modal',
    imageUrl: '/artworks/sobreruedas.jpg',
    ctaLabel: 'Visitar sobreruedaspatin.com.ar',
    ctaUrl: 'https://sobreruedaspatin.com.ar/',
    proceduralVariant: 'orbital-telemetry',
    position: [12.6, 1.88, -12.68],
    rotation: [0, Math.PI, 0],
    normal: [0, 0, -1],
    width: 2.35,
    height: 1.55,
    inspectDistance: 2.25,
    accent: '#38e4ff',
  },
  {
    id: 'lab-03',
    zone: 'branchB',
    code: 'LAB-03 // NÚCLEO',
    title: 'Prisma Criogénico Delta',
    subtitle: 'Geometría de Cámara de Contención',
    year: '2155',
    description:
      'Representación de precisión del módulo terminal del Laboratorio. Combina iluminación difusa de espectro frío con paneles modulares de aluminio anodizado para preservación de muestras críticas.',
    tags: ['Criogenia', 'Diseño', 'Contención'],
    visible: true,
    ctaLabel: 'Abrir demo',
    ctaUrl: '',
    proceduralVariant: 'cryo-prism',
    position: [19.2, 1.98, -27.3],
    rotation: [0, 0, 0],
    normal: [0, 0, 1],
    width: 2.9,
    height: 1.85,
    inspectDistance: 2.7,
    accent: '#00c8ff',
  },
];

export function sampleZoneRail(
  zoneId: ZoneId,
  progress: number
): { pos: [number, number, number]; baseYaw: number } {
  const waypoints = ZONES[zoneId].waypoints;
  const clamped = Math.max(0, Math.min(1, progress));

  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    if (clamped >= a.t && clamped <= b.t) {
      const span = b.t - a.t || 1;
      const localT = (clamped - a.t) / span;
      const smoothT =
        Math.abs(b.baseYaw - a.baseYaw) > 0.01
          ? localT * localT * (3 - 2 * localT)
          : localT;

      return {
        pos: [
          a.pos[0] + (b.pos[0] - a.pos[0]) * localT,
          a.pos[1] + (b.pos[1] - a.pos[1]) * localT,
          a.pos[2] + (b.pos[2] - a.pos[2]) * localT,
        ],
        baseYaw: a.baseYaw + (b.baseYaw - a.baseYaw) * smoothT,
      };
    }
  }

  const last = waypoints[waypoints.length - 1];
  return { pos: [...last.pos], baseYaw: last.baseYaw };
}
