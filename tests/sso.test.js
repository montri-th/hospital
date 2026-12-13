/**
 * Social Security main hospitals (Hospital 0.5.16): data/sso-network.json joins the Social Security Office's yearly list
 * of main hospitals (สถานพยาบาลหลัก) to the dataset by the reviewed facility key; the filter, the facility chip, the
 * source-details row, the provenance line and the English.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {load, readJSON} from './helpers.js';
import {attachSso, filterRows, unitWords, SSO_SCHEMA} from '../js/model.js';
import {buildFacilityDetail} from '../js/profile-model.js';
import {renderFacility, renderFilterChips} from '../js/panel.js';
import {registerDictionary, translate} from '../js/shell/i18n.js';
import HOSPITAL_EN from '../js/lang-en.js';

const text = html => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const CAVEAT = /ไม่ใช่|ยังไม่ได้ตรวจ|อาจเป็น|ไม่ได้แปลว่า|ยืนยันแล้ว|ค่าประมาณ|นับในยอดรวม|ข้อจำกัด/;
/** สุขสวัสดิ์อินเตอร์ (Bangkok, private): a number in the capacity list and the list's asterisk. */
const LISTED = 'CMH-11668';
/** มงกุฎวัฒนะ (Bangkok, private): printed as full in the capacity list. */
const FULL = 'CMH-11722';
/** โรงพยาบาลพระนครศรีอยุธยา (MOPH): a main hospital the capacity list (private hospitals only) does not carry. */
const PUBLIC = 'CMH-10660';
/** Bumrungrad International: not on the list. */
const UNLISTED = 'CMH-11699';

