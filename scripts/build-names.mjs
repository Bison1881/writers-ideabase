// Builds data/names/: first and family names by country, era and sex, from Wikidata (CC0).
//
// Counts how many people in Wikidata were born in each country (today's borders, from the
// birthplace), in each 50-year span from 1400, with each first name and family name. Uses the
// QLever query service (qlever.dev), which answers these big counts in seconds.
//
// Run: node scripts/build-names.mjs   (needs Node 22+, about a minute)

import { mkdir, writeFile } from 'node:fs/promises';

const ENDPOINT = 'https://qlever.dev/api/wikidata';
const AGENT = 'writers-ideabase/0.1 (open data build script; https://github.com/Bison1881/writers-ideabase)';
const FIRST_ERA = 1400;
const TOP_GIVEN = 150; // per country, era and sex
const TOP_FAMILY = 200; // per country and era
const MIN_COUNT = 2; // a name must be borne by at least this many people

const PREFIXES = `PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>`;
const MALE = 'http://www.wikidata.org/entity/Q6581097';
const FEMALE = 'http://www.wikidata.org/entity/Q6581072';

async function query(sparql) {
  const url = `${ENDPOINT}?${new URLSearchParams({ query: `${PREFIXES}\n${sparql}` })}`;
  const res = await fetch(url, { headers: { Accept: 'text/csv', 'User-Agent': AGENT } });
  if (!res.ok) throw new Error(`Query failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
  return parseCsv(await res.text());
}

/** A small CSV reader (quoted fields, commas and quotes inside quotes). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [head, ...body] = rows;
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

/** A real name: not an initial ("K."), no digits or brackets, not too long. */
function usable(name) {
  const n = name.trim();
  if (n.length < 2 || n.length > 30) return false;
  if (/[.\d()[\]/:;,"?!@#]/.test(n)) return false;
  if (/^[A-Z]{2,}$/.test(n)) return false; // "JR", "MC"
  return /\p{L}/u.test(n);
}

const era = (v) => String(Math.round(Number(v)));

async function main() {
  console.log('Countries...');
  const countryRows = await query(`SELECT ?cc ?name ?continent WHERE {
  ?c wdt:P297 ?cc; rdfs:label ?name. FILTER(LANG(?name) = "en")
  OPTIONAL { ?c wdt:P30 ?k. ?k rdfs:label ?continent. FILTER(LANG(?continent) = "en") }
}`);
  const countries = {};
  for (const r of countryRows) {
    const c = (countries[r.cc] ??= { name: r.name, continents: [] });
    if (r.continent && !c.continents.includes(r.continent)) c.continents.push(r.continent);
  }

  console.log('First names...');
  const given = await query(`SELECT ?cc ?era ?sex ?label (COUNT(?p) AS ?n) WHERE {
  ?p wdt:P31 wd:Q5; wdt:P21 ?sex; wdt:P19/wdt:P17 ?c; wdt:P569 ?b; wdt:P735 ?name.
  ?c wdt:P297 ?cc. ?name rdfs:label ?label. FILTER(LANG(?label) = "en")
  FILTER(?sex = wd:Q6581097 || ?sex = wd:Q6581072)
  BIND(FLOOR(YEAR(?b) / 50) * 50 AS ?era) FILTER(?era >= ${FIRST_ERA})
} GROUP BY ?cc ?era ?sex ?label HAVING (COUNT(?p) >= ${MIN_COUNT})`);

  console.log('Family names...');
  const family = await query(`SELECT ?cc ?era ?label (COUNT(?p) AS ?n) WHERE {
  ?p wdt:P31 wd:Q5; wdt:P19/wdt:P17 ?c; wdt:P569 ?b; wdt:P734 ?name.
  ?c wdt:P297 ?cc. ?name rdfs:label ?label. FILTER(LANG(?label) = "en")
  BIND(FLOOR(YEAR(?b) / 50) * 50 AS ?era) FILTER(?era >= ${FIRST_ERA})
} GROUP BY ?cc ?era ?label HAVING (COUNT(?p) >= ${MIN_COUNT})`);

  // byCountry[cc].given[era] = { m: Map, f: Map }, .family[era] = Map
  const byCountry = {};
  const slot = (cc) => (byCountry[cc] ??= { given: {}, family: {} });
  for (const r of given) {
    if (!usable(r.label) || !countries[r.cc]) continue;
    const e = (slot(r.cc).given[era(r.era)] ??= { m: new Map(), f: new Map() });
    const sex = r.sex === MALE ? 'm' : r.sex === FEMALE ? 'f' : null;
    if (sex) e[sex].set(r.label, (e[sex].get(r.label) ?? 0) + Number(r.n));
  }
  for (const r of family) {
    if (!usable(r.label) || !countries[r.cc]) continue;
    const m = (slot(r.cc).family[era(r.era)] ??= new Map());
    m.set(r.label, (m.get(r.label) ?? 0) + Number(r.n));
  }

  const top = (map, n) => [...map].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);
  const out = {};
  let givenCount = 0;
  let familyCount = 0;
  for (const cc of Object.keys(byCountry).sort()) {
    const src = byCountry[cc];
    const c = { given: {}, family: {} };
    for (const [e, { m, f }] of Object.entries(src.given)) {
      // Neutral: given to both men and women here and then, the less common side at least a quarter.
      const u = [];
      for (const [name, nm] of m) {
        const nf = f.get(name) ?? 0;
        if (nf && Math.min(nm, nf) / Math.max(nm, nf) >= 0.25) u.push([name, nm + nf]);
      }
      c.given[e] = { m: top(m, TOP_GIVEN), f: top(f, TOP_GIVEN), u: top(new Map(u), TOP_GIVEN) };
      givenCount += c.given[e].m.length + c.given[e].f.length;
    }
    for (const [e, m] of Object.entries(src.family)) {
      c.family[e] = top(m, TOP_FAMILY);
      familyCount += c.family[e].length;
    }
    out[cc] = c;
  }

  const meta = {
    source: 'Wikidata (CC0), via the QLever query service',
    built: new Date().toISOString().slice(0, 10),
    method: 'People in Wikidata counted by the country of their birthplace (today\'s borders), 50-year span of their birth and their first or family name. Names borne by fewer than 2 people are left out.',
    eras: 'Each key is the first year of a 50-year span: "1850" means born 1850 to 1899.',
    format: 'Each list is [name, number of people]. given[era].m men, .f women, .u neutral (given to both, the less common side at least a quarter).',
    caveats: [
      'Wikidata records notable people, so early eras lean towards men and the upper classes.',
      'Some countries and early eras have few or no names.',
      'Borders are today\'s, so a birthplace in 1800s British India counts as India and brings English names with it.',
      'Names are in their usual English spelling (romanized), as Wikidata labels them.',
    ],
  };

  await mkdir('data/names', { recursive: true });
  await writeFile('data/names/countries.json', `${JSON.stringify({ meta: { source: meta.source, built: meta.built }, countries }, null, 1)}\n`);
  await writeFile('data/names/names.json', `${JSON.stringify({ meta, countries: out })}\n`);
  console.log(`${Object.keys(out).length} countries, ${givenCount} first names, ${familyCount} family names.`);
}

await main();
