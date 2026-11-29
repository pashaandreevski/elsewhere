import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

interface OfflineManifestEntry {
  url: string;
  bytes: number;
}

interface OfflineManifest {
  buildId: string;
  totalBytes: number;
  files: OfflineManifestEntry[];
}

function walkDistFiles(rootDir: string, currentDir = rootDir): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(currentDir, { withFileTypes: true })) {
    const fullPath = join(currentDir, entry.name);
    const rel = relative(rootDir, fullPath).split(sep).join('/');
    if (entry.isDirectory()) {
      // Exclude video/ from offline pack (videos fall back to illustrated stills with Ken Burns)
      if (rel === 'video' || rel.startsWith('video/')) continue;
      results.push(...walkDistFiles(rootDir, fullPath));
    } else if (entry.isFile()) {
      if (
        rel === 'sw.js' ||
        rel === 'offline-manifest.json' ||
        entry.name === '.DS_Store' ||
        rel.startsWith('video/')
      ) {
        continue;
      }
      results.push(rel);
    }
  }
  return results;
}

function generateOfflineManifest(): Plugin {
  return {
    name: 'elsewhere-offline-manifest',
    apply: 'build',
    closeBundle() {
      const outDir = join(process.cwd(), 'dist');
      const relFiles = walkDistFiles(outDir).sort();
      const hash = createHash('sha256');
      const files: OfflineManifestEntry[] = [];
      let totalBytes = 0;

      const indexPath = join(outDir, 'index.html');
      const indexStat = statSync(indexPath, { throwIfNoEntry: false });
      if (!indexStat) {
        throw new Error('offline-manifest: dist/index.html missing.');
      }

      // Include root navigation entry './' so navigating to the folder URL works offline
      files.push({ url: './', bytes: indexStat.size });

      for (const rel of relFiles) {
        const abs = join(outDir, rel);
        const buf = readFileSync(abs);
        const bytes = buf.byteLength;
        const url = `./${rel}`;
        files.push({ url, bytes });
        totalBytes += bytes;
        hash.update(url).update('\0').update(String(bytes)).update('\0').update(buf);
      }

      const urls = new Set(files.map((f) => f.url));
      const hasMainJs = files.some((f) => /^\.\/assets\/index-.*\.js$/.test(f.url));
      if (!urls.has('./') || !urls.has('./index.html') || !hasMainJs) {
        throw new Error(
          'offline-manifest validation failed: required ./, ./index.html, or ./assets/index-*.js missing.'
        );
      }

      const manifest: OfflineManifest = {
        buildId: hash.digest('hex').slice(0, 12),
        totalBytes,
        files,
      };

      writeFileSync(join(outDir, 'offline-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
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
  plugins: [generateOfflineManifest()],
});
