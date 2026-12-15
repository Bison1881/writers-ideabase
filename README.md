# Writer's Ideabase

Free, open data for writers: names from around the world and across the centuries, places, and story ideas. Plain files anyone can use, in any app or by hand.

It is the data behind the Randomizer in [The Forge](https://github.com/Bison1881/the-forge), but it belongs to no app.

## What is here

| Folder | What | Source | Licence |
|---|---|---|---|
| `data/names/names.json` | First names (men, women, neutral) and family names for 218 countries, in 50-year spans from 1400 to today | Wikidata | CC0 |
| `data/names/feminine-family.json` | How family names change for women in 14 countries (Ivanov, Ivanova) | Written for the Ideabase | CC BY 4.0 |
| `data/characters/characters.json` | Jobs tagged by era and age, traits, flaws, wants, fears, old wounds, quirks, looks and voices | Written for the Ideabase | CC BY 4.0 |
| `data/places/towns.json` | 162,000 towns and cities with 1,000 people or more in 246 countries: region, population, position, height, on the sea coast or not | GeoNames; coast from Natural Earth | CC BY 4.0 (credit GeoNames) |
| `data/places/natural.json` | 3,700 named mountains, ranges, lakes, rivers, deserts, islands, capes, bays and more | Natural Earth | Public domain |
| `data/places/fictional.json` | Lists for fictional places: terrain, looks, what it is known for, landmarks, trouble, sights and light, sounds, smells, who goes there, tagged by era, setting, climate and size | Written for the Ideabase | CC BY 4.0 |
| `data/stories/stories.json` | Story ideas: opening events, goals, deadlines, stakes, opposition, turning points for seven story shapes, twists, themes and title words, tagged by genre and era | Written for the Ideabase | CC BY 4.0 |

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

## Places

`data/places/towns.json` lists, for each country, `regions` (first-level divisions such as states) and `towns`: `[name, region index, population, latitude, longitude, height in metres or null, on the sea coast (1 or 0)]`, largest first. Populations are today's. "On the coast" means within 8 km of the sea coastline (lake shores do not count). Rebuild with `node scripts/build-places.mjs`.

`data/places/natural.json` lists `[name, kind, country, latitude, longitude, height or null]`. Each place takes the country whose borders hold its label point (Natural Earth borders), or for seas, bays and straits the country of the nearest town; a long river or a big desert is listed once.

`data/places/fictional.json` is for making places up. Items carry `from` and `to` years and `needs` (a setting: coast, inland, high or low; a climate: tropical, warm, temperate or cold; a size: village, town or city), so a lighthouse only appears on a coast and a call centre never appears before 1990.

## Story ideas

`data/stories/stories.json` is built by `python scripts/build-stories.py` (the lists live in that script). A premise reads "When <incident>, <lead> must <goal> before <clock>, or lose <stake>." Items carry `genres` (keys of `genres`; none means any genre) and `from` and `to` years. Turning points carry `dir` (up or down) so they follow the story shapes (after Kurt Vonnegut: Rags to riches, Man in a hole, Cinderella, Icarus, Oedipus, Tragedy, and a Long climb for open endings). "the lead" in an item is replaced by the lead's name. Nothing uses he or she for the lead.

## Licence

The names come from Wikidata, which is public domain (CC0), and so is this copy of them. Everything written for the Ideabase is CC BY 4.0: use it freely, also commercially, and credit "Writer's Ideabase". See LICENSE.md.
