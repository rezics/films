# REZICS Films

Make a short product introduction from one row in [the film sheet](batch/products.tsv).
Preview the series in a browser, render landscape and portrait cuts, or assemble the
opening titles into a four-up reel. The 24 examples cover workspaces, apps and tools.
They are editorial concepts and make no release or access commitments.

## First run

Use Node 22.12 or newer and npm. Install FFmpeg with libx264 and FFprobe on the PATH for video.
Install Noto Sans SC and Noto Serif SC for the Chinese copy. Windows uses installed Chrome.
On other systems run `npx playwright install chromium` after `npm ci`. Set `FILM_CHROME=1`
for installed Chrome or `FILM_CHROME=0` for Playwright Chromium on any system.

```sh
npm ci
npm run preview
```

Open [batch/index.html](batch/index.html) in Chrome from the checkout. The page works offline.
Choose a product, switch layouts, click a scene or press Play. Run `npm run preview` again and
refresh after editing the sheet or adding screenshots. The preview shows links to local MP4s
once they exist. The `private` flag in package.json disables accidental npm publication.

```sh
npm run proof
npm run render -- --only studio,worlds --shape both
npm run overview
```

For the whole sheet run `npm run render:all` or double-click [batch/render-all.cmd](batch/render-all.cmd)
on Windows. Start with [the production guide](batch/README.md) to add a product, use actual captures,
require complete inputs or choose a different resolution. The default batch contains 48 individual
20-second cuts and one 20-second series reel. Every render stays local.

## Two ways to make a film

- [Product series](batch/README.md) uses Canvas, Playwright and FFmpeg. The checkout includes
  illustrated storyboards. Add three local screenshots per product for interface footage.
- [Page 68](stories/page-68/README.md) tells one story through a book club, two editions and
  a CSV export. It includes a second timeline, original illustrations and a component capture
  script. Watch [the interactive preview](stories/page-68/film.html) without installing anything.

## Keep source and output separate

Commit scripts, reviewed copy, original artwork and approved inputs. The local screenshots in
`batch/frames/`, generated catalogue, proof sheets and rendered videos are ignored. Use
`local/` for unpublished material and `exports/` for custom exports. Run `npm test` before
publishing changes. Check the staged file list and review rights, current product behavior,
the intended audience and every visible detail before distributing a film.

The brand SVGs come from [REZICS artwork](https://github.com/rezics/rezics-next/tree/964422d1c0dbdf3a7dde011658c16a09986007f2/packages/ui/brand).
The small Page 68 interface crops come from [the public export component](https://github.com/rezics/rezics-next/blob/964422d1c0dbdf3a7dde011658c16a09986007f2/apps/web/src/knowledge/table/csv-export.tsx)
with fictional practice data. See the [upstream license](LICENSES/AGPL-3.0-only.txt).
The two M4A files are sound edits made for these films with original Sound-generated music
and a bell effect. No rendered video is required to reproduce the examples.
