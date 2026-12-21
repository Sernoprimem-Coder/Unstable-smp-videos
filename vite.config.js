import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

// GitHub Pages project site: https://sernoprimem-coder.github.io/Unstable-smp-videos/
// Relative base: works on GitHub Pages, Netlify, a custom domain or a plain folder (hash routing needs no rewrites).
// Override with VITE_BASE=/some-path/ if you ever need an absolute base.
const BASE = process.env.VITE_BASE || './';

// latest.json: the newest videos (id, title, uploader, date). The service worker and the app read it to notify about new uploads.
// It is not precached and is fetched network-first, so it is always as fresh as the last deploy.
function writeLatest(outDir) {
  try {
    const data = (n) => JSON.parse(fs.readFileSync(path.resolve('src/data', `${n}.json`), 'utf8'));
    const creators = Object.fromEntries(data('creators').map((c) => [c.id, c.name]));
    const videos = data('videos')
      .filter((v) => v.id && v.uploadDate)
      .sort((a, b) => String(b.uploadDate).localeCompare(String(a.uploadDate)) || String(a.id).localeCompare(String(b.id)))
      .slice(0, 15)
      .map((v) => ({ id: v.id, title: v.title, creatorId: v.creatorId, creator: creators[v.creatorId] || v.creatorId, uploadDate: v.uploadDate }));
    fs.writeFileSync(path.resolve(outDir, 'latest.json'), JSON.stringify({ generatedAt: new Date().toISOString(), videos }));
  } catch (e) { console.warn('latest.json not written:', e.message); }
}

// Nothing but the site itself may be published: no source maps, scripts, workflows, notes or copies of source files (e.g. "commentsService (1).js").
function stripDist(outDir) {
  const bad = /(\.map|\.py|\.ya?ml|\.md|\.jsx|\.env.*|package(-lock)?\.json)$|\(\d+\)\.[a-z]+$|commentsService|firestore\.rules/i;
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); return; }
    if (bad.test(e.name) && !/^manifest\.webmanifest$/.test(e.name)) { fs.rmSync(p); console.log('stripped from dist:', path.relative(outDir, p)); }
  });
  walk(path.resolve(outDir));
}

// After the build, fill the service worker with a build id and the list of files to precache.
function serviceWorkerPlugin() {
  let outDir = 'dist';
  return {
    name: 'ua-service-worker',
    apply: 'build',
    configResolved(cfg) { outDir = cfg.build.outDir; },
    closeBundle() {
      stripDist(outDir);
      const sw = path.resolve(outDir, 'sw.js');
      if (!fs.existsSync(sw)) return;
      writeLatest(outDir);
      const files = [];
      const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p); else files.push(path.relative(outDir, p).split(path.sep).join('/'));
      });
      walk(path.resolve(outDir));
      const precache = files.filter((f) => f !== 'sw.js' && f !== 'latest.json' && f !== 'comments-config.json' && !/\.map$/.test(f) && !/icons\/(icon-48|favicon-32)|og-image/.test(f));
      const build = Date.now().toString(36);
      const src = fs.readFileSync(sw, 'utf8')
        .replace("'__BUILD_ID__'", JSON.stringify(build))
        .replace("'__PRECACHE__'", JSON.stringify(precache));
      fs.writeFileSync(sw, src);
    },
  };
}

export default defineConfig({
  base: BASE,
  plugins: [react(), serviceWorkerPlugin()],
  build: { outDir: 'dist', sourcemap: false },
});
