# Production guide

One [TSV row](products.tsv) tells one story in five shots. Studio returns to a manuscript,
checks an earlier chapter and hands off a draft. The closing line invites the viewer to
write the next chapter. Choose three actions that lead to one outcome.

## Edit and review

1. Duplicate a row and give it a unique ID. Keep all 16 fields, the header and UTF-8 tab
   separators. Avoid embedded tabs, line breaks and wrapping quotes.
2. Write a short promise, three actions and one next step. Edit the optional illustrative
   captions in [boards.js](boards.js). For a new ID the action titles supply default captions.
3. For an interface film place three approved PNGs under `batch/frames/`. The folder is local
   and ignored. Use the exact basenames and capitalization in the sheet. For instance
   `studio1@61/33/135` references `frames/studio1.png`. Use the same basename to reuse a shot.
4. From the repository root run `npm run proof -- --only studio` with your ID. Check
   `batch/exports/proofs/` for clipped panels and long copy. Refresh [the library](index.html).
   Search and select products, jump to a scene or turn on 连播 to play the filtered list.
5. Render both layouts, watch at phone size with sound and confirm the captions match the action.
   The button 批量生成 in the library prepares commands to run **from this batch directory**.

With no matching PNGs for a row, the preview and encoder use illustrated concept boards.
With one or two shots available the encoder reports the missing files. Use `--strict`
to require all three for every selected product. A shared frame counts in every row that references it.

## Commands from the repository root

```sh
npm run list
npm run preview
npm run proof -- --group app
npm run render -- --only studio,worlds --shape both --strict
npm run render -- --group tool --shape tall --size 1080 --out exports/vertical
npm run render:all
```

The default output in `batch/exports/` uses `id-wide.mp4` and `id-tall.mp4` for captures.
Illustrated cuts use `id.board-wide.mp4` and `id.board-tall.mp4`, keeping the two editions
separate. The [overview](overview.js) takes up to 24 titles per reel in sheet order.
The preview reads the default directory. Custom `--out` paths resolve from the current directory.

The [encoder](batch.mjs) uses 24 fps, H.264 and a shared AAC soundtrack. Choose one to four
workers with `--jobs`. It checks each movie and skips matching outputs. Changing one row
updates the matching cuts. Changing shared artwork, stage code or music may affect many.
Use a new output directory when changing fonts or browser versions. Renaming or removing a
row leaves earlier exports in place. A proof refreshes the preview without updating MP4s.

## Fields

| Column | Values |
| --- | --- |
| `id` | Unique lowercase ASCII letter followed by up to 48 letters, digits or hyphens |
| `group` | `workspace`, `app` or `tool` |
| `name`, `headline`, `closing` | Up to 22 characters each |
| `theme` | `ember`, `jade`, `grape`, `azure`, `amber`, `coral` |
| `motif` | `fold`, `orbit`, `steps` |
| `shot1` to `shot3` | Basename and `@x/y/zoom`. Use letters, digits, underscores and hyphens. Focus coordinates range from 0 to 100 percent. Zoom ranges from 100 to 250 percent. |
| `title1` to `title3` | Action, up to 9 characters each |
| `detail1` to `detail3` | Supporting line, up to 24 characters each |

The [stage](stage.js) starts scenes at 0, 3.5, 7.75, 12 and 16.25 seconds. It adjusts
zoom and placement for narrow screenshots. Coordinate any duration change with
[playback](viewer.js), [music](theme.m4a), the reel and the encoder's frame checks.
The [nine workspace entries](https://github.com/rezics/rezics-next/blob/964422d1c0dbdf3a7dde011658c16a09986007f2/docs/product-entries.md)
are one starting point for choosing a subject.
