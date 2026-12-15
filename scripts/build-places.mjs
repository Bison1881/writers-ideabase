// Builds data/places/: real towns and cities (GeoNames, CC BY 4.0) and named natural places
// (Natural Earth, public domain), for every country.
//
// Towns: every populated place in GeoNames with at least 1,000 people, with its region, population,
// position, height above the sea and whether it is on the sea coast (within 8 km of the Natural Earth
// coastline). Natural places: mountains, ranges, lakes, rivers, deserts, islands, capes, bays and more,
// each given the country of the nearest town.
//
// Run: node scripts/build-places.mjs   (Node 22+, downloads about 40 MB, a few minutes)

import { mkdir, writeFile } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';

const AGENT = 'writers-ideabase/0.1 (open data build script; https://github.com/Bison1881/writers-ideabase)';
const GEONAMES = 'https://download.geonames.org/export/dump/';
const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
const COAST_KM = 8;

async function get(url) {
  const res = await fetch(url, { headers: { 'User-Agent': AGENT } });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

/** The one file in a GeoNames zip (reads the central directory, so data descriptors are fine). */
function unzipOne(buf) {
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const cd = buf.readUInt32LE(end + 16);
  const method = buf.readUInt16LE(cd + 10);
  const size = buf.readUInt32LE(cd + 20);
  const local = buf.readUInt32LE(cd + 42);
  const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
  const data = buf.subarray(start, start + size);
  return (method === 8 ? inflateRawSync(data) : data).toString('utf8');
}

// ---------- Distances ----------

const R = 6371;
const rad = (d) => (d * Math.PI) / 180;
/** Kilometres between two points (close enough for short distances). */
function km(lat1, lon1, lat2, lon2) {
  const x = rad(lon2 - lon1) * Math.cos(rad((lat1 + lat2) / 2));
  const y = rad(lat2 - lat1);
  return Math.hypot(x, y) * R;
}
/** Kilometres from a point to a line segment, on a flat local projection. */
function kmToSegment(lat, lon, a, b) {
  const kx = R * Math.cos(rad(lat)) * (Math.PI / 180);
  const ky = R * (Math.PI / 180);
  const ax = (a[0] - lon) * kx;
  const ay = (a[1] - lat) * ky;
  const bx = (b[0] - lon) * kx;
  const by = (b[1] - lat) * ky;
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
  return Math.hypot(ax + t * dx, ay + t * dy);
}

const cellKey = (lat, lon) => `${Math.floor(lat)},${Math.floor(lon)}`;

async function coastIndex() {
  const geo = JSON.parse((await get(`${NE}ne_10m_coastline.geojson`)).toString('utf8'));
  const grid = new Map();
  for (const f of geo.features) {
    const lines = f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [f.geometry.coordinates];
    for (const line of lines)
      for (let i = 1; i < line.length; i++) {
        const seg = [line[i - 1], line[i]];
        const keys = new Set([cellKey(seg[0][1], seg[0][0]), cellKey(seg[1][1], seg[1][0])]);
        for (const k of keys) (grid.get(k) ?? grid.set(k, []).get(k)).push(seg);
      }
  }
  return (lat, lon) => {
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        for (const seg of grid.get(cellKey(lat + dy, lon + dx)) ?? []) if (kmToSegment(lat, lon, seg[0], seg[1]) <= COAST_KM) return true;
    return false;
  };
}

// ---------- Towns ----------

async function towns(onCoast) {
  console.log('GeoNames regions...');
  const regions = new Map(
    (await get(`${GEONAMES}admin1CodesASCII.txt`))
      .toString('utf8')
      .split('\n')
      .filter(Boolean)
      .map((l) => {
        const [code, name] = l.split('\t');
        return [code, name];
      }),
  );
  console.log('GeoNames towns (1,000 people and more)...');
  const text = unzipOne(await get(`${GEONAMES}cities1000.zip`));
  const out = {};
  let n = 0;
  for (const line of text.split('\n')) {
    const f = line.split('\t');
    if (f.length < 19) continue;
    const [, name, , , lat, lon, fclass, fcode, cc, , admin1, , , , pop, elev, dem] = f;
    // Populated places only, not parts of a city (PPLX) or places that are gone (PPLH, PPLQ, PPLW).
    if (fclass !== 'P' || ['PPLX', 'PPLH', 'PPLQ', 'PPLW', 'PPLCH'].includes(fcode)) continue;
    const y = Number(lat);
    const x = Number(lon);
    const height = elev ? Number(elev) : Number(dem) > -9000 ? Number(dem) : null;
    const c = (out[cc] ??= { regions: [], towns: [] });
    const region = regions.get(`${cc}.${admin1}`) ?? '';
    let ri = c.regions.indexOf(region);
    if (ri < 0) ri = c.regions.push(region) - 1;
    c.towns.push([name, ri, Number(pop), Math.round(y * 1000) / 1000, Math.round(x * 1000) / 1000, height, onCoast(y, x) ? 1 : 0]);
    n++;
  }
  for (const c of Object.values(out)) c.towns.sort((a, b) => b[2] - a[2]);
  console.log(`${n} towns in ${Object.keys(out).length} countries.`);
  return out;
}

// ---------- Natural places ----------

/** A point to stand for a line or shape: its label point if it has one, else the middle of its longest line or ring. */
function pointOf(f) {
  const p = f.properties;
  const lx = p.label_x ?? p.LABEL_X;
  const ly = p.label_y ?? p.LABEL_Y;
  if (lx != null && ly != null) return [lx, ly];
  const g = f.geometry;
  if (g.type === 'Point') return g.coordinates;
  const lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : g.type === 'Polygon' ? [g.coordinates[0]] : g.coordinates.map((poly) => poly[0]);
  const longest = lines.reduce((a, b) => (b.length > a.length ? b : a), []);
  if (!longest.length) return null;
  if (g.type === 'Polygon' || g.type === 'MultiPolygon') {
    const sx = longest.reduce((t, c) => t + c[0], 0);
    const sy = longest.reduce((t, c) => t + c[1], 0);
    return [sx / longest.length, sy / longest.length];
  }
  return longest[Math.floor(longest.length / 2)];
}

/** Natural Earth names come in capitals or short forms ("BROOKS RANGE", "Blue Mts."): write them out. */
const SMALL = new Set(['de', 'del', 'des', 'du', 'da', 'do', 'dos', 'das', 'la', 'le', 'les', 'of', 'the', 'and', 'y', 'e', 'el', 'al', 'as', 'an']);
function titleWord(w, first) {
  const lower = w.toLowerCase();
  if (!first && SMALL.has(lower)) return lower;
  return lower
    .split('-')
    .map((part) => part.replace(/^([dl][’'])?(\p{L})/u, (_, pre, c) => (pre ?? '') + c.toUpperCase()))
    .join('-');
}
export function cleanName(raw, cc) {
  let n = raw.replace(/\s+/g, ' ').trim();
  if (/\p{Lu}{2}/u.test(n) && n === n.toUpperCase()) n = n.split(' ').map((w, i) => titleWord(w, i === 0)).join(' ');
  const out = n
    .replace(/\bMts\./g, 'Mountains')
    .replace(/\bMt\./g, 'Mount')
    .replace(/\bRa\./g, 'Range')
    .replace(/\bPlat\./g, 'Plateau')
    .replace(/\bArch\./g, 'Archipelago')
    .replace(/\bCord\./g, 'Cordillera')
    .replace(/\bIs\./g, 'Islands')
    .replace(/^Pen\. de /, 'Península de ')
    .replace(/\bPen\./g, 'Peninsula')
    .replace(/^[îÎ]\. /, 'Île ')
    .replace(/^I\. /, 'Isla ')
    .replace(/^N\.I\. /, 'North Island ')
    .replace(/ I\.$/, ' Island')
    .replace(/^S\. /, cc === 'BR' ? 'Serra ' : 'Sierra ')
    .replace(/^R\. des /, 'Rivière des ')
    .replace(/^N\. /, 'North ')
    .replace(/^W\. /, 'West ');
  return out;
}

const KINDS = {
  mountain: 'mountain', 'range/mtn': 'mountain range', plateau: 'plateau', desert: 'desert', island: 'island', 'island group': 'islands',
  cape: 'cape', 'pen/cape': 'cape', peninsula: 'peninsula', plain: 'plain', delta: 'river delta', basin: 'basin', coast: 'coast', waterfall: 'waterfall',
  depression: 'depression', pass: 'mountain pass', lake: 'lake', reservoir: 'reservoir', 'alkaline lake': 'salt lake', river: 'river',
  gulf: 'gulf', bay: 'bay', strait: 'strait', sound: 'sound', channel: 'channel', lagoon: 'lagoon', fjord: 'fjord', reef: 'reef', sea: 'sea',
};

/** True when the point is inside the ring (ray casting). */
function inRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** The country a point is in, from Natural Earth's borders (1:10m), or null at sea. */
async function borders() {
  const geo = JSON.parse((await get(`${NE}ne_10m_admin_0_countries.geojson`)).toString('utf8'));
  const shapes = geo.features
    .map((f) => {
      const p = f.properties;
      const cc = [p.ISO_A2_EH, p.ISO_A2, p.WB_A2].find((c) => c && c !== '-99');
      const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
      const box = polys.flat(2).reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [180, 90, -180, -90]);
      return { cc, polys, box };
    })
    .filter((s) => s.cc);
  return (lat, lon) => {
    for (const s of shapes) {
      if (lon < s.box[0] || lon > s.box[2] || lat < s.box[1] || lat > s.box[3]) continue;
      for (const poly of s.polys) if (inRing(lon, lat, poly[0]) && !poly.slice(1).some((hole) => inRing(lon, lat, hole))) return s.cc;
    }
    return null;
  };
}

async function wild(townsByCountry) {
  console.log('Natural Earth places...');
  const countryAt = await borders();
  const layers = ['ne_10m_geography_regions_points', 'ne_10m_geography_regions_polys', 'ne_10m_geography_regions_elevation_points', 'ne_10m_lakes', 'ne_10m_rivers_lake_centerlines', 'ne_10m_geography_marine_polys'];
  // Nearest town (any size), to give each place a country.
  const grid = new Map();
  for (const [cc, c] of Object.entries(townsByCountry)) for (const t of c.towns) (grid.get(cellKey(t[3], t[4])) ?? grid.set(cellKey(t[3], t[4]), []).get(cellKey(t[3], t[4]))).push([cc, t[3], t[4]]);
  const nearest = (lat, lon) => {
    let best = null;
    for (let r = 0; r <= 4 && !best; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++)
          for (const [cc, y, x] of grid.get(cellKey(lat + dy, lon + dx)) ?? []) {
            const d = km(lat, lon, y, x);
            if (!best || d < best.d) best = { cc, d };
          }
    return best && best.d <= 400 ? best.cc : null;
  };
  const seen = new Set();
  const out = [];
  for (const layer of layers) {
    const geo = JSON.parse((await get(`${NE}${layer}.geojson`)).toString('utf8'));
    for (const f of geo.features) {
      const p = f.properties;
      const rawName = (p.name_en || p.name || p.NAME || '').trim();
      const kind = KINDS[String(p.featurecla ?? p.FEATURECLA ?? '').toLowerCase()];
      if (!rawName || !kind || !f.geometry) continue;
      const at = pointOf(f);
      if (!at) continue;
      const [lon, lat] = at;
      // Inside a country's borders, or (for seas, bays and straits) the country of the nearest town.
      const inside = countryAt(lat, lon);
      const cc = inside && townsByCountry[inside] ? inside : nearest(lat, lon);
      if (!cc) continue; // open ocean and the poles
      const name = cleanName(rawName, cc);
      const key = `${name}|${kind}|${cc}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const height = p.elevation != null && Number(p.elevation) > -9000 ? Number(p.elevation) : null;
      out.push([name, kind, cc, Math.round(lat * 1000) / 1000, Math.round(lon * 1000) / 1000, height]);
    }
  }
  out.sort((a, b) => a[2].localeCompare(b[2]) || a[0].localeCompare(b[0]));
  console.log(`${out.length} natural places.`);
  return out;
}

const onCoast = await coastIndex();
const byCountry = await towns(onCoast);
const nature = await wild(byCountry);
const built = new Date().toISOString().slice(0, 10);
await mkdir('data/places', { recursive: true });
await writeFile(
  'data/places/towns.json',
  `${JSON.stringify({
    meta: {
      source: 'GeoNames (geonames.org), CC BY 4.0; coast from Natural Earth (public domain)',
      built,
      format: 'countries[cc].towns: [name, region (index into regions), population, latitude, longitude, height in metres or null, on the sea coast (1 or 0)], largest first.',
      caveats: ['Populations are the latest GeoNames figures, not historical.', 'On the coast means within 8 km of the sea coastline; lake shores do not count.'],
    },
    countries: byCountry,
  })}\n`,
);
await writeFile(
  'data/places/natural.json',
  `${JSON.stringify({
    meta: {
      source: 'Natural Earth (naturalearthdata.com), public domain',
      built,
      format: 'places: [name, kind, country, latitude, longitude, height in metres or null].',
      caveats: ['The country is the one whose borders hold the place\'s label point (Natural Earth 1:10m), or for seas, bays and straits the country of the nearest town. A place that crosses borders (a long river, a big desert) is listed once.'],
    },
    places: nature,
  })}\n`,
);
console.log('Done.');
