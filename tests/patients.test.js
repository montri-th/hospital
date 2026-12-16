/**
 * (0.7.0) Patients by fiscal year from CityMETER production (scripts/build-trend.py): the four files, the rule that an
 * area counts only the facilities with a figure in every year, and the panel's reading.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SERVICES, COVERAGE_FILE, facilityAt, coverageAt, coverageOf, coverageText, patientBlocks, validCoverage} from '../js/trend-view.js';
import {patientSection} from '../js/panel.js';

const read = p => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const docs = {opd: read(SERVICES.opd.file), ipd: read(SERVICES.ipd.file), opdFac: read(SERVICES.opd.facilities), ipdFac: read(SERVICES.ipd.facilities), cov: read(COVERAGE_FILE)};
const receipts = read('data/trend/services-receipts.json');
const full = pts => pts.every(p => p[2] !== 'no_data');

test('the four patient files are the contract, fiscal years 2565–2568, missing years as no_data never zero', () => {
  for (const [k, s] of Object.entries(SERVICES)) {
    for (const doc of [docs[k], docs[`${k}Fac`]]) {
      assert.equal(doc.schema, 'citymeter-trend/1');
      assert.equal(doc.measure.id, s.id);
      assert.equal(doc.time.calendar, 'fiscal-th');
      assert.deepEqual([doc.time.start, doc.time.end], ['2022', '2025']);
      for (const pts of Object.values(doc.areas)) {
        assert.deepEqual(pts.map(p => p[0]), ['2022', '2023', '2024', '2025']);
        for (const [, v, st] of pts) {
          if (st === 'no_data') assert.equal(v, null);
          else assert.ok(Number.isFinite(v) && v >= 0);
          if (st === 'measured_zero') assert.equal(v, 0);
        }
      }
    }
  }
});

test('an area sums only the facilities with a figure in every year, and the provinces add up to the country', () => {
  for (const k of ['opd', 'ipd']) {
    const doc = docs[k], fac = docs[`${k}Fac`];
    const every = Object.values(fac.areas).filter(full);
    assert.equal(coverageOf(fac, 'TH').every, every.length);
    assert.ok(validCoverage(docs.cov));
    // the coverage file says, for every area of the line, what the facility file says
    for (const at of Object.keys(doc.areas)) assert.deepEqual(coverageAt(docs.cov, k, at), coverageOf(fac, at), at);
    assert.equal(receipts.counts[k].facilitiesWithEveryYear, every.length);
    assert.equal(receipts.counts[k].facilitiesWithAnyYear, Object.keys(fac.areas).length);
    const sums = [0, 1, 2, 3].map(j => every.reduce((n, p) => n + p[j][1], 0));
    assert.deepEqual(doc.areas.TH.map(p => p[1]), sums);
    const provinces = Object.keys(doc.areas).filter(a => a !== 'TH' && !a.includes('/'));
    for (let j = 0; j < 4; j++) assert.equal(provinces.reduce((n, a) => n + doc.areas[a][j][1], 0), doc.areas.TH[j][1]);
    for (const [child, parent] of Object.entries(doc.parents)) assert.ok(doc.areas[child] && doc.areas[parent], child);
  }
});

test('a facility address follows its district, else its province; a registry-only facility has none', () => {
  assert.equal(facilityAt({id: 'CMH-10661', province: 'SRI', area: '1901'}), 'SRI/D/1901/H/10661');
  assert.equal(facilityAt({id: 'CMH-10661', province: 'SRI', area: ''}), 'SRI/H/10661');
  assert.equal(facilityAt({id: 'HCODE-CA0040676', province: 'BKK', area: '1001'}), null);
  assert.equal(facilityAt(null), null);
});

test('the reading: outpatient then inpatient, the coverage sentence for an area, nothing where no file has a figure', () => {
  const th = patientBlocks(docs, 'TH', {lang: 'th'});
  assert.ok(th.indexOf('hospital-opd-visits') >= 0 && th.indexOf('hospital-opd-visits') < th.indexOf('hospital-ipd-cases'));
  assert.match(th, /แห่งที่มีตัวเลขครบทุกปีงบประมาณ 2565–2568/);
  assert.match(patientBlocks(docs, 'TH', {lang: 'en'}), /with a figure in every fiscal year 2022–2025/);
  assert.equal(patientBlocks(docs, 'ZZZ', {lang: 'th'}), '');
  const one = Object.keys(docs.opdFac.areas).find(a => full(docs.opdFac.areas[a]));
  const f = patientBlocks(docs, one, {lang: 'th', facility: true});
  assert.ok(f.includes('hospital-opd-visits'));
  assert.doesNotMatch(f, /แห่งที่มีตัวเลขครบ/);
  assert.equal(coverageText({any: 0, every: 0}), '');
});

test('the panel section shows only with a reading, and names what it counts', () => {
  assert.equal(patientSection({}), '');
  assert.match(patientSection({patients: {html: '<div></div>', facility: false, source: 's'}}), /สถานพยาบาลชุดเดิมทุกปี/);
  assert.match(patientSection({patients: {html: '<div></div>', facility: true, source: 's'}}), /ผู้ป่วยนอกและผู้ป่วยในรายปี/);
});
