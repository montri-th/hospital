/**
 * How the area has changed (time-series plan TS-68): js/context-trends.js reads the context files Administrative Area
 * publishes. The documents here are small fixtures in the
 * citymeter-trend/1 contract, so the tests do not depend on the other demo's files.
 *   files     the population pack follows the province, every other view is one file; a district reads its own
 *             population and its province for the rest; the country has no moves
 *   section   the switch, the level line, a flow read part by part, each view's definition line, one source line with
 *             the source, the date it was read, the unit and the outline; loading, failed and empty; English
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {AA_TREND, contextFile, healthLatestFile, readAt, contextDoc, validContext, viewsAt, viewFor, contextSection} from '../js/context-trends.js';
import {TREND_SCHEMA, TREND_PACK_SCHEMA} from '../js/shell/trend.js';

const text = html => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const YEARLY = {rule: 'yearly-first-last', flatPct: 2, consistency: [80, 60]};
const MONTHLY = {rule: 'monthly-12v12', flatPct: 2, minMeasured: 22, consistency: [80, 60]};
const source = {name: 'fixture', file: 'fixture', retrievedAt: '2026-12-16T20:14:26+07:00', sha256: '0'.repeat(64)};
const months = Array.from({length: 36}, (_, i) => `${2024 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`);
const years = (from, to) => Array.from({length: to - from + 1}, (_, i) => String(from + i));

function yearly(id, from, to, places, {parts = null, unit = 'คน', level = 'province'} = {}) {
  const series = (base, step) => years(from, to).map((y, i) => [y, base + step * i, 'measured']);
  const areas = {};
  for (const [at, base] of places) areas[at] = parts ? parts.flatMap((p, k) => series(base - 1000 * k, k ? 40 : -60).map(q => [...q, p.id])) : series(base, 25);
  const unitEn = {'คน': 'people', 'ครั้ง': 'moves', 'พันคน': 'thousand people', 'ล้านหน่วย': 'GWh'}[unit];
  return {schema: TREND_SCHEMA, measure: {id, th: id, en: id, unit, unitEn, denominator: null, kind: parts ? 'S3' : 'S1', additive: true, ...(parts ? {parts} : {})},
    source, time: {mode: 'YEAR', grain: 'year', start: String(from), end: String(to), preliminaryFrom: null, calendar: 'gregorian'},
    boundary: {level, version: 'fixture'}, segments: [{id: 's', from: String(from), to: String(to), definition: 'd', definitionEn: 'd'}],
    areas, parents: Object.fromEntries(Object.keys(areas).filter(a => a !== 'TH').map(a => [a, 'TH'])),
    display: {chart: parts ? 'inout' : 'bars', transform: 'none', scale: 'landometer-series-10-v8', question: `คำถาม ${id}`, questionEn: `Question ${id}`, table: true},
    direction: YEARLY, notes: []};
}
const population = {schema: TREND_SCHEMA, measure: {id: 'population', th: 'คนในทะเบียน', en: 'Registered population', unit: 'คน', unitEn: 'people', denominator: null, kind: 'S1', additive: true, stock: true},
  source, time: {mode: 'MONTH', grain: 'month', start: months[0], end: months.at(-1), preliminaryFrom: null, calendar: 'gregorian'},
  boundary: {level: 'district', version: 'fixture'}, segments: [{id: 's', from: months[0], to: months.at(-1), definition: 'd', definitionEn: 'd'}],
  areas: Object.fromEntries([['TH', 65e6], ['KKN', 1.8e6], ['KKN/D/4001', 4.1e5]].map(([at, v]) => [at, months.map((m, i) => [m, v + i * 10, 'measured'])])),
  parents: {KKN: 'TH', 'KKN/D/4001': 'KKN'},
  display: {chart: 'line', transform: 'none', scale: 'landometer-series-10-v8', question: 'คำถาม population', questionEn: 'Question population', table: true},
  direction: MONTHLY, notes: []};
const pack = {schema: TREND_PACK_SCHEMA, area: 'KKN', measures: ['population'], docs: {population}};
const BIRTHS = [{id: 'births', th: 'เกิด', en: 'Births', sign: 1}, {id: 'deaths', th: 'ตาย', en: 'Deaths', sign: -1}];
const MOVES = [{id: 'in', th: 'ย้ายเข้า', en: 'Moved in', sign: 1}, {id: 'out', th: 'ย้ายออก', en: 'Moved out', sign: -1}];
const docs = new Map([
  [contextFile('population', 'KKN'), contextDoc('population', pack)],
  [contextFile('population', 'TH'), contextDoc('population', {...pack, area: 'TH'})],
  [contextFile('births-deaths', 'KKN'), yearly('births-deaths', 2011, 2025, [['TH', 700000], ['KKN', 17000]], {parts: BIRTHS})],
  [contextFile('moves', 'KKN'), yearly('moves', 2012, 2025, [['KKN', 70000]], {parts: MOVES, unit: 'ครั้ง'})],
  [contextFile('employment', 'KKN'), yearly('employment', 2020, 2024, [['TH', 38000], ['KKN', 900]], {unit: 'พันคน'})],
  [contextFile('electricity-residential', 'KKN'), yearly('electricity-residential', 2018, 2023, [['TH', 45000], ['KKN', 800]], {unit: 'ล้านหน่วย'})],
]);
const names = {TH: 'ประเทศไทย', KKN: 'ขอนแก่น', 'KKN/D/4001': 'อำเภอเมืองขอนแก่น'};
const nameOf = a => names[a] || a;
const namesEn = {TH: 'Thailand', KKN: 'Khon Kaen', 'KKN/D/4001': 'Mueang Khon Kaen'};
const extraViews = ['health-doctors', 'health-nurses'];

function healthFixture(id) {
  const nurses = id === 'health-nurses';
  const doc = yearly(id, 2015, 2024, [['TH', 10000], ['KKN', 200]]);
  doc.measure = {...doc.measure, th: nurses ? 'พยาบาล' : 'แพทย์', en: nurses ? 'Nurses' : 'Doctors'};
  doc.display = {...doc.display, chart: 'line'};
  doc.areas.KKN[4] = ['2019', null, 'no_data'];
  if (nurses) doc.segments = [
    {id: 'before', from: '2015', to: '2021', definition: 'ก่อนรวมพยาบาลเทคนิค', definitionEn: 'Before technical nurses were counted'},
    {id: 'after', from: '2022', to: '2024', definition: 'รวมพยาบาลเทคนิค', definitionEn: 'Includes technical nurses'},
  ];
  return doc;
}

const workforceDocs = new Map(docs);
for (const id of extraViews) workforceDocs.set(contextFile(id, 'KKN'), healthFixture(id));
const latestDoc = {
  schema: 'citymeter-health-latest/1',
  source: {name: 'แหล่งข้อมูลตัวอย่าง', nameEn: 'Fixture facility reports', retrievedAt: '2026-12-17'},
  areas: {
    TH: {facilities: 5, doctorsFullTime: 6, doctorsPartTime: 1, withDoctors: 3, registeredNurses: 15, technicalNurses: 3, withNurses: 5, withTechnicalNurses: 4, snapFrom: '2026-11', snapTo: '2026-11'},
    KKN: {facilities: 3, doctorsFullTime: 1717, doctorsPartTime: null, withDoctors: 1, registeredNurses: 5766, technicalNurses: 0, withNurses: 2, withTechnicalNurses: 1, snapFrom: '2019-03', snapTo: '2026-11'},
    'KKN/D/4001': {facilities: 3, doctorsFullTime: 28, doctorsPartTime: null, withDoctors: 2, registeredNurses: 43, technicalNurses: 2, withNurses: 3, withTechnicalNurses: 1, snapFrom: '2024-05', snapTo: '2026-07'},
  },
};
const latestFile = healthLatestFile('health-doctors');
const withLatest = new Map([...workforceDocs, [latestFile, latestDoc]]);

test('files: the population pack follows the province, the other views are one file each; a district reads its province for them', () => {
  assert.equal(contextFile('population', 'KKN/D/4001'), `${AA_TREND}population-pack/KKN.json`);
  assert.equal(contextFile('population', 'TH'), `${AA_TREND}population-pack/TH.json`);
  assert.equal(contextFile('moves', 'KKN/D/4001'), `${AA_TREND}moves.json`);
  assert.deepEqual([readAt('population', 'KKN/D/4001'), readAt('births-deaths', 'KKN/D/4001'), readAt('employment', 'TH')], ['KKN/D/4001', 'KKN', 'TH']);
  assert.ok(validContext('population', contextDoc('population', pack)));
  assert.ok(!validContext('moves', contextDoc('population', pack)), 'a file must name the view’s measure');
  const defaults = ['population', 'births-deaths', 'moves', 'employment', 'electricity-residential', 'electricity-business'];
  assert.deepEqual(viewsAt('TH').map(v => v.id), defaults.filter(id => id !== 'moves'));
  assert.deepEqual(viewsAt('KKN/D/4001').map(v => v.id), defaults);
  assert.equal(viewFor('TH', 'moves').id, 'population', 'a view the place does not offer falls back to the population');
});

test('a district: its own population by month, the switch with six views, one source line', () => {
  const html = contextSection(docs, 'KKN/D/4001', {nameOf});
  assert.equal((html.match(/data-context-view=/g) || []).length, 6);
  assert.match(html, /data-context-view="population" aria-pressed="true"/);
  assert.match(text(html), /พื้นที่นี้เปลี่ยนไปอย่างไร/);
  assert.match(text(html), /อำเภอเมืองขอนแก่น · คนในทะเบียน: เฉลี่ย 12 เดือนล่าสุด/);
  assert.equal((html.match(/class="hint panel-foot ctx-source"/g) || []).length, 1);
  assert.match(text(html), /ที่มา: ทะเบียนราษฎร \(CityMETER production\) อ่าน .* ผ่าน CityMETER Administrative Area · หน่วย คน · ขอบเขตอำเภอและจังหวัดตามฐาน CityMETER/);
});

test('a district reading a province view says so; a flow is read part by part; each flow carries its own definition', () => {
  const births = contextSection(docs, 'KKN/D/4001', {view: 'births-deaths', nameOf});
  assert.match(text(births), /ข้อมูลระดับจังหวัด · ขอนแก่น/);
  assert.equal((births.match(/class="trend-summary" data-part=/g) || []).length, 2);
  assert.ok(!/class="hint trend-define"/.test(births), 'births and deaths need no definition line');
  const moves = contextSection(docs, 'KKN/D/4001', {view: 'moves', nameOf});
  assert.equal(moves.split('ย้ายเข้า ย้ายออก = การแจ้งย้ายตามทะเบียนบ้าน').length - 1, 2, 'under the chart and in the table');
  const jobs = contextSection(docs, 'KKN', {view: 'employment', nameOf});
  assert.match(text(jobs), /ค่าประมาณจากการสำรวจภาวะการทำงานของประชากร/);
  assert.match(text(jobs), /หน่วย พันคน · ขอบเขตจังหวัดตามฐาน CityMETER/);
  assert.doesNotMatch(text(jobs), /ข้อมูลระดับจังหวัด/, 'a province reads itself');
});

test('loading, failed and empty: the switch stays; no population file and nothing loading leaves the section out', () => {
  const file = contextFile('electricity-business', 'KKN');
  assert.match(text(contextSection(docs, 'KKN', {view: 'electricity-business', pending: new Set([file])})), /กำลังโหลด/);
  assert.match(text(contextSection(docs, 'KKN', {view: 'electricity-business', failed: new Set([file])})), /โหลดมุมมองนี้ไม่สำเร็จ/);
  const none = contextSection(docs, 'KKN', {view: 'electricity-business'});
  assert.match(text(none), /มุมมองนี้ไม่มีตัวเลขของพื้นที่นี้/);
  assert.equal((none.match(/data-context-view=/g) || []).length, 6, 'the switch back is always there');
  assert.equal(contextSection(new Map(), 'BKK', {}), '', 'a site without Administrative Area shows nothing');
  assert.match(text(contextSection(new Map(), 'BKK', {pending: new Set([contextFile('population', 'BKK')])})), /กำลังโหลด/);
});

test('English: the section speaks English and years are Christian era; the country offers no moves', () => {
  const en = contextSection(docs, 'KKN/D/4001', {view: 'births-deaths', lang: 'en', nameOf: a => namesEn[a] || a});
  assert.match(text(en), /How the area has changed/);
  assert.match(text(en), /Khon Kaen · province figures/);
  assert.ok(!/[ก-๙]/.test(text(en)), 'no Thai left in English');
  assert.match(text(en), /2025/);
  const country = contextSection(docs, 'TH', {nameOf});
  assert.ok(!country.includes('data-context-view="moves"'));
  assert.match(text(country), /ประเทศไทย/);
});

test('workforce views opt in independently and the default output remains byte identical', () => {
  const at = 'KKN/D/4001';
  const defaults = contextSection(docs, at, {nameOf});
  assert.equal(contextSection(workforceDocs, at, {nameOf}), defaults);
  assert.equal(contextSection(workforceDocs, at, {view: 'health-doctors', nameOf}), defaults);
  assert.equal(viewFor(at, 'health-nurses', ['health-doctors']).id, 'population');
  assert.equal(viewFor(at, 'health-doctors', ['health-doctors']).id, 'health-doctors');
  assert.deepEqual(viewsAt(at, ['health-nurses']).map(v => v.id), [...viewsAt(at).map(v => v.id), 'health-nurses']);
  assert.deepEqual(viewsAt('TH', extraViews).slice(-2).map(v => v.id), extraViews);
  assert.equal(contextFile('health-doctors', at), `${AA_TREND}health-doctors.json`);
  assert.equal(readAt('health-doctors', at), 'KKN');
  assert.equal(readAt('health-nurses', 'TH'), 'TH');
});

test('workforce charts say the scope and survey coverage outside the table, in Thai and English', () => {
  for (const view of extraViews) {
    const nurses = view === 'health-nurses';
    const th = contextSection(workforceDocs, 'KKN/D/4001', {view, extraViews, nameOf});
    assert.match(th, /ข้อมูลระดับจังหวัด · ขอนแก่น/);
    assert.match(th, /สำนักงานปลัดกระทรวงสาธารณสุข \(รายงานทรัพยากรสาธารณสุข\)/);
    const en = contextSection(workforceDocs, 'TH', {view, extraViews, nameOf: a => namesEn[a] || a, lang: 'en'});
    assert.match(en, /ctx-level">Thailand<\/p>/);
    assert.match(en, /Office of the Permanent Secretary, Ministry of Public Health \(health-resource reports\)/);
    for (const html of [th, en]) {
      const disclosure = html.indexOf('<details class="trend-table-fold">');
      assert.ok(html.indexOf('class="hint trend-define"') < disclosure, 'caveat is visible with the chart');
      assert.equal((html.match(/class="hint trend-define"/g) || []).length, 1, 'caveat is outside the table only');
      assert.match(html, new RegExp(`data-measure="${view}"`));
    }
    assert.match(th, nurses ? /ตั้งแต่ปี 2565 ต้นทางรวมพยาบาลเทคนิค/ : /จำนวนขึ้นลงตามจำนวนหน่วยที่ตอบด้วย/);
    assert.match(en, nurses ? /from 2022 the source counts technical nurses too/ : /the count moves with how many units answered/);
  }
});

test('a missing workforce year and the nurse definition change each start a new line', () => {
  for (const [view, runs] of [['health-doctors', 2], ['health-nurses', 3]]) {
    const html = contextSection(workforceDocs, 'KKN', {view, extraViews, chip: 'all', nameOf: a => namesEn[a] || a, lang: 'en'});
    const mainSeries = html.match(/<g class="trend-series trend-s\d+">([\s\S]*?)<\/g>/)[1];
    assert.equal((mainSeries.match(/<path class="trend-line"/g) || []).length, runs, view);
    assert.match(html, /data-state="no_data">No data<\/td>/);
    if (view === 'health-nurses') assert.match(html, /definition changes from 2022 \(Includes technical nurses\)/);
  }
});

test('unpublished workforce files show loading and failure while the switch and population remain usable', () => {
  for (const view of extraViews) {
    const file = contextFile(view, 'KKN');
    assert.match(contextSection(docs, 'KKN', {view, extraViews, pending: new Set([file])}), /กำลังโหลด/);
    const failed = contextSection(docs, 'KKN', {view, extraViews, failed: new Set([file]), lang: 'en'});
    assert.match(failed, /role="status">This view could not be loaded/);
    assert.match(failed, /data-context-view="population"/);
    assert.match(failed, new RegExp(`data-context-view="${view}" aria-pressed="true"`));
    assert.match(contextSection(docs, 'KKN', {extraViews}), /data-measure="population"/);
  }
});

test('one optional file supplies both workforce views; a district without its own entry uses labelled province figures', () => {
  assert.equal(latestFile, `${AA_TREND}health-latest.json`);
  assert.equal(healthLatestFile('health-nurses'), latestFile);
  assert.equal(healthLatestFile('population'), '');
  assert.equal(healthLatestFile('employment'), '');
  assert.equal(contextFile('health-doctors', 'KKN'), `${AA_TREND}health-doctors.json`);
  assert.ok(validContext('health-latest', latestDoc));
  assert.ok(!validContext('health-nurses', latestDoc));

  const at = 'KKN/D/4002';
  const th = contextSection(withLatest, at, {view: 'health-doctors', extraViews, nameOf});
  assert.match(th, /ข้อมูลระดับจังหวัด · ขอนแก่น/);
  assert.match(text(th), /รอบล่าสุดที่หน่วยบริการรายงาน \(ข้อมูลระดับจังหวัด · ขอนแก่น · รวมจาก 1 แห่งที่มีตัวเลข · รอบ มี\.ค\. 2562 – พ\.ย\. 2569\): แพทย์เต็มเวลา 1,717 คน · ไม่เต็มเวลา ไม่มีข้อมูล \(อาจนับซ้ำข้ามแห่ง\)/);
  assert.match(th, /วันที่ของรอบต่างกันตามแห่ง ยอดนี้เทียบเป็นปีเดียวกับกราฟรายปีไม่ได้/);
  assert.match(th, /ที่มารอบล่าสุด: แหล่งข้อมูลตัวอย่าง อ่าน 17 ธ\.ค\. 2569/);
  const en = contextSection(withLatest, at, {view: 'health-nurses', extraViews, lang: 'en', nameOf: a => namesEn[a] || a});
  assert.match(en, /Khon Kaen · province figures/);
  assert.match(text(en), /Latest reports from service units \(Khon Kaen · province figures · from 2 facilities with data · reporting months Mar 2019 – Nov 2026\): Registered nurses 5,766 people · Technical nurses 0 people \(from 1 unit whose reports show this row\)/);
  assert.match(en, /Report dates vary by facility/);
  assert.match(en, /Source for latest reports: Fixture facility reports read 17 Dec 2026/);
  assert.doesNotMatch(text(en), /[ก-๙]/);
  for (const html of [th, en]) {
    assert.ok(html.indexOf('class="hint trend-define"') < html.indexOf('class="hint ctx-health-latest"'));
    assert.ok(html.indexOf('class="hint ctx-health-latest"') < html.indexOf('class="hint panel-foot ctx-source"'));
    assert.match(html, /data-chart="line"/);
  }
  const country = contextSection(withLatest, 'TH', {view: 'health-doctors', extraViews, lang: 'en'});
  assert.match(country, /reporting months Nov 2026\): Full-time doctors 6 people · Part-time doctors 1 person/);
});

test('a district entry supplies the latest totals and months while the annual chart keeps its province series', () => {
  const at = 'KKN/D/4001';
  const th = contextSection(withLatest, at, {view: 'health-doctors', extraViews, nameOf});
  assert.match(th, /ctx-level">ข้อมูลระดับจังหวัด · ขอนแก่น<\/p>/);
  assert.match(th, /อำเภอนี้ · รวมจาก 2 แห่ง · รอบ พ\.ค\. 2567 – ก\.ค\. 2569\): แพทย์เต็มเวลา 28 คน · ไม่เต็มเวลา ไม่มีข้อมูล/);
  assert.doesNotMatch(th, /แพทย์เต็มเวลา 1,717 คน/);
  const opt = {view: 'health-nurses', extraViews, lang: 'en', nameOf: a => namesEn[a] || a};
  const en = contextSection(withLatest, at, opt);
  const chart = html => html.match(/<figure class="trend-figure"[\s\S]*?<\/figure>/)[0];
  assert.equal(chart(en), chart(contextSection(withLatest, 'KKN', opt)), 'the same province chart');
  assert.match(en, /This district · from 3 units · reporting months May 2024 – Jul 2026\): Registered nurses 43 people · Technical nurses 2 people \(from 1 unit whose reports show this row\)/);
  assert.doesNotMatch(text(en), /[ก-๙]/);
  const thNurses = contextSection(withLatest, at, {view: 'health-nurses', extraViews, nameOf});
  assert.match(thNurses, /พยาบาลวิชาชีพ 43 คน · พยาบาลเทคนิค 2 คน \(จาก 1 แห่งที่หน้าแสดงแถวนี้\)/);
});

test('technical nurses are omitted when no facility shows the row or its count is missing', () => {
  const at = 'KKN/D/4001';
  for (const missing of [{withTechnicalNurses: 0}, {technicalNurses: null}, {withTechnicalNurses: null}]) {
    const doc = {...latestDoc, areas: {...latestDoc.areas, [at]: {...latestDoc.areas[at], ...missing}}};
    const html = contextSection(new Map([...workforceDocs, [latestFile, doc]]), at, {view: 'health-nurses', extraViews, nameOf});
    const latest = html.match(/class="hint ctx-health-latest">([^<]*)/)[1];
    assert.match(latest, /อำเภอนี้ · รวมจาก 3 แห่ง/);
    assert.match(latest, /พยาบาลวิชาชีพ 43 คน/);
    assert.doesNotMatch(latest, /พยาบาลเทคนิค/);
  }
});

test('unavailable latest totals leave the annual view identical and never fall back to national counts', () => {
  const at = 'KKN/D/4001';
  const opts = {view: 'health-nurses', extraViews, nameOf};
  const annual = contextSection(workforceDocs, at, opts);
  assert.match(annual, /data-chart="line"/);
  assert.doesNotMatch(annual, /ctx-health-latest/);
  assert.equal(contextSection(workforceDocs, at, {...opts, failed: new Set([latestFile])}), annual);
  const missingProvince = {...latestDoc, areas: {TH: latestDoc.areas.TH}};
  const wrongSchema = {...latestDoc, schema: 'unknown'};
  for (const unusable of [missingProvince, wrongSchema, {...latestDoc, areas: []}]) {
    assert.equal(contextSection(new Map([...workforceDocs, [latestFile, unusable]]), at, opts), annual);
  }
  assert.equal(contextSection(withLatest, at, {nameOf}), contextSection(workforceDocs, at, {nameOf}));
});

test('latest reports remain available when the separate annual file fails', () => {
  const view = 'health-doctors';
  const at = 'KKN/D/4001';
  const html = contextSection(new Map([[latestFile, latestDoc]]), at, {view, extraViews, nameOf, failed: new Set([contextFile(view, at)])});
  assert.match(html, /โหลดมุมมองนี้ไม่สำเร็จ/);
  assert.match(html, /รอบล่าสุดที่หน่วยบริการรายงาน \(อำเภอนี้ · รวมจาก 2 แห่ง/);
  assert.doesNotMatch(html, /ข้อมูลระดับจังหวัด/);
  assert.match(html, /ที่มารอบล่าสุด: แหล่งข้อมูลตัวอย่าง/);
});
