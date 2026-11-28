# Unstable Archive

A fan-made Unstable SMP video archive built with React 18, Vite, plain JavaScript, and CSS variables.

## Run locally
```bash
npm install
npm run dev
```
Build with `npm run build`; Vite outputs to `site/` for this repository's GitHub Pages branch deployment. The root `index.html` forwards visitors to the built site.

## Add videos
Edit only `src/data/videos.json`. Each entry has `id`, `title`, `creator`, `url`, `thumbnail`, `date` (ISO format recommended), and `tags` (array). The app derives search, creator/tag filters, and sorting from this file. The existing 163 episode entries were preserved and merged with additional unique videos in the repository feed snapshot.

## Pages
The Build Unstable Archive workflow builds the app and commits its `site/` output. Keep GitHub Pages configured for deploy from the `main` branch, root folder. The root page redirects to `/Unstable-smp-videos/site/`.

Independent fan-made project; not affiliated with Mojang, the Unstable SMP, or its creators. Videos open on their original YouTube pages.
