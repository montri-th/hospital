/**
 * People aged 60 and over in the area (time-series plan TS-28): Administrative Area's population files read by URL, the
 * 60+ line with the shared module's pieces, the share among the people with an age, and the views that show them.
 *   files   the URL of each measure for the country, a province and a district · a file that is not the contract or
 *           names another measure is refused
 *   share   older ÷ (0–14 + 15–59 + 60+) from the files' own numbers, the same month a year earlier, percentage points;
 *           a month any group lacks has no share (never 0)
 *   views   the section under its heading on the overview and on a district, the source inside the one provenance line,
 *           English without Thai, no section without the file
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {load, readJSON} from './helpers.js';
import {renderOverview, renderArea, trendSection} from '../js/panel.js';
import {buildOverview, buildAreaProfile, stationsOf} from '../js/profile-model.js';
import {summarizeAreaInsight, filterAreaRows} from '../js/area-insight.js';
import {summarize, unitWords} from '../js/model.js';
import {CONTEXT_BASE, MEASURES, contextDocs, contextFile, provinceOf, trendAt, trendBlocks, trendSource, validTrend, shareAt, shareReading, shareText, defaultChip} from '../js/trend-view.js';
import {TREND_SCHEMA, TREND_PACK_SCHEMA} from '../js/shell/trend.js';

const text = html => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const {docs} = readJSON('tests/fixtures/population-context-BKK.json');
const NAMES = {TH: ['ประเทศไทย', 'Thailand'], BKK: ['กรุงเทพมหานคร', 'Bangkok'], 'BKK/D/1037': ['เขตราชเทวี', 'Ratchathewi']};
const nameOf = (at, lang = 'th') => NAMES[at]?.[lang === 'en' ? 1 : 0] || at;
const point = (key, at, period) => docs[key].areas[at].find(p => p[0] === period);

test('the three measures come out of one pack, by the province of the place (OD-T33 ข)', () => {
  assert.equal(CONTEXT_BASE, '../administrativearea/data/trend/population-pack/');
  assert.equal(contextFile('TH'), '../administrativearea/data/trend/population-pack/TH.json');
  assert.equal(contextFile('BKK'), '../administrativearea/data/trend/population-pack/BKK.json');
  assert.equal(contextFile('BKK/D/1037'), '../administrativearea/data/trend/population-pack/BKK.json');
  const pack = {schema: TREND_PACK_SCHEMA, area: 'BKK', measures: Object.values(MEASURES).map(m => m.id), docs: Object.fromEntries(Object.entries(MEASURES).map(([k, m]) => [m.id, docs[k]]))};
  assert.deepEqual(contextDocs(pack), docs);
  assert.equal(contextDocs({...pack, docs: {}}).older, null, 'a measure the pack lacks is null');
  assert.equal(provinceOf(''), 'TH');
  assert.equal(trendAt({}), 'TH');
  assert.equal(trendAt({province: 'KKN'}), 'KKN');
  assert.equal(trendAt({province: 'KKN', area: {id: '1037', province: 'BKK'}}), 'BKK/D/1037');
  for (const [key, m] of Object.entries(MEASURES)) {
    assert.equal(docs[key].schema, TREND_SCHEMA);
    assert.ok(validTrend(docs[key], m.id), key);
  }
  assert.equal(validTrend(docs.working, MEASURES.older.id), false, 'another measure is refused');
  assert.equal(validTrend({...docs.older, schema: 'other'}, MEASURES.older.id), false);
});

test('the share is the 60+ over the three age groups, from the files’ own numbers', () => {
  for (const at of ['BKK', 'BKK/D/1037']) {
    const reading = shareReading(docs, at);
    const [o, w, y] = ['older', 'working', 'young'].map(k => point(k, at, '2026-11')[1]);
    assert.equal(reading.now.period, '2026-11');
    assert.equal(reading.now.older, o);
    assert.equal(reading.now.withAge, o + w + y);
    assert.equal(reading.now.pct, (o / (o + w + y)) * 100);
    const [o0, w0, y0] = ['older', 'working', 'young'].map(k => point(k, at, '2025-11')[1]);
    assert.equal(reading.before.pct, (o0 / (o0 + w0 + y0)) * 100);
  }
  // Bangkok, November 2026: 1,338,455 of 5,252,996 people with an age.
  assert.match(shareText(shareReading(docs, 'BKK'), 'BKK', {nameOf}), /^กรุงเทพมหานคร · คนอายุ 60 ปีขึ้นไปเป็น 25\.5% ของคนที่มีอายุในทะเบียน \(พ\.ย\. 2569\) · เดือนเดียวกันปีก่อน \d+\.\d% \([+−±]\d+\.\d จุด\)$/);
});

test('a month any age group lacks has no share, never 0', () => {
  const broken = structuredClone(docs);
  const last = broken.young.areas.BKK.at(-1);
  last[1] = null; last[2] = 'suppressed';
  assert.equal(shareAt(broken, 'BKK', '2026-11'), null);
  const reading = shareReading(broken, 'BKK');
  assert.equal(reading.now.period, '2026-10', 'the latest month all three hold');
  assert.equal(shareReading({older: docs.older}, 'BKK'), null, 'without the other groups there is no share');
  assert.equal(shareText(null, 'BKK'), '');
});

test('the block: the line with the module’s pieces, then the share; nothing without a measured month', () => {
  const th = text(trendBlocks(docs, 'BKK/D/1037', {nameOf}));
  assert.match(th, /เขตราชเทวี · คนอายุ 60 ปีขึ้นไป: เฉลี่ย 12 เดือนล่าสุด/);
  assert.match(th, /คนอายุ 60 ปีขึ้นไปเป็น \d+\.\d% ของคนที่มีอายุในทะเบียน/);
  assert.match(th, /ดูเป็นตาราง/);
  assert.doesNotMatch(th, /undefined|NaN|null/);
  assert.equal(defaultChip(docs.older, 'BKK'), 'all', 'three years in the fixture: no ten-year chip');
  const en = text(trendBlocks(docs, 'BKK/D/1037', {nameOf, lang: 'en'}));
  assert.match(en, /Ratchathewi · People aged 60 and over: average of the latest 12 months/);
  assert.match(en, /percentage points/);
  assert.doesNotMatch(en, /[฀-๿]/, 'no Thai on the English page');
  assert.equal(trendBlocks(docs, 'KKN', {nameOf}), '', 'a place the file does not hold');
  assert.equal(trendBlocks({}, 'BKK', {nameOf}), '');
  assert.match(trendSource(docs.older), /^คนตามอายุ: ทะเบียนราษฎร \(CityMETER production\) ผ่าน CityMETER Administrative Area อ่าน /);
  assert.doesNotMatch(trendSource(docs.older, 'en'), /[฀-๿]/);
});

test('the views: the section under its heading, the source in the one provenance line', () => {
  const {data, index} = load();
  const rows = data.rows;
  const trend = {html: trendBlocks(docs, 'BKK/D/1037', {nameOf}), source: trendSource(docs.older)};
  const ctx = {meta: data.meta, unit: unitWords('beds'), index, groups: data.groups, filtered: false, trend};
  const area = renderArea(buildAreaProfile(rows, '1037', index, data.groups, {metric: 'beds', affiliations: data.affiliations}), () => '#000', ctx);
  const insight = summarizeAreaInsight(rows, index, {metric: 'beds'});
  const overview = renderOverview({insight, summary: summarize(filterAreaRows(rows, new Set(insight.areaIds))),
    overview: buildOverview(rows, index, {groups: data.groups, affiliations: data.affiliations, metric: 'beds'}),
    focusMode: 'auto', provinces: [], unknownProvince: 0, province: '', stations: stationsOf(rows, 'beds'), ctx});
  for (const html of [area, overview]) {
    assert.equal((html.match(/class="hint panel-foot provenance"/g) || []).length, 1, 'one provenance line');
    assert.match(text(html), /บริบทพื้นที่: คนอายุ 60 ปีขึ้นไป/);
    assert.match(text(html), /คนตามอายุ: ทะเบียนราษฎร \(CityMETER production\)/);
    assert.ok(html.indexOf('trend-section') < html.indexOf('panel-foot provenance'), 'the section comes before the provenance line');
  }
  assert.equal(trendSection({}), '');
  const bare = renderArea(buildAreaProfile(rows, '1037', index, data.groups, {metric: 'beds', affiliations: data.affiliations}), () => '#000', {...ctx, trend: null});
  assert.doesNotMatch(bare, /trend-section|คนตามอายุ/);
});
