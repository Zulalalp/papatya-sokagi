import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync } from 'fs';
const json = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')), version = json('./package.json').version;
// Yayındaki sürüm bilgisi: açık oyunlar bunu okuyup "Güncelleme geldi" der.
const surum = { name: 'surum', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'surum.json', source: JSON.stringify({ version, notes: json('./src/news.json') }) }); } };
// Tek bir index.html üretir: çift tıklayınca internetsiz de çalışır.
export default defineConfig({ base: './', define: { __SURUM__: JSON.stringify(version) }, plugins: [viteSingleFile(), surum], assetsInclude: ['**/*.glb', '**/*.hdr', '**/*.bin'], build: { target: 'es2022', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 2000 } });
