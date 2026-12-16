#!/usr/bin/env python3
"""Hospital · patient services by fiscal year, from CityMETER production (time-series plan, at the owner's request).

    CITYMETER_API_BASE=<api> python3 -I scripts/build-trend.py --fetch   read each production facility's detail (GET
                                                                         only) into .cache/hospital-detail.jsonl
    python3 -I scripts/build-trend.py            build data/trend/*.json from that cache
    python3 -I scripts/build-trend.py --check    build again in memory and compare the bytes with the files

Writes, in the shape citymeter-trend/1 (hub docs/time-series/trend.schema.json):
    data/trend/opd-visits.json             outpatient visits · the country, provinces and districts
    data/trend/ipd-cases.json              inpatient cases · the same areas
    data/trend/opd-visits-facilities.json  each facility's own outpatient visits (`KKN/D/4006/H/10661`)
    data/trend/ipd-cases-facilities.json   each facility's own inpatient cases
    data/trend/services-coverage.json      per area: facilities with a figure in every year, and in any year
    data/trend/services-receipts.json      what was read: the facilities asked, the answers, a digest of every answer

An area sums only the facilities with a figure in every fiscal year 2565-2568 for that measure. The set of facilities
that report changed sharply in 2567 (production: 1,055 with outpatient figures in 2566, 5,600 in 2567), so a total of
whichever facilities reported would jump for a reason that is not care. A facility's own file keeps every year it has;
a year without a figure is no_data, never zero.
"""
import concurrent.futures as cf
import datetime
import hashlib
import json
import os
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, '.cache', 'hospital-detail.jsonl')
OUT = os.path.join(ROOT, 'data', 'trend')
YEARS = (2565, 2566, 2567, 2568)            # fiscal years (Buddhist era) the detail answers carry
BOUNDARY = {'level': 'D', 'version': 'CityMETER production base · 77 จังหวัด · 928 อำเภอ',
            'crosswalk': 'hub docs/time-series/crosswalk-summary.json (TS-04)'}
MEASURES = {
    'opd': {'col': 1, 'id': 'hospital-opd-visits', 'file': 'opd-visits', 'th': 'ผู้ป่วยนอก', 'en': 'Outpatient visits',
            'unit': 'ครั้ง', 'unitEn': 'visits',
            'question': 'ผู้ป่วยนอกของสถานพยาบาลชุดเดิมในพื้นที่นี้เพิ่มหรือลดอย่างไร เทียบกับพื้นที่ที่ใหญ่กว่า',
            'questionEn': 'How have outpatient visits to the same facilities here changed against the larger area',
            'facility': 'ผู้ป่วยนอกของสถานพยาบาลนี้เพิ่มหรือลดอย่างไร',
            'facilityEn': 'How have outpatient visits to this facility changed'},
    'ipd': {'col': 2, 'id': 'hospital-ipd-cases', 'file': 'ipd-cases', 'th': 'ผู้ป่วยใน', 'en': 'Inpatient cases',
            'unit': 'ราย', 'unitEn': 'cases',
            'question': 'ผู้ป่วยในของสถานพยาบาลชุดเดิมในพื้นที่นี้เพิ่มหรือลดอย่างไร เทียบกับพื้นที่ที่ใหญ่กว่า',
            'questionEn': 'How have inpatient cases at the same facilities here changed against the larger area',
            'facility': 'ผู้ป่วยในของสถานพยาบาลนี้เพิ่มหรือลดอย่างไร',
            'facilityEn': 'How have inpatient cases at this facility changed'},
}
SOURCE = 'CityMETER production · hospital (บริการรายปีที่ production เก็บจากระบบ GIS Health กระทรวงสาธารณสุข)'


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def facilities():
    """Production facilities of the demo's data: main code → (province, district or '')."""
    d = load(os.path.join(ROOT, 'data', 'hospitals.json'))
    c, out = d['cols'], {}
    for i, key in enumerate(c['key']):
        if c['src'][i] != 0 or not key.startswith('CMH-'):
            continue
        prov = d['provinces'][c['province'][i]] if c['province'][i] >= 0 else ''
        dist = d['districts'][c['district'][i]] if c['district'][i] >= 0 else ''
        out[key[4:]] = (prov, dist)
    return out


