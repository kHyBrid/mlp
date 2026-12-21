# My Little Website — Astro version

A small traditional personal website built with Astro, plain CSS, and native JavaScript. It includes a one-stroke grid puzzle game using Canvas.

## Requirements

- Node.js 22.23.4 or newer (see the current Astro installation documentation).
- npm

## Install and run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Astro in your terminal.

## Build and preview

```bash
npm run build
npm run preview
```

The generated static website is placed in `dist/`.

## GitHub Pages deployment

This project is configured for the repository `kHyBrid/mlp`:

- Site: `https://khybrid.github.io`
- Base path: `/mlp`
- Published URL: `https://khybrid.github.io/mlp/`

1. Push this project to the `main` branch of `kHyBrid/mlp`.
2. In GitHub, open **Settings → Pages**.
3. Set **Build and deployment → Source** to **GitHub Actions**.
4. The workflow in `.github/workflows/deploy.yml` will build and deploy the site on each push to `main`.

Run `npm install` locally before your first commit. This creates `package-lock.json`; include that file in Git so future installs and GitHub Actions use the same dependency versions.

## Project structure

```text
src/
├── components/       Shared header, navigation, and footer
├── layouts/          Shared page layout
├── pages/            File-based routes
│   ├── articles/
│   ├── projects/
│   ├── interests/
│   ├── links/
│   └── games/fill/   One-stroke puzzle page
├── scripts/          Browser-side game logic
└── styles/           Global and game CSS
public/               Static files copied as-is
```

## Add a character image (optional)

Put a transparent PNG named `starlight-head.png` in:

```text
public/games/fill/assets/starlight-head.png
```

The game uses an `S` placeholder when the image is missing.

## Add pages

Create an `.astro` file inside `src/pages/`. For example, `src/pages/notes/index.astro` becomes `/mlp/notes/`. Import `SiteLayout.astro` to reuse the site's header, navigation, footer, and global colors.

## Important when changing repository name

If the repository is renamed, update `base` in `astro.config.mjs` and the site URL if necessary.
