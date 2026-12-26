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
