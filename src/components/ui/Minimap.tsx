import type { ArtworkItem, DoorId, PlayerTelemetry, ZoneId } from '../../types/scene';

interface MinimapProps {
  telemetry: PlayerTelemetry;
  artworks: ArtworkItem[];
  inspectedIds: Set<string>;
  doorsOpen: Record<DoorId, boolean>;
  branchCUnlocked: boolean;
  onJumpZone: (zone: ZoneId) => void;
  lightMode: boolean;
}

/** Convert 3D world (x, z) to SVG (sx, sy) inside 168x164 viewBox */
function toSvg(x: number, z: number): [number, number] {
  const sx = 84 + x * 2.95;
  const sy = 104 + z * 2.55;
  return [sx, sy];
}

export function Minimap({
  telemetry,
  artworks,
  inspectedIds,
  doorsOpen,
  branchCUnlocked,
  onJumpZone,
  lightMode,
}: MinimapProps) {
  const [px, py] = toSvg(telemetry.x, telemetry.z);

  const dirX = -Math.sin(telemetry.yaw);
  const dirY = -Math.cos(telemetry.yaw);
  const angleDeg = (Math.atan2(dirY, dirX) * 180) / Math.PI;

  const isZone = (z: ZoneId) => telemetry.zone === z;

  return (
    <div
      className={`pointer-events-auto rounded-lg border backdrop-blur-md transition-colors duration-500 ${
        lightMode
          ? 'border-zinc-900/15 bg-white/75 text-zinc-800 shadow-sm'
          : 'border-white/15 bg-zinc-950/70 text-zinc-100 shadow-lg'
      } p-2`}
    >
      <div className="mb-1 flex items-center justify-between px-1">
        <span className="font-mono text-[9px] uppercase tracking-[0.18em] opacity-65">
          RADAR // MAPA
        </span>
        <span className="font-mono text-[9px] opacity-50">
          {telemetry.x.toFixed(0)}, {telemetry.z.toFixed(0)}
        </span>
      </div>

      <svg
        viewBox="0 0 168 164"
        className="h-[126px] w-[138px] sm:h-[146px] sm:w-[158px]"
        aria-label="Minimapa del complejo"
      >
        {/* Subtle radar grid */}
        <g stroke={lightMode ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)'} strokeWidth="0.6">
          {[28, 56, 84, 112, 140].map((x) => (
            <line key={`gx-${x}`} x1={x} y1={4} x2={x} y2={160} />
          ))}
          {[24, 52, 80, 108, 136].map((y) => (
            <line key={`gy-${y}`} x1={4} y1={y} x2={164} y2={y} />
          ))}
        </g>

        {/* WHITE VOID zone */}
        <g onClick={() => onJumpZone('void')} className="cursor-pointer">
          <rect
            x={73}
            y={104}
            width={22}
            height={50}
            rx={2}
            fill={
              isZone('void')
                ? lightMode
                  ? 'rgba(24,24,27,0.14)'
                  : 'rgba(255,255,255,0.2)'
                : lightMode
                  ? 'rgba(24,24,27,0.05)'
                  : 'rgba(255,255,255,0.05)'
            }
            stroke={isZone('void') ? (lightMode ? '#18181b' : '#ffffff') : 'rgba(148,163,184,0.35)'}
            strokeWidth={isZone('void') ? 1.4 : 0.8}
          />
          <text
            x={84}
            y={135}
            textAnchor="middle"
            className="font-mono text-[6.5px] tracking-widest"
            fill={lightMode ? '#3f3f46' : '#a1a1aa'}
          >
            VOID
          </text>
        </g>

        {/* HUB corridor + bifurcation chamber */}
        <g onClick={() => onJumpZone('hub')} className="cursor-pointer">
          <path
            d="M 76 104 L 76 77 L 71.5 77 L 71.5 54 L 96.5 54 L 96.5 77 L 92 77 L 92 104 Z"
            fill={
              isZone('hub')
                ? lightMode
                  ? 'rgba(24,24,27,0.2)'
                  : 'rgba(228,228,231,0.22)'
                : lightMode
                  ? 'rgba(24,24,27,0.08)'
                  : 'rgba(255,255,255,0.08)'
            }
            stroke={isZone('hub') ? (lightMode ? '#18181b' : '#f4f4f5') : 'rgba(161,161,170,0.45)'}
            strokeWidth={isZone('hub') ? 1.4 : 0.9}
          />
          <text
            x={84}
            y={68}
            textAnchor="middle"
            className="font-mono text-[6.5px] font-semibold"
            fill={lightMode ? '#18181b' : '#e4e4e7'}
          >
            HUB
          </text>
        </g>

        {/* SECRET BRANCH C: CÁMARA DEL NÚCLEO (North of Hub, z = -19.5..-33.5) */}
        <g
          onClick={() => branchCUnlocked && onJumpZone('branchC')}
          className={branchCUnlocked ? 'cursor-pointer' : 'cursor-not-allowed'}
        >
          <rect
            x={70.5}
            y={18.5}
            width={27}
            height={35.5}
            rx={2.5}
            fill={
              isZone('branchC')
                ? 'rgba(192,132,252,0.35)'
                : branchCUnlocked
                  ? 'rgba(192,132,252,0.14)'
                  : 'rgba(225,29,72,0.07)'
            }
            stroke={
              isZone('branchC')
                ? '#e9d5ff'
                : branchCUnlocked
                  ? '#c084fc'
                  : 'rgba(225,29,72,0.45)'
            }
            strokeWidth={isZone('branchC') ? 1.5 : 0.9}
            strokeDasharray={branchCUnlocked ? undefined : '2.5 2'}
          />
          {/* Core artifact diamond */}
          <circle
            cx={84}
            cy={34.5}
            r={3.2}
            fill={branchCUnlocked ? '#fbbf24' : 'rgba(225,29,72,0.45)'}
          />
          <text
            x={84}
            y={13.5}
            textAnchor="middle"
            className="font-mono text-[6px] font-semibold"
            fill={branchCUnlocked ? '#d8b4fe' : '#fb7185'}
          >
            {branchCUnlocked ? 'C · NÚCLEO' : 'C · SELLADO'}
          </text>
        </g>

        {/* RAMA A: ARCHIVO */}
        <g onClick={() => onJumpZone('branchA')} className="cursor-pointer">
          <path
            d="M 71.5 72 L 20.5 72 L 20.5 34 L 34.5 34 L 34.5 59.5 L 71.5 59.5 Z"
            fill={isZone('branchA') ? 'rgba(255,106,43,0.3)' : 'rgba(255,106,43,0.12)'}
            stroke={isZone('branchA') ? '#ff7c43' : 'rgba(255,106,43,0.55)'}
            strokeWidth={isZone('branchA') ? 1.5 : 0.9}
          />
          <text
            x={27.5}
            y={29.5}
            textAnchor="middle"
            className="font-mono text-[6.5px] font-semibold"
            fill="#ff7c43"
          >
            A · ARCH
          </text>
        </g>

        {/* RAMA B: LABORATORIO */}
        <g onClick={() => onJumpZone('branchB')} className="cursor-pointer">
          <path
            d="M 96.5 72 L 147.5 72 L 147.5 34 L 133.5 34 L 133.5 59.5 L 96.5 59.5 Z"
            fill={isZone('branchB') ? 'rgba(0,212,255,0.28)' : 'rgba(0,212,255,0.11)'}
            stroke={isZone('branchB') ? '#38e4ff' : 'rgba(0,212,255,0.55)'}
            strokeWidth={isZone('branchB') ? 1.5 : 0.9}
          />
          <text
            x={140.5}
            y={29.5}
            textAnchor="middle"
            className="font-mono text-[6.5px] font-semibold"
            fill="#00d4ff"
          >
            B · LAB
          </text>
        </g>

        {/* Door status markers */}
        <line
          x1={78}
          y1={104}
          x2={90}
          y2={104}
          stroke={doorsOpen['void-entry'] ? '#4ade80' : '#ff6a2b'}
          strokeWidth={2.2}
          strokeDasharray={doorsOpen['void-entry'] ? '2 2' : undefined}
        />
        <line
          x1={71.5}
          y1={61.5}
          x2={71.5}
          y2={70}
          stroke={doorsOpen['hub-to-a'] ? '#4ade80' : '#ff6a2b'}
          strokeWidth={2.2}
        />
        <line
          x1={96.5}
          y1={61.5}
          x2={96.5}
          y2={70}
          stroke={doorsOpen['hub-to-b'] ? '#4ade80' : '#00d4ff'}
          strokeWidth={2.2}
        />
        <line
          x1={79}
          y1={54}
          x2={89}
          y2={54}
          stroke={
            doorsOpen['hub-to-c']
              ? '#4ade80'
              : branchCUnlocked
                ? '#c084fc'
                : '#e11d48'
          }
          strokeWidth={2.3}
        />
        <line
          x1={34.5}
          y1={61.5}
          x2={34.5}
          y2={70}
          stroke={doorsOpen['branchA-mid'] ? '#4ade80' : '#ff6a2b'}
          strokeWidth={2}
        />
        <line
          x1={133.5}
          y1={61.5}
          x2={133.5}
          y2={70}
          stroke={doorsOpen['branchB-mid'] ? '#4ade80' : '#00d4ff'}
          strokeWidth={2}
        />

        {/* Artwork location markers (green ring when inspected) */}
        {artworks.map((art) => {
          const [ax, ay] = toSvg(art.position[0], art.position[2]);
          const seen = inspectedIds.has(art.id);
          return (
            <circle
              key={art.id}
              cx={ax}
              cy={ay}
              r={2.2}
              fill={seen ? '#4ade80' : art.accent}
              stroke="#09090b"
              strokeWidth={0.5}
            />
          );
        })}

        {/* Player FOV cone & live marker */}
        <g transform={`translate(${px}, ${py}) rotate(${angleDeg})`}>
          <path
            d="M 0 0 L 16 -8 A 18 18 0 0 1 16 8 Z"
            fill={lightMode ? 'rgba(24,24,27,0.22)' : 'rgba(255,255,255,0.28)'}
          />
          <circle
            r={3.2}
            fill={lightMode ? '#18181b' : '#ffffff'}
            stroke={lightMode ? '#ffffff' : '#09090b'}
            strokeWidth={1.1}
          />
        </g>
      </svg>
    </div>
  );
}
