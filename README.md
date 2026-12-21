# Unstable Archive

React + Vite archive of Unstable SMP videos from Wemmbu, Parrot, Spoke and FlameFrags.
Live: https://unstable-archive.netlify.app/

## Installable app (PWA)
- Install button on Home, in the sidebar and under **Install & settings**; iOS/Android/desktop steps are shown when the browser has no one-tap prompt.
- Icons live in `public/icons/` (SVG + PNG, maskable, Apple touch). `public/og-image.png` is the share image.
- `public/sw.js` is filled with a build id and precache list at build time (see `vite.config.js`). Works offline, shows an offline banner and an "Update now" prompt.
- Settings: spoiler mode (blurs titles/thumbnails) and backup export/import of favorites and progress.
- Wiki (31 pages), characters (6) and the world atlas (4 dimensions, 14 regions) are imported from the old site into `src/data`.

## Run locally
```bash
npm install
npm run dev        # http://localhost:5173/
npm run build
python3 scripts/validate-archive.py
```

## Data (`src/data`)
All content is JSON. Nothing is hardcoded in components. Keep ids unique and use YouTube video ids for videos.
- `videos.json`: `{ id, title, creatorId, uploadDate (YYYY-MM-DD), duration ("H:MM:SS"), thumbnail, arcIds[], tags[], summaryId, description, sourceUrl, verified }`
- `summaries.json`: `{ id, videoId, summary, importantEvents[], characterIds[], locationIds[] }`
- `arcs.json`: `{ id, title, description, startDate, endDate, featured, characterIds[], locationIds[], eventIds[] }`
- `characters.json`: `{ id, name, description, affiliations[], image, imageSource, arcIds[], relationships[{characterId,type,note}], verified }`
- `events.json`: `{ id, title, date, category, description, creatorIds[], characterIds[], arcIds[], videoIds[] }`
- `maps.json`: `{ id, name, description, image, sourceUrl }` / `locations.json`: `{ id, name, description, mapId, coordinates:{x,y} (percent), arcIds[], characterIds[], sourceUrl }`
- `wiki.json`: `{ id, title, category, summary, body, official, pageTitle, characterIds[], arcIds[], videoIds[], sources[{label,url}], cache }`
- `creators.json`: `{ id, name, handle, channelUrl, channelId, description, avatar, verified }`. `handle` drives the video updater.
- Each video also keeps its old `legacyId` (E001...) so favorites/watched marks from the previous site carry over.

Videos, arcs and the rest are linked by id. Characters and locations on a video page come from that video's summary.

## Automation (GitHub Actions)
1. Repo Settings > Pages > Source: **GitHub Actions** (required; the old "Deploy from a branch" setup would serve the unbuilt source).
2. No API key is needed. `update-videos` uses yt-dlp on each creator's `handle`, scans only the Videos and Streams tabs (no Shorts), and adds videos whose title or description mention Unstable SMP / Server / Universe. New videos start with no arc; assign `arcIds` by hand.
3. Optional: Settings > Variables > `WIKI_API_URL` (a verified MediaWiki `api.php`); also set `APP_CONFIG.wiki.apiUrl` in `src/app/AppConfig.js` for live lookups in the browser.

Workflows: `update-videos` (every 30 min), `update-wiki` (weekly), `validate-archive` (push/PR), `deploy` (push to main and after data updates).