test('the list file: one schema, counts that add up, every key a row of the dataset in the province the list prints', () => {
  const sso = readJSON('data/sso-network.json');
  const {raw, indexJSON} = load();
  assert.equal(sso.schema, SSO_SCHEMA);
  const m = sso.meta, rows = Object.entries(sso.rows);
  assert.equal(m.year, 2569);
  assert.equal(m.yearCE, 2026);
  assert.deepEqual(m.fields, ['rowId', 'code7', 'capacity', 'capacityState', 'network']);
  assert.equal(rows.length, m.counts.rows);
  const code = Object.fromEntries(indexJSON.provinces.map(p => [p.id, p.code]));
  const at = new Map(raw.cols.key.map((k, i) => [k, i]));
  const provinces = new Set();
  let withPoint = 0, code7 = 0, measured = 0, full = 0, sum = 0, network = 0;
  for (const [key, [rowId, c7, capacity, state, net]] of rows) {
    const i = at.get(key);
    assert.ok(i !== undefined, `${key} is a row of data/hospitals.json`);
    const prov = code[raw.provinces[raw.cols.province[i]]];
    assert.match(rowId, new RegExp(`^SSO2569-${prov}-`), `${key}: in the province the list prints it under`);
    provinces.add(prov);
    assert.ok(['measured', 'full', 'not_listed'].includes(state), `${key}: ${state}`);
    assert.equal(state === 'measured', Number.isInteger(capacity) && capacity >= 0, `${key}: a number goes with measured only`);
    assert.equal(state === 'not_listed', c7 === null, `${key}: a 7-digit code goes with a capacity-list row only`);
    if (c7) assert.match(c7, /^\d{7}$/);
    assert.ok(net === 0 || net === 1);
    if (raw.cols.lat[i] !== null) withPoint++;
    if (c7) code7++;
    if (state === 'measured') { measured++; sum += capacity; }
    if (state === 'full') full++;
    network += net;
  }
  assert.deepEqual({rows: rows.length, provinces: provinces.size, withPoint, withoutPoint: rows.length - withPoint, code7,
    capacityMeasured: measured, capacityFull: full, capacitySum: sum, network}, m.counts);
  assert.deepEqual(m.counts, {rows: 273, provinces: 77, withPoint: 268, withoutPoint: 5, code7: 99, capacityMeasured: 98,
    capacityFull: 1, capacitySum: 3804381, network: 217}, 'the release reviewed on 2026-12-13 (a fixture, never a UI constant)');
  // Public sources with their hashes; the research master by name and by the hash of its rows, never by a link.
  assert.match(m.list.url, /^https:\/\/www\.sso\.go\.th\//);
  assert.match(m.capacity.url, /^https:\/\/www\.sso\.go\.th\//);
  assert.equal(m.capacity.asOf, '2026-11-01');
  for (const h of [m.list.sha256, m.capacity.sha256, m.research.rowsSha256, m.research.crosswalkSha256]) assert.match(h, /^[0-9a-f]{64}$/);
  assert.equal(m.footnote, '*มีสถานพยาบาลเครือข่าย');
});

test('attach: row.sso on the listed facilities only, the capacity list on private ones only; a missing or foreign file attaches nothing', () => {
  const {data, sso} = load();
  assert.equal(sso.year, 2569);
  assert.equal(sso.count, 273);
  const listed = data.rows.filter(r => r.sso);
  assert.equal(listed.length, 273);
  assert.deepEqual(filterRows(data.rows, {sso: '2569'}).map(r => r.id).sort(), listed.map(r => r.id).sort());
  assert.equal(filterRows(data.rows, {sso: '2570'}).length, 0, 'another year matches nothing');
  for (const r of listed.filter(x => x.sso.capacityState !== 'not_listed')) assert.equal(r.affId, 'private', `${r.id}: the capacity list names private hospitals`);
  assert.equal(attachSso(data.rows, null), null);
  assert.equal(attachSso(data.rows, {schema: 'citymeter-hospital-sso/0', meta: {year: 2569}, rows: {}}), null);
  assert.equal(attachSso([], readJSON('data/sso-network.json')).count, 0);
});

function detailOf(id) {
  const {data, index} = load();
  const row = data.rows.find(r => r.id === id);
  return buildFacilityDetail(row, {scopeRows: data.rows, allRows: data.rows, index, groups: data.groups, affiliations: data.affiliations});
}

test('a listed facility: the chip opens the list, the source details say what each list prints with its date, the provenance names the Office', () => {
  const {data, index, sso} = load();
  const ctx = {meta: data.meta, unit: unitWords('beds'), index, groups: data.groups, filtered: false, sso: sso.meta};
  const html = renderFacility(detailOf(LISTED), ctx), t = text(html);
  assert.ok(html.includes('data-action="filter-sso" data-value="2569"'), 'the chip filters to the list');
  assert.ok(t.includes('ประกันสังคม 2569'));
  assert.ok(/สถานพยาบาลหลัก ปี 2569 · มีสถานพยาบาลเครือข่าย · รับผู้ประกันตนได้ 38,772 คน ณ 1 พ\.ย\. 2569/.test(t), t.match(/.{0,30}สถานพยาบาลหลัก ปี.{0,120}/)?.[0]);
  assert.ok(html.includes('<span class="nowrap">38,772 คน</span>'), 'a number and its unit stay on one line');
  assert.ok(html.includes(`href="${sso.meta.list.url}"`) && html.includes(`href="${sso.meta.capacity.url}"`));
  assert.ok(/แหล่ง\s*จาก CityMETER Hospital · ทะเบียน HCODE( · [^·]+)* · ประกันสังคม/.test(t), 'the provenance line names the Office');
  assert.ok(!CAVEAT.test(t), 'no caveat on screen');

  const full = text(renderFacility(detailOf(FULL), ctx));
  assert.ok(full.includes('รับผู้ประกันตนเต็ม ณ 1 พ.ย. 2569'));
  assert.ok(!/รับผู้ประกันตนได้/.test(full));

  const pub = renderFacility(detailOf(PUBLIC), ctx);
  assert.ok(text(pub).includes('สถานพยาบาลหลัก ปี 2569'));
  assert.ok(!/รับผู้ประกันตน|จำนวนที่รับได้/.test(text(pub)), 'no capacity words where the private list has nothing');
  assert.ok(!pub.includes(sso.meta.capacity.url));

  const none = renderFacility(detailOf(UNLISTED), ctx);
  assert.ok(!none.includes('filter-sso') && !text(none).includes('ประกันสังคม'), 'nothing for a facility off the list');
});

test('the active filter chip names the list and clears it', () => {
  const html = renderFilterChips({sso: '2569'}, {group: {}, size: {}, province: {}, aff: {}, sso: {2569: 'ประกันสังคม 2569'}});
  assert.ok(html.includes('data-action="clear-filter" data-id="sso"'));
  assert.ok(text(html).includes('ประกันสังคม 2569'));
});

test('English: every word of the filter, the chip and the source-details row', () => {
  registerDictionary(HOSPITAL_EN);
  assert.equal(translate('ประกันสังคม'), 'Social Security');
  assert.equal(translate('ทุกแห่ง'), 'All facilities');
  assert.equal(translate('สถานพยาบาลหลัก ปี 2569 (273)'), 'Main hospitals, 2026 list (273)');
  assert.equal(translate('ประกันสังคม 2569'), 'Social Security 2026');
  assert.equal(translate('สถานพยาบาลหลักประกันสังคม ปี 2569 · ดูทุกแห่งในรายชื่อนี้'), 'Social Security main hospital, 2026 list · see every facility on this list');
  assert.equal(translate('สถานพยาบาลหลัก ปี 2569'), 'Main hospital, 2026 list');
  assert.equal(translate('มีสถานพยาบาลเครือข่าย'), 'has network facilities');
  assert.equal(translate('รับผู้ประกันตนได้'), 'can take');
  assert.equal(translate('38,772 คน'), '38,772 people');
  assert.equal(translate('1 คน'), '1 person');
  assert.equal(translate('รับผู้ประกันตนเต็ม'), 'full for insured persons');
  assert.equal(translate('รายชื่อ ปี 2569'), '2026 list');
  assert.equal(translate('จำนวนที่รับได้'), 'number it can take');
  assert.equal(translate('ล้างตัวกรอง ประกันสังคม 2569'), 'Clear filter Social Security 2026');
});
