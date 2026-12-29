import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// Tek bir index.html üretir: çift tıklayınca internetsiz de çalışır.
export default defineConfig({ base: './', plugins: [viteSingleFile()], assetsInclude: ['**/*.glb', '**/*.hdr', '**/*.bin'], build: { target: 'es2022', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 2000 } });