def fetch():
    api = os.environ.get('CITYMETER_API_BASE', '').rstrip('/')
    if not api:
        sys.exit('set CITYMETER_API_BASE')
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    done = {json.loads(l)['code'] for l in open(CACHE, encoding='utf-8')} if os.path.exists(CACHE) else set()
    todo = sorted(set(facilities()) - done)

    def get(code):
        for attempt in range(3):
            p = subprocess.run(['curl', '-s', '--max-time', '30', '-w', '\n%{http_code}', f'{api}/hospital/info/hospital/{code}'],
                               capture_output=True, text=True)
            body, _, status = p.stdout.rpartition('\n')
            if status == '200':
                break
            time.sleep(1 + attempt)
        return code, status, body, datetime.datetime.now().astimezone().isoformat(timespec='seconds')

    with open(CACHE, 'a', encoding='utf-8') as f, cf.ThreadPoolExecutor(10) as ex:
        for code, status, body, at in ex.map(get, todo):
            rec = {'code': code, 'status': int(status or 0), 'sha256': hashlib.sha256(body.encode()).hexdigest(),
                   'bytes': len(body.encode()), 'at': at}
            try:
                v = json.loads(body).get('value') or {}
                rec['years'] = [[y['yearBe'], y.get('opdVisits'), y.get('ipdCases'), y.get('opdPeople'), y.get('ipdBedDays')]
                                for y in (v.get('serviceYears') or [])]
            except ValueError as e:
                rec['error'] = str(e)[:80]
            f.write(json.dumps(rec, ensure_ascii=False) + '\n')
    print(f'asked {len(todo)} · cache {CACHE}')


def state(v):
    return [None, 'no_data'] if v is None else [v, 'measured_zero' if v == 0 else 'measured']


