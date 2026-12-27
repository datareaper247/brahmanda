# Brahmāṇḍa

[![CI](https://github.com/datareaper247/brahmanda/actions/workflows/ci.yml/badge.svg)](https://github.com/datareaper247/brahmanda/actions/workflows/ci.yml)

A 3D atlas of ancient Indian thought. It runs in the browser at
**[datareaper247.github.io/brahmanda](https://datareaper247.github.io/brahmanda/)**.

![A lotus with one petal for each subject, set with jewels and joined by threads](docs/images/net.jpg)

There are four ways in.

**[Seek](https://datareaper247.github.io/brahmanda/seek/)** opens with five questions. Walk with
Nachiketa to Death’s door, taste the salt in Śvetaketu’s water or follow a search for a mustard
seed. A Jain lesson asks where to place your foot. A Sikh stanza asks how far you could count.
Each retelling links to the passage behind it. The score, local read-aloud voice and gestures
are optional. [See how the scenes were made](docs/production/world-bible.md).

**The net** joins 279 short entries by 481 connections: texts, people, ideas, schools and practices, from
the Vedas to the Tamil and Kannada poets, with Buddhist, Jain and materialist thinkers beside the
Hindu ones. Each entry says what the thing is, what people disagree about, and where to read more.
Many quote a passage and link to it. Ten threads walk through the net, each following one question.

**The traditions** are ninety schools and lineages: Vaiṣṇava, Śaiva, Śākta, Smārta and sant, the
Vedic ritualists and philosophers, Buddhists, Jains, materialists and sceptics. All were asked the same
eight questions, such as what is finally real and what am I. Read one alone, set up to four side by
side, or walk among all of them in a grove where each family is its own tree.

**The worlds** are seventeen scenes you can walk around. Texts describe the universe in surprising
detail: how wide the continents are, which ocean is made of milk, how many blinks make a day.
Drawing that in 3D forces a lot of decisions the text never made. So every world has a switch called
**Hide the guesswork**. Turn it on and most of what I had to make up drops away: colours, scenery,
relative sizes.

| As drawn                                                                  | Guesswork hidden                                                 |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| ![A lotus of coloured petals over a woven cloth](docs/images/samkhya.jpg) | ![The same lotus as bare outlines](docs/images/samkhya-bare.jpg) |

## The worlds

| World          | What it shows                                                                                                               |
| -------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Rings**      | Seven continents and seven oceans. Two Purāṇas disagree about the order, so you can switch.                                 |
| **Meru**       | A mountain twice as wide at the summit as at its base, with a sixth of it underground.                                      |
| **Sky**        | The Moon's 27 stations and the lunar day, worked out for the date you choose.                                               |
| **Mars**       | Why it seems to turn back, using its real positions around the 2027 opposition.                                             |
| **Time**       | Wheels within wheels, from one blink of an eye to the life of Brahmā.                                                       |
| **Two clocks** | Stories where a moment in one place is an age in another, with the sums where a text gives them.                            |
| **Ocean**      | Viṣṇu asleep on the serpent, the lotus, and universes passing through the pores of his body.                                |
| **Pillar**     | The column of fire whose top and root Brahmā and Viṣṇu could not find.                                                      |
| **Altar**      | The area of a ritual ground, found by cutting off a piece and turning it over.                                              |
| **Temple**     | A temple that grows from the grid ruled on its ground, by the proportions of the Bṛhat Saṃhitā, and that you can walk into. |
| **Heart**      | The small space within the heart, where the Chāndogya Upaniṣad says heaven and earth are held.                              |
| **Sound**      | The alphabet laid out by where the mouth makes each sound, and again as Pāṇini ordered it.                                  |
| **Metre**      | Every pattern of light and heavy syllables, and the triangle that counts them.                                              |
| **Reason**     | The five steps of a Nyāya argument. Pick a bad reason and watch it break.                                                   |
| **Sāṃkhya**    | How a world of experience unfolds into 24 parts, and the witness that isn't one of them.                                    |
| **Om**         | Waking, dreaming and deep sleep as the sounds of one syllable, and a fourth with no sound.                                  |

A guided journey goes through all of them in 32 stops.

![Jewelled wheels of time, each driving a larger one](docs/images/time.jpg)
| **Grove** | Ninety traditions as branches on eight banyans, placed in time, with the ties and quarrels between them. |

**The Great Circle** is one unbroken flight from the universes on Mahā-Viṣṇu's breath down to a seated person and into the heart, where the sky opens again.

## Also here

- **The Ṛgveda.** All [1,028 hymns](https://datareaper247.github.io/brahmanda/rigveda/) in Sanskrit, with
  accented transliteration and Griffith's translation, by book, deity and metre.
- **Sayings.** Twenty-four things often claimed about these books, checked against the books.
- **Library.** Other people's editions, dictionaries, archives and tools, with their licences. If you
  want whole texts, start there.
- **Plain pages.** Every entry is also a [simple page](https://datareaper247.github.io/brahmanda/read/)
  that needs no 3D and no JavaScript.
- **The data.** The whole net is one file,
  [atlas.json](https://datareaper247.github.io/brahmanda/atlas.json), and the traditions are
  [traditions.json](https://datareaper247.github.io/brahmanda/traditions.json).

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

I'm an engineer, and no Sanskritist has reviewed this yet. The sources are published translations,
e-texts and reference works, linked from each world and entry. The single line at the head of an entry
is ours, never a quotation, and translations marked as ours are ours. [docs/sources.md](docs/sources.md) covers how claims are
sorted and where the weak spots are. Corrections are very welcome, especially with a verse number:
[open a correction](https://github.com/datareaper247/brahmanda/issues/new?template=correction.yml).

## Licence

Code is [MIT](LICENSE). The writing and images are [CC BY-SA 4.0](LICENSE-CONTENT). Linked
translations and e-texts keep their own terms and aren't reproduced here. The Ṛgveda reader's text in
`public/rigveda` is the exception; [docs/sources.md](docs/sources.md) lists where it comes from and on what terms.
