# Page 68

Open [film.html](film.html) in Chrome. Click the frame or press Space to play and pause,
use the left and right arrows to seek, and press V to switch orientation.

A book club has two editions of the same novel. The host uses a common scene to decide
where everyone should stop reading. They select two columns of a research table for a CSV
handoff. Page turns, the lighthouse, the two bells and pointer motion are editorial animation.
The host checks both editions. The export component only handles the chosen columns.

## Render a standalone story

Use the setup in the [main guide](../../README.md). Run these commands from the repository root.
The saved crops suffice. The story encoder writes 20 seconds at 30 fps and refuses to replace an
existing movie. Pass an additional output directory for a second take.

```sh
npm run story -- proof
npm run story -- wide
npm run story -- portrait
npm run story -- wide exports/second-take
```

Edit [story.js](story.js) for copy and cue points, [film.js](film.js) for staging and motion,
and [mix.m4a](mix.m4a) for the instrumental and two bell strikes. Keep the tap positions
aligned with the column checkboxes in both crops. See [other storyboard pitches](pitches.zh-Hans.md)
for possible follow-up films.

## Recapture the interface

This optional operation uses the [public REZICS checkout](https://github.com/rezics/rezics-next/tree/964422d1c0dbdf3a7dde011658c16a09986007f2)
with its Web dependencies and generated Paraglide messages. Set up that checkout according
to its development guide. Create an ignored parent directory for new captures first.

```sh
mkdir captures
node stories/page-68/shoot.mjs ../rezics-next captures/wide wide
node stories/page-68/shoot.mjs ../rezics-next captures/phone portrait
```

The [capture script](shoot.mjs) reads the public two-edition host example, applies Chinese
labels in memory and checks the CSV header, selected meeting and omission of an example note.
It mounts the real export panel in an isolated page. Check the full frame and cursor coordinates
before replacing the three `step` images in [frames](frames/). Rename the narrow captures from
`step0.png` through `step2.png` to `phone0.png` through `phone2.png`. Keep capture logs, full
windows and intermediate files local. Render both proofs and inspect each click again.
