# Hannah Ball portfolio

Static site for Hannah Ball’s graphic design portfolio. The landing page opens a flipbook of pre-rendered page images. The portfolio PDF stays available as a download, and each page turn plays `mp3/turnPage.mp3`.

Netlify runs `npm run build` and publishes `_site`. The canonical URL is `https://hannahball.com/`.

## Local build

```bash
npm ci
npm run build
node scripts/check.mjs
```

The build copies the static files into `_site` and renders each portfolio page to WebP. GitHub Actions runs the same build on pull requests.
