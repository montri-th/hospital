/**
 * Hospital · people aged 60 and over in the area (time-series plan TS-28): the shared population files Administrative
 * Area publishes on the same Pages site (owner decision OD-T7), read with the shared trend module (citymeter-shell,
 * js/shell/trend.js) the way every demo reads a series. Context for the area, never a figure about a hospital: the files
 * count people in the civil register, not patients, visits or beds. No file is read from production.
 *
 * One pack per province (`<CODE>.json`, citymeter-trend-pack/1 since citymeter-shell 0.7.4 — three files before), each
 * measure holding the country, the province and its districts (`TH.json` holds the country alone):
 *   population-age-60-plus   the line, with the module's pieces (question, sentence, chart, badge, table, chips)
 *   population-age-15-59     with the next measure, the denominator of the share: the three age groups add up to the
 *   population-age-0-14      people with an age in the register (Administrative Area DATA_METHOD §16)
 * One sentence follows the line: the share of people aged 60 and over in the latest month where all three are measured
 * and in the same month a year earlier, the change in percentage points. A month any group lacks has no share.
 * Shown on the country and province overview and on a district, each against the area above it, under a heading that
 * names it the area's context (no caveat on screen: what the files count is in DATA_METHOD.md behind “วิธีนับ”); the
 * view's one provenance line names the files' source (`trendSource`).
 */
import {summaryText, chartHtml, badgeHtml, tableHtml, chipsHtml, chipsOf, direction, periodLabel, dateLabel, isMeasured, trendFromPack, TREND_SCHEMA} from './shell/trend.js';

/**
 * Where Administrative Area publishes the population files, relative to this page as every data fetch is: the demos
 * stand side by side on the CityMETER Pages site and on GitHub Pages.
 */
export const CONTEXT_BASE = '../administrativearea/data/trend/population-pack/';
/** The files this view reads: the 60+ line, and the two other age groups for the share. */
export const MEASURES = Object.freeze({
  older: {id: 'population-age-60-plus'},
  working: {id: 'population-age-15-59'},
  young: {id: 'population-age-0-14'},
});

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

/** The trend address of a place: TH for the country, the province code, or a district `KKN/D/4006`. */
export function trendAt({province = '', area = null} = {}) {
  if (area?.id && area.province) return `${area.province}/D/${area.id}`;
  return province || 'TH';
}

/** The province file a place reads from (the country reads TH). */
export const provinceOf = at => (!at || at === 'TH' ? 'TH' : String(at).split('/')[0]);
/** The URL of the population pack of a place: one file for the three measures (since citymeter-shell 0.7.4, OD-T33 ข). */
export const contextFile = at => `${CONTEXT_BASE}${provinceOf(at)}.json`;
/** The three measures of a place out of its pack (citymeter-trend-pack/1), by key; a measure the pack lacks is null. */
export const contextDocs = pack => Object.fromEntries(Object.entries(MEASURES).map(([key, m]) => [key, trendFromPack(pack, m.id)]));

/** A file is usable when it is the contract and names the measure this view expects. */
export const validTrend = (doc, id) => doc?.schema === TREND_SCHEMA && doc.measure?.id === id && doc.areas && typeof doc.areas === 'object';

/** Ten years where the area's latest definition holds ten, else every month. */
export function defaultChip(doc, at) {
  return chipsOf(doc, at).includes('10y') ? '10y' : 'all';
}
const chipFor = (doc, at, chip) => (chip && chipsOf(doc, at).includes(chip) ? chip : defaultChip(doc, at));

/** The share of people aged 60 and over among the people with an age, for one month; null when a group is not measured. */
export function shareAt(docs, at, period) {
  const value = key => {
    const p = (docs?.[key]?.areas?.[at] || []).find(q => q[0] === period);
    return p && isMeasured(p[2]) && Number.isFinite(p[1]) ? p[1] : null;
  };
  const older = value('older'), working = value('working'), young = value('young');
  if (older === null || working === null || young === null || older + working + young <= 0) return null;
  const withAge = older + working + young;
  return {period, older, withAge, pct: (older / withAge) * 100};
}

