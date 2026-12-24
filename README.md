# Brahmāṇḍa

[![CI](https://github.com/datareaper247/brahmanda/actions/workflows/ci.yml/badge.svg)](https://github.com/datareaper247/brahmanda/actions/workflows/ci.yml)

An interactive 3D atlas of classical Indian cosmology. It runs in the browser at
**[datareaper247.github.io/brahmanda](https://datareaper247.github.io/brahmanda/)**.

![Ring-shaped continents and oceans around a golden Mount Meru](docs/images/rings.jpg)

Sanskrit texts describe the universe in surprising detail: how wide the continents are, which ocean
is made of milk, how far Mount Meru goes down into the ground. This project builds those
descriptions in 3D, tells you which sizes are stated and which aren't, and lets you walk around them.

Drawing a verse in 3D forces a lot of decisions the verse never made. So every world has a switch
called **Hide the guesswork**. Turn it on and most of what I had to
make up drops away: colours, scenery, relative sizes. Every world also lists its sources line by
line.

| As drawn                                                                  | Guesswork hidden                                                 |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| ![A lotus of coloured petals over a woven cloth](docs/images/samkhya.jpg) | ![The same lotus as bare outlines](docs/images/samkhya-bare.jpg) |

## The worlds

| World       | What it shows                                                                               |
| ----------- | ------------------------------------------------------------------------------------------- |
| **Rings**   | Seven continents and seven oceans. Two Purāṇas disagree about the order, so you can switch. |
| **Meru**    | A mountain twice as wide at the summit as at its base, with a sixth of it underground.      |
| **Sky**     | The Moon's 27 stations and the lunar day, worked out for the date you choose.               |
| **Mars**    | Why it seems to turn back, using its real positions around the 2027 opposition.             |
| **Altar**   | The area of a ritual ground, found by cutting off a piece and turning it over.              |
| **Sāṃkhya** | How a world of experience unfolds into 24 parts, and the witness that isn't one of them.    |
| **Om**      | Waking, dreaming and deep sleep as the sounds of one syllable, and a fourth with no sound.  |

There's also a short guided journey through all seven.

![Inside the Moon's wheel, facing the Moon](docs/images/sky.jpg)

## Running it

You need Node 22 or later.

```sh
npm install
npm run dev
```

| Command                | What it does                                    |
| ---------------------- | ----------------------------------------------- |
| `npm test`             | Unit tests for the geometry, astronomy and data |
| `npm run build`        | Type-check and build to `dist/`                 |
| `npm run test:browser` | Playwright tests. Build first                   |

The first browser test run needs `npx playwright install chromium`.

The build is static files with relative URLs, so it can be hosted anywhere. There's no server, no
account, no analytics and no third-party request.

## How it's put together

TypeScript, Three.js and Vite, with no UI framework. Each world is a folder with its metadata,
its maths and its scene kept apart, so the maths can be tested without a browser.
[docs/architecture.md](docs/architecture.md) explains the design and how to add a world.

## Accuracy

I'm an engineer, and no Sanskritist has reviewed this yet. The sources are published translations
and e-texts, linked from each world. [docs/sources.md](docs/sources.md) covers how claims are
sorted and where the weak spots are. Corrections are very welcome, especially with a verse number:
[open a correction](https://github.com/datareaper247/brahmanda/issues/new?template=correction.yml).

## Licence

Code is [MIT](LICENSE). The writing and images are [CC BY-SA 4.0](LICENSE-CONTENT). Linked
translations and e-texts keep their own terms and aren't reproduced here.
