import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

function precacheBuildAssets(): Plugin {
  let assets: string[] = [];
  return {
    name: 'elsewhere-precache-build-assets',
    apply: 'build',
    generateBundle(_options, bundle) {
      assets = Object.keys(bundle)
        .filter((file) => file !== 'index.html')
        .sort()
        .map((file) => `./${file}`);
    },
    writeBundle(options) {
      const swPath = join(options.dir ?? 'dist', 'sw.js');
      const source = readFileSync(swPath, 'utf8');
      const buildId = createHash('sha256').update(assets.join('\n')).digest('hex').slice(0, 10);
      const output = source
        .replace("const BUILD_ID = 'dev';", `const BUILD_ID = '${buildId}';`)
        .replace('const BUILD_ASSETS = [];', `const BUILD_ASSETS = ${JSON.stringify(assets)};`);
      if (!output.includes(buildId) || output.includes('const BUILD_ASSETS = [];')) {
        throw new Error('sw.js precache placeholders not found; offline first visit would break.');
      }
      writeFileSync(swPath, output);
    },
  };
}

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
    sourcemap: false,
  },
  plugins: [precacheBuildAssets()],
});
