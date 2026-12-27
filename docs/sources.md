# Sources and method

## Three kinds of statement

| Label              | Meaning                                                                  |
| ------------------ | ------------------------------------------------------------------------ |
| In the text        | A named passage says it. The passage is linked.                          |
| Worked out from it | Arithmetic, geometry or astronomy applied to something a passage states. |
| Our choice         | The passage doesn't say, and the scene needed an answer.                 |

If a statement could go in two groups, it goes in the weaker one.

## How entries in the net work

- The line at the head of each entry was written for this atlas. It isn't a quotation and says so.
- A passage gives its place in the text and a link. “Our translation” means nobody has published that
  wording. Older translations are used only where they're out of copyright.
- Devanagari was often produced by script from a transliterated e-text, then checked against it.
- Disagreements about dates, authorship and meaning are written into the entry.
- Some entries rest on an encyclopaedia and nothing better. The links show which.
- A relation says that two things are tied and how. It doesn't claim one caused the other unless its
  note does.

## How the traditions work

- Every tradition is asked the same eight questions, so that answers can be compared. The questions are
  ours, and some traditions reject them. Then the answer says so. A question no source answered is left
  out, and the page says that too.
- Families are for finding things. Buddhist, Jain, Ājīvika and Lokāyata traditions aren't branches of
  Hinduism, and some others are divided on whether they are Hindu. Their pages say so.
- Traditions known mostly from their opponents, such as the Kāpālikas and Lokāyata, are marked.
- Many smaller traditions rest on an encyclopaedia. The links show which.

## Seek

**Source** opens the passages for the current journey and describes how we staged it.
The [world bible](production/world-bible.md) maps the script to individual verses. The
narration is a retelling. The source panel distinguishes our paraphrases from quotations.

