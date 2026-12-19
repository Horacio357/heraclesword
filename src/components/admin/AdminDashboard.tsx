import { useEffect, useRef, useState, type DragEvent } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  Film,
  Gamepad2,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  ArtworkItem,
  EditableBranchId,
  GalleryContentState,
  GameDifficulty,
  SectionMeta,
  SiteIdentity,
} from '../../types/scene';
import { THEME_PRESETS } from '../../data/maps';
import { getProceduralArtDataUrl } from '../../three/textures';
import {
  deleteMediaBlob,
  estimateStorageUsage,
  saveMediaBlob,
} from '../../storage/galleryDb';

interface AdminDashboardProps {
  content: GalleryContentState;
  onUpdateIdentity: (patch: Partial<SiteIdentity>) => void;
  onUpdateSection: (branch: EditableBranchId, patch: Partial<SectionMeta>) => void;
  onApplyPreset: (sections: Record<EditableBranchId, SectionMeta>) => void;
  onUpdateArtwork: (id: string, patch: Partial<ArtworkItem>) => void;
  onSwapArtworks: (idA: string, idB: string) => void;
  onImportState: (imported: GalleryContentState) => void;
  onResetAll: () => void;
  onExitAdmin: (jumpZone?: 'void' | 'hub' | 'branchA' | 'branchB' | 'branchC') => void;
}

type AdminSectionTab = 'overview' | 'identity' | 'branchA' | 'branchB' | 'branchC';

