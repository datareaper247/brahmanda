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
  journey/        the guided route: an ordered list of worlds, settings and shots
  sound/          the synthesised tanpura
  ui/             DOM helpers, the panel, styles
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
