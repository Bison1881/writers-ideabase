# Writer's Ideabase

Free, open data for writers: names from around the world and across the centuries, places, and story ideas. Plain files anyone can use, in any app or by hand.

It is the data behind the Randomizer in [The Forge](https://github.com/Bison1881/the-forge), but it belongs to no app.

## What is here

| Folder | What | Source | Licence |
|---|---|---|---|
| `data/names/names.json` | First names (men, women, neutral) and family names for 218 countries, in 50-year spans from 1400 to today | Wikidata | CC0 |
| `data/names/feminine-family.json` | How family names change for women in 14 countries (Ivanov, Ivanova) | Written for the Ideabase | CC BY 4.0 |
| `data/characters/characters.json` | Jobs tagged by era and age, traits, flaws, wants, fears, old wounds, quirks, looks and voices | Written for the Ideabase | CC BY 4.0 |

Coming: places (real and fictional) and story ideas.

## Names

`data/names/names.json` holds, for each country (two-letter ISO code):

- `given[era].m`, `.f`, `.u`: first names for men, women, and neutral names (given to both, the less common side at least a quarter of the time).
- `family[era]`: family names.

Each list is `[name, number of people]`, most common first. An era key is the first year of a 50-year span: `"1850"` means born 1850 to 1899. `data/names/countries.json` gives each code its English name and continents.

How it is made: people in Wikidata are counted by the country of their birthplace (today's borders), the 50-year span of their birth, and their first or family name. Rebuild it with `node scripts/build-names.mjs` (Node 22 or later, about a minute).

Things to know:

- Wikidata records notable people, so early eras lean towards men and the upper classes.
- Some countries and early eras have few or no names. Borrow from a nearby era or a neighbouring country.
- Borders are today's. A birthplace in 1800s British India counts as India and brings English names with it.
- Names are in their usual English spelling (romanized).
- Family names are as recorded, in the form for a man. `feminine-family.json` has the rules to change them for women where a language does.

## Characters

`data/characters/characters.json` holds lists to build a character from. Each job has `from` and `to` years (open when missing) and the `ages` it fits, so a character born in 1820 is never a software developer and a ten-year-old is never a judge. Some wants carry the `roles` they suit (antagonist, mentor, love interest, ally); the rest suit anyone.

## Licence

The names come from Wikidata, which is public domain (CC0), and so is this copy of them. Everything written for the Ideabase is CC BY 4.0: use it freely, also commercially, and credit "Writer's Ideabase". See LICENSE.md.
