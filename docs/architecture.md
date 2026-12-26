# Architecture

One canvas, one frame loop, and one world on stage at a time.

```
src/
  app.ts          pages, navigation, and what happens when a control changes
  router.ts       #/rings?text=vishnu  <->  a typed route
  controls.ts     reads control values from the URL and rejects bad ones
  stage/          renderer, camera, bloom, starfield, labels, picking
  worlds/
    types.ts      the contract between a world and everything else
    rings/
      index.ts    title, text, claims, sources, controls
      model.ts    the numbers, with no Three.js
      scene.ts    the 3D scene
  atlas/          the net's data: entries, relations, threads, sayings, library, search
  traditions/     ninety traditions, their answers to eight questions, and the ties between them
  pages/          the pages that show both
  journey/        the guided route: an ordered list of worlds, settings and shots
  sound/          the synthesised tanpura
  ui/             DOM helpers, the panel, search, styles
build/
  pages.ts        writes a plain HTML page per entry, atlas.json and the sitemap
```

## Decisions

**Worlds don't know about the app.** A world gets a small `SceneContext` and returns a
`WorldScene`: a root object, labels, things you can click, and `set(control, value)`. The stage can
swap one for another without either knowing. Scene code is loaded on demand, so opening the site
only downloads the world you're looking at.

**Evidence is data.** Every claim is typed as `text`, `derived` or `choice`, and a `text` claim must
cite a source. A unit test enforces that across all worlds. `hideGuesswork` is part of the
`WorldScene` interface for the same reason: a new world can't skip it.

**The URL is the state.** Controls write to the hash, so a view can be shared or bookmarked. Camera
angle isn't included, and the Sky slider counts from the moment the page opens, so an old Sky link
shows a newer sky.
Values are checked against the control's definition on the way in.

**Shots are composed once.** Each world gives a single opening camera for a 1.2:1 frame. The stage
works out how much of the screen the text covers, shifts the projection so the scene is centred in
the rest, and backs the camera off until the same picture fits. That's how phones and wide screens
share one composition.

**No UI framework.** There's one panel, one drawer and a nav bar. Around 30 lines of DOM helper
covers it, and text always goes in as text nodes.

**Everything is drawn by code.** No textures, models or audio files. It keeps the download small and
means there's no asset with unclear rights.

**The net's data is plain JSON.** Entries sit in `src/atlas/entries`, one file per group of
subjects, and relations in one list. Tests check that ids resolve, that every entry has a source and
at least one relation, and that text stays within its length. The build reads the same files to write
the plain pages, so there is only one copy of the words.

## Performance

The stage watches frame times. If a device can't hold about 34 fps it lowers the pixel ratio in
steps, then turns bloom off. Scenes scale their instance counts by `ctx.detail`, which is lower on
small screens.

With `prefers-reduced-motion`, ambient movement stops and camera moves are instant. Without WebGL,
the text, sources and journey still work.

## Adding a world

1. Copy the shape of `src/worlds/rings`. Put the numbers in `model.ts` and test them.
2. Sort every statement into `text`, `derived` or `choice`, and cite the passages.
3. Make `hideGuesswork(true)` remove everything you marked as a choice.
4. Add it to `src/worlds/index.ts`. The unit and browser tests pick it up from there.

## Adding an entry

1. Add it to the right file in `src/atlas/entries`, following `Entry` in `src/atlas/types.ts`. The
   `sutra` line is ours, so don't use a quotation there.
2. Give it at least one source you have read, and a passage if there's a short clear one.
3. Join it to something in `relations.json`, with a note saying what the tie is.

## Adding a tradition

1. Add it to its family's file in `src/traditions/data`, following `Tradition` in `src/traditions/types.ts`.
   Answer at least five of the eight questions, each from a source you have read. Leave out the rest.
2. Write in the tradition's own terms, and put what is contested in `dispute`. Give its own account of
   its beginnings and the historians' separately.
3. Tie it to others with a note and a source. The pages, the comparison and the grove pick it up.