## Auto-updates (what happens every 30 minutes)
`update-videos` runs these in order, then validates, commits and redeploys the site:
1. `scripts/update-videos.py` finds new videos on the four channels (title, creator, date, duration, description).
2. `scripts/import-timeline.py` pulls real summaries, "who" (characters), durations and the 206-character list from [unstable-atlas/timeline](https://github.com/unstable-atlas/timeline). Hand-written data is never overwritten. Run it locally any time (`--from DIR` uses a local checkout).
3. `scripts/enrich-videos.py` gives each new video an arc (the one covering its upload date / the creator's current arc), the characters named in its title and description, and an auto-written summary (flagged as auto until a real one arrives).
Thumbnails need no step: the app builds them from the YouTube id.

## Push notifications (work with the app closed)
A static site cannot send pushes by itself, so this uses Firebase Cloud Messaging (free, no subscriber limit). One-time setup:
1. console.firebase.google.com > Add project (turn Google Analytics off).
2. Project settings > General > Your apps > Web (`</>`) > register an app. Copy the `firebaseConfig` values into `src/app/AppConfig.js` > `push.firebase` (they are public).
3. Project settings > Cloud Messaging > Web Push certificates > Generate key pair. Copy the key into `push.vapidKey`.
4. Build > Firestore Database > Create database (production mode). Open the Rules tab, paste `firestore.rules` from this project, and Publish.
5. Project settings > Service accounts > Generate new private key (downloads a JSON file). In GitHub: repo Settings > Secrets and variables > Actions > New secret `FIREBASE_SERVICE_ACCOUNT`, and paste the whole JSON file as the value.
6. Commit, let Netlify redeploy, open the site > Settings > New video notifications > Turn on.
From then on, when the 30-minute `update-videos` job finds a new video it waits for the Netlify redeploy and sends a notification with the app icon, the video title, who uploaded it and its thumbnail (`scripts/send-push.py`; `--dry-run` prints what would be sent). Without the Firebase settings the app falls back to checking only while it is open.

## Theater popup and sky themes
- Every video card has a small play button: it opens the video in a big 16:9 popup (Esc closes; watched, next-in-arc and open-full-page buttons inside).
- Settings > Appearance > Sky theme: Classic, Night sky, Forest, Ocean, Nether, The End.

## Data and attribution
Episode summaries, character descriptions and the face sprite sheet come from the community project [unstable-atlas/timeline](https://github.com/unstable-atlas/timeline), whose text derives from the Unstable Universe Wiki (CC BY-SA 3.0; credit is shown in the app). That repo has no licence file, so consider asking its author before relying on the face sheet (delete `public/faces/` to fall back to letter avatars). Episode metadata and arc labels were imported from [unstable-atlas/timeline](https://github.com/unstable-atlas/timeline), which credits the Unstable Universe Wiki and has its own licensing/attribution terms. This archive is an independent fan project and is not affiliated with the creators or the server. Videos marked "Unverified metadata" come only from that snapshot; videos also present in the channel feed have verified titles and durations.

## Hosting anywhere
The app uses a relative base (`./`) and hash routing, so the contents of `dist/` work on GitHub Pages, Netlify, a custom domain or any static folder. Installing as an app needs HTTPS (all of those provide it). Set `VITE_BASE=/path/` at build time only if you need an absolute base.

## Video descriptions
Run the "Fill video descriptions" workflow (or `python3 scripts/fill-descriptions.py` locally with yt-dlp) to copy each video's YouTube description into `src/data/videos.json`. The video page shows it under "From the video description".

## Moment times inside videos
Edit `src/data/momentTimes.json` to show where a moment happens in a video (e.g. 3:23 to 3:44).
Key = moment id (from `moments.json`), then the video's episode id (its `episodes` entry):

```json
{ "m048": { "E051": "3:23-3:44" } }
```
The range shows next to the moment, and clicking it opens the video at the start time.

## Video comments
Comments come live from the YouTube Data API. Put your key in `comments-config.json` (`public/` before building, or directly in `dist/` before uploading):
`{ "apiKey": "YOUR_KEY" }`
Create the key in Google Cloud with **YouTube Data API v3** enabled, restricted to that API and to the website `https://unstable-archive.netlify.app/*`. The key is public in the browser, so keep both restrictions.

## Ownership and licence
(c) 2026 Unstable Archive (Sernoprimem-Coder). The original code and design are all rights reserved (see `LICENSE`).
This is an independent fan project: Unstable SMP and its videos belong to their creators, and wiki-derived text is CC BY-SA 3.0
(Unstable Universe Wiki). Official site: https://unstable-archive.netlify.app/ . Security notes and GitHub settings: `SECURITY.md`.
