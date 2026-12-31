/**
 * What the search box of CityMETER · Hospital knows by name: the entries js/shell/fuzzy.js matches and js/shell/search.js
 * lists (js/shell/finder.js lists them).
 *
 * The product statement reads where beds and facilities are, by area and by affiliation. So a name typed here opens
 * the level that answers it: a province or a เขต/อำเภอ (its beds and facilities), a rail station (the facilities round
 * it), an affiliation or a facility type (where it is), or one facility (its profile). A facility is also found by its
 * code. The order below is the order among equal matches: places first.
 *
 * Pure: entries from the decoded dataset; no DOM, no numbers shown (a row names what it is and where).
 */
import {areaWord, buildAreaIndex} from './areas.js';
import {provinces, setProvinces, decodeDataset} from './model.js';

export const SEARCH_KINDS = Object.freeze([
  // A facility comes before a station of the same name, and the station is not chosen ahead: the page is about
  // facilities (“ศิริราช”).
  {id: 'aff', auto: true}, {id: 'group', auto: true}, {id: 'facility'}, {id: 'station', level: 'station'},
]);
/** Words a name may begin with, or carry, that people add or leave out; an array is one word and its abbreviations. */
export const SEARCH_HEADS = Object.freeze([['โรงพยาบาลส่งเสริมสุขภาพตำบล', 'รพ.สต.'], ['โรงพยาบาล', 'รพ.'], 'คลินิก', 'สถานพยาบาล', 'ศูนย์บริการสาธารณสุข', 'hospital', 'clinic']);
/** What to try when nothing is found: the kinds of name this demo knows. */
export const SEARCH_HINT = 'ลองชื่อสถานพยาบาล รหัส สังกัด สถานี เขต/อำเภอ หรือจังหวัด';

/** Every entry, the few places and filters first, then the facilities. */
/**
 * The English an English page shows for a word of the page's own vocabulary (js/lang-en.js through `en`, which is
 * js/shell/i18n.js#translate there and nothing on a Thai page): the list finds the entry by it and heads its row with
 * it. The data keeps these words in Thai only.
 */
const englishOf = (en, th) => { const x = en ? en(th) : null; return typeof x === 'string' && x && x !== th && !/\p{Script=Thai}/u.test(x) ? x : undefined; };

export function* searchEntries({data, index, en = null}) {
  const byCode = new Map(provinces().map(p => [p.code, p]));
  const places = new Map();
  for (const a of index.byId.values()) {
    const p = byCode.get(a.province);
    places.set(a.id, [a.name, a.nameEn, p?.th, p?.en]);
  }
  for (const s of data.stations) yield {id: s.id, kind: 'station', name: s.name, nameEn: s.nameEn, station: s};
  for (const a of data.affiliations) yield {id: a.id, kind: 'aff', name: a.th, nameEn: englishOf(en, a.th)};
  for (const g of data.groups) yield {id: g.id, kind: 'group', name: g.th, nameEn: g.en, aka: [g.short]};
  const provinceOnly = new Map();
  for (const r of data.rows) {
    let within = r.area ? places.get(r.area) : provinceOnly.get(r.province);
    if (!within) { const p = byCode.get(r.province); within = [p?.th, p?.en]; provinceOnly.set(r.province, within); }
    yield {id: r.id, kind: 'facility', name: r.name, aka: r.nameOff ? [r.nameOff] : undefined, codes: [r.id, String(r.id).split('-').pop()], within, province: r.province, area: r.area, weight: r.importance || 0, row: r};
  }
}

/** The line under a name in the list: what it is and where. Thai; an English page translates it part by part. */
export function searchNote(entry, {index, data}) {
  const province = code => provinces().find(p => p.code === code)?.th || '';
  // A station reads as the head of its own panel does: the word, its lines, “กำลังสร้าง” while it is being built.
  if (entry.kind === 'station') return ['สถานีรถไฟฟ้า', ...(entry.station.lines || []), entry.station.status === 'construction' ? 'กำลังสร้าง' : ''].filter(Boolean).join(' · ');
  if (entry.kind === 'aff') return 'สังกัด';
  if (entry.kind === 'group') return 'ประเภทสถานพยาบาล';
  const r = entry.row, a = r.area ? index.byId.get(r.area) : null;
  return [data.groups[r.group]?.short, a?.name, province(r.province)].filter(Boolean).join(' · ');
}

/** The address a name opens, in the shared grammar (js/shell/url.js). */
export function searchAddress(entry) {
  const id = encodeURIComponent(entry.id);
  if (entry.kind === 'station') return `e=station:${id}`;
  if (entry.kind === 'aff') return `f.aff=${id}`;
  if (entry.kind === 'group') return `f.group=${id}`;
  if (entry.kind === 'facility') return `e=facility:${id}`;
  return '';
}

/** The files the names come from, and how they are read, for the pictures and titles of shared links. */
export const SEARCH_FILES = Object.freeze({rows: 'data/hospitals.json', index: 'data/area-index.json'});
export function searchContext({rows, index: raw}) { setProvinces(raw.provinces); const index = buildAreaIndex(raw); return {data: decodeDataset(rows, index), index}; }
