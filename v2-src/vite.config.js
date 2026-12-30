import { writeFileSync } from 'node:fs';
const BUILD = String(Date.now());
// version.json: açık sayfa yeni yayını fark edip kendini yeniler (GitHub Pages index.html'i ~10 dk önbellekte tutar)
export default {
  base: './',
  define: { __BUILD__: JSON.stringify(BUILD) },
  build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
  plugins: [{ name: 'version', closeBundle() { writeFileSync('dist/version.json', JSON.stringify({ v: BUILD })); } }],
};
