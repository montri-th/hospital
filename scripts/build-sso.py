#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Hospital · Social Security main hospitals (สถานพยาบาลหลักประกันสังคม) → data/sso-network.json.

Input: the research sheet's tab 23_SSO_NETWORK_2569 (CityMETER Hospital Thailand — Research Master), read as displayed
in the owner's browser and reduced to one line per listed hospital:

    facility_key|row_id|sso_hcode7|capacity_persons|capacity_state|network|province_code|page

    facility_key    the dataset's own key (CMH-… production row or HCODE-… register row), reviewed row by row
    capacity_state  M = a number printed in the capacity list · F = printed as full · - = not in the capacity list
    network         1 = the name carries the list's asterisk (“*มีสถานพยาบาลเครือข่าย”), else 0

The join is by the reviewed key only, never by name. Every key must be a row of data/hospitals.json, every row's
province must equal the province the list prints it under, and a key appears once. The file says what the list is and
is not: being listed means the Social Security Office names the facility a main hospital (สถานพยาบาลหลัก) for the
year; a facility without the mark is not shown as refusing insured persons (emergencies, referrals and network clinics
are outside this list).

    python3 -I scripts/build-sso.py --crosswalk <reduced tab> --rows-sha256 <sha256 of the tab rows> --read-on 2026-12-13
    python3 -I scripts/build-sso.py --crosswalk <reduced tab> … --check     # rebuild and compare byte for byte
"""
import argparse
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/sso-network.json'
YEAR = 2569
LIST = {
    'th': 'รายชื่อสถานพยาบาลประกันสังคม ประจำปี 2569 แยกตามจังหวัด',
    'en': 'Social Security hospitals 2026 by province',
    'publisher': 'สำนักงานประกันสังคม', 'publisherEn': 'Social Security Office',
    'url': 'https://www.sso.go.th/wpr/assets/upload/files_storage/sso_th/b951cd564ed045490bd54c51be999131.pdf',
    'sha256': '94fb3464a423efae1157a1dd857d32186b2c4f5548867c92e5f73bc3b9c79394',
}
CAPACITY = {
    'th': 'สถานพยาบาลประกันสังคมที่ผู้ประกันตนต้องการเปลี่ยน/เลือก และสามารถรับจำนวนผู้ประกันตน ปี 2569',
    'en': 'Private Social Security hospitals insured persons can still choose, 2026, with the number each can still take',
    'url': 'https://www.sso.go.th/wpr/assets/upload/files_storage/sso_th/22808d78e789c391e80bf408abdbef88.pdf',
    'asOf': '2026-11-01',
    'sha256': 'd40b0cd7e8f7882b96a29c34397599678ee18d3754e34dcc55bf41c18892f458',
}
STATES = {'M': 'measured', 'F': 'full', '-': 'not_listed'}


def dump(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + '\n'


def province_codes():
    """Each row's official province code, through data/area-index.json (province id → code)."""
    data = json.loads((ROOT / 'data/hospitals.json').read_text(encoding='utf-8'))
    index = json.loads((ROOT / 'data/area-index.json').read_text(encoding='utf-8'))
    code = {p['id']: p['code'] for p in index['provinces']}
    cols = data['cols']
    return {k: code.get(data['provinces'][p]) if isinstance(p, int) and 0 <= p < len(data['provinces']) else None
            for k, p in zip(cols['key'], cols['province'])}, {k: lat is not None for k, lat in zip(cols['key'], cols['lat'])}


