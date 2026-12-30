import { defineConfig } from 'vite';

// This copy of SVG to 3D Print lives inside PLAyForge. `npm run build:svg3d` in the
// PLAyForge folder builds it into ../../svg3d, which the PLAyForge SVG 3D tab shows.
export default defineConfig({
  // Relative paths, so the built app works from any folder or web host.
  base: './',
  // manifold-3d ships its own WebAssembly file; let Vite serve it as-is.
  optimizeDeps: { exclude: ['manifold-3d'] },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500, outDir: '../../svg3d', emptyOutDir: true },
});
