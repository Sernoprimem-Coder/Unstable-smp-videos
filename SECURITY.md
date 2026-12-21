# Security and ownership notes

- **Official site:** https://unstable-archive.netlify.app/ (independent fan project, not affiliated with the creators).
- **Original work:** code and design are (c) 2026 Unstable Archive, all rights reserved (see `LICENSE`). Wiki-derived text is CC BY-SA 3.0.
- **Be honest about copying:** a website's front-end code is always downloadable by anyone who opens it. Minifying, hiding or blocking
  dev tools cannot prevent that, so this project does not try. What it does is keep the *repository*, the *private data and keys* and any
  *unpublished files* from leaking, add a clear licence and attribution, and make impersonation obvious.

## What is protected
- Source maps are off (`build.sourcemap: false` in `vite.config.js`), and `stripDist` removes stray files (copies of source, `.py`, `.yml`, `.md`, `.map`) from `dist` at build time.
- Secrets (`FIREBASE_SERVICE_ACCOUNT`, `GEMINI_API_KEY`, `YT_API_KEY`) live only in GitHub Secrets, never in the repo or the bundle. The Firebase *web* key in the bundle is public by design; protect it with API key restrictions and Firestore rules.
- `netlify.toml` sends security headers: a Content-Security-Policy (YouTube, Firebase, fonts, the comments worker and the wiki are allowed), HSTS, `nosniff`, `frame-ancestors 'none'`, a referrer policy and a permissions policy.
- GitHub Actions use the least permissions each job needs, and third-party actions are pinned to commit SHAs.

## Manual GitHub settings (cannot be changed from code)
1. Repository **Settings > General > Danger zone > Change visibility > Private** (the single biggest protection against code copying).
2. **Settings > Code security**: enable *Secret scanning*, *Push protection*, *Dependabot alerts* and *Dependabot security updates*.
3. **Settings > Actions > General**: set *Workflow permissions* to "Read repository contents" and allow only actions from this repo and GitHub.
4. **Settings > Branches**: protect `main` (require pull requests, block force-pushes) if others get access.
5. In Google Cloud Console, restrict the **YouTube API key** to the YouTube Data API v3 and the Firebase **web API key** to HTTP referrers `unstable-archive.netlify.app/*`.
6. Rotate any key that was ever committed, even if it was later deleted (it stays in git history).
