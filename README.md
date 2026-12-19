# SECTOR 00 — Arquitectura 3D Interactiva (Doom-Inspired MVP)

Aplicación web 3D interactiva, fluida y responsive inspirada en la estética arquitectónica brutalista/sci-fi de Doom.

## Stack
- **React 18 + TypeScript + Vite**
- **Tailwind CSS**
- **Three.js + `@react-three/fiber` + `@react-three/drei`**
- **Web Audio API** (sintetizador procedural ligero, silenciado por defecto)

## Instalación y Ejecución
```bash
npm install
npm run dev
```

Build de producción:
```bash
npm run build
npm run preview
```

## Controles
- **Scroll / Rueda / `W` `S` / `↑` `↓`**: avanzar o retroceder suavemente por cada corredor.
- **Arrastrar con mouse / Swipe táctil / `A` `D` / `←` `→`**: girar la vista lateralmente (clave en la bifurcación del Hub).
- **Clic en puertas**: abre compuertas verticales (de arriba hacia abajo) y cruza al sector.
- **Clic en cuadros**: zoom suave hacia la obra y apertura del modo lectura (`ESC` para cerrar).
- **HUD / Minimapa**: navegación rápida directa entre `Void`, `Hub`, `Archivo` y `Laboratorio` y toggle de audio.

## Cómo reemplazar las imágenes de los cuadros
1. Colocá tus imágenes (`.jpg`, `.png` o `.webp`) dentro de `public/artworks/`.
2. Abrí `src/data/maps.ts` y agregá o descomentá `imageUrl` en el cuadro que quieras personalizar:
   ```ts
   imageUrl: '/artworks/mi-obra.jpg',
   ```
3. Si `imageUrl` se omite (o el archivo no existe), la app genera automáticamente una lámina arquitectónica procedural en alta resolución (`1024×680`) sin enlaces externos rotos.