def build():
    fac = facilities()
    answers = {}
    for line in open(CACHE, encoding='utf-8'):
        r = json.loads(line)
        answers[r['code']] = r                    # a later answer for the same code replaces an earlier one
    missing = sorted(set(fac) - set(answers))
    if missing:
        sys.exit(f'{len(missing)} facilities not read yet, e.g. {missing[:3]}: run --fetch')
    bad = sorted(c for c, r in answers.items() if c in fac and (r['status'] != 200 or 'years' not in r))
    if bad:
        sys.exit(f'{len(bad)} answers are not usable, e.g. {bad[:3]}: run --fetch again')
    empty = 0
    for c, r in answers.items():
        if c not in fac:
            continue
        if not r['years']:                       # production keeps no service row for this facility: no figure at all
            r['years'] = [[y, None, None, None, None] for y in YEARS]
            empty += 1
        elif sorted(y[0] for y in r['years']) != list(YEARS):
            sys.exit(f'{c}: years {[y[0] for y in r["years"]]} are not {YEARS}')
    stamps = sorted(r['at'] for c, r in answers.items() if c in fac and 'at' in r)
    retrieved = stamps[-1] if stamps else ''
    digest = hashlib.sha256(''.join(f'{c}\t{answers[c]["sha256"]}\n' for c in sorted(fac)).encode()).hexdigest()
    periods = [str(y - 543) for y in YEARS]
    files = {}
    counts = {}
    coverage = {}
    for k, m in MEASURES.items():
        own, sums, members, parents = {}, {}, {}, {}
        for code, (prov, dist) in sorted(fac.items()):
            vals = {y[0]: y[m['col']] for y in answers[code]['years']}
            if all(vals[y] is None for y in YEARS) or not prov:
                continue
            at = f'{prov}/D/{dist}/H/{code}' if dist else f'{prov}/H/{code}'
            own[at] = [[p] + state(vals[y]) for p, y in zip(periods, YEARS)]
            full = all(vals[y] is not None for y in YEARS)
            for area in ['TH', prov] + ([f'{prov}/D/{dist}'] if dist else []):
                cov = coverage.setdefault(k, {}).setdefault(area, [0, 0])
                cov[1] += 1
                cov[0] += full
            if not full:
                continue
            for area in ['TH', prov] + ([f'{prov}/D/{dist}'] if dist else []):
                s = sums.setdefault(area, [0] * len(YEARS))
                for j, y in enumerate(YEARS):
                    s[j] += vals[y]
                members[area] = members.get(area, 0) + 1
            parents[prov] = 'TH'
            if dist:
                parents[f'{prov}/D/{dist}'] = prov
        prov_total = [sum(v[j] for a, v in sums.items() if a != 'TH' and '/' not in a) for j in range(len(YEARS))]
        if sums and prov_total != sums['TH']:
            sys.exit(f'{k}: the provinces add up to {prov_total}, the country is {sums["TH"]}')
        areas = {a: [[p] + state(v[j]) for j, p in enumerate(periods)] for a, v in sorted(sums.items())}
        reporting = {y: sum(1 for c in fac if answers[c]['years'][YEARS.index(y)][m['col']] is not None) for y in YEARS}
        counts[k] = {'facilitiesWithAnyYear': len(own), 'facilitiesWithEveryYear': members.get('TH', 0),
                     'reportingByYear': {str(y): n for y, n in reporting.items()}}
        common = {
            'schema': 'citymeter-trend/1',
            'measure': {'id': m['id'], 'th': m['th'], 'en': m['en'], 'unit': m['unit'], 'unitEn': m['unitEn'],
                        'denominator': None, 'kind': 'S1', 'additive': True},
            'source': {'name': SOURCE, 'endpoint': 'hospital/info/hospital/{mainCode} ทีละสถานพยาบาล',
                       'retrievedAt': retrieved, 'sha256': digest},
            'time': {'mode': 'YEAR', 'grain': 'year', 'start': periods[0], 'end': periods[-1], 'preliminaryFrom': None,
                     'calendar': 'fiscal-th'},
            'boundary': BOUNDARY,
        }
        area_notes = [
            f'นับเฉพาะสถานพยาบาลที่มีตัวเลข{m["th"]}ครบทุกปีงบประมาณ 2565–2568: ทั้งประเทศ {members.get("TH", 0):,} แห่ง จาก {len(own):,} แห่งที่มีตัวเลขอย่างน้อยหนึ่งปี',
            'จำนวนสถานพยาบาลที่ส่งตัวเลขเปลี่ยนมากในปี 2567 ('
            + ' · '.join(f'{y} {n:,} แห่ง' for y, n in reporting.items()) + ') ยอดของทุกแห่งที่ส่งจึงเทียบข้ามปีไม่ได้',
            'ปีงบประมาณ ต.ค.–ก.ย. · ปีที่ไม่มีตัวเลขเป็น no_data ไม่ใช่ศูนย์ · นับตามที่ตั้งสถานพยาบาล',
            'production เก็บตัวเลขบริการจากหน้าเว็บระบบ GIS Health ของกระทรวงสาธารณสุข ยังไม่มีหลักฐานเรื่องสิทธิ์ใช้ซ้ำ',
            'คำตอบดิบทุกสถานพยาบาลสรุปเป็น digest ใน data/trend/services-receipts.json',
        ]
        files[f'{m["file"]}.json'] = {**common, 'segments': [{'id': 'same-facilities', 'from': periods[0], 'to': periods[-1],
            'definition': f'สถานพยาบาลที่มีตัวเลข{m["th"]}ครบทุกปีงบประมาณ 2565–2568 นับตามที่ตั้ง'}],
            'areas': areas, 'parents': dict(sorted(parents.items())),
            'display': {'chart': 'line', 'transform': 'index', 'scale': 'landometer-series-10-v8',
                        'question': m['question'], 'questionEn': m['questionEn'], 'table': True},
            'direction': {'rule': 'yearly-first-last', 'flatPct': 2, 'consistency': [80, 60]}, 'notes': area_notes}
        files[f'{m["file"]}-facilities.json'] = {**common, 'segments': [{'id': 'facility', 'from': periods[0], 'to': periods[-1],
            'definition': f'ตัวเลข{m["th"]}ของสถานพยาบาลแต่ละแห่งทุกปีที่มี'}],
            'areas': own,
            'display': {'chart': 'bars', 'transform': 'none', 'scale': 'landometer-series-10-v8',
                        'question': m['facility'], 'questionEn': m['facilityEn'], 'table': True},
            'direction': {'rule': 'yearly-first-last', 'flatPct': 2, 'consistency': [80, 60]},
            'notes': [area_notes[2], area_notes[3], area_notes[4]]}
    files['services-coverage.json'] = {
        'schema': 'citymeter-hospital-services-coverage/1',
        'note': 'per area: [facilities with a figure in every fiscal year 2565-2568 (what the area line sums), facilities with a figure in any year]',
        **{k: dict(sorted(v.items())) for k, v in coverage.items()}}
    files['services-receipts.json'] = {
        'schema': 'citymeter-hospital-services-receipts/1', 'endpoint': 'hospital/info/hospital/{mainCode}',
        'retrievedFrom': stamps[0] if stamps else '', 'retrievedTo': retrieved,
        'facilitiesAsked': len(fac), 'answers200': sum(1 for c in fac if answers[c]['status'] == 200), 'answersWithoutServiceYears': empty,
        'digest': {'sha256': digest, 'of': 'one line per facility, sorted by main code: "<main code>\\t<SHA-256 of the answer>\\n"'},
        'counts': counts}
    return {name: (json.dumps(doc, ensure_ascii=False, separators=(',', ':')) + '\n').encode('utf-8') for name, doc in files.items()}


def main():
    if '--fetch' in sys.argv[1:]:
        fetch()
        return
    out = build()
    if '--check' in sys.argv[1:]:
        diff = [n for n, b in out.items() if not os.path.exists(os.path.join(OUT, n)) or open(os.path.join(OUT, n), 'rb').read() != b]
        if diff:
            sys.exit(f'not the bytes the build makes: {diff}')
        print(f'{len(out)} files match the build')
        return
    os.makedirs(OUT, exist_ok=True)
    for n, b in out.items():
        with open(os.path.join(OUT, n), 'wb') as f:
            f.write(b)
    print(json.dumps(json.loads(out['services-receipts.json'])['counts'], ensure_ascii=False))


if __name__ == '__main__':
    main()