const COLOR_PRESETS: Record<EditableBranchId, string[]> = {
  branchA: ['#ff6a2b', '#ef4444', '#f59e0b', '#fb7185', '#ea580c'],
  branchB: ['#00d4ff', '#38bdf8', '#2dd4bf', '#60a5fa', '#a5f3fc'],
  branchC: ['#c084fc', '#fbbf24', '#a855f7', '#ec4899', '#34d399'],
};

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Error leyendo imagen'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagen inválida'));
      img.onload = () => {
        const maxDim = 1600;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AdminDashboard({
  content,
  onUpdateIdentity,
  onUpdateSection,
  onApplyPreset,
  onUpdateArtwork,
  onSwapArtworks,
  onImportState,
  onResetAll,
  onExitAdmin,
}: AdminDashboardProps) {
  const { identity, sections, artworks } = content;

  const [pinVerified, setPinVerified] = useState(!identity.adminPin);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const [tab, setTab] = useState<AdminSectionTab>('overview');
  const [editingArtId, setEditingArtId] = useState<string>('arc-01');
  const [tagsDraft, setTagsDraft] = useState<string>('');
  const [dragOver, setDragOver] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [storage, setStorage] = useState<{ usedMB: number; quotaMB: number } | null>(null);

  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void estimateStorageUsage().then(setStorage);
  }, [content]);

  // Select first artwork of branch when switching between branchA & branchB tabs
  useEffect(() => {
    if (tab === 'branchA' || tab === 'branchB') {
      const inTab = artworks.some((a) => a.zone === tab && a.id === editingArtId);
      if (!inTab) {
        const first = artworks.find((a) => a.zone === tab);
        if (first) setEditingArtId(first.id);
      }
      setStatusMsg(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  // Sync comma-separated tags draft when selecting a different artwork slot
  useEffect(() => {
    const found = artworks.find((a) => a.id === editingArtId);
    setTagsDraft((found?.tags ?? []).join(', '));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingArtId]);

  // Optional PIN Gate
  if (identity.adminPin && !pinVerified) {
    return (
      <div className="flex h-[100dvh] w-screen items-center justify-center bg-zinc-950 p-4 text-zinc-100">
        <div className="w-full max-w-sm rounded-xl border border-white/15 bg-zinc-900/90 p-6 shadow-2xl">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-amber-400">
            <Lock className="h-4 w-4" /> Acceso Admin Protegido
          </div>
          <p className="mt-2 text-xs text-zinc-400">
            Ingresá el PIN configurado para editar el contenido de la galería.
          </p>
          <input
            type="password"
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value);
              setPinError(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (pinInput === identity.adminPin) setPinVerified(true);
                else setPinError(true);
              }
            }}
            placeholder="PIN"
            className="mt-4 w-full rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 font-mono text-sm text-white outline-none focus:border-amber-400"
          />
          {pinError && (
            <p className="mt-1.5 font-mono text-[11px] text-rose-400">PIN incorrecto.</p>
          )}
          <div className="mt-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onExitAdmin()}
              className="rounded-lg border border-white/15 px-3 py-2 font-mono text-[11px] uppercase text-zinc-300 hover:bg-white/10"
            >
              Volver 3D
            </button>
            <button
              type="button"
              onClick={() => {
                if (pinInput === identity.adminPin) setPinVerified(true);
                else setPinError(true);
              }}
              className="rounded-lg bg-amber-500 px-4 py-2 font-mono text-[11px] font-semibold uppercase text-zinc-950 hover:bg-amber-400"
            >
              Desbloquear
            </button>
          </div>
        </div>
      </div>
    );
  }

  const branchTabArtworks =
    tab === 'branchA' || tab === 'branchB'
      ? artworks.filter((a) => a.zone === tab)
      : [];

  const activeArt =
    branchTabArtworks.find((a) => a.id === editingArtId) ?? branchTabArtworks[0] ?? null;

  const handleMediaFile = async (file: File) => {
    if (!activeArt) return;
    setStatusMsg('Guardando archivo en IndexedDB...');
    try {
      if (file.type.startsWith('video/')) {
        const blobKey = `video_${activeArt.id}_${Date.now()}`;
        await saveMediaBlob(blobKey, file);
        const blobUrl = URL.createObjectURL(file);
        if (activeArt.videoBlobKey) {
          await deleteMediaBlob(activeArt.videoBlobKey);
        }
        onUpdateArtwork(activeArt.id, { videoUrl: blobUrl, videoBlobKey: blobKey });
        setStatusMsg(`Video "${file.name}" guardado en IndexedDB y activo en 3D.`);
      } else if (file.type.startsWith('image/')) {
        const dataUrl = await compressImageFile(file);
        if (activeArt.videoBlobKey) {
          await deleteMediaBlob(activeArt.videoBlobKey);
        }
        onUpdateArtwork(activeArt.id, {
          imageUrl: dataUrl,
          videoUrl: undefined,
          videoBlobKey: undefined,
        });
        setStatusMsg(`Imagen "${file.name}" optimizada y guardada en IndexedDB.`);
      } else {
        setStatusMsg('Formato no soportado. Usá .jpg, .png, .webp, .mp4 o .webm.');
      }
      void estimateStorageUsage().then(setStorage);
    } catch {
      setStatusMsg('No se pudo procesar el archivo.');
    }
  };

  const handleAddGalleryImages = async (files: FileList) => {
    if (!activeArt || files.length === 0) return;
    setStatusMsg('Optimizando fotos para la galería...');
    try {
      const added: string[] = [];
      for (const f of Array.from(files)) {
        if (f.type.startsWith('image/')) {
          added.push(await compressImageFile(f));
        }
      }
      if (added.length > 0) {
        const nextGallery = [...(activeArt.galleryImages ?? []), ...added];
        onUpdateArtwork(activeArt.id, { galleryImages: nextGallery });
        setStatusMsg(`Se agregaron ${added.length} foto(s) al carrusel de "${activeArt.title}".`);
        void estimateStorageUsage().then(setStorage);
      } else {
        setStatusMsg('Seleccioná archivos de imagen (.jpg, .png, .webp).');
      }
    } catch {
      setStatusMsg('Error procesando las imágenes de la galería.');
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) void handleMediaFile(f);
  };

  const buildExportJson = () =>
    JSON.stringify(
      {
        version: 3,
        identity,
        sections,
        artworks: artworks.map(
          ({
            id,
            zone,
            code,
            title,
            subtitle,
            year,
            description,
            tags,
            galleryImages,
            visible,
            imageUrl,
            videoUrl,
            ctaLabel,
            ctaUrl,
          }) => ({
            id,
            zone,
            code,
            title,
            subtitle,
            year,
            description,
            tags,
            galleryImages,
            visible: visible ?? true,
            imageUrl,
            videoUrl: videoUrl?.startsWith('blob:') ? '/artworks/video.mp4' : videoUrl,
            ctaLabel,
            ctaUrl,
          })
        ),
      },
      null,
      2
    );

  const handleCopyJson = () => {
    void navigator.clipboard.writeText(buildExportJson());
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([buildExportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zektor-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJsonFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<GalleryContentState>;
      const mergedArtworks = artworks.map((base) => {
        const match = parsed.artworks?.find((a) => a.id === base.id);
        return match
          ? {
              ...base,
              code: match.code ?? base.code,
              title: match.title ?? base.title,
              subtitle: match.subtitle ?? base.subtitle,
              year: match.year ?? base.year,
              description: match.description ?? base.description,
              tags: match.tags ?? base.tags,
              galleryImages: match.galleryImages ?? base.galleryImages,
              visible: match.visible ?? true,
              imageUrl: match.imageUrl,
              videoUrl: match.videoUrl,
              ctaLabel: match.ctaLabel ?? base.ctaLabel,
              ctaUrl: match.ctaUrl ?? base.ctaUrl,
            }
          : base;
      });
      onImportState({
        identity: { ...identity, ...(parsed.identity ?? {}) },
        sections: {
          branchA: { ...sections.branchA, ...(parsed.sections?.branchA ?? {}) },
          branchB: { ...sections.branchB, ...(parsed.sections?.branchB ?? {}) },
          branchC: { ...sections.branchC, ...(parsed.sections?.branchC ?? {}) },
        },
        artworks: mergedArtworks,
      });
      setStatusMsg('Backup JSON importado correctamente.');
    } catch {
      setStatusMsg('El archivo JSON no tiene un formato válido.');
    }
  };

  const inputClass =
    'w-full rounded-lg border border-white/15 bg-zinc-900/90 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-white/45';

  const navItems: { id: AdminSectionTab; label: string; dot?: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Resumen', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'identity', label: 'Portada & Hub', icon: <Shield className="h-4 w-4" /> },
    { id: 'branchA', label: `Rama A · ${sections.branchA.name}`, dot: sections.branchA.accent, icon: <Layers className="h-4 w-4" /> },
    { id: 'branchB', label: `Rama B · ${sections.branchB.name}`, dot: sections.branchB.accent, icon: <Layers className="h-4 w-4" /> },
    { id: 'branchC', label: `Rama C · ${sections.branchC.name}`, dot: sections.branchC.accent, icon: <Sparkles className="h-4 w-4" /> },
  ];

  return (
    <div className="admin-scroll flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#0c0d11] text-zinc-100 md:flex-row">
      {/* ================= SIDEBAR (Desktop) / TOP STRIP (Mobile) ================= */}
      <aside className="flex shrink-0 flex-col border-b border-white/10 bg-zinc-950/90 md:w-64 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5 md:px-5 md:py-5">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-amber-400">
              CMS // ESTUDIO
            </div>
            <div className="font-mono text-sm font-semibold tracking-wider text-white">
              {identity.brandTitle}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onExitAdmin()}
            className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-white transition hover:bg-white/20 md:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> 3D
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex gap-1 overflow-x-auto p-2 md:flex-1 md:flex-col md:overflow-visible md:p-3">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left font-mono text-xs transition ${
                  active
                    ? 'bg-white/15 font-semibold text-white'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100'
                }`}
              >
                {item.dot ? (
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.dot }} />
                ) : (
                  <span className="opacity-75">{item.icon}</span>
                )}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Desktop Back to 3D CTA */}
        <div className="hidden border-t border-white/10 p-3 md:block">
          <button
            type="button"
            onClick={() => onExitAdmin()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-zinc-950 transition hover:bg-zinc-200"
          >
            <ArrowLeft className="h-4 w-4" /> Volver al Mundo 3D
          </button>
        </div>
      </aside>

      {/* ================= MAIN SCROLLABLE WORKSPACE ================= */}
      <main className="flex-1 overflow-y-auto p-4 pb-16 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-5xl space-y-6">
          {statusMsg && (
            <div className="flex items-center justify-between rounded-lg border border-emerald-500/35 bg-emerald-950/40 px-4 py-2.5 font-mono text-xs text-emerald-300">
              <span>{statusMsg}</span>
              <button type="button" onClick={() => setStatusMsg(null)} className="opacity-60 hover:opacity-100">
                ✕
              </button>
            </div>
          )}

          {/* ================= TAB 1: OVERVIEW ================= */}
          {tab === 'overview' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-sans text-2xl font-semibold text-white">
                    Panel de Contenido 3D
                  </h1>
                  <p className="mt-1 text-sm text-zinc-400">
                    Editá textos, colores, imágenes y videos por sección. Todo se guarda en IndexedDB.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onExitAdmin('hub')}
                  className="rounded-lg border border-white/20 bg-white/10 px-4 py-2 font-mono text-xs uppercase tracking-wider text-white hover:bg-white/20"
                >
                  Previsualizar Hub 3D →
                </button>
              </div>

              {/* Section summary cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-zinc-900/60 p-4">
                  <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                    Sector 00 · Portada
                  </div>
                  <div className="mt-2 truncate font-mono text-base font-semibold text-white">
                    {identity.brandTitle}
                  </div>
                  <p className="mt-1 truncate text-xs text-zinc-400">{identity.brandSubtitle}</p>
                  <button
                    type="button"
                    onClick={() => setTab('identity')}
                    className="mt-3 font-mono text-[11px] uppercase text-amber-400 hover:underline"
                  >
                    Editar portada →
                  </button>
                </div>

                {(['branchA', 'branchB'] as const).map((bId) => {
                  const list = artworks.filter((a) => a.zone === bId);
                  const visibleCount = list.filter((a) => a.visible !== false).length;
                  const meta = sections[bId];
                  return (
                    <div key={bId} className="rounded-xl border border-white/10 bg-zinc-900/60 p-4">
                      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.accent }} />
                        {bId === 'branchA' ? 'Rama A' : 'Rama B'}
                      </div>
                      <div className="mt-2 font-mono text-base font-semibold text-white">
                        {meta.name}
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        {visibleCount} de {list.length} cuadros visibles
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab(bId)}
                        className="mt-3 font-mono text-[11px] uppercase hover:underline"
                        style={{ color: meta.accent }}
                      >
                        Nutrir contenido →
                      </button>
                    </div>
                  );
                })}

                <div className="rounded-xl border border-white/10 bg-zinc-900/60 p-4">
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: sections.branchC.accent }}
                    />
                    Rama C · Núcleo
                  </div>
                  <div className="mt-2 truncate font-mono text-base font-semibold text-white">
                    {identity.coreTitle}
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">
                    {identity.alwaysUnlockBranchC ? 'Acceso abierto' : 'Desbloqueo por exploración'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('branchC')}
                    className="mt-3 font-mono text-[11px] uppercase text-purple-300 hover:underline"
                  >
                    Editar manifiesto →
                  </button>
                </div>
              </div>

              {/* Storage & Backup Actions */}
              <div className="rounded-xl border border-white/10 bg-zinc-900/50 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Database className="h-5 w-5 text-emerald-400" />
                    <div>
                      <h2 className="font-mono text-xs font-semibold uppercase tracking-widest text-white">
                        Almacenamiento IndexedDB & Respaldo JSON
                      </h2>
                      <p className="text-xs text-zinc-400">
                        {storage
                          ? `Uso local estimado: ${storage.usedMB} MB de ${storage.quotaMB} MB disponibles`
                          : 'Almacenamiento local persistente activo para imágenes y videos.'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-4 py-2 font-mono text-xs uppercase tracking-wider text-white transition hover:bg-white/20"
                  >
                    <Download className="h-4 w-4" /> Exportar JSON
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-xs uppercase tracking-wider text-zinc-200 transition hover:bg-white/15"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                    {copied ? 'Copiado' : 'Copiar JSON'}
                  </button>
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="flex items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-500/15 px-4 py-2 font-mono text-xs uppercase tracking-wider text-amber-200 transition hover:bg-amber-500/25"
                  >
                    <Upload className="h-4 w-4" /> Importar JSON
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleImportJsonFile(f);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onResetAll();
                      setStatusMsg('Contenido restablecido a los valores de fábrica.');
                    }}
                    className="ml-auto flex items-center gap-2 rounded-lg border border-rose-500/35 bg-rose-950/35 px-4 py-2 font-mono text-xs uppercase tracking-wider text-rose-200 transition hover:bg-rose-900/50"
                  >
                    <RotateCcw className="h-4 w-4" /> Restablecer fábrica
                  </button>
                </div>
              </div>
            </>
          )}

          {/* ================= TAB 2: PORTADA & ACCESO ================= */}
          {tab === 'identity' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-sans text-2xl font-semibold text-white">Portada White Void & Acceso</h1>
                <p className="mt-1 text-sm text-zinc-400">
                  Personalizá la placa monolítica de entrada y las reglas de acceso a la Cámara Secreta.
                </p>
              </div>

              {/* Live preview of White Void monolith plate */}
              <div className="rounded-xl border border-zinc-300 bg-[#eceef2] p-6 text-center text-zinc-900 shadow-inner">
                <div className="mx-auto mb-3 h-1 w-14 bg-[#ff6a2b]" />
                <div className="font-mono text-2xl font-semibold tracking-wider sm:text-3xl">
                  {(identity.brandTitle || 'SECTOR 00').toUpperCase()}
                </div>
                <div className="mt-1.5 font-mono text-xs tracking-widest text-zinc-600">
                  {(identity.brandSubtitle || 'GALERÍA ARQUITECTÓNICA').toUpperCase()}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-zinc-900/60 p-5 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-mono text-xs uppercase text-zinc-400">
                    Título en Pórtico 3D
                  </label>
                  <input
                    type="text"
                    value={identity.brandTitle}
                    onChange={(e) => onUpdateIdentity({ brandTitle: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-xs uppercase text-zinc-400">
                    Subtítulo del Pórtico
                  </label>
                  <input
                    type="text"
                    value={identity.brandSubtitle}
                    onChange={(e) => onUpdateIdentity({ brandSubtitle: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-zinc-900/60 p-5 md:grid-cols-2">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-mono text-xs font-semibold uppercase text-white">
                      Acceso Directo a Rama C (Núcleo)
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">
                      Si lo activás, los visitantes podrán entrar a la Cámara del Núcleo sin tener que inspeccionar antes Rama A y B.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={identity.alwaysUnlockBranchC}
                    onChange={(e) => onUpdateIdentity({ alwaysUnlockBranchC: e.target.checked })}
                    className="mt-1 h-5 w-5 accent-purple-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-xs uppercase text-zinc-400">
                    PIN Opcional para #admin (vacío = libre)
                  </label>
                  <input
                    type="password"
                    value={identity.adminPin ?? ''}
                    onChange={(e) => onUpdateIdentity({ adminPin: e.target.value })}
                    placeholder="Ej: 1234 (dejar vacío para acceso libre)"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Experience & Game Controls */}
              <div className="space-y-4 rounded-xl border border-white/10 bg-zinc-900/60 p-5">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-amber-300">
                  <Gamepad2 className="h-4 w-4" /> Experiencia, Entrenamiento & Modo Juego
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="flex items-start justify-between gap-4 rounded-lg border border-white/10 bg-zinc-950/50 p-3.5">
                    <div>
                      <div className="font-mono text-xs font-semibold uppercase text-white">
                        Mostrar Botón "Jugar"
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        Desactivalo si querés usar el sitio únicamente como galería o portfolio sobrio.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={identity.showGameButton}
                      onChange={(e) => onUpdateIdentity({ showGameButton: e.target.checked })}
                      className="mt-1 h-5 w-5 accent-amber-500"
                    />
                  </div>

                  <div className="flex items-start justify-between gap-4 rounded-lg border border-white/10 bg-zinc-950/50 p-3.5">
                    <div>
                      <div className="font-mono text-xs font-semibold uppercase text-white">
                        Invitación de Entrenamiento
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        Muestra una tarjeta discreta en la primera visita ofreciendo la guía interactiva de 30s.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={identity.autoPromptTraining}
                      onChange={(e) => onUpdateIdentity({ autoPromptTraining: e.target.checked })}
                      className="mt-1 h-5 w-5 accent-cyan-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                    Dificultad del Modo Juego (Velocidad de oleadas y Jefes)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'easy', label: 'Suave', desc: 'Relajado' },
                        { id: 'normal', label: 'Normal', desc: 'Equilibrado' },
                        { id: 'hard', label: 'Intenso', desc: 'Rápido · Desafío' },
                      ] as { id: GameDifficulty; label: string; desc: string }[]
                    ).map((opt) => {
                      const active = identity.gameDifficulty === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onUpdateIdentity({ gameDifficulty: opt.id })}
                          className={`rounded-lg border px-3 py-2 text-left transition ${
                            active
                              ? 'border-amber-400/70 bg-amber-500/20 text-white'
                              : 'border-white/10 bg-zinc-950/60 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                          }`}
                        >
                          <div className="font-mono text-xs font-semibold uppercase">{opt.label}</div>
                          <div className="mt-0.5 text-[10px] opacity-75">{opt.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 1-Click Theme Presets */}
              <div className="space-y-4 rounded-xl border border-white/10 bg-zinc-900/60 p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-cyan-300">
                    <Palette className="h-4 w-4" /> Presets de Temática (1 clic)
                  </div>
                  <span className="font-mono text-[10px] text-zinc-500">
                    Actualiza nombres y acentos de Rama A, B y C
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {THEME_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onApplyPreset(preset.sections);
                        setStatusMsg(`Preset "${preset.label}" aplicado a las 3 ramas.`);
                      }}
                      className="flex flex-col items-start gap-2 rounded-xl border border-white/10 bg-zinc-950/65 p-3.5 text-left transition hover:border-white/35 hover:bg-zinc-900"
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-white">
                          {preset.label}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-3 w-3 rounded-full border border-white/30"
                            style={{ backgroundColor: preset.sections.branchA.accent }}
                          />
                          <span
                            className="h-3 w-3 rounded-full border border-white/30"
                            style={{ backgroundColor: preset.sections.branchB.accent }}
                          />
                          <span
                            className="h-3 w-3 rounded-full border border-white/30"
                            style={{ backgroundColor: preset.sections.branchC.accent }}
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-zinc-400">{preset.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 3 & 4: BRANCH A & BRANCH B ================= */}
          {(tab === 'branchA' || tab === 'branchB') && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-sans text-2xl font-semibold text-white">
                    {tab === 'branchA' ? 'Rama A' : 'Rama B'} — {sections[tab].name}
                  </h1>
                  <p className="mt-1 text-sm text-zinc-400">
                    Editá la identidad de esta ala y nutrí cada cuadro con imágenes, videos, textos y links.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onExitAdmin(tab)}
                  className="rounded-lg border border-white/20 bg-white/10 px-4 py-2 font-mono text-xs uppercase tracking-wider text-white hover:bg-white/20"
                >
                  Ver esta rama en 3D →
                </button>
              </div>

              {/* Section Metadata Bar */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-zinc-900/60 p-5 md:grid-cols-3">
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase text-zinc-400">
                    Nombre de la Sección
                  </label>
                  <input
                    type="text"
                    value={sections[tab].name}
                    onChange={(e) => onUpdateSection(tab, { name: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase text-zinc-400">
                    Subtítulo / Descripción breve
                  </label>
                  <input
                    type="text"
                    value={sections[tab].subtitle}
                    onChange={(e) => onUpdateSection(tab, { subtitle: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase text-zinc-400">
                    Color de Acento Lumínico
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={sections[tab].accent}
                      onChange={(e) => onUpdateSection(tab, { accent: e.target.value })}
                      className="h-9 w-11 cursor-pointer rounded border border-white/15 bg-transparent"
                    />
                    <div className="flex gap-1.5">
                      {COLOR_PRESETS[tab].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => onUpdateSection(tab, { accent: hex })}
                          className="h-6 w-6 rounded-full border border-white/25 transition hover:scale-110"
                          style={{ backgroundColor: hex }}
                          aria-label={`Elegir color ${hex}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Visual Artwork Cards Grid (Reorder + Visibility + Select) */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {branchTabArtworks.map((art, idx) => {
                  const selected = activeArt?.id === art.id;
                  const isHidden = art.visible === false;
                  const thumb =
                    art.imageUrl ||
                    getProceduralArtDataUrl(art.proceduralVariant, art.code, art.title, sections[tab].accent);

                  return (
                    <div
                      key={art.id}
                      onClick={() => setEditingArtId(art.id)}
                      className={`cursor-pointer overflow-hidden rounded-xl border transition ${
                        selected
                          ? 'border-white/50 bg-zinc-800/80 ring-1 ring-white/30'
                          : 'border-white/10 bg-zinc-900/60 hover:border-white/25'
                      } ${isHidden ? 'opacity-55' : ''}`}
                    >
                      <div className="relative aspect-[16/10] w-full bg-black">
                        {art.videoUrl ? (
                          <video
                            src={art.videoUrl}
                            muted
                            loop
                            autoPlay
                            playsInline
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img src={thumb} alt={art.title} className="h-full w-full object-cover" />
                        )}
                        <span className="absolute left-2 top-2 rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] text-zinc-200">
                          POS 0{idx + 1}
                        </span>
                        {art.videoUrl && (
                          <span className="absolute right-2 top-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[9px] uppercase text-amber-300">
                            VIDEO
                          </span>
                        )}
                      </div>

                      <div className="p-3">
                        <div className="truncate font-sans text-sm font-medium text-white">
                          {art.title}
                        </div>
                        <div className="mt-0.5 truncate font-mono text-[10px] text-zinc-400">
                          {art.code}
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateArtwork(art.id, { visible: isHidden });
                            }}
                            className="flex items-center gap-1 font-mono text-[10px] uppercase text-zinc-300 hover:text-white"
                            title={isHidden ? 'Mostrar en la pared 3D' : 'Ocultar cuadro en 3D'}
                          >
                            {isHidden ? <EyeOff className="h-3.5 w-3.5 text-rose-400" /> : <Eye className="h-3.5 w-3.5 text-emerald-400" />}
                            {isHidden ? 'Oculto' : 'Visible'}
                          </button>

                          {idx < branchTabArtworks.length - 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSwapArtworks(art.id, branchTabArtworks[idx + 1].id);
                              }}
                              className="flex items-center gap-1 rounded border border-white/15 px-2 py-0.5 font-mono text-[9px] uppercase text-zinc-300 hover:bg-white/10"
                              title="Intercambiar contenido con el siguiente espacio"
                            >
                              <ArrowLeftRight className="h-3 w-3" /> Mover
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Selected Artwork Detailed Editor */}
              {activeArt && (
                <div className="grid grid-cols-1 gap-6 rounded-xl border border-white/15 bg-zinc-900/70 p-5 lg:grid-cols-5">
                  {/* Left: Media Dropzone */}
                  <div className="space-y-3 lg:col-span-2">
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOver(true);
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={handleDrop}
                      className={`rounded-xl border-2 border-dashed p-5 text-center transition ${
                        dragOver
                          ? 'border-amber-400 bg-amber-500/10'
                          : 'border-white/15 bg-zinc-950/60 hover:border-white/30'
                      }`}
                    >
                      <Upload className="mx-auto h-6 w-6 text-zinc-400" />
                      <p className="mt-2 font-mono text-xs text-zinc-200">
                        Arrastrá imagen o video (.mp4 / .webm)
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        Guardado persistente en IndexedDB
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                        <label className="cursor-pointer rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-white hover:bg-white/20">
                          Subir archivo
                          <input
                            type="file"
                            accept="image/*,video/mp4,video/webm"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleMediaFile(f);
                            }}
                          />
                        </label>
                        {(activeArt.imageUrl || activeArt.videoUrl) && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (activeArt.videoBlobKey) {
                                await deleteMediaBlob(activeArt.videoBlobKey);
                              }
                              onUpdateArtwork(activeArt.id, {
                                imageUrl: undefined,
                                videoUrl: undefined,
                                videoBlobKey: undefined,
                              });
                              setStatusMsg('Restaurado arte procedural.');
                            }}
                            className="rounded-lg border border-white/15 px-3 py-1.5 font-mono text-[10px] uppercase text-zinc-400 hover:text-white"
                          >
                            Procedural
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 flex items-center gap-1.5 font-mono text-[10px] uppercase text-zinc-400">
                        <ImageIcon className="h-3.5 w-3.5" /> URL Imagen externa/pública
                      </label>
                      <input
                        type="text"
                        value={
                          activeArt.imageUrl?.startsWith('data:')
                            ? '[Imagen almacenada en IndexedDB]'
                            : activeArt.imageUrl ?? ''
                        }
                        onChange={(e) =>
                          onUpdateArtwork(activeArt.id, { imageUrl: e.target.value || undefined })
                        }
                        placeholder="/artworks/proyecto.jpg o https://..."
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="mb-1 flex items-center gap-1.5 font-mono text-[10px] uppercase text-zinc-400">
                        <Film className="h-3.5 w-3.5" /> URL Video .mp4 / .webm
                      </label>
                      <input
                        type="text"
                        value={
                          activeArt.videoUrl?.startsWith('blob:')
                            ? '[Video almacenado en IndexedDB]'
                            : activeArt.videoUrl ?? ''
                        }
                        onChange={(e) =>
                          onUpdateArtwork(activeArt.id, {
                            videoUrl: e.target.value || undefined,
                            videoBlobKey: undefined,
                          })
                        }
                        placeholder="/artworks/demo.mp4"
                        className={inputClass}
                      />
                    </div>

                    {/* Multi-Image Carousel Gallery Uploader */}
                    <div className="rounded-lg border border-white/10 bg-zinc-950/60 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-300">
                          Carrusel extra ({(activeArt.galleryImages ?? []).length})
                        </span>
                        <label className="flex cursor-pointer items-center gap-1 rounded border border-white/20 bg-white/10 px-2.5 py-1 font-mono text-[10px] uppercase text-white transition hover:bg-white/20">
                          <Plus className="h-3 w-3" /> Agregar fotos
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files) void handleAddGalleryImages(e.target.files);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>

                      {activeArt.galleryImages && activeArt.galleryImages.length > 0 ? (
                        <div className="mt-2.5 grid grid-cols-3 gap-2">
                          {activeArt.galleryImages.map((src, idx) => (
                            <div
                              key={`${activeArt.id}-gal-${idx}`}
                              className="group relative aspect-[16/10] overflow-hidden rounded border border-white/15 bg-black"
                            >
                              <img src={src} alt="" className="h-full w-full object-cover" />
                              <button
                                type="button"
                                onClick={() => {
                                  const next = (activeArt.galleryImages ?? []).filter(
                                    (_, i) => i !== idx
                                  );
                                  onUpdateArtwork(activeArt.id, { galleryImages: next });
                                }}
                                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/80 text-zinc-200 transition hover:bg-rose-600 hover:text-white"
                                aria-label="Eliminar foto del carrusel"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2 text-[11px] text-zinc-500">
                          Sumá fotos adicionales para navegarlas en carrusel al inspeccionar esta obra.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Copy & CTA Fields */}
                  <div className="space-y-3 lg:col-span-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                          Título de la Obra / Proyecto
                        </label>
                        <input
                          type="text"
                          value={activeArt.title}
                          onChange={(e) => onUpdateArtwork(activeArt.id, { title: e.target.value })}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                          Año
                        </label>
                        <input
                          type="text"
                          value={activeArt.year}
                          onChange={(e) => onUpdateArtwork(activeArt.id, { year: e.target.value })}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                          Código / Etiqueta
                        </label>
                        <input
                          type="text"
                          value={activeArt.code}
                          onChange={(e) => onUpdateArtwork(activeArt.id, { code: e.target.value })}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                          Subtítulo
                        </label>
                        <input
                          type="text"
                          value={activeArt.subtitle}
                          onChange={(e) => onUpdateArtwork(activeArt.id, { subtitle: e.target.value })}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 flex items-center gap-1.5 font-mono text-[10px] uppercase text-zinc-400">
                        <Tag className="h-3 w-3" /> Etiquetas / Tecnologías (separadas por coma)
                      </label>
                      <input
                        type="text"
                        value={tagsDraft}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setTagsDraft(raw);
                          const parsed = raw
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean);
                          onUpdateArtwork(activeArt.id, { tags: parsed });
                        }}
                        placeholder="Ej: WebGL, Arquitectura, 3D, Shaders"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                        Descripción Completa (Modal de lectura)
                      </label>
                      <textarea
                        rows={4}
                        value={activeArt.description}
                        onChange={(e) => onUpdateArtwork(activeArt.id, { description: e.target.value })}
                        className={inputClass}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                          Texto Botón de Acción
                        </label>
                        <input
                          type="text"
                          value={activeArt.ctaLabel ?? ''}
                          onChange={(e) => onUpdateArtwork(activeArt.id, { ctaLabel: e.target.value })}
                          placeholder="Ver demo / Proyecto"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                          URL del Botón (opcional)
                        </label>
                        <input
                          type="url"
                          value={activeArt.ctaUrl ?? ''}
                          onChange={(e) => onUpdateArtwork(activeArt.id, { ctaUrl: e.target.value })}
                          placeholder="https://..."
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 5: BRANCH C (NÚCLEO / MANIFIESTO) ================= */}
          {tab === 'branchC' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-sans text-2xl font-semibold text-white">
                    Rama C — {sections.branchC.name}
                  </h1>
                  <p className="mt-1 text-sm text-zinc-400">
                    Editá la Cámara del Núcleo, tu manifiesto personal y tus enlaces de contacto.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onExitAdmin('branchC')}
                  className="rounded-lg border border-purple-400/40 bg-purple-500/20 px-4 py-2 font-mono text-xs uppercase tracking-wider text-purple-100 hover:bg-purple-500/35"
                >
                  Ir a Cámara del Núcleo 3D →
                </button>
              </div>

              {/* Section name + accent */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-zinc-900/60 p-5 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase text-zinc-400">
                    Nombre de la Cámara
                  </label>
                  <input
                    type="text"
                    value={sections.branchC.name}
                    onChange={(e) => onUpdateSection('branchC', { name: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase text-zinc-400">
                    Color del Núcleo
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={sections.branchC.accent}
                      onChange={(e) => onUpdateSection('branchC', { accent: e.target.value })}
                      className="h-9 w-11 cursor-pointer rounded border border-white/15 bg-transparent"
                    />
                    <div className="flex gap-1.5">
                      {COLOR_PRESETS.branchC.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => onUpdateSection('branchC', { accent: hex })}
                          className="h-6 w-6 rounded-full border border-white/25 transition hover:scale-110"
                          style={{ backgroundColor: hex }}
                          aria-label={`Color ${hex}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Manifesto & Contact Links */}
              <div className="space-y-4 rounded-xl border border-white/10 bg-zinc-900/60 p-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                      Título del Manifiesto
                    </label>
                    <input
                      type="text"
                      value={identity.coreTitle}
                      onChange={(e) => onUpdateIdentity({ coreTitle: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                      Subtítulo
                    </label>
                    <input
                      type="text"
                      value={identity.coreSubtitle}
                      onChange={(e) => onUpdateIdentity({ coreSubtitle: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                    Texto / Biografía / Manifiesto
                  </label>
                  <textarea
                    rows={5}
                    value={identity.coreDescription}
                    onChange={(e) => onUpdateIdentity({ coreDescription: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                      Botón Principal CTA
                    </label>
                    <input
                      type="text"
                      value={identity.coreCtaLabel}
                      onChange={(e) => onUpdateIdentity({ coreCtaLabel: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                      URL Botón Principal
                    </label>
                    <input
                      type="url"
                      value={identity.coreCtaUrl}
                      onChange={(e) => onUpdateIdentity({ coreCtaUrl: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Extra contact links */}
                <div className="border-t border-white/10 pt-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-300">
                      Enlaces de Contacto Adicionales
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateIdentity({
                          coreLinks: [...identity.coreLinks, { label: 'Nuevo Link', url: 'https://' }],
                        })
                      }
                      className="flex items-center gap-1 rounded border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-[10px] uppercase text-white hover:bg-white/20"
                    >
                      <Plus className="h-3 w-3" /> Agregar enlace
                    </button>
                  </div>

                  <div className="space-y-2">
                    {identity.coreLinks.map((link, idx) => (
                      <div key={idx} className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={link.label}
                          onChange={(e) => {
                            const next = identity.coreLinks.map((l, i) =>
                              i === idx ? { ...l, label: e.target.value } : l
                            );
                            onUpdateIdentity({ coreLinks: next });
                          }}
                          placeholder="Etiqueta (Ej: Email, LinkedIn)"
                          className={`${inputClass} sm:w-44`}
                        />
                        <input
                          type="text"
                          value={link.url}
                          onChange={(e) => {
                            const next = identity.coreLinks.map((l, i) =>
                              i === idx ? { ...l, url: e.target.value } : l
                            );
                            onUpdateIdentity({ coreLinks: next });
                          }}
                          placeholder="https://... o mailto:..."
                          className={inputClass}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateIdentity({
                              coreLinks: identity.coreLinks.filter((_, i) => i !== idx),
                            });
                          }}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-950/30 text-rose-300 hover:bg-rose-900/50"
                          aria-label="Eliminar enlace"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