- **Three nights at Death’s door** follows [Müller’s Kaṭha Upaniṣad](https://en.wikisource.org/wiki/Sacred_Books_of_the_East/Volume_15/Katha-upanishad),
  first adhyāya. The boy refuses the gifts in 1.1.26–29. The story ends by returning from
  1.3.3–6 to 1.2.18. We checked the [Sanskrit](https://sanskritdocuments.org/doc_upanishhat/katha.html)
  of the chariot image and transliterated the first half of 1.3.3.
- **Salt in the water** follows the Chāndogya Upaniṣad. Read [6.1.1–3](https://www.wisdomlib.org/hinduism/book/chandogya-upanishad-shankara-bhashya/d/doc1145304.html)
  for Śvetaketu’s return, [6.13.1–2](https://www.wisdomlib.org/hinduism/book/chandogya-upanishad-english/d/doc239320.html)
  for the salt and [6.13.3](https://www.wisdomlib.org/hinduism/book/chandogya-upanishad-english/d/doc239321.html)
  for _tat tvam asi_. The three presses are our pacing device.
- **The mustard seed** comes from [Andrew Olendzki’s translation of ThigA 10.1](https://accesstoinsight.org/noncanon/comy/thiga-10-01-ao0.html).
  This is the commentary on the Therīgāthā. We follow its three houses and add the lamps.
- **The careful step** quotes Hermann Jacobi’s 1884 translation of the Ācārāṅga Sūtra,
  [1.4.2 §5](https://sacred-texts.com/book/jaina-sutras-part-i/book-i-lecture-4-lesson-2).
  [2.3.1 §§6–7](https://sacred-texts.com/book/jaina-sutras-part-i/book-ii-lecture-3-lesson-1)
  addresses monks and nuns. Walking through lights and choosing a change for the week are
  our invitations. [1.4.3 §1](https://sacred-texts.com/book/jaina-sutras-part-i/book-i-lecture-4-lesson-3)
  connects restraint with letting go of karma.
- **Skies upon skies** uses [Japjī Sāhib, pauṛī 22, aṅg 5](https://www.srigranth.org/servlet/gurbani.gurbani?Action=Page&Param=5).
  The opening line is in Gurmukhi. Our reading of the fourth line follows the translation
  there. A person’s life runs out before the count is complete.
- The opening and closing fragments follow [Griffith’s Ṛgveda 10.129.3 and 7](https://en.wikisource.org/wiki/The_Hymns_of_the_Rigveda/Book_10/Hymn_129).
  The net adapts [a Huayan image](https://plato.stanford.edu/entries/buddhism-huayan/).
  Its Cārvāka view is a reconstruction. Compare [Chadha, §2.3](https://plato.stanford.edu/entries/personhood-india/)
  with [a critic’s account, chapter I](https://www.gutenberg.org/files/34125/34125-h/34125-h.htm).

## The Ṛgveda reader

`tools/import-rigveda.py` builds `public/rigveda` from these:

| What                     | From                                                                                | Terms         |
| ------------------------ | ----------------------------------------------------------------------------------- | ------------- |
| Devanagari, unaccented   | [Sanskrit Wikisource](https://sa.wikisource.org/wiki/ऋग्वेदः)                         | CC BY-SA 4.0  |
| Accented transliteration | A. Lubotsky's pāda text in the [Zurich corpus](https://zenodo.org/records/21527084) | CC BY 4.0     |
| Deity of each hymn       | [VedaWeb](https://zenodo.org/records/4601264)                                       | CC BY 4.0     |
| English, Griffith 1896   | [Wikisource](https://en.wikisource.org/wiki/The_Hymns_of_the_Rigveda)               | Public domain |

The verse counts match in all 1,028 hymns. The Devanagari was compared with the transliteration verse by
verse by script. Neither has been proofread against print. Griffith left 13 verses out of the running
English, and translates the half-verses of hymns 1.65 to 1.70 in pairs.

## Things to keep in mind

- **Vedic hymns.** The hymn entries quote a single verse or line from the GRETIL e-texts of the Ṛgveda and Atharvaveda (without accent marks), Sanskrit Wikisource for the Yajurveda, and give our own translation. They have not been checked against a printed edition or by a Vedic specialist.
- **Translations.** Most passages were read in published English translations beside a Sanskrit
  e-text. No manuscripts were compared. Different editions number verses differently.
- **What each reading rests on.** Rings uses the Bhaktivedanta and Wilson translations. Sky and Mars
  use Burgess's Sūrya Siddhānta. The altar world relies on a Sanskrit e-text and has no published
  translation behind its English wording. Meru uses the same kind of e-text beside Wilson's 1840
  translation. Sāṃkhya follows Colebrooke and Wilson's translation and hasn't been compared with the
  Sanskrit. The Māṇḍūkya was compared with both.
  Time follows Wilson's Viṣṇu Purāṇa. Reason uses the Nyāyasūtra in Vidyabhusana's translation and the
  Tarkasaṃgraha in Sanskrit. Sound and Metre list their passages in the app. Temple follows the Bṛhat Saṃhitā in Iyer's 1884 translation, chapters 53 and 56. Heart follows Chāndogya 8.1. Ocean, Pillar and Two clocks lean on the Vedabase editions of the Bhāgavata, Brahma-saṃhitā and Caitanya-caritāmṛta, Wilson's Viṣṇu Purāṇa, the Liṅga and Śiva Purāṇas (one account at a time) and Mitra's Yoga Vāsiṣṭha. Those passages were read through a page summariser, so verse wording and numbers still want a human spot-check.
- **One text at a time.** The Purāṇas don't agree with each other, so scenes follow one named
  account or let you switch. They don't blend accounts into a single cosmology.
- **Yojanas stay yojanas.** Proposed conversions differ by a factor of two or more, so no distance
  is given in kilometres.
- **Modern astronomy is labelled as modern.** The sky and Mars worlds use
  [Astronomy Engine](https://github.com/cosinekitty/astronomy) for real positions. That's a modern
  calculation, and the historical texts reach their answers by other methods.
- **No predictions.** The nakṣatras and tithis are shown as a way of measuring time. There's no
  horoscope here.
- **No physics claims.** Where an old idea resembles a modern one, that's left alone.

## Known gaps

- No specialist review yet.
- The 3D worlds draw on Hindu Sanskrit sources, apart from the grammar, metre and logic. Jain and
  Buddhist cosmologies share some of this geography and differ in important ways. They have entries in
  the net and still need worlds.
- The net leans towards Sanskrit. Tamil, Kannada, Pali, Marathi, Hindi and Kashmiri are here, and much
  else isn't: Telugu, Malayalam, Bengali, Assamese and Odia literature, and oral and Adivasi
  traditions.
- It's a selection. Leaving something out isn't a judgement on it.

## Public review

**Something wrong?** opens a public GitHub correction form with a link to the page, step,
passage or verse. You need a GitHub account to submit it. The form leaves out search terms.
Describe what seems wrong and, if possible, give the work, edition and passage. The
[correction log](https://github.com/datareaper247/brahmanda/issues?q=label%3Acorrection)
includes open and closed reports.

- **Not yet reviewed** is the starting label, even when we checked a source ourselves.
- **Reader checked** means at least three readers compared this version with the source.
  The label gives the count and date. It makes no claim of specialist review.
- **Disputed** links to the issue recording the different readings.
- **Corrected** links to the decision and the evidence behind the change.

A maintainer compares the report with a source and records the decision in the issue.
A report without a citation can still identify a real problem. Repeated reports do not
settle a reading. Concerns about a portrayal can lead to changes to the scene itself.

Keep the supporting issue and status in [the review records](../src/review.ts) or the
[Seek journey](../src/seek/realms.ts). Use the same entry or tradition ID for both editions.
The plain and interactive pages share a record, while a passage has its own record. Reset
the affected review after a material change to the text or portrayal.