def build(crosswalk, rows_sha256, read_on):
    text = Path(crosswalk).read_bytes()
    lines = text.decode('utf-8').splitlines()
    prov_of, has_point = province_codes()
    rows, seen, problems = {}, set(), []
    for n, line in enumerate(lines, 1):
        parts = line.split('|')
        if len(parts) != 8:
            problems.append(f'line {n}: {len(parts)} fields'); continue
        key, row_id, hcode7, cap, state, net, prov, page = parts
        if key in seen:
            problems.append(f'line {n}: {key} listed twice')
        seen.add(key)
        if key not in prov_of:
            problems.append(f'line {n}: {key} is not a row of data/hospitals.json'); continue
        if prov_of[key] != prov:
            problems.append(f'line {n}: {key} is in province {prov_of[key]}, the list prints it under {prov}')
        if state not in STATES:
            problems.append(f'line {n}: capacity state {state!r}')
        if (state == '-') != (hcode7 == ''):
            problems.append(f'line {n}: a 7-digit code goes with a capacity-list row and only then')
        if hcode7 and not (len(hcode7) == 7 and hcode7.isdigit()):
            problems.append(f'line {n}: code {hcode7!r}')
        if (state == 'M') != cap.isdigit():
            problems.append(f'line {n}: a number goes with state M and only then')
        if net not in ('0', '1') or not page.isdigit() or not row_id.startswith(f'SSO{YEAR}-{prov}-'):
            problems.append(f'line {n}: malformed row')
        rows[key] = [row_id, hcode7 or None, int(cap) if cap.isdigit() else None, STATES.get(state), int(net)]
    if problems:
        sys.exit('\n'.join(problems[:40]))
    measured = [r[2] for r in rows.values() if r[3] == 'measured']
    meta = {
        'dataset': 'CityMETER Hospital · Social Security main hospitals', 'datasetTh': 'สถานพยาบาลหลักประกันสังคม',
        'year': YEAR, 'yearCE': YEAR - 543,
        'list': LIST, 'capacity': CAPACITY,
        'research': {'sheet': 'CityMETER Hospital Thailand — Research Master', 'tab': f'23_SSO_NETWORK_{YEAR}',
                     'rowsSha256': rows_sha256, 'readOn': read_on, 'crosswalkSha256': hashlib.sha256(text).hexdigest(),
                     'review': ('every row: the key exists, its province is the printed province, public/private agrees; '
                                'the five least-alike names checked against the register name; rows per province compared '
                                'with the list for nine provinces')},
        'boundary': 'ทั่วประเทศ 77 จังหวัด', 'boundaryEn': 'Thailand, 77 provinces',
        'footnote': '*มีสถานพยาบาลเครือข่าย',
        'meaningTh': ('อยู่ในรายชื่อหมายถึง สำนักงานประกันสังคมระบุเป็นสถานพยาบาลหลักของปีนั้น · รายการที่ไม่มีป้ายไม่ได้แปลว่า'
                      'ไม่รับผู้ประกันตน (กรณีฉุกเฉิน การส่งต่อ และสถานพยาบาลเครือข่ายอยู่นอกรายชื่อนี้) · จำนวนที่รับได้มีเฉพาะสถานพยาบาลเอกชน'
                      'และเป็นจำนวนที่ยังรับได้ ณ วันที่ของไฟล์'),
        'meaningEn': ('Listed means the Social Security Office names the facility a main hospital for the year. A facility '
                      'without the mark is not shown as refusing insured persons (emergencies, referrals and network clinics '
                      'are outside this list). The number insured persons can still choose is printed for private hospitals '
                      'only, as of the file’s date.'),
        'counts': {'rows': len(rows), 'provinces': len({r[0].split('-')[1] for r in rows.values()}),
                   'withPoint': sum(1 for k in rows if has_point.get(k)), 'withoutPoint': sum(1 for k in rows if not has_point.get(k)),
                   'code7': sum(1 for r in rows.values() if r[1]), 'capacityMeasured': len(measured),
                   'capacityFull': sum(1 for r in rows.values() if r[3] == 'full'), 'capacitySum': sum(measured),
                   'network': sum(r[4] for r in rows.values())},
        'fields': ['rowId', 'code7', 'capacity', 'capacityState', 'network'],
        'excludedFields': [f'23_SSO_NETWORK_{YEAR}.{c}' for c in (
            'facility_name_raw', 'owner_group_raw', 'affiliation_tag_raw', 'candidate_name', 'other_candidates',
            'match_method', 'match_evidence', 'match_status', 'notes', 'fetched_at_ict')],
    }
    return dump({'schema': 'citymeter-hospital-sso/1', 'meta': meta, 'rows': dict(sorted(rows.items()))})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--crosswalk', required=True)
    ap.add_argument('--rows-sha256', required=True)
    ap.add_argument('--read-on', required=True)
    ap.add_argument('--check', action='store_true')
    a = ap.parse_args()
    out = build(a.crosswalk, a.rows_sha256, a.read_on)
    if a.check:
        if OUT.read_text(encoding='utf-8') != out:
            sys.exit('data/sso-network.json differs from a rebuild')
        print('data/sso-network.json: same bytes as a rebuild')
        return
    OUT.write_text(out, encoding='utf-8')
    meta = json.loads(out)['meta']
    print('wrote', OUT.relative_to(ROOT), len(out.encode()), 'bytes', json.dumps(meta['counts']))


if __name__ == '__main__':
    main()