/** The latest month with a share, and the same month a year earlier when it has one too. */
export function shareReading(docs, at) {
  const series = docs?.older?.areas?.[at] || [];
  for (let i = series.length - 1; i >= 0; i--) {
    const now = shareAt(docs, at, series[i][0]);
    if (!now) continue;
    const [y, m] = now.period.split('-');
    return {now, before: shareAt(docs, at, `${Number(y) - 1}-${m}`)};
  }
  return null;
}

const one = v => (Math.round(v * 10) / 10).toFixed(1);
const signed = v => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${one(Math.abs(v))}`;

/** The share sentence in the page's language; empty when the place has no month with all three groups measured. */
export function shareText(reading, at, {lang = 'th', nameOf = a => a} = {}) {
  if (!reading) return '';
  const e = lang === 'en';
  const {now, before} = reading;
  const head = e
    ? `${nameOf(at, lang)} · people aged 60 and over were ${one(now.pct)}% of the people with an age in the register (${periodLabel(now.period, lang)})`
    : `${nameOf(at, lang)} · คนอายุ 60 ปีขึ้นไปเป็น ${one(now.pct)}% ของคนที่มีอายุในทะเบียน (${periodLabel(now.period, lang)})`;
  if (!before) return head;
  const points = Math.round(now.pct * 10) / 10 - Math.round(before.pct * 10) / 10;
  return e
    ? `${head} · the same month a year earlier ${one(before.pct)}% (${signed(points)} percentage points)`
    : `${head} · เดือนเดียวกันปีก่อน ${one(before.pct)}% (${signed(points)} จุด)`;
}

/**
 * The reading of one place: the 60+ line with the module's pieces, then the share sentence. Empty when the file holds
 * no measured month for the place (the section is then left out, never drawn empty).
 */
export function trendBlocks(docs, at, {chip = '', t = '', nameOf = a => a, lang = 'th'} = {}) {
  const doc = docs?.older;
  if (!validTrend(doc, MEASURES.older.id) || !(doc.areas[at] || []).some(p => isMeasured(p[2]))) return '';
  const e = lang === 'en';
  const c = chipFor(doc, at, chip);
  const question = e ? doc.display?.questionEn : doc.display?.question;
  const share = shareText(shareReading(docs, at), at, {lang, nameOf});
  return `<div class="trend" data-schema="${TREND_SCHEMA}" data-measure="${esc(doc.measure.id)}" data-scale="${esc(doc.display?.scale || 'landometer-series-10-v8')}">`
    + (question ? `<p class="trend-question">${esc(question)}</p>` : '')
    + `<p class="trend-summary">${esc(summaryText(doc, at, {chip: c, lang, nameOf}))}</p>`
    + chartHtml(doc, at, {chip: c, lang, nameOf, t})
    + badgeHtml(direction(doc, at, {chip: c}), {lang})
    + (share ? `<p class="trend-share">${esc(share)}</p>` : '')
    + `<details class="trend-table-fold"><summary>${e ? 'Show as a table' : 'ดูเป็นตาราง'}</summary>${tableHtml(doc, at, {chip: c, lang, nameOf})}</details>`
    + chipsHtml(doc, at, {chip: c, lang})
    + '</div>';
}

/** The files' source as one part of the view's provenance line, in the page's language (the date they were read). */
export function trendSource(doc, lang = 'th') {
  const read = dateLabel(doc.source.retrievedAt, lang);
  return lang === 'en'
    ? `people by age: civil register (CityMETER production) via CityMETER Administrative Area, read ${read}`
    : `คนตามอายุ: ทะเบียนราษฎร (CityMETER production) ผ่าน CityMETER Administrative Area อ่าน ${read}`;
}

/**
 * (0.7.0) Patients by fiscal year from CityMETER production (scripts/build-trend.py, at the owner's request): outpatient
 * visits and inpatient cases 2565–2568. An area's line sums only the facilities with a figure in every year, because the
 * set of facilities that report changed sharply in 2567, and one sentence says how many those are; a facility's own bars
 * keep every year it has, a year without a figure shown as no figure, never zero.
 */
export const SERVICES = Object.freeze({
  opd: {id: 'hospital-opd-visits', file: 'data/trend/opd-visits.json', facilities: 'data/trend/opd-visits-facilities.json'},
  ipd: {id: 'hospital-ipd-cases', file: 'data/trend/ipd-cases.json', facilities: 'data/trend/ipd-cases-facilities.json'},
});
/** Per area and measure: [facilities with a figure in every year, with a figure in any year] (one small file for areas). */
export const COVERAGE_FILE = 'data/trend/services-coverage.json';
export const validCoverage = doc => doc?.schema === 'citymeter-hospital-services-coverage/1' && Boolean(doc.opd && doc.ipd);

/** A facility's trend address (its main code under its district, else its province); null for a facility production lacks. */
export function facilityAt(row) {
  const id = String(row?.id || '');
  if (!id.startsWith('CMH-') || !row.province) return null;
  return row.area ? `${row.province}/D/${row.area}/H/${id.slice(4)}` : `${row.province}/H/${id.slice(4)}`;
}

/** An area's counts from the coverage file: {every, any}; zeros when the file or the area is not there. */
export const coverageAt = (cov, key, at) => {
  const c = cov?.[key]?.[at];
  return {every: c?.[0] || 0, any: c?.[1] || 0};
};

/** Facilities under a place in a facility file: with a figure in every year (what the area's line counts) and in any year. */
export function coverageOf(facDoc, at) {
  const prefix = at === 'TH' ? '' : `${at}/`;
  let any = 0, every = 0;
  for (const [k, pts] of Object.entries(facDoc?.areas || {})) {
    if (prefix && !k.startsWith(prefix)) continue;
    const measured = pts.filter(p => isMeasured(p[2])).length;
    if (measured) any++;
    if (measured && measured === pts.length) every++;
  }
  return {any, every};
}

const count = (n, lang) => Number(n).toLocaleString(lang === 'en' ? 'en-US' : 'th-TH');

/** The sentence under an area's line: how many facilities it counts, of how many with any figure here. */
export function coverageText({any, every}, lang = 'th') {
  if (!any) return '';
  return lang === 'en'
    ? `Counts the ${count(every, lang)} facilities with a figure in every fiscal year 2022–2025, of ${count(any, lang)} with a figure in at least one year here.`
    : `นับ ${count(every, lang)} แห่งที่มีตัวเลขครบทุกปีงบประมาณ 2565–2568 จาก ${count(any, lang)} แห่งที่มีตัวเลขอย่างน้อยหนึ่งปีในพื้นที่นี้`;
}

/** Outpatient then inpatient for one place, each with the module's pieces; empty when no file holds a figure for it. */
export function patientBlocks(docs, at, {chip = '', t = '', nameOf = a => a, lang = 'th', facility = false} = {}) {
  const e = lang === 'en';
  let html = '';
  for (const key of ['opd', 'ipd']) {
    const doc = facility ? docs?.[`${key}Fac`] : docs?.[key];
    if (!validTrend(doc, SERVICES[key].id) || !(doc.areas[at] || []).some(p => isMeasured(p[2]))) continue;
    const c = chipFor(doc, at, chip);
    const question = e ? doc.display?.questionEn : doc.display?.question;
    const cover = facility ? '' : coverageText(coverageAt(docs?.cov, key, at), lang);
    html += `<div class="trend" data-schema="${TREND_SCHEMA}" data-measure="${esc(doc.measure.id)}" data-scale="${esc(doc.display?.scale || 'landometer-series-10-v8')}">`
      + (question ? `<p class="trend-question">${esc(question)}</p>` : '')
      + `<p class="trend-summary">${esc(summaryText(doc, at, {chip: c, lang, nameOf}))}</p>`
      + chartHtml(doc, at, {chip: c, lang, nameOf, t})
      + badgeHtml(direction(doc, at, {chip: c}), {lang})
      + (cover ? `<p class="trend-share">${esc(cover)}</p>` : '')
      + `<details class="trend-table-fold"><summary>${e ? 'Show as a table' : 'ดูเป็นตาราง'}</summary>${tableHtml(doc, at, {chip: c, lang, nameOf})}</details>`
      + chipsHtml(doc, at, {chip: c, lang})
      + '</div>';
  }
  return html;
}

/** The patient files' source as one part of the view's provenance line (the day production was read). */
export function patientSource(doc, lang = 'th') {
  const read = dateLabel(doc.source.retrievedAt, lang);
  return lang === 'en'
    ? `patients by fiscal year: CityMETER production (from the Ministry of Public Health GIS Health system), read ${read}`
    : `ผู้ป่วยรายปีงบประมาณ: CityMETER production (จากระบบ GIS Health กระทรวงสาธารณสุข) อ่าน ${read}`;
}

